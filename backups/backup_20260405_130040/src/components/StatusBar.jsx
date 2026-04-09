import { useState, useEffect } from 'react'
import { getTokenInfo } from '../lib/api'

export default function StatusBar({ model, usage, apiKey }) {
  const [oauthStatus, setOauthStatus] = useState(null)

  // Check OAuth token on mount
  useEffect(() => {
    getTokenInfo().then(info => {
      if (info?.token) {
        setOauthStatus({
          active: true,
          type: info.subscriptionType || 'pro',
          tier: info.rateLimitTier || 'default'
        })
      }
    })
  }, [])

  const isDirect = !!apiKey
  const isOAuth = !apiKey && oauthStatus?.active
  const isProxy = !isDirect && !isOAuth
  const totalTokens = usage.input + usage.output

  // Context window per model (approssimativo)
  const contextLimits = { sonnet: 200000, haiku: 200000, opus: 200000 }
  const limit = contextLimits[model] || 200000
  const contextPct = Math.min(100, (totalTokens / limit) * 100)

  // Formatta numeri
  const fmt = n => n >= 1000 ? (n / 1000).toFixed(1) + 'K' : n
  const fmtCost = c => c < 0.01 ? '<$0.01' : '$' + c.toFixed(2)

  return (
    <div className="status-bar">
      <div className="status-item" title={isOAuth ? `Claude ${oauthStatus.type}` : isDirect ? 'API Key' : 'claude -p proxy'}>
        <span className={`status-dot ${isDirect ? 'direct' : isOAuth ? 'oauth' : 'proxy'}`} />
        <span>{isDirect ? 'API' : isOAuth ? 'Max' : 'Proxy'}</span>
      </div>

      <div className="status-sep" />

      <div className="status-item" title="Token utilizzati questa sessione">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83"/>
        </svg>
        <span>{fmt(usage.input)} in / {fmt(usage.output)} out</span>
      </div>

      {isDirect && usage.cost > 0 && (
        <>
          <div className="status-sep" />
          <div className="status-item cost" title="Costo stimato sessione">
            <span>{fmtCost(usage.cost)}</span>
          </div>
        </>
      )}

      <div className="status-sep" />

      <div className="status-item context" title={`Contesto: ${fmt(totalTokens)} / ${fmt(limit)} tokens`}>
        <div className="context-bar">
          <div
            className="context-fill"
            style={{ width: `${contextPct}%` }}
            data-warn={contextPct > 70}
            data-danger={contextPct > 90}
          />
        </div>
        <span>{contextPct.toFixed(0)}%</span>
      </div>
    </div>
  )
}
