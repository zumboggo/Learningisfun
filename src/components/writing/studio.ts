import { db } from '@/db/schema';
import { executeLearningContent as call } from '@/services/learning-content.service';

export interface Assignment {
  id: string;
  classId: string;
  title: string;
  instructions: string;
  due: string;
  words: string;
  translate: boolean;
  paste: boolean;
  version: number;
  updated?: string;
  shared?: boolean;
}
export interface Library {
  teacher: boolean;
  classes: { id: string; name: string }[];
  assignments: Assignment[];
}
export interface Writer {
  id: string;
  name: string;
  updated?: string;
  words?: number;
  englishWords?: number;
  pasted?: number;
  activeMs?: number;
  revisions?: number;
}
export interface Draft {
  original: string;
  translation: string;
  english: string;
  source: string;
  shared: boolean;
  seq: number;
  updated: string;
  lastBatch?: string;
}
export type Field = 'original' | 'english';
export type Edit = {
  field: Field;
  kind:
    | 'type'
    | 'paste'
    | 'drop'
    | 'delete'
    | 'replace'
    | 'undo'
    | 'redo'
    | 'composition'
    | 'translate'
    | 'recover';
  at: number;
  pos: number;
  cut: string;
  add: string;
};
export type Book = { draft: Draft; task: Assignment };
export const words = (s: string) => s.match(/\S+/gu)?.length || 0;
export const message = (e: unknown) => (e instanceof Error ? e.message : 'Could not contact Writing Studio.');
export const dateLabel = (s: string) =>
  new Date(s).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
export const target = (task: Assignment, student?: string) => ({ classId: task.classId, id: task.id, student });

export function difference(before: string, after: string, field: Field, kind: Edit['kind'], caret?: number): Edit {
  // Use the post-edit caret to disambiguate edits within repeated text.
  let a = 0,
    b = before.length,
    c = after.length;
  while (b > 0 && c > (caret ?? 0) && before[b - 1] === after[c - 1]) {
    b--;
    c--;
  }
  while (a < b && a < c && before[a] === after[a]) a++;
  while (b > a && c > a && before[b - 1] === after[c - 1]) {
    b--;
    c--;
  }
  return { field, at: Date.now(), kind, pos: a, cut: before.slice(a, b), add: after.slice(a, c) };
}
export function classify(input: string, previous: string, next: string): Edit['kind'] {
  if (input.startsWith('insertFromPaste')) return 'paste';
  if (input === 'insertFromDrop') return 'drop';
  if (input === 'historyUndo') return 'undo';
  if (input === 'historyRedo') return 'redo';
  if (input.toLowerCase().includes('composition')) return 'composition';
  if (input.startsWith('delete')) return 'delete';
  if (input === 'insertReplacementText' || next.length - previous.length > 2) return 'replace';
  return 'type';
}

export function apply(text: string, e: Edit, reverse = false) {
  const remove = reverse ? e.add : e.cut,
    insert = reverse ? e.cut : e.add;
  if (e.pos > text.length || text.slice(e.pos, e.pos + remove.length) !== remove)
    throw Error('Draft history has a gap.');
  return text.slice(0, e.pos) + insert + text.slice(e.pos + remove.length);
}
export async function loadHistory(task: Assignment, student: string, seq: number) {
  let cursor: string | undefined,
    before = seq;
  const pages: Edit[][] = [];
  while (before > 0) {
    const page: { changes: Edit[]; cursor: string; before: number; incomplete?: boolean } = await call({
      action: 'studioHistory',
      ...target(task, student),
      cursor,
      before,
    });
    if (page.incomplete || !page.changes.length || page.before !== before - page.changes.length) break;
    pages.push(page.changes);
    cursor = page.cursor;
    before = page.before;
  }
  return { changes: pages.reverse().flat(), incomplete: before > 0 };
}

type Local = { book: Book; pending: Edit[]; batch?: string; count?: number };
export function resume(remote: Book, local?: Local): { state: Local; conflict?: Book } {
  if (!local?.pending.length) return { state: { book: remote, pending: [] } };
  const d = remote.draft;
  if (local.batch && local.batch === d.lastBatch && local.book.draft.seq + (local.count || 0) === d.seq) {
    local.pending.splice(0, local.count || 0);
    local.book.draft.seq = d.seq;
    local.batch = undefined;
    local.count = undefined;
    if (!local.pending.length) return { state: { book: remote, pending: [] } };
  }
  local.book.task = remote.task;
  if (local.book.draft.seq !== d.seq || local.book.draft.shared !== d.shared)
    return { state: local, conflict: remote };
  return { state: local };
}

export function cacheKey(student: string, task: Assignment) {
  return 'studio:v1:' + student + ':' + task.classId + ':' + task.id;
}
export const libraryKey = (student: string) => 'studio-library:v1:' + student;

