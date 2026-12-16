// Production frontend, isolated browser profile and synthetic Appwrite transport.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.LIF_PREVIEW || 'http://127.0.0.1:4195/Learningisfun/';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname))
  throw Error('Use a local preview for fixtures.');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const ctx = await browser.newContext({ reducedMotion: 'reduce' }),
  now = new Date().toISOString();
const user = {
  $id: 's4-fixture',
  name: 'Practice learner',
  role: 'student',
  email: 'fixture@example.invalid',
  lastSyncAt: now,
  deviceId: 'test',
  createdAt: now,
};
const cls = {
  $id: 'fixture-class',
  name: 'Practice class',
  courseName: 'Practice',
  teacherId: 'teacher-fixture',
  status: 'active',
  createdAt: now,
};
const decks = ['ordinary', 'mandarin'].map((id) => ({
  $id: id,
  creatorId: 'teacher-fixture',
  title: id === 'ordinary' ? 'Core Vocabulary' : 'Mandarin vocabulary',
  description: 'Synthetic test deck',
  type: 'teacher',
  status: 'published',
  updatedAt: now,
  createdAt: now,
}));
decks[0].creatorId = user.$id;
decks[0].type = 'personal';
const sources = new Map();
const data = JSON.parse(await readFile('src/data/pronunciation-demo.json'));
const cards = decks.flatMap((d) =>
  (d.$id === 'ordinary'
    ? [{ word: 'Anaphora', meaning: 'Repetition at the beginning of successive clauses.' }]
    : data.zh.slice(0, 3)
  ).map((r, i) => ({
    $id: d.$id + i,
    deckId: d.$id,
    front: r.word,
    back: r.meaning,
    frontMarkdown: r.word,
    backMarkdown: r.meaning,
    tags: [],
    hint: '',
    sortOrder: i,
    createdAt: now,
    ...(r.language
      ? {
          languageMedia: JSON.stringify({
            language: r.language,
            translationLanguage: 'en-US',
            audio: r.audio_filename,
            meaningAudio: r.meaning_audio_filename,
            reverse: true,
            pronunciation: r.pinyin,
          }),
        }
      : {}),
  })),
);
cards.splice(0, 1);
const fixtures = {
  users: [user],
  app_metadata: [{ key: 'currentUserId', value: user.$id }],
  classes: [cls],
  class_members: [{ $id: 'member', userId: user.$id, classId: cls.$id, role: 'student' }],
  flashcard_decks: decks,
  deck_assignments: decks.map((d) => ({
    $id: 'assign-' + d.$id,
    deckId: d.$id,
    classId: cls.$id,
    isRequired: true,
    dailyTarget: 5,
    assignedAt: now,
  })),
  flashcard_cards: cards,
};
const sent = new Map(),
  ops = [],
  uploads = [];
