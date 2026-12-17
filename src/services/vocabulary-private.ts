import { db } from '@/db/schema';
import { executeLearningContent } from './learning-content.service';
import { addToQueue } from './sync.service';

import type { FlashcardCard } from '@/types';

export async function identity(prefix: string, parts: string[]) {
  const bytes = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(JSON.stringify(parts)),
  );
  return (
    prefix +
    Array.from(new Uint8Array(bytes).slice(0, 15), (x) =>
      x.toString(16).padStart(2, '0'),
    ).join('')
  );
}
export type Field =
  | 'note'
  | 'sense'
  | 'favourite'
  | 'archived'
  | 'support'
  | 'exampleText';
export type Edit = {
  target: string;
  field: Field;
  version: number;
  value: string;
  nonce: string;
};
export type Context = {
  id: string;
  cardId: string;
  book: string;
  title: string;
  sentence: string;
  paragraph: string;
  text: string;
  translation?: string;
  word: string;
  gloss: string;
  pronunciation?: string;
  language?: string;
  audio?: string;
  savedAt?: string;
  sourceTextId?: string;
  classId?: string;
  sourceType?: 'episode' | 'reading' | 'personal';
};
export const fieldKey = (target: string, field: Field) => target + ':' + field;
const editKey = (target: string, field: Field) =>
  'vocabulary-field:' + fieldKey(target, field);
type FieldValue = { version: number; choices: Edit[] };
export type Fields = Map<string, FieldValue>;
export const fieldValue = (fields: Fields, id: string, field: Field) =>
  fields.get(fieldKey(id, field))?.choices[0]?.value;
async function checkOwner(account: typeof db, owner: string) {
  if (
    !owner ||
    account !== db ||
    (await account.app_metadata.get('currentUserId'))?.value !== owner
  )
    throw Error('Reopen vocabulary under the signed-in account.');
}
async function applyEdit(account: typeof db, edit: Edit) {
  const key = editKey(edit.target, edit.field);
  const row = await account.app_metadata.get(key);
  const current: FieldValue | undefined = row && JSON.parse(row.value);
  if (
    current &&
    (current.version > edit.version ||
      current.choices.some((e) => e.nonce === edit.nonce))
  )
    return;
  const choices =
    current?.version === edit.version ? [...current.choices, edit] : [edit];
  choices.sort((a, b) => a.nonce.localeCompare(b.nonce));
  await account.app_metadata.put({
    key,
    value: JSON.stringify({ version: edit.version, choices }),
  });
}
export async function editVocabulary(
  owner: string,
  card: FlashcardCard,
  field: Field,
  value: string,
  target = card.$id,
) {
  if (value.length > 2000)
    throw Error('Keep personal text within 2,000 characters.');
  const account = db,
    nonce = crypto.randomUUID(),
    key = await identity('ve_', [owner, nonce]);
  await account.transaction(
    'rw',
    account.app_metadata,
    account.sync_queue,
    async () => {
      await checkOwner(account, owner);
      if (
        (field === 'sense' || field === 'exampleText') &&
        !(await account.app_metadata.get('reading-context:' + target))
      )
        throw Error('Example unavailable.');
      const row = await account.app_metadata.get(editKey(target, field));
      const current: FieldValue | undefined = row && JSON.parse(row.value);
      if (current?.choices.length === 1 && current.choices[0].value === value)
        return;
      const edit = {
        target,
        field,
        version: (current?.version || 0) + 1,
        value,
        nonce,
      };
      await applyEdit(account, edit);
      await addToQueue(owner, 'vocabulary_edit', key, 'create', {
        edit,
        key,
        deckId: card.deckId,
        cardId: card.$id,
      });
    },
  );
}
export async function pullPrivateVocabulary(owner: string) {
  const account = db;
  await checkOwner(account, owner);
  const cursor = 'vocabulary-cursor:' + owner,
    since = (await account.app_metadata.get(cursor))?.value;
  const result = await executeLearningContent<{
    rows: { key: string; value: string; createdAt?: string }[];
  }>({ action: 'readingWordContexts', since });
  await account.transaction('rw', account.app_metadata, async () => {
    await checkOwner(account, owner);
    let through = (await account.app_metadata.get(cursor))?.value || '';
    for (const row of result.rows) {
      if (row.key.startsWith('ve_'))
        await applyEdit(account, JSON.parse(row.value));
      else if (row.key.startsWith('rc_'))
        await account.app_metadata.put({
          key: 'reading-context:' + row.key,
          value: row.value,
        });
      if (row.createdAt && row.createdAt > through) through = row.createdAt;
    }
    if (through)
      await account.app_metadata.put({ key: cursor, value: through });
  });
}
export async function collectContexts(account: typeof db) {
  const fields: Fields = new Map();
  for (const row of await account.app_metadata
    .where('key')
    .startsWith('vocabulary-field:')
    .toArray())
    fields.set(
      row.key.slice('vocabulary-field:'.length),
      JSON.parse(row.value),
    );
  const contexts = new Map<string, Context[]>();
  for (const row of await account.app_metadata
    .where('key')
    .startsWith('reading-context:')
    .toArray()) {
    try {
      const c = JSON.parse(row.value) as Context;
      if (!c.cardId || !c.text) continue;
      c.id = row.key.slice('reading-context:'.length);
      if (c.sourceType === 'personal') {
        const written = fieldValue(fields, c.id, 'exampleText');
        if (written === '') continue;
        if (written !== undefined) c.text = written;
      }
      c.cardId = fieldValue(fields, c.id, 'sense') || c.cardId;
      const list = contexts.get(c.cardId) || [];
      list.push(c);
      contexts.set(c.cardId, list);
    } catch {
      /* Incomplete legacy records have no displayable sentence. */
    }
  }
  for (const [id, items] of contexts) {
    const seen = new Set<string>();
    contexts.set(
      id,
      items.filter((c) => {
        const k = JSON.stringify([c.book, c.sentence]);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      }),
    );
  }
  return { fields, contexts };
}
