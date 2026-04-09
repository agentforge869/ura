import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'
import os from 'os'
import http from 'http'
import https from 'https'

function getOAuthToken() {
  try {
    const credPath = path.join(os.homedir(), '.claude', '.credentials.json')
    if (fs.existsSync(credPath)) {
      const creds = JSON.parse(fs.readFileSync(credPath, 'utf8'))
      const oauth = creds.claudeAiOauth
      if (oauth?.accessToken && oauth.expiresAt > Date.now()) {
        return oauth
      }
    }
  } catch {}
  return null
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'claude-api-proxy',
      configureServer(server) {
        // Proxy auth endpoints al server URA (porta 3211)
        // Connect-style use() con path prefix stripa il prefix da req.url,
        // quindi ricostruiamo il path completo per il proxy
        server.middlewares.use('/api/auth', (req, res) => {
          const fullPath = '/api/auth' + req.url
          const proxyReq = http.request({
            hostname: 'localhost',
            port: 3211,
            path: fullPath,
            method: req.method,
            headers: { ...req.headers, host: 'localhost:3211' }
          }, proxyRes => {
            res.writeHead(proxyRes.statusCode, proxyRes.headers)
            proxyRes.pipe(res)
          })
          proxyReq.on('error', () => {
            res.writeHead(503, { 'Content-Type': 'application/json' })
            res.end(JSON.stringify({ ok: false, error: 'Auth server non raggiungibile. Avvia: node server/claude-proxy.mjs' }))
          })
          req.pipe(proxyReq)
        })

        // Endpoint per ottenere info token (non il token stesso)
        server.middlewares.use('/api/claude-token', (req, res) => {
          const oauth = getOAuthToken()
          if (oauth) {
            res.setHeader('Content-Type', 'application/json')
            // Never expose the actual token to the browser
            res.end(JSON.stringify({
              available: true,
              expiresAt: oauth.expiresAt,
              subscriptionType: oauth.subscriptionType,
              rateLimitTier: oauth.rateLimitTier
            }))
          } else {
            res.statusCode = 404
            res.end(JSON.stringify({ error: 'No Claude Code credentials found' }))
          }
        })

        // Proxy per chiamate API - bypassa CORS
        server.middlewares.use('/api/chat', (req, res) => {
          if (req.method !== 'POST') {
            res.statusCode = 405
            res.end(JSON.stringify({ error: 'Method not allowed' }))
            return
          }

          let body = ''
          req.on('data', chunk => body += chunk)
          req.on('end', () => {
            try {
              const data = JSON.parse(body)
              const oauth = getOAuthToken()

              // Determina auth: OAuth o API key dal client
              const authToken = oauth?.accessToken || data.apiKey
              const isOAuth = !!oauth?.accessToken && !data.apiKey

              if (!authToken) {
                res.statusCode = 401
                res.end(JSON.stringify({ error: 'No authentication available' }))
                return
              }

              // Rimuovi apiKey dal body (non serve per API)
              delete data.apiKey

              // Beta headers
              const betas = []
              if (isOAuth) betas.push('oauth-2025-04-20')
              if (data.thinking) betas.push('interleaved-thinking-2025-05-14')

              const headers = {
                'Content-Type': 'application/json',
                'anthropic-version': '2023-06-01',
                ...(isOAuth
                  ? { 'Authorization': `Bearer ${authToken}` }
                  : { 'x-api-key': authToken }
                ),
                ...(betas.length > 0 && { 'anthropic-beta': betas.join(',') })
              }

              const apiReq = https.request({
                hostname: 'api.anthropic.com',
                port: 443,
                path: '/v1/messages',
                method: 'POST',
                headers
              }, apiRes => {
                res.statusCode = apiRes.statusCode
                // Stream response headers
                Object.entries(apiRes.headers).forEach(([k, v]) => {
                  if (!['transfer-encoding', 'connection'].includes(k.toLowerCase())) {
                    res.setHeader(k, v)
                  }
                })
                // Stream response body
                apiRes.pipe(res)
              })

              apiReq.on('error', err => {
                res.statusCode = 500
                res.end(JSON.stringify({ error: err.message }))
              })

              apiReq.write(JSON.stringify(data))
              apiReq.end()
            } catch (e) {
              res.statusCode = 400
              res.end(JSON.stringify({ error: e.message }))
            }
          })
        })
      }
    }
  ],
  server: {
    port: 3000
  }
})
