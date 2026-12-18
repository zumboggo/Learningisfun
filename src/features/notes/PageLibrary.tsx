import { visibleText } from './attachments';
import { createPortal } from 'react-dom';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { initialFilters, genericType, matchesPage, normalize, ownerPage, pageTitle, partId, type Page, type PageEntry, type PageLabel, type PagePatch } from './pages';
import { noteDay, NOTES_OWNER_ID } from './model';
import type { NotesStore } from './store';
import './page-library.css';

type Actions = { store: NotesStore; report: (message: string) => void; open: (id: string) => void };
type Filters = typeof initialFilters;

function Glyph({ name }: { name: 'pin' | 'page' | 'search' | 'plus' }) {
  const paths = {
    pin: 'M8 3h8m-7 0v7l-4 5h14l-4-5V3m-3 12v6',
    page: 'M6 3h8l5 5v13H5V3h1zm8 0v6h5m-11 4h8m-8 4h5',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6',
    plus: 'M12 5v14M5 12h14',
  };
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7"><path d={paths[name]} /></svg>;
}

function Pin({ page, toggle }: { page: Page; toggle: () => void }) {
  const action = page.pinned ? 'Unpin' : 'Pin';
  return <button className="pl-pin" aria-label={action + ' ' + pageTitle(page)} title={action}
    aria-pressed={page.pinned} onClick={toggle}><Glyph name="pin" /></button>;
}

function editedLabel(iso: string) {
  if(iso==='1970-01-01T00:00:00.000Z')return 'Undated';
  const edited = new Date(iso), date = noteDay(edited), today = noteDay();
  return date === today ? 'Today' : edited.toLocaleDateString('en-GB',
    { timeZone: 'Asia/Shanghai', day: 'numeric', month: 'short', ...(date.slice(0,4) !== today.slice(0,4) ? { year: 'numeric' } : {}) });
}

function brief(entry: PageEntry, query: string) {
  const body = entry.body.trim().replace(/\s+/g, ' ');
  const index = normalize(body).indexOf(normalize(query).split(/\s+/)[0]);
  const start = Math.max(0, index - 36);
  return (start ? '…' : '') + body.slice(start, start + 150);
}

export function PageRows({ entries, query, store, open, report }: Actions & { entries: PageEntry[]; query: string }) {
  const [limit, setLimit] = useState(50);
  return <div className="pl-rows">
    {entries.slice(0, limit).map(entry => {
      const { page, type, collections } = entry;
      const preview = brief(entry, query);
      return <div key={page.id} className="pl-row">
        <button className="pl-link" aria-label={'Open ' + pageTitle(page)} onClick={() => open(page.id)}>
          <span className="pl-icon" aria-hidden="true">{type.icon || <Glyph name="page" />}</span>
          <span className="pl-info">
            <strong>{pageTitle(page)}</strong>
            <small>{[type.name, ...collections, ...page.tags.map(t => '#' + t)].join(' · ')}</small>
            {query && preview && <span className="pl-excerpt">{preview}</span>}
          </span>
          <time dateTime={page.updatedAt}>{editedLabel(page.updatedAt)}</time>
        </button>
        {!page.trashed && !page.archived && <Pin page={page} toggle={() =>
          void store.setPage(page.id, { pinned: !page.pinned }).catch(e => report(e.message))} />}
      </div>;
    })}
    {entries.length > limit && <button onClick={() => setLimit(n => n + 50)}>Show more pages</button>}
  </div>;
}

