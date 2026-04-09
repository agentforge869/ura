/**
 * URA Payments — Stripe Checkout integration
 *
 * Gestisce: creazione sessioni checkout, webhook, upgrade automatico tier.
 * Configurazione: file ~/.ura/stripe.json con secretKey e webhookSecret
 */

import Stripe from 'stripe'
import fs from 'fs'
import path from 'path'
import os from 'os'
import { verifyToken, serverUpgrade } from './auth.mjs'

const CONFIG_PATH = path.join(os.homedir(), '.ura', 'stripe.json')

// Prodotti e prezzi URA
const PRODUCTS = {
  pro_monthly: {
    name: 'URA Pro — Mensile',
    tier: 'pro',
    interval: 'month',
    amount: 1900, // €19.00
    currency: 'eur',
  },
  pro_annual: {
    name: 'URA Pro — Annuale',
    tier: 'pro',
    interval: 'year',
    amount: 18200, // €182.00 (€15.17/mese, -20%)
    currency: 'eur',
  },
  enterprise_monthly: {
    name: 'URA Enterprise — Mensile',
    tier: 'enterprise',
    interval: 'month',
    amount: 4900, // €49.00
    currency: 'eur',
  },
  enterprise_annual: {
    name: 'URA Enterprise — Annuale',
    tier: 'enterprise',
    interval: 'year',
    amount: 47000, // €470.00 (€39.17/mese, -20%)
    currency: 'eur',
  },
}

let stripe = null
let config = null

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'))
      if (config.secretKey) {
        stripe = new Stripe(config.secretKey)
        console.log('[Payments] Stripe configurato')
        return true
      }
    }
  } catch (e) {
    console.error('[Payments] Errore config:', e.message)
  }
  console.log('[Payments] Stripe NON configurato — crea ~/.ura/stripe.json con { "secretKey": "sk_...", "webhookSecret": "whsec_..." }')
  return false
}

// Inizializza al caricamento
loadConfig()

/**
 * Crea sessione Stripe Checkout
 */
export async function createCheckoutSession(authToken, productId, successUrl, cancelUrl) {
  if (!stripe) return { ok: false, error: 'Pagamenti non configurati' }

  const session = verifyToken(authToken)
  if (!session) return { ok: false, error: 'Non autenticato' }

  const product = PRODUCTS[productId]
  if (!product) return { ok: false, error: 'Prodotto non valido' }

  try {
    const checkoutSession = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [{
        price_data: {
          currency: product.currency,
          product_data: { name: product.name },
          unit_amount: product.amount,
          recurring: { interval: product.interval },
        },
        quantity: 1,
      }],
      success_url: successUrl || '{CHECKOUT_SESSION_ID}',
      cancel_url: cancelUrl || '{CHECKOUT_SESSION_ID}',
      metadata: {
        userId: session.userId,
        tier: product.tier,
        productId,
      },
      client_reference_id: session.userId,
    })

    return { ok: true, url: checkoutSession.url, sessionId: checkoutSession.id }
  } catch (e) {
    console.error('[Payments] Checkout error:', e.message)
    return { ok: false, error: 'Errore creazione pagamento' }
  }
}

/**
 * Gestisce webhook Stripe (pagamento completato → upgrade tier)
 */
export async function handleWebhook(rawBody, signature) {
  if (!stripe || !config?.webhookSecret) {
    return { ok: false, error: 'Webhook non configurato' }
  }

  try {
    const event = stripe.webhooks.constructEvent(rawBody, signature, config.webhookSecret)

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object
        const { userId, tier } = session.metadata || {}
        if (userId && tier) {
          // Trova token utente e fai upgrade
          console.log(`[Payments] Pagamento completato: ${userId} → ${tier}`)
          // Upgrade diretto via userId (bypass token per webhook)
          upgradeByUserId(userId, tier)
        }
        break
      }
      case 'customer.subscription.deleted': {
        const sub = event.data.object
        const userId = sub.metadata?.userId
        if (userId) {
          console.log(`[Payments] Abbonamento cancellato: ${userId} → free`)
          upgradeByUserId(userId, 'free')
        }
        break
      }
    }

    return { ok: true }
  } catch (e) {
    console.error('[Payments] Webhook error:', e.message)
    return { ok: false, error: 'Webhook verification failed' }
  }
}

/**
 * Upgrade utente direttamente via userId (per webhook, senza token)
 */
function upgradeByUserId(userId, tier) {
  try {
    const usersPath = path.join(os.homedir(), '.ura', 'users.json')
    if (!fs.existsSync(usersPath)) return
    const users = JSON.parse(fs.readFileSync(usersPath, 'utf8'))
    if (users[userId]) {
      users[userId].tier = tier
      users[userId].upgradedAt = Date.now()
      fs.writeFileSync(usersPath, JSON.stringify(users, null, 2))
      console.log(`[Payments] Upgrade completato: ${userId} → ${tier}`)
    }
  } catch (e) {
    console.error('[Payments] Upgrade error:', e.message)
  }
}

/**
 * Stato pagamenti (per health check)
 */
export function getPaymentStatus() {
  return {
    configured: !!stripe,
    products: Object.keys(PRODUCTS),
  }
}

/**
 * Lista prezzi per UI
 */
export function getPrices() {
  return Object.entries(PRODUCTS).map(([id, p]) => ({
    id,
    name: p.name,
    tier: p.tier,
    interval: p.interval,
    amount: p.amount,
    currency: p.currency,
    displayPrice: `€${(p.amount / 100).toFixed(2)}`,
  }))
}
