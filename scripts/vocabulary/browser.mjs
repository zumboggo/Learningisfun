import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
export async function checkVocabulary({
  ctx,
  page,
  base,
  records,
  fixtures,
  backendRows,
  offline,
  edits,
  setPage,
  episodeWrites,
  network,
  downloads,
  tenSaves,
}) {
  const folder = process.env.LIF_VOCAB_CAPTURES || 'docs/design/connected-vocabulary';
  await mkdir(folder, { recursive: true });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const before = await records('student_card_state'),
    events = await records('flashcard_review_events');
  await page.goto(base + '#/read/lost-in-chengdu?sentenceId=friend');
  await button('Reading preferences').click();
  await page.getByText('Offline reading', { exact: true }).click();
  await button('Download for offline reading').click();
  await page
    .getByText(/Text ready · (\d+) of \1 recordings stored/)
    .waitFor({ timeout: 120000 });
  await button('Close dialog').click();
  await button('朋友').click();
  const candidate = page.getByRole('button', {
    name: /Super Supportive Vocabulary.*friend$/,
  });
  await candidate.click();
  await page
    .getByText('Reading example linked to Super Supportive Vocabulary.')
    .waitFor();
  await candidate.click();
  await page.getByText('Already saved from this sentence.').waitFor();
  await button('Close dialog').click();
  await page.goto(base + '#/vocabulary');
  await page.getByRole('searchbox').fill('pengyou');
  await page.getByRole('link', { name: /朋友.*friend/ }).click();
  await page
    .locator('.vocab-entry > .vocab-meta')
    .filter({ hasText: 'Super Supportive Vocabulary' })
    .waitFor();
  await button('◖ Listen').click();
  await page.getByText('Review history and options', { exact: true }).click();
  await page.getByText(/· good$/).waitFor();
  await page.getByText('Add a personal example', { exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Personal example' })
    .fill('她是我的朋友。');
  await button('Save example').click();
  await page.getByText('她是我的朋友。', { exact: true }).waitFor();
  await page.getByText('My memory aid', { exact: true }).first().click();
  await page
    .getByRole('textbox', { name: 'My memory aid' })
    .fill('A friend from the Chengdu station.');
  await button('Save memory aid').click();
  await page.getByText('Private memory aid saved.').waitFor();
  await page.setViewportSize({ width: 412, height: 915 });
  await page.locator('.vocab-entry h2').scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: folder + '/entry.png' });
  await offline(true);
  const original = page
    .locator('.vocab-example')
    .filter({ hasText: '在成都迷路了' });
  await original.getByText('Example actions').click();
  await original.getByRole('button', { name: 'Correct sense' }).click();
  await original.getByRole('button', { name: /a romantic partner/ }).click();
  await page.getByText(/Example moved/).waitFor();
  await page.waitForFunction(
    () => document.querySelectorAll('.vocab-example').length === 1,
  );
  assert.equal(await page.locator('.vocab-example').count(), 1);
  await page.close();
  page = await ctx.newPage();
  setPage(page);
  await page.goto(base + '#/vocabulary/friend-other');
  await page
    .locator('.vocab-example')
    .filter({ hasText: '在成都迷路了' })
    .waitFor();
  assert.deepEqual(await records('student_card_state'), before);
  assert.deepEqual(await records('flashcard_review_events'), events);
  await offline(false);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  for (let i = 0; i < 50 && edits() < 2; i++)
    await new Promise((r) => setTimeout(r, 300));
  assert.ok(edits() >= 2, 'lost acknowledgement retried');
  assert.equal(
    backendRows.reading_word_contexts.filter(
      (r) => JSON.parse(r.payload).field === 'sense',
    ).length,
    1,
  );
  await page.goto(base + '#/vocabulary');
  await page.getByRole('searchbox').fill('pengyou');
  await page.getByRole('link', { name: /朋友.*friend/ }).waitFor();
  await page.getByRole('searchbox').fill('');
  await page
    .getByRole('heading', { name: 'My Vocabulary' })
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: folder + '/browser.png' });
  console.log(
    'Phase A passed: source membership, downloaded pronunciation, review history, duplicate save, two sources, offline correction and reopen, one remote correction after lost acknowledgement, unchanged FSRS and events.',
  );
  await connected({
    page,
    base,
    button,
    folder,
    records,
    before,
    events,
    episodeWrites,
    network,
    offline,
    fixtures,
    downloads,
    tenSaves,
  });
  if (process.env.LIF_RECORD_VOCABULARY === '1') {
    await page.setViewportSize({ width: 412, height: 915 });
    await page.goto(base + '#/read/lost-in-chengdu?sentenceId=promise');
    await button('Reading preferences').click();
    await button('Immersion').click();
    await button('Close dialog').click();
    const { recordReaderUI } = await import('../sentence-reader/record.mjs');
    await recordReaderUI(page, folder + '/journey.webm', async () => {
      const beat = () => page.waitForTimeout(650);
      await beat();
      await button('刚到').click();
      await beat();
      await button('Hear phrase').click();
      await page.waitForTimeout(1400);
      await page
        .getByRole('button', {
          name: /Super Supportive Vocabulary.*just arrived/,
        })
        .click();
      await page.getByText(/Reading example linked/).waitFor();
      await beat();
      await page
        .getByRole('button', { name: /Open My Vocabulary · just arrived/ })
        .click();
      await beat();
      await page
        .getByText('Review history and options', { exact: true })
        .click();
      await page.getByRole('link', { name: 'Practise this word' }).click();
      await page.locator('.study-paper').waitFor();
      await beat();
      await button('Reveal answer').click();
      await button('Change example').click();
      await beat();
      await button('Play example').click();
      await page.waitForTimeout(2900);
    });
  }
  await page.close();
}

