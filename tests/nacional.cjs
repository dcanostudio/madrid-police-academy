const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:8765/');
    assert.equal(await page.title(), 'Opositor Pro Policía Municipal');
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.goto('http://127.0.0.1:8765/policia-nacional/');
    assert.equal(await page.title(), 'Opositor Pro Policía Nacional');
    assert.equal(await page.locator('details').count(), 45);
    await page.locator('#nav [data-tab=Estudio]').click();
    await page.locator('summary').first().click();
    await page.locator('details input').first().check();
    await page.reload();
    assert.equal(await page.locator('#cuenta').innerText(), '1 de 45 temas repasados');
    await page.locator('#nav [data-tab=Test]').click();
    for (const [i, answer] of [1, 0, 2].entries()) {
      await page.locator('input[name=q' + i + '][value="' + answer + '"]').check();
    }
    await page.getByRole('button', { name: 'Corregir práctica' }).click();
    assert.equal(await page.locator('#resultado').innerText(), '3 de 3 aciertos.');
    await page.locator('#practice-select').selectOption('14:0');
    assert.equal(await page.locator('#quiz fieldset').count(),15);
    assert.match(await page.locator('#practice-source').getAttribute('href'),/BOE-A-2015-3442/);
    await page.locator('#practice-select').selectOption('14:60');
    assert.equal(await page.locator('#quiz fieldset').count(),15);
    for (const [topic,expected,source] of [[2,15,"https://www.boe.es/buscar/act.php?id=BOE-A-1978-31229"],[3,15,"https://www.boe.es/buscar/act.php?id=BOE-A-1978-31229"],[8,15,"https://www.boe.es/buscar/act.php?id=BOE-A-2010-8115"],[9,15,"https://www.boe.es/buscar/act.php?id=BOE-A-1986-6859"],[14,15,"https://www.boe.es/buscar/act.php?id=BOE-A-2015-3442"],[16,15,"https://www.boe.es/buscar/act.php?id=BOE-A-1995-25444"],[17,15,"https://www.boe.es/buscar/act.php?id=BOE-A-1995-25444"],[18,15,"https://www.boe.es/buscar/act.php?id=BOE-A-1995-25444"],[23,15,"https://www.boe.es/buscar/act.php?id=BOE-A-2004-21760"],[25,15,"https://www.boe.es/buscar/act.php?id=BOE-A-1995-24292"]]) {
      await page.locator('#practice-select').selectOption(topic+':0');
      assert.equal(await page.locator('#quiz fieldset').count(),expected);
      assert.equal(await page.locator('#practice-source').getAttribute('href'),source);
    }
    assert.match(await page.locator('#bank-count').innerText(),/^717 preguntas/);
    await page.locator('#practice-select').selectOption('intro');
    assert.equal(await page.locator('#quiz fieldset').count(),3);
    await page.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/policia-nacional/sw.js'));
    await page.locator('#nav [data-tab="Música"]').click();
    await page.getByRole('button', { name: 'Configurar listas de Spotify' }).click();
    await page.getByRole('button', { name: 'Cerrar configuración' }).click();
    await page.locator('#nav [data-tab=Inicio]').click();
    assert.equal(await page.locator('#home-count').innerText(), '1 de 45 temas');
    await page.locator('#continue').click();
    await page.evaluate(()=>localStorage.setItem('opositor-pro.policia-nacional.temas.v1',JSON.stringify(Array.from({length:45},(_,i)=>String(i+1)))));
    await page.reload();
    await page.locator('#nav [data-tab=Inicio]').click();
    assert.match(await page.locator('#next-topic').innerText(),/Has repasado todos/);
    await page.locator('#continue').click();
    await page.evaluate(()=>localStorage.setItem('opositor-pro.policia-nacional.temas.v1',JSON.stringify(['1'])));
    await page.reload();
    await context.setOffline(true);
    await page.reload();
    assert.equal(await page.locator('#cuenta').innerText(), '1 de 45 temas repasados');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
