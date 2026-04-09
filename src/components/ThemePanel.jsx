/**
 * ThemePanel - Pannello temi completo in finestra flottante
 * Con preview live, categorie e tantissimi temi
 */

import { useState, useEffect } from 'react'
import FloatingPanel from './FloatingPanel'

// Tutti i temi organizzati per categoria
const THEME_CATEGORIES = {
  'Classici': [
    { id: 'dark', name: 'Notte', icon: '🌑', desc: 'Tema scuro classico' },
    { id: 'light', name: 'Giorno', icon: '☀️', desc: 'Tema chiaro classico' },
    { id: 'carbon', name: 'Carbone', icon: '🖤', desc: 'Nero assoluto' },
  ],
  'Natura': [
    { id: 'ocean', name: 'Oceano', icon: '🌊', desc: 'Profondità marine' },
    { id: 'forest', name: 'Foresta', icon: '🌲', desc: 'Verde natura' },
    { id: 'mountain', name: 'Montagna', icon: '🏔️', desc: 'Roccia e natura' },
    { id: 'desert', name: 'Deserto', icon: '🏜️', desc: 'Sabbia dorata' },
    { id: 'jungle', name: 'Giungla', icon: '🌴', desc: 'Tropicale lussureggiante' },
    { id: 'aurora', name: 'Aurora', icon: '🌌', desc: 'Luci del nord' },
  ],
  'Elementi': [
    { id: 'lava', name: 'Lava', icon: '🌋', desc: 'Calore vulcanico' },
    { id: 'snow', name: 'Neve', icon: '❄️', desc: 'Freddo cristallino' },
    { id: 'storm', name: 'Tempesta', icon: '⛈️', desc: 'Elettrico potente' },
    { id: 'wind', name: 'Vento', icon: '💨', desc: 'Aria fresca' },
    { id: 'earth', name: 'Terra', icon: '🪨', desc: 'Solido naturale' },
  ],
  'Cielo': [
    { id: 'night', name: 'Notte Fonda', icon: '🌙', desc: 'Buio profondo' },
    { id: 'stellar', name: 'Stellato', icon: '✨', desc: 'Cosmo e stelle' },
    { id: 'sunrise', name: 'Alba', icon: '🌅', desc: 'Caldo dorato' },
    { id: 'sunset', name: 'Tramonto', icon: '🌇', desc: 'Rosa e arancio' },
    { id: 'nebula', name: 'Nebulosa', icon: '🔮', desc: 'Spazio profondo' },
    { id: 'galaxy', name: 'Galassia', icon: '🌀', desc: 'Spirale cosmica' },
  ],
  'Stagioni': [
    { id: 'sakura', name: 'Sakura', icon: '🌸', desc: 'Primavera giapponese' },
    { id: 'autumn', name: 'Autunno', icon: '🍂', desc: 'Foglie dorate' },
    { id: 'summer', name: 'Estate', icon: '🌻', desc: 'Sole brillante' },
    { id: 'winter', name: 'Inverno', icon: '🎿', desc: 'Ghiaccio e neve' },
  ],
  'Neon & Cyber': [
    { id: 'cyberpunk', name: 'Cyberpunk', icon: '🤖', desc: 'Futuro neon' },
    { id: 'synthwave', name: 'Synthwave', icon: '🎹', desc: 'Retro anni 80' },
    { id: 'matrix', name: 'Matrix', icon: '💊', desc: 'Codice verde' },
    { id: 'vaporwave', name: 'Vaporwave', icon: '🌴', desc: 'Estetica retrò' },
    { id: 'neonpink', name: 'Neon Pink', icon: '💗', desc: 'Rosa elettrico' },
    { id: 'neonblue', name: 'Neon Blue', icon: '💙', desc: 'Blu elettrico' },
  ],
  'Minimal': [
    { id: 'paper', name: 'Carta', icon: '📄', desc: 'Bianco pulito' },
    { id: 'ink', name: 'Inchiostro', icon: '🖋️', desc: 'Nero su bianco' },
    { id: 'cream', name: 'Crema', icon: '🍦', desc: 'Beige caldo' },
    { id: 'slate', name: 'Ardesia', icon: '🪨', desc: 'Grigio elegante' },
  ],
  'Speciali': [
    { id: 'rainbow', name: 'Arcobaleno', icon: '🌈', desc: 'Tutti i colori' },
    { id: 'gold', name: 'Oro', icon: '🥇', desc: 'Lusso dorato' },
    { id: 'silver', name: 'Argento', icon: '🥈', desc: 'Metallo elegante' },
    { id: 'rose', name: 'Rosa', icon: '🌹', desc: 'Romantico delicato' },
    { id: 'lavender', name: 'Lavanda', icon: '💜', desc: 'Viola rilassante' },
    { id: 'mint', name: 'Menta', icon: '🍃', desc: 'Verde fresco' },
  ],
}