async function connected({
  page,
  base,
  button,
  folder,
  records,
  before,
  events,
  episodeWrites,
  network,
  offline,
  fixtures,
  downloads,
  tenSaves,
}) {
  const today = fixtures.flashcard_cards.find((c) => c.front === '今天');
  assert.ok(today, 'authored 今天 in Chengdu sample');
  await page.goto(base + '#/read/lost-in-chengdu?sentenceId=guide');
  await button('今天').click();
  await page
    .getByRole('button', { name: /Super Supportive Vocabulary.*today/ })
    .first()
    .click();
  await page.getByText(/Reading example linked/).waitFor();
  await button('Close dialog').click();
  await page.goto(base + '#/game/play/vocab-fixture');
  const token = page.getByRole('button', { name: /Inspect 今天/ });
  await token.waitFor();
  const progress = await page.locator('.story-dialogue').innerText(),
    writes = episodeWrites();
  await token.click();
  await button('Hear phrase').click();
  await page.getByRole('button', { name: /Link to today/ }).click();
  await page.getByText(/Reading example linked/).waitFor();
  await button('Open word entry').click();
  await page.locator('.vocab-example').nth(1).waitFor();
  await page.screenshot({ path: folder + '/episode.png' });
  await page.keyboard.press('ArrowRight');
  await button('Close vocabulary').click();
  assert.equal(await page.locator('.story-dialogue').innerText(), progress);
  assert.equal(episodeWrites(), writes);
  await page.goto(base + '#/vocabulary/' + today.$id);
  await page.getByText('Review history and options', { exact: true }).click();
  await page.getByRole('link', { name: 'Practise this word' }).click();
  await page.locator('.study-paper').waitFor();
  assert.equal(await page.locator('.vocab-example,.example-line').count(), 0);
  await page.keyboard.press('Enter');
  await button('Change example').waitFor();
  await button('Change example').click();
  await page.locator('.example-line').waitFor();
  await page.screenshot({ path: folder + '/review.png' });
  assert.deepEqual(await records('student_card_state'), before);
  assert.deepEqual(await records('flashcard_review_events'), events);
  await page.goto(base + '#/read/lost-in-chengdu?sentenceId=promise');
  await button('Reading preferences').click();
  const mode = page.getByLabel('Word-level assistance');
  await mode.selectOption('adaptive');
  await button('Close dialog').click();
  const counts = {};
  for (const preset of ['adaptive', 'gentle', 'independent', 'full']) {
    await button('Reading preferences').click();
    if (preset === 'full') await button('Full support').click();
    else await mode.selectOption(preset);
    await button('Close dialog').click();
    counts[preset] = [
      await page.locator('.sr-passage .sr-ruby').count(),
      await page.locator('.sr-passage .sr-gloss').count(),
    ];
    if (preset === 'adaptive')
      await page.screenshot({ path: folder + '/adaptive.png' });
  }
  assert.ok(counts.adaptive[1] > counts.gentle[1]);
  assert.ok(counts.gentle[0] > counts.independent[0]);
  assert.ok(counts.full[0] > counts.adaptive[0]);
  await button('Reading preferences').click();
  await mode.selectOption('adaptive');
  await button('Close dialog').click();
  const baselines = await page
    .locator('.sr-passage .sr-surface')
    .evaluateAll((nodes) =>
      nodes.map((n) => Math.round(n.getBoundingClientRect().top)),
    );
  assert.ok(
    Math.max(...baselines) - Math.min(...baselines) <= 2,
    'known and supported words share a text baseline on the desktop line',
  );
  const established = page.locator('.sr-word').filter({ hasText: '刚到' });
  assert.equal(await established.locator('.sr-ruby').count(), 0);
  await button('Pinyin').click();
  assert.equal(await established.locator('.sr-ruby').count(), 1);
  await offline(true);
  const start = network(),
    navigationStart = performance.now();
  for (let i = 0; i < 100; i++)
    await page.keyboard.press(i % 2 ? 'ArrowLeft' : 'ArrowRight');
  const navigationMs = Math.round(performance.now() - navigationStart);
  assert.equal(network() - start, 0);
  const lookupsStart = performance.now();
  for (let i = 0; i < 10; i++) {
    await page.locator('.sr-word').first().click();
    await button('Close dialog').click();
  }
  console.log(
    'Prepared reader: 100 transitions',
    navigationMs,
    'ms; 10 word open/close interactions',
    Math.round(performance.now() - lookupsStart),
    'ms; same-origin requests',
    network() - start,
  );
  assert.equal(network() - start, 0);
  await offline(false);
  assert.deepEqual(await records('student_card_state'), before);
  await page.goto(base + '#/texts/world-reading?classId=fixture-class');
  await page.getByLabel('Your language').selectOption('zh-Hans');
  await page.getByRole('button', { name: 'Sentence Mode' }).click();
  await button('warrior').click();
  await page.getByLabel('My meaning').fill('战士');
  await button('Save to my vocabulary').click();
  await page.getByText(/Saved to Words from Reading/).waitFor();
  await page.getByRole('button', { name: /Open My Vocabulary · 战士/ }).click();
  await page
    .locator('.vocab-entry h2')
    .filter({ hasText: 'warrior' })
    .waitFor();
  await button('← Back').click();
  await button('Close dialog').click();
  await page.getByLabel('Exit sentence reader').click();
  assert.ok(
    (await records('text_paragraphs')).some(
      (r) => r.content === 'The warrior waited. The wooden gate opened.',
    ),
  );
  await page.goto(base + '#/decks/support/review?autostart=1&mode=unlimited');
  await page.locator('.study-paper[data-back=false]').waitFor();
  const mediaBefore = downloads(),
    reqBefore = network(),
    words = new Set();
  for (let i = 0; i < 50; i++) {
    await page.locator('.study-paper[data-back=false]').waitFor();
    words.add(await page.locator('.book-prompt').innerText());
    await button('Play pronunciation').click();
    await page.locator('.listen-icon[data-playing=true]').first().waitFor();
    await page
      .locator('.listen-icon[data-playing=true]')
      .first()
      .waitFor({ state: 'detached' });
    await button('Reveal answer').click();
    await page.locator('.study-paper[data-back=true]').waitFor();
    await page.keyboard.press('3');
  }
  assert.equal(downloads() - mediaBefore, 0, 'cached 50-card media downloads');
  assert.ok(words.size >= 48);
  console.log(
    'Cached 50-card practice',
    words.size,
    'different written prompts,',
    network() - reqBefore,
    'same-origin requests,',
    downloads() - mediaBefore,
    'pronunciation downloads.',
  );
  await page.goto(base + '#/vocabulary/' + today.$id);
  await page.getByText('Add a personal example', { exact: true }).click();
  await offline(true);
  for (let i = 0; i < 10; i++) {
    await page
      .getByRole('textbox', { name: 'Personal example', exact: true })
      .fill('Offline example ' + i);
    await button('Save example').click();
    await page.waitForFunction(
      () =>
        !document.querySelector('.vocab-entry[aria-busy=true]') &&
        document.querySelector('textarea[aria-label="Personal example"]')
          ?.value === '',
    );
    await page.getByText('Offline example ' + i, { exact: true }).waitFor();
  }
  assert.equal(tenSaves.calls, 0);
  await offline(false);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  for (let i = 0; i < 100 && tenSaves.calls < 10; i++)
    await new Promise((r) => setTimeout(r, 150));
  assert.equal(tenSaves.calls, 10);
  console.log(
    'Ten offline examples synchronized in',
    tenSaves.calls,
    'function writes;',
    tenSaves.bytes,
    'JSON request bytes before transport.',
  );
  await page.goto(base + '#/vocabulary');
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [412, 915],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({
      colorScheme: width === 1024 ? 'dark' : 'light',
      reducedMotion: 'reduce',
    });
    await page.locator('.vocab-list li').first().waitFor();
    assert.ok(
      await page
        .locator('.vocabulary')
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      'vocabulary fits ' + width,
    );
    if (width === 1024 || width === 1440)
      await page.screenshot({ path: folder + '/vocabulary-' + width + '.png' });
  }
  console.log(
    'Connected Chengdu → episode → review verified; digest unchanged. Adaptive ruby/gloss counts',
    counts,
    '; 100 offline transitions, zero same-origin requests. Six simulated viewports.',
  );
}
