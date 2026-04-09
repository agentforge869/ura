import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'
import os from 'os'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'claude-oauth-token',
      configureServer(server) {
        // Endpoint per ottenere il token OAuth di Claude Code
        server.middlewares.use('/api/claude-token', (req, res) => {
          try {
            const credPath = path.join(os.homedir(), '.claude', '.credentials.json')
            if (fs.existsSync(credPath)) {
              const creds = JSON.parse(fs.readFileSync(credPath, 'utf8'))
              const oauth = creds.claudeAiOauth
              if (oauth?.accessToken) {
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({
                  token: oauth.accessToken,
                  expiresAt: oauth.expiresAt,
                  subscriptionType: oauth.subscriptionType,
                  rateLimitTier: oauth.rateLimitTier
                }))
                return
              }
            }
            res.statusCode = 404
            res.end(JSON.stringify({ error: 'No Claude Code credentials found' }))
          } catch (e) {
            res.statusCode = 500
            res.end(JSON.stringify({ error: e.message }))
          }
        })
      }
    }
  ],
  server: {
    port: 3000,
    proxy: {
      // Usa il nuovo proxy claude-p che bypassa i rate limits
      '/v1': 'http://localhost:3211'
    }
  }
})