// Flatten per avere tutti i temi
const ALL_THEMES = Object.values(THEME_CATEGORIES).flat()

export default function ThemePanel({ isOpen, onClose, currentTheme, onThemeChange, triggerRef }) {
  const [previewTheme, setPreviewTheme] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState(null)

  // Preview tema al hover
  useEffect(() => {
    if (previewTheme) {
      document.documentElement.setAttribute('data-theme', previewTheme)
    } else if (isOpen) {
      document.documentElement.setAttribute('data-theme', currentTheme)
    }
  }, [previewTheme, currentTheme, isOpen])

  // Reset quando si chiude
  useEffect(() => {
    if (!isOpen) {
      setPreviewTheme(null)
      setSearchQuery('')
      setSelectedCategory(null)
      document.documentElement.setAttribute('data-theme', currentTheme)
    }
  }, [isOpen, currentTheme])

  const handleThemeSelect = (themeId) => {
    onThemeChange(themeId)
    setPreviewTheme(null)
  }

  // Filtra temi
  const getFilteredThemes = () => {
    let themes = selectedCategory
      ? THEME_CATEGORIES[selectedCategory] || []
      : ALL_THEMES

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      themes = themes.filter(t =>
        t.name.toLowerCase().includes(query) ||
        t.desc.toLowerCase().includes(query)
      )
    }

    return themes
  }

  const filteredThemes = getFilteredThemes()
  const displayTheme = previewTheme || currentTheme
  const displayThemeInfo = ALL_THEMES.find(t => t.id === displayTheme)

  return (
    <FloatingPanel
      id="theme-panel"
      title="Temi"
      icon="🎨"
      isOpen={isOpen}
      onClose={onClose}
      triggerRef={triggerRef}
      defaultSize={{ width: 520, height: 580 }}
      minSize={{ width: 400, height: 400 }}
      maxSize={{ width: 700, height: 800 }}
    >
      <div className="theme-panel-content">
        {/* Header con preview */}
        <div className="tp-preview-section">
          <div className="tp-preview-card">
            <span className="tp-preview-icon">{displayThemeInfo?.icon || '🎨'}</span>
            <div className="tp-preview-info">
              <span className="tp-preview-name">{displayThemeInfo?.name || 'Tema'}</span>
              <span className="tp-preview-desc">{displayThemeInfo?.desc || ''}</span>
            </div>
            {previewTheme && (
              <span className="tp-preview-badge">Anteprima</span>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="tp-search">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            placeholder="Cerca tema..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Categories */}
        <div className="tp-categories">
          <button
            className={`tp-cat-btn ${!selectedCategory ? 'active' : ''}`}
            onClick={() => setSelectedCategory(null)}
          >
            Tutti
          </button>
          {Object.keys(THEME_CATEGORIES).map(cat => (
            <button
              key={cat}
              className={`tp-cat-btn ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Theme grid */}
        <div className="tp-themes-grid">
          {filteredThemes.map(theme => (
            <button
              key={theme.id}
              className={`tp-theme-card ${currentTheme === theme.id ? 'active' : ''} ${previewTheme === theme.id ? 'previewing' : ''}`}
              onClick={() => handleThemeSelect(theme.id)}
              onMouseEnter={() => setPreviewTheme(theme.id)}
              onMouseLeave={() => setPreviewTheme(null)}
            >
              <span className="tp-theme-icon">{theme.icon}</span>
              <span className="tp-theme-name">{theme.name}</span>
              {currentTheme === theme.id && (
                <span className="tp-theme-check">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </span>
              )}
            </button>
          ))}
        </div>

        {filteredThemes.length === 0 && (
          <div className="tp-empty">
            <span>Nessun tema trovato</span>
          </div>
        )}
      </div>
    </FloatingPanel>
  )
}
