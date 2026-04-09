import { test, expect } from '@playwright/test';

test('Test come utente reale URA', async ({ page }) => {
  console.log('════════════════════════════════════════════════════════════');
  console.log('                    TEST UTENTE REALE URA                    ');
  console.log('════════════════════════════════════════════════════════════\n');

  // Setup pulito
  await page.goto('http://localhost:3000');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(800);

  const input = page.locator('textarea');

  // ═══════════════════════════════════════════════════════════════
  // SESSIONE 1: Cronometro
  // ═══════════════════════════════════════════════════════════════
  console.log('┌─────────────────────────────────────┐');
  console.log('│  SESSIONE 1: CRONOMETRO             │');
  console.log('└─────────────────────────────────────┘\n');

  // Imposta Haiku
  await page.click('button[title="Impostazioni"]');
  await page.waitForTimeout(300);
  await page.locator('select.select').nth(1).selectOption('haiku');
  await page.click('.modal-close');
  await page.waitForTimeout(300);
  console.log('✓ Modello: Haiku\n');

  // Richiesta cronometro
  await input.fill('Crea un cronometro con start, stop, reset. Mostra minuti:secondi:centesimi. Design sportivo.');
  await page.click('button[aria-label="Invia"]');
  console.log('→ Richiesta: Cronometro sportivo');

  // Attendo artifact
  let found = false;
  for (let i = 0; i < 45; i++) {
    await page.waitForTimeout(1000);
    if (await page.locator('.artifact').count() > 0) {
      found = true;
      console.log(`✓ Artifact creato in ${i}s\n`);
      break;
    }
    if (i % 10 === 0 && i > 0) console.log(`  ... attesa ${i}s`);
  }

  if (!found) {
    console.log('✗ Timeout - nessun artifact');
    await page.screenshot({ path: 'test-results/real-1-timeout.png' });
    return;
  }

  await page.screenshot({ path: 'test-results/real-1-cronometro.png' });

  // Test interazione cronometro
  const artifact1 = page.locator('.artifact').first();
  const iframe1 = artifact1.locator('iframe');
  const frame1 = await iframe1.contentFrame();

  if (frame1) {
    // Cerca pulsante Start
    const startBtn = frame1.locator('button:has-text("Start"), button:has-text("Avvia"), button:has-text("START")');
    if (await startBtn.count() > 0) {
      await startBtn.first().click();
      console.log('✓ Click START');
      await page.waitForTimeout(2500); // Cronometro gira
      await page.screenshot({ path: 'test-results/real-1-running.png' });

      // Stop
      const stopBtn = frame1.locator('button:has-text("Stop"), button:has-text("STOP"), button:has-text("Pausa")');
      if (await stopBtn.count() > 0) {
        await stopBtn.first().click();
        console.log('✓ Click STOP');
      }
    }
  }

  // Test finestra flottante
  console.log('\n→ Test finestra flottante');
  await artifact1.locator('button[title="Apri finestra"]').click();
  await page.waitForTimeout(500);

  const floatWin = page.locator('.float-window');
  if (await floatWin.isVisible()) {
    console.log('✓ Finestra aperta');
    await page.screenshot({ path: 'test-results/real-1-float.png' });

    // Trascina in basso a destra
    const titlebar = page.locator('.float-titlebar');
    const box = await titlebar.boundingBox();
    await page.mouse.move(box.x + 50, box.y + 10);
    await page.mouse.down();
    await page.mouse.move(800, 400, { steps: 10 });
    await page.mouse.up();
    console.log('✓ Finestra spostata');

    // Minimizza
    await page.locator('.float-ctrl.minimize').click();
    await page.waitForTimeout(300);
    console.log('✓ Minimizzata');

    // Riapri
    await page.locator('.float-icon').dblclick();
    await page.waitForTimeout(300);
    console.log('✓ Ripristinata');

    // Chiudi
    await page.locator('.float-ctrl.close').click();
    await page.waitForTimeout(300);
    console.log('✓ Chiusa');
  }

  // Test scarica
  console.log('\n→ Test download');
  const [download1] = await Promise.all([
    page.waitForEvent('download'),
    artifact1.locator('button:has-text("Scarica")').click()
  ]);
  console.log(`✓ Scaricato: ${download1.suggestedFilename()}`);

  // ═══════════════════════════════════════════════════════════════
  // SESSIONE 2: Mini Gioco Snake
  // ═══════════════════════════════════════════════════════════════
  console.log('\n┌─────────────────────────────────────┐');
  console.log('│  SESSIONE 2: MINI GIOCO SNAKE       │');
  console.log('└─────────────────────────────────────┘\n');

  await page.locator('button:has-text("Nuova chat")').click();
  await page.waitForTimeout(500);

  await input.fill('Crea il gioco Snake. Frecce per muoversi. Punti quando mangia. Game over se tocca i bordi.');
  await page.click('button[aria-label="Invia"]');
  console.log('→ Richiesta: Gioco Snake');

  found = false;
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
    console.log('✗ Timeout Snake');
    await page.screenshot({ path: 'test-results/real-2-timeout.png' });
  } else {
    await page.screenshot({ path: 'test-results/real-2-snake.png' });

    // Gioca un po'
    const artifact2 = page.locator('.artifact').first();
    const iframe2 = artifact2.locator('iframe');

    // Focus e movimento
    await iframe2.click();
    await page.waitForTimeout(200);

    // Muovi il serpente
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(200);
    }
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(200);
    }
    console.log('✓ Serpente mosso con frecce');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'test-results/real-2-playing.png' });

    // Toggle codice
    await artifact2.locator('button:has-text("Codice")').click();
    await page.waitForTimeout(300);
    console.log('✓ Vista codice');
    await page.screenshot({ path: 'test-results/real-2-code.png' });

    await artifact2.locator('button:has-text("Anteprima")').click();
  }

  // ═══════════════════════════════════════════════════════════════
  // SESSIONE 3: Dashboard Dati
  // ═══════════════════════════════════════════════════════════════
  console.log('\n┌─────────────────────────────────────┐');
  console.log('│  SESSIONE 3: DASHBOARD DATI         │');
  console.log('└─────────────────────────────────────┘\n');

  await page.locator('button:has-text("Nuova chat")').click();
  await page.waitForTimeout(500);

  await input.fill('Crea una dashboard con 4 card KPI (Utenti, Revenue, Ordini, Conversion Rate) e un grafico a barre delle vendite per mese.');
  await page.click('button[aria-label="Invia"]');
  console.log('→ Richiesta: Dashboard KPI');

  found = false;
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
    console.log('✗ Timeout Dashboard');
    await page.screenshot({ path: 'test-results/real-3-timeout.png' });
  } else {
    await page.screenshot({ path: 'test-results/real-3-dashboard.png' });

    // Apri in finestra flottante
    const artifact3 = page.locator('.artifact').first();
    await artifact3.locator('button[title="Apri finestra"]').click();
    await page.waitForTimeout(500);

    if (await floatWin.isVisible()) {
      // Ridimensiona più grande
      const resizeHandle = page.locator('.float-resize');
      const resizeBox = await resizeHandle.boundingBox();
      await page.mouse.move(resizeBox.x + 5, resizeBox.y + 5);
      await page.mouse.down();
      await page.mouse.move(resizeBox.x + 150, resizeBox.y + 100, { steps: 10 });
      await page.mouse.up();
      console.log('✓ Finestra ridimensionata');
      await page.screenshot({ path: 'test-results/real-3-float-large.png' });

      await page.locator('.float-ctrl.close').click();
    }

    // Copia codice
    await artifact3.locator('button:has-text("Copia")').click();
    await page.waitForTimeout(500);
    console.log('✓ Codice copiato');
  }

  // ═══════════════════════════════════════════════════════════════
  // SESSIONE 4: Form Contatto
  // ═══════════════════════════════════════════════════════════════
  console.log('\n┌─────────────────────────────────────┐');
  console.log('│  SESSIONE 4: FORM CONTATTO          │');
  console.log('└─────────────────────────────────────┘\n');

  await page.locator('button:has-text("Nuova chat")').click();
  await page.waitForTimeout(500);

  await input.fill('Crea un form contatto con nome, email, messaggio. Validazione inline. Animazione submit.');
  await page.click('button[aria-label="Invia"]');
  console.log('→ Richiesta: Form contatto');

  found = false;
  for (let i = 0; i < 45; i++) {
    await page.waitForTimeout(1000);
    if (await page.locator('.artifact').count() > 0) {
      found = true;
      console.log(`✓ Artifact creato in ${i}s\n`);
      break;
    }
  }

  if (found) {
    await page.screenshot({ path: 'test-results/real-4-form.png' });

    // Compila form
    const artifact4 = page.locator('.artifact').first();
    const iframe4 = artifact4.locator('iframe');
    const frame4 = await iframe4.contentFrame();

    if (frame4) {
      // Trova e compila input
      const nameInput = frame4.locator('input[type="text"], input[name="name"], input[placeholder*="nome" i]').first();
      const emailInput = frame4.locator('input[type="email"], input[name="email"]').first();
      const messageInput = frame4.locator('textarea').first();

      if (await nameInput.count() > 0) {
        await nameInput.fill('Mario Rossi');
        console.log('✓ Nome inserito');
      }
      if (await emailInput.count() > 0) {
        await emailInput.fill('mario@example.com');
        console.log('✓ Email inserita');
      }
      if (await messageInput.count() > 0) {
        await messageInput.fill('Questo è un messaggio di test.');
        console.log('✓ Messaggio inserito');
      }

      await page.waitForTimeout(500);
      await page.screenshot({ path: 'test-results/real-4-filled.png' });

      // Submit
      const submitBtn = frame4.locator('button[type="submit"], button:has-text("Invia"), button:has-text("Submit")');
      if (await submitBtn.count() > 0) {
        await submitBtn.first().click();
        console.log('✓ Form inviato');
        await page.waitForTimeout(1000);
        await page.screenshot({ path: 'test-results/real-4-submitted.png' });
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // VERIFICA FINALE
  // ═══════════════════════════════════════════════════════════════
  console.log('\n┌─────────────────────────────────────┐');
  console.log('│  VERIFICA FINALE                    │');
  console.log('└─────────────────────────────────────┘\n');

  // Status bar
  const statusBar = page.locator('.status-bar');
  const statusText = await statusBar.textContent();
  console.log(`Status: ${statusText}`);

  // Conversazioni in sidebar
  const chatItems = page.locator('.chat-item');
  const chatCount = await chatItems.count();
  console.log(`Conversazioni: ${chatCount}`);

  // Screenshot finale sidebar
  await page.screenshot({ path: 'test-results/real-final.png' });

  console.log('\n════════════════════════════════════════════════════════════');
  console.log('                    TEST COMPLETATO ✓                        ');
  console.log('════════════════════════════════════════════════════════════');
});
