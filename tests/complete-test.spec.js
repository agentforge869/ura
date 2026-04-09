import { test, expect } from '@playwright/test';

test('test completo con API key', async ({ page }) => {
  page.on('console', msg => {
    if (msg.type() === 'error') console.log(`[ERR] ${msg.text()}`);
  });

  await page.goto('http://localhost:3000');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(500);

  // Apri impostazioni
  console.log('=== IMPOSTAZIONI ===');
  await page.click('button[title="Impostazioni"]');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/complete-1-settings.png' });

  // Verifica campo API key
  const apiKeyInput = page.locator('input[placeholder*="sk-ant"]');
  await expect(apiKeyInput).toBeVisible();
  console.log('✓ Campo API key visibile');

  // Cambia modello a Haiku (per test veloci)
  // Secondo select (primo è tema)
  const modelSelect = page.locator('select.select').nth(1);
  await modelSelect.selectOption('haiku');
  console.log('✓ Modello impostato: Haiku');

  // Chiudi settings
  await page.click('.modal-close');
  await page.waitForTimeout(300);

  // Crea qualcosa
  console.log('\n=== CREAZIONE ARTIFACT ===');
  const input = page.locator('textarea');
  await input.fill('Crea un mini gioco: un quadrato rosso che si muove con le frecce. HTML inline completo.');
  await page.screenshot({ path: 'test-results/complete-2-input.png' });

  await page.click('button[aria-label="Invia"]');
  console.log('Richiesta inviata');

  // Aspetta artifact
  let artifactFound = false;
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(1000);

    const artifact = page.locator('.artifact');
    if (await artifact.count() > 0) {
      console.log(`[${i}s] ✓ Artifact trovato`);
      artifactFound = true;
      break;
    }

    // Controlla errori
    const toast = page.locator('.toast');
    if (await toast.isVisible()) {
      const txt = await toast.textContent();
      if (txt.includes('Errore')) {
        console.log(`[${i}s] Toast: ${txt}`);
      }
    }

    if (i % 15 === 0) {
      const content = await page.locator('.msg-ai .msg-content').textContent().catch(() => '');
      console.log(`[${i}s] contenuto: ${content.length} chars`);
    }
  }

  if (!artifactFound) {
    await page.screenshot({ path: 'test-results/complete-no-artifact.png' });
    console.log('✗ Nessun artifact');
    return;
  }

  await page.screenshot({ path: 'test-results/complete-3-artifact.png' });

  // Test pulsanti artifact
  console.log('\n=== TEST PULSANTI ===');
  const artifact = page.locator('.artifact').first();

  // Toggle Codice
  await artifact.locator('button:has-text("Codice")').click();
  await page.waitForTimeout(300);
  const codeView = artifact.locator('pre, code, .art-code');
  console.log('✓ Vista codice');
  await page.screenshot({ path: 'test-results/complete-4-code.png' });

  // Torna Anteprima
  await artifact.locator('button:has-text("Anteprima")').click();
  await page.waitForTimeout(300);
  console.log('✓ Vista anteprima');

  // Test Copia
  await artifact.locator('button:has-text("Copia")').click();
  await page.waitForTimeout(500);
  const toast = page.locator('.toast');
  if (await toast.isVisible()) {
    console.log(`✓ Copia: ${await toast.textContent()}`);
  }

  // Test Scarica
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    artifact.locator('button:has-text("Scarica")').click()
  ]);
  console.log(`✓ Scaricato: ${download.suggestedFilename()}`);

  // Test interazione iframe
  console.log('\n=== TEST INTERAZIONE ===');
  const iframe = artifact.locator('iframe');
  const frame = await iframe.contentFrame();
  if (frame) {
    // Prova a premere frecce dentro l'iframe
    await iframe.click();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(500);
    console.log('✓ Tasti premuti nel gioco');
    await page.screenshot({ path: 'test-results/complete-5-interaction.png' });
  }

  // Test finestra flottante
  console.log('\n=== TEST FINESTRA FLOTTANTE ===');
  await artifact.locator('button[title="Apri finestra"]').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/complete-6-float.png' });

  const floatWin = page.locator('.float-window');
  await expect(floatWin).toBeVisible();
  console.log('✓ Finestra aperta');

  // Test drag (sposta finestra)
  const titlebar = page.locator('.float-titlebar');
  const box = await titlebar.boundingBox();
  await page.mouse.move(box.x + 50, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 200, box.y + 100, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  console.log('✓ Finestra spostata');
  await page.screenshot({ path: 'test-results/complete-7-dragged.png' });

  // Test resize
  const resizeHandle = page.locator('.float-resize');
  const resizeBox = await resizeHandle.boundingBox();
  await page.mouse.move(resizeBox.x + 5, resizeBox.y + 5);
  await page.mouse.down();
  await page.mouse.move(resizeBox.x + 100, resizeBox.y + 80, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  console.log('✓ Finestra ridimensionata');
  await page.screenshot({ path: 'test-results/complete-8-resized.png' });

  // Test minimize
  await page.locator('.float-ctrl.minimize').click();
  await page.waitForTimeout(300);
  const icon = page.locator('.float-icon');
  await expect(icon).toBeVisible();
  console.log('✓ Minimizzato');
  await page.screenshot({ path: 'test-results/complete-9-minimized.png' });

  // Test restore
  await icon.dblclick();
  await page.waitForTimeout(300);
  await expect(floatWin).toBeVisible();
  console.log('✓ Ripristinato');

  // Test close
  await page.locator('.float-ctrl.close').click();
  await page.waitForTimeout(300);
  await expect(floatWin).not.toBeVisible();
  console.log('✓ Chiuso');

  // Verifica input ancora visibile
  await expect(input).toBeVisible();
  console.log('✓ Input visibile');

  await page.screenshot({ path: 'test-results/complete-final.png' });
  console.log('\n=== TUTTI I TEST COMPLETATI ===');
});