export function PageLibrary({ entries, filters, change, ...actions }: Actions & {
  entries: PageEntry[]; filters: Filters; change: (next: Filters) => void;
}) {
  const { store, open, report } = actions;
  const { query, type, collection, tag, shelf, sort } = filters;
  const update = (patch: Partial<Filters>) => change({ ...filters, ...patch });
  const [creating, setCreating] = useState(false);
  const labels = store.notebook.labels;
  const types = labels.filter(l => l.id.startsWith('type1-'));
  const collections = labels.filter(l => l.id.startsWith('collection1-'));
  const visible = entries.filter(({page}) => shelf === 'trash' ? page.trashed :
    !page.trashed && page.archived === (shelf === 'archive'));
  const tags = [...new Set(visible.flatMap(e => e.tags))].sort();
  const filtered = visible.filter(e => (!type || e.page.typeId === type) &&
    (!collection || e.page.collections.includes(collection)) && (!tag || e.tags.includes(tag)) && matchesPage(e, query));
  if (sort === 'title') filtered.sort((a,b) => pageTitle(a.page).localeCompare(pageTitle(b.page)));
  const pinned = shelf === 'active' ? filtered.filter(e => e.page.pinned) : [];
  const rest = shelf === 'active' ? filtered.filter(e => !e.page.pinned) : filtered;
  async function create() {
    if (creating) return;
    setCreating(true);
    try {
      const id = await store.newPage(undefined, type || genericType, collection);
      change({ ...filters, query: '', tag: '', shelf: 'active' });
      open(id);
    } catch (e) { report(String(e)); }
    finally { setCreating(false); }
  }
  return <section className="pl-library" aria-label="My pages">
    <header className="pl-heading">
      <h1 className="notes-day-title">Pages</h1>
      <button className="pl-primary" disabled={creating} onClick={() => void create()}><Glyph name="plus" />New page</button>
    </header>
    <label className="pl-search"><Glyph name="search" />
      <input type="search" aria-label="Search pages" value={query} onChange={e => update({query:e.target.value})}
        placeholder="Search titles, writing and tags…" />
    </label>
    <div className="pl-types" aria-label="Page types" role="group">
      <button aria-pressed={!type} onClick={() => update({type:''})}>All</button>
      {types.map(l => <button key={l.id} aria-pressed={type === l.id} onClick={() => update({type:type === l.id ? '' : l.id})}>
        {l.icon && <span aria-hidden="true">{l.icon} </span>}{l.name}</button>)}
    </div>
    <div className="pl-filters">
      <select aria-label="Filter by collection" value={collection} onChange={e => update({collection:e.target.value})}>
        <option value="">All collections</option>
        {collections.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
      </select>
      <select aria-label="Filter by tag" value={tag} onChange={e => update({tag:e.target.value})}>
        <option value="">All tags</option>
        {tags.map(t => <option key={t} value={t}>#{t}</option>)}
      </select>
      <select aria-label="Page status" value={shelf} onChange={e => update({shelf:e.target.value,tag:''})}>
        <option value="active">Active</option><option value="archive">Archive</option><option value="trash">Trash</option>
      </select>
      <select aria-label="Sort pages" value={sort} onChange={e => update({sort:e.target.value})}>
        <option value="recent">Recent first</option><option value="title">Title A–Z</option>
      </select>
      {(type || tag || query || collection) && <button onClick={() => change({...initialFilters,shelf,sort})}>Clear filters</button>}
    </div>
    {!!pinned.length && <><h2>Pinned</h2><PageRows {...actions} entries={pinned} query={query} /></>}
    {!!rest.length && <><h2>{shelf === 'archive' ? 'Archived pages' : shelf === 'trash' ? 'Trash' :
      query ? 'Search results' : sort === 'title' ? 'By title' : 'Recently edited'}</h2>
      <PageRows {...actions} entries={rest} query={query} /></>}
    {!filtered.length && <div className="pl-empty"><Glyph name="page" />
      <h2>{query || type || collection || tag ? 'No matching pages' :
        shelf === 'active' ? 'Your first page' : shelf === 'archive' ? 'No archived pages' : 'Trash is empty'}</h2>
      <p>{query || type || collection || tag ? 'Try another search or clear your filters.' :
        shelf === 'active' ? 'Choose New page to start writing. Pin a favourite to keep it here.' :
        'Pages moved here can be restored at any time.'}</p></div>}
  </section>;
}

function LabelEditor({ label, store, done, cancel }: {
  label: PageLabel; store: NotesStore; done: (id: string) => void; cancel: () => void;
}) {
  const [name, setName] = useState(label.name), [icon, setIcon] = useState(label.icon);
  const [error, setError] = useState('');
  const noun = label.id.startsWith('type1-') ? 'type' : 'collection';
  return <form className="pl-create" onSubmit={async e => {
    e.preventDefault();
    if (!name.trim()) return;
    try { await store.savePageLabel({ ...label, name, icon }); done(label.id); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not save.'); }
  }}>
    <label>Name<input autoFocus aria-label={'Name of ' + noun} value={name} maxLength={64} onChange={e => setName(e.target.value)} /></label>
    {noun === 'type' && <label>Icon<input aria-label="Optional icon" placeholder="☆" maxLength={8} value={icon} onChange={e => setIcon(e.target.value)} /></label>}
    <button className="pl-primary" disabled={!name.trim()}>Save {noun}</button>
    <button type="button" onClick={cancel}>Cancel</button>
    {error && <p role="alert">{error}</p>}
  </form>;
}

function Organize({ store, page, patch, tags }: {
  store: NotesStore; page: Page; patch: (delta: PagePatch) => void; tags: string[];
}) {
  const [editing, setEditing] = useState<PageLabel>();
  const [text, setText] = useState('');
  const labels = store.notebook.labels;
  const type = labels.find(l => l.id === page.typeId);
  const collections = labels.filter(l => l.id.startsWith('collection1-'));
  function addTags() {
    const values = text.split(/[,，]/).map(t => t.trim().replace(/^#+/, '').trim()).filter(Boolean);
    const next = [...page.tags];
    for (const tag of values) if (!next.some(t => normalize(t) === normalize(tag))) next.push(tag);
    if (next.length > page.tags.length) patch({tags:next});
    setText('');
  }
  const editor = editing && <LabelEditor key={editing.id} label={editing} store={store} cancel={() => setEditing(undefined)}
    done={id => {
      if (id.startsWith('type1-')) patch({typeId:id});
      else if (!editing.name) patch({collections:[...page.collections, id]});
      setEditing(undefined);
    }} />;
  return <div className="pl-organize">
    <div className="pl-field"><strong>Type</strong><div>
      <select aria-label="Page type" value={page.typeId} onChange={e => { setEditing(undefined); patch({typeId:e.target.value}); }}>
        {labels.filter(l => l.id.startsWith('type1-')).map(l => <option key={l.id} value={l.id}>{l.icon} {l.name}</option>)}
      </select>
      {type && type.id !== genericType && <button onClick={() => setEditing(type)}>Edit type</button>}
      <button onClick={() => setEditing({id:'type1-'+crypto.randomUUID(),name:'',icon:''})}>+ New type</button>
      {editing?.id.startsWith('type1-') && editor}
    </div></div>
    <div className="pl-field"><strong>Collections</strong><div>
      {collections.map(l => <div key={l.id} className="pl-choice"><label>
        <input type="checkbox" checked={page.collections.includes(l.id)} onChange={e => patch({collections:e.target.checked ?
          [...page.collections,l.id] : page.collections.filter(id => id !== l.id)})} />{l.name}</label>
        <button aria-label={'Rename ' + l.name} onClick={() => setEditing(l)}>Rename</button></div>)}
      <button onClick={() => setEditing({id:'collection1-'+crypto.randomUUID(),name:'',icon:''})}>+ New collection</button>
      {editing?.id.startsWith('collection1-') && editor}
    </div></div>
    <div className="pl-field"><strong>Tags</strong><div>
      {page.tags.map(tag => <button className="pl-tag" key={tag} aria-label={'Remove tag ' + tag}
        onClick={() => patch({tags:page.tags.filter(t => t !== tag)})}>#{tag} ×</button>)}
      <form className="pl-add-tags" onSubmit={e => { e.preventDefault(); addTags(); }}>
        <input aria-label="Page tags" list="pl-known-tags" placeholder="Add tags, separated by commas" maxLength={80}
          value={text} onChange={e => setText(e.target.value)} />
        <datalist id="pl-known-tags">{tags.map(t => <option key={t} value={t} />)}</datalist>
        <button disabled={!text.trim()}>Add</button>
      </form>
    </div></div>
  </div>;
}

const CopyToTexts = lazy(() => import('./CopyWriting').then(m => ({ default:m.CopyToTexts })));

export function PageHeading({ entry, store, open, report, tags, back, saveTemplate, onTag }: Actions & {
  entry: PageEntry; tags: string[]; back: () => void; saveTemplate: () => void; onTag: (tag:string) => void;
}) {
  const { page, type, collections } = entry;
  const [copying, setCopying] = useState(false);
  const [organizing, setOrganizing] = useState(false);
  const [title, setTitle] = useState(page.title);
  const editing = useRef(false);
  useEffect(() => { if (!editing.current) setTitle(page.title); }, [page.title]);
  const patch = (delta: PagePatch) => { void store.setPage(page.id, delta).catch(e => report(e.message)); };
  const move = async (delta: PagePatch) => {
    try { await store.setPage(page.id, delta); back(); } catch (err) { report(String(err)); }
  };
  const versions = store.notebook.versions.filter(v => ownerPage(v.blockId) === page.id);
  return <header className="pl-page">
    {copying && createPortal(<Suspense fallback={<p role="status">Opening copy…</p>}>
      <CopyToTexts store={store} pageId={page.id} close={()=>setCopying(false)}/>
    </Suspense>,document.body)}
    <div className="pl-heading">
      <button className="pl-back" onClick={back}>‹ Back to pages</button>
      <div className="pl-actions">
        {!page.archived && !page.trashed && <Pin page={page} toggle={() => patch({pinned:!page.pinned})} />}
        {page.trashed || page.archived ? <button className="pl-primary" onClick={() => patch({trashed:false,archived:false})}>Restore page</button> :
          <details className="notes-popover"><summary aria-label="Page actions">•••</summary>
            <div className="notes-menu-content">
              {store.userId === NOTES_OWNER_ID && <button onClick={event=>{
                event.currentTarget.closest('details')!.open=false;
                setCopying(true);
              }}>Copy to Texts…</button>}
              <button onClick={saveTemplate}>Save as template…</button>
              <button onClick={() => void store.newPage(page).then(open).catch(e => report(e.message))}>Duplicate</button>
              <button onClick={() => void move({archived:true})}>Archive</button>
              <button onClick={() => void move({trashed:true})}>Move to trash</button>
            </div>
          </details>}
      </div>
    </div>
    <input aria-label="Page title" className="pl-title" autoFocus={!page.title} maxLength={300} placeholder="Untitled page"
      readOnly={page.trashed} value={title} onFocus={() => editing.current = true} onBlur={() => editing.current = false}
      onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
        e.preventDefault(); document.querySelector<HTMLTextAreaElement>('.notes-writing .notes-block textarea')?.focus();
      } }} onChange={e => { const value = e.target.value; setTitle(value); void store.setPageTitle(page.id, value).catch(err => report(err.message)); }} />
    <button className="pl-summary" aria-expanded={organizing} disabled={page.trashed} onClick={() => setOrganizing(!organizing)}>
      <span>{type.icon} {type.name}</span>
      {collections.map(name => <span key={name}>{name}</span>)}

      <span>{organizing ? 'Done' : 'Organize'}</span>
    </button>
    {!!page.tags.length && <div className="nw-page-tags">{page.tags.map(t =>
      <button className="nw-tag" key={t} onClick={()=>onTag(normalize(t))}>#{t}</button>)}</div>}
    {organizing && !page.trashed && <Organize store={store} page={page} tags={tags} patch={patch} />}
    {!!versions.length && !page.trashed && <details className="notes-panel"><summary>Earlier paragraph versions ({versions.length})</summary>
      {versions.map(v => <div className="notes-recovery" key={v.id}>{visibleText(v.text)}
        <button onClick={() => void store.saveBlock({id:partId(page.id),text:v.text,date:noteDay(),order:Date.now(),
          createdAt:new Date().toISOString(),style:'paragraph'}).catch(e => report(e.message))}>Copy into page</button>
      </div>)}</details>}
  </header>;
}
