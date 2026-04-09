/**
 * URA Claude Proxy - Clean API via claude -p
 *
 * Avvia: node server/claude-proxy.mjs
 * Porta: 3211
 *
 * Esegue claude -p da una temp directory (senza CLAUDE.md) per avere:
 * - OAuth auth funzionante (Claude Max)
 * - System prompt custom rispettato
 * - Nessuna interferenza da CLAUDE.md
 * - Tutti i modelli (Haiku, Sonnet, Opus) senza rate limit API
 */

import http from 'http'
import https from 'https'
import { spawn } from 'child_process'
import os from 'os'
import path from 'path'
import fs from 'fs'

const PORT = 3211
const ANTHROPIC_API = 'api.anthropic.com'

// Model mapping
const MODEL_MAP = {
  sonnet: 'claude-sonnet-4-6',
  opus: 'claude-opus-4-6',
  haiku: 'claude-haiku-4-5-20251001',
}

// Streaming via API diretta (per web search)
async function streamViaAPI({ model, messages, system, maxTokens, webSearch, oauthToken, res }) {
  const modelId = MODEL_MAP[model] || MODEL_MAP.haiku

  const body = {
    model: modelId,
    max_tokens: maxTokens || 16384,
    stream: true,
    messages,
  }
  if (system) body.system = system
  if (webSearch) {
    body.tools = [{ type: 'web_search_20250305', name: 'web_search' }]
  }

  const postData = JSON.stringify(body)
  const headers = {
    'Content-Type': 'application/json',
    'x-api-key': oauthToken,
    'anthropic-version': '2023-06-01',
  }
  if (webSearch) {
    headers['anthropic-beta'] = 'web-search-2025-03-05'
  }

  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: ANTHROPIC_API,
      port: 443,
      path: '/v1/messages',
      method: 'POST',
      headers: { ...headers, 'Content-Length': Buffer.byteLength(postData) }
    }, (apiRes) => {
      let buffer = ''

      apiRes.on('data', (chunk) => {
        buffer += chunk.toString()
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6).trim()
          if (data === '[DONE]') continue

          try {
            const event = JSON.parse(data)
            // Forward text deltas
            if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta') {
              res.write(`data: ${JSON.stringify({
                type: 'content_block_delta',
                delta: { type: 'text_delta', text: event.delta.text }
              })}\n\n`)
            }
            // Forward usage
            if (event.type === 'message_delta' && event.usage) {
              res.write(`data: ${JSON.stringify({
                type: 'message_delta',
                usage: event.usage
              })}\n\n`)
            }
          } catch {}
        }
      })

      apiRes.on('end', () => {
        res.write('data: [DONE]\n\n')
        res.end()
        resolve()
      })

      apiRes.on('error', reject)
    })

    req.on('error', reject)
    req.write(postData)
    req.end()
  })
}

// Legge il token OAuth da Claude Code credentials
function getOAuthToken() {
  try {
    const credPath = path.join(os.homedir(), '.claude', '.credentials.json')
    if (fs.existsSync(credPath)) {
      const creds = JSON.parse(fs.readFileSync(credPath, 'utf8'))
      const oauth = creds.claudeAiOauth
      if (oauth?.accessToken && oauth.expiresAt > Date.now()) {
        return oauth.accessToken
      }
    }
  } catch (e) {
    console.error('Error reading OAuth token:', e.message)
  }
  return null
}

