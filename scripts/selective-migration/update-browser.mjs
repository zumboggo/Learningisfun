// Run against two built versions using a temporary localhost origin and a synthetic public reading.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || 'playwright'
);
if (!process.argv[2])
  throw Error('Pass the path to an earlier compatible dist directory.');
const earlier = await realpath(process.argv[2]),
  current = await realpath('dist');
if (earlier === current) throw Error('Two different builds are required.');
let root = earlier;
const prefix = '/Learningisfun/',
  types = {
    '.js': 'text/javascript',
    '.html': 'text/html',
    '.json': 'application/json',
    '.webmanifest': 'application/manifest+json',
    '.css': 'text/css',
    '.mp3': 'audio/mpeg',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.webp': 'image/webp',
  };
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (req.method !== 'GET' || !path.startsWith(prefix)) throw Error();
    const file = await realpath(
      resolve(root, path.slice(prefix.length) || 'index.html'),
    );
    if (!file.startsWith(root + sep)) throw Error();
    const size = (await stat(file)).size;
    res.writeHead(200, {
      'content-type': types[extname(file)] || 'application/octet-stream',
      'content-length': size,
      'cache-control': 'no-store',
    });
    const stream = createReadStream(file);
    stream.on('error', () => res.destroy());
    res.on('close', () => stream.destroy());
    stream.pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = 'http://127.0.0.1:' + server.address().port + prefix,
  route = base + '#/read/lost-in-chengdu';
const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
  }),
  ctx = await browser.newContext(),
  page = await ctx.newPage();
await ctx.route('**/*', (r) =>
  r.request().url().startsWith(base) ? r.continue() : r.abort(),
);
const next = page.getByRole('button', { name: 'Next sentence', exact: true });
const prepare = async () => {
  await page.getByRole('button', { name: 'Reading preferences' }).click();
  await page.getByText('Offline reading', { exact: true }).click();
  await page
    .getByRole('button', { name: 'Download for offline reading', exact: true })
    .click();
  await page
    .getByText(/Text ready · (\d+) of \1 recordings stored/)
    .waitFor({ timeout: 100000 });
  await page.getByRole('button', { name: 'Close dialog' }).click();
};
const entry = () =>
  page.evaluate(() => document.querySelector('script[type=module][src]').src);
try {
  await page.goto(route);
  await next.click();
  await next.click();
  await page.waitForFunction(
    () => document.querySelector('.sr-position progress')?.value === 3,
  );
  await prepare();
  const old = await entry();
  await page.evaluate(() => navigator.serviceWorker.ready);
  root = current;
  await page
    .evaluate(async () => {
      const active = await navigator.serviceWorker.getRegistration();
      await active.update();
    })
    .catch((e) => {
      if (!String(e).includes('context was destroyed')) throw e;
    });
  for (let i = 0; i < 20 && (await entry().catch(() => old)) === old; i++) {
    await page.waitForTimeout(250);
    await page.reload().catch((e) => {
      if (!String(e).includes('ERR_ABORTED')) throw e;
    });
    await next.waitFor();
  }
  assert.notEqual(await entry(), old);
  await page.waitForFunction(
    () => document.querySelector('.sr-position progress')?.value === 3,
  );
  let audioBytes = 0;
  page.on('response', (r) => {
    if (r.url().endsWith('.mp3')) audioBytes++;
  });
  await prepare();
  assert.equal(audioBytes, 0);
  await ctx.setOffline(true);
  await page.reload();
  await next.waitFor();
  await page.waitForFunction(
    () => document.querySelector('.sr-position progress')?.value === 3,
  );
  await next.click();
  await page.waitForFunction(
    () => document.querySelector('.sr-position progress')?.value === 4,
  );
  console.log(
    'Earlier-to-current service worker and shell update: sentence 3 retained, zero new MP3 responses during preparation, offline restart and next sentence verified.',
  );
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
