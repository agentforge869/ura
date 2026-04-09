import { useState } from 'react'
import { register, login, TIERS } from '../lib/auth'
import ParticleBackground from './ParticleBackground'

export default function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login') // login | register | pricing
  const [username, setUsername] = useState('')
  const [pin, setPin] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPin, setShowPin] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      let result
      if (mode === 'register') {
        result = await register({ username, pin, displayName: displayName || username })
      } else {
        result = await login({ username, pin })
      }

      if (result.ok) {
        onAuth(result.session)
      } else {
        setError(result.error)
      }
    } catch {
      setError('Errore di connessione')
    } finally {
      setLoading(false)
    }
  }

  async function handleGuest() {
    setLoading(true)
    try {
      const guestId = 'guest_' + Math.random().toString(36).slice(2, 6)
      const result = await register({
        username: guestId,
        pin: '0000',
        displayName: 'Ospite'
      })
      if (result.ok) onAuth(result.session)
      else setError(result.error || 'Errore creazione account ospite')
    } catch {
      setError('Errore di connessione')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-screen">
      <ParticleBackground enabled={true} />
      <div className="auth-bg">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="auth-orb auth-orb-3" />
      </div>

      <div className="auth-container">
        {mode === 'pricing' ? (
          <PricingView onBack={() => setMode('register')} onSelectFree={() => setMode('register')} />
        ) : (
          <>
            {/* Logo */}
            <div className="auth-logo">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
              </svg>
            </div>
            <h1 className="auth-title">URA</h1>
            <p className="auth-tagline">La piattaforma AI che crea per te</p>
            <p className="auth-subtitle">
              {mode === 'login' ? 'Accedi al tuo account' : 'Crea il tuo account'}
            </p>

            <form className="auth-form" onSubmit={handleSubmit}>
              {mode === 'register' && (
                <div className="auth-field">
                  <label>Nome visualizzato</label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={e => setDisplayName(e.target.value)}
                    placeholder="Come vuoi essere chiamato"
                    autoComplete="name"
                  />
                </div>
              )}

              <div className="auth-field">
                <label>Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value.replace(/[^a-zA-Z0-9_.-]/g, ''))}
                  placeholder="Scegli uno username"
                  autoComplete="username"
                  required
                  minLength={3}
                />
              </div>

              <div className="auth-field">
                <label>PIN</label>
                <div className="auth-pin-wrap">
                  <input
                    type={showPin ? 'text' : 'password'}
                    value={pin}
                    onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                    placeholder="Minimo 4 cifre"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    required
                    minLength={4}
                  />
                  <button type="button" className="auth-pin-toggle" onClick={() => setShowPin(!showPin)}>
                    {showPin ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                        <line x1="1" y1="1" x2="23" y2="23"/>
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                        <circle cx="12" cy="12" r="3"/>
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {error && <div className="auth-error">{error}</div>}

              <button type="submit" className="auth-submit" disabled={loading}>
                {loading ? (
                  <span className="auth-spinner" />
                ) : mode === 'login' ? 'Accedi' : 'Crea account'}
              </button>
            </form>

            <div className="auth-trust-indicators">
              <span>🔒 Dati protetti</span>
              <span>·</span>
              <span>🚀 Nessuna carta richiesta</span>
              <span>·</span>
              <span>⚡ Attivo in 10 secondi</span>
            </div>

            <div className="auth-divider">
              <span>oppure</span>
            </div>

            <button className="auth-guest-btn auth-guest-btn--prominent" onClick={handleGuest}>
              Prova gratis senza registrazione
            </button>

            <div className="auth-switch">
              {mode === 'login' ? (
                <span>Non hai un account? <button onClick={() => setMode('register')}>Registrati</button></span>
              ) : (
                <span>Hai gi&agrave; un account? <button onClick={() => setMode('login')}>Accedi</button></span>
              )}
            </div>

            <div className="auth-features-strip">
              <div className="auth-feature-item">
                <span className="auth-feature-icon">🤖</span>
                <span>Modelli AI avanzati</span>
              </div>
              <div className="auth-feature-item">
                <span className="auth-feature-icon">💬</span>
                <span>Chat illimitate</span>
              </div>
              <div className="auth-feature-item">
                <span className="auth-feature-icon">⚙️</span>
                <span>Personalizzazione totale</span>
              </div>
            </div>

            <button className="auth-pricing-link" onClick={() => setMode('pricing')}>
              Vedi i piani disponibili
            </button>
          </>
        )}

        <div className="auth-footer">
          <span>URA</span> — AI che evolve con te
        </div>
      </div>
    </div>
  )
}

function PricingView({ onBack, onSelectFree }) {
  return (
    <div className="pricing-view">
      <button className="pricing-back" onClick={onBack}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
        Indietro
      </button>
      <h2 className="pricing-title">Scegli il tuo piano</h2>
      <p className="pricing-subtitle">Inizia gratis. Potenzia quando vuoi.</p>

      <div className="pricing-cards">
        {Object.entries(TIERS).map(([id, tier]) => (
          <div key={id} className={`pricing-card ${id} ${tier.badge ? 'featured' : ''}`}>
            {tier.badge && <span className="pricing-badge">{tier.badge}</span>}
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
              onClick={id === 'free' ? onSelectFree : undefined}
            >
              {id === 'free' ? 'Inizia gratis' : id === 'pro' ? 'Passa a Pro' : 'Contattaci'}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
