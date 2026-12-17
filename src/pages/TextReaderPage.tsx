import {BilingualReading} from '@/components/texts/BilingualReading';
import type {TranslationPair,TranslationMode} from '@/services/text-translation.service';
import {RhetoricalSituation,isApLanguageCourse} from '@/components/texts/RhetoricalSituation';
import {ReadingRequirementsPanel} from '@/components/texts/ReadingRequirements';
import {WORKSHOP_CLASS_ID,workshopReturn} from '@/services/workshop-context';
import {WorkshopLink as Link} from '@/components/WorkshopLink';
import { publicReadingRequest, type PublicReading } from '@/services/public-reading.service';
import { useEffect, useRef, useState } from 'react';
import {useNavigate, useParams, useSearchParams} from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/schema';
import { useAuth } from '@/contexts/AuthContext';
import { ReaderToolbar, type ReaderPanel } from '@/components/texts/ReaderToolbar';
import { TextPurposeLabels } from '@/components/texts/TextPurpose';
import { TextSource } from '@/components/texts/TextSource';
import { CopyTextLinkButton } from '@/components/texts/CopyTextLinkButton';
import { TextViewControls } from '@/components/texts/TextViewControls';
import { ReadingTools } from '@/components/texts/ReadingTools';
import { OriginalPdf } from '@/components/texts/OriginalPdf';
import { Button } from '@/components/common/Button';
import { Markdown } from '@/components/common/Markdown';
import { Card } from '@/components/common/Card';
import { generateSharedTextVersion, syncTextFromServer } from '@/services/text.service';
import { textAssignmentAvailable } from '@/services/text-schedule';
import { runCachedSync } from '@/services/sync-policy';
import type { TextParagraph, TextSupportLevel } from '@/types';

