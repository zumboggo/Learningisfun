import { useState, useMemo, useRef, useEffect } from 'react';
import { apply, dateLabel, words, type Draft, type Edit, type Field } from './studio';

const pasted = (e: Edit) => e.kind === 'paste' || e.kind === 'drop';
const labels = {
  paste: 'Pasted',
  drop: 'Dropped',
  type: 'Typed',
  delete: 'Deleted',
  composition: 'Composed',
  replace: 'Inserted',
  undo: 'Undo',
  redo: 'Redo',
  translate: 'Faithful Translation',
  recover: 'Recovered draft',
};
const count = (s: string) => words(s) + ' words · ' + s.length + ' characters';
const clock = (ms: number) =>
  ms < 1000
    ? (ms / 1000).toFixed(1) + 's'
    : Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0');

export function timeline(final: string, edits: Edit[], skip: boolean) {
  let initial = final;
  for (let i = edits.length - 1; i >= 0; i--) initial = apply(initial, edits[i], true);
  const checkpoints = new Map<number, { text: string; marks: string }>();
  const times = [0];
  function advance(current: { text: string; marks: string }, e: Edit) {
    const { text, marks } = current;
    return {
      text: apply(text, e),
      marks:
        marks.slice(0, e.pos) + (pasted(e) ? '1' : '0').repeat(e.add.length) + marks.slice(e.pos + e.cut.length),
    };
  }
  let current = { text: initial, marks: '0'.repeat(initial.length) };
  checkpoints.set(0, current);
  edits.forEach((e, i) => {
    const gap = i ? Math.max(1, e.at - edits[i - 1].at) : 200;
    times.push(times[i] + (skip ? Math.min(gap, 1500) : gap));
    current = advance(current, e);
    if ((i + 1) % 250 === 0) checkpoints.set(i + 1, current);
  });
  function at(n: number) {
    const k = n - (n % 250);
    let value = checkpoints.get(k)!;
    for (let j = k; j < n; j++) value = advance(value, edits[j]);
    return value;
  }
  return { times, at };
}

function Highlight({ text, marks }: { text: string; marks: string }) {
  const chunks = marks.match(/0+|1+/g) || [];
  let i = 0;
  return (
    <>
      {chunks.map((mark, n) => {
        const value = text.slice(i, i + mark.length);
        i += mark.length;
        return mark[0] === '1' ? <mark key={n}>{value}</mark> : value;
      })}
    </>
  );
}

export function DraftReplay({
  draft,
  changes,
  incomplete,
}: {
  draft: Draft;
  changes: Edit[];
  incomplete: boolean;
}) {
  const [field, setField] = useState<Field>('original');
  const edits = useMemo(() => changes.filter((e) => e.field === field), [field, changes]);
  return (
    <section className="ws-replay" aria-label="Writing history">
      <div className="ws-row">
        <h3>Writing history</h3>
        {draft.translation && (
          <select aria-label="History version" value={field} onChange={(e) => setField(e.target.value as Field)}>
            <option value="original">Original draft</option>
            <option value="english">Revised English</option>
          </select>
        )}
      </div>
      <p className="ws-note">
        The timeline shows recorded edits. It cannot identify who composed the words or where pasted text came
        from.
      </p>
      {incomplete && (
        <p role="alert">
          Some earlier edits expired or could not be reconstructed. This replay starts with the earliest available
          text.
        </p>
      )}
      <Player key={field} final={draft[field]} edits={edits} />
      {draft.translation && (
        <details>
          <summary>Original at translation and unchanged English translation</summary>
          <div className="ws-compare">
            <article dir="auto">{draft.source}</article>
            <article dir="auto">{draft.translation}</article>
          </div>
        </details>
      )}
    </section>
  );
}

