#!/usr/bin/env node
/**
 * URA Stripe Setup — Configura Stripe in 30 secondi
 *
 * Uso: node server/setup-stripe.mjs <secret_key> [webhook_secret]
 *
 * Come ottenere le chiavi:
 * 1. Vai su https://dashboard.stripe.com/apikeys
 * 2. Copia la Secret key (sk_live_... o sk_test_...)
 * 3. Esegui: node server/setup-stripe.mjs sk_live_xxxx
 *
 * Per il webhook (opzionale ora, necessario per upgrade automatico):
 * 1. Vai su https://dashboard.stripe.com/webhooks
 * 2. Aggiungi endpoint: https://TUA-URL/api/payments/webhook
 * 3. Eventi: checkout.session.completed, customer.subscription.deleted
 * 4. Copia il signing secret (whsec_...)
 * 5. Esegui: node server/setup-stripe.mjs sk_live_xxxx whsec_yyyy
 */

import fs from 'fs'
import path from 'path'
import os from 'os'

const secretKey = process.argv[2]
const webhookSecret = process.argv[3] || ''

if (!secretKey || !secretKey.startsWith('sk_')) {
  console.log(`
  URA Stripe Setup
  ================

  Uso: node server/setup-stripe.mjs <secret_key> [webhook_secret]

  Esempio:
    node server/setup-stripe.mjs sk_test_abc123
    node server/setup-stripe.mjs sk_live_abc123 whsec_xyz789

  Le chiavi si trovano su: https://dashboard.stripe.com/apikeys
  `)
  process.exit(1)
}

const uraDir = path.join(os.homedir(), '.ura')
if (!fs.existsSync(uraDir)) fs.mkdirSync(uraDir, { recursive: true })

const config = { secretKey, webhookSecret }
const configPath = path.join(uraDir, 'stripe.json')
fs.writeFileSync(configPath, JSON.stringify(config, null, 2))

console.log(`
  Stripe configurato!

  Secret key: ${secretKey.slice(0, 10)}...${secretKey.slice(-4)}
  Webhook:    ${webhookSecret ? 'configurato' : 'non configurato (opzionale)'}
  Config:     ${configPath}

  Riavvia il server per applicare: node server/claude-proxy.mjs

  Prezzi configurati:
  - Pro Mensile:        EUR 19.00/mese
  - Pro Annuale:        EUR 182.00/anno (EUR 15.17/mese)
  - Enterprise Mensile: EUR 49.00/mese
  - Enterprise Annuale: EUR 470.00/anno (EUR 39.17/mese)
`)
