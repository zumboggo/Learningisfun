import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { slug } from './revision.mjs';
export async function checkEpisodes({
  ctx,
  page,
  base,
  user,
  records,
  setPage,
  traffic,
  episodeWrites,
  offline,
  backendRows,
  browser,
  installed,
  retried,
}) {
  const out =
      process.env.LIF_EPISODE_CAPTURES || 'docs/design/independent-episodes',
    home = base + '#/chinese',
    story = home + '/episodes/' + slug,
    other = home + '/episodes/a-message-from-tomorrow',
    key = 'independent-story:v1:' + user.$id + ':' + slug;
  await mkdir(out, { recursive: true });
  await ctx.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    window.playedLines = [];
    HTMLMediaElement.prototype.play = function () {
      if (this instanceof HTMLAudioElement)
        this.addEventListener(
          'playing',
          () => window.playedLines.push(performance.now()),
          { once: true },
        );
      return play.call(this);
    };
  });
  await page.reload();
  const snap = (name) => page.screenshot({ path: out + '/' + name + '.png' }),
    btn = (name) => page.getByRole('button', { name, exact: true }),
    next = () => page.locator('.story-dialogue [data-next]'),
    dialog = () => page.getByRole('dialog', { name: 'Episode vocabulary' }),
    mark = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  const go = async (link) => {
      await page.goto(link);
    },
    before = JSON.stringify([
      await records('student_card_state'),
      await records('flashcard_review_events'),
    ]);
  const heap = () =>
    page.evaluate(() => performance.memory?.usedJSHeapSize || 0);
  const examples = async () =>
    (await records('app_metadata'))
      .filter((r) => r.key.startsWith('reading-context:'))
      .map((r) => ({ id: r.key.slice(16), ...JSON.parse(r.value) }))
      .filter((c) => c.book === slug);
  const press = async (key) => {
    await page.keyboard.press(key);
    await page.waitForTimeout(55);
  };
  async function start() {
    await btn('Accept').click();
    await page.getByRole('button', { name: /Continue to story/ }).click();
    await next().waitFor();
  }
  async function checkOptionalFilm(){
    if(!await btn('Remove opening film').count())return;
    await btn('Remove opening film').click();
    await page.getByText('Opening film · not stored').waitFor();
    // Inject at the fetch boundary so a service-worker cache hit cannot mask the fault.
    await page.evaluate(()=>{
      const original=window.fetch;window.restoreFilmFetch=()=>{window.fetch=original};
      window.failedOpeningFiles=0;
      window.fetch=(input,...args)=>{
        const path=new URL(input instanceof Request?input.url:String(input),location.href).pathname;
        if(path.endsWith('.mp4')||path.endsWith('.poster.jpg')){
          window.failedOpeningFiles++;return Promise.resolve(new Response('Offline fixture',{status:503}));
        }
        return original.call(window,input,...args);
      }
    });
    try {
      await btn('Check download').click();
      await btn('Check download').waitFor({state:'visible'});
      await page.waitForFunction(()=>!document.querySelector('.episode-download button:disabled'));
      await page.getByText('Ready for offline viewing.',{exact:true}).waitFor();
      await page.getByText('Opening film · not stored').waitFor();
      assert(await page.evaluate(()=>window.failedOpeningFiles>=1));
    }finally{await page.evaluate(()=>window.restoreFilmFetch());}
    console.log('Optional film and poster unavailable; required dialogue remains ready.');
  }
  async function prepare(link) {
    await go(link + '?prepare=1');
    await btn('Prepare offline').click();
    await page
      .getByText('Ready for offline viewing.', { exact: true })
      .waitFor({ timeout: 180000 });
    const result = await page.locator('.episode-download').innerText();
    console.log(
      'Prepared',
      link.split('/').at(-1),
      result.split('\n').filter((v) => v.includes('recordings')),
    );
    return result;
  }
  async function word(pattern) {
    const target = pattern
      ? page.getByRole('button', { name: pattern }).first()
      : page.locator('.story-dialogue [aria-label^="Inspect"]').first();
    const at = performance.now();
    await target.click();
    await dialog().waitFor();
    const link = dialog()
      .getByRole('button', { name: /^Link to / })
      .first();
    await (
      (await link.count())
        ? link
        : dialog().getByRole('button', {
            name: /Save to my vocabulary|Save as a distinct/,
          })
    ).click();
    await dialog()
      .locator('output')
      .filter({ hasText: /linked|Saved to|Already saved/ })
      .waitFor();
    await btn('Close vocabulary').click();
    return performance.now() - at;
  }
  const loads = [];
  page.on('request', (r) => loads.push(r.url()));
  await page.setViewportSize({ width: 412, height: 915 });
  let t = performance.now();
  await go(home);
  await page.getByRole('link', { name: 'Begin episode →' }).waitFor();
  console.log(
    'Library open ms',
    Math.round(performance.now() - t),
    'package requests',
    loads.filter((v) => v.endsWith('/episode.json')).length,
    'MP3 requests',
    loads.filter((v) => v.endsWith('.mp3')).length,
  );
  assert.equal(
    loads.filter((v) => v.endsWith('/episode.json') || v.endsWith('.mp3'))
      .length,
    0,
  );
  await snap('home');
  t = performance.now();
  await page.getByRole('link', { name: 'Begin episode →' }).click();
  await btn('Accept').waitFor();
  console.log('Cold episode open ms', Math.round(performance.now() - t));
  await start();
  console.log(
    'First meaningful scene including acceptance and skipping the teaser ms',
    Math.round(performance.now() - t),
  );
  await page.waitForFunction(() => window.playedLines?.length > 0);
  await press('ArrowRight');
  await page.getByRole('button', { name: /Inspect 今天/ }).waitFor();
  await snap('adaptive');
  const initialHeap = await heap();
  await press('t');
  await page.locator('.story-dialogue p[lang="en"]').waitFor();
  const previous = await page.evaluate(() => window.playedLines.length),
    soundAt = performance.now();
  await press('6');
  await page.waitForFunction((n) => window.playedLines.length > n, previous);
  console.log(
    'Recorded replay to playing ms',
    Math.round(performance.now() - soundAt),
  );
  if (process.env.LIF_RECORD_EPISODE === '1') {
    const { recordReaderUI } = await import('../sentence-reader/record.mjs');
    await recordReaderUI(
      page,
      out + '/conversation.webm',
      async () => {
        await press('6');
        await page.waitForTimeout(2400);
        await page.getByRole('button', { name: /Inspect 今天/ }).click();
        await page.waitForTimeout(700);
        await btn('Close vocabulary').click();
        await press('5');
        await page.waitForTimeout(700);
        await press('5');
        await page.waitForTimeout(400);
      },
      true,
    );
  }

  await page.getByRole('button', { name: /Inspect 今天/ }).click();
  await dialog().waitFor();
  await snap('word');
  await btn('Close vocabulary').click();
  console.log(
    'Word lookup and deliberate save ms',
    Math.round(await word(/Inspect 今天/)),
  );
  const loc = (await examples()).find((c) => c.word === '今天');
  assert.ok(loc?.sentence.startsWith('first.'));
  await page.getByText('Line help', { exact: true }).click();
  await btn('Listen slowly').click();
  await btn('Save this line').click();
  await snap('saved-line');
  await page.getByText('Line help', { exact: true }).click();
  await page.getByText(/Enjoy the Story · Viewing options/).click();
  await page
    .getByLabel('Experience', { exact: true })
    .selectOption('Learn the Language');
  await page.getByLabel('Word assistance').selectOption('full');
  await page.getByText(/Learn the Language · Viewing options/).click();
  assert.ok(await page.locator('.story-dialogue .mandarin-gloss').count());
  await snap('full');
  await page.getByText(/Learn the Language · Viewing options/).click();
  await page
    .getByLabel('Experience', { exact: true })
    .selectOption('Listening Immersion');
  await page.getByText(/Listening Immersion · Viewing options/).click();
  await page.locator('.story-dialogue .mandarin-hidden').waitFor();
  assert.equal(
    await page.locator('.story-dialogue .mandarin-chunk').count(),
    0,
  );
  await snap('immersion');
  await press('5');assert.ok(await page.locator('.story-dialogue .mandarin-chunk').count());await press('5');await page.locator('.story-dialogue .mandarin-hidden').waitFor();
  const lockedPosition=await mark();
  await page.evaluate(()=>{const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){HTMLMediaElement.prototype.play=original;return Promise.reject(new DOMException('Gesture required','NotAllowedError'));}});
  await press('6');await btn('Show line').click();
  assert.ok(await page.locator('.story-dialogue .mandarin-chunk').count());assert.deepEqual(await mark(),lockedPosition);
  await page.evaluate(()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',repeat:true,bubbles:true,cancelable:true})));assert.deepEqual(await mark(),lockedPosition);
  await page.getByText(/Listening Immersion · Viewing options/).click();
  await page
    .getByLabel('Experience', { exact: true })
    .selectOption('Enjoy the Story');
  await page.getByLabel('Word assistance').selectOption('adaptive');
  await page.getByText(/Enjoy the Story · Viewing options/).click();
  let spoken = 2,
    choices = 0,
    branch;
  const delays = [];
  while (spoken < 22) {
    if (await page.locator('[data-choice]').count()) {
      await press(choices++ ? '1' : '2');
      continue;
    }
    await next().waitFor();
    if (spoken === 11 || spoken === 17) {
      await word();
      if (!branch) branch = (await examples()).find((c) => c.id !== loc.id);
    }
    const at = performance.now();
    await press('ArrowRight');
    delays.push(performance.now() - at);
    spoken++;
  }
  assert.ok(choices > 0);
  assert.ok((await examples()).length >= 3);
  const original = await mark();
  console.log('JS heap bytes after 2 and 22 lines', initialHeap, await heap());
  await page.close();
  page = await ctx.newPage();
  setPage(page);
  await page.setViewportSize({ width: 412, height: 915 });
  await go(home);
  await page.getByRole('link', { name: 'Continue episode →' }).waitFor();
  await snap('continue');
  t = performance.now();
  await page.getByRole('link', { name: 'Continue episode →' }).click();
  await next().waitFor();
  assert.deepEqual(await mark(), original);
  console.log(
    'Resume ms',
    Math.round(performance.now() - t),
    'controller advances',
    spoken,
    'choices',
    choices,
    'median interaction ms',
    Math.round(delays.sort((a, b) => a - b)[Math.floor(delays.length / 2)]),
  );
  await go(base + '#/vocabulary/' + loc.cardId);
  const action = page
    .locator('.vocab-example')
    .filter({ hasText: 'Today, You’re the Teacher' })
    .first();
  await action.getByText('Example actions').click();
  await action.getByRole('link', { name: 'Revisit conversation' }).click();
  await page
    .locator('.episode-revisit mark')
    .filter({ hasText: '今天' })
    .waitFor();
  await btn('Replay Mandarin').click();
  await snap('context');
  assert.deepEqual(await mark(), original);
  await page.getByRole('link', { name: 'Return to my story' }).click();
  await next().waitFor();
  assert.deepEqual(await mark(), original);
  await go(base + '#/vocabulary/' + loc.cardId);
  await page.getByText('Review history and options', { exact: true }).click();
  await page.getByRole('link', { name: 'Practise this word' }).click();
  await page.locator('.study-paper').waitFor();
  assert.equal(await btn('Revisit conversation').count(), 0);
  await press('Enter');
  await btn('Change example').waitFor();
  if (!(await btn('Revisit conversation').count()))
    await btn('Change example').click();
  await btn('Revisit conversation').click();
  await page.locator('.episode-revisit mark').waitFor();
  await btn('Replay Mandarin').click();
  await press('3');
  await btn('Return to flashcard').click();
  await btn('Change example').waitFor();
  assert.deepEqual(await mark(), original);
  await prepare(story);
  await checkOptionalFilm();
  await snap('download');
  await (await import('../selective-migration/offline-browser.mjs')).checkDownloads({page,base,story,out});
  await page
    .getByRole('heading', { name: 'Five expressions from the opening' })
    .scrollIntoViewIfNeeded();
  await snap('preparation');
  await prepare(other);
  console.log(
    'Phase A stable original route, private example and source replay verified.',
  );
  let cdp;
  if (installed) {
    cdp = await browser.newBrowserCDPSession();
    await cdp.send('PWA.install', {
      manifestId: base,
      installUrlOrBundleUrl: base,
    });
  }
  await offline(true);
  if (installed) {
    await page.close();
    await cdp.send('PWA.changeAppUserSettings', {
      manifestId: base,
      displayMode: 'standalone',
    });
    await cdp.send('PWA.launch', { manifestId: base, url: home });
    for (let i = 0; i < 80; i++) {
      const found = ctx.pages().find((p) => p.url() === home);
      if (found) {
        page = found;
        break;
      }
      await new Promise((r) => setTimeout(r, 100));
    }
    setPage(page);
    assert.equal(
      await page.evaluate(
        () => matchMedia('(display-mode: standalone)').matches,
      ),
      true,
    );
    console.log(
      'Installed desktop PWA reopened standalone in airplane-mode simulation.',
    );
  } else await page.reload();
  await go(home);
  await page.getByRole('heading', { name: 'Chinese', exact: true }).waitFor();
  const startTraffic = traffic(), cachedAt=performance.now();
  await go(story);
  await next().waitFor();
  console.log('Offline prepared scene launch ms',Math.round(performance.now()-cachedAt));
  await press('6');
  await page.waitForFunction(() => window.playedLines.length > 0);
  await word();
  await go(story + '?context=' + loc.id);
  await page.locator('.episode-revisit mark').waitFor();
  await btn('Replay Mandarin').click();
  await go(other);
  await start();
  await press('ArrowRight');
  await go(story);
  await next().waitFor();
  assert.deepEqual(await mark(), original);
  console.log(
    'Prepared offline playback same-origin requests',
    traffic() - startTraffic,
  );
  assert.equal(traffic() - startTraffic, 0);
  await offline(false);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  // The older attempt is archived before a deliberate start of the new edition.

  await go(story + '?prepare=1');
  await btn('Check for a newer edition').click();
  await btn('Keep my route and start the new edition').click();
  await start();
  for (let i = 0; i < 5; i++) await press('ArrowRight');
  const revisedPosition = await mark();
  assert.equal(revisedPosition.edition, 'rehearsal');
  const oldView = story + '?context=' + loc.id;
  await go(oldView);
  await page.locator('.episode-revisit mark').waitFor();
  await btn('View line in my current edition').click();
  await btn('Translation').click();
  await page
    .getByText('I am the teacher. Today I need to speak Chinese.', {
      exact: true,
    })
    .waitFor();
  await page.getByRole('link', { name: 'Return to my story' }).click();
  await next().waitFor();
  assert.deepEqual(await mark(), revisedPosition);
  if (branch) {
    await go(story + '?context=' + branch.id);
    await page.locator('.episode-revisit article').waitFor();
    assert.equal(await btn('View line in my current edition').count(), 0);
  }
  await prepare(story);
  await checkOptionalFilm();
  await offline(true);
  await page.reload();
  await go(oldView);
  await btn('View line in my current edition').click();
  await btn('Replay Mandarin').click();
  assert.deepEqual(await mark(), revisedPosition);
  await offline(false);
  await go(story);
  await next().waitFor();
  let guard = 0;
  while (
    !(await page.getByRole('heading', { name: 'Story complete' }).count()) &&
    guard++ < 150
  ) {
    if (await page.locator('[data-choice]').count()) await press('1');
    else await press('ArrowRight');
  }
  await page.getByRole('heading', { name: 'Story complete' }).waitFor();
  await snap('completion');
  console.log('JS heap bytes near completed route', await heap());
  await page.getByRole('link', { name: 'Listen to this route' }).click();
  await btn('Continuous listening').click();
  await btn('Pause').click();
  await btn('Next').click();
  await btn('Previous').click();
  await go(other + '?prepare=1');
  const otherKey = key.replace(slug, 'a-message-from-tomorrow'),
    otherMark = await page.evaluate((k) => localStorage.getItem(k), otherKey);
  await btn('Remove episode download').click();
  await page
    .getByText('Download removed. Your place and saved lines are kept.')
    .waitFor();
  assert.equal(
    await page.evaluate((k) => localStorage.getItem(k), otherKey),
    otherMark,
  );
  assert.equal(
    before,
    JSON.stringify([
      await records('student_card_state'),
      await records('flashcard_review_events'),
    ]),
  );
  assert.equal(episodeWrites(), 0);
  for (const [w, h] of [
    [320, 568],
    [390, 844],
    [412, 915],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await go(home);
    await page.getByRole('heading', { name: 'Chinese', exact: true }).waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    if (w === 1024) await snap('library-tablet');
    await go(other);await next().waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  console.log(
    'Examples committed locally',
    (await examples()).length,
    'remote',
    backendRows.reading_word_contexts.length,
  );
  assert.equal(retried(), true);
  const remoteIds = new Set(
    backendRows.reading_word_contexts.map((r) => r.$id),
  );
  for (const c of await examples()) assert.ok(remoteIds.has(c.id));
  console.log('Lost acknowledgement retried:', retried());
  await page.evaluate(()=>localStorage.setItem('fixture-account-override','separate-unenrolled-fixture')); await page.reload();await go(story);await page.waitForFunction(()=>!location.hash.includes('/chinese/episodes/'));
  assert.equal(await page.locator('.story-dialogue,.episode-revisit mark').count(),0);console.log('Separate signed-out account could not open the independent episode.');
  if (installed) await cdp.send('PWA.uninstall', { manifestId: base });
  console.log(
    'Original + revised editions online/offline, retained FSRS and examples, completed route listening, six layouts, classroom writes',
    episodeWrites(),
    'synchronized contexts',
    backendRows.reading_word_contexts.length,
  );
}
