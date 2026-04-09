import { test, expect } from '@playwright/test';

test('test con Haiku', async ({ page }) => {
  await page.goto('http://localhost:3000');

  // Imposta Haiku come modello
  await page.evaluate(() => {
    const settings = JSON.parse(localStorage.getItem('ura_settings') || '{}');
    settings.model = 'haiku';
    localStorage.setItem('ura_settings', JSON.stringify(settings));
    localStorage.removeItem('ura_conversations');
  });
  await page.reload();
  await page.waitForTimeout(1000);

  console.log('=== MODELLO HAIKU ===');
  await page.screenshot({ path: 'test-results/haiku-1.png' });

  const input = page.locator('textarea');
  await input.fill('Crea un timer countdown di 5 secondi con pulsante START. Design minimale dark.');

  await page.click('button[aria-label="Invia"]');
  console.log('Richiesta inviata');

  // Aspetta risposta
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(1000);

    const toast = page.locator('.toast');
    if (await toast.isVisible()) {
      console.log(`[${i}s] Toast: ${await toast.textContent()}`);
    }

    const aiMsg = page.locator('.msg-ai .msg-content');
    const content = await aiMsg.textContent().catch(() => '');

    if (content && content.length > 100) {
      console.log(`[${i}s] ✓ Risposta (${content.length} chars)`);
      await page.screenshot({ path: 'test-results/haiku-2-response.png' });
      break;
    }

    const err = page.locator('.msg-error');
    if (await err.isVisible()) {
      console.log(`[${i}s] ✗ Errore: ${await err.textContent()}`);
      await page.screenshot({ path: 'test-results/haiku-2-error.png' });
      return;
    }
  }

  // Verifica artifact
  const artifact = page.locator('.artifact').first();
  if (await artifact.isVisible()) {
    console.log('✓ Artifact presente');
    await page.screenshot({ path: 'test-results/haiku-3-artifact.png' });

    // Prova interazione
    const iframe = artifact.locator('iframe');
    const frame = await iframe.contentFrame();
    if (frame) {
      const btn = frame.locator('button').first();
      if (await btn.count() > 0) {
        await btn.click();
        console.log('✓ Cliccato pulsante nel timer');
        await page.waitForTimeout(3000);
        await page.screenshot({ path: 'test-results/haiku-4-running.png' });
      }
    }

    // Test floating window
    const floatBtn = artifact.locator('button[title="Apri finestra"]');
    await floatBtn.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'test-results/haiku-5-float.png' });

    const floatWin = page.locator('.float-window');
    if (await floatWin.isVisible()) {
      console.log('✓ Finestra flottante OK');

      // Minimize
      await page.locator('.float-ctrl.minimize').click();
      await page.waitForTimeout(300);
      console.log('✓ Minimizzato');
      await page.screenshot({ path: 'test-results/haiku-6-minimized.png' });

      // Restore
      await page.locator('.float-icon').dblclick();
      await page.waitForTimeout(300);
      console.log('✓ Ripristinato');

      // Close
      await page.locator('.float-ctrl.close').click();
      console.log('✓ Chiuso');
    }
  } else {
    console.log('✗ Nessun artifact');
    // Verifica contenuto testuale
    const content = await page.locator('.msg-ai .msg-content').textContent();
    console.log('Contenuto:', content.slice(0, 200));
  }

  await page.screenshot({ path: 'test-results/haiku-final.png' });
  console.log('=== TEST COMPLETATO ===');
});
