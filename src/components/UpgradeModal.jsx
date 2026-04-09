import { useState } from 'react'
import { TIERS, upgradeTier } from '../lib/auth'

export default function UpgradeModal({ currentTier, onClose, onUpgrade }) {
  const [annual, setAnnual] = useState(false)

  async function handleUpgrade(tierId) {
    const result = await upgradeTier(tierId)
    if (result.ok) {
      onUpgrade(result.user)
      onClose()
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
                    ⭐ Piu popolare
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
                  disabled={isCurrent}
                  style={isCurrent ? { opacity: 0.5, cursor: 'default' } : undefined}
                >
                  {getCtaText(id, isCurrent)}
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
