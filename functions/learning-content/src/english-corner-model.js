export const ENGLISH_CORNER_CLASS_ID='7e5810c3-dfac-4595-ba51-0e20e645e727';
export const ENGLISH_CORNER_EMAIL='david.hepting@cdischina.com';
export function sentenceCount(text='') {
 // Segment abbreviations and ellipses without treating punctuation as sentences.
 return [...new Intl.Segmenter('en',{granularity:'sentence'}).segment(text.trim())]
  .filter(({segment})=>(segment.match(/[A-Za-z]+(?:['’][A-Za-z]+)?/g)||[]).length>=2).length;
}
export function nextWednesday(now=new Date()) {
 const local=new Date(now.getTime()+8*3600000);
 local.setUTCDate(local.getUTCDate()+(3-local.getUTCDay()+7)%7);
 return local.toISOString().slice(0,10);
}
export function deadlineFor(date) {
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Choose a Wednesday deadline.');
 const d=new Date(date+'T00:00:00Z');
 if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==date||d.getUTCDay()!==3)throw Error('Choose a Wednesday deadline.');
 // Exclusive boundary: Thursday 00:00 China time.
 return new Date(Date.parse(date+'T16:00:00Z')).toISOString();
}
export function chinaDate(instant) {return new Date(Date.parse(instant)+8*3600000).toISOString().slice(0,10);}
export function formatTrackingDeadline(deadline,dueDate) {
 return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',weekday:'short',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(deadline||deadlineFor(dueDate)))+' (China time)';
}
// Wednesday report IDs remain compatible with the cloud gateway's existing receipts.
export function reportAtFor(reportDate) {return new Date(Date.parse(deadlineFor(reportDate))+6.5*3600000).toISOString();}
export function reportDateForDeadline(deadline) {
 const timestamp=Date.parse(deadline);if(!Number.isFinite(timestamp))throw Error('Invalid tracking deadline.');
 const local=new Date(timestamp+8*3600000);local.setUTCHours(0,0,0,0);local.setUTCDate(local.getUTCDate()+(4-local.getUTCDay()+7)%7);
 if(local.getTime()-8*3600000+6.5*3600000<=timestamp)local.setUTCDate(local.getUTCDate()+7);
 local.setUTCDate(local.getUTCDate()-1);return local.toISOString().slice(0,10);
}
export function latestReportDate(now=new Date()) {
 const local=new Date(now.getTime()+8*3600000);local.setUTCDate(local.getUTCDate()-(local.getUTCDay()-3+7)%7);
 if(now.getTime()<Date.parse(reportAtFor(local.toISOString().slice(0,10))))local.setUTCDate(local.getUTCDate()-7);
 return local.toISOString().slice(0,10);
}
// Legacy starts have no version fields: animatedAssign freezes their assignment
// version after the first saved attempt. New records additionally pin the version.
export function attemptMatchesAssignment(attempt,assignmentId,assignment) {
 return attempt.type==='animated-attempt'&&!attempt.preview&&attempt.assignmentId===assignmentId
  &&(!attempt.versionId||!assignment.versionId||attempt.versionId===assignment.versionId)
  &&(!attempt.fileId||attempt.fileId===assignment.fileId)
  &&(attempt.version===undefined||assignment.version===undefined||attempt.version===assignment.version);
}
export function trackingStatus({student,session,evidence,checks,now=Date.now()}) {
 const deadline=Date.parse(session.deadline),past=now>=deadline;
 if(student.override==='excused')return {status:'Excused',needsAnother:false,reason:student.note||'Excused by teacher'};
 if(student.override==='complete')return {status:'Accepted by teacher',needsAnother:false,reason:student.note||'Teacher override'};
 const submitted=evidence.filter(e=>e.userId===student.userId&&e.attempt.complete&&e.attempt.writing?.submitted).sort((a,b)=>a.at.localeCompare(b.at));
 const passing=submitted.filter(e=>checks[e.checkKey]?.verdict==='pass');
 const onTime=passing.find(e=>Date.parse(e.at)<deadline);
 if(onTime)return {status:'Completed on time',needsAnother:false,completedAt:onTime.at,reason:checks[onTime.checkKey].reason};
 const late=passing[0];
 const before=submitted.filter(e=>Date.parse(e.at)<deadline);
 const uncertain=before.some(e=>!checks[e.checkKey]||checks[e.checkKey].verdict==='review');
 if(uncertain)return {status:late?'Needs review · completed late':'Needs teacher review',needsAnother:false,completedAt:late?.at,reason:'An on-time answer needs teacher review before deciding on another English Corner.'};
 if(late)return {status:'Completed late',needsAnother:true,completedAt:late.at,reason:'The requirement was met after the assigned deadline.'};
 const last=(past?before:submitted).at(-1);
 const reason=last?checks[last.checkKey]?.reason||'Answer check pending.':'Finish the episode (including its quiz, if present) and submit the final answer.';
 return {status:last?'Answer needs attention':past?'Not completed by deadline':'In progress',needsAnother:past,reason};
}
