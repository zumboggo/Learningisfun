import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
export async function checkDownloads({ page, base, story, out }) {
  const slug = 'today-youre-the-teacher',
    url = base + '#/chinese/downloads';
  const item = page
    .locator('article')
    .filter({ has: page.locator('h2 a[href*="' + slug + '"]') });
  const ready = () => item.getByText(/Ready offline · 71\/71 recordings/);
  const recheck = () =>
    page.getByRole('button', { name: 'Recheck device' }).click();
  await page.goto(url);
  await ready().waitFor();
  assert.equal(await page.locator('.offline-study article').count(), 17);
  await page.getByText('My schedule inventory', { exact: true }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page
      .getByRole('button', { name: 'Download my schedule inventory' })
      .click(),
  ]);
  const chunks = [];
  for await (const chunk of await download.createReadStream())
    chunks.push(chunk);
  const snapshot = JSON.parse(Buffer.concat(chunks).toString());
  assert.equal(snapshot.format, 'lif-personal-schedule-inventory-v1');
  assert.deepEqual(snapshot.records, []);
  await page.getByText('My schedule inventory', { exact: true }).click();
  const oldSize = page.viewportSize(),
    folder = join(out, 'downloads');
  await mkdir(folder, { recursive: true });
  for (const [width, height] of [
    [360, 740],
    [412, 915],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await page.screenshot({ path: join(folder, width + '.png') });
  }
  if (oldSize) await page.setViewportSize(oldSize);
  const evicted = await page.evaluate(async () => {
    const cache = await caches.open('lif-feature-code-v1'),
      paths = await cache.keys();
    const file = paths.find((r) =>
      /\/IndependentEpisodePage-[\w-]+\.js$/.test(new URL(r.url).pathname),
    );
    if (!file) throw Error('Missing prepared episode code');
    return cache.delete(file);
  });
  assert(evicted);
  await recheck();
  await item.getByText(/Partially available/).waitFor();
  await page.goto(story + '?prepare=1');
  await page
    .getByRole('button', { name: 'Prepare offline', exact: true })
    .click();
  await page
    .getByText('Ready for offline viewing.', { exact: true })
    .waitFor({ timeout: 90000 });
  await page.goto(url);
  await ready().waitFor();
  await page.goto(story + '?prepare=1');
  console.log(
    'Downloads: 17 selected entries, six viewport checks, missing hashed code detected and repaired without clearing story or media.',
  );
}
