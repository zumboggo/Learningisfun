import type { Notebook } from './model';
import type { Layout } from './outline';

// Local, disposable projection only. Change the version whenever replay
// semantics change. Files, delivery state and the raw journal stay separate.
export const snapshotKey = 'notebook-snapshot';
export const snapshotMinimum = 500;
const version = 1;
const maxBytes = 8 * 1024 * 1024;

async function digest(bytes: Uint8Array<ArrayBuffer>) {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return btoa(String.fromCharCode(...new Uint8Array(hash)));
}

export async function encodeSnapshot(userId: string, count: number, clock: number, notebook: Notebook) {
  const json = JSON.stringify({
    version, userId, count, clock, notebook: { ...notebook, layout: [...notebook.layout] },
  });
  if (json.length > maxBytes) return;
  const bytes = new TextEncoder().encode(json);
  if (bytes.length > maxBytes) return;
  // Leave space for edits when the browser is close to its storage limit.
  const budget = await navigator.storage?.estimate?.();
  if (budget?.quota && budget.usage !== undefined && budget.quota - budget.usage < 4 * bytes.length) return;
  return await digest(bytes) + '\n' + json;
}

export async function decodeSnapshot(value: string, userId: string, count: number):
  Promise<{ notebook: Notebook; clock: number } | undefined> {
  try {
    if (!crypto.subtle || typeof value !== 'string' || value.length > maxBytes + 45 || value[44] !== '\n') return;
    const json = value.slice(45);
    if (value.slice(0, 44) !== await digest(new TextEncoder().encode(json))) return;
    const data = JSON.parse(json);
    if (data.version !== version || data.userId !== userId || data.count !== count ||
        !Number.isSafeInteger(data.clock) || data.clock < 0) return;
    const book = data.notebook;
    if (!book?.settings || ![book.blocks, book.templates, book.tasks, book.conflicts, book.pages,
      book.pageBlocks, book.labels, book.versions, book.layout].every(Array.isArray)) return;
    const layout: Layout = new Map(book.layout);
    return { notebook: { ...book, layout }, clock: data.clock };
  } catch {
    // A cache failure must never prevent the authoritative journal from opening.
    return;
  }
}
