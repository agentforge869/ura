/**
 * Test rapido dei fix applicati.
 */
import { chromium } from 'playwright'
import { mkdirSync } from 'fs'

const URL = 'http://localhost:3000'
const DIR = './test-fix-screenshots'
mkdirSync(DIR, { recursive: true })

let n = 0
async function shot(page, name) {
  n++
  const p = `${DIR}/${String(n).padStart(2,'0')}-${name}.png`
  await page.screenshot({ path: p })
  console.log(`[${n}] ${name}`)
}

async function main() {
  const browser = await chromium.launch({ headless: true })
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()

  // Clear localStorage per test pulito
  await page.goto(URL)
  await page.evaluate(() => localStorage.clear())
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(500)

  // 1. Welcome - verifica model chip
  await shot(page, 'welcome-clean')

  // 2. Invia messaggio con Haiku (no rate limit)
  // Prima cambio modello a Haiku
  await page.locator('.model-chip').click()
  await page.waitForTimeout(200)
  await page.locator('.model-opt').filter({ hasText: 'Haiku' }).click()
  await page.waitForTimeout(200)
  await shot(page, 'model-haiku-selected')

  // 3. Invia messaggio semplice
  const textarea = page.locator('.input-box textarea')
  await textarea.fill('Crea un bottone verde che dice "Click me" con animazione hover')
  await page.locator('.send-btn').click()
  console.log('Messaggio inviato (Haiku)...')

  await page.waitForSelector('.msg-ai', { timeout: 10000 }).catch(() => {})

  // Attendi fine streaming
  let t = 0
  while (t < 45000) {
    const s = await page.locator('.streaming').count()
    if (s === 0) break
    await page.waitForTimeout(500)
    t += 500
  }
  console.log(`Streaming completato (~${t/1000}s)`)
  await page.waitForTimeout(500)
  await shot(page, 'haiku-response')

  // 4. Verifica artifact
  const artCount = await page.locator('.artifact').count()
  console.log(`Artifact trovati: ${artCount}`)
  if (artCount > 0) {
    await shot(page, 'artifact-inline')

    // Test code view
    await page.locator('.art-btn').filter({ hasText: 'Codice' }).first().click()
    await page.waitForTimeout(300)
    await shot(page, 'artifact-code')

    // Back to preview
    await page.locator('.art-btn').filter({ hasText: 'Anteprima' }).first().click()
    await page.waitForTimeout(300)

    // Test fullscreen
    const expandBtns = page.locator('.art-actions .art-btn').last()
    await expandBtns.click()
    await page.waitForTimeout(500)
    const fs = await page.locator('.art-fs').count()
    if (fs > 0) {
      await shot(page, 'artifact-fullscreen')
      await page.keyboard.press('Escape')
      await page.waitForTimeout(300)
    }

    // Test download
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 3000 }).catch(() => null),
      page.locator('.art-btn').filter({ hasText: 'Scarica' }).first().click()
    ])
    console.log(`Download: ${download ? 'OK' : 'no event (normal in headless)'}`)
  }

  // 5. Verifica message actions (hover)
  await page.locator('.msg-ai').first().hover()
  await page.waitForTimeout(300)
  await shot(page, 'message-actions')

  // 6. Verifica sidebar ha conversazione con titolo
  const title = await page.locator('.conv-title').first().textContent().catch(() => '(none)')
  console.log(`Titolo conversazione: "${title}"`)
  await shot(page, 'sidebar-with-title')

  // 7. Test settings
  await page.locator('.sidebar .icon-btn').last().click()
  await page.waitForTimeout(300)
  await shot(page, 'settings')

  // Toggle thinking ON
  await page.locator('.toggle').click()
  await page.waitForTimeout(300)
  await shot(page, 'settings-thinking-on')

  // Close
  await page.locator('.modal-close').click()
  await page.waitForTimeout(200)

  // 8. Test light theme
  const themeBtn = page.locator('.sidebar .icon-btn').nth(0)
  await themeBtn.click()
  await page.waitForTimeout(300)
  await shot(page, 'light-theme')
  await themeBtn.click()
  await page.waitForTimeout(200)

  // 9. Mobile test
  await page.setViewportSize({ width: 375, height: 812 })
  await page.waitForTimeout(300)
  await shot(page, 'mobile')

  // Open sidebar
  await page.locator('.menu-btn').click()
  await page.waitForTimeout(400)
  await shot(page, 'mobile-sidebar')

  // Close overlay by clicking right side
  await page.mouse.click(350, 400)
  await page.waitForTimeout(400)
  const sidebarStillOpen = await page.locator('.sidebar.open').count()
  console.log(`Sidebar closed after overlay click: ${sidebarStillOpen === 0 ? 'OK' : 'FAIL (still open)'}`)
  await shot(page, 'mobile-sidebar-closed')

  // 10. Test errore forzato (invalid model)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(200)
  await page.locator('.new-chat-btn').click()
  await page.waitForTimeout(200)

  // Forza errore mandando a un modello inesistente via console
  await page.evaluate(async () => {
    const res = await fetch('/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'invalid-model', max_tokens: 10, stream: false, messages: [{ role: 'user', content: 'test' }] })
    })
    window.__testError = { status: res.status, body: await res.text() }
  })
  const errResult = await page.evaluate(() => window.__testError)
  console.log(`Error test: status=${errResult?.status}, body=${errResult?.body?.slice(0, 100)}`)

  console.log('\n=== TEST COMPLETATO ===')
  await browser.close()
}

main().catch(e => { console.error('FATAL:', e.message); process.exit(1) })
