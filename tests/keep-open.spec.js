import { test } from '@playwright/test';

test('Browser aperto per test manuali', async ({ page }) => {
  await page.goto('http://localhost:3000');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  
  // Imposta Haiku
  await page.click('button[title="Impostazioni"]');
  await page.waitForTimeout(200);
  await page.locator('select.select').nth(1).selectOption('haiku');
  await page.click('.modal-close');
  
  console.log('════════════════════════════════════════════');
  console.log('  BROWSER APERTO PER TEST MANUALI');
  console.log('  URL: http://localhost:3000');
  console.log('  Modello: Haiku');
  console.log('════════════════════════════════════════════');
  console.log('');
  console.log('Premi CTRL+C per chiudere quando hai finito');
  
  // Mantieni aperto indefinitamente
  await page.waitForTimeout(3600000); // 1 ora
});