let page = await ctx.newPage();
page.setDefaultTimeout(10000);
page.on('pageerror', (e) => console.error('Fixture browser error:', e.message));
page.on('console', (msg) => {
  if (msg.type() === 'error' && msg.text().includes('module')) console.error(msg.text());
});
page.on('requestfailed', (req) => {
  if (req.url().includes('/assets/'))
    console.error('Unavailable study code:', req.url().split('/').pop());
});
const btn = (name) => page.getByRole('button', { name, exact: true });
const teacherEntry=process.env.LIF_ATLAS_TEACHER==='1';
if(teacherEntry){
  user.$id='6a7bc5ea003e7aecc810';user.role='teacher';cls.teacherId=user.$id;fixtures.app_metadata[0].value=user.$id;fixtures.class_members[0].userId=user.$id;fixtures.class_members[0].role='teacher';
  const {projectSource}=await import('../functions/learning-content/src/generated-cards.js');
  for(const slug of ['china','chengdu','context']){
    const p=JSON.parse(await readFile('public/atlas/v1/'+slug+'.json')),deckId='atlas45-'+slug;
    decks.push({...decks[1],$id:deckId,title:p.title,creatorId:user.$id});
    fixtures.deck_assignments.push({$id:'opt-'+slug,deckId,classId:cls.$id,isRequired:false,dailyTarget:null,assignedAt:now});
    for(const source of p.sources)cards.push(...await projectSource(deckId,source,now));
  }
}
await ctx.addInitScript((id) => localStorage.setItem('learning-account-scope', id), user.$id);
await ctx.route('**/*', async (route) => {
  const req = route.request(),
    url = new URL(req.url());
  if (url.origin === new URL(base).origin) return route.continue();
  if (!['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) throw Error('Fixtures only.');
  if (req.method() === 'OPTIONS')
    return route.fulfill({
      status: 204,
      headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' },
    });
  if (!url.pathname.includes('/executions') || req.method() !== 'POST') return route.abort();
  const envelope = req.postDataJSON(),
    b = JSON.parse(envelope.body || '{}');
  let result;
  if (b.action === 'listCardSources') result = { sources: [...sources.values()] };
  else if (b.action === 'saveCardSource') {
    const { projectSource } = await import('../functions/learning-content/src/generated-cards.js');
    const old = sources.get(b.source.id);
    assert.equal(old?.revision || '', b.base);
    sources.set(b.source.id, { revision: b.revision, source: b.source, retired: [] });
    for (const card of await projectSource(b.deckId, b.source, now)) {
      const idx = cards.findIndex((c) => c.$id === card.$id);
      if (idx === -1) cards.push(card);
      else cards[idx] = card;
    }
    result = { revision: b.revision };
  } else if (b.action === 'readFlashcardDeck')
    result = {
      deck: decks.find((d) => d.$id === b.deckId),
      revision: now,
      cards: cards.filter((c) => c.deckId === b.deckId),
      unchanged: false,
    };
  else if (b.action === 'saveFlashcardBatch') {
    for (const op of b.operations) {
      if (op.entityType === 'card_review' || op.entityType === 'flashcard_review_event') {
        ops.push(op.id);
        if (sent.has(op.id))
          assert.deepEqual(op, sent.get(op.id), 'A retried ID changed its review');
        else sent.set(op.id, op);
      }
    }
    result = { results: b.operations.map((o) => ({ id: o.id, ok: true })) };
  } else if (b.action === 'scopedData' && b.operation === 'list')
    result = {
      documents: fixtures[b.collection] || [],
      total: fixtures[b.collection]?.length || 0,
    };
  else if (b.action === 'scopedData' && b.operation === 'get')
    result = fixtures[b.collection]?.find((d) => d.$id === b.id) || {};
  else if (b.action === 'scopedData' && ['create', 'update'].includes(b.operation)) {
    const rows = fixtures[b.collection] || [],
      existing = rows.find((x) => x.$id === b.id);
    result = { ...existing, ...b.data, $id: b.id };
    if (existing) Object.assign(existing, result);
    else rows.push(result);
  } else if (b.action === 'uploadCardMedia') {
    uploads.push(b.deckId);
    result = { fileId: 'clip_' + '1'.repeat(30) };
  } else if (b.action === 'readCardMedia') {
    result = { url: base + data.zh[0].audio_filename };
  } else return route.abort();
  await route.fulfill({
    json: { status: 'completed', responseStatusCode: 200, responseBody: JSON.stringify(result) },
  });
});
async function records(table) {
  return page.evaluate(
    async ({ id, table }) => {
      const db = await new Promise((r) => {
        const q = indexedDB.open('LearningIsFunDB:' + id);
        q.onsuccess = () => r(q.result);
      });
      try {
        return await new Promise((r) => {
          const q = db.transaction(table).objectStore(table).getAll();
          q.onsuccess = () => r(q.result);
        });
      } finally {
        db.close();
      }
    },
    { id: user.$id, table },
  );
}
try {
  await page.goto(base + '#/practice/pronunciation/zh');
  await btn('Study now').waitFor();
  await page.evaluate(
    async ({ id, fixtures }) => {
      const db = await new Promise((r) => {
        const q = indexedDB.open('LearningIsFunDB:' + id);
        q.onsuccess = () => r(q.result);
      });
      await new Promise((resolve, reject) => {
        const tx = db.transaction(Object.keys(fixtures), 'readwrite');
        for (const [name, rows] of Object.entries(fixtures))
          for (const r of rows) tx.objectStore(name).put(r);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    },
    { id: user.$id, fixtures },
  );
  await page.reload();
  if(teacherEntry){
    await page.goto(base+'#/chinese');await page.getByRole('link',{name:'Study with my schedule'}).nth(1).click();await page.getByRole('heading',{name:/Discover China/}).waitFor();
    await btn('Explore sources').click();await page.getByLabel('Practice mode').selectOption('explore');
    await page.getByRole('button',{name:'Location 2',exact:true}).press('Enter');
    assert.equal((await records('card_reviews')).length,0);
    await page.getByRole('link',{name:'Study this sheet'}).click();await btn('Start mixed session').click();
    await btn('Reveal answer').click();await page.getByRole('button',{name:'Good, keyboard 3'}).click();await page.waitForFunction(()=>!document.querySelector('.study-paper[data-back=true]'));
    const reviews=await records('card_reviews');assert.equal(reviews.length,1);assert.equal(reviews[0].userId,user.$id);assert.equal(reviews[0].deckId,'atlas45-china');
    console.log('Teacher workspace, voluntary collection link, ungraded exploration, sheet-specific scheduling and one intentional teacher FSRS rating passed in the isolated account fixture.');
  }else{
  const desk = base + '#/decks/ordinary/sources';
  await page.goto(desk);
  const save = async () => {
    await btn('Save source').click();
    await page.getByText('Saved and synced', { exact: true }).waitFor();
  };
  await btn('New cloze').click();
  await btn('Reveal answer').click();
  await page.locator('.book-answer').getByText('咖啡', { exact: true }).waitFor();
  await page.screenshot({ path: 'docs/design/generated-cards/cloze-editor.png', fullPage: true });
  await save();
  await btn('New image occlusion').click();
  await page.locator('.mask-active').waitFor();
  await btn('Reveal answer').click();
  await page.locator('.mask-shown').waitFor();
  await save();
  const ids = cards
    .filter((c) => c.deckId === 'ordinary')
    .map((c) => c.$id)
    .sort();
  assert.equal(ids.length, 2);
  await page.getByText('Study this deck').click();
  await btn('Start mixed session').click();
  for (let i = 0; i < 2; i++) {
    await btn('Reveal answer').click();
    await page.getByRole('button', { name: 'Easy, keyboard 4' }).click();
  }
  await page.getByRole('heading', { name: 'Session complete' }).waitFor();
  await btn('Finish for now').click();
  assert.deepEqual((await records('student_card_state')).map((s) => s.cardId).sort(), ids);
  await page.close();
  page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  await page.goto(desk);
  await page.getByLabel('Saved sources').selectOption({ label: 'Morning coffee' });
  await page.getByLabel('Sentence', { exact: true }).fill('每天早上，我都喝{{c1::咖啡}}。');
  await save();
  await page.getByLabel('Saved sources').selectOption({ label: 'Western Europe' });
  await page.getByLabel('Left', { exact: true }).fill('0.521');
  await page.getByLabel('Width', { exact: true }).fill('0.09');
  await save();
  assert.deepEqual(
    cards
      .filter((c) => c.deckId === 'ordinary')
      .map((c) => c.$id)
      .sort(),
    ids,
  );
  assert.equal((await records('card_reviews')).length, 2);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await ctx.setOffline(true);
  await page.reload();
  await page.getByLabel('Saved sources').selectOption({ label: 'Morning coffee' });
  await page.getByLabel('Meaning', { exact: true }).fill('Coffee as a morning drink');
  await btn('Save source').click();
  await page.getByText(/Saved on this device/).waitFor();
  await page.getByText('Study this deck').click();
  await page.clock.setFixedTime(new Date(Date.now() + 90 * 24 * 3600 * 1000));
  await btn('Start mixed session').click();
  for (let i = 0; i < 2; i++) {
    await btn('Reveal answer').waitFor();
    if (await page.locator('.source-figure').count()) await page.locator('.mask-active').waitFor();
    await btn('Reveal answer').click();
    await page.getByRole('button', { name: 'Easy, keyboard 4' }).click();
  }
  await page.getByRole('heading', { name: 'Session complete' }).waitFor();
  await btn('Finish for now').click();
  assert.equal((await records('card_reviews')).length, 4);
  assert((await records('student_card_state')).every((s) => s.reviewCount === 2));
  await ctx.setOffline(false);
  await page.goto(desk);
  const limit = Date.now() + 65000;
  while (
    Date.now() < limit &&
    (![...sources.values()].some(
      (r) => r.source.targets[0].meaning === 'Coffee as a morning drink',
    ) ||
      sent.size !== 8)
  )
    await new Promise((r) => setTimeout(r, 300));
  assert.equal(sent.size, 8);
  assert(
    [...sources.values()].some((r) => r.source.targets[0].meaning === 'Coffee as a morning drink'),
  );
  await btn('New image occlusion').click();
  await page.getByLabel('Source title').fill('Uploaded diagram');
  await page
    .getByLabel('Source image', { exact: true })
    .setInputFiles('public/atlas/v1/western-europe.webp');
  await page.getByText('Preparing image…').waitFor({ state: 'hidden' });
  await btn('Remove target').click();
  for (let i = 0; i < 10; i++) {
    await btn('Draw rectangle').click();
    const b = await page.locator('.mask-board').boundingBox(),
      x = b.x + (((i % 5) + 0.1) * b.width) / 5,
      y = b.y + ((Math.floor(i / 5) + 0.2) * b.height) / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 0.1 * b.width, y + 0.1 * b.height, { steps: 3 });
    await page.mouse.up();
    await page.getByLabel('Answer', { exact: true }).fill('Study label ' + (i + 1));
  }
  await save();
  assert.equal(
    (await records('flashcard_cards')).filter(
      (c) =>
        JSON.parse(c.languageMedia || '{}').generated?.sourceId ===
        [...sources.values()].find((s) => s.source.title === 'Uploaded diagram').source.id,
    ).length,
    10,
  );
  await page.getByLabel('Preview target').selectOption('4');
  await btn('Reveal answer').click();
  await page.locator('.book-answer').getByText('Study label 5', { exact: true }).waitFor();
  await page.screenshot({ path: 'docs/design/generated-cards/author-desk.png', fullPage: true });
  const large={...sources.values().next().value.source,id:'large-diagram',kind:'image',title:'Large fixture',aspect:1.6,image:'atlas/v1/western-europe.webp',
    targets:Array.from({length:60},(_,i)=>({id:'point-'+i,answer:'Label '+i,shapes:[{type:'rect',x:.02+(i%10)*.09,y:.03+Math.floor(i/10)*.14,w:.07,h:.09}]}))};
  const cdp=await ctx.newCDPSession(page);const heap=async()=>{await cdp.send('HeapProfiler.collectGarbage');return (await cdp.send('Runtime.getHeapUsage')).usedSize;};
  const heapBefore=await heap();const started=performance.now();
  await page.getByText('Import and export sources',{exact:true}).click();await page.getByLabel('Source package or cloze CSV').setInputFiles({name:'large.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'lif-sources',version:1,sources:[large]}))});await page.getByText(/60 new · 0 updated/).waitFor();await btn('Apply reviewed import').click();await page.getByText('1 sources processed.').waitFor();await page.getByLabel('Saved sources').selectOption({label:'Large fixture'});await page.locator('.mask-board [data-ti="59"]').first().waitFor();
  const opened=performance.now();await page.getByLabel('Preview target').selectOption('52');await page.getByLabel('Left',{exact:true}).fill('0.29');await save();const edited=performance.now();
  for(let i=0;i<10;i++){await page.locator('.source-desk').getByRole('button',{name:'Zoom in',exact:true}).click();await page.locator('.mask-scroll').evaluate(el=>el.scrollTo(60,80));await page.locator('.mask-scroll').locator('..').getByRole('button',{name:'Fit',exact:true}).click();}
  console.log(JSON.stringify({prompts:60,importAndOpenMs:Math.round(opened-started),editAndSaveMs:Math.round(edited-opened),heapBefore,heapAfter:await heap()}));assert.equal((await records('card_reviews')).length,4);
  console.log(
    'Both author previews, scheduled ratings, reopen, offline edit and review, unchanged IDs, and reconnect passed.',
  );
  }
} catch (e) {
  console.error((await page.locator('body').innerText()).slice(0, 1600));
  throw e;
} finally {
  await browser.close();
}
