import { test, expect } from '@playwright/test';

test('visual inspection', async ({ page }) => {
  await page.goto('http://localhost:3000');
  await page.waitForTimeout(2000);

  // Screenshot iniziale
  await page.screenshot({ path: 'test-results/visual-check-1.png', fullPage: true });

  // Controllo input box
  const input = page.locator('textarea');
  const inputVisible = await input.isVisible();
  const inputBox = await input.boundingBox();
  console.log('Input visible:', inputVisible);
  console.log('Input position:', inputBox);

  // Scrivo qualcosa per testare
  await input.fill('Crea un contatore semplice');
  await page.screenshot({ path: 'test-results/visual-check-2.png', fullPage: true });

  // Invio messaggio
  await page.click('button[aria-label="Invia"]');

  // Aspetto risposta
  await page.waitForTimeout(15000);
  await page.screenshot({ path: 'test-results/visual-check-3.png', fullPage: true });

  // Verifico se c'è un artifact
  const artifacts = page.locator('.artifact');
  const artifactCount = await artifacts.count();
  console.log('Artifacts found:', artifactCount);

  if (artifactCount > 0) {
    // Testo il pulsante float
    const floatBtn = artifacts.first().locator('button[title="Apri finestra"]');
    if (await floatBtn.isVisible()) {
      await floatBtn.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'test-results/visual-check-4-float.png', fullPage: true });

      // Verifico se l'input è ancora visibile con la finestra flottante aperta
      const inputStillVisible = await input.isVisible();
      const inputBoxAfter = await input.boundingBox();
      console.log('Input still visible with float:', inputStillVisible);
      console.log('Input position with float:', inputBoxAfter);
    }
  }

  // Aspetta per ispezione visiva
  await page.waitForTimeout(3000);
});
