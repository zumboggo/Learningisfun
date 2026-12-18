import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '@/components/common/Modal';
import { useAuth } from '@/contexts/AuthContext';
import type { LearningText } from '@/types';
import { canUseNotes, NOTES_OWNER_ID } from './model';
import type { NotesStore } from './store';
import { useNotes } from './use-notes';
import { classroomWriting, copyProblem, pageWriting, saveClassroomDraft, type CopyContent } from './text-copy';
import './copy-writing.css';

type Direction = 'texts' | 'pages';
type Close = { close:()=>void };

function CopyForm({ direction, initial, save, close }: Close & {
  direction:Direction; initial:CopyContent; save:(copy:CopyContent)=>Promise<string>;
}) {
  const navigate = useNavigate();
  const [copy,setCopy] = useState(initial);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const locked = useRef(false);
  const mounted = useRef(false);
  useEffect(() => { mounted.current=true; return () => {mounted.current=false;}; },[]);
  const toTexts = direction === 'texts';
  const problem = copyProblem(copy,toTexts);
  async function submit() {
    if (locked.current || problem) return;
    locked.current=true;
    setBusy(true);
    setError('');
    try {
      const path = await save(copy);
      if (mounted.current) navigate(path);
    } catch (err) {
      locked.current=false;
      if (mounted.current) {
        setError(err instanceof Error ? err.message : 'Could not save this copy. Try again.');
        setBusy(false);
      }
    }
  }
  return <Modal open title={toTexts?'Copy to Texts':'Save a copy to Pages'} onClose={()=>{if(!locked.current)close();}}>
    <div className="copy-writing">
      <p>{toTexts
        ? 'Review the words going into your unpublished draft. No class will receive it. Your Page stays private.'
        : 'This creates an independent private Page. The classroom text and student work stay unchanged.'}</p>
      <label>Title<input value={copy.title} disabled={busy} onChange={e=>setCopy({...copy,title:e.target.value})}/></label>
      <label>Writing to copy<textarea rows={9} value={copy.content} disabled={busy}
        onChange={e=>setCopy({...copy,content:e.target.value})}/></label>
      <small>{toTexts
        ? 'Files, Page links and collections stay in Notes. Check for personal details and inline tags.'
        : 'Only the title and writing shown here will be copied. No attachments, assignments or annotations.'}</small>
      {(problem||error) && <p role="alert">{problem||error}</p>}
      <footer>
        <button type="button" disabled={busy} onClick={close}>Cancel</button>
        <button type="button" className="copy-primary" disabled={busy||!!problem} onClick={()=>void submit()}>
          {busy?'Saving…':toTexts?'Create unpublished draft':'Save private Page'}
        </button>
      </footer>
    </div>
  </Modal>;
}

function PrepareCopy({direction, load, save, close}:Close & {
  direction:Direction; load:()=>Promise<CopyContent>; save:(copy:CopyContent)=>Promise<string>;
}) {
  const [initial,setInitial] = useState<CopyContent>();
  const [error,setError] = useState('');
  const [attempt,setAttempt] = useState(0);
  useEffect(()=>{
    let current=true;
    void load().then(value=>{if(current)setInitial(value);}).catch(err=>{
      if(current)setError(err instanceof Error?err.message:'Could not load the writing.');
    });
    return ()=>{current=false;};
  },[load,attempt]);
  if(initial)return <CopyForm {...{initial,direction,save,close}}/>;
  return <Modal open title="Prepare a copy" onClose={close}>
    {error ? <div className="copy-writing"><p role="alert">{error}</p>
      <button onClick={()=>{setError('');setAttempt(n=>n+1);}}>Retry</button></div>
      : <p role="status">Loading the complete writing…</p>}
  </Modal>;
}

export function CopyToTexts({store, pageId, close}:Close & {store:NotesStore; pageId:string}) {
  const {user,isTeacher} = useAuth();
  const [draftId] = useState(()=>crypto.randomUUID());
  const [load] = useState(()=>async()=>{
    await store.flushDrafts();
    const page = store.notebook.pages.find(p=>p.id===pageId && !p.trashed && !p.archived);
    if(!store.active || !page) throw Error('Reopen this Page to copy it.');
    return pageWriting(page,store.notebook.pageBlocks);
  });
  if(!isTeacher || !canUseNotes(user) || store.userId!==user?.$id) return null;
  return <PrepareCopy direction="texts" load={load} close={close} save={async copy=>{
    if (!store.active || !store.notebook.pages.some(p=>p.id===pageId && !p.trashed && !p.archived)) {
      throw Error('Reopen this Page to copy it.');
    }
    if (!navigator.onLine) throw Error('Connect to the internet to save a draft in Texts.');
    await saveClassroomDraft(copy,draftId);
    return '/create/text?draft='+draftId+'&step=edit';
  }}/>;
}

export function CopyToPages({text,close}:Close & {text:LearningText}) {
  const {store,allowed,error}=useNotes();
  const {user,isTeacher}=useAuth();
  const [load]=useState(()=>async()=>{
    if (text.contentMode==='link') return classroomWriting(text,[]);
    const {loadTextForEditing}=await import('@/services/text.service');
    return classroomWriting(text,await loadTextForEditing(text.$id));
  });
  if (!isTeacher || !allowed || !canUseNotes(user) || text.teacherId!==NOTES_OWNER_ID) return null;
  if (!store || store.userId!==user?.$id) return <Modal open title="Save a copy to Pages" onClose={close}>
    <p role="status">{error||'Opening private Notes…'}</p>
  </Modal>;
  return <PrepareCopy direction="pages" load={load} close={close} save={async copy=>{
    const id=await store.createPageFromText(copy.title,copy.content);
    return '/notes?page='+id;
  }}/>;
}
