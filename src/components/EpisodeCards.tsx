import {EnglishCornerTracking} from './EnglishCornerTracking';
import {ENGLISH_CORNER_CLASS_ID} from '../../functions/learning-content/src/english-corner-model.js';
import {STONE_CLASS_ID} from '@/services/stone.service';
import {animatedCall} from '@/services/animated-stories';
import { useState } from 'react';
import { WeeklyMaterialRow } from './classes/WeeklyMaterialRow';
const thumbnailAssets = import.meta.glob<string>('../assets/episode-thumbnails/*.webp', { eager: true, query: '?url', import: 'default' });
import EpisodePublicSharing from '@/components/animated/EpisodePublicSharing';
import type {ReactNode} from 'react';
import {EpisodeTopicBank,type TopicEntry} from './EpisodeTopicBank';
import {episodeTopic} from '../../functions/learning-content/src/episode-topics.js';
import {invalidateAnimatedLibrary,useAnimatedLibrary} from '@/services/use-animated-library';
import {GameLaunchLink} from '@/components/GameLaunchLink';
import {useLiveQuery} from 'dexie-react-hooks';
import {assignedEpisodes} from '../../functions/learning-content/src/episode-catalog.js';
import {attemptsFor} from '@/services/episodes.service';
export function EpisodeCards({classId,userId,preview=false,week,groupByTopic=false,extra,compact=false}:{classId:string;userId:string;preview?:boolean;week?:string;groupByTopic?:boolean;extra?:ReactNode;compact?:boolean}){
 const native=useAnimatedLibrary(userId)?.assignments.filter((a:any)=>a.classId===classId&&(!week||episodeWeek(a.date)===week))||[];
 const rows=useLiveQuery(()=>attemptsFor(userId,classId),[userId,classId],[]);

 const catalog=assignedEpisodes(classId,preview).filter(e=>!week||e.assignedDate&&episodeWeek(e.assignedDate)===week);
 if(!catalog.length&&!native.length&&!extra)return null;
 const nativeCards=native.map((a:any)=>{const meta=episodeTopic(a);return {id:a.assignmentId,...meta,content:<article className="h-full rounded-xl border border-orange-200 p-4"><p className="text-sm text-orange-900">{meta.chapter||"Game episode"}</p><GameLaunchLink className="mt-2 block rounded-lg bg-orange-900 px-4 py-3 font-semibold text-white" to={"/game/play/"+a.assignmentId}>{a.title}</GameLaunchLink><p className="mt-3 text-sm">{preview?"Teacher preview":a.completed&&a.assessmentMode==='none'?"Story complete":a.best==null?"No completed attempt yet":`Highest score: ${a.best}/100`}</p>{preview&&classId===ENGLISH_CORNER_CLASS_ID&&<EnglishCornerTracking assignmentId={a.assignmentId} title={a.title}/>}{preview&&a.versionId&&<EpisodePublicSharing versionId={a.versionId}/>}</article>};});
 const legacyCards:TopicEntry[]=catalog.map(e=>{const attempts=rows.filter(a=>a.episode===e.id&&a.version===e.version&&a.status==='complete'&&!a.preview);const scores:number[]=attempts.map(a=>a.score).filter((n):n is number=>typeof n==='number');return {id:e.assignmentId,...episodeTopic(e),content:<article className="rounded-xl border border-orange-200 p-4"><GameLaunchLink className="block rounded-lg bg-orange-900 px-4 py-3 font-semibold text-white" to={`/classes/${classId}/episodes/${e.id}`}>{e.title}</GameLaunchLink><p className="mt-3 text-sm">{e.description}</p><p className="mt-3 text-sm">{preview?"Teacher preview · excluded from rankings":scores.length?`Your highest score: ${Math.max(...scores)}/100`:attempts.length?"Story complete · open to review":"No completed attempt yet"}</p></article>};});
 if(groupByTopic)return <EpisodeTopicBank entries={[...(extra?[{id:"teaching-stone",topic:"The Teaching Stone",order:0,content:extra}]:[]),...nativeCards,...legacyCards]}/>;
 if(compact){
  const cards = [
   ...native.map((a:any)=>({key:a.assignmentId,id:a.id,title:a.title,date:a.date,to:'/game/play/'+a.assignmentId,versionId:a.versionId,notebookAssigned:a.notebookAssigned===true, animated:true,status:a.completed&&a.assessmentMode==='none'?'Story complete':a.best==null?'Not started':`Highest score: ${a.best}/100`})),
   ...catalog.map(e=>{const completed=rows.filter(a=>a.episode===e.id&&a.version===e.version&&a.status==='complete'&&!a.preview);const scores=completed.map(a=>a.score).filter((n):n is number=>typeof n==='number');return {key:e.assignmentId,id:e.id,title:e.title,date:e.assignedDate||'',to:`/classes/${classId}/episodes/${e.id}`,versionId:undefined,notebookAssigned:false,animated:false,status:scores.length?`Highest score: ${Math.max(...scores)}/100`:completed.length?'Story complete':'Not started'};})
  ].sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title));
  return <WeeklyMaterialRow title="Episodes" count={cards.length} color="orange" columns={3}>{cards.map(card=><article className="weekly-episode" key={card.key}>
   <EpisodeThumbnail id={card.id}/>
   <div className="weekly-episode-copy"><p className="weekly-episode-date">{card.date?new Date(card.date+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}):'Game episode'}</p><h4 className="weekly-episode-title">{card.title}</h4><GameLaunchLink aria-label={`${preview ? 'Preview' : 'Play / replay'} ${card.title}`} className="weekly-episode-launch" to={card.to}><span aria-hidden="true">▶</span>{preview?'Preview':'Play / replay'}<span className="sr-only"> {card.title}</span></GameLaunchLink>{!preview&&<p className="weekly-episode-status">{card.status}</p>}</div>
   {card.animated&&classId===STONE_CLASS_ID&&(preview
     ? <NotebookAssignmentButton assignmentId={card.key} assigned={card.notebookAssigned} userId={userId}/>
     : card.notebookAssigned&&<GameLaunchLink aria-label={`Open notebook questions for ${card.title}`} title="Notebook Questions" className="self-start rounded-md border border-orange-300 px-2 py-1 font-semibold text-orange-950" to={card.to+'?notebook=1'}>Q</GameLaunchLink>)}
   {preview&&card.animated&&classId===ENGLISH_CORNER_CLASS_ID&&<EnglishCornerTracking assignmentId={card.key} title={card.title}/>}
   {preview&&card.versionId&&<details className="weekly-episode-menu"><summary aria-label={`Sharing options for ${card.title}`}>⋮</summary><div><EpisodePublicSharing versionId={card.versionId}/></div></details>}
  </article>)}</WeeklyMaterialRow>;
 }
 return <section className="space-y-3" aria-label="Game episodes">{native.map((a:any)=><article key={a.assignmentId} className="rounded-xl border border-orange-300 bg-orange-50 p-5"><p>Game episode · {a.date}</p><h2 className="text-xl font-bold">{a.title}</h2><p>{a.assessmentMode==='none'?'Story-only episode · unlimited replays':'Four knowledge questions · unlimited replays'}</p>{!preview&&<p>{a.completed&&a.assessmentMode==='none'?"Story complete":a.best==null?"No completed attempt yet":`Highest score: ${a.best}/100`}</p>}<GameLaunchLink className="inline-block py-3 underline" to={"/game/play/"+a.assignmentId}>{preview?"Preview":"Play / replay"}</GameLaunchLink>{preview&&classId===ENGLISH_CORNER_CLASS_ID&&<EnglishCornerTracking assignmentId={a.assignmentId} title={a.title}/>}{preview&&a.versionId&&<EpisodePublicSharing versionId={a.versionId}/>}</article>)}{catalog.map(e=>{const attempts=rows.filter(a=>a.episode===e.id&&a.version===e.version&&a.status==='complete'&&!a.preview);const scores:number[]=attempts.map(a=>a.score).filter((n):n is number=>typeof n==='number');return <article key={e.assignmentId} className="rounded-xl border border-orange-300 bg-orange-50 p-5 text-orange-950"><p className="text-xs font-semibold uppercase">Game episode · {e.assignedDate}</p><h2 className="my-2 text-xl font-bold">{e.title}</h2><p>{e.description}</p><p className="mt-2 text-sm">{e.profile==='world-literature'?'Evidence · Interpretation · Language & Form · Connections · 25 points each':'Story choices · teacher-reviewed writing'}</p><p className="my-3 text-sm">{preview?'Teacher preview · excluded from rankings':scores.length?'Your highest score: '+Math.max(...scores)+'/100':attempts.length?'Story complete · open to review your work':'No completed attempt yet'}</p><GameLaunchLink className="inline-block rounded bg-orange-900 px-4 py-3 font-semibold text-white" to={`/classes/${classId}/episodes/${e.id}`}>{preview?'Preview episode':'Play / replay'}</GameLaunchLink></article>;})}</section>;
}
export function episodeWeek(date:string){const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10);}

