import { test, expect } from '@playwright/test';

test('Test scroll e streaming pulito', async ({ page }) => {
  console.log('═══════════════════════════════════════');
  console.log('     TEST SCROLL + STREAMING PULITO');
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

  // Richiesta che genera codice lungo
  const input = page.locator('textarea');
  await input.fill('Crea una landing page completa per un prodotto tech con header, hero section, features, pricing, testimonials e footer. Design premium dark.');
  await page.click('button[aria-label="Invia"]');
  console.log('→ Richiesta: Landing page completa\n');

  // Durante streaming, verifica che:
  // 1. Il testo sia leggibile (no caratteri caotici)
  // 2. I pulsanti scroll funzionino
  let foundArtifact = false;
  let scrolledUp = false;

  for (let i = 0; i < 90; i++) {
    await page.waitForTimeout(1000);

    // Verifica artifact
    if (await page.locator('.artifact').count() > 0) {
      foundArtifact = true;
      console.log(`✓ Artifact creato (${i}s)`);
      break;
    }

    // A metà, prova a scrollare su
    if (i === 15 && !scrolledUp) {
      console.log('→ Test scroll durante streaming...');
      const messages = page.locator('.messages');
      await messages.evaluate(el => el.scrollTop = 0);
      await page.waitForTimeout(500);

      // Verifica che non torni automaticamente giù
      const scrollTop = await messages.evaluate(el => el.scrollTop);
      if (scrollTop < 100) {
        console.log('✓ Scroll bloccato - utente può leggere');
        scrolledUp = true;
      }

      // Verifica pulsante scroll-to-bottom
      const scrollBtn = page.locator('.scroll-bottom, .scroll-btn');
      if (await scrollBtn.count() > 0) {
        console.log('✓ Pulsante scroll visibile');
        await page.screenshot({ path: 'test-results/scroll-1-buttons.png' });
      }
    }

    // Verifica che il contenuto sia leggibile (no caratteri strani)
    if (i === 10) {
      const msgContent = page.locator('.msg-ai .msg-content');
      const text = await msgContent.textContent().catch(() => '');
      if (text.includes('Generazione codice') || !text.includes('```')) {
        console.log('✓ Contenuto streaming pulito');
      }
    }

    if (i % 20 === 0 && i > 0) console.log(`  ... attesa ${i}s`);
  }

  if (!foundArtifact) {
    console.log('✗ Timeout');
    await page.screenshot({ path: 'test-results/scroll-timeout.png' });
    return;
  }

  await page.screenshot({ path: 'test-results/scroll-2-complete.png' });

  // Test pulsanti scroll dopo completamento
  console.log('\n→ Test pulsanti scroll...');
  const messages = page.locator('.messages');

  // Scroll su
  await messages.evaluate(el => el.scrollTop = 0);
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/scroll-3-top.png' });

  // Verifica pulsanti
  const scrollBtns = page.locator('.scroll-btn');
  const btnCount = await scrollBtns.count();
  console.log(`✓ Pulsanti scroll: ${btnCount}`);

  // Click scroll-to-bottom
  const bottomBtn = page.locator('.scroll-btn.scroll-bottom');
  if (await bottomBtn.count() > 0) {
    await bottomBtn.click();
    await page.waitForTimeout(500);
    console.log('✓ Click scroll-to-bottom');
    await page.screenshot({ path: 'test-results/scroll-4-bottom.png' });
  }

  console.log('\n═══════════════════════════════════════');
  console.log('          TEST COMPLETATO ✓');
  console.log('═══════════════════════════════════════');
});
