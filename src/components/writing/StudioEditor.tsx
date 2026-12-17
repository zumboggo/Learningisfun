import { useEffect, useReducer, useState, useRef } from 'react';
import { Modal } from '@/components/common/Modal';
import { DraftReplay } from './DraftReplay';
import type { ReactNode } from 'react';
import {
  classify,
  dateLabel,
  difference,
  DraftQueue,
  loadHistory,
  message,
  words,
  type Assignment,
  type Draft,
  type Edit,
  type Field,
} from './studio';
import { copyDraft, exportPdf, exportWord } from './studio-export';

export function History({ draft, task, student }: { draft: Draft; task: Assignment; student: string }) {
  const [log, setLog] = useState<{ changes: Edit[]; incomplete: boolean }>(),
    [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    loadHistory(task, student, draft.seq)
      .then((data) => {
        if (live) setLog(data);
      })
      .catch((e) => {
        if (live) setError(message(e));
      });
    return () => {
      live = false;
    };
  }, [task, student, draft.seq]);
  if (error) return <p role="alert">{error}</p>;
  return log ? <DraftReplay draft={draft} {...log} /> : <p role="status">Gathering edits…</p>;
}

export function StudioEditor({
  task,
  student,
  name,
  instructions,
}: {
  task: Assignment;
  student: string;
  name: string;
  instructions: (current: Assignment) => ReactNode;
}) {
  const [queue, setQueue] = useState<DraftQueue>(),
    [loadError, setLoadError] = useState('');
  const [reload, setReload] = useState(0);
  const [, notify] = useReducer((x) => x + 1, 0);
  useEffect(() => {
    let alive = true,
      q: DraftQueue | undefined;
    setLoadError('');
    DraftQueue.open(student, task)
      .then((value) => {
        if (!alive) return;
        q = value;
        q.notify = notify;
        setQueue(q);
        if (!q.conflict) {
          void q.persist();
          void q.flush();
        }
      })
      .catch((e) => {
        if (alive) setLoadError(message(e));
      });
    const flush = () => {
      if (q) void q.flush();
    };
    window.addEventListener('online', flush);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      alive = false;
      window.removeEventListener('online', flush);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
      if (q) {
        q.notify = () => {};
        void q.flush();
      }
    };
  }, [student, task.id, reload]);
  if (loadError)
    return (
      <p role="alert">
        {loadError} <button onClick={() => setReload((x) => x + 1)}>Retry</button>
      </p>
    );
  return queue ? (
    <>
      {instructions(queue.task)}
      <Editor q={queue} name={name} />
    </>
  ) : (
    <p role="status">Opening draft…</p>
  );
}

