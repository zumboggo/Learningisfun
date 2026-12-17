import { useEffect, useRef, useState } from 'react';
import { inspectCapacities, type CapacitiesPreview as Report, type PreviewNote } from './capacities-preview';
import { exportFiles, imagePreview, type ExportFile } from './capacities-files';

function LocalImage({ file }: { file: ExportFile }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let closed = false, src = '';
    void imagePreview(file).then(blob => {
      if (closed) return;
      src = URL.createObjectURL(blob);
      setUrl(src);
    }).catch(e => { if (!closed) setError(e.message); });
    return () => {
      closed = true;
      if (src) URL.revokeObjectURL(src);
    };
  }, [file]);
  if (error) return <p role="alert">{error}</p>;
  return url ? <img src={url} alt={file.path} onError={() => setError('Could not display this image.')} /> : <p>Opening image…</p>;
}

function NoteSample({ note, report }: { note: PreviewNote; report: Report }) {
  const [picture, setPicture] = useState('');
  const images = [...new Set(note.links.map(link => link.path).filter((p): p is string => !!p && report.images.has(p)))];
  const issues = note.links.filter(link => link.issue);
  return <article className="capacities-sample">
    <small>{note.kind} {note.day} · {note.path}</small>
    <h3>{note.title}</h3>
    {note.tags.length > 0 && <p>{note.tags.slice(0, 30).map(tag => '#' + tag).join(' ')}</p>}
    {note.excerpt && <blockquote>{note.excerpt}</blockquote>}
    {note.issues.map(issue => <p className="capacities-warning" key={issue}>{issue}</p>)}
    {issues.slice(0, 20).map((link, i) => <p key={i} className="capacities-warning">{link.issue} · {link.target}</p>)}
    {issues.length > 20 && <p>{issues.length - 20} more links need checking.</p>}
    {!!images.length && <label>Linked images
      <select value={picture} onChange={e => setPicture(e.target.value)}>
        <option value="">Choose an image to preview</option>
        {images.map(path => <option key={path} value={path}>{path}</option>)}
      </select>
    </label>}
    {picture && <LocalImage key={picture} file={report.images.get(picture)!} />}
  </article>;
}

const needsReview = (note: PreviewNote) => !!note.issues.length || note.links.some(l => l.issue);

function FileList({ files, title }: { files: string[]; title: string }) {
  if (!files.length) return null;
  return <details><summary>{title} ({files.length})</summary>
    {files.slice(0, 25).map(path => <p key={path}>{path}</p>)}
    {files.length > 25 && <p>Showing the first 25 files.</p>}
  </details>;
}

function Results({ report }: { report: Report }) {
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const { notes, matched, unresolved, images, tags, unlinked, otherFiles } = report;
  const term = query.toLowerCase().trim();
  const items = notes.filter(n => (filter === 'All' || filter === n.kind || (filter === 'Review' && needsReview(n)))
    && (!term || (n.title + ' ' + n.path).toLowerCase().includes(term)));
  const count = (kind: string) => notes.filter(n => n.kind === kind).length;
  const review = notes.filter(needsReview).length;
  return <section aria-label="Export preview">
    <p role="status">Found {notes.length} Markdown files. Flagged for review · {review}. Nothing imported.</p>
    <dl>
      {Object.entries({ Pages: count('Page'), 'Daily notes': count('Daily note'), Templates: count('Template'),
        'Other notes': count('Other'), 'Distinct tags': tags.size, 'Image files': images.size,
        'Links matched': matched, 'Links to check': unresolved }).map(([label, value]) =>
          <div key={label}><dt>{label}</dt><dd>{value.toLocaleString()}</dd></div>)}
    </dl>
    <p>Types and tags are estimates. Links include images. Date conflicts use the notes on this device when the preview started.</p>
    <FileList files={unlinked} title="Images with no detected link" />
    <FileList files={otherFiles} title="Other files, including CSVs" />
    <label>Find a note by title or path
      <input type="search" value={query} onChange={e => { setQuery(e.target.value); setIndex(0); }} />
    </label>
    <div className="capacities-actions">
      <select aria-label="Filter export" value={filter} onChange={e => { setFilter(e.target.value); setIndex(0); }}>
        <option value="All">All notes</option><option value="Review">Needs review ({review})</option>
        <option>Page</option><option>Daily note</option><option>Template</option><option>Other</option>
      </select>
      <button disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous</button>
      <span aria-live="polite">{items.length ? index + 1 : 0} of {items.length}</span>
      <button disabled={index + 1 >= items.length} onClick={() => setIndex(index + 1)}>Next</button>
    </div>
    {items[index] ? <NoteSample key={items[index].path} note={items[index]} report={report} /> : <p>No matching notes.</p>}
  </section>;
}

export function CapacitiesPreview({ occupiedDays }: { occupiedDays: Set<string> }) {
  const archive = useRef<HTMLInputElement>(null), directory = useRef<HTMLInputElement>(null);
  const current = useRef<AbortController | null>(null);
  const [report, setReport] = useState<Report>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => () => current.current?.abort(), []);

  function clear() {
    current.current?.abort();
    setReport(undefined);
    setError('');
    setBusy(false);
  }

  async function preview(input: HTMLInputElement, folder: boolean) {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;
    clear();
    const controller = new AbortController();
    current.current = controller;
    setBusy(true);
    try {
      const sources = await exportFiles(files, folder);
      const result = await inspectCapacities(sources, occupiedDays, controller.signal);
      if (!controller.signal.aborted) setReport(result);
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Could not preview this export.');
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return <section className="capacities-preview" aria-label="Capacities export">
    <h2>Preview a Capacities export</h2>
    <p>Check notes, tags and image links on this device. This preview never uploads files, changes your notes or creates Planning tasks.</p>
    <details><summary>Preparing your export</summary>
      <p>In Capacities, open Settings → Offline &amp; Sync → Media loading and select Everything. After downloads finish, use Full Export → Manual Full Export and include media.</p>
      <p>Choose a ZIP up to 100 MB or its extracted folder. For large libraries, try one space at a time. Preview limits are 25,000 files, 50 MB of Markdown and 2 MB per note.</p>
    </details>
    <input hidden ref={archive} type="file" accept=".zip,application/zip" aria-label="Capacities ZIP" onChange={e => void preview(e.currentTarget, false)} />
    <input hidden ref={node => { directory.current = node; node?.setAttribute('webkitdirectory', ''); }}
      type="file" multiple aria-label="Capacities folder" onChange={e => void preview(e.currentTarget, true)} />
    <div className="capacities-actions">
      <button disabled={busy} onClick={() => archive.current?.click()}>Choose ZIP</button>
      <button disabled={busy} onClick={() => directory.current?.click()}>Choose folder</button>
      {(busy || report || error) && <button onClick={clear}>{busy ? 'Cancel' : 'Clear preview'}</button>}
    </div>
    {busy && <p role="status">Checking local files…</p>}
    {error && <p className="capacities-warning" role="alert">{error}</p>}
    {report && <Results report={report} />}
  </section>;
}
