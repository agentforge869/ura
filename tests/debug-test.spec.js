import { test, expect } from '@playwright/test';

test('debug errore', async ({ page }) => {
  // Cattura tutti i log console
  page.on('console', msg => {
    console.log(`[BROWSER ${msg.type()}] ${msg.text()}`);
  });

  // Cattura errori di rete
  page.on('response', response => {
    if (response.url().includes('/v1/') && !response.ok()) {
      console.log(`[NETWORK] ${response.status()} ${response.url()}`);
    }
  });

  page.on('requestfailed', request => {
    console.log(`[REQUEST FAILED] ${request.url()} - ${request.failure()?.errorText}`);
  });

  await page.goto('http://localhost:3000');

  // Imposta Haiku
  await page.evaluate(() => {
    localStorage.setItem('ura_settings', JSON.stringify({ model: 'haiku' }));
    localStorage.removeItem('ura_conversations');
  });
  await page.reload();
  await page.waitForTimeout(500);

  const input = page.locator('textarea');
  await input.fill('Ciao');
  await page.click('button[aria-label="Invia"]');

  // Aspetta 30 secondi
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(1000);

    const toast = page.locator('.toast');
    if (await toast.isVisible()) {
      const txt = await toast.textContent();
      console.log(`[TOAST ${i}s] ${txt}`);
      if (txt.includes('Errore')) {
        await page.screenshot({ path: 'test-results/debug-error.png' });
        break;
      }
    }

    const aiMsg = page.locator('.msg-ai');
    if (await aiMsg.isVisible()) {
      const content = await aiMsg.textContent().catch(() => '');
      if (content.length > 20) {
        console.log(`[SUCCESS ${i}s] Response received`);
        await page.screenshot({ path: 'test-results/debug-success.png' });
        return;
      }
    }
  }
});
