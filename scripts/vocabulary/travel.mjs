import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
export async function travelChecks({
  page,
  base,
  ctx,
  browser,
  fixtures,
  user,
  setPage,
  offline,
  traffic,
}) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  const stories = ['tomorrow-shop', 'wrong-train'];
  for (const slug of stories) {
    await page.goto(base + '#/read/' + slug);
    await button('Next sentence').waitFor();
  }
  await page.goto(base + '#/read/lost-in-chengdu');
  await button('Reading preferences').click();
  await page.getByText('Offline reading', { exact: true }).click();
  await button('Download for offline reading').click();
  await page
    .getByText(/Text ready · (\d+) of \1 recordings stored/)
    .waitFor({ timeout: 90000 });
  await button('Close dialog').click();
  await page.goto(base + '#/vocabulary/friend');
  await page.getByText('My memory aid', { exact: true }).click();
  await page
    .getByRole('textbox', { name: 'My memory aid' })
    .fill('Only learner A');
  await button('Save memory aid').click();
  await page.getByText('Private memory aid saved.').waitFor();
  const cdp = await browser.newBrowserCDPSession();
  await cdp.send('PWA.install', {
    manifestId: base,
    installUrlOrBundleUrl: base,
  });
  try {
    await offline(true);
    const start = traffic();
    let seen = 0;
    for (const slug of stories) {
      const book = JSON.parse(
        await readFile('public/reader/' + slug + '.json', 'utf8'),
      );
      const n = book.chapters.flatMap((c) => c.sentences).length;
      await page.goto(base + '#/read/' + slug);
      await button('Next sentence').waitFor();
      for (let i = 0; i < n && seen < 100; i++) {
        await page.waitForFunction(
          (index) =>
            Number(document.querySelector('.sr-position progress')?.value) ===
            index,
          i + 1,
        );
        seen++;
        if (i < n - 1 && seen < 100) await page.keyboard.press('ArrowRight');
      }
    }
    assert.equal(seen, 100);
    console.log(
      'Distinct offline sentences',
      seen,
      'across two books; same-origin requests',
      traffic() - start,
    );
    assert.equal(traffic() - start, 0);
    await page.close();
    await cdp.send('PWA.changeAppUserSettings', {
      manifestId: base,
      displayMode: 'standalone',
    });
    await cdp.send('PWA.launch', {
      manifestId: base,
      url: base + '#/vocabulary/friend',
    });
    for (let i = 0; i < 80; i++) {
      const found = ctx
        .pages()
        .find((p) => p.url().includes('#/vocabulary/friend'));
      if (found) {
        page = found;
        break;
      }
      await new Promise((r) => setTimeout(r, 100));
    }
    setPage(page);
    await page.getByText('My memory aid', { exact: true }).click();
    assert.equal(
      await page.getByRole('textbox', { name: 'My memory aid' }).inputValue(),
      'Only learner A',
    );
    assert.ok(
      await page.evaluate(
        () => matchMedia('(display-mode: standalone)').matches,
      ),
    );
    await page.evaluate(() =>
      localStorage.setItem('fixture-account-override', 'session6-other'),
    );
    await page.goto(base + '#/read/lost-in-chengdu');
    await page.reload();
    await page.evaluate(async (f) => {
      const id = 'session6-other',
        db = await new Promise((r) => {
          const req = indexedDB.open('LearningIsFunDB:' + id);
          req.onsuccess = () => r(req.result);
        });
      const tables = {
        users: [{ ...f.users[0], $id: id }],
        app_metadata: [{ key: 'currentUserId', value: id }],
        flashcard_cards: [f.flashcard_cards[0]],
        flashcard_decks: [
          { ...f.flashcard_decks[0], type: 'personal', creatorId: id },
        ],
      };
      const tx = db.transaction(Object.keys(tables), 'readwrite');
      for (const [name, rows] of Object.entries(tables))
        for (const row of rows) tx.objectStore(name).put(row);
      await new Promise((r, j) => {
        tx.oncomplete = r;
        tx.onerror = () => j(tx.error);
      });
      db.close();
    }, fixtures);
    await page.goto(base + '#/vocabulary/friend');
    await page.reload();
    await page.getByText('My memory aid', { exact: true }).click();
    assert.equal(
      await page.getByRole('textbox', { name: 'My memory aid' }).inputValue(),
      '',
    );
    await page
      .getByRole('textbox', { name: 'My memory aid' })
      .fill('Only learner B');
    await button('Save memory aid').click();
    await page.getByText('Private memory aid saved.').waitFor();
    await page.evaluate(() =>
      localStorage.removeItem('fixture-account-override'),
    );
    await page.reload();
    await page.getByText('My memory aid', { exact: true }).click();
    assert.equal(
      await page.getByRole('textbox', { name: 'My memory aid' }).inputValue(),
      'Only learner A',
    );
    console.log(
      'Installed standalone Chrome PWA relaunched offline; the same browser retained two distinct private memory aids in the two account databases.',
    );
  } finally {
    await cdp.send('PWA.uninstall', { manifestId: base });
  }
}
