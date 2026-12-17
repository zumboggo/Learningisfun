import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import type { NotesStore } from './store';
import { formatBytes, mime, type Attachment } from './attachments';
import './attachments.css';

const pdfModules=()=>Promise.all([import('pdfjs-dist'),import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
let preparing:Promise<void>|undefined;
// Cache only the app's own viewer code using the existing service worker.
// The PDF itself stays in per-account IndexedDB.
function prepareOfflineViewer() {
  if(!navigator.onLine||!navigator.serviceWorker?.controller||preparing)return;
  preparing=pdfModules().then(async ([,{default:url}])=>{
    if(new URL(url,location.href).origin!==location.origin)return;
    const response=await fetch(url,{mode:'same-origin'});
    if(!response.ok)throw Error('PDF viewer unavailable');
    await response.arrayBuffer();
  }).catch(()=>{preparing=undefined;});
}

function PdfReader({blob,zoom}:{blob:Blob;zoom:number}) {
  const [pdf,setPdf]=useState<PDFDocumentProxy>();
  const [page,setPage]=useState(1);
  const [error,setError]=useState(false);
  const [ready,setReady]=useState(false);
  const canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    let cancelled=false;
    let task:ReturnType<typeof import('pdfjs-dist').getDocument>|undefined;
    void (async()=>{
      const [[lib,{default:workerUrl}],data]=await Promise.all([pdfModules(),blob.arrayBuffer()]);
      if(cancelled)return;
      lib.GlobalWorkerOptions.workerSrc=workerUrl;
      task=lib.getDocument({data,useWorkerFetch:false,useSystemFonts:true});
      const result=await task.promise;
      if(!cancelled)setPdf(result);
    })().catch(()=>{if(!cancelled)setError(true);});
    return ()=>{cancelled=true;void task?.destroy();};
  },[blob]);
  useEffect(()=>{
    const target=canvas.current;
    if(!pdf||!target)return;
    let cancelled=false;
    let render:RenderTask|undefined;
    void (async()=>{
      const sheet=await pdf.getPage(page);
      if(cancelled)return;
      const {width,height}=sheet.getViewport({scale:1});
      const scale=Math.min(1800/width,3100/height);
      const viewport=sheet.getViewport({scale});
      target.width=Math.ceil(viewport.width);
      target.height=Math.ceil(viewport.height);
      render=sheet.render({canvas:target,viewport});
      await render.promise;
      if(!cancelled){setReady(true);target.parentElement?.scrollTo?.(0,0);}
      sheet.cleanup();
    })().catch(()=>{if(!cancelled)setError(true);});
    return ()=>{cancelled=true;render?.cancel();};
  },[pdf,page]);
  if(error)return <p role="status">Preview unavailable. Download the original to open it in your PDF reader.</p>;
  return <>
    {pdf&&<nav className="nf-pager" aria-label="PDF pages">
      <button disabled={page===1} onClick={()=>{setReady(false);setPage(page-1);}}>‹ Previous</button>
      <span aria-live="polite">{page} of {pdf.numPages}</span>
      <button disabled={page===pdf.numPages} onClick={()=>{setReady(false);setPage(page+1);}}>Next ›</button>
    </nav>}
    <div className="nf-scroll">
      {!ready&&<p role="status">Opening page…</p>}
      <canvas ref={canvas} hidden={!ready} style={{width:zoom+'%'}} aria-label={'PDF page '+page} />
    </div>
  </>;
}