function Player({ edits, final }: { edits: Edit[]; final: string }) {
  const [n, setN] = useState(edits.length),
    [skip, setSkip] = useState(true),
    [speed, setSpeed] = useState(4),
    [playing, setPlaying] = useState(false);
  const [filter, setFilter] = useState('notable'),
    [limit, setLimit] = useState(30);
  const position = useRef(0),
    cursor = useRef<HTMLSpanElement>(null),
    box = useRef<HTMLDivElement>(null);
  const line = useMemo(() => {
    try {
      return timeline(final, edits, skip);
    } catch {
      return null;
    }
  }, [edits, final, skip]);
  const indices = useMemo(
    () =>
      edits
        .map((e, i) => ({ e, i }))
        .filter(
          ({ e }) =>
            filter === 'all' ||
            (filter === 'deleted'
              ? !!e.cut
              : filter === 'paste'
                ? pasted(e)
                : pasted(e) || e.cut.length >= 4 || e.add.length >= 15 || e.kind === 'recover'),
        ),
    [edits, filter],
  );
  const biggest = useMemo(
    () =>
      edits.reduce(
        (best, e, i) => (pasted(e) && (best < 0 || e.add.length > edits[best].add.length) ? i : best),
        -1,
      ),
    [edits],
  );
  useEffect(() => {
    if (!playing || !line) return;
    const start = performance.now(),
      from = position.current;
    let frame = 0;
    const tick = (now: number) => {
      const t = from + (now - start) * speed;
      let lo = 0,
        hi = edits.length;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (line.times[mid] <= t) lo = mid;
        else hi = mid - 1;
      }
      setN(lo);
      if (lo === edits.length) setPlaying(false);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, line, speed, edits]);
  useEffect(() => {
    if (!cursor.current || !box.current) return;
    const r = cursor.current.getBoundingClientRect(),
      v = box.current.getBoundingClientRect();
    if (r.bottom > v.bottom || r.top < v.top) box.current.scrollTop += r.top - v.top - v.height / 2;
  }, [n]);
  if (!line)
    return (
      <>
        <p role="alert">A history gap prevented replay. Latest saved text</p>
        <article dir="auto">{final}</article>
      </>
    );
  const { times, at } = line,
    { text, marks } = at(n),
    e = edits[n - 1],
    end = edits.length;
  const pos = e ? e.pos + e.add.length : text.length;
  const seek = (i: number) => {
    setPlaying(false);
    setN(i);
  };
  const first = edits.findIndex((edit, i) => i > 0 && (edit.cut.length > 0 || edit.at - edits[i - 1].at > 60000));
  return (
    <>
      <div className="ws-paper">
        <div className="ws-row ws-note">
          <span>
            {e
              ? labels[e.kind] +
                ' · ' +
                new Date(e.at).toLocaleString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                  second: '2-digit',
                })
              : 'Starting text'}
          </span>
          <span>{count(text)}</span>
        </div>
        <div className="ws-prose" dir="auto" ref={box}>
          <Highlight text={text.slice(0, pos)} marks={marks.slice(0, pos)} />
          <span ref={cursor} className={n !== end || playing ? 'ws-caret' : ''} />
          <Highlight text={text.slice(pos)} marks={marks.slice(pos)} />
        </div>
        <div className="ws-note">
          <mark>Highlighted</mark> text came from a recorded paste or drop.
        </div>
      </div>
      {end > 0 ? (
        <>
          <div className="ws-row">
            <button
              className="ws-primary"
              onClick={() => {
                if (!playing) {
                  const start = n === end ? 0 : n;
                  setN(start);
                  position.current = times[start];
                }
                setPlaying(!playing);
              }}
            >
              {playing ? 'Pause' : '▶ Play'}
            </button>
            <button disabled={!n} aria-label="Previous edit" onClick={() => seek(n - 1)}>
              ←
            </button>
            <button disabled={n === end} aria-label="Next edit" onClick={() => seek(n + 1)}>
              →
            </button>
            <input
              aria-label="Edit position"
              type="range"
              value={n}
              min={0}
              max={end}
              onChange={(event) => seek(Number(event.target.value))}
            />
            <span className="ws-note">
              {clock(times[n])} / {clock(times[end])}
            </span>
            <select
              aria-label="Replay speed"
              value={speed}
              onChange={(event) => {
                position.current = times[n];
                setSpeed(Number(event.target.value));
              }}
            >
              {[1, 2, 4, 5, 10, 20].map((v) => (
                <option key={v} value={v}>
                  {v}×
                </option>
              ))}
            </select>
          </div>
          <div className="ws-row ws-note">
            <label>
              <input
                type="checkbox"
                checked={skip}
                onChange={(event) => {
                  setPlaying(false);
                  setSkip(event.target.checked);
                }}
              />{' '}
              Shorten pauses
            </label>
            <span>
              Edit {n} of {end}
            </span>
            {biggest >= 0 && (
              <button onClick={() => seek(biggest + 1)}>Largest paste · {words(edits[biggest].add)} words</button>
            )}
          </div>
          {e && (
            <details key={n}>
              <summary>
                Inspect this edit · {e.cut.length} removed, {e.add.length} added
              </summary>
              {e.cut && (
                <article dir="auto">
                  <del>{e.cut}</del>
                </article>
              )}
              {e.add && (
                <article dir="auto">
                  <ins>{e.add}</ins>
                </article>
              )}
            </details>
          )}
          <details>
            <summary>Compare drafts</summary>
            <div className="ws-row">
              {first > 0 && <button onClick={() => seek(first)}>Before first revision or long pause</button>}
              <button onClick={() => seek(0)}>Start</button>
            </div>
            <div className="ws-compare">
              <article dir="auto">
                <strong>At edit {n}</strong>
                {text}
              </article>
              <article dir="auto">
                <strong>Latest</strong>
                {final}
              </article>
            </div>
          </details>
          <div className="ws-row">
            <h4>Jump to an edit</h4>
            <select
              aria-label="Filter events"
              value={filter}
              onChange={(event) => {
                setFilter(event.target.value);
                setLimit(30);
              }}
            >
              <option value="notable">Larger edits and pastes</option>
              <option value="paste">Pastes and drops</option>
              <option value="deleted">Deletions</option>
              <option value="all">Every edit</option>
            </select>
          </div>
          <div className="ws-events">
            {indices.slice(0, limit).map(({ e, i }) => (
              <button key={i} aria-pressed={n === i + 1} onClick={() => seek(i + 1)}>
                <span>{dateLabel(new Date(e.at).toISOString())}</span>
                <b>{labels[e.kind]}</b>
                <span>
                  {e.cut && <del>{e.cut.slice(0, 80)} </del>}
                  {e.add.slice(0, 100)}
                </span>
                <span>
                  −{e.cut.length} +{e.add.length}
                </span>
              </button>
            ))}
            {!indices.length && <p className="ws-note">No matching edits.</p>}
          </div>
          {indices.length > limit && <button onClick={() => setLimit(limit + 50)}>More edits</button>}
        </>
      ) : (
        <p className="ws-note">No edits available for replay.</p>
      )}
    </>
  );
}
