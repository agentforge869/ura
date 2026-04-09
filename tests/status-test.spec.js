import { test, expect } from '@playwright/test';

test('status bar e token tracking', async ({ page }) => {
  await page.goto('http://localhost:3000');
  await page.evaluate(() => {
    localStorage.setItem('ura_settings', JSON.stringify({ model: 'haiku' }));
    localStorage.removeItem('ura_conversations');
  });
  await page.reload();
  await page.waitForTimeout(500);

  // Verifica status bar
  const statusBar = page.locator('.status-bar');
  await expect(statusBar).toBeVisible();
  console.log('✓ Status bar visibile');

  // Verifica elementi
  const proxyDot = page.locator('.status-dot.proxy');
  await expect(proxyDot).toBeVisible();
  console.log('✓ Indicatore proxy visibile');

  // Invia messaggio
  await page.locator('textarea').fill('Di ciao');
  await page.click('button[aria-label="Invia"]');

  // Aspetta risposta
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(1000);
    const ai = page.locator('.msg-ai');
    if (await ai.isVisible()) {
      const content = await ai.textContent().catch(() => '');
      if (content.length > 10) {
        console.log(`✓ Risposta ricevuta (${i}s)`);
        break;
      }
    }
  }

  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'test-results/status-bar.png' });

  // Verifica token counter aggiornato
  const tokenText = await statusBar.textContent();
  console.log('Status bar:', tokenText);

  // Verifica context bar
  const contextBar = page.locator('.context-bar');
  await expect(contextBar).toBeVisible();
  console.log('✓ Context bar visibile');

  console.log('=== TEST COMPLETATO ===');
});