function EpisodeThumbnail({id}:{id:string}) {
 const [failed,setFailed]=useState(false);
 const path=thumbnailAssets[`../assets/episode-thumbnails/${id}.webp`];
 return path&&!failed?<img className="weekly-episode-art" src={path} alt="" loading="lazy" width={64} height={64} onError={()=>setFailed(true)}/>:<span className="weekly-episode-art" aria-hidden="true">▶</span>;
}

function NotebookAssignmentButton({assignmentId,assigned,userId}:{assignmentId:string;assigned:boolean;userId:string}) {
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const label=assigned?'Unassign Notebook Questions':'Assign Notebook Questions';
 async function toggle() {
  setBusy(true);setError('');
  try {
   const result=await animatedCall('animatedSetNotebookAssignment',{assignmentId,assigned:!assigned});
   if(result?.notebookAssigned!==!assigned)throw Error('Assignment was not confirmed');
   invalidateAnimatedLibrary(userId);
  } catch {
   setError('Could not update notebook questions. Try again.');
  } finally {setBusy(false);}
 }
 return <div className="group/notebook relative self-start">
  <button type="button" aria-label={label} aria-pressed={assigned} disabled={busy} onClick={()=>void toggle()} className={`min-h-8 min-w-8 rounded-md border border-orange-300 font-semibold disabled:opacity-50 ${assigned?'bg-orange-800 text-white':'bg-white text-orange-950 hover:bg-orange-100'}`}>Q</button>
  <span aria-hidden="true" className="pointer-events-none absolute bottom-full right-0 z-20 mb-1 hidden whitespace-nowrap rounded bg-gray-950 px-2 py-1 text-xs text-white group-hover/notebook:block group-focus-within/notebook:block">{label}</span>
  {error&&<span role="alert" className="absolute right-0 top-full z-20 w-36 rounded border bg-white p-2 text-xs text-red-700">{error}</span>}
 </div>;
}