// One serialized upload queue per open editor. Preserve the exact unacknowledged
// batch so recovery after a dropped response cannot double-apply it.
export class DraftQueue {
  student: string;
  db = db;
  state: Local;
  conflict?: Book;
  error = '';
  storageError = false;
  loading = false;
  notify = () => {};
  saving?: Promise<void>;
  private localWrites = Promise.resolve();
  private timer?: number;
  private start = 0;
  constructor(student: string, state: Local, conflict?: Book) {
    this.student = student;
    this.state = state;
    this.conflict = conflict;
  }
  get key() {
    return cacheKey(this.student, this.state.book.task);
  }
  get draft() {
    return this.state.book.draft;
  }
  get task() {
    return this.state.book.task;
  }
  static async open(student: string, task: Assignment) {
    const local = await db.app_metadata.get(cacheKey(student, task)).catch(() => undefined);
    const saved: Local | undefined = local?.value ? JSON.parse(local.value) : undefined;
    let remote: Book;
    try {
      remote = await call<Book>({ action: 'studioOpen', ...target(task, student) });
    } catch (e) {
      if (!saved || [401, 403, 404].includes((e as { code: number }).code)) throw e;
      const offline = new DraftQueue(student, saved);
      offline.error = 'Offline copy. Reconnect to confirm sharing and sync edits.';
      return offline;
    }
    const result = resume(remote, saved);
    return new DraftQueue(student, result.state, result.conflict);
  }
  persist() {
    const key = this.key,
      value = JSON.stringify(this.state);
    this.localWrites = this.localWrites
      .then(async () => {
        await this.db.app_metadata.put({ key, value });
        if (this.storageError) {
          this.storageError = false;
          this.notify();
        }
      })
      .catch(() => {
        this.storageError = true;
        this.notify();
      });
    return this.localWrites;
  }
  edit(e: Edit) {
    this.draft[e.field] = apply(this.draft[e.field], e);
    this.state.pending.push(e);
    this.persist();
    this.notify();
    if (!this.start) this.start = Date.now();
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(
      () => this.flush(),
      Math.max(0, Math.min(1800, 12000 - (Date.now() - this.start))),
    );
  }
  flush() {
    window.clearTimeout(this.timer);
    this.start = 0;
    if (this.saving) return this.saving;
    if (this.conflict || !this.state.pending.length) return Promise.resolve();
    this.loading = true;
    this.notify();
    this.saving = this.upload()
      .catch(async (e) => {
        this.error = message(e);
        if (e.code === 409) {
          this.conflict = await call<Book>({ action: 'studioOpen', ...target(this.task, this.student) }).catch(
            () => undefined,
          );
        }
      })
      .finally(() => {
        this.loading = false;
        this.saving = undefined;
        this.notify();
      });
    return this.saving;
  }
  private async upload() {
    const s = this.state;
    while (s.pending.length) {
      if (!s.batch) {
        s.batch = crypto.randomUUID();
        let length = 0;
        s.count = 0;
        for (const e of s.pending) {
          length += JSON.stringify(e).length + 1;
          if (s.count >= 400 || (s.count > 0 && length > 90000)) break;
          s.count++;
        }
        await this.persist();
      }
      const draft = await call<Draft>({
        action: 'studioSave',
        ...target(this.task, this.student),
        seq: this.draft.seq,
        shared: this.draft.shared,
        batch: s.batch,
        changes: s.pending.slice(0, s.count),
      });
      if (draft.seq !== this.draft.seq + s.count!)
        throw Object.assign(Error('Draft has changed elsewhere.'), { code: 409 });
      s.pending.splice(0, s.count!);
      s.batch = undefined;
      s.count = undefined;
      this.draft.seq = draft.seq;
      this.draft.updated = draft.updated;
      this.error = '';
      await this.persist();
    }
  }
  async share(shared: boolean) {
    // Revocation never depends on flushing text that has not yet been shared.
    window.clearTimeout(this.timer);
    await this.saving;
    const remote = await call<Draft>({ action: 'studioShare', ...target(this.task, this.student), shared });
    this.draft.shared = remote.shared;
    this.error = '';
    if (remote.seq !== this.draft.seq) this.conflict = { task: this.task, draft: remote };
    if (this.conflict) this.conflict.draft.shared = remote.shared;
    await this.persist();
    this.notify();
    if (!this.conflict) await this.flush();
  }
  async translate() {
    await this.flush();
    if (this.conflict || this.state.pending.length) throw Error('Save your draft before translating.');
    const d = await call<Draft>({
      action: 'studioTranslate',
      ...target(this.task, this.student),
      seq: this.draft.seq,
      shared: this.draft.shared,
    });
    this.state.book.draft = d;
    this.error = '';
    await this.persist();
    this.notify();
  }
  resolve(useLocal: boolean) {
    if (!this.conflict) return;
    const mine = this.draft;
    this.state = { book: this.conflict, pending: [] };
    this.conflict = undefined;
    this.error = '';
    if (useLocal)
      for (const field of ['original', 'english'] as const) {
        if (field === 'english' && !mine.translation) continue;
        if (mine[field] !== this.draft[field])
          this.edit(difference(this.draft[field], mine[field], field, 'recover'));
      }
    this.persist();
    this.notify();
    return this.flush();
  }
}
