import {fsrs,createEmptyCard,Rating, type Card} from 'ts-fsrs';
export interface PilotItem {id:string;track:string;kind:string;skill:string;standard:string;variant:string;prompt:string;anchor:string;hint:string;criteria:string[];source?:{title?:string;format?:string;reviewedOn?:string;text:string;context:string;url:string;label:string}}
export interface PilotFeedback {verdict:'demonstrated'|'needs-practice'|'uncertain';feedback:string;criteria:{result:string;evidence:string}[]}
export interface PilotAttempt {id:string;itemId:string;track:string;variant:string;at:string;answer:string;rating:number;feedback:PilotFeedback;assessor:'ai'|'teacher';supported:boolean}
export interface PilotState {version:1;cards:Record<string,string>;attempts:PilotAttempt[];draft?:{itemId:string;answer:string;supported:boolean;requestId:string;feedback?:PilotFeedback;assessor?:'ai'|'teacher'}}
export const emptyPilot=():PilotState=>({version:1,cards:{},attempts:[]});
export const pilotKey=(userId:string,classId:string)=>`gym-pilot:v1:${userId}:${classId}`;
const scheduler=fsrs({request_retention:.9,maximum_interval:365,enable_short_term:true,learning_steps:['1m','5m'],relearning_steps:['1m','5m']});
export function pilotCard(json:string):Card {const c=JSON.parse(json);return {...c,due:new Date(c.due),last_review:c.last_review?new Date(c.last_review):undefined};}
export function readPilot(json?:string):PilotState {if(!json)return emptyPilot();const v=JSON.parse(json);if(v.version!==1||!v.cards||!Array.isArray(v.attempts))throw Error('Saved pilot data could not be read. It has been preserved.');for(const value of Object.values(v.cards)){const c=pilotCard(value as string);if(!Number.isFinite(c.due.getTime())||!Number.isFinite(c.stability)||!Number.isFinite(c.reps))throw Error('Saved schedule could not be read. It has been preserved.');}return v;}
export function choosePilot(bank:PilotItem[],state:PilotState,now=new Date(),recent:string[]=[]):{item:PilotItem;reason:string}|null {
 const tracks=[...new Set(bank.map(i=>i.track))];
 const prerequisites:Record<string,string[]>= {'rhetoric-context-versus-exigence':['rhetoric-context','rhetoric-exigence'],'rhetoric-message-versus-purpose':['rhetoric-message','rhetoric-purpose'],'rhetoric-audience-values':['rhetoric-audience']};
 const eligible=tracks.filter(t=>!recent.slice(-2).includes(t)&&(prerequisites[t]||[]).every(p=>state.attempts.some(a=>a.track===p&&a.feedback.verdict==='demonstrated')));
 const due=eligible.filter(t=>state.cards[t]&&pilotCard(state.cards[t]).due<=now).sort((a,b)=>pilotCard(state.cards[a]).due.getTime()-pilotCard(state.cards[b]).due.getTime());
 const fresh=eligible.filter(t=>!state.cards[t]);
 const comfortable=eligible.filter(t=>{const c=state.cards[t]&&pilotCard(state.cards[t]);return c&&c.scheduled_days>=1&&!!c.last_review&&now.getTime()-c.last_review.getTime()>86400000&&state.attempts.findLast(a=>a.track===t)?.rating!>=3;});
 const n=state.attempts.length;
 // Alternate new vocabulary and rhetoric; include occasional success retrieval without starving due cards.
 const newTrack=fresh.find(t=>t.startsWith(n%2?'vocab-':'rhetoric-'))||fresh[0];
 let track:string|undefined,reason:string;
 if(n%4===3&&comfortable.length){track=comfortable[0];reason='A chance to notice what is getting easier';}
 else if(n%6===5&&newTrack){track=newTrack;reason='A small new challenge';}
 else if(due.length){track=due[0];reason='Ready to revisit';}
 else {track=newTrack;reason='A small new challenge';}
 if(!track)return null;
 const variants=bank.filter(i=>i.track===track),last=state.attempts.findLast(a=>a.track===track);
 const rhetoric=state.attempts.filter(a=>a.track.startsWith('rhetoric-'));
 const recentSources=rhetoric.slice(-2).map(a=>a.variant);
 // Rotate across the entire history, not just the last example for this skill.
 // Avoid immediate source repetition; then prefer under-practiced and unseen sources.
 const rank=(i:PilotItem)=>[
  Number(i.variant===last?.variant),Number(recentSources.includes(i.variant)),
  state.attempts.filter(a=>a.track===track&&a.variant===i.variant).length,
  rhetoric.filter(a=>a.variant===i.variant).length,
  rhetoric.findLastIndex(a=>a.variant===i.variant),
 ];
 variants.sort((a,b)=>{const ra=rank(a),rb=rank(b);for(let j=0;j<ra.length;j++)if(ra[j]!==rb[j])return ra[j]-rb[j];return 0;});
 return {item:variants[0],reason};
}
export function recordPilot(state:PilotState,item:PilotItem,attempt:Omit<PilotAttempt,'track'|'variant'|'itemId'>):PilotState {
 if(state.attempts.some(a=>a.id===attempt.id))return state;
 const now=new Date(attempt.at),card=state.cards[item.track]?pilotCard(state.cards[item.track]):createEmptyCard(now);
 if(![1,2,3,4].includes(attempt.rating))throw Error('Choose a valid retrieval rating.');
 // Uncertainty leaves retention unchanged; supported retrieval cannot receive Good/Easy.
 if(attempt.feedback.verdict==='uncertain')return {...state,draft:undefined,attempts:[...state.attempts,{...attempt,rating:0,track:item.track,variant:item.variant,itemId:item.id}]};
 const rating=attempt.supported?Math.min(attempt.rating,Rating.Hard):attempt.feedback.verdict==='needs-practice'?Rating.Again:attempt.rating;
 const next=scheduler.repeat(card,now)[rating as Rating.Again|Rating.Hard|Rating.Good|Rating.Easy].card;
 return {...state,draft:undefined,cards:{...state.cards,[item.track]:JSON.stringify(next)},attempts:[...state.attempts,{...attempt,rating,track:item.track,variant:item.variant,itemId:item.id}]};
}
export function pilotEvidence(state:PilotState,track:string){
 const attempts=state.attempts.filter(a=>a.track===track),success=attempts.filter(a=>!a.supported&&a.assessor==='ai'&&a.feedback.verdict==='demonstrated'&&a.rating>=3);
 const days=new Set(success.map(a=>new Date(a.at).toLocaleDateString('en-CA'))).size,variants=new Set(success.map(a=>a.variant)).size;
 const milestone=days>=3&&(track.startsWith('vocab-')||variants>=2);
 const card=state.cards[track]?pilotCard(state.cards[track]):null;
 const status=attempts.at(-1)?.feedback.verdict==='uncertain'?'Awaiting review':!card?'Not started':attempts.at(-1)?.rating===1?'Needs another look':card.scheduled_days>=14?'Longer spacing':'Building';
 return {days,variants,milestone,status,card,attempts};
}
