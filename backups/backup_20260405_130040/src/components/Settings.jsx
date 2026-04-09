import { useState } from 'react'
import { exportData, clearAllData } from '../lib/store'

export default function Settings({ settings, onChange, onClose, onClearData }) {
  const [confirmClear, setConfirmClear] = useState(false)

  function set(key, val) {
    onChange({ ...settings, [key]: val })
  }

  function handleExport() {
    const data = exportData()
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `ura-export-${Date.now()}.json`; a.click()
    URL.revokeObjectURL(url)
  }

  function handleClear() {
    if (!confirmClear) { setConfirmClear(true); return }
    clearAllData()
    onClearData()
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Impostazioni</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">

          {/* Profilo */}
          <div className="setting-section">
            <h3>Profilo</h3>
            <div className="setting-row">
              <div>
                <div className="setting-label">Il tuo nome</div>
                <div className="setting-desc">Mostrato sopra i tuoi messaggi</div>
              </div>
              <input
                type="text"
                className="input-setting"
                value={settings.userName || ''}
                onChange={e => set('userName', e.target.value)}
                placeholder="Es: Mario"
                style={{ width: '120px' }}
              />
            </div>
            <div className="setting-row">
              <div>
                <div className="setting-label">Iniziale avatar</div>
                <div className="setting-desc">Una lettera per il tuo avatar</div>
              </div>
              <input
                type="text"
                className="input-setting"
                value={settings.userInitial || 'U'}
                onChange={e => set('userInitial', e.target.value.slice(0, 2).toUpperCase())}
                placeholder="U"
                maxLength={2}
                style={{ width: '50px', textAlign: 'center', fontSize: '16px', fontWeight: '600' }}
              />
            </div>
            <div className="setting-row">
              <div>
                <div className="setting-label">Avatar grande</div>
                <div className="setting-desc">Aumenta la dimensione dell'avatar</div>
              </div>
              <button className={`toggle ${settings.avatarSize === 'large' ? 'on' : ''}`} onClick={() => set('avatarSize', settings.avatarSize === 'large' ? 'normal' : 'large')} />
            </div>
          </div>

          {/* Aspetto */}
          <div className="setting-section">
            <h3>Aspetto</h3>
            <div className="setting-row">
              <div>
                <div className="setting-label">Tema</div>
              </div>
              <select className="select" value={settings.theme} onChange={e => set('theme', e.target.value)}>
                <option value="dark">Scuro</option>
                <option value="light">Chiaro</option>
              </select>
            </div>
          </div>

          {/* API */}
          <div className="setting-section">
            <h3>API Anthropic</h3>
            <div className="setting-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 'var(--sp-2)' }}>
              <div className="setting-label">Chiave API</div>
              <div className="setting-desc">Inserisci la tua chiave per usare il tuo abbonamento direttamente</div>
              <input
                type="password"
                className="input-setting"
                value={settings.apiKey || ''}
                onChange={e => set('apiKey', e.target.value)}
                placeholder="sk-ant-api03-..."
              />
              {settings.apiKey && (
                <div className="setting-desc" style={{ color: 'var(--ok)' }}>
                  ✓ Chiave configurata — le richieste andranno direttamente ad Anthropic
                </div>
              )}
            </div>
          </div>

          {/* Modello */}
          <div className="setting-section">
            <h3>Modello</h3>
            <div className="setting-row">
              <div>
                <div className="setting-label">Modello predefinito</div>
              </div>
              <select className="select" value={settings.model} onChange={e => set('model', e.target.value)}>
                <option value="sonnet">Sonnet 4.6</option>
                <option value="opus">Opus 4.6</option>
                <option value="haiku">Haiku 4.5</option>
              </select>
            </div>
            <div className="setting-row">
              <div>
                <div className="setting-label">Ragionamento esteso</div>
                <div className="setting-desc">Permette al modello di pensare prima di rispondere</div>
              </div>
              <button className={`toggle ${settings.thinking ? 'on' : ''}`} onClick={() => set('thinking', !settings.thinking)} />
            </div>
            <div className="setting-row">
              <div>
                <div className="setting-label">Ricerca web</div>
                <div className="setting-desc">Permette al modello di cercare informazioni online <em style={{color:'var(--fg-4)'}}>(prossimamente)</em></div>
              </div>
              <button className="toggle" disabled style={{opacity:0.4,cursor:'not-allowed'}} title="Prossimamente" />
            </div>
            {settings.thinking && (
              <div className="setting-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 'var(--sp-2)' }}>
                <div className="setting-label">Budget ragionamento</div>
                <div className="slider-row">
                  <input
                    type="range" className="slider"
                    min="4000" max="32000" step="1000"
                    value={settings.thinkingBudget}
                    onChange={e => set('thinkingBudget', +e.target.value)}
                  />
                  <span className="slider-val">{(settings.thinkingBudget / 1000).toFixed(0)}K</span>
                </div>
              </div>
            )}
            <div className="setting-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 'var(--sp-2)' }}>
              <div className="setting-label">Token massimi risposta</div>
              <div className="slider-row">
                <input
                  type="range" className="slider"
                  min="1024" max="65536" step="1024"
                  value={settings.maxTokens}
                  onChange={e => set('maxTokens', +e.target.value)}
                />
                <span className="slider-val">{(settings.maxTokens / 1024).toFixed(0)}K</span>
              </div>
            </div>
          </div>

          {/* Istruzioni */}
          <div className="setting-section">
            <h3>Istruzioni di sistema</h3>
            <div className="setting-desc" style={{ marginBottom: 'var(--sp-2)' }}>
              Personalizza il comportamento dell'agente. Lasciale vuote per il default.
            </div>
            <textarea
              className="textarea-setting"
              value={settings.systemPrompt}
              onChange={e => set('systemPrompt', e.target.value)}
              placeholder="Es: Rispondi sempre in italiano. Genera codice moderno con TypeScript..."
              rows={4}
            />
          </div>

          {/* Dati */}
          <div className="setting-section">
            <h3>Dati</h3>
            <div className="setting-row">
              <div>
                <div className="setting-label">Esporta conversazioni</div>
                <div className="setting-desc">Scarica tutto come file JSON</div>
              </div>
              <button className="art-btn" onClick={handleExport} style={{ padding: 'var(--sp-2) var(--sp-3)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)' }}>
                Esporta
              </button>
            </div>
            <div className="setting-row">
              <div>
                <div className="setting-label">Cancella tutto</div>
                <div className="setting-desc">Rimuove tutte le chat e impostazioni</div>
              </div>
              <button className="danger-btn" onClick={handleClear}>
                {confirmClear ? 'Conferma eliminazione' : 'Cancella tutto'}
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
