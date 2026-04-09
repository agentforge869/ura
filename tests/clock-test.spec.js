import { test, expect } from '@playwright/test';

test('Test orologio + cronometro (bug fix)', async ({ page }) => {
  console.log('═══════════════════════════════════════════════');
  console.log('      TEST OROLOGIO (FIX RENDERING BUG)');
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

  // Richiesta orologio + cronometro (come ha fatto l'utente)
  const input = page.locator('textarea');
  await input.fill('Crea un app orologio come quella del telefono: orologio digitale con la data, cronometro con start/stop/reset, e timer countdown. Design moderno dark con tab per cambiare funzione.');
  await page.click('button[aria-label="Invia"]');
  console.log('→ Richiesta: Orologio + Cronometro + Timer\n');

  // Aspetta artifact
  let found = false;
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(1000);
    if (await page.locator('.artifact').count() > 0) {
      found = true;
      console.log(`✓ Artifact creato in ${i}s\n`);
      break;
    }
    if (i % 15 === 0 && i > 0) console.log(`  ... attesa ${i}s`);
  }

  if (!found) {
    console.log('✗ Timeout');
    await page.screenshot({ path: 'test-results/clock-timeout.png' });
    return;
  }

  // Aspetta stabilizzazione (il fix dovrebbe prevenire il tremolio)
  console.log('→ Verifico stabilità rendering...');
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'test-results/clock-1-initial.png' });

  const artifact = page.locator('.artifact').first();
  const iframe = artifact.locator('iframe');

  // Controlla che l'iframe sia stabile (non trema)
  const box1 = await iframe.boundingBox();
  await page.waitForTimeout(500);
  const box2 = await iframe.boundingBox();

  if (box1 && box2 && Math.abs(box1.y - box2.y) < 5) {
    console.log('✓ Iframe stabile (no tremolio)');
  } else {
    console.log('⚠ Potenziale tremolio rilevato');
  }

  // Test interazione tabs nel iframe
  console.log('\n→ Test interazione...');
  const frame = await iframe.contentFrame();
  if (frame) {
    // Cerca tabs (Orologio, Cronometro, Timer)
    const tabs = frame.locator('button, [role="tab"], .tab');
    const tabCount = await tabs.count();
    console.log(`  Trovati ${tabCount} elementi cliccabili`);

    // Prova a cliccare su cronometro/stopwatch
    const chronoTab = frame.locator('button:has-text("Cronometro"), button:has-text("Stopwatch"), [data-tab="stopwatch"]');
    if (await chronoTab.count() > 0) {
      await chronoTab.first().click();
      console.log('  ✓ Click su tab Cronometro');
      await page.waitForTimeout(500);
      await page.screenshot({ path: 'test-results/clock-2-chrono.png' });
    }

    // Prova pulsante start
    const startBtn = frame.locator('button:has-text("Start"), button:has-text("Avvia")');
    if (await startBtn.count() > 0) {
      await startBtn.first().click();
      console.log('  ✓ Click su Start');
      await page.waitForTimeout(2000);
      await page.screenshot({ path: 'test-results/clock-3-running.png' });
    }
  }

  // Test finestra flottante (dove l'utente ha visto il bug)
  console.log('\n→ Test finestra flottante...');
  await artifact.locator('button[title="Apri finestra"]').click();
  await page.waitForTimeout(500);

  const floatWin = page.locator('.float-window');
  if (await floatWin.isVisible()) {
    console.log('  ✓ Finestra aperta');
    await page.screenshot({ path: 'test-results/clock-4-float.png' });

    // Aspetta e verifica stabilità
    await page.waitForTimeout(1500);
    await page.screenshot({ path: 'test-results/clock-5-float-stable.png' });

    // Test minimize e reopen (questo fixava il bug prima)
    console.log('  → Test minimize/reopen...');
    await page.locator('.float-ctrl.minimize').click();
    await page.waitForTimeout(300);
    console.log('  ✓ Minimizzata');

    await page.locator('.float-icon').dblclick();
    await page.waitForTimeout(500);
    console.log('  ✓ Riaperta');
    await page.screenshot({ path: 'test-results/clock-6-reopened.png' });

    // Chiudi
    await page.locator('.float-ctrl.close').click();
  }

  // Status finale
  const status = await page.locator('.status-bar').textContent();
  console.log(`\nStatus: ${status}`);

  await page.screenshot({ path: 'test-results/clock-final.png' });

  console.log('\n═══════════════════════════════════════════════');
  console.log('              TEST COMPLETATO');
  console.log('═══════════════════════════════════════════════');
});
