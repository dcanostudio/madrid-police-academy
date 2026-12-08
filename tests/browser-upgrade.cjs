const assert = require('node:assert/strict');
const { readFile, stat } = require('node:fs/promises');
const { createServer } = require('node:http');
const { join } = require('node:path');
const { chromium } = require('playwright');

const roots = [process.env.PREVIOUS_RELEASE, process.cwd()];
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json' };
let release = 0;
let blockStyle = false;
let blockedRequests = 0;

const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  const prefix = '/madrid-police-academy/';
  if (!pathname.startsWith(prefix)) return res.writeHead(404).end();
  const file = pathname.slice(prefix.length) || 'index.html';
  if (release === 1 && blockStyle && file === 'media/campus-approved.css') {
    blockedRequests++;
    return res.writeHead(503).end();
  }
  try {
    const path = join(roots[release], file);
    if (!(await stat(path)).isFile()) return res.writeHead(404).end();
    const body = await readFile(path);
    res.writeHead(200, {
      'Content-Type': types[file.split('.').at(-1)] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});

async function main() {
  assert.ok(roots[0], 'Set PREVIOUS_RELEASE to a checkout of the previous release');
  const [previous, next] = await Promise.all(roots.map(async root =>
    JSON.parse(await readFile(join(root, 'version.json'), 'utf8'))
  ));
  assert.ok(next.build > previous.build);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/madrid-police-academy/';
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    page.on('dialog', dialog => dialog.accept());
    await page.goto(url);
    await page.waitForFunction(build => window.waitForReleaseController?.(build, 400), previous.build);
    assert.equal(await page.evaluate(() => APP_BUILD), previous.build);
    const original = await page.evaluate(() => {
      s.read = [1];
      s.notes = 'Progreso de prueba';
      beginCulturalMock();
      const first = s.mockDraft.items[0];
      s.mockDraft.answers[first] = 1;
      persistMock();
      if (!persistMusicPlaylists([['Lista de prueba', 'Prueba de actualización', 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M']])) {
        throw Error('Could not persist test playlist');
      }
      return localStorage.getItem(STORAGE_KEY);
    });

    await page.evaluate(() => { go('Perfil'); });
    release = 1;
    blockStyle = true;
    await page.getByRole('button', { name: 'Buscar actualizaciones', exact: true }).click();
    await page.getByRole('button', { name: 'Cargar nueva versión', exact: true }).click();
    await page.getByText('La actualización todavía no está preparada.', { exact: false }).waitFor();
    assert.ok(blockedRequests > 0);
    assert.equal(await page.evaluate(() => APP_BUILD), previous.build);
    assert.equal(await page.evaluate(() => localStorage.getItem(STORAGE_KEY)), original);

    blockStyle = false;
    await Promise.all([
      page.waitForURL(target => target.searchParams.get('v') === String(next.build)),
      page.getByRole('button', { name: 'Cargar nueva versión', exact: true }).click()
    ]);
    await page.getByText('Tu jornada de estudio', { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => APP_BUILD), next.build);
    assert.equal(await page.evaluate(() => workerBuild(navigator.serviceWorker.controller)), next.build);
    assert.equal(await page.evaluate(() => localStorage.getItem(STORAGE_KEY)), original);
    await context.setOffline(true);
    await page.reload();
    await page.getByText('Tu jornada de estudio', { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => s.notes), 'Progreso de prueba');
    assert.equal(await page.evaluate(() => s.musicPlaylists[0][0]), 'Lista de prueba');
    await page.evaluate(() => { go('Test'); resumeMock(); });
    assert.equal(await page.evaluate(() => mock.answers[mock.items[0]]), 1);
    console.log('Upgrade ' + previous.version + ' → ' + next.version + ': interrupted install, recovery, offline reload and saved progress verified');
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => server.close());
