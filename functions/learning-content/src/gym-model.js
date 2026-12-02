import {createHash} from 'node:crypto';
import {targets} from './gym-content.js';
export const evidenceKey=a=>createHash('sha256').update([a.passage,a.prompt].map(s=>String(s||'').normalize('NFKC').replace(/\s+/g,' ').trim()).join('\n')).digest('hex');
export const DAY=86400000;
export function weekOf(now=Date.now()){
 const local=new Date(now+8*3600000),day=(local.getUTCDay()+6)%7;
 local.setUTCDate(local.getUTCDate()-day);return local.toISOString().slice(0,10);
}
export function availableSessions(now=Date.now()){const day=(new Date(now+8*3600000).getUTCDay()+6)%7;return day<2?1:day<4?2:3;}
export function summarize(attempts,now=Date.now()){
 return targets.map(t=>{
  const rows=attempts.filter(a=>a.target===t.id&&a.assessment).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
  const independent=rows.filter(a=>a.assessment.verdict==='demonstrated'&&!a.support),success=rows.filter(a=>a.assessment.verdict==='demonstrated');
  const unique=[...new Map(independent.map(a=>[a.evidenceKey||a.activityId,a])).values()],dates=new Set(unique.map(a=>a.createdAt.slice(0,10)));
  const first=unique[0],last=rows.at(-1),latestIndependent=independent.at(-1);
  const delayed=!!first&&unique.some(a=>Date.parse(a.createdAt)-Date.parse(first.createdAt)>=7*DAY);
  const transfer=new Set(unique.map(a=>a.genre)).size>1;
  const strong=unique.length>=3&&dates.size>=2&&delayed&&transfer;
  const recent=rows.slice(-3),difficult=recent.filter(a=>a.assessment.verdict==='needs-practice').length>=2;
  const interval=strong?28:delayed?14:7;
  const dueAt=last?(last.assessment.verdict==='needs-practice'?Date.parse(last.createdAt)+2*DAY:Date.parse(latestIndependent?.createdAt||last.createdAt)+interval*DAY):0;
  return {...t,status:strong?'Demonstrated across contexts and time':delayed?'Demonstrated again after a delay':independent.length?'Demonstrated independently':success.length?'Demonstrated with support':'Not enough evidence',demonstrations:unique.length,delayed,transfer,difficult,dueAt,overdue:dueAt>0&&dueAt<=now,evidenceIds:rows.slice(-6).map(a=>a.id),lastAt:last?.createdAt||null};
 });
}
export function selectActivities(bank,attempts,priorities,now=Date.now()){
 const summaries=summarize(attempts,now),seen=new Set(attempts.flatMap(a=>[a.activityId,a.evidenceKey].filter(Boolean))),recentSources=new Set(attempts.slice(-4).map(a=>a.title));
 const ranked=[...summaries].filter(s=>priorities.includes(s.id)).sort((a,b)=>(Number(b.overdue)-Number(a.overdue))||(Number(b.difficult)-Number(a.difficult))||((a.demonstrations)-(b.demonstrations))||priorities.indexOf(a.id)-priorities.indexOf(b.id));
 const selected=[];
 for(const s of ranked){
  const options=bank.filter(a=>a.target===s.id&&!seen.has(a.id)&&!seen.has(evidenceKey(a))&&!selected.some(x=>x.activity.title===a.title));
  options.sort((a,b)=>Number(recentSources.has(a.title))-Number(recentSources.has(b.title))||a.id.localeCompare(b.id));
  if(options[0])selected.push({activity:options[0],reason:s.overdue?'Time to revisit this skill after a delay.':s.difficult?'A fresh example will help address a recurring difficulty.':'Build independent evidence for this class standard.',teachFirst:s.difficult});
  if(selected.length===2)break;
 }
 return selected;
}
export function parseAssessment(raw,activity,response){
 let result;try{result=JSON.parse(raw);}catch{throw Error('Assessment was unreadable');}
 if(!['demonstrated','needs-practice','uncertain'].includes(result.verdict)||!Array.isArray(result.criteria)||result.criteria.length!==activity.criteria.length||!result.criteria.every(x=>x&&['met','not-yet','uncertain'].includes(x.result)&&typeof x.evidence==='string'&&x.evidence.length<=500)||typeof result.feedback!=='string'||!result.feedback.trim())throw Error('Assessment was incomplete');
 // Evidence quotations must actually occur in the learner response. Unsupported assessments stay uncertain.
 const grounded=result.criteria.every(x=>x.result!=='met'||x.evidence.trim()&&response.includes(x.evidence));
 const verdict=result.verdict==='uncertain'||(result.verdict==='needs-practice'&&result.criteria.every(x=>x.result==='met'))||!grounded||result.criteria.some(x=>x.result==='uncertain')?'uncertain':result.criteria.every(x=>x.result==='met')?'demonstrated':'needs-practice';
 return {verdict,criteria:result.criteria,feedback:result.feedback.slice(0,1500)};
}
export function recommendations(summaries){
 return targets.map(t=>{const rows=summaries.map(s=>s.find(x=>x.id===t.id)).filter(Boolean),count=rows.filter(x=>x.difficult).length;return {target:t.id,label:t.label,count,total:rows.length,text:`Model ${t.label.toLowerCase()} with a contrasting example.`};}).filter(x=>x.count>=3).sort((a,b)=>b.count-a.count).slice(0,3);
}
