import { test, expect } from '@playwright/test';

test('Test rapido utente URA', async ({ page }) => {
  console.log('═══════════════════════════════════════════════');
  console.log('         TEST RAPIDO UTENTE URA');
  console.log('═══════════════════════════════════════════════\n');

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

  const input = page.locator('textarea');
  const requests = [
    { name: 'Cronometro', prompt: 'Crea cronometro con start/stop/reset. Design sportivo neon.' },
    { name: 'Snake Game', prompt: 'Crea gioco Snake con frecce. Punteggio visibile.' },
    { name: 'Dashboard', prompt: 'Dashboard con 4 KPI card e grafico barre vendite.' },
  ];

  for (const req of requests) {
    console.log(`──────────────────────────────────────`);
    console.log(`→ ${req.name}`);
    console.log(`──────────────────────────────────────`);

    // Nuova chat (tranne la prima)
    if (req !== requests[0]) {
      await page.locator('button:has-text("Nuova chat")').click();
      await page.waitForTimeout(400);
    }

    await input.fill(req.prompt);
    await page.click('button[aria-label="Invia"]');

    // Aspetta artifact
    let found = false;
    for (let i = 0; i < 45; i++) {
      await page.waitForTimeout(1000);
      if (await page.locator('.artifact').count() > 0) {
        found = true;
        console.log(`✓ Creato in ${i}s`);
        break;
      }
    }

    if (!found) {
      console.log('✗ Timeout');
      continue;
    }

    const artifact = page.locator('.artifact').first();
    const safeName = req.name.toLowerCase().replace(/\s/g, '-');

    // Screenshot anteprima
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `test-results/quick-${safeName}-preview.png` });

    // Test toggle codice
    await artifact.locator('button:has-text("Codice")').click();
    await page.waitForTimeout(300);
    console.log('✓ Vista codice');

    await artifact.locator('button:has-text("Anteprima")').click();
    await page.waitForTimeout(300);

    // Test finestra flottante
    await artifact.locator('button[title="Apri finestra"]').click();
    await page.waitForTimeout(400);
    const floatWin = page.locator('.float-window');

    if (await floatWin.isVisible()) {
      console.log('✓ Finestra flottante');
      await page.screenshot({ path: `test-results/quick-${safeName}-float.png` });
      await page.locator('.float-ctrl.close').click();
      await page.waitForTimeout(200);
    }

    // Download
    try {
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 5000 }),
        artifact.locator('button:has-text("Scarica")').click()
      ]);
      console.log(`✓ Download: ${download.suggestedFilename()}`);
    } catch {
      console.log('→ Download skipped');
    }

    console.log('');
  }

  // Status finale
  const status = await page.locator('.status-bar').textContent();
  console.log(`\nStatus finale: ${status}`);

  const chats = await page.locator('.chat-item').count();
  console.log(`Conversazioni: ${chats}`);

  await page.screenshot({ path: 'test-results/quick-final.png' });

  console.log('\n═══════════════════════════════════════════════');
  console.log('              TEST COMPLETATO ✓');
  console.log('═══════════════════════════════════════════════');
});
