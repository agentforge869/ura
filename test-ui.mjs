/**
 * URA UI Test — Testa l'interfaccia come utente reale.
 * Usa Playwright per navigare, cliccare, digitare, screenshottare.
 */
import { chromium } from 'playwright'
import { writeFileSync, mkdirSync } from 'fs'

const URL = 'http://localhost:3000'
const DIR = './test-screenshots'

mkdirSync(DIR, { recursive: true })

let step = 0
async function shot(page, name) {
  step++
  const path = `${DIR}/${String(step).padStart(2,'0')}-${name}.png`
  await page.screenshot({ path, fullPage: false })
  console.log(`[${step}] ${name} → ${path}`)
  return path
}

async function main() {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] })
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()

  // Ignora errori console non critici
  page.on('console', msg => {
    if (msg.type() === 'error') console.log(`  [CONSOLE ERROR] ${msg.text()}`)
  })

  console.log('\n=== URA UI TEST ===\n')

  // 1. Pagina iniziale
  await page.goto(URL, { waitUntil: 'networkidle' })
  await page.waitForTimeout(500)
  await shot(page, 'welcome')

  // 2. Verifica elementi presenti
  const checks = {
    'sidebar': await page.locator('.sidebar').count(),
    'new-chat-btn': await page.locator('.new-chat-btn').count(),
    'search-box': await page.locator('.search-box').count(),
    'model-chip': await page.locator('.model-chip').count(),
    'welcome': await page.locator('.welcome').count(),
    'suggestions': await page.locator('.sug').count(),
    'input-box': await page.locator('.input-box').count(),
    'send-btn': await page.locator('.send-btn').count(),
    'icon-btn (theme+settings)': await page.locator('.icon-btn').count(),
    'topbar': await page.locator('.topbar').count(),
    'topbar-badge': await page.locator('.topbar-badge').count(),
  }
  console.log('\n[ELEMENTI]')
  for (const [k, v] of Object.entries(checks)) {
    console.log(`  ${v > 0 ? 'OK' : 'MANCA'} ${k}: ${v}`)
  }

  // 3. Test tema toggle
  await page.locator('.icon-btn').nth(0).click() // primo icon-btn = theme (nell'ordine DOM della sidebar)
  await page.waitForTimeout(300)
  const themeAfter = await page.evaluate(() => document.documentElement.getAttribute('data-theme'))
  console.log(`\n[TEMA] dopo toggle: ${themeAfter}`)
  await shot(page, 'light-theme')
  // Torna a dark
  await page.locator('.icon-btn').nth(0).click()
  await page.waitForTimeout(200)

  // 4. Test model dropdown
  await page.locator('.model-chip').click()
  await page.waitForTimeout(300)
  const dropdownVisible = await page.locator('.model-dropdown').count()
  console.log(`\n[MODEL DROPDOWN] visibile: ${dropdownVisible > 0 ? 'OK' : 'MANCA'}`)
  await shot(page, 'model-dropdown')
  // Chiudi
  await page.locator('.model-chip').click()
  await page.waitForTimeout(200)

  // 5. Test impostazioni
  // Il settings button è l'ultimo icon-btn nella sidebar
  const iconBtns = page.locator('.sidebar .icon-btn')
  const settingsBtn = iconBtns.last()
  await settingsBtn.click()
  await page.waitForTimeout(400)
  const modalVisible = await page.locator('.modal').count()
  console.log(`\n[SETTINGS MODAL] visibile: ${modalVisible > 0 ? 'OK' : 'MANCA'}`)
  if (modalVisible > 0) {
    await shot(page, 'settings-modal')

    // Verifica sezioni
    const sections = await page.locator('.setting-section h3').allTextContents()
    console.log(`  Sezioni: ${sections.join(', ')}`)

    // Toggle thinking
    const toggles = page.locator('.toggle')
    const toggleCount = await toggles.count()
    console.log(`  Toggle count: ${toggleCount}`)
    if (toggleCount > 0) {
      await toggles.first().click()
      await page.waitForTimeout(300)
      await shot(page, 'settings-thinking-on')
      // Verifica slider budget appare
      const sliderVisible = await page.locator('.slider').count()
      console.log(`  Slider budget visibile: ${sliderVisible > 0 ? 'OK' : 'MANCA'}`)
      // Toggle off
      await toggles.first().click()
      await page.waitForTimeout(200)
    }

    // Chiudi settings
    await page.locator('.modal-close').click()
    await page.waitForTimeout(300)
  }

  // 6. Invia messaggio
  console.log('\n[CHAT TEST] invio messaggio...')
  const textarea = page.locator('.input-box textarea')
  await textarea.click()
  await textarea.fill('Crea un bottone rosso che dice "Ciao Mondo" con hover effect')
  await shot(page, 'message-typed')

  await page.locator('.send-btn').click()
  console.log('  Messaggio inviato, attendo streaming...')

  // Attendi che appaia il messaggio AI
  await page.waitForSelector('.msg-ai', { timeout: 10000 }).catch(() => console.log('  TIMEOUT: nessun messaggio AI'))

  // Attendi un po' di streaming
  await page.waitForTimeout(3000)
  await shot(page, 'streaming')

  // Attendi fine streaming (max 30s)
  let waited = 0
  while (waited < 30000) {
    const isStreaming = await page.locator('.streaming').count()
    if (isStreaming === 0) break
    await page.waitForTimeout(1000)
    waited += 1000
  }
  console.log(`  Streaming completato in ~${waited / 1000}s`)
  await page.waitForTimeout(500)
  await shot(page, 'response-complete')

  // 7. Verifica artifact
  const artifactCount = await page.locator('.artifact').count()
  console.log(`\n[ARTIFACT] trovati: ${artifactCount}`)
  if (artifactCount > 0) {
    await shot(page, 'artifact-visible')

    // Test tab Codice
    const codeBtn = page.locator('.art-btn').filter({ hasText: 'Codice' }).first()
    if (await codeBtn.count()) {
      await codeBtn.click()
      await page.waitForTimeout(300)
      await shot(page, 'artifact-code-view')
    }

    // Test tab Anteprima
    const previewBtn = page.locator('.art-btn').filter({ hasText: 'Anteprima' }).first()
    if (await previewBtn.count()) {
      await previewBtn.click()
      await page.waitForTimeout(500)
      await shot(page, 'artifact-preview')
    }

    // Test fullscreen
    const expandBtn = page.locator('.art-btn svg').first()
    if (await expandBtn.count()) {
      await expandBtn.click()
      await page.waitForTimeout(500)
      const fsVisible = await page.locator('.art-fs').count()
      console.log(`  Fullscreen: ${fsVisible > 0 ? 'OK' : 'MANCA'}`)
      if (fsVisible > 0) {
        await shot(page, 'artifact-fullscreen')
        // Chiudi
        await page.keyboard.press('Escape')
        await page.waitForTimeout(300)
      }
    }
  }

  // 8. Verifica sidebar aggiornata (conversazione creata)
  const convItems = await page.locator('.conv-title').count()
  console.log(`\n[SIDEBAR] conversazioni: ${convItems}`)
  await shot(page, 'sidebar-with-conv')

  // 9. Verifica message actions
  const msgActions = await page.locator('.msg-actions').count()
  console.log(`\n[MSG ACTIONS] trovati: ${msgActions}`)
  // Hover su un messaggio per mostrare azioni
  const firstMsg = page.locator('.msg').first()
  await firstMsg.hover()
  await page.waitForTimeout(300)
  await shot(page, 'message-hover-actions')

  // 10. Test nuova chat
  await page.locator('.new-chat-btn').click()
  await page.waitForTimeout(300)
  const welcomeBack = await page.locator('.welcome').count()
  console.log(`\n[NUOVA CHAT] welcome visibile: ${welcomeBack > 0 ? 'OK' : 'MANCA'}`)
  const convCount = await page.locator('.conv-title').count()
  console.log(`  Conversazioni in sidebar: ${convCount}`)
  await shot(page, 'new-chat-created')

  // 11. Test search
  await page.locator('.search-box input').fill('bottone')
  await page.waitForTimeout(300)
  const searchResults = await page.locator('.conv-title').count()
  console.log(`\n[SEARCH] risultati per "bottone": ${searchResults}`)
  await shot(page, 'search-results')
  // Clear search
  await page.locator('.search-box input').fill('')

  // 12. Test rename
  const renameBtn = page.locator('.conv-action').first()
  if (await renameBtn.count()) {
    // Hover sulla prima conv per mostrare azioni
    await page.locator('.conv-item').first().hover()
    await page.waitForTimeout(200)
    await page.locator('.conv-action').first().click()
    await page.waitForTimeout(300)
    const renameInput = page.locator('.conv-rename')
    if (await renameInput.count()) {
      await renameInput.fill('Test Bottone Rosso')
      await renameInput.press('Enter')
      await page.waitForTimeout(300)
      console.log('\n[RENAME] completato')
      await shot(page, 'renamed-conv')
    }
  }

  // 13. Mobile responsive test
  await page.setViewportSize({ width: 375, height: 812 })
  await page.waitForTimeout(300)
  await shot(page, 'mobile-view')

  // Check menu button visible
  const menuBtn = page.locator('.menu-btn')
  const menuVisible = await menuBtn.isVisible()
  console.log(`\n[MOBILE] menu button: ${menuVisible ? 'OK' : 'MANCA'}`)

  if (menuVisible) {
    await menuBtn.click()
    await page.waitForTimeout(400)
    await shot(page, 'mobile-sidebar-open')
    // Close
    await page.locator('.sidebar-overlay').click()
    await page.waitForTimeout(300)
  }

  // 14. Delete conversation
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(300)

  console.log('\n=== RISULTATI ===')
  console.log(`Screenshot salvati in ${DIR}/`)
  console.log('Test completato.')

  await browser.close()
}

main().catch(e => { console.error('FATAL:', e.message); process.exit(1) })
