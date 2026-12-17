import assert from 'node:assert/strict';
export async function benchmark({ page, base, user, deck, card, ctx }) {
  // Warm the route before disconnecting. Fixtures are confined to a disposable profile.
  await page.goto(base + '#/vocabulary');
  await page.locator('.vocab-list li').first().waitFor();
  await ctx.setOffline(true);
  let previous = 0;
  for (const count of [500, 5000, 20000]) {
    await page.goto(base + '#/practice/pronunciation/zh');
    await page
      .getByRole('button', { name: 'Study now', exact: true })
      .waitFor();
    const bytes = await page.evaluate(
      async ({ id, deck, card, count, previous }) => {
        const db = await new Promise((r) => {
          const q = indexedDB.open('LearningIsFunDB:' + id);
          q.onsuccess = () => r(q.result);
        });
        let bytes = 0;
        const tx = db.transaction(
          ['flashcard_cards', 'flashcard_decks', 'app_metadata'],
          'readwrite',
        );
        tx.objectStore('flashcard_decks').put({
          ...deck,
          $id: 'personal',
          creatorId: id,
          type: 'personal',
        });
        for (let i = previous; i < count; i++) {
          const key = 'word-' + i,
            w = {
              ...card,
              $id: key,
              front: 'Term ' + i,
              frontMarkdown: 'Term ' + i,
              back: 'Meaning ' + i,
              backMarkdown: 'Meaning ' + i,
              deckId: i % 2 ? 'personal' : deck.$id,
              languageMedia: '{"language":"en","translationLanguage":"zh-CN"}',
            };
          tx.objectStore('flashcard_cards').put(w);
          for (let j = 0; j < 2; j++) {
            const row = {
              key: 'reading-context:rc_b' + i + '-' + j,
              value: JSON.stringify({
                cardId: key,
                book: 'book-' + j,
                title: 'Prepared source ' + j,
                sentence: 's-' + i,
                word: w.front,
                gloss: w.back,
                text: 'I encountered term ' + i + ' here.',
                translation: '例句。',
              }),
            };
            bytes += new TextEncoder().encode(JSON.stringify(row)).length;
            tx.objectStore('app_metadata').put(row);
          }
        }
        await new Promise((res, rej) => {
          tx.oncomplete = res;
          tx.onerror = () => rej(tx.error);
        });
        db.close();
        return bytes;
      },
      { id: user.$id, card, deck, count, previous },
    );
    const start = performance.now();
    await page.goto(base + '#/vocabulary');
    await page.reload();
    await page
      .getByText((count + 1).toLocaleString('en-US') + ' entries', {
        exact: true,
      })
      .waitFor({ timeout: 90000 });
    const opened = performance.now();
    await page.getByRole('searchbox').fill('Meaning ' + (count - 1));
    await page.getByText(/^1 entr(y|ies)$/).waitFor();
    const searched = performance.now();
    await page.locator('.vocab-list a').click();
    await page.locator('.vocab-example').nth(1).waitFor();
    const entry = performance.now();
    assert.equal(await page.locator('.vocab-example').count(), 2);
    console.log(
      JSON.stringify({
        items: count,
        contexts: count * 2,
        openMs: Math.round(opened - start),
        searchMs: Math.round(searched - opened),
        entryMs: Math.round(entry - searched),
        contextBytesPerItem: Math.round(bytes / (count - previous)),
      }),
    );
    previous = count;
  }
}
