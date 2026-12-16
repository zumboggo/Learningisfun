import { db } from '@/db/schema';
import { executeLearningContent } from './learning-content.service';
import {
  projectSource,
  validateSource,
  type Source,
} from '../../functions/learning-content/src/generated-cards.js';
export {
  blanks,
  projectSource,
  validateSource,
  stableKey,
} from '../../functions/learning-content/src/generated-cards.js';
export type {
  Target,
  Source,
  Mask,
  Generated,
} from '../../functions/learning-content/src/generated-cards.js';
type Edit = { source: Source; revision: string; base: string };
export type SourceRecord = {
  source: Source;
  revision: string;
  retired: string[];
  pending: Edit[];
  error?: string;
};
export const sourcePrefix = (deck: string) => 'generated-source:' + deck + ':';
const keyFor = (deck: string, id: string) => sourcePrefix(deck) + id;
export async function localSources(deck: string): Promise<SourceRecord[]> {
  const rows = await db.app_metadata.where('key').startsWith(sourcePrefix(deck)).toArray();
  return rows.map((row) => JSON.parse(row.value));
}
async function checkOwner(owner: string, deck: string) {
  const [d, account] = await Promise.all([
    db.flashcard_decks.get(deck),
    db.app_metadata.get('currentUserId'),
  ]);
  if (!d || d.creatorId !== owner || account?.value !== owner)
    throw Error('Reopen this deck with its owner account.');
}
export async function refreshSources(owner: string, deck: string, discardId?: string) {
  await checkOwner(owner, deck);
  if (!navigator.onLine) return;
  const original = new Map((await localSources(deck)).map((r) => [r.source.id, r.revision]));
  const { sources } = await executeLearningContent<{ sources: Omit<SourceRecord, 'pending'>[] }>({
    action: 'listCardSources',
    deckId: deck,
  });
  await checkOwner(owner, deck);
  for (const remote of sources) {
    const key = keyFor(deck, remote.source.id),
      cards = await projectSource(deck, remote.source, new Date().toISOString());
    await db.transaction('rw', db.app_metadata, db.flashcard_cards, async () => {
      const local = await db.app_metadata.get(key);
      if (local && JSON.parse(local.value).revision !== original.get(remote.source.id)) return;
      if (local && JSON.parse(local.value).pending.length && discardId !== remote.source.id) return;
      const rows = await db.flashcard_cards.where('deckId').equals(deck).toArray();
      const active = new Set(cards.map((c) => c.$id));
      await db.flashcard_cards.bulkDelete(
        rows
          .filter((c) => sourceOf(c) === remote.source.id && !active.has(c.$id))
          .map((c) => c.$id),
      );
      await db.flashcard_cards.bulkPut(cards);
      await db.app_metadata.put({ key, value: JSON.stringify({ ...remote, pending: [] }) });
    });
  }
}
export function sourceOf(card: { languageMedia?: string }): string | undefined {
  if (!card.languageMedia?.includes('"generated"')) return;
  try {
    return JSON.parse(card.languageMedia).generated?.sourceId;
  } catch {
    return;
  }
}
export async function saveSource(owner: string, deck: string, source: Source, base: string) {
  validateSource(source);
  await checkOwner(owner, deck);
  const cards = await projectSource(deck, source, new Date().toISOString());
  if (cards.some((c) => c.languageMedia!.length > 16000))
    throw Error('Split the image into smaller groups to fit the card media limit.');
  const key = keyFor(deck, source.id),
    revision = crypto.randomUUID();
  await db.transaction('rw', db.app_metadata, db.flashcard_cards, async () => {
    const row = await db.app_metadata.get(key),
      prev: SourceRecord | undefined = row && JSON.parse(row.value);
    if ((prev?.revision || '') !== base)
      throw Error('Another edit is saved on this device. Reopen the source.');
    const active = new Set(source.targets.map((t) => t.id)),
      retired = new Set(prev?.retired || []);
    for (const t of prev?.source.targets || []) if (!active.has(t.id)) retired.add(t.id);
    if (source.targets.some((t) => retired.has(t.id)))
      throw Error('A retired target must receive a new identity.');
    const ids = new Set(cards.map((c) => c.$id)),
      old = await db.flashcard_cards.where('deckId').equals(deck).toArray();
    await db.flashcard_cards.bulkDelete(
      old.filter((c) => sourceOf(c) === source.id && !ids.has(c.$id)).map((c) => c.$id),
    );
    await db.flashcard_cards.bulkPut(cards);
    await db.app_metadata.put({ key: 'pending-author:' + deck, value: '1' });
    await db.app_metadata.put({
      key,
      value: JSON.stringify({
        source,
        revision,
        retired: [...retired],
        pending: [...(prev?.pending || []), { source, revision, base }],
      }),
    });
  });
  await flushSources(owner, deck);
  return revision;
}
export async function flushSources(owner: string, deck: string) {
  if (!navigator.onLine) return;
  async function sync() {
    await checkOwner(owner, deck);
    for (const local of await localSources(deck)) {
      const key = keyFor(deck, local.source.id);
      for (const edit of local.pending) {
        try {
          await executeLearningContent({ action: 'saveCardSource', deckId: deck, ...edit });
          await checkOwner(owner, deck);
        } catch (e) {
          await db.transaction('rw', db.app_metadata, async () => {
            const row = await db.app_metadata.get(key);
            if (row) {
              const r = JSON.parse(row.value);
              r.error = e instanceof Error ? e.message : 'Waiting for connection.';
              await db.app_metadata.put({ key, value: JSON.stringify(r) });
            }
          });
          break;
        }
        await db.transaction('rw', db.app_metadata, async () => {
          const row = await db.app_metadata.get(key);
          if (!row) return;
          const r: SourceRecord = JSON.parse(row.value);
          r.pending = r.pending.filter((p) => p.revision !== edit.revision);
          delete r.error;
          await db.app_metadata.put({ key, value: JSON.stringify(r) });
        });
      }
    }
    await db.transaction('rw', db.app_metadata, async () => {
      if (!(await localSources(deck)).some((r) => r.pending.length))
        await db.app_metadata.delete('pending-author:' + deck);
    });
  }
  if (navigator.locks) await navigator.locks.request('lif-author:' + owner + ':' + deck, sync);
  else await sync();
}
