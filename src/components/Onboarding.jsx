import { useState, useEffect } from 'react'

const STEPS = [
  {
    id: 'welcome',
    title: 'Benvenuto in URA',
    desc: 'Il tuo agente AI per creare app, siti e molto altro. Tutto direttamente nella chat.',
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M12 2L2 7l10 5 10-5-10-5z"/>
        <path d="M2 17l10 5 10-5"/>
        <path d="M2 12l10 5 10-5"/>
      </svg>
    ),
    highlight: null
  },
  {
    id: 'chat',
    title: 'Scrivi cosa vuoi creare',
    desc: 'Descrivi il tuo progetto: "Crea un sito portfolio", "Fai un gioco snake", "Dashboard vendite"...',
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
    ),
    highlight: 'input'
  },
  {
    id: 'model',
    title: 'Scegli il modello',
    desc: 'Opus per massima qualit\u00e0, Sonnet bilanciato, Haiku veloce. Cambia quando vuoi.',
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="12" cy="12" r="3"/>
        <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
      </svg>
    ),
    highlight: 'model'
  },
  {
    id: 'preview',
    title: 'Anteprima live',
    desc: 'Ogni creazione appare subito. Clicca per aprirla in finestra, trascina dove vuoi.',
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="3" y="3" width="18" height="18" rx="2"/>
        <path d="M9 3v18"/>
        <path d="M21 9H9"/>
      </svg>
    ),
    highlight: null
  },
  {
    id: 'actions',
    title: 'Modifica e salva',
    desc: 'Ogni messaggio ha azioni: copia, rigenera, modifica, elimina. Segna i preferiti.',
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
      </svg>
    ),
    highlight: null
  }
]

export default function Onboarding({ onComplete }) {
  const [step, setStep] = useState(0)
  const [exiting, setExiting] = useState(false)
  const current = STEPS[step]
  const isLast = step === STEPS.length - 1

  function next() {
    if (isLast) {
      finish()
    } else {
      setStep(s => s + 1)
    }
  }

  function prev() {
    if (step > 0) setStep(s => s - 1)
  }

  function skip() {
    finish()
  }

  function finish() {
    setExiting(true)
    setTimeout(() => {
      localStorage.setItem('ura_onboarding_done', 'true')
      onComplete()
    }, 300)
  }

  // Keyboard navigation
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'ArrowRight' || e.key === 'Enter') next()
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'Escape') skip()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step])

  return (
    <div className={`onboarding-overlay ${exiting ? 'exiting' : ''}`}>
      <div className="onboarding-card">
        {/* Progress dots */}
        <div className="onboarding-progress">
          {STEPS.map((s, i) => (
            <button
              key={s.id}
              className={`onboarding-dot ${i === step ? 'active' : ''} ${i < step ? 'done' : ''}`}
              onClick={() => setStep(i)}
            />
          ))}
        </div>

        {/* Content */}
        <div className="onboarding-content" key={step}>
          <div className="onboarding-icon">
            {current.icon}
          </div>
          <h2>{current.title}</h2>
          <p>{current.desc}</p>
        </div>

        {/* Actions */}
        <div className="onboarding-actions">
          {step > 0 ? (
            <button className="onboarding-btn secondary" onClick={prev}>
              Indietro
            </button>
          ) : (
            <button className="onboarding-btn skip" onClick={skip}>
              Salta
            </button>
          )}
          <button className="onboarding-btn primary" onClick={next}>
            {isLast ? 'Inizia' : 'Avanti'}
          </button>
        </div>

        {/* Keyboard hint */}
        <div className="onboarding-hint">
          Usa <kbd>\u2190</kbd> <kbd>\u2192</kbd> o <kbd>Esc</kbd> per saltare
        </div>
      </div>
    </div>
  )
}
