#!/usr/bin/env node
/**
 * URA Production Server — Avvia proxy + tunnel in un colpo solo
 *
 * Uso: node server/start-production.mjs
 *
 * Funzionalità:
 * - Avvia il proxy su porta 3211 (serve frontend + API + auth + payments)
 * - Lancia cloudflared tunnel per esporre tutto su internet
 * - Salva la URL pubblica in ~/.ura/tunnel-url.txt
 * - Auto-restart se il processo muore
 */

import { spawn, execSync } from 'child_process'
import fs from 'fs'
import path from 'path'
import os from 'os'

const URA_DIR = path.join(os.homedir(), '.ura')
const URL_FILE = path.join(URA_DIR, 'tunnel-url.txt')

// Assicura che la directory esista
if (!fs.existsSync(URA_DIR)) fs.mkdirSync(URA_DIR, { recursive: true })

// Avvia proxy
console.log('[URA] Avvio proxy server...')
const proxy = spawn('node', ['server/claude-proxy.mjs'], {
  stdio: ['ignore', 'inherit', 'inherit'],
  cwd: process.cwd(),
})

proxy.on('exit', (code) => {
  console.error(`[URA] Proxy terminato con codice ${code} — riavvio...`)
  setTimeout(() => process.exit(1), 2000) // PM2 o simile riavvia
})

// Attendi che il proxy sia pronto
await new Promise(r => setTimeout(r, 3000))

// Avvia tunnel
console.log('[URA] Avvio tunnel cloudflared...')
const tunnel = spawn('cloudflared', ['tunnel', '--url', 'http://localhost:3211'], {
  stdio: ['ignore', 'pipe', 'pipe'],
})

let tunnelUrl = null

function handleOutput(data) {
  const text = data.toString()
  const match = text.match(/https:\/\/[^\s]+\.trycloudflare\.com/)
  if (match && !tunnelUrl) {
    tunnelUrl = match[0]
    fs.writeFileSync(URL_FILE, tunnelUrl)
    console.log(`\n[URA] LIVE: ${tunnelUrl}\n`)
    console.log(`[URA] URL salvata in ${URL_FILE}`)
  }
}

tunnel.stdout.on('data', handleOutput)
tunnel.stderr.on('data', handleOutput)

tunnel.on('exit', (code) => {
  console.error(`[URA] Tunnel terminato con codice ${code} — riavvio...`)
  setTimeout(() => process.exit(1), 2000)
})

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n[URA] Shutdown...')
  tunnel.kill()
  proxy.kill()
  process.exit(0)
})

process.on('SIGTERM', () => {
  tunnel.kill()
  proxy.kill()
  process.exit(0)
})

console.log('[URA] Server di produzione attivo. Ctrl+C per fermare.')
