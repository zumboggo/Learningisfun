// Disposable browser profile. Use the real class read function and block all production writes.
import { Client, Databases, Users, Functions } from 'node-appwrite';
import { join } from 'node:path';
import { homedir } from 'node:os';
import assert from 'node:assert/strict';
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || 'playwright'
);
process.loadEnvFile(join(homedir(), '.config/learningisfun/appwrite.env'));
const base =
    process.env.LIF_PREVIEW || 'https://zumboggo.github.io/Learningisfun/',
  origin = new URL(base).origin;
if (!['http://127.0.0.1:4195', 'https://zumboggo.github.io'].includes(origin))
  throw Error('Choose the LIF site or local release preview.');
const teacher = '6a7bc5ea003e7aecc810',
  cid = '4c220cf5-914a-4267-a2bf-495239497ba7',
  dbid = process.env.APPWRITE_DATABASE_ID || 'main';
const admin = new Client()
  .setEndpoint(process.env.APPWRITE_ENDPOINT)
  .setProject(process.env.APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY);
const cls = await new Databases(admin).getDocument({
  databaseId: dbid,
  collectionId: 'classes',
  documentId: cid,
});
assert.equal(cls.teacherId, teacher);
assert.equal(cls.courseName, "Mr. Hepting's Chinese");
const { jwt } = await new Users(admin).createJWT({
  userId: teacher,
  duration: 600,
});
const remote = new Functions(
  new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setJWT(jwt),
);
const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
  }),
  ctx = await browser.newContext({ viewport: { width: 412, height: 915 } });
const slugs = ['lost-in-chengdu', 'wrong-train', 'tomorrow-shop'],
  actualReads = new Set();
let requests = 0,
  media = 0;
try {
  await ctx.addInitScript(
    (id) => localStorage.setItem('learning-account-scope', id),
    teacher,
  );
  await ctx.route('**/*', async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.origin === origin) {
      requests++;
      if (url.pathname.endsWith('.mp3')) media++;
      return route.continue();
    }
    if (req.method() === 'OPTIONS')
      return route.fulfill({
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': '*',
        },
      });
    if (req.method() !== 'POST' || !url.pathname.endsWith('/executions'))
      return route.abort();
    const data = JSON.parse(req.postDataJSON().body || '{}');
    if (
      data.action !== 'readTexts' ||
      !slugs.some((s) => data.textId === 'reader-' + s) ||
      JSON.stringify(data.classIds) !== JSON.stringify([cid])
    )
      return route.abort();
    const r = await remote.createExecution({
      functionId: 'learning-content',
      body: JSON.stringify(data),
      async: false,
    });
    assert.equal(r.responseStatusCode, 200);
    actualReads.add(data.textId);
    return route.fulfill({
      json: {
        status: r.status,
        responseStatusCode: r.responseStatusCode,
        responseBody: r.responseBody,
      },
    });
  });
  const page = await ctx.newPage(),
    started = performance.now();
  await page.goto(base + '#/read/lost-in-chengdu');
  await page.getByRole('button', { name: 'Next sentence' }).waitFor();
  console.log(
    'Fresh public story',
    Math.round(performance.now() - started),
    'ms;',
    requests,
    'same-origin requests;',
    media,
    'pronunciation requests',
  );
  await page.evaluate(
    async ({ teacher, cls }) => {
      const db = await new Promise((r) => {
        const q = indexedDB.open('LearningIsFunDB:' + teacher);
        q.onsuccess = () => r(q.result);
      });
      await new Promise((r, j) => {
        const tx = db.transaction(
          ['users', 'app_metadata', 'classes'],
          'readwrite',
        );
        tx.objectStore('users').put({
          $id: teacher,
          role: 'teacher',
          name: 'Workspace owner',
          deviceId: 'release-check',
          lastSyncAt: new Date().toISOString(),
        });
        tx.objectStore('app_metadata').put({
          key: 'currentUserId',
          value: teacher,
        });
        tx.objectStore('classes').put(cls);
        tx.oncomplete = r;
        tx.onerror = () => j(tx.error);
      });
      db.close();
    },
    {
      teacher,
      cls: {
        $id: cid,
        teacherId: teacher,
        name: cls.name,
        courseName: cls.courseName,
        status: 'active',
      },
    },
  );
  await page.reload();
  for (const [i, slug] of slugs.entries()) {
    await page.goto(base + '#/chinese');
    await page.locator('a[href*="reader-' + slug + '"]').click();
    await page.getByRole('button', { name: 'Pinyin', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Next sentence' }).click();
    await page
      .getByRole('button', { name: 'Translation', exact: true })
      .click();
    assert(await page.locator('.sr-translation').isVisible());
    await page.getByLabel('Exit sentence reader').click();
    await page.getByText('Optional reading', { exact: true }).first().waitFor();
    await page.getByRole('button', { name: 'Parallel Mode' }).click();
    await page.locator('[data-translation]').first().waitFor();
    console.log(
      'Verified native class entry, sentence support, paragraph return and authored parallel text:',
      slug,
    );
  }
  assert.equal(actualReads.size, 3);
  console.log(
    'All three class readbacks came from the authorized production function.',
  );
} finally {
  await browser.close();
}
