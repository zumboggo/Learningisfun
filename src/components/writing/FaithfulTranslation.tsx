import {useEffect, useState} from 'react';
import {useAuth} from '@/contexts/AuthContext';
import {Button} from '@/components/common/Button';
import {executeLearningContent} from '@/services/learning-content.service';

type Entry = {id:string; original:string; translation:string; sourceLanguage:string; title:string; classId:string; studentName:string; createdAt:string; shared:boolean};
type Library = {classes:{id:string; name:string}[]; entries:Entry[]};
const field = 'mt-1 w-full rounded-lg border border-gray-300 bg-white p-3 text-gray-900';

export function FaithfulTranslation() {
  const {user} = useAuth();
  return <TranslationWorkspace key={user?.$id} />;
}
function TranslationWorkspace() {
  const {isTeacher} = useAuth();
  const [library,setLibrary] = useState<Library>({classes:[],entries:[]});
  const [reload,setReload] = useState(0);
  const [loaded,setLoaded] = useState(false);
  const [classId,setClassId] = useState('');
  const [original,setOriginal] = useState('');
  const [sourceLanguage,setSourceLanguage] = useState('Auto-detect');
  const [title,setTitle] = useState('');
  const [selected,setSelected] = useState<Entry|null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [message,setMessage] = useState('');
  useEffect(()=>{
    let active=true;
    executeLearningContent<Library>({action:'faithfulLibrary'}).then(data=>{if(active){setLibrary(data);setClassId(data.classes[0]?.id||'');setLoaded(true);}}).catch(e=>{if(active)setError(e.message);});
    return ()=>{active=false;};
  },[reload]);
  function accept(entry:Entry) {
    setSelected(entry);
    setLibrary(old=>({...old,entries:[entry,...old.entries.filter(e=>e.id!==entry.id)]}));
  }
  async function translate() {
    setBusy(true);setError('');setMessage('');
    try {
      const result=await executeLearningContent<{entry:Entry}>({action:'faithfulTranslate',classId,original,sourceLanguage,title});
      accept(result.entry);setMessage('Translation saved privately. Your teacher cannot see it until you share.');
    } catch(e) {setError(e instanceof Error?e.message:'Translation failed. Your original is still in the editor.');}
    finally {setBusy(false);}
  }
  async function share() {
    if(!selected)return;
    setBusy(true);setError('');setMessage('');
    try {
      const result=await executeLearningContent<{entry:Entry}>({action:'faithfulShare',id:selected.id,shared:!selected.shared});
      accept(result.entry);setMessage(result.entry.shared?'Original and translation shared with your class teacher.':'Sharing stopped. Your teacher may already have read or copied this work.');
    } catch(e) {setError(e instanceof Error?e.message:'Could not update sharing.');}
    finally {setBusy(false);}
  }
  async function copy(both:boolean) {
    if(!selected)return;
    try {await navigator.clipboard.writeText(both?`Original (${selected.sourceLanguage})\n${selected.original}\n\nFaithful English translation\n${selected.translation}`:selected.translation);setMessage(both?'Original and translation copied.':'Translation copied.');}
    catch {setError('Copy is unavailable. Select the text and copy it manually.');}
  }
  return <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-4 sm:p-6" aria-label="Faithful Translation">
    <header><h2 className="text-xl font-bold">Faithful Translation</h2><p className="mt-2 text-gray-600">Translates your words into English without polishing your ideas or style.</p></header>
    {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}{!loaded&&<button className="ml-2 underline" onClick={()=>{setError('');setReload(value=>value+1);}}>Retry</button>}</p>}
    <p role="status" className="text-sm text-teal-800">{busy?'Working… Please keep this tab open.':message}</p>
    {!isTeacher&&<div className="space-y-4">
      <p className="text-sm text-gray-600">Your text is sent to an AI translation service and saved privately in your account. Your class teacher sees the original and translation only when you click Share with teacher.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">Class<select className={field} value={classId} disabled={busy} onChange={e=>setClassId(e.target.value)}>{library.classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="text-sm font-medium">Source language<input className={field} list="faithful-languages" value={sourceLanguage} maxLength={80} disabled={busy} onChange={e=>setSourceLanguage(e.target.value)}/><datalist id="faithful-languages">{['Auto-detect','Chinese','English','Korean','Japanese','Spanish','French','Russian','Arabic'].map(l=><option key={l} value={l}/>)}</datalist></label>
      </div>
      {loaded&&!library.classes.length&&<p>Join an active class to use translation.</p>}
      <label className="block text-sm font-medium">Assignment or title (optional)<input className={field} maxLength={200} value={title} disabled={busy} onChange={e=>setTitle(e.target.value)}/></label>
      <label className="block text-sm font-medium">Your original writing<textarea className={`${field} min-h-64 leading-relaxed`} dir="auto" maxLength={6000} value={original} disabled={busy} onChange={e=>setOriginal(e.target.value)} placeholder="Write or paste your own words here. Mixed languages are welcome."/></label>
      <div className="flex flex-wrap items-center justify-between gap-3"><span className="text-sm text-gray-500">{original.length.toLocaleString()} / 6,000 characters</span><Button onClick={()=>void translate()} loading={busy} disabled={!loaded||!classId||!original.trim()||!sourceLanguage.trim()}>Translate to English</Button></div>
      <p className="text-sm text-gray-500">Each translation saves a separate pair. Sharing sends that saved pair, not later changes in this editor.</p>
    </div>}
    {isTeacher&&<p className="text-sm text-gray-600">Only work students have chosen to share appears here. Translation can help reveal ideas and organization; it does not demonstrate independent English writing ability. An assignment title is a label, not a graded assignment submission.</p>}
    {selected&&<article className="space-y-4 border-t border-gray-200 pt-5">
      <div><h3 className="font-bold">{selected.title||'Untitled writing'}</h3><p className="text-sm text-gray-600">{isTeacher?`${selected.studentName} · `:''}{library.classes.find(c=>c.id===selected.classId)?.name||'Class'} · {new Date(selected.createdAt).toLocaleString()} · {selected.shared?'Shared with teacher':'Private'}</p></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div><h4 className="mb-2 font-semibold">Original · {selected.sourceLanguage}</h4><div dir="auto" className="whitespace-pre-wrap break-words rounded-xl bg-gray-50 p-4 leading-relaxed" tabIndex={0}>{selected.original}</div></div>
        <div><h4 className="mb-2 font-semibold">Faithful English translation</h4><div className="whitespace-pre-wrap break-words rounded-xl bg-teal-50 p-4 leading-relaxed" tabIndex={0}>{selected.translation}</div></div>
      </div>
      <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={()=>void copy(false)}>Copy translation</Button><Button variant="secondary" onClick={()=>void copy(true)}>Copy both</Button>{!isTeacher&&<Button disabled={busy} onClick={()=>void share()}>{selected.shared?'Stop sharing':'Share with teacher'}</Button>}</div>
      {!isTeacher&&<p className="text-sm text-gray-600">Sharing makes both texts available in your class teacher’s Writing tab. It does not submit or grade a separate assignment.</p>}
    </article>}
    <div className="border-t border-gray-200 pt-4"><h3 className="mb-3 font-semibold">{isTeacher?'Shared student translations':'Your saved translations'}</h3>
      {!loaded&&!error&&<p>Loading…</p>}{loaded&&!library.entries.length&&<p className="text-gray-500">{isTeacher?'No students have shared translations yet.':'Your translations will appear here.'}</p>}
      <ul className="space-y-2">{library.entries.map(entry=><li key={entry.id}><button disabled={busy} onClick={()=>{setSelected(entry);setMessage('');}} className={`w-full rounded-lg border p-3 text-left hover:bg-teal-50 ${selected?.id===entry.id?'border-teal-600 bg-teal-50':'border-gray-200'}`}><span className="block font-medium">{isTeacher?`${entry.studentName} · `:''}{entry.title||entry.original.slice(0,60)}</span><span className="text-sm text-gray-500">{new Date(entry.createdAt).toLocaleDateString()} · {entry.sourceLanguage} · {entry.shared?'Shared with teacher':'Private'}</span></button></li>)}</ul>
    </div>
  </section>;
}