function Viewer({file,blob,url,close}:{file:Attachment;blob:Blob;url:string;close:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [zoom,setZoom]=useState(100);
  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  return <dialog ref={dialog} className="nf-viewer" aria-label={file.name} onCancel={close}>
    <header>
      <strong>{file.name}</strong>
      <button aria-label="Zoom out" disabled={zoom===50} onClick={()=>setZoom(zoom-25)}>−</button>
      <button aria-label="Reset zoom" onClick={()=>setZoom(100)}>{zoom}%</button>
      <button aria-label="Zoom in" disabled={zoom===300} onClick={()=>setZoom(zoom+25)}>+</button>
      <a href={url} download={file.name}>Download</a>
      <button onClick={close}>Close</button>
    </header>
    {file.ext==='pdf'?<PdfReader blob={blob} zoom={zoom}/>:<div className="nf-scroll">
      <img src={url} alt={file.caption||file.name} style={{width:zoom+'%'}} />
    </div>}
  </dialog>;
}

interface Props {
  store:Pick<NotesStore,'readFile'|'fileRevision'|'sync'>;
  file:Attachment;
  children?:ReactNode;
  onCaption?:(caption:string)=>void;
}

export function AttachmentView({store,file,children,onCaption}:Props) {
  const holder=useRef<HTMLElement>(null);
  const [visible,setVisible]=useState(typeof IntersectionObserver==='undefined');
  const [asset,setAsset]=useState<{url:string;blob:Blob}>();
  const [error,setError]=useState('');
  const [open,setOpen]=useState(false);
  const [editing,setEditing]=useState(false);
  const [broken,setBroken]=useState(false);
  const [retry,setRetry]=useState(0);
  const {name,ext,hash,size,caption}=file;
  const revision=store.fileRevision;
  useEffect(()=>{
    if(visible)return;
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting))setVisible(true);
    },{rootMargin:'450px'});
    observer.observe(holder.current!);
    return ()=>observer.disconnect();
  },[visible]);
  const loaded=useRef(false);
  useEffect(()=>{
    if(!visible||loaded.current)return;
    let cancelled=false;
    setError('');
    void store.readFile({hash,ext,size,name:'',caption:''}).then(bytes=>{
      if(cancelled)return;
      const blob=new Blob([bytes.slice()],{type:mime[ext]});
      const url=URL.createObjectURL(blob);
      loaded.current=true;
      setAsset({blob,url});
      if(ext==='pdf')prepareOfflineViewer();
    }).catch(e=>{if(!cancelled)setError(e.message||'File unavailable on this device.');});
    return ()=>{cancelled=true;};
  },[visible,store,hash,size,ext,revision,retry]);
  useEffect(()=>()=>{if(asset)URL.revokeObjectURL(asset.url);},[asset]);
  const pdf=ext==='pdf';
  return <figure ref={holder} className="nf-card">
    {asset&&!pdf&&!broken&&<button className="nf-picture" onClick={()=>setOpen(true)} aria-label={'Enlarge '+name}>
      <img decoding="async" src={asset.url} alt={caption||name} onError={()=>setBroken(true)}/>
    </button>}
    <figcaption>
      <div className="nf-meta">
        {pdf&&<span className="nf-kind">PDF</span>}
        <button className="nf-name" disabled={!asset||broken} onClick={()=>setOpen(true)} aria-label={'Open '+name}>{name}</button>
        <span>{formatBytes(size)}</span>
        {asset&&<a href={asset.url} download={name} aria-label={'Download '+name}>Download</a>}
      </div>
      {error&&<div role="status">{error} <button onClick={()=>{setRetry(n=>n+1);void store.sync();}}>Retry</button></div>}
      {broken&&<p role="status">Image preview unavailable. You can download the original.</p>}
      {!editing&&children}
      {onCaption&&(editing?<form onSubmit={e=>{
        e.preventDefault();
        onCaption(String(new FormData(e.currentTarget).get('caption')||'').trim());
        setEditing(false);
      }}>
        <input name="caption" defaultValue={caption} maxLength={1000} aria-label="File caption" placeholder="Caption or #tag" autoFocus
          onKeyDown={e=>{if(e.key==='Escape')setEditing(false);}}/>
        <button type="submit">Save caption</button>
        <button type="button" onClick={()=>setEditing(false)}>Cancel</button>
      </form>:<button className="nf-caption" onClick={()=>setEditing(true)}>{caption?'Edit caption':'Add caption'}</button>)}
    </figcaption>
    {open&&asset&&<Viewer file={file} blob={asset.blob} url={asset.url} close={()=>setOpen(false)}/>}
  </figure>;
}