const server = http.createServer(async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') {
    res.writeHead(200)
    res.end()
    return
  }

  // Health check
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({
      ok: true,
      proxy: 'claude-p-clean',
      models: ['sonnet', 'opus', 'haiku'],
      method: 'claude -p from temp dir'
    }))
    return
  }

  // API Messages
  if (req.url === '/v1/messages' && req.method === 'POST') {
    let body = ''
    req.on('data', chunk => body += chunk)
    req.on('end', async () => {
      try {
        const data = JSON.parse(body)
        const model = data.model || 'haiku'
        const messages = data.messages || []
        const maxTokens = data.max_tokens || 16384
        const webSearch = data.webSearch || false

        // Ottieni OAuth token
        const oauthToken = getOAuthToken()
        if (!oauthToken) {
          res.writeHead(401, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ error: 'No OAuth token. Run: claude /login' }))
          return
        }

        // Web Search: usa API diretta (claude -p non supporta tools)
        if (webSearch) {
          console.log(`[${new Date().toISOString()}] WEB ${model}: "${messages[messages.length-1]?.content?.slice(0, 50)}..."`)

          res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive'
          })

          try {
            await streamViaAPI({
              model,
              messages,
              system: data.system,
              maxTokens,
              webSearch: true,
              oauthToken,
              res
            })
          } catch (err) {
            console.error('Web search error:', err.message)
            res.write(`data: ${JSON.stringify({
              type: 'content_block_delta',
              delta: { type: 'text_delta', text: '[Errore web search]' }
            })}\n\n`)
            res.write('data: [DONE]\n\n')
            res.end()
          }
          return
        }

        // Standard path: usa claude -p
        // Estrai l'ultimo messaggio utente come prompt
        const lastUserMsg = messages.filter(m => m.role === 'user').pop()
        const prompt = lastUserMsg?.content || ''

        // Costruisci system prompt con history
        let systemParts = []

        if (data.system) {
          systemParts.push(data.system)
        }

        // Conversazione precedente (tutti tranne l'ultimo user msg)
        const history = messages.slice(0, -1)
        if (history.length > 0) {
          const historyText = history.map(m => {
            const role = m.role === 'user' ? 'UTENTE' : 'TU'
            return `${role}: ${m.content}`
          }).join('\n')
          systemParts.push(`IMPORTANTE - Questa è una continuazione della conversazione. Ecco cosa è stato detto:\n${historyText}\n\nRispondi tenendo conto di questo contesto.`)
        }

        const fullSystem = systemParts.join('\n\n')

        // Crea directory unica per questa richiesta (evita cache cross-request)
        const reqId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
        const cleanDir = path.join(os.tmpdir(), `ura_${reqId}`)
        fs.mkdirSync(cleanDir, { recursive: true })

        // Args per claude -p (--no-session-persistence evita cache di sessioni precedenti)
        // --bare = modello nudo, NO CLAUDE.md, NO context di Claude Code
        const args = ['-p', '--bare', '--model', model, '--permission-mode', 'bypassPermissions', '--verbose', '--output-format', 'stream-json']

        // Scrivi system prompt su file (solo quello di URA, nient'altro)
        if (fullSystem) {
          const systemFile = path.join(cleanDir, 'system.txt')
          fs.writeFileSync(systemFile, fullSystem, 'utf8')
          args.push('--system-prompt-file', systemFile)
        }

        console.log(`[${new Date().toISOString()}] ${model}: "${prompt.slice(0, 50)}..."`)

        // Streaming SSE
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive'
        })

        // Esegui da directory pulita (nessun CLAUDE.md)
        // Passa OAuth token come ANTHROPIC_API_KEY per --bare mode
        const claude = spawn('npx', ['@anthropic-ai/claude-code', ...args], {
          shell: true,
          cwd: cleanDir,
          env: { ...process.env, ANTHROPIC_API_KEY: oauthToken }
        })

        // Passa prompt via stdin
        claude.stdin.write(prompt)
        claude.stdin.end()

        let fullText = ''
        let buffer = ''
        let usage = null

        claude.stdout.on('data', (chunk) => {
          buffer += chunk.toString()
          const lines = buffer.split('\n')
          buffer = lines.pop() || ''

          for (const line of lines) {
            if (!line.trim()) continue
            try {
              const event = JSON.parse(line)

              // Messaggio assistente con testo
              if (event.type === 'assistant' && event.message?.content) {
                for (const block of event.message.content) {
                  if (block.type === 'text' && block.text) {
                    fullText += block.text
                    res.write(`data: ${JSON.stringify({
                      type: 'content_block_delta',
                      delta: { type: 'text_delta', text: block.text }
                    })}\n\n`)
                  }
                }
              }

              // Risultato finale con usage
              if (event.type === 'result' && event.usage) {
                usage = {
                  input_tokens: event.usage.input_tokens || 0,
                  output_tokens: event.usage.output_tokens || 0
                }
              }
            } catch {}
          }
        })

        claude.on('close', (code) => {
          if (code !== 0 && !fullText) {
            res.write(`data: ${JSON.stringify({
              type: 'content_block_delta',
              delta: { type: 'text_delta', text: '[Errore nella generazione]' }
            })}\n\n`)
          }

          if (usage) {
            res.write(`data: ${JSON.stringify({
              type: 'message_delta',
              usage
            })}\n\n`)
          }

          res.write('data: [DONE]\n\n')
          res.end()

          // Cleanup directory temporanea
          try { fs.rmSync(cleanDir, { recursive: true, force: true }) } catch {}
        })

        claude.stderr.on('data', (data) => {
          const msg = data.toString()
          // Ignora warning non critici
          if (!msg.includes('Compacted') && !msg.includes('PreCompact') && !msg.includes('Warning:')) {
            console.error('stderr:', msg.slice(0, 200))
          }
        })

        claude.on('error', (err) => {
          console.error('Claude spawn error:', err)
          res.write(`data: ${JSON.stringify({
            type: 'error',
            error: { type: 'spawn_error', message: err.message }
          })}\n\n`)
          res.end()
        })

      } catch (e) {
        console.error('Parse error:', e)
        res.writeHead(400, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ type: 'error', error: { type: 'invalid_request', message: e.message } }))
      }
    })
    return
  }

  res.writeHead(404)
  res.end('Not found')
})

server.listen(PORT, () => {
  console.log(`🚀 URA Claude Proxy (clean) on http://localhost:${PORT}`)
  console.log(`   Method: claude -p from temp dir (no CLAUDE.md)`)
  console.log(`   Models: sonnet, opus, haiku - ALL via Claude Max`)
})
