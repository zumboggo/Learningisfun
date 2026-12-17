import { useEffect, useMemo, useRef, useState } from 'react';
import type { NotesStore } from './store';
import { normalize } from './pages';
import { limited } from './attachment-backup';
import { attachment, formatBytes, verifiedBytes, type Attachment } from './attachments';
import { AttachmentView } from './AttachmentView';
import { ReadText } from './WritingTools';
import { maxExportBytes, previewCapacities, type ImportItem, type Preview } from './capacities';
import { destinations, importSelected, selectionSummary } from './capacities-import';
import './capacities.css';

const groupName=(s:string)=>({DailyNotes:'Daily Notes',Weblinks:'Web links',VocabPassages:'Vocabulary passages'} as Record<string,string>)[s]||s;
const title=(item:ImportItem)=>item.kind==='day'?item.date:item.title;
const count=(n:number,word:string)=>n.toLocaleString()+' '+(n===1?word:word.endsWith('entry')?word.slice(0,-1)+'ies':word+'s');

function Sample({item,preview,filter}:{item:ImportItem;preview:Preview;filter:(tag:string)=>void}) {
  const [limit,setLimit]=useState(10);
  // Read directly from the ZIP. This adapter cannot reach live Notes, even
  // when the user presses Retry in the viewer.
  const source=useMemo(()=>({
    fileRevision:0,sync:async()=>{},
    readFile:async (file:Attachment)=>{
      const asset=preview.assets.get(file.hash);
      if(!asset)throw Error('Original not found.');
      return verifiedBytes(file,await limited(asset.entry,file.size));
    },
  }),[preview]);
  return <article className="ci-sample" aria-label="Item preview">
    <small>{item.kind==='page'?'Pages / ':''}{item.type}{item.updated?' · '+item.updated.slice(0,10):''}</small>
    <h3>{title(item)}</h3>
    {item.collections.length>0&&<p className="ci-labels">{item.collections.join(' · ')}</p>}
    {item.tags.length>0&&<div className="ci-tags">{item.tags.map(tag=><button key={tag} onClick={()=>filter(tag)}>#{tag}</button>)}</div>}
    {item.warnings.map(w=><p className="ci-warning" key={w}>{w}</p>)}
    <div className="ci-body">{item.pieces.slice(0,limit).map((p,i)=>{
      const file=attachment(p.text);
      return file?<AttachmentView key={i} store={source} file={file}/>:
        <div key={i} className={'nw-passage '+p.style}>
          <ReadText text={p.text} onTag={filter} pages={[]} openPage={()=>{}}/>
        </div>;
    })}</div>
    {item.pieces.length>limit&&<button onClick={()=>setLimit(limit+15)}>Show more</button>}
    <small className="ci-path">{item.path}</small>
  </article>;
}

export default function CapacitiesImport({store,close}:{store:NotesStore;close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const controller=useRef<AbortController|null>(null);
  const [preview,setPreview]=useState<Preview>();
  const [message,setMessage]=useState(''),[error,setError]=useState('');
  const [keys,setKeys]=useState<Set<string>>(()=>new Set());
  const [query,setQuery]=useState(''),[group,setGroup]=useState(''),[active,setActive]=useState('');
  const [offset,setOffset]=useState(0),[review,setReview]=useState(false);
  const [saving,setSaving]=useState(false),[done,setDone]=useState(0);
  const [scope,setScope]=useState('all');
  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    return ()=>{controller.current?.abort();el.close();};
  },[]);
  const items=preview?.items;
  const status=useMemo(()=>destinations(items||[],store.notebook,store.operations),[items,store.notebook,store.operations]);
  const folders=useMemo(()=>{
    const counts=new Map<string,number>();
    for(const i of items||[])counts.set(i.folder,(counts.get(i.folder)||0)+1);
    return [...counts.entries()];
  },[items]);
  const selected=useMemo(()=>items?.filter(i=>keys.has(i.key))||[],[items,keys]);
  const summary=useMemo(()=>selectionSummary(selected),[selected]);
  const blocked=selected.some(i=>status.get(i.key)?.blocked);
  const matches=useMemo(()=>{
    const q=normalize(query).replace(/^#/,'');
    return (items||[]).filter(i=>{
      if(group&&i.folder!==group)return false;
      const state=status.get(i.key)!;
      if(scope==='selected'&&!keys.has(i.key)||scope==='new'&&state.blocked||
        scope==='review'&&!i.warnings.length&&!state.notice||scope==='previous'&&!state.blocked)return false;
      return !q||normalize([title(i),i.title,i.type,...i.tags,...i.collections,...i.files.map(f=>f.name)].join(' ')).includes(q);
    });
  },[group,items,keys,query,scope,status]);
  const start=Math.min(offset,Math.max(0,Math.floor((matches.length-1)/12)*12));
  const rows=matches.slice(start,start+12);
  const current=rows.find(i=>i.key===active)||rows[0];
  const available=matches.filter(i=>!status.get(i.key)?.blocked&&!status.get(i.key)?.notice);
  const all=available.length>0&&available.every(i=>keys.has(i.key));
  const filter=(value:string)=>{setQuery(value);setOffset(0);};
  const toggle=(list:ImportItem[],checked:boolean)=>{
    const next=new Set(keys);
    for(const i of list){if(checked)next.add(i.key);else next.delete(i.key);}
    setKeys(next);
  };
  async function scan(file:File){
    setError('');
    const abort=new AbortController();
    controller.current=abort;
    try{
      if(file.size>maxExportBytes)throw Error('Choose a ZIP under 500 MB.');
      setMessage('Opening export on this device…');
      const result=await previewCapacities(await file.arrayBuffer(),(done,total)=>{
        setMessage(done===total?'Preparing your preview…':'Checking files · '+done+' of '+total);
      },abort.signal);
      if(!abort.signal.aborted)setPreview(result);
    }catch(e){
      if(!abort.signal.aborted)setError(e instanceof Error?e.message:'Could not read this ZIP.');
    }finally{setMessage('');}
  }
  async function save(){
    if(!preview||saving||!review||!keys.size||blocked)return;
    setError('');setSaving(true);setMessage('Checking selection…');
    try{
      const n=await importSelected(store,preview,keys,(done,total)=>setMessage('Checking originals · '+done+' of '+total));
      setDone(n);setPreview(undefined);setKeys(new Set());
    }catch(e){setError(e instanceof Error?e.message:'Import failed. Check available storage.');}
    finally{setSaving(false);setMessage('');}
  }
  return <dialog ref={dialog} className={'ci-dialog'+(preview?' ci-wide':'')} aria-labelledby="ci-title"
    onCancel={e=>{e.preventDefault();if(!saving)close();}}>
    <header className="ci-top">
      <div><small>Private Notes</small><h2 id="ci-title">{done?'Import complete':review?'Review selection':'Capacities preview'}</h2></div>
      <button disabled={saving} onClick={close} aria-label="Close importer">Close</button>
    </header>
    {error&&<p className="ci-alert" role="alert">{error}</p>}
    {!!message&&<p className="ci-message" role="status">{message}</p>}
    {done?<div className="ci-intro" role="status">
      <p>{count(done,'item')} saved on this device. Your existing notes are intact.</p>
      <p>Keep Notes open until the status reads Saved before switching devices.</p>
      <button className="ci-primary" onClick={close}>Done</button>
    </div>:!preview?<div className="ci-intro">
      <p>Choose your original Capacities Markdown ZIP. You’ll see how your Pages, Daily Notes, images and PDFs will look in LIF.</p>
      <p>The preview stays on this device. Only items you confirm will be saved and synced to your private account.</p>
      <label>Capacities export ZIP<input disabled={!!message} type="file" accept=".zip,application/zip"
        onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void scan(file);}}/></label>
    </div>:<>
      {review?<section className="ci-review">
        <h3>{count(summary.pages,'Page')} · {count(summary.days,'Daily Note entry')} · {count(summary.templates,'template')}</h3>
        <p>{count(summary.files.size,'original')}{summary.bytes?' · '+formatBytes(summary.bytes):''}. Shared files are stored once.</p>
        <p>Existing writing stays in place. Daily entries append to their dates. Historical #Todo tags and Tasks stay in Notes.</p>
        <p>These items will sync to your account and remain in private history. You can export a backup in Notes settings before importing.</p>
        {(summary.bytes>10_000_000||keys.size>50)&&<p className="ci-warning">A large selection can take a while to sync. Keep Notes open until it says Saved. You can also go back and choose a smaller batch.</p>}
        {!!summary.links&&<p>Internal references become readable text. Web addresses remain links.</p>}
        {blocked&&<p role="alert">Some items already exist. Go back to update the selection.</p>}
        <ul>{selected.map(i=><li key={i.key}><strong>{title(i)}</strong> · {i.type}
          {status.get(i.key)?.notice&&<p>{status.get(i.key)?.notice}</p>}
          {i.warnings.map(w=><p key={w}>{w}</p>)}</li>)}</ul>
      </section>:<>
        <div className="ci-inventory">
          <p>{count(preview.items.filter(i=>i.kind==='page').length,'possible Page')} · {count(preview.items.filter(i=>i.kind==='day').length,'daily entry')} · {count(preview.images,'image')} · {count(preview.pdfs,'PDF')}</p>
          <details><summary>What carries over</summary>
            <p>Types, tags and collections come from each note. Photos and PDFs travel with the writing that uses them. Select an item in Images or PDFs only if you also want it as a separate Page.</p>
            <p>{preview.items.filter(i=>i.linkOnly).length} external files stay as links. Audio, other file formats and CSV indexes are excluded. Internal references become text. No backlinks or Planning tasks are created.</p>
            <p>{preview.emptyDays} empty daily entries skipped. {preview.repeatedDays} dates have multiple files. Select both to keep both.</p>
            <p>{preview.audio} audio records excluded. {preview.skipped.length} other records skipped.</p>
            {preview.skipped.slice(0,40).map(s=><p key={s.path}>{s.path} · {s.reason}</p>)}
          </details>
        </div>
        <section className="ci-filter">
          <select aria-label="Source folder" value={group} onChange={e=>{setGroup(e.target.value);setOffset(0);}}>
            <option value="">All folders ({preview.items.length})</option>
            {folders.map(([folder,n])=><option key={folder} value={folder}>{groupName(folder)} ({n})</option>)}
          </select>
          <input type="search" aria-label="Search preview" placeholder="Title, date, tag or collection" value={query} onChange={e=>filter(e.target.value)}/>
          <select value={scope} aria-label="Filter preview" onChange={e=>{setScope(e.target.value);setOffset(0);}}>
            <option value="all">All items</option><option value="new">Available</option><option value="selected">Selected</option>
            <option value="review">With notices</option><option value="previous">Already in Notes</option>
          </select>
        </section>
        <div className="ci-grid">
          <section className="ci-results" aria-label="Export items">
            <div className="ci-range">
              <button disabled={!available.length} onClick={()=>toggle(available,!all)}>{all?'Deselect':'Select'} {available.length} available</button>
              <span>{matches.length?start+1+'–'+(start+rows.length)+' of '+matches.length:'0 results'}</span>
            </div>
            {matches.some(i=>status.get(i.key)?.notice)&&<p className="ci-warning">Select same-title Pages and existing dates individually.</p>}
            {rows.map(i=>{
              const {blocked,notice}=status.get(i.key)!;
              return <div className="ci-row" key={i.key}>
                <input type="checkbox" checked={keys.has(i.key)} disabled={!!blocked&&!keys.has(i.key)}
                  aria-label={'Select '+title(i)} onChange={e=>{setActive(i.key);toggle([i],e.target.checked);}}/>
                <button aria-pressed={current?.key===i.key} onClick={()=>setActive(i.key)}>
                  <strong>{title(i)}{i.kind==='day'&&/ \(\d+\)\.md$/.test(i.path)?' · Additional entry':''}</strong>
                  <small>{blocked||notice||[i.type,i.linkOnly?'Link only':'',i.files.length?count(i.files.length,'file'):''].filter(Boolean).join(' · ')}</small>
                </button>
              </div>;
            })}
            <div className="ci-range">
              <button disabled={!start} onClick={()=>setOffset(start-12)}>‹ Previous</button>
              <button disabled={start+12>=matches.length} onClick={()=>setOffset(start+12)}>Next ›</button>
            </div>
          </section>
          {current?<Sample key={current.key} item={current} preview={preview} filter={filter}/>:<p className="ci-message">No matching items.</p>}
        </div>
      </>}
      <footer className="ci-footer">
        <span>{keys.size} selected</span>
        {review?<button disabled={saving} onClick={()=>{setReview(false);setError('');}}>Back</button>:
          <button disabled={!keys.size} onClick={()=>setKeys(new Set())}>Clear</button>}
        <button key={review?"commit":"review"} className="ci-primary" disabled={!keys.size||saving||blocked}
          onClick={e=>{if(review){if(e.detail<2)void save();}else setReview(true);}}>{review?'Import into private Notes':'Review selection'}</button>
      </footer>
    </>}
  </dialog>;
}
