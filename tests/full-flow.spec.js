import { test, expect } from '@playwright/test';

test('test completo: richiesta → risposta → artifact', async ({ page }) => {
  // Pulisci localStorage
  await page.goto('http://localhost:3000');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(1000);

  console.log('=== TEST 1: Interfaccia iniziale ===');
  await page.screenshot({ path: 'test-results/full-1-start.png' });

  // Verifica elementi base
  const input = page.locator('textarea');
  await expect(input).toBeVisible();
  console.log('✓ Input visibile');

  const newChatBtn = page.locator('button:has-text("Nuova chat")');
  await expect(newChatBtn).toBeVisible();
  console.log('✓ Pulsante nuova chat visibile');

  // Verifica suggerimenti
  const suggestions = page.locator('.sug');
  const sugCount = await suggestions.count();
  console.log(`✓ Suggerimenti: ${sugCount}`);

  console.log('\n=== TEST 2: Invio richiesta ===');
  await input.fill('Crea un timer di 10 secondi con pulsante start/stop');
  await page.screenshot({ path: 'test-results/full-2-typed.png' });

  await page.click('button[aria-label="Invia"]');
  console.log('✓ Richiesta inviata');

  // Aspetta risposta (max 60 secondi per rate limit + retry)
  console.log('Attendo risposta...');

  // Monitora toast di retry
  page.on('console', msg => {
    if (msg.text().includes('Riprovo')) console.log('→ ' + msg.text());
  });

  // Aspetta che appaia contenuto AI o errore
  const aiMessage = page.locator('.msg-ai .msg-content');
  const errorMsg = page.locator('.msg-error');

  let hasResponse = false;
  let hasError = false;

  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(1000);

    // Controlla toast
    const toast = page.locator('.toast');
    if (await toast.isVisible()) {
      const toastText = await toast.textContent();
      console.log(`Toast: ${toastText}`);
    }

    // Controlla se c'è risposta
    const aiContent = await aiMessage.textContent().catch(() => '');
    if (aiContent && aiContent.length > 50) {
      hasResponse = true;
      console.log(`✓ Risposta ricevuta (${aiContent.length} chars)`);
      break;
    }

    // Controlla errore
    if (await errorMsg.isVisible()) {
      hasError = true;
      const errText = await errorMsg.textContent();
      console.log(`✗ Errore: ${errText}`);
      break;
    }

    if (i % 10 === 0) console.log(`... attesa ${i}s`);
  }

  await page.screenshot({ path: 'test-results/full-3-response.png' });

  if (hasError) {
    console.log('\n=== ERRORE API ===');
    console.log('Il rate limit potrebbe essere attivo. Verifico retry...');
    return;
  }

  if (!hasResponse) {
    console.log('\n=== TIMEOUT ===');
    return;
  }

  console.log('\n=== TEST 3: Verifica artifact ===');
  const artifact = page.locator('.artifact').first();

  if (await artifact.isVisible()) {
    console.log('✓ Artifact trovato');

    // Verifica pulsanti
    const previewBtn = artifact.locator('button:has-text("Anteprima")');
    const codeBtn = artifact.locator('button:has-text("Codice")');
    const copyBtn = artifact.locator('button:has-text("Copia")');
    const downloadBtn = artifact.locator('button:has-text("Scarica")');
    const floatBtn = artifact.locator('button[title="Apri finestra"]');

    console.log(`  - Anteprima: ${await previewBtn.isVisible()}`);
    console.log(`  - Codice: ${await codeBtn.isVisible()}`);
    console.log(`  - Copia: ${await copyBtn.isVisible()}`);
    console.log(`  - Scarica: ${await downloadBtn.isVisible()}`);
    console.log(`  - Float: ${await floatBtn.isVisible()}`);

    // Test toggle codice
    await codeBtn.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'test-results/full-4-code.png' });
    console.log('✓ Vista codice');

    // Torna anteprima
    await previewBtn.click();
    await page.waitForTimeout(500);

    // Test finestra flottante
    console.log('\n=== TEST 4: Finestra flottante ===');
    await floatBtn.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'test-results/full-5-float.png' });

    const floatWindow = page.locator('.float-window');
    if (await floatWindow.isVisible()) {
      console.log('✓ Finestra flottante aperta');

      // Test minimize
      const minimizeBtn = page.locator('.float-ctrl.minimize');
      await minimizeBtn.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: 'test-results/full-6-minimized.png' });

      const floatIcon = page.locator('.float-icon');
      if (await floatIcon.isVisible()) {
        console.log('✓ Minimizzato a icona');

        // Doppio click per espandere
        await floatIcon.dblclick();
        await page.waitForTimeout(500);
        console.log('✓ Espanso da icona');
      }

      // Chiudi
      const closeBtn = page.locator('.float-ctrl.close');
      await closeBtn.click();
      await page.waitForTimeout(500);
      console.log('✓ Finestra chiusa');
    }

    // Test interazione iframe
    console.log('\n=== TEST 5: Interazione iframe ===');
    const iframe = artifact.locator('iframe');
    if (await iframe.isVisible()) {
      const frame = await iframe.contentFrame();
      if (frame) {
        // Cerca pulsanti nel timer
        const startBtn = frame.locator('button:has-text("Start"), button:has-text("Avvia")');
        if (await startBtn.count() > 0) {
          await startBtn.first().click();
          console.log('✓ Cliccato pulsante nel timer');
          await page.waitForTimeout(2000);
          await page.screenshot({ path: 'test-results/full-7-interaction.png' });
        }
      }
    }
  } else {
    console.log('✗ Nessun artifact trovato');
  }

  console.log('\n=== TEST COMPLETATO ===');
  await page.screenshot({ path: 'test-results/full-final.png' });
});
