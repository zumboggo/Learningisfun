import assert from 'node:assert/strict';

export function academicFixtures(user, cls, now) {
  const textId = 'world-reading';
  return {
    texts: [
      {
        $id: textId,
        title: 'The Open Gate',
        author: 'Fixture',
        teacherId: cls.teacherId,
        status: 'published',
        contentMode: 'full',
        externalUrl: '',
        createdAt: now,
        updatedAt: now,
      },
    ],
    text_paragraphs: [
      {
        $id: 'gate-one',
        textId,
        sortOrder: 0,
        content: 'The warrior waited. The wooden gate opened.',
      },
      { $id: 'gate-two', textId, sortOrder: 1, content: 'The room was empty.' },
    ],
    text_assignments: [
      {
        $id: 'gate-assignment',
        textId,
        classId: cls.$id,
        isAssignedReading: true,
        isCopywork: false,
        assignedAt: now,
        dueDate: null,
      },
    ],
  };
}
export function articleResponse(b, f) {
  if (b.action === 'readTexts')
    return {
      texts: f.texts,
      paragraphs: f.text_paragraphs,
      assignments: f.text_assignments,
      annotations: [],
    };
  if (b.action === 'generateTextTranslation')
    return {
      status: 'ready',
      pairs: b.content.includes('warrior')
        ? [
            { english: 'The warrior waited. ', translation: '战士等着。' },
            { english: 'The wooden gate opened.', translation: '木门开了。' },
          ]
        : [{ english: b.content, translation: '房间里没有人。' }],
    };
}
export async function extendedChecks({ base, page, records, traffic }) {
  const btn = (name) => page.getByRole('button', { name, exact: true }),
    press = (k) => page.keyboard.press(k);
  await page.goto(base + '#/texts/world-reading?classId=fixture-class');
  await page.getByLabel('Your language').selectOption('zh-Hans');
  await page.getByText('战士等着。 木门开了。').waitFor();
  await btn('Sentence Mode').click();
  await btn('Translation').click();
  await page.getByText('战士等着。', { exact: true }).waitFor();
  await press('ArrowRight');
  await btn('Translation').click();
  await page.getByText('木门开了。', { exact: true }).waitFor();
  await btn('wooden').click();
  await page.getByText('No prepared definition for this word.').waitFor();
  await btn('Close dialog').click();
  await btn('Exit sentence reader').click();
  await page.getByRole('region', { name: 'Paragraph 1' }).waitFor();
  await btn('Sentence Mode').click();
  await btn('Sentence actions').click();
  await btn('Use in question').click();
  await page.waitForURL(/discussions\/texts\/world-reading\/fixture-class/);
  const selected = await page.evaluate(() => history.state?.usr?.selectedQuote);
  assert.equal(selected.paragraph, 1);
  assert.equal(selected.quotation, 'The wooden gate opened.');
  assert.equal(
    (await records('text_paragraphs'))[0].content,
    'The warrior waited. The wooden gate opened.',
  );
  const start = performance.now();
  await page.goto(base + '#/read/tomorrow-shop');
  await btn('Next sentence').waitFor();
  const openMs = Math.round(performance.now() - start);
  await btn('Reading preferences').click();
  await btn('Full support').click();
  await page.getByText('Appearance', { exact: true }).click();
  await page.getByLabel('Theme', { exact: true }).selectOption('sepia');
  await btn('Close dialog').click();
  const views = [
    [320, 568, 'book'],
    [390, 844, 'minimal'],
    [412, 915, 'sepia'],
    [768, 1024, 'midnight'],
    [1024, 768, 'oled'],
    [1366, 768, 'book'],
    [1440, 900, 'book'],
  ];
  for (const [width, height, theme] of views) {
    await page.setViewportSize({ width, height });
    await btn('Reading preferences').click();
    await page.getByText('Appearance', { exact: true }).click();
    await page.getByLabel('Theme', { exact: true }).selectOption(theme);
    if (width === 320) {
      await page.getByLabel('Source text size', { exact: true }).focus();
      await press('End');
    } else if (width === 390) {
      await page.getByLabel('Source text size', { exact: true }).focus();
      await press('Home');
    }
    await btn('Close dialog').click();
    assert(await page.locator('.sr-listen').isVisible());
    assert(
      await page.evaluate(
        () =>
          document.querySelector('.sr-page').scrollWidth <=
          document.querySelector('.sr-page').clientWidth + 1,
      ),
    );
    await page.screenshot({
      path: (process.env.LIF_READER_CAPTURES||'docs/design/sentence-reader')+'/view-' + width + '.png',
    });
  }
  await press('5');
  await btn('Exit Flow Mode').waitFor();
  await press('6');
  await btn('Stop').waitFor();
  await press('ArrowRight');
  await btn('Listen').waitFor();
  await press('l');
  await btn('Stop').waitFor();
  await press('l');
  await btn('Listen').waitFor();
  await press('5');
  const heap = () =>
      page.evaluate(() => performance.memory?.usedJSHeapSize ?? 0),
    initialHeap = await heap(),
    network = traffic(),
    t = performance.now();
  for (let i = 0; i < 55; i++) await press('ArrowRight');
  for (let i = 0; i < 52; i++) await press('ArrowLeft');
  await page
    .getByText('5 / 65', { exact: true })
    .waitFor({ timeout: 1500 })
    .catch(async () => {
      assert.match(
        await page.locator('.sr-position').innerText(),
        /5\s*\/\s*\d+/,
      );
    });
  const elapsed = Math.round(performance.now() - t),
    endHeap = await heap();
  assert.equal((await records('card_reviews')).length, 0);
  console.log(
    JSON.stringify({
      articleReference: selected.paragraph,
      viewports: views.length,
      coldStoryOpenMs: openMs,
      transitions: 107,
      navigationMs: elapsed,
      navigationNetwork: traffic() - network,
      heapStart: initialHeap,
      heapEnd: endHeap,
    }),
  );
}
