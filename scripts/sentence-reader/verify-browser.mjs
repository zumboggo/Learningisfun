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
if (
  ![
    'http://127.0.0.1:4196',
    'http://127.0.0.1:4197',
    'http://127.0.0.1:4195',
    'https://zumboggo.github.io',
  ].includes(origin)
)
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
const series = process.argv.includes('--supportive') ? (await import('../../src/data/supportive-class-releases.json',{with:{type:'json'}})).default : [];
const vocabularyCheck = process.argv.includes('--vocabulary'),
  allowedDecks = new Set();
let supportiveCount = 0;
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
    if(series.length && url.origin==='https://zumboggo.github.io' && /^\/ChunkyChinese\/stories\/animated\/cutscenes\/supportive-\d+\.(?:mp4|poster\.jpg)$/.test(url.pathname))return route.continue();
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
    const isClass = JSON.stringify(data.classIds) === JSON.stringify([cid]);
    const isReading =
      data.action === 'readTexts' &&
      isClass &&
      slugs.some((s) => data.textId === 'reader-' + s);
    const isVocabulary =
      vocabularyCheck &&
      ((data.action === 'readFlashcardCatalog' && isClass) ||
        (data.action === 'readFlashcardDeck' &&
          allowedDecks.has(data.deckId)) ||
        data.action === 'readingWordContexts');
    const isClassEpisode = series.length && (data.action==='animatedLibrary' || (data.action==='animatedRead' && series.some(s=>s.assignment===data.assignmentId)));
    if (!isReading && !isVocabulary && !isClassEpisode) return route.abort();
    const r = await remote.createExecution({
      functionId: 'learning-content',
      body: JSON.stringify(data),
      async: false,
    });
    assert.equal(r.responseStatusCode, 200);
    if (isReading) actualReads.add(data.textId);
    if (data.action === 'readFlashcardCatalog') {
      const result = JSON.parse(r.responseBody);
      for (const deck of result.decks)
        if (
          result.assignments.some((a) => a.deckId === deck.$id) ||
          (deck.type === 'personal' && deck.creatorId === teacher)
        )
          allowedDecks.add(deck.$id);
    }
    if (
      data.action === 'readFlashcardDeck' &&
      data.deckId === 'zh-super-supportive-vocabulary'
    )
      supportiveCount =
        JSON.parse(r.responseBody).cards?.length || supportiveCount;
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
    await page
      .locator('a[href*="reader-' + slug + '"]')
      .first()
      .click();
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
  if (vocabularyCheck) {
    await page.goto(base + '#/chinese');
    await page
      .getByRole('link', { name: 'My Vocabulary', exact: true })
      .click();
    await page.getByRole('searchbox').fill('朋友');
    const target = page
      .locator('.vocab-list a')
      .filter({ has: page.locator('strong', { hasText: /^朋友$/ }) });
    await target.first().waitFor({ timeout: 60000 });
    assert.equal(await target.count(), 1);
    await target.click();
    await page
      .locator('.vocab-entry > .vocab-meta')
      .filter({ hasText: 'Super Supportive Vocabulary' })
      .waitFor();
    assert.equal(supportiveCount, 409);
    assert.ok(
      ['atlas45-chengdu', 'atlas45-china', 'atlas45-context'].every((id) =>
        allowedDecks.has(id),
      ),
    );
    await page.goto(base + '#/chinese');
    await page
      .getByRole('link', { name: 'Preview vocabulary' })
      .first()
      .click();
    await page.getByRole('heading', { name: 'Preview vocabulary' }).waitFor();
    assert.equal(await page.locator('.vocab-preview').count(), 5);
    const delta = await remote.createExecution({
      functionId: 'learning-content',
      body: JSON.stringify({
        action: 'readingWordContexts',
        since: new Date().toISOString(),
      }),
      async: false,
    });
    assert.equal(delta.responseStatusCode, 200);
    assert.ok(Array.isArray(JSON.parse(delta.responseBody).rows));
    console.log(
      'Authenticated incremental pull and five-expression reading preview verified.',
    );
    console.log(
      'Read-only production account confirmed 409 Super Supportive cards, one 朋友 entry, all three optional atlas/context decks, and all three native readings.',
    );
  }
  if(process.argv.includes('--daily-learning')){
    await page.goto(base+'#/chinese');
    await page.getByRole('link',{name:'Offline study',exact:true}).click();
    await page.getByRole('heading',{name:'Offline study',exact:true}).waitFor();
    await page.locator('.offline-study article').last().waitFor({state:'attached'});
    assert.equal(await page.locator('.offline-study article').count(),17);
    await page.getByRole('link',{name:'Phone checklist and seven-day trial'}).click();
    await page.getByRole('button',{name:'Download my results'}).waitFor();
    console.log('Verified live class entry, 17 offline inventory entries and field guide.');
  }
  if(process.argv.includes('--episodes')){
    for(const slug of ['today-youre-the-teacher','a-message-from-tomorrow']){
      await page.goto(base+'#/chinese');
      await page.locator('.episode-shelf a[href$="/'+slug+'"]').click();
      await page.getByRole('button',{name:'Accept',exact:true}).click();
      await page.getByRole('button',{name:/Continue to story/}).click();
      await page.locator('[data-next]').click();
      const line=await page.locator('.story-dialogue .mandarin-line').first().innerText();
      await page.reload();
      await page.locator('[data-next]').waitFor();
      assert.equal(await page.locator('.story-dialogue .mandarin-line').first().innerText(),line);
      await page.getByText('Enjoy the Story · Viewing options',{exact:true}).click();
      await page.getByLabel('Experience',{exact:true}).selectOption('Listening Immersion');
      await page.locator('.story-dialogue .mandarin-hidden').waitFor();
      await page.getByLabel('Experience',{exact:true}).selectOption('Enjoy the Story');
      console.log('Published independent shelf, opening, private resume and immersion verified:',slug);
    }
  }
  if(series.length) {
    await page.addInitScript(() => {
      window.mandarinPlays=0;
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function() {
        if(this instanceof HTMLAudioElement)this.addEventListener('playing',()=>window.mandarinPlays++,{once:true});
        return play.call(this);
      };
    });
    await page.reload();
    for (const release of series) {
      await page.goto(base+'#/chinese');
      const shelf=page.getByRole('region',{name:'Super Supportive',exact:true});
      await shelf.waitFor();
      assert.deepEqual(await shelf.locator('article h3').allTextContents(),series.map(x=>x.title));
      await shelf.locator('a[href$="/'+release.slug+'"]').click();
      await page.getByRole('button',{name:'Accept',exact:true}).click();
      if(release.cover) await page.getByRole('button',{name:/Continue to story/}).click();
      await page.locator('[data-next]').waitFor();
      if(release.order<=30) await page.waitForFunction(()=>document.querySelector('.story-comic-panel')?.naturalWidth>0);
      else await page.locator('.story-stage').waitFor();
      const count=await page.evaluate(()=>window.mandarinPlays);
      await page.keyboard.press('6');
      await page.waitForFunction(n=>window.mandarinPlays>n,count);
      await page.locator('[data-next]').click();
      if(release.order===22||release.order===32) {
        const current=await page.locator('.story-dialogue .mandarin-line').first().innerText();
        await page.reload();
        assert.equal(await page.locator('.story-dialogue .mandarin-line').first().innerText(),current);
      }
      console.log('Verified class shelf, opening, original stage or panel, recorded Mandarin and advance',release.slug);
    }
    for(const release of [series[0],series.at(-1)]) {
      await page.goto(base+'#/game/play/'+release.assignment);
      await page.getByRole('button',{name:'Accept',exact:true}).click();
      await page.getByRole('button',{name:/Continue to story/}).click();
      await page.locator('[data-next]').waitFor();
      await page.getByRole('button',{name:/Listen ↻/}).first().click();
      await page.waitForFunction(()=>window.mandarinPlays>0);
      console.log('Verified normal classroom teacher preview and recording',release.slug);
    }
    await page.goto(base+'#/chinese/episodes/supportive-22?prepare=1');
    await page.getByRole('button',{name:'Prepare offline',exact:true}).click();
    await page.getByText('Ready for offline viewing.',{exact:true}).waitFor({timeout:120000});
    await page.goto(base+'#/chinese/episodes/supportive-22');
    await page.locator('[data-next]').waitFor();
    await page.evaluate(()=>navigator.serviceWorker.ready);
    await ctx.setOffline(true);
    try {
      await page.reload({waitUntil:'domcontentloaded'});
      await page.locator('[data-next]').waitFor();
      const count=await page.evaluate(()=>window.mandarinPlays);
      await page.keyboard.press('6');
      await page.waitForFunction(n=>window.mandarinPlays>n,count);
      assert.ok(await page.locator('.story-comic-panel').evaluate(img=>img.naturalWidth>0));
      console.log('Prepared episode 22 reopened and played its recording offline.');
    } finally {await ctx.setOffline(false);}
  }
  assert.equal(actualReads.size, 3);
  console.log(
    'All three class readbacks came from the authorized production function.',
  );
} finally {
  await browser.close();
}
