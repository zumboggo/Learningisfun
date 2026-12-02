export const ENGLISH_CORNER_CLASS_ID='7e5810c3-dfac-4595-ba51-0e20e645e727';
export const ENGLISH_CORNER_EMAIL='david.hepting@cdischina.com';
// A transparent punctuation count, not a judgment of sentence or answer quality.
export function periodCount(text='') {return (text.match(/\./g)||[]).length;}
export const sentenceCount=periodCount;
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
export function trackingStatus({student,session,evidence,now=Date.now()}) {
 const deadline=Date.parse(session.deadline),past=now>=deadline;
 const submitted=evidence.filter(e=>e.userId===student.userId&&e.attempt.complete&&e.attempt.writing?.submitted).sort((a,b)=>a.at.localeCompare(b.at));
 const latest=submitted.at(-1),count=periodCount(latest?.attempt.writing.text||'');
 const base={periodCount:count};
 if(student.override==='excused')return {...base,status:'Excused',needsAnother:false,reason:student.note||'Excused by teacher'};
 if(student.override==='complete')return {...base,status:'Accepted by teacher',needsAnother:false,reason:student.note||'Teacher approved the answer'};
 if(student.override==='revise')return {...base,status:'Needs work',needsAnother:past,reason:student.note||'Your teacher asked you to improve this answer.'};
 const enough=submitted.filter(e=>periodCount(e.attempt.writing.text)>=student.minSentences);
 const onTime=enough.find(e=>Date.parse(e.at)<deadline),ready=onTime||enough[0];
 if(ready)return {...base,status:onTime?'Ready for review':'Ready for review · late',needsAnother:!onTime&&past,completedAt:ready.at,reason:`${periodCount(ready.attempt.writing.text)} periods counted${onTime?' before the deadline':' after the deadline'}. Your teacher will check the answer.`};
 return {...base,status:latest?'Below period target':past?'Not submitted by deadline':'In progress',needsAnother:past,reason:latest?`${count} of ${student.minSentences} periods counted. Your teacher can accept the answer.`:'Finish the episode and submit your final answer.'};
}