export function TextReaderPage({publicReading}:{publicReading?:PublicReading}={}) {
  const navigate=useNavigate();
  const { textId }=useParams(),[search,setSearch]=useSearchParams();
  const {user,isTeacher:teacher,isParent:parent,workshopMode}=useAuth();
  const isTeacher=teacher&&!publicReading,isParent=parent||Boolean(publicReading);
  const shell=useRef<HTMLDivElement>(null);
  const [fullscreen,setFullscreen]=useState(false),[fullscreenError,setFullscreenError]=useState('');
  useEffect(()=>{const changed=()=>setFullscreen(document.fullscreenElement===shell.current);document.addEventListener('fullscreenchange',changed);return()=>document.removeEventListener('fullscreenchange',changed);},[]);
  const [mode,setMode]=useState<'article'|'original'>(()=>search.get('view')==='original'?'original':'article'),[panel,setPanel]=useState<ReaderPanel>(null),[fontSize,setFontSize]=useState(22);
  const [level,setLevel]=useState<'original'|TextSupportLevel>(()=>{const edition=search.get('edition');return !publicReading&&(edition==='supported'||edition==='highly_supported')?edition:'original';}),[compare,setCompare]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const cachedText=useLiveQuery(()=>textId&&!publicReading?db.texts.get(textId):undefined,[textId,publicReading]);
  const text=publicReading?.text||cachedText;
  const cachedParagraphs=useLiveQuery(()=>textId&&!publicReading?db.text_paragraphs.where('textId').equals(textId).sortBy('sortOrder'):[],[textId,publicReading]);
  const paragraphs=publicReading?.paragraphs||cachedParagraphs;
  const versions=useLiveQuery(()=>textId?db.text_versions.where('textId').equals(textId).toArray():[],[textId]);
  const versionParagraphs=useLiveQuery(()=>textId?db.text_version_paragraphs.where('textId').equals(textId).toArray():[],[textId]);
  const availableClasses=useLiveQuery(async()=>{
    if(!textId||!user||publicReading)return [];
    const assignments=await db.text_assignments.where('textId').equals(textId).toArray();
    const members=await db.class_members.where('userId').equals(user.$id).toArray();
    const classes=await db.classes.bulkGet(assignments.map(a=>a.classId));
    return classes.filter(c=>c&&(!workshopMode||c.$id===WORKSHOP_CLASS_ID)&&(c.teacherId===user.$id||members.some(m=>m.classId===c.$id)&&assignments.some(a=>a.classId===c.$id&&textAssignmentAvailable(a))));
  },[textId,user?.$id,publicReading,workshopMode]);
  const requestedClass=workshopMode?WORKSHOP_CLASS_ID:search.get('classId');
  const classId=availableClasses?.find(c=>c?.$id===requestedClass)?.$id||availableClasses?.[0]?.$id;
  const readingAssignment=useLiveQuery(()=>textId&&classId?db.text_assignments.where('[textId+classId]').equals([textId,classId]).first():undefined,[textId,classId]);
  useEffect(()=>{
    if(publicReading||!textId||!(classId||requestedClass))return;
    const refresh=()=>{if(document.visibilityState==='visible')void runCachedSync(`text-content:${textId}:${classId}`,5*60*1000,()=>syncTextFromServer(textId,classId||requestedClass!));};
    refresh();window.addEventListener('focus',refresh);return()=>window.removeEventListener('focus',refresh);
  },[textId,classId,requestedClass,publicReading]);
  const targetParagraph=search.get('paragraph');
  useEffect(()=>{if(targetParagraph&&paragraphs?.length)document.getElementById(`paragraph-${Number(targetParagraph)}`)?.scrollIntoView?.({block:'center'});},[targetParagraph,paragraphs?.length]);
  if(!text)return <TextPublicReaderPage/>;
  if(!user&&!publicReading)return <div className="p-6">Loading…</div>;
  if(!publicReading&&!isTeacher&&(!classId||text.status!=='published'))return <TextPublicReaderPage/>;
  const version=versions?.find(v=>v.level===level),ready=level==='original'||version?.status==='ready';
  const adapted=new Map((versionParagraphs||[]).filter(p=>p.versionId===version?.$id).map(p=>[p.originalParagraphId,p.content]));
  const contents=(paragraphs||[]).map(p=>level==='original'?p.content:adapted.get(p.$id)||p.content);
  const useQuote=!isParent&&classId&&readingAssignment?.isAssignedReading?(quote:{quotation:string;paragraph:number},destination:'question'|'observation'|'reply')=>navigate(`/discussions/texts/${textId}/${classId}`,{state:{selectedQuote:{...quote,destination,token:crypto.randomUUID()}}}):undefined;
  const label=(value:string)=>value==='original'?'Original':value==='supported'?'Supported':'Highly supported';
  return <div ref={shell} className="reader-shell mx-auto max-w-6xl space-y-5 overflow-auto bg-white p-4 sm:p-6">
    {classId&&readingAssignment?.isAssignedReading&&!isParent&&<ReadingRequirementsPanel key={`${textId}:${classId}`} textId={textId!} classId={classId}/>}
    <header className="space-y-3"><div className="flex flex-wrap items-center gap-3"><Link to={workshopReturn(isTeacher?'/classes':'/dashboard')} className="inline-flex min-h-11 items-center rounded-xl border px-4">Home</Link><Link to={workshopReturn("/texts")} className="text-sm text-blue-700">← {workshopMode?"Workshop":"Texts"}</Link>{classId&&readingAssignment?.isAssignedReading&&<Link to={`/discussions/texts/${textId}/${classId}`} className="ml-auto inline-flex min-h-11 items-center rounded-xl bg-blue-50 px-4 font-semibold text-blue-800">Discuss text →</Link>}</div><h1 className="reader-title text-3xl font-semibold sm:text-4xl">{text.title}</h1><p className="text-slate-500">{text.author}</p>{readingAssignment&&<TextPurposeLabels value={readingAssignment}/>}<TextSource source={text.source} url={text.contentMode!=='link'?text.externalUrl:undefined}/>{isTeacher&&<CopyTextLinkButton textId={text.$id} title={text.title}/>}</header>
    {user&&classId&&readingAssignment?.isAssignedReading&&!isParent&&isApLanguageCourse(availableClasses?.find(c=>c?.$id===classId)?.courseName,classId)&&<RhetoricalSituation key={`${user.$id}:${textId}:${classId}`} textId={textId!} classId={classId}/>}
    <div className="flex justify-end"><button className="min-h-11 rounded-xl border px-3 text-sm" onClick={()=>{setFullscreenError('');const operation=document.fullscreenElement?document.exitFullscreen():shell.current?.requestFullscreen?.();if(!operation){setFullscreenError('Fullscreen is not supported by this browser.');return;}void operation.catch(()=>setFullscreenError('Fullscreen was blocked by this browser.'));}}>{fullscreen?'Exit fullscreen':'Fullscreen'}</button></div>{fullscreenError&&<p role="status">{fullscreenError}</p>}
    <ReaderToolbar mode={mode} panel={panel} size={fontSize} onSize={setFontSize} onArticle={()=>{setMode('article');setPanel(null);}} onOriginal={()=>{setMode('original');setPanel(null);}} onPanel={setPanel}>
      {panel==='support'&&<><div className="flex flex-wrap gap-2">{(publicReading?['original'] as const:['original','supported','highly_supported'] as const).map(value=><Button key={value} size="sm" variant={level===value?'primary':'secondary'} onClick={()=>{setLevel(value);setMode('article');}}>{label(value)}</Button>)}</div>{level!=='original'&&<label className="flex gap-2 text-sm"><input type="checkbox" checked={compare} onChange={e=>setCompare(e.target.checked)}/>Compare with original</label>}<p className="text-xs text-slate-600">Supported versions are AI-generated. Check the original if the meaning seems different.</p><ReadingTools key={`${textId}:${level}`} title={text.title} paragraphs={ready&&text.contentMode!=='link'?contents:[]} unavailable="Open the original source or choose an available article version to read aloud."/></>}
      {panel==='more'&&<>{(availableClasses?.length||0)>1&&<label className="block text-sm">Class section<select className="ml-2 rounded border p-2" value={classId} onChange={e=>setSearch({classId:e.target.value})}>{availableClasses?.map(c=>c&&<option key={c.$id} value={c.$id}>{c.courseName} · {c.name}</option>)}</select></label>}<TextViewControls size={fontSize} onSize={setFontSize} title={text.title} paragraphs={ready?contents:[]}/></>}
    </ReaderToolbar>
    {!publicReading&&!isParent&&<BilingualReading canSave={!workshopMode&&!!user&&['student','teacher','admin'].includes(user.role)} title={text.title} classId={classId} initialParagraph={paragraphs?.[Number(targetParagraph)-1]?.$id} startInSentence={search.get('view')==='sentence'} onUseQuote={useQuote} userId={user!.$id} textId={text.$id} level={level} paragraphs={paragraphs||[]} contents={contents} ready={ready} available={text.contentMode!=='link'} compare={compare} label={level==='original'?undefined:label(level)} fontSize={fontSize} article={mode==='article'}/>}
    {mode==='original'&&(text.originalPdfId?<OriginalPdf textId={text.$id} embedded publicAccess={Boolean(publicReading)}/>:<Card><p>No original uploaded file was retained for this text. Article Mode shows the saved reading.</p>{text.externalUrl&&/^https?:\/\//i.test(text.externalUrl)&&<a className="text-blue-700 underline" href={text.externalUrl} target="_blank" rel="noreferrer">Open original source ↗</a>}</Card>)}
    {mode==='article'&&text.contentMode==='link'&&text.externalUrl&&<Card><a className="text-blue-700 underline" href={text.externalUrl} target="_blank" rel="noreferrer">Open reading ↗</a></Card>}
    {mode==='article'&&text.contentMode!=='link'&&!ready&&<Card><p>{version?.status==='generating'?'The shared reading version is being prepared.':'Create this reading-support version once; classmates can then reuse it.'}</p>{error&&<p role="alert">{error}</p>}{!isParent&&<Button loading={busy} disabled={version?.status==='generating'} onClick={()=>{setBusy(true);void generateSharedTextVersion(text.$id,level).catch(e=>setError(e.message)).finally(()=>setBusy(false));}}>Create shared version</Button>}<Button variant="secondary" onClick={()=>classId&&void syncTextFromServer(text.$id,classId)}>Check again</Button></Card>}
    {(publicReading||isParent)&&mode==='article'&&text.contentMode!=='link'&&ready&&<main aria-label="Reading text" className="reader-paper mx-auto max-w-[76ch] space-y-8 rounded-2xl bg-white px-7 py-6 text-slate-900 sm:px-12 sm:py-8" style={{fontSize}}>{paragraphs?.map((paragraph,index)=><div id={`paragraph-${index+1}`} key={paragraph.$id} className="reader-prose scroll-mt-8">{level!=='original'&&compare&&<ParagraphCard paragraph={paragraph} index={index} onUseQuote={useQuote} label="Original"/>}<ParagraphCard paragraph={{...paragraph,content:contents[index]}} index={index} onUseQuote={useQuote} label={level==='original'?undefined:label(level)}/></div>)}</main>}
  </div>;
}

export function ParagraphCard({paragraph,index,label,onUseQuote,pairs,translationMode,language}:{pairs?:TranslationPair[];translationMode?:TranslationMode;language?:string;paragraph:TextParagraph;index:number;label?:string;onUseQuote?:(quote:{quotation:string;paragraph:number},destination:'question'|'observation'|'reply')=>void;article?:boolean;readOnly?:boolean;onAnnotate?:(text:string)=>void;onHighlight?:(text:string)=>void;density?:number}) {
  const ref=useRef<HTMLDivElement>(null),[selection,setSelection]=useState(''),[message,setMessage]=useState('');
  useEffect(()=>{const capture=()=>{const selected=window.getSelection();setSelection(selected?.anchorNode&&selected.focusNode&&ref.current?.contains(selected.anchorNode)&&ref.current.contains(selected.focusNode)&&!Array.from(ref.current.querySelectorAll('[data-translation]')).some(node=>selected.rangeCount&&selected.getRangeAt(0).intersectsNode(node))?selected.toString():'');};document.addEventListener('selectionchange',capture);return()=>document.removeEventListener('selectionchange',capture);},[]);
  return <section aria-label={`Paragraph ${index+1}`} className="relative space-y-2"><span aria-hidden="true" className="absolute -left-5 top-1 font-sans text-xs text-slate-400 sm:-left-8">{index+1}</span>{label&&<p className="font-sans text-xs text-slate-500">{label}</p>}<div ref={ref}>{pairs&&translationMode==='sentence'?pairs.map((pair,i)=><div key={i} className="mb-5 space-y-2"><div lang="en"><Markdown content={pair.english}/></div><div data-translation lang={language} dir={['ar','fa','ur'].includes(language||'')?'rtl':'ltr'} className="rounded-lg bg-blue-50 p-3 text-slate-700"><Markdown content={pair.translation}/></div></div>):<><div lang="en"><Markdown content={paragraph.content}/></div>{pairs&&translationMode==='paragraph'&&<div data-translation lang={language} dir={['ar','fa','ur'].includes(language||'')?'rtl':'ltr'} className="mt-3 rounded-lg bg-blue-50 p-3 text-slate-700"><Markdown content={pairs.map(p=>p.translation).join(' ')}/></div>}</>}</div>{selection&&!onUseQuote&&<button className="min-h-11 rounded-lg border bg-slate-50 px-3 font-sans text-sm text-slate-700" onMouseDown={e=>e.preventDefault()} onClick={()=>{void navigator.clipboard.writeText(`“${selection}” — paragraph ${index+1}`).then(()=>setMessage('Quote copied')).catch(()=>setMessage('Could not copy. Please copy the selected words manually.'));}}>Copy quote + paragraph</button>}{selection&&onUseQuote&&<div className="flex flex-wrap gap-2">{(['question','observation','reply'] as const).map(destination=><button key={destination} className="min-h-11 rounded-lg border bg-blue-50 px-3 font-sans text-sm text-blue-800" onMouseDown={e=>e.preventDefault()} onClick={()=>{if(selection.length>3000){setMessage('Choose a passage of up to 3,000 characters.');return;}onUseQuote({quotation:selection,paragraph:index+1},destination);setMessage(`Passage ready for your ${destination}`);}}>Use in {destination==='question'?'Question':destination==='observation'?'Observation':'Reply'}</button>)}</div>}{message&&<p role="status" className="font-sans text-xs text-slate-500">{message}</p>}</section>;
}

export function TextPublicReaderPage() {
  const {textId=''}=useParams();
  return <PublicReaderSession key={textId} textId={textId}/>;
}
function PublicReaderSession({textId}:{textId:string}) {
  const [data,setData]=useState<PublicReading>(),[error,setError]=useState('');
  useEffect(()=>{let active=true;void publicReadingRequest<PublicReading>(textId).then(result=>{if(active)setData(result);}).catch(cause=>{if(active)setError(cause.message);});return()=>{active=false;};},[textId]);
  if(data)return <TextReaderPage publicReading={data}/>;
  return <div className="mx-auto max-w-xl space-y-4 p-6"><h1 className="text-2xl font-semibold">Shared reading</h1><p role={error?'alert':'status'}>{error||'Loading shared text…'}</p>{error&&<Link className="inline-block rounded-lg bg-blue-700 px-4 py-3 text-white" to="/login" state={{from:`/texts/${textId}`}}>Sign in to your class</Link>}</div>;
}
