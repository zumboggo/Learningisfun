import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { db } from '@/db/schema';
import { useAuth } from '@/contexts/AuthContext';
import { executeLearningContent as call } from '@/services/learning-content.service';
import {
  dateLabel,
  libraryKey,
  message,
  target,
  type Assignment,
  type Library,
  type Writer,
  type Book,
} from './studio';
import { StudioEditor, History } from './StudioEditor';
import './studio.css';

export function WritingStudio() {
  const { user, isTeacher } = useAuth();
  return <StudioWorkspace key={user?.$id + String(isTeacher)} />;
}

function StudioWorkspace() {
  const { user, isTeacher, isParent } = useAuth();
  const [params, setParams] = useSearchParams();
  const classId = params.get('class') || '',
    id = params.get('draft') || '';
  const [library, setLibrary] = useState<Library>();
  const [error, setError] = useState('');
  const [form, setForm] = useState<Assignment | null>();
  const [reload, setReload] = useState(0);
  const userId = user?.$id || '';
  useEffect(() => {
    if (!userId || isParent) return;
    let alive = true;
    setError('');
    call<Library>({ action: 'studioLibrary' })
      .then((data) => {
        if (!alive) return;
        if (data.teacher !== isTeacher) {
          setError('Open Writing Studio in your regular account view.');
          return;
        }
        setLibrary(data);
        if (!data.teacher)
          void db.app_metadata.put({ key: libraryKey(userId), value: JSON.stringify(data) }).catch(() => {});
      })
      .catch(async (e) => {
        if (!isTeacher && ![401, 403, 404].includes(e.code)) {
          const cache = await db.app_metadata.get(libraryKey(userId)).catch(() => undefined);
          if (alive && cache?.value) {
            setLibrary(JSON.parse(cache.value));
            setError('Offline assignment list. Previously opened drafts are available on this device.');
            return;
          }
        }
        if (alive) setError(message(e));
      });
    return () => {
      alive = false;
    };
  }, [userId, isTeacher, isParent, reload]);
  function go(cls = '', draft = '') {
    setForm(undefined);
    setParams({ ...(cls ? { class: cls } : {}), ...(draft ? { draft } : {}) });
    if (!draft) setReload((x) => x + 1);
  }
  if (isParent) return <p>See Canvas for finished work and teacher feedback.</p>;
  const task = library?.assignments.find((a) => a.id === id);
  const name = (cid: string) => library?.classes.find((c) => c.id === cid)?.name;
  const tasks = library?.assignments.filter((a) => !classId || a.classId === classId) || [];
  return (
    <section className="ws" aria-label="Writing Studio">
      {error && (
        <div role="alert">
          {error} <button onClick={() => setReload((x) => x + 1)}>Retry</button>
        </div>
      )}
      {!library && !error && <p role="status">Opening assignments…</p>}
      {library &&
        (form !== undefined && library.teacher ? (
          <AssignmentForm
            task={form}
            classes={library.classes}
            initial={classId}
            cancel={() => setForm(undefined)}
            done={(saved) => {
              setLibrary({
                ...library,
                assignments: [saved, ...library.assignments.filter((a) => a.id !== saved.id)],
              });
              go(saved.classId, saved.id);
            }}
          />
        ) : task ? (
          <div className="ws-stack" key={task.id}>
            <div className="ws-row">
              <button onClick={() => go(classId)}>← Assignments</button>
              <span className="ws-note">{name(task.classId)}</span>
              {library.teacher && <button onClick={() => setForm(task)}>Edit assignment</button>}
            </div>
            {library.teacher ? (
              <Report task={task} />
            ) : (
              <StudioEditor
                key={userId}
                task={task}
                student={userId}
                name={user?.name || ''}
                instructions={(current) => <Instructions task={current} />}
              />
            )}
          </div>
        ) : (
          <div className="ws-stack">
            <div className="ws-row">
              <h2>{library.teacher ? 'Class assignments' : 'My assignments'}</h2>
              {library.teacher && (
                <button className="ws-primary" disabled={!library.classes.length} onClick={() => setForm(null)}>
                  + New assignment
                </button>
              )}
            </div>
            <p className="ws-note">
              {library.teacher
                ? 'Open an assignment to review shared drafts. Students submit their finished work in Canvas.'
                : 'Write here and turn in your finished work in Canvas. Your teacher can see saved edits by default. You can turn off sharing in each draft.'}
            </p>
            <div className="ws-row">
              <select aria-label="Filter by class" value={classId} onChange={(e) => go(e.target.value)}>
                <option value="">All classes</option>
                {library.classes.map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button onClick={() => setReload((x) => x + 1)}>Refresh</button>
            </div>
            {id && !task && <p role="alert">This assignment is no longer available.</p>}
            {!tasks.length && (
              <div className="ws-paper">
                {!library.classes.length
                  ? 'An active class is needed for assignments.'
                  : library.teacher
                    ? 'Create an assignment to give the class instructions and a place to draft.'
                    : 'No assignments yet. Check back when your teacher assigns one.'}
              </div>
            )}
            {tasks.map((a) => (
              <button key={a.id} className="ws-item" onClick={() => go(a.classId, a.id)}>
                <span>
                  <small>
                    {name(a.classId)}
                    {a.due && ' · Due ' + a.due}
                  </small>
                  <strong>{a.title}</strong>
                  <small>
                    {library.teacher
                      ? a.translate
                        ? 'Translation available'
                        : 'Translation off'
                      : (a.updated ? 'Saved ' + dateLabel(a.updated) : 'New draft') +
                        (a.shared === false ? ' · Private' : '')}
                  </small>
                </span>
                <b>{library.teacher ? 'Review' : a.updated ? 'Continue' : 'Start'} →</b>
              </button>
            ))}
          </div>
        ))}
    </section>
  );
}

export function Instructions({ task }: { task: Assignment }) {
  return (
    <header className="ws-prompt">
      <h2>{task.title}</h2>
      <p className="ws-note">
        {[
          task.due ? 'Due ' + task.due : '',
          task.words ? 'Target · ' + task.words : '',
          task.translate ? 'Faithful Translation available' : 'Translation off',
          task.paste ? 'Pastes recorded' : 'Pasting off',
        ]
          .filter(Boolean)
          .join('   ·   ')}
      </p>
      <p dir="auto">{task.instructions}</p>
    </header>
  );
}

function AssignmentForm({
  task,
  initial,
  classes,
  cancel,
  done,
}: {
  task: Assignment | null;
  initial: string;
  classes: Library['classes'];
  cancel: () => void;
  done: (a: Assignment) => void;
}) {
  const [request] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  return (
    <form
      className="ws-stack"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setBusy(true);
        setError('');
        try {
          done(
            await call<Assignment>({
              action: 'studioAssign',
              request,
              id: task?.id,
              version: task?.version,
              classId: task?.classId || form.get('classId'),
              title: form.get('title'),
              instructions: form.get('instructions'),
              due: form.get('due'),
              words: form.get('words'),
              translate: form.has('translate'),
              paste: form.has('paste'),
            }),
          );
        } catch (e) {
          setError(message(e));
          setBusy(false);
        }
      }}
    >
      <h2>{task ? 'Edit assignment' : 'New writing assignment'}</h2>
      <label>
        Class
        <select name="classId" required disabled={!!task} defaultValue={task?.classId || initial || ''}>
          <option value="">Choose a class</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Title
        <input name="title" required maxLength={160} defaultValue={task?.title} />
      </label>
      <label>
        Instructions
        <textarea name="instructions" required rows={6} maxLength={12000} defaultValue={task?.instructions} />
      </label>
      <div className="ws-columns">
        <label>
          Due date (optional)
          <input type="date" name="due" defaultValue={task?.due} />
        </label>
        <label>
          Target length (optional)
          <input name="words" maxLength={60} placeholder="500–750 words" defaultValue={task?.words} />
        </label>
      </div>
      <label>
        <input type="checkbox" name="translate" defaultChecked={task?.translate ?? true} /> Allow Faithful
        Translation to English
      </label>
      <label>
        <input type="checkbox" name="paste" defaultChecked={task?.paste ?? true} /> Allow pasting and mark pasted
        text in history
      </label>
      <p className="ws-note">
        Students can turn off draft sharing. Changing these settings affects future edits and translation requests.
        Grading and submission stay in Canvas.
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="ws-row">
        <button className="ws-primary" disabled={busy}>
          {busy ? 'Saving…' : task ? 'Save changes' : 'Assign to class'}
        </button>
        <button disabled={busy} type="button" onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function Report({ task }: { task: Assignment }) {
  const [roster, setRoster] = useState<Writer[]>(),
    [writer, setWriter] = useState<Writer>();
  const [error, setError] = useState(''),
    [loading, setLoading] = useState(false);
  const refresh = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      setRoster((await call<{ roster: Writer[] }>({ action: 'studioReport', ...target(task) })).roster);
    } catch (e) {
      setError(message(e));
      setRoster(undefined);
    } finally {
      setLoading(false);
    }
  }, [task]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return (
    <>
      <Instructions task={task} />
      {writer ? (
        <>
          <div className="ws-row">
            <button
              onClick={() => {
                setWriter(undefined);
                void refresh();
              }}
            >
              ← Class
            </button>
            <h3>{writer.name}</h3>
          </div>
          <TeacherDraft writer={writer} task={task} />
        </>
      ) : (
        <>
          <div className="ws-row">
            <h3>
              Shared drafts {roster && '· ' + roster.filter((w) => w.updated).length + ' of ' + roster.length}
            </h3>
            <button disabled={loading} onClick={refresh}>
              {loading ? 'Refreshing…' : 'Refresh drafts'}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          {roster?.map((w) =>
            w.updated ? (
              <button className="ws-item" key={w.id} onClick={() => setWriter(w)}>
                <span>
                  <strong>{w.name}</strong>
                  <small>
                    {w.words} original words
                    {w.englishWords != null ? ' · ' + w.englishWords + ' English words' : ''} · {w.pasted} words
                    pasted or dropped · {w.revisions} deletions or replacements
                  </small>
                  <small>
                    About {Math.round(w.activeMs! / 60000)} active min · Saved {dateLabel(w.updated)}
                  </small>
                </span>
                <b>View history →</b>
              </button>
            ) : (
              <div key={w.id} className="ws-row">
                <span>{w.name}</span>
                <span className="ws-note">No shared draft</span>
              </div>
            ),
          )}
          <p className="ws-note">
            Totals cover both writing versions, including repeated pastes. Active time ignores gaps over a minute.
            These measures cannot establish AI use.
          </p>
        </>
      )}
    </>
  );
}

function TeacherDraft({ writer, task }: { writer: Writer; task: Assignment }) {
  const [book, setBook] = useState<Book>(),
    [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let alive = true,
      checking = false;
    const check = async () => {
      if (checking) return;
      checking = true;
      try {
        const latest = await call<Book>({ action: 'studioOpen', ...target(task, writer.id) });
        if (alive) {
          setBook((old) => (old?.draft.seq === latest.draft.seq ? old : latest));
          setError('');
        }
      } catch (e) {
        if (alive) {
          setBook(undefined);
          setError(message(e));
        }
      } finally {
        checking = false;
      }
    };
    void check();
    const timer = window.setInterval(check, 45000);
    window.addEventListener('focus', check);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', check);
    };
  }, [task, writer.id, reload]);
  return (
    <>
      <div className="ws-row">
        <span className="ws-note">
          {book ? 'Saved ' + dateLabel(book.draft.updated) : error || 'Opening shared work…'}
        </span>
        <button onClick={() => setReload((x) => x + 1)}>Refresh</button>
      </div>
      {book && <History key={book.draft.seq} task={task} student={writer.id} draft={book.draft} />}
    </>
  );
}
