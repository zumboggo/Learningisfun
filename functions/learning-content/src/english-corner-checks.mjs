import {test,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './english-corner-fixture.mjs';
import {sentenceCount,deadlineFor,nextWednesday,trackingStatus,reportDateForDeadline,latestReportDate,attemptMatchesAssignment,ENGLISH_CORNER_CLASS_ID as classId} from './english-corner-model.js';
import {studentEnglishCorner,runEnglishCornerSchedule,emailReport,englishCornerWeeklyReport} from './english-corner.js';
import {writeRecord} from './teacher-workspace.js';
const realNow=Date.now;
afterEach(()=>{Date.now=realNow;});
const deadline=deadlineFor('2026-12-02'),before='2026-12-02T15:59:59.999Z',late='2026-12-02T16:00:00.000Z';
const student={userId:'student',name:'Learner',minSentences:2};
const session={deadline,students:[student]};
const evidence=(at,key='answer')=>({userId:'student',at,checkKey:key,attempt:{complete:true,writing:{submitted:true,text:'I tried. She helped.'}}});
const status=(rows,checks={},extra={})=>trackingStatus({student,session,evidence:rows,checks,now:Date.parse('2026-12-02T22:30:00Z'),...extra});
test('China Wednesday deadlines span year boundaries and exclude midnight',()=>{assert.equal(deadline,'2026-12-02T16:00:00.000Z');assert.equal(nextWednesday(new Date('2026-12-30T16:01:00Z')),'2027-01-06');assert.throws(()=>deadlineFor('2026-12-03'));assert.throws(()=>deadlineFor('2026-02-30'));assert.equal(status([evidence(before)],{answer:{verdict:'pass'}}).status,'Ready for review');assert.equal(status([evidence(late)],{answer:{verdict:'pass'}}).status,'Ready for review · late');});
test('counts literal periods transparently, leaving quality to the teacher',()=>{assert.equal(sentenceCount('!!! ...'),3);assert.equal(sentenceCount('I tried. She helped.'),2);assert.equal(sentenceCount('I met Mr. Brown. He helped me.'),3);assert.equal(sentenceCount('Why? Yes!'),0);});
test('period targets flag review without using AI verdicts; short and late work stays visible',()=>{assert.equal(status([evidence(before)]).needsAnother,false);assert.equal(status([evidence(before)]).status,'Ready for review');assert.equal(status([evidence(before)],{answer:{verdict:'revise'}}).status,'Ready for review');assert.equal(status([evidence(late)]).needsAnother,true);assert.equal(status([]).needsAnother,true);assert.equal(status([],{}, {now:Date.parse(before)}).needsAnother,false);assert.equal(status([evidence(before),evidence(late)]).status,'Ready for review');assert.equal(status([],{}, {student:{...student,override:'revise'}}).status,'Needs work');});
test('excuses and teacher acceptance take precedence without changing timestamps',()=>{assert.equal(status([],{}, {student:{...student,override:'excused',note:'Absent'}}).status,'Excused');assert.equal(status([],{}, {student:{...student,override:'complete'}}).needsAnother,false);});
test('tracking is owner-only, roster-validated, revision-checked and deduplicated',async()=>{const h=harness();await assert.rejects(h.call({action:'englishCornerRead'},{userId:'other',profile:{role:'teacher'}}),/Only the English/);await assert.rejects(h.call({action:'englishCornerRead'},{userId:'student',profile:{role:'student'}}),/Only the English/);await assert.rejects(h.save([{...student,userId:'outsider'}]),/current students/);await assert.rejects(h.save([{...student,minSentences:3}]),/two- or four/);await assert.rejects(h.save([student,student]),/different students/);await assert.rejects(h.save([student],{dueDate:'2026-12-03'}),/Wednesday/);const r=await h.save();assert.equal(r.sessions.length,1);await assert.rejects(h.save(),/changed elsewhere/);const again=await h.save([{...student,minSentences:4}],{revision:1});assert.equal(again.sessions.length,1);assert.equal(again.sessions[0].students[0].minSentences,4);});
test('student projection excludes roster and other student answers; past requirements cannot be edited',async()=>{const h=harness();await h.save([student,{userId:'other',name:'Other',minSentences:4}]);await h.complete();const result=await studentEnglishCorner(h.args,'assignment','student');assert.equal(result.minSentences,2);assert.equal(result.status,'Ready for review');assert.equal(result.students,undefined);assert.equal(JSON.stringify(result).includes('Other'),false);Date.now=()=>Date.parse(late);await assert.rejects(h.save([student],{revision:1}),/before the deadline/);const reviewed=await h.call({action:'englishCornerReview',dueDate:'2026-12-02',revision:1,studentId:'other',override:'excused',note:'Absent'});assert.equal(reviewed.sessions[0].students[1].status,'Excused');});
test('weekly export includes every tracked student, preserves deadline and omits raw writing',async()=>{const h=harness();await h.save([student,{userId:'other',minSentences:4}]);await h.complete();Date.now=()=>Date.parse('2026-12-02T22:30:00Z');const r=await englishCornerWeeklyReport(h.args,'2026-12-02');assert.equal(r.trackedStudents,2);assert.match(r.text,/https:\/\/zumboggo.github.io\/Learningisfun\/#\/game\/play\/assignment/);assert.match(r.text,/Learner · 2\/2 periods · Ready for review/);assert.match(r.text,/Other learner · 0\/4 periods · Not submitted by deadline/);assert.equal(JSON.stringify(r).includes('I wanted to help.'),false);});
test('all-complete classes still get a report and late completions remain visible',async()=>{const h=harness();await h.save();await h.complete(late);Date.now=()=>Date.parse('2026-12-02T22:30:00Z');const r=await englishCornerWeeklyReport(h.args,'2026-12-02');assert.match(r.text,/Ready for review · late · NEEDS ANOTHER/);assert.match(emailReport([{dueDate:'2026-12-02',title:'All done',assignmentId:'a',students:[{...student,status:'Ready for review',reason:'Done'}]}]),/Ready for review/);});
test('empty roster is reported explicitly; early and failed reads never become a false all-clear',async()=>{const h=harness();await assert.rejects(englishCornerWeeklyReport(h.args,'2026-12-02'),/has not closed/);Date.now=()=>Date.parse('2026-12-02T22:30:00Z');const r=await englishCornerWeeklyReport(h.args,'2026-12-02');assert.equal(r.trackedStudents,0);assert.match(r.text,/No tracked student deadlines/);await assert.rejects(englishCornerWeeklyReport({...h.args,db:{getDocument:async()=>{throw Error('Database unavailable');}}},'2026-12-02'),/Database unavailable/);});
test('scheduled assessment heartbeat preserves independent automation delivery state',async()=>{const h=harness();await writeRecord(h.args.db,'db','teacher','ec-delivery',{ready:true,status:'Email sent',automationId:'saved-id'},0);await runEnglishCornerSchedule(h.args);const r=await h.call({action:'englishCornerRead'});assert.equal(r.delivery.status,'Email sent');assert.ok(r.delivery.lastCheckedAt);});

const requestId='12345678-1234-1234-1234-123456789abc';
const startStudent=(h,id='student',extra={})=>h.put('episode_records','start-'+id+JSON.stringify(extra),{classId,userId:id,kind:'aa-start',dataJson:JSON.stringify({type:'animated-attempt',assignmentId:'assignment',revision:0,steps:[],...extra})});
const assign=async(h,preview,extra={})=>h.call({action:'englishCornerAssignStarted',requestId,previewToken:preview.previewToken,students:preview.students.map(s=>({userId:s.userId,minSentences:4})),...extra});
test('starter preview uses synced exact-episode starts, current membership, deduplication and saved tracking',async()=>{
 const h=harness();startStudent(h);startStudent(h,'student',{revision:1});startStudent(h,'other',{preview:true});startStudent(h,'other',{assignmentId:'elsewhere'});startStudent(h,'other',{fileId:'wrong'});startStudent(h,'outsider');
 let p=await h.call({action:'englishCornerPreviewStarted'});assert.equal(p.eligibleCount,1);assert.equal(p.startedCount,1);assert.equal(p.students[0].userId,'student');
 await h.save();p=await h.call({action:'englishCornerPreviewStarted'});assert.equal(p.eligibleCount,0);assert.equal(p.alreadyTrackedCount,1);
 startStudent(h,'other');h.rows.get('class_members:o').expiresAt='2026-12-01T00:00:00Z';p=await h.call({action:'englishCornerPreviewStarted'});assert.equal(p.startedCount,1);
});
test('rolling confirmation sets one server-clock deadline, retries safely and preserves prior passing evidence',async()=>{
 const h=harness();startStudent(h);startStudent(h,'other');await h.complete('2026-12-02T03:00:00Z',4);for(const row of h.rows.values())if(row.kind==='aa-play'){const a=JSON.parse(row.dataJson);a.writing.text='I tried. She helped. We learned. I changed.';row.dataJson=JSON.stringify(a);}
 const p=await h.call({action:'englishCornerPreviewStarted'});Date.now=()=>Date.parse('2026-12-02T05:15:00Z');
 const r=await assign(h,p,{deadline:'2099-01-01',students:[{userId:'student',minSentences:4},{userId:'other',minSentences:2}]});
 const s=r.sessions[0];assert.equal(s.deadline,'2026-12-03T05:15:00.000Z');assert.equal(s.students.find(s=>s.userId==='student').status,'Ready for review');assert.equal(s.students.find(s=>s.userId==='other').needsAnother,false);
 Date.now=()=>Date.parse('2026-12-02T06:00:00Z');const again=await assign(h,p,{students:[{userId:'other',minSentences:2},{userId:'student',minSentences:4}]});assert.equal(again.sessions.length,1);assert.equal(again.sessions[0].deadline,s.deadline);assert.equal(again.sessions[0].revision,1);
 await assert.rejects(assign(h,p),/already used/);await assert.rejects(assign(h,p,{requestId:'22345678-1234-1234-1234-123456789abc'}),/changed/);
 await assert.rejects(h.save(),/existing deadline/);
 const projection=await studentEnglishCorner(h.args,'assignment','other');assert.equal(projection.deadline,s.deadline);assert.equal(projection.mode,'rolling24');assert.equal(projection.minSentences,2);
 const reviewed=await h.call({action:'englishCornerReview',sessionKey:r.savedSessionKey,revision:1,studentId:'other',override:'excused',note:'Absent'});assert.equal(reviewed.sessions[0].students.find(s=>s.userId==='other').status,'Excused');assert.equal(reviewed.sessions[0].deadline,s.deadline);
});
test('stale previews and arbitrary populations cannot silently bulk assign',async()=>{
 const h=harness();startStudent(h);const p=await h.call({action:'englishCornerPreviewStarted'});
 await assert.rejects(assign(h,p,{students:[{userId:'other',minSentences:4}]}),/exactly/);
 await assert.rejects(assign(h,p,{students:[{userId:'student',minSentences:5}]}),/two- or four/);
 startStudent(h,'other');await assert.rejects(assign(h,p),/changed/);assert.equal((await h.call({action:'englishCornerRead'})).sessions.length,0);
});
test('legacy five-sentence tracking is preserved, and new version-pinned evidence matches legacy sessions',async()=>{
 const h=harness();await h.save();const row=[...h.rows.values()].find(r=>r.kind==='english-corner:assignment:2026-12-02');const old=JSON.parse(row.dataJson);old.students[0].minSentences=5;row.dataJson=JSON.stringify(old);
 const r=await h.save([{...student,minSentences:5}],{revision:1});assert.equal(r.sessions[0].students[0].minSentences,5);
 assert.equal(attemptMatchesAssignment({type:'animated-attempt',assignmentId:'assignment',versionId:'v1',fileId:'file'},'assignment',old),true);
 assert.equal(attemptMatchesAssignment({type:'animated-attempt',assignmentId:'assignment',versionId:'v2',fileId:'file'},'assignment',{...old,versionId:'v1'}),false);
 await assert.rejects(h.save([{userId:'other',minSentences:5}],{revision:2}),/two- or four/);
});
test('weekly windows cover every elapsed cutoff once, including exact 06:30 and year boundaries',async()=>{
 assert.equal(reportDateForDeadline('2026-12-02T16:00:00Z'),'2026-12-02');assert.equal(reportDateForDeadline('2026-12-02T22:29:59.999Z'),'2026-12-02');assert.equal(reportDateForDeadline('2026-12-02T22:30:00Z'),'2026-12-09');assert.equal(reportDateForDeadline('2026-12-04T05:00:00Z'),'2026-12-09');assert.equal(reportDateForDeadline('2026-12-30T22:30:00Z'),'2027-01-06');
 assert.equal(latestReportDate(new Date('2026-12-02T22:29:59Z')),'2026-11-25');assert.equal(latestReportDate(new Date('2026-12-02T22:30:00Z')),'2026-12-02');
 const h=harness();await h.save();const base=(await h.call({action:'englishCornerRead'})).sessions[0];
 for(const [id,deadline] of [['equal','2026-12-02T22:30:00Z'],['friday','2026-12-04T05:00:00Z']])await writeRecord(h.args.db,'db','teacher','english-corner:assignment:'+id,{...base,key:undefined,mode:'rolling24',deadline,dueDate:deadline.slice(0,10)},0);
 Date.now=()=>Date.parse('2026-12-02T22:30:00Z');const first=await englishCornerWeeklyReport(h.args,'2026-12-02');assert.equal(first.sessions.length,1);
 Date.now=()=>Date.parse('2026-12-09T22:30:00Z');const second=await englishCornerWeeklyReport(h.args,'2026-12-09');assert.equal(second.sessions.length,2);assert.equal(second.windowStart,first.windowEnd);assert.equal(second.sessions.some(s=>first.sessions.some(p=>p.trackingKey===s.trackingKey)),false);
});

test('starter operations reject nonowners and unreleased or archived episodes',async()=>{
 const h=harness();startStudent(h);
 await assert.rejects(h.call({action:'englishCornerPreviewStarted'},{userId:'student',profile:{role:'student'}}),/Only the English/);
 const row=h.rows.get('episode_records:assignment'),a=JSON.parse(row.dataJson);row.dataJson=JSON.stringify({...a,releaseAt:'2099-01-01T00:00:00Z'});await assert.rejects(h.call({action:'englishCornerPreviewStarted'}),/active, released/);
 row.dataJson=JSON.stringify(a);const p=await h.call({action:'englishCornerPreviewStarted'});row.dataJson=JSON.stringify({...a,archived:true});await assert.rejects(assign(h,p),/active, released/);
});

test('opening tracking reads no episode package or AI checks and shares evidence scans',async()=>{
 const h=harness();await h.save();await h.complete();const original=h.args.db.getDocument;let checks=0,scans=0;
 h.args.storage.getFileDownload=async()=>{throw Error('Tracking read must not download the episode');};
 h.args.db.getDocument=async(...args)=>{const row=await original(...args);if(row.kind?.startsWith('ec-check:'))checks++;return row;};
 const list=h.args.db.listDocuments;h.args.db.listDocuments=async(...args)=>{if(args[1]==='episode_records')scans++;return list(...args);};
 const r=await h.call({action:'englishCornerRead'});assert.equal(r.sessions[0].students[0].periodCount,2);assert.equal(checks,0);assert.equal(scans,1);
});
