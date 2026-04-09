import { test, expect } from '@playwright/test';

test('Test sistema segnalibri', async ({ page }) => {
  console.log('═══════════════════════════════════════');
  console.log('         TEST SEGNALIBRI');
  console.log('═══════════════════════════════════════\n');

  await page.goto('http://localhost:3000');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(500);

  // Imposta Haiku
  await page.click('button[title="Impostazioni"]');
  await page.waitForTimeout(200);
  await page.locator('select.select').nth(1).selectOption('haiku');
  await page.click('.modal-close');
  console.log('✓ Modello: Haiku\n');

  // Invia messaggio
  const input = page.locator('textarea');
  await input.fill('Dimmi 3 curiosità interessanti sulla programmazione');
  await page.click('button[aria-label="Invia"]');
  console.log('→ Richiesta inviata\n');

  // Aspetta risposta
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(1000);
    const streaming = await page.locator('.msg-ai.streaming').count();
    if (streaming === 0 && i > 3) {
      console.log(`✓ Risposta ricevuta in ${i}s`);
      break;
    }
  }
  await page.waitForTimeout(500);

  // Verifica pulsante segnalibro
  const bookmarkBtn = page.locator('.bookmark-btn').first();
  if (await bookmarkBtn.count() > 0) {
    console.log('✓ Pulsante segnalibro presente');

    // Click per aprire color picker
    await bookmarkBtn.click();
    await page.waitForTimeout(200);

    const colorPicker = page.locator('.color-picker');
    if (await colorPicker.isVisible()) {
      console.log('✓ Color picker aperto');
      await page.screenshot({ path: 'test-results/bookmark-1-picker.png' });

      // Seleziona colore verde
      await page.locator('.color-dot').nth(1).click();
      await page.waitForTimeout(300);
      console.log('✓ Colore selezionato (verde)');
    }
  }

  // Verifica indicatore segnalibro
  const indicator = page.locator('.bookmark-indicator');
  if (await indicator.count() > 0) {
    console.log('✓ Indicatore segnalibro visibile');
  }

  // Verifica messaggio ha bordo colorato
  const bookmarked = page.locator('.msg.bookmarked');
  if (await bookmarked.count() > 0) {
    console.log('✓ Messaggio evidenziato');
  }

  await page.screenshot({ path: 'test-results/bookmark-2-marked.png' });

  // Apri pannello segnalibri
  console.log('\n→ Test pannello segnalibri...');
  const toggleBtn = page.locator('.bookmark-toggle');
  await toggleBtn.click();
  await page.waitForTimeout(300);

  const panel = page.locator('.bookmark-panel');
  if (await panel.isVisible()) {
    console.log('✓ Pannello aperto');
    await page.screenshot({ path: 'test-results/bookmark-3-panel.png' });

    // Verifica contenuto
    const items = page.locator('.bookmark-item');
    const count = await items.count();
    console.log(`✓ Segnalibri nel pannello: ${count}`);

    // Test copia
    const copyBtn = panel.locator('button[title="Copia"]').first();
    if (await copyBtn.count() > 0) {
      await copyBtn.click();
      console.log('✓ Click copia');
    }

    // Chiudi pannello
    await page.locator('.bookmark-close').click();
    await page.waitForTimeout(200);
    console.log('✓ Pannello chiuso');
  }

  // Badge nel toggle
  const badge = page.locator('.bookmark-toggle .bookmark-badge');
  if (await badge.count() > 0) {
    const badgeText = await badge.textContent();
    console.log(`✓ Badge: ${badgeText}`);
  }

  await page.screenshot({ path: 'test-results/bookmark-final.png' });

  console.log('\n═══════════════════════════════════════');
  console.log('          TEST COMPLETATO');
  console.log('═══════════════════════════════════════');
});