function Editor({ q, name }: { q: DraftQueue; name: string }) {
  const [view, setView] = useState<Field | 'translation' | 'history'>('original');
  const [busy, setBusy] = useState(''),
    [error, setError] = useState(''),
    [note, setNote] = useState('');
  const [confirm, setConfirm] = useState<'share' | 'translate'>();
  const external = useRef<{ kind: 'paste' | 'drop'; start: number; end: number } | undefined>(undefined);
  const { draft: d, task } = q,
    field = view === 'english' ? 'english' : 'original',
    pending = q.state.pending.length > 0;
  const text = view === 'translation' ? d.translation : d[field];
  const run = async (label: string, fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(label);
    setError('');
    setNote('');
    try {
      await fn();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy('');
    }
  };
  const setVersion = (v: typeof view) => {
    setView(v);
    setNote('');
    setError('');
  };
  const openHistory = () =>
    run('Saving…', async () => {
      await q.flush();
      if (!q.conflict && !q.state.pending.length) setVersion('history');
    });
  const share = () =>
    run('Updating sharing…', async () => {
      await q.share(!shared);
    });
  const translate = () =>
    run('Translating…', async () => {
      await q.translate();
      setVersion('english');
    });
  const shared = q.conflict?.draft.shared ?? d.shared;
  const status = q.conflict
    ? 'Resolve competing drafts'
    : q.loading
      ? 'Saving…'
      : pending
        ? 'Account save pending'
        : d.updated
          ? 'Saved · ' + dateLabel(d.updated)
          : 'Ready to write';
  const disabled = !!busy || !!q.conflict;
  function incoming(event: React.SyntheticEvent<HTMLTextAreaElement>, kind: 'paste' | 'drop') {
    if (!task.paste) {
      event.preventDefault();
      setNote('Pasting and dropping text are turned off for this assignment.');
      return;
    }
    const el = event.currentTarget;
    const mark = { kind, start: el.selectionStart, end: el.selectionEnd };
    external.current = mark;
    window.setTimeout(() => {
      if (external.current === mark) external.current = undefined;
    }, 0);
  }
  return (
    <>
      <div className={'ws-sharing ' + (!shared ? 'ws-private' : '')}>
        <div>
          <strong>{shared ? 'Shared with your teacher' : 'Private draft'}</strong>
          <p>
            {shared
              ? 'Your teacher can see saved writing, translations and edit history, including deleted and pasted text.'
              : 'Your teacher cannot open this draft. Edits still save to your account. Sharing again will reveal the available history.'}{' '}
            Replay covers the last 180 days.
          </p>
        </div>
        <button disabled={!!busy} onClick={() => setConfirm('share')}>
          {shared ? 'Turn off sharing' : 'Share with teacher'}
        </button>
      </div>
      {q.storageError && (
        <p role="alert">Device backup unavailable. Keep this page open until account saving succeeds.</p>
      )}
      {q.error && (
        <div role="alert">
          {q.error}{' '}
          {pending && (
            <button disabled={q.loading} onClick={() => void q.flush()}>
              Retry save
            </button>
          )}
        </div>
      )}
      {q.conflict && (
        <div className="ws-stack" role="alert">
          <strong>The account draft or sharing setting changed elsewhere. Automatic uploads paused.</strong>
          <p>
            Review both copies before choosing. Account sharing is {q.conflict.draft.shared ? 'on' : 'off'}. Using
            this device will record a replacement in history.
          </p>
          <div className="ws-compare">
            {[d, q.conflict.draft].map((copy, i) => (
              <article key={i} dir="auto">
                <strong>{i ? 'Account' : 'This device'}</strong>
                {copy.original}
                {copy.english && (
                  <>
                    <hr />
                    {copy.english}
                  </>
                )}
              </article>
            ))}
          </div>
          <div className="ws-row">
            <button disabled={!!busy} onClick={() => void q.resolve(false)}>
              Keep account copy
            </button>
            <button disabled={!!busy} onClick={() => void q.resolve(true)}>
              Use device copy {q.conflict.draft.shared ? 'and share' : 'privately'}
            </button>
          </div>
        </div>
      )}
      <div className="ws-row">
        <button disabled={!!busy} aria-pressed={view === 'original'} onClick={() => setVersion('original')}>
          Original draft
        </button>
        {d.translation && (
          <>
            <button
              disabled={!!busy}
              aria-pressed={view === 'translation'}
              onClick={() => setVersion('translation')}
            >
              Faithful translation
            </button>
            <button disabled={!!busy} aria-pressed={view === 'english'} onClick={() => setVersion('english')}>
              Revised English
            </button>
          </>
        )}
        <button aria-pressed={view === 'history'} disabled={disabled} onClick={openHistory}>
          My history
        </button>
      </div>
      {d.translation && d.source !== d.original && (
        <p className="ws-note">
          The original has changed since translation. The English versions still reflect the earlier original.
        </p>
      )}
      {view === 'history' ? (
        <History task={task} draft={d} student={q.student} />
      ) : (
        <>
          <div className="ws-sheet">
            <div className="ws-row ws-note">
              <span>
                {view === 'translation'
                  ? 'Unchanged translation · read only'
                  : view === 'english'
                    ? 'Revise your English here'
                    : 'Write in your own words'}
              </span>
              <span role="status">{status}</span>
            </div>
            <textarea
              key={view}
              aria-label={
                view === 'translation'
                  ? 'Faithful translation text'
                  : view === 'english'
                    ? 'Revised English text'
                    : 'Original draft text'
              }
              value={text}
              dir="auto"
              placeholder="Begin your draft here…"
              rows={14}
              maxLength={40000}
              readOnly={view === 'translation' || disabled}
              onPaste={(event) => incoming(event, 'paste')}
              onDrop={(event) => incoming(event, 'drop')}
              onDragOver={(event) => {
                if (!task.paste) event.preventDefault();
              }}
              onBlur={() => {
                if (!confirm) void q.flush();
              }}
              onChange={(event) => {
                if (disabled || view === 'translation') return;
                const el = event.currentTarget,
                  next = el.value,
                  mark = external.current;
                external.current = undefined;
                const kind = mark?.kind || classify((event.nativeEvent as InputEvent).inputType || '', text, next);
                if (!task.paste && (kind === 'paste' || kind === 'drop')) return;
                const edit = difference(text, next, field, kind, el.selectionStart);
                if (
                  mark?.kind === 'paste' &&
                  next.startsWith(text.slice(0, mark.start)) &&
                  next.endsWith(text.slice(mark.end))
                ) {
                  edit.pos = mark.start;
                  edit.cut = text.slice(mark.start, mark.end);
                  edit.add = next.slice(mark.start, next.length - (text.length - mark.end));
                }
                if (edit.add || edit.cut) q.edit(edit);
                setNote('');
              }}
            />
            <div className="ws-row ws-note">
              <span>
                {words(text)} words · {text.length.toLocaleString()} characters
              </span>
              {view === 'original' && task.translate && (
                <button
                  disabled={disabled || !d.original.trim() || d.original.length > 6000 || d.source === d.original}
                  onClick={() => setConfirm('translate')}
                >
                  {d.translation ? 'Translate updated draft' : 'Translate to English'}
                </button>
              )}
            </div>
          </div>
          {view === 'original' && task.translate && d.original.length > 6000 && (
            <p className="ws-note">
              Faithful Translation accepts up to 6,000 characters. Your longer draft can still be saved and
              exported.
            </p>
          )}
          <div className="ws-row">
            <button
              className="ws-primary"
              disabled={!text.trim() || !!busy}
              onClick={() => run('Preparing PDF…', () => exportPdf(task.title, name, text))}
            >
              Export as PDF
            </button>
            <button
              disabled={!text.trim() || !!busy}
              onClick={() => run('Preparing Word document…', () => exportWord(task.title, name, text))}
            >
              Export as Word Doc
            </button>
            <button
              disabled={!text.trim() || !!busy}
              onClick={() =>
                run('Copying…', async () => {
                  await copyDraft(text);
                  setNote('Text copied.');
                })
              }
            >
              Copy Text
            </button>
          </div>
          <p className="ws-note">
            Export the version shown above and submit it in Canvas. Edit history stays here.
          </p>
        </>
      )}
      {(busy || note) && <p role="status">{busy || note}</p>}
      {error && <p role="alert">{error}</p>}
      <Modal
        open={!!confirm}
        title={
          confirm === 'translate' ? 'Translate to English?' : shared ? 'Turn off sharing?' : 'Share this draft?'
        }
        onClose={() => setConfirm(undefined)}
      >
        <div className="ws-stack">
          <p>
            {confirm === 'translate'
              ? 'Faithful Translation sends the saved original to the AI translation service. Your original stays intact. The English copy is yours to revise.' +
                (d.translation
                  ? ' A new translation replaces the current English copy. Earlier edits remain in history.'
                  : '')
              : shared
                ? 'With sharing off, your instructor cannot review your writing process if questions about AI use come up. They may already have seen earlier work. You can keep writing and exporting privately.'
                : 'Your teacher will see your draft, translations and available edit history, including changes made while sharing was off.'}
          </p>
          <div className="ws-row">
            <button
              className="ws-primary"
              onClick={() => {
                setConfirm(undefined);
                if (confirm === 'translate') void translate();
                else void share();
              }}
            >
              {confirm === 'translate' ? 'Translate now' : shared ? 'Make private' : 'Share draft and history'}
            </button>
            <button onClick={() => setConfirm(undefined)}>Cancel</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
