import { test, expect } from '@playwright/test';

test('test rapido', async ({ page }) => {
  await page.goto('http://localhost:3000');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(1000);

  // Screenshot iniziale
  await page.screenshot({ path: 'test-results/q1-start.png' });
  console.log('Screenshot: q1-start.png');

  const input = page.locator('textarea');
  await input.fill('Ciao, dimmi solo "funziona"');

  await page.click('button[aria-label="Invia"]');
  console.log('Richiesta inviata');

  // Aspetta max 90 secondi
  for (let i = 0; i < 90; i++) {
    await page.waitForTimeout(1000);

    // Check toast
    const toast = page.locator('.toast');
    if (await toast.isVisible()) {
      console.log(`[${i}s] Toast: ${await toast.textContent()}`);
    }

    // Check risposta AI
    const aiMsg = page.locator('.msg-ai .msg-content');
    const content = await aiMsg.textContent().catch(() => '');
    if (content && content.length > 5) {
      console.log(`[${i}s] Risposta: "${content.slice(0, 100)}..."`);
      await page.screenshot({ path: 'test-results/q2-response.png' });
      console.log('SUCCESS!');
      return;
    }

    // Check errore
    const err = page.locator('.msg-error');
    if (await err.isVisible()) {
      console.log(`[${i}s] Errore: ${await err.textContent()}`);
      await page.screenshot({ path: 'test-results/q2-error.png' });
      return;
    }
  }

  await page.screenshot({ path: 'test-results/q2-timeout.png' });
  console.log('TIMEOUT');
});
