import { test, expect } from '@playwright/test';

test('test floating window', async ({ page }) => {
  // Imposta localStorage con un messaggio che contiene un artifact
  await page.goto('http://localhost:3000');

  // Inietto una conversazione con artifact
  await page.evaluate(() => {
    const testConv = [{
      id: 'test-123',
      title: 'Test Contatore',
      model: 'sonnet',
      created: Date.now(),
      updated: Date.now(),
      messages: [
        {
          id: 'msg-1',
          role: 'user',
          content: 'Crea un contatore',
          time: Date.now()
        },
        {
          id: 'msg-2',
          role: 'assistant',
          content: `Ecco il contatore:

\`\`\`html
<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8">
  <title>Contatore</title>
  <style>
    body {
      font-family: Inter, sans-serif;
      background: #09090b;
      color: #fafafa;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
    }
    .counter {
      text-align: center;
      padding: 40px;
      background: #1c1c1f;
      border-radius: 16px;
    }
    .value {
      font-size: 72px;
      font-weight: bold;
      margin: 20px 0;
    }
    button {
      padding: 12px 24px;
      margin: 0 8px;
      font-size: 18px;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      background: #3b82f6;
      color: white;
      transition: transform 0.1s;
    }
    button:hover { transform: scale(1.05); }
    button:active { transform: scale(0.95); }
  </style>
</head>
<body>
  <div class="counter">
    <h1>Contatore</h1>
    <div class="value" id="count">0</div>
    <button onclick="decrement()">-</button>
    <button onclick="increment()">+</button>
  </div>
  <script>
    let count = 0;
    const display = document.getElementById('count');
    function increment() { count++; display.textContent = count; }
    function decrement() { count--; display.textContent = count; }
  </script>
</body>
</html>
\`\`\`

Puoi incrementare e decrementare il contatore con i pulsanti.`,
          time: Date.now()
        }
      ]
    }];
    localStorage.setItem('ura_conversations', JSON.stringify(testConv));
  });

  // Ricarica per applicare i dati
  await page.reload();
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'test-results/float-1-initial.png', fullPage: true });

  // Verifica che l'artifact sia visibile
  const artifact = page.locator('.artifact').first();
  await expect(artifact).toBeVisible();
  console.log('Artifact visible:', await artifact.isVisible());

  // Verifica che l'input sia visibile
  const input = page.locator('textarea');
  const inputBox = await input.boundingBox();
  console.log('Input position BEFORE float:', inputBox);
  await page.screenshot({ path: 'test-results/float-2-artifact.png', fullPage: true });

  // Clicca il pulsante per aprire la finestra flottante
  const floatBtn = artifact.locator('button[title="Apri finestra"]');
  await floatBtn.click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'test-results/float-3-opened.png', fullPage: true });

  // Verifica che la finestra flottante sia visibile
  const floatWindow = page.locator('.float-window');
  await expect(floatWindow).toBeVisible();
  console.log('Float window visible:', await floatWindow.isVisible());

  // Verifica che l'input sia ANCORA visibile
  const inputBox2 = await input.boundingBox();
  console.log('Input position WITH float:', inputBox2);

  // Testa minimizzare
  const minimizeBtn = page.locator('.float-ctrl.minimize');
  await minimizeBtn.click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/float-4-minimized.png', fullPage: true });

  // Verifica icona
  const floatIcon = page.locator('.float-icon');
  console.log('Float icon visible:', await floatIcon.isVisible());

  // Doppio click per espandere
  await floatIcon.dblclick();
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/float-5-restored.png', fullPage: true });

  // Test chiusura
  const closeBtn = page.locator('.float-ctrl.close');
  await closeBtn.click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/float-6-closed.png', fullPage: true });

  // Verifica che la finestra sia chiusa
  const floatWindowAfter = page.locator('.float-window');
  console.log('Float window after close:', await floatWindowAfter.count());
});
