import { useState, useEffect } from 'react'
import { TIERS, upgradeTier, getAuthToken } from '../lib/auth'

export default function UpgradeModal({ currentTier, onClose, onUpgrade }) {
  const [annual, setAnnual] = useState(false)
  const [loading, setLoading] = useState(null) // which tier is loading
  const [stripeReady, setStripeReady] = useState(false)

  useEffect(() => {
    fetch('/api/payments/status')
      .then(r => r.json())
      .then(d => setStripeReady(d.configured))
      .catch(() => {})
  }, [])

  async function handleUpgrade(tierId) {
    if (tierId === 'free') {
      const result = await upgradeTier('free')
      if (result.ok) { onUpgrade(result.user); onClose() }
      return
    }

    if (tierId === 'enterprise') {
      window.open('mailto:info@nonwall.dev?subject=URA Enterprise', '_blank')
      return
    }

    // Pro: usa Stripe Checkout se configurato
    if (stripeReady) {
      setLoading(tierId)
      try {
        const productId = annual ? `${tierId}_annual` : `${tierId}_monthly`
        const token = getAuthToken()
        const res = await fetch('/api/payments/checkout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ productId }),
        })
        const data = await res.json()
        if (data.ok && data.url) {
          window.location.href = data.url
        }
      } catch {
        // Fallback: upgrade gratuito (demo)
        const result = await upgradeTier(tierId)
        if (result.ok) { onUpgrade(result.user); onClose() }
      } finally {
        setLoading(null)
      }
    } else {
      // Stripe non configurato: upgrade demo gratuito
      const result = await upgradeTier(tierId)
      if (result.ok) { onUpgrade(result.user); onClose() }
    }
  }

  function getCtaText(id, isCurrent) {
    if (id === 'free') return isCurrent ? 'Piano attuale' : 'Passa a Free'
    if (id === 'pro') return isCurrent ? 'Piano attuale' : 'Inizia la prova gratuita'
    if (id === 'enterprise') return 'Contatta il team'
    return isCurrent ? 'Piano attuale' : `Passa a ${TIERS[id]?.name || id}`
  }

  return (
    <div className="upgrade-overlay" onClick={onClose}>
      <div className="upgrade-modal" onClick={e => e.stopPropagation()}>
        <button className="upgrade-close" onClick={onClose} aria-label="Chiudi">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
        <h2>Potenzia la tua esperienza</h2>
        <p className="pricing-subtitle">Sblocca modelli avanzati, thinking mode e molto altro</p>

        <div className="upgrade-billing-toggle">
          <span className={!annual ? 'active' : ''}>Mensile</span>
          <button
            className={`upgrade-toggle-switch ${annual ? 'on' : ''}`}
            onClick={() => setAnnual(!annual)}
            aria-label="Passa a fatturazione annuale"
          >
            <span className="upgrade-toggle-knob" />
          </button>
          <span className={annual ? 'active' : ''}>Annuale</span>
          <span className="upgrade-save-badge">Risparmia 20%</span>
        </div>

        <div className="pricing-cards">
          {Object.entries(TIERS).map(([id, tier]) => {
            const isCurrent = id === currentTier
            return (
              <div key={id} className={`pricing-card ${id} ${tier.badge ? 'featured' : ''}`}>
                {id === 'pro' && (
                  <span className="pricing-badge pricing-badge--prominent">
                    Piu popolare
                  </span>
                )}
                {tier.badge && id !== 'pro' && <span className="pricing-badge">{tier.badge}</span>}
                <div className="pricing-card-icon">{tier.icon}</div>
                <h3>{tier.name}</h3>
                <div className="pricing-price">{tier.priceLabel}</div>
                <ul className="pricing-features">
                  {tier.features.map((f, i) => (
                    <li key={i}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  className={`pricing-cta ${id}`}
                  onClick={() => !isCurrent && handleUpgrade(id)}
                  disabled={isCurrent || loading === id}
                  style={isCurrent ? { opacity: 0.5, cursor: 'default' } : undefined}
                >
                  {loading === id ? (
                    <span className="auth-spinner" />
                  ) : getCtaText(id, isCurrent)}
                </button>
              </div>
            )
          })}
        </div>

        <p className="upgrade-guarantee">Garanzia soddisfatti o rimborsati entro 14 giorni</p>

        <button
          className="auth-guest-btn"
          style={{ marginTop: 'var(--sp-4)', maxWidth: '200px', marginLeft: 'auto', marginRight: 'auto' }}
          onClick={onClose}
        >
          Chiudi
        </button>
      </div>
    </div>
  )
}
