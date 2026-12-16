// Public atlas entry points. Only known sample assets are read.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.LIF_PREVIEW || 'http://127.0.0.1:4195/Learningisfun/';
const folder = process.env.CAPTURE_DIR || 'docs/design/generated-cards';
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
  }),
  ctx = await browser.newContext({
    viewport: { width: 412, height: 915 },
    reducedMotion: 'reduce',
  });
let page = await ctx.newPage();
page.setDefaultTimeout(15000);
const errors = [],
  req = [];
ctx.on('request', (r) => req.push(r.url()));
page.on('pageerror', (e) => errors.push(e.message));
const button = (name) => page.getByRole('button', { name, exact: true });
const shot = (name) => page.screenshot({ path: folder + '/' + name + '.png', fullPage: true });
try {
  await page.goto(base + '#/practice/atlas/chengdu');
  await page.getByRole('heading', { name: /Discover Chengdu/ }).waitFor();
  await page.locator('.mask-active').waitFor();
  await shot('chengdu-phone');
  const overview = () => button('地图总览 · Atlas overview').click();
  await overview();
  await page.getByLabel('Zoom in on map').waitFor();
  assert.equal(await page.locator('select[aria-label="Place index"] option').count(), 26);
  await page.getByLabel('Place index').selectOption({ label: '文殊院 · Wenshu Monastery' });
  await page
    .locator('.atlas-card h2')
    .getByText(/文殊院/)
    .waitFor();
  await page.getByLabel('Practice mode').selectOption('explore');
  const first = await page.locator('.atlas-card h2').innerText();
  await page.getByRole('button', { name: 'Location 2', exact: true }).press('Enter');
  assert.notEqual(await page.locator('.atlas-card h2').innerText(), first);
  await button('Hear place name').click();
  await page.getByLabel('Practice mode').selectOption('all');
  assert.equal(await page.locator('.mask-other').count(), 6);
  const reviewed = new Set();
  for (let i = 0; i < 10; i++) {
    await button('Reveal answer').click();
    await page.locator('.book-answer .target-word').waitFor();
    reviewed.add(await page.locator('.target-word').innerText());
    await page.getByLabel('Play pronunciation', { exact: true }).click();
    await page.locator('.listen-icon[data-playing=true]').first().waitFor();
    await page.locator('.listen-icon[data-playing=true]').first().waitFor({ state: 'detached' });
    assert(await page.locator('.example-line').isVisible());
    await button('Next').click();
  }
  assert.equal(reviewed.size, 10);
  await page.goto(base + '#/practice/atlas/china');
  await page.getByRole('heading', { name: /Discover China/ }).waitFor();
  await page.getByLabel('Practice mode').selectOption('locate');
  await page.getByText('四川省', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Location 2', exact: true }).press('Enter');
  await page.getByText('Try another location').waitFor();
  assert.equal(await page.locator('.book-answer').count(), 0);
  await shot('locate-it');
  await page.getByRole('button', { name: 'Location 1', exact: true }).press('Enter');
  await page.locator('.target-word').waitFor();
  await page.locator('.language-answer summary').click();
  await page.getByText(/Administrative centre · 成都/).waitFor();
  await shot('sichuan-reveal');
  await button('Next').click();
  await page.getByLabel('Study sheet').selectOption({ label: 'South' });
  await page.getByLabel('Practice mode').selectOption('one');
  await button('Zoom in on map').click();
  const before = await page.locator('.source-figure svg').getAttribute('viewBox');
  const b = await page.locator('.source-figure').boundingBox();
  await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.7, b.y + b.height * 0.7, {
    steps: 5,
  });
  await page.mouse.up();
  assert.notEqual(await page.locator('.source-figure svg').getAttribute('viewBox'), before);
  assert.equal(await page.locator('.book-answer').count(), 0);
  for (const [w, h] of [
    [393, 852],
    [915, 412],
    [768, 1024],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  }
  await button('Fit').click();
  await page.getByLabel('Practice mode').selectOption('locate');
  for (let i = 0; i < 3; i++) await button('Next').click();
  await page.getByText('香港特别行政区', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Location 4', exact: true }).press('Enter');
  await page.locator('.target-word').getByText('香港特别行政区').waitFor();
  await page.getByLabel('Practice mode').selectOption('listen');
  await page.locator('.book-prompt').getByText('Locate the place you hear.').waitFor();
  await page.getByLabel('Play pronunciation', { exact: true }).click();
  await page.locator('.listen-icon[data-playing=true]').first().waitFor();
  await page.getByLabel('Practice mode').selectOption('one');
  await button('Offline media').click();
  await page.getByLabel('Include example recordings').check();
  await button('Download remaining media').click();
  await page.getByText('Download checked.', { exact: true }).waitFor({ timeout: 120000 });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await ctx.setOffline(true);
  await page.close();
  page = await ctx.newPage();
  await page.goto(base + '#/practice/atlas/china');
  await page.getByRole('heading', { name: /Discover China/ }).waitFor();
  const offset = req.length;
  await overview();
  await page.getByLabel('Zoom in on map').waitFor();
  assert.equal(await page.locator('select[aria-label="Place index"] option').count(), 35);
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: '下载总览图 · Save overview' }).click();
  assert.equal((await download).suggestedFilename(), 'china-overview-bilingual.webp');
  await overview();
  await page.locator('.mask-active').waitFor();
  const started = performance.now();
  for (let i = 0; i < 34; i++) {
    await button('Reveal answer').click();
    await page.locator('.target-word').waitFor();
    await button('Next').click();
  }
  const cached = req.slice(offset).filter((u) => /\.webp|\.mp3/.test(u) && !u.startsWith('blob:'));
  assert.equal(cached.length, 0);
  await ctx.setOffline(false);
  await page.goto(base + '#/practice/atlas/context');
  await button('Reveal answer').click();
  await page.locator('.target-word').getByText('发现').waitFor();
  await shot('cloze-reveal');
  console.log(
    JSON.stringify(
      {
        distinctChengdu: reviewed.size,
        cachedChinaPrompts: 34,
        cachedMediaRequests: cached.length,
        msFor34: Math.round(performance.now() - started),
        errors,
      },
      null,
      2,
    ),
  );
  assert.deepEqual(errors, []);
} catch (e) {
  console.error('Page:', (await page.locator('body').innerText()).slice(0, 800));
  throw e;
} finally {
  await browser.close();
}
