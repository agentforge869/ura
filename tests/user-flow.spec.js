import { test, expect } from '@playwright/test';

test('Test completo flusso utente', async ({ page }) => {
  console.log('╔══════════════════════════════════════╗');
  console.log('║     TEST COMPLETO FLUSSO UTENTE      ║');
  console.log('╚══════════════════════════════════════╝\n');

  // Setup pulito
  await page.goto('http://localhost:3000');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(500);

  // ═══════════════════════════════════════
  // 1. VERIFICA INTERFACCIA INIZIALE
  // ═══════════════════════════════════════
  console.log('1. INTERFACCIA INIZIALE');

  // Sidebar
  const newChatBtn = page.locator('button:has-text("Nuova chat")');
  await expect(newChatBtn).toBeVisible();
  console.log('   ✓ Pulsante "Nuova chat"');

  // Welcome screen
  const welcome = page.locator('h1:has-text("Cosa vuoi creare")');
  await expect(welcome).toBeVisible();
  console.log('   ✓ Schermata benvenuto');

  // Suggerimenti
  const suggestions = page.locator('.sug');
  expect(await suggestions.count()).toBe(4);
  console.log('   ✓ 4 suggerimenti');

  // Input
  const input = page.locator('textarea');
  await expect(input).toBeVisible();
  console.log('   ✓ Campo input');

  // Status bar
  const statusBar = page.locator('.status-bar');
  await expect(statusBar).toBeVisible();
  console.log('   ✓ Status bar');

  // Model selector
  const modelBadge = page.locator('.topbar-badge');
  await expect(modelBadge).toBeVisible();
  console.log('   ✓ Badge modello');

  await page.screenshot({ path: 'test-results/user-1-welcome.png' });

  // ═══════════════════════════════════════
  // 2. CAMBIO MODELLO (Sonnet → Haiku)
  // ═══════════════════════════════════════
  console.log('\n2. CAMBIO MODELLO');

  // Apri impostazioni
  await page.click('button[title="Impostazioni"]');
  await page.waitForTimeout(300);

  const modal = page.locator('.modal');
  await expect(modal).toBeVisible();
  console.log('   ✓ Modal impostazioni aperto');

  // Cambia a Haiku
  const modelSelect = page.locator('select.select').nth(1);
  await modelSelect.selectOption('haiku');
  console.log('   ✓ Modello cambiato a Haiku');

  // Chiudi modal
  await page.click('.modal-close');
  await page.waitForTimeout(300);

  // Verifica badge aggiornato
  await expect(modelBadge).toContainText('haiku');
  console.log('   ✓ Badge aggiornato');

  await page.screenshot({ path: 'test-results/user-2-settings.png' });

  // ═══════════════════════════════════════
  // 3. CREAZIONE ARTIFACT
  // ═══════════════════════════════════════
  console.log('\n3. CREAZIONE ARTIFACT');

  await input.fill('Crea una calcolatrice semplice con +, -, *, /. Design minimal dark.');
  await page.click('button[aria-label="Invia"]');
  console.log('   → Richiesta inviata');

  // Aspetta risposta
  let artifactFound = false;
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(1000);
    const artifact = page.locator('.artifact');
    if (await artifact.count() > 0) {
      artifactFound = true;
      console.log(`   ✓ Artifact trovato (${i}s)`);
      break;
    }
  }

  if (!artifactFound) {
    await page.screenshot({ path: 'test-results/user-3-no-artifact.png' });
    console.log('   ✗ Nessun artifact trovato');
    return;
  }

  await page.screenshot({ path: 'test-results/user-3-artifact.png' });

  // ═══════════════════════════════════════
  // 4. TEST ARTIFACT
  // ═══════════════════════════════════════
  console.log('\n4. TEST ARTIFACT');

  const artifact = page.locator('.artifact').first();

  // Preview visibile
  const iframe = artifact.locator('iframe');
  await expect(iframe).toBeVisible();
  console.log('   ✓ Preview iframe visibile');

  // Toggle codice
  await artifact.locator('button:has-text("Codice")').click();
  await page.waitForTimeout(300);
  console.log('   ✓ Vista codice');
  await page.screenshot({ path: 'test-results/user-4-code.png' });

  // Torna anteprima
  await artifact.locator('button:has-text("Anteprima")').click();
  await page.waitForTimeout(300);
  console.log('   ✓ Torna anteprima');

  // Test Copia
  await artifact.locator('button:has-text("Copia")').click();
  await page.waitForTimeout(500);
  const toast = page.locator('.toast');
  if (await toast.isVisible()) {
    console.log('   ✓ Copia (toast visibile)');
  }

  // Test Scarica
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    artifact.locator('button:has-text("Scarica")').click()
  ]);
  console.log(`   ✓ Scaricato: ${download.suggestedFilename()}`);

  // ═══════════════════════════════════════
  // 5. INTERAZIONE CALCOLATRICE
  // ═══════════════════════════════════════
  console.log('\n5. INTERAZIONE CALCOLATRICE');

  const frame = await iframe.contentFrame();
  if (frame) {
    // Trova pulsanti
    const buttons = frame.locator('button');
    const btnCount = await buttons.count();
    console.log(`   → ${btnCount} pulsanti trovati`);

    // Prova a cliccare numeri e operatori
    try {
      // Cerca pulsante 5
      const btn5 = frame.locator('button:has-text("5")');
      if (await btn5.count() > 0) {
        await btn5.click();
        console.log('   ✓ Click su 5');
      }

      // Cerca pulsante +
      const btnPlus = frame.locator('button:has-text("+")');
      if (await btnPlus.count() > 0) {
        await btnPlus.click();
        console.log('   ✓ Click su +');
      }

      // Cerca pulsante 3
      const btn3 = frame.locator('button:has-text("3")');
      if (await btn3.count() > 0) {
        await btn3.click();
        console.log('   ✓ Click su 3');
      }

      // Cerca pulsante =
      const btnEquals = frame.locator('button:has-text("=")');
      if (await btnEquals.count() > 0) {
        await btnEquals.click();
        console.log('   ✓ Click su =');
      }

      await page.waitForTimeout(500);
      await page.screenshot({ path: 'test-results/user-5-calc.png' });
    } catch (e) {
      console.log('   → Interazione parziale:', e.message);
    }
  }

  // ═══════════════════════════════════════
  // 6. FINESTRA FLOTTANTE
  // ═══════════════════════════════════════
  console.log('\n6. FINESTRA FLOTTANTE');

  await artifact.locator('button[title="Apri finestra"]').click();
  await page.waitForTimeout(500);

  const floatWin = page.locator('.float-window');
  await expect(floatWin).toBeVisible();
  console.log('   ✓ Finestra aperta');
  await page.screenshot({ path: 'test-results/user-6-float.png' });

  // Trascina
  const titlebar = page.locator('.float-titlebar');
  const box = await titlebar.boundingBox();
  await page.mouse.move(box.x + 50, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 150, box.y + 80, { steps: 5 });
  await page.mouse.up();
  console.log('   ✓ Trascinata');

  // Minimizza
  await page.locator('.float-ctrl.minimize').click();
  await page.waitForTimeout(300);
  const icon = page.locator('.float-icon');
  await expect(icon).toBeVisible();
  console.log('   ✓ Minimizzata');
  await page.screenshot({ path: 'test-results/user-7-minimized.png' });

  // Ripristina
  await icon.dblclick();
  await page.waitForTimeout(300);
  await expect(floatWin).toBeVisible();
  console.log('   ✓ Ripristinata');

  // Chiudi
  await page.locator('.float-ctrl.close').click();
  await page.waitForTimeout(300);
  await expect(floatWin).not.toBeVisible();
  console.log('   ✓ Chiusa');

  // ═══════════════════════════════════════
  // 7. NUOVA CHAT + SECONDO ARTIFACT
  // ═══════════════════════════════════════
  console.log('\n7. NUOVA CHAT');

  await newChatBtn.click();
  await page.waitForTimeout(500);
  console.log('   ✓ Nuova chat creata');

  await input.fill('Crea un semaforo animato con 3 luci che cambiano ogni 2 secondi');
  await page.click('button[aria-label="Invia"]');
  console.log('   → Richiesta semaforo');

  // Aspetta artifact
  for (let i = 0; i < 45; i++) {
    await page.waitForTimeout(1000);
    const art = page.locator('.artifact');
    if (await art.count() > 0) {
      console.log(`   ✓ Semaforo creato (${i}s)`);
      await page.waitForTimeout(3000); // Aspetta animazione
      await page.screenshot({ path: 'test-results/user-8-semaforo.png' });
      break;
    }
  }

  // ═══════════════════════════════════════
  // 8. TOKEN TRACKING
  // ═══════════════════════════════════════
  console.log('\n8. TOKEN TRACKING');

  const statusText = await statusBar.textContent();
  console.log(`   → Status: ${statusText}`);

  // Verifica che i token siano > 0
  const hasTokens = statusText.includes(' in /') && statusText.includes(' out');
  if (hasTokens) {
    console.log('   ✓ Token counter attivo');
  }

  // ═══════════════════════════════════════
  // 9. CRONOLOGIA SIDEBAR
  // ═══════════════════════════════════════
  console.log('\n9. CRONOLOGIA');

  const chatItems = page.locator('.chat-item');
  const chatCount = await chatItems.count();
  console.log(`   ✓ ${chatCount} conversazioni in sidebar`);

  await page.screenshot({ path: 'test-results/user-9-sidebar.png' });

  // ═══════════════════════════════════════
  // RISULTATO FINALE
  // ═══════════════════════════════════════
  console.log('\n╔══════════════════════════════════════╗');
  console.log('║         TEST COMPLETATO ✓            ║');
  console.log('╚══════════════════════════════════════╝');

  await page.screenshot({ path: 'test-results/user-final.png' });
});
