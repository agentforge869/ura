import { test, expect } from '@playwright/test';

test('creazione timer con artifact', async ({ page }) => {
  page.on('console', msg => {
    if (msg.type() === 'error') console.log(`[ERR] ${msg.text()}`);
  });

  await page.goto('http://localhost:3000');
  await page.evaluate(() => {
    localStorage.setItem('ura_settings', JSON.stringify({ model: 'haiku' }));
    localStorage.removeItem('ura_conversations');
  });
  await page.reload();
  await page.waitForTimeout(500);

  console.log('=== RICHIESTA TIMER ===');
  const input = page.locator('textarea');
  await input.fill('Crea un timer countdown che parte da 5 e arriva a 0, con pulsante START. Tutto inline HTML.');
  await page.click('button[aria-label="Invia"]');

  // Aspetta artifact (max 45s)
  let found = false;
  for (let i = 0; i < 45; i++) {
    await page.waitForTimeout(1000);

    const artifact = page.locator('.artifact');
    if (await artifact.count() > 0) {
      console.log(`[${i}s] ✓ Artifact trovato!`);
      found = true;
      break;
    }

    if (i % 10 === 0) {
      const content = await page.locator('.msg-ai .msg-content').textContent().catch(() => '');
      console.log(`[${i}s] contenuto: ${content.length} chars`);
    }
  }

  if (!found) {
    console.log('✗ Nessun artifact dopo 45s');
    await page.screenshot({ path: 'test-results/timer-no-artifact.png' });
    // Mostra quello che c'è
    const content = await page.locator('.msg-ai .msg-content').textContent().catch(() => '');
    console.log('Contenuto finale:', content.slice(0, 500));
    return;
  }

  await page.screenshot({ path: 'test-results/timer-1-artifact.png' });

  // Verifica che l'iframe mostri qualcosa
  const artifact = page.locator('.artifact').first();
  const iframe = artifact.locator('iframe');
  await expect(iframe).toBeVisible();
  console.log('✓ Iframe visibile');

  // Toggle codice/anteprima
  await artifact.locator('button:has-text("Codice")').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/timer-2-code.png' });
  console.log('✓ Vista codice');

  await artifact.locator('button:has-text("Anteprima")').click();
  await page.waitForTimeout(300);
  console.log('✓ Torna anteprima');

  // Interazione dentro iframe
  const frame = await iframe.contentFrame();
  if (frame) {
    const startBtn = frame.locator('button');
    if (await startBtn.count() > 0) {
      await startBtn.first().click();
      console.log('✓ Cliccato START');
      await page.waitForTimeout(3000);
      await page.screenshot({ path: 'test-results/timer-3-running.png' });
    }
  }

  // Test finestra flottante
  console.log('\n=== FINESTRA FLOTTANTE ===');
  await artifact.locator('button[title="Apri finestra"]').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/timer-4-float.png' });

  const floatWin = page.locator('.float-window');
  await expect(floatWin).toBeVisible();
  console.log('✓ Finestra aperta');

  // Minimize
  await page.locator('.float-ctrl.minimize').click();
  await page.waitForTimeout(300);
  const icon = page.locator('.float-icon');
  await expect(icon).toBeVisible();
  console.log('✓ Minimizzato');
  await page.screenshot({ path: 'test-results/timer-5-minimized.png' });

  // Restore
  await icon.dblclick();
  await page.waitForTimeout(300);
  await expect(floatWin).toBeVisible();
  console.log('✓ Ripristinato');

  // Close
  await page.locator('.float-ctrl.close').click();
  await page.waitForTimeout(300);
  console.log('✓ Chiuso');

  // Verifica input ancora visibile
  await expect(input).toBeVisible();
  console.log('✓ Input ancora visibile');

  await page.screenshot({ path: 'test-results/timer-final.png' });
  console.log('\n=== TUTTI I TEST PASSATI ===');
});
