import test from 'node:test';
import assert from 'node:assert/strict';
import {gymAction} from './knowledge-gym.js';
import {activities,targets} from './gym-content.js';
import {evidenceKey,weekOf,availableSessions,summarize,selectActivities,parseAssessment,DAY} from './gym-model.js';
import {writeRecord,readRecord} from './teacher-workspace.js';
import {monthKey} from './teacher-ai.js';
const classId='ap-lang',student={userId:'student',profile:{role:'student'},memberClassIds:new Set([classId])},teacher={userId:'teacher',profile:{role:'teacher'},memberClassIds:new Set()};
function fixture(t){
 const before=process.env.OPENROUTER_API_KEY;process.env.OPENROUTER_API_KEY='fixture';t.after(()=>{if(before===undefined)delete process.env.OPENROUTER_API_KEY;else process.env.OPENROUTER_API_KEY=before;});
 const rows=new Map(),txs=new Map();let n=0,requests=0,mode='good';
 const db={createTransaction:async()=>{const key='tx'+(++n);txs.set(key,structuredClone(rows));return {$id:key};},updateTransaction:async({transactionId,rollback})=>{if(rollback){rows.clear();for(const [k,v]of txs.get(transactionId))rows.set(k,v);}},getDocument:async(_,c,key)=>{const v=rows.get(c+':'+key);if(!v)throw Object.assign(Error('Missing'),{code:404});return structuredClone(v);},createDocument:async(_,c,key,value)=>{if(rows.has(c+':'+key))throw Object.assign(Error('Duplicate'),{code:409});rows.set(c+':'+key,{$id:key,...structuredClone(value)});},updateDocument:async(_,c,key,value)=>{rows.set(c+':'+key,{...rows.get(c+':'+key),...structuredClone(value)});},listDocuments:async(_,c,queries=[])=>{let result=[...rows.entries()].filter(([k])=>k.startsWith(c+':')).map(([,v])=>structuredClone(v));let limit=100,cursor;for(const str of queries){const q=JSON.parse(str);if(q.method==='equal')result=result.filter(r=>q.values.includes(r[q.attribute]));if(q.method==='startsWith')result=result.filter(r=>r[q.attribute]?.startsWith(q.values[0]));if(q.method==='orderAsc'||q.method==='orderDesc')result.sort((a,b)=>String(a[q.attribute]).localeCompare(String(b[q.attribute]))*(q.method==='orderAsc'?1:-1));if(q.method==='limit')limit=q.values[0];if(q.method==='cursorAfter')cursor=q.values[0];}if(cursor)result=result.slice(result.findIndex(r=>r.$id===cursor)+1);return {documents:result.slice(0,limit),total:result.length};}};
 rows.set('classes:'+classId,{$id:classId,teacherId:'teacher',courseName:'AP Language',name:'AP Lang',status:'active'});rows.set('class_members:m',{userId:'student',classId,role:'student'});rows.set('users:student',{$id:'student',name:'Learner'});
 t.mock.method(globalThis,'fetch',async(_,opts)=>{requests++;if(mode==='offline')throw Error('offline');const req=JSON.parse(opts.body);assert.equal(req.max_tokens,1200);const data=JSON.parse(req.messages[1].content);if(mode==='malformed')return {ok:true,json:async()=>({usage:{cost:.0006},choices:[{message:{content:'no json'}}]})};return {ok:true,json:async()=>({usage:{cost:.0006},choices:[{message:{content:JSON.stringify({verdict:'demonstrated',criteria:data.criteria.map(()=>({result:'met',evidence:data.response.slice(0,15)})),feedback:'Your evidence is specific. Explain its limits next.'})}}]})};});
 const act=(action,extra={},identity=student)=>gymAction({db,databaseId:'main',...identity,body:{action,classId,...extra}});
 async function enable(){await writeRecord(db,'main','teacher','gym-config:'+classId,{enabled:true,priorities:targets.map(t=>t.id),approved:Object.fromEntries(activities.map(a=>[a.id,1])),overrides:{}},0);}
 return {act,enable,db,rows,requests:()=>requests,setMode:v=>mode=v};
}
test('Shanghai calendar crosses year boundaries and opens three spaced sessions',()=>{assert.equal(weekOf(Date.parse('2027-01-01T01:00:00+08:00')),'2026-12-28');assert.equal(availableSessions(Date.parse('2026-12-07T12:00:00+08:00')),1);assert.equal(availableSessions(Date.parse('2026-12-09T12:00:00+08:00')),2);assert.equal(availableSessions(Date.parse('2026-12-11T12:00:00+08:00')),3);});
test('evidence requires distinct tasks, dates, delay, and genres; support never counts independent',()=>{const row=(n,day,support=false)=>({id:'r'+n,target:'claim',activityId:'a'+n,genre:n===2?'letter':'speech',createdAt:new Date(day*DAY).toISOString(),assessment:{verdict:'demonstrated'},support});let s=summarize([row(0,1),row(1,2),row(2,9)])[1];assert.match(s.status,/across contexts/);s=summarize([row(0,1,true),row(1,2,true),row(2,9,true)])[1];assert.equal(s.demonstrations,0);assert.equal(s.status,'Demonstrated with support');s=summarize([row(0,1),row(0,9),row(0,12)])[1];assert.equal(s.demonstrations,1);});
test('assessment requires grounded quotations and respects uncertainty',()=>{const a=activities[0],result={verdict:'uncertain',criteria:a.criteria.map(()=>({result:'met',evidence:'word'})),feedback:'Explain.'};assert.equal(parseAssessment(JSON.stringify(result),a,'word').verdict,'uncertain');result.verdict='demonstrated';assert.equal(parseAssessment(JSON.stringify(result),a,'other').verdict,'uncertain');assert.throws(()=>parseAssessment('{}',a,'word'));});
test('selection avoids seen activities and chooses overdue targets first',()=>{const attempts=[{id:'x',activityId:activities[1].id,target:'claim',title:activities[1].title,genre:'letter',createdAt:new Date(0).toISOString(),assessment:{verdict:'demonstrated'},support:false}];const selected=selectActivities(activities,attempts,targets.map(t=>t.id),20*DAY);assert.equal(selected[0].activity.target,'claim');assert.notEqual(selected[0].activity.id,attempts[0].activityId);assert.notEqual(selected[0].activity.title,selected[1].activity.title);});
test('disabled pilots, cross-class access, and student configuration are blocked',async t=>{const f=fixture(t);assert.equal((await f.act('gymLibrary')).items.length,1);await assert.rejects(f.act('gymStart'),/not enabled/);await assert.rejects(f.act('gymRead',{}, {...student,memberClassIds:new Set()}),/unavailable/);await assert.rejects(f.act('gymConfigure'),/teacher/);await assert.rejects(f.act('gymConfigure',{enabled:true,priorities:['situation'],revision:0},teacher),/Approve at least/);});
test('submissions are idempotent, hide anchors, track help, and teacher corrections supersede AI',async t=>{const f=fixture(t);await f.enable();await f.act('gymStart');let read=await f.act('gymRead');assert.equal(read.session.items[0].activity.anchor,undefined);assert.equal(read.session.items[0].activity.teach,'');await assert.rejects(f.act('gymSubmit',{index:1,response:'Skipping',submissionId:'valid-request-123'}),/preceding/);
 await f.act('gymHelp',{index:0});read=await f.act('gymRead');assert(read.session.items[0].support);assert(read.session.items[0].activity.teach);
 const response='This response cites evidence and explains a defensible claim.';await f.act('gymSubmit',{index:0,response,submissionId:'valid-request-123'});await f.act('gymSubmit',{index:0,response:'different',submissionId:'valid-request-123'});assert.equal(f.requests(),1);
 read=await f.act('gymRead');assert.equal(read.attempts[0].response,response);assert.equal(read.attempts[0].assessment.verdict,'demonstrated');
 let report=await f.act('gymReport',{},teacher),a=report.attempts[0];assert.equal(a.support,true);assert.equal(report.progress[0].summary.find(s=>s.id===a.target).demonstrations,0);
 await f.act('gymReview',{attemptId:a.id,expectedAssessmentId:a.assessmentId,verdict:'needs-practice',feedback:'Explain the relevance of this evidence.'},teacher);
 await assert.rejects(f.act('gymReview',{attemptId:a.id,expectedAssessmentId:a.assessmentId,verdict:'demonstrated',feedback:'Stale'},teacher),/changed/);
 report=await f.act('gymReport',{},teacher);assert.equal(report.attempts[0].assessment.verdict,'needs-practice');assert.equal([...f.rows.keys()].filter(k=>k.startsWith('gym_assessments:')).length,2);
 await f.act('gymAppeal',{attemptId:a.id,reason:'Please check my second sentence.'});assert.equal((await f.act('gymReport',{},teacher)).attempts[0].appeal,'Please check my second sentence.');
 await assert.rejects(f.act('gymAppeal',{attemptId:a.id,reason:'Steal'}, {...student,userId:'other'}),/unavailable/);
});
test('provider outage and malformed assessment preserve responses without proficiency or retry',async t=>{const f=fixture(t);await f.enable();await f.act('gymStart');f.setMode('offline');const r=await f.act('gymSubmit',{index:0,response:'A saved response',submissionId:'saved-request-123'});assert(r.warning);await f.act('gymSubmit',{index:0,response:'A saved response',submissionId:'saved-request-123'});assert.equal(f.requests(),1);let read=await f.act('gymRead');assert.equal(read.attempts[0].assessment,null);assert.equal(read.summary.every(s=>s.demonstrations===0),true);f.setMode('malformed');await f.act('gymSubmit',{index:1,response:'Another saved response',submissionId:'saved-request-456'});read=await f.act('gymRead');assert.equal(read.attempts[1].assessment,null);});
test('hard gym cap prevents a provider call and preserves pending work',async t=>{const f=fixture(t);await f.enable();await writeRecord(f.db,'main','teacher','gym-budget:'+monthKey(),{used:5,pending:0},0);await f.act('gymStart');const r=await f.act('gymSubmit',{index:0,response:'My response',submissionId:'budget-request-123'});assert(r.warning);assert.equal(f.requests(),0);assert.equal((await f.act('gymRead')).attempts[0].response,'My response');assert.equal((await readRecord(f.db,'main','teacher','gym-budget:'+monthKey())).value.used,5);});
test('withdrawing and replacing an activity preserves submitted history',async t=>{const f=fixture(t);await f.enable();await f.act('gymStart');let read=await f.act('gymRead'),old=read.session.items[0].activity;const config=await f.act('gymRead',{},teacher);await f.act('gymApprove',{activityId:old.id,approved:false,revision:config.revision},teacher);await assert.rejects(f.act('gymSubmit',{index:0,response:'withdrawn',submissionId:'withdraw-request-1'}),/withdrawn/);await f.act('gymReplace',{index:0});read=await f.act('gymRead');assert.notEqual(read.session.items[0].activity.id,old.id);assert.equal(read.session.items[0].withdrawn,false);});
test('teacher variants start unapproved and editing versions revokes approval without altering originals',async t=>{const f=fixture(t);await f.enable();const before=await f.act('gymRead',{},teacher),original=before.activities[0];await f.act('gymDuplicateActivity',{activityId:original.id,revision:before.revision},teacher);let read=await f.act('gymRead',{},teacher);assert.equal(read.activities.length,41);const variant=read.activities.at(-1);assert.notEqual(variant.id,original.id);assert.equal(read.config.approved[variant.id],undefined);await f.act('gymEditActivity',{activityId:original.id,revision:read.revision,activity:{...original,title:'Revised source',passage:'New source passage'}},teacher);read=await f.act('gymRead',{},teacher);assert.equal(read.activities[0].version,2);assert.equal(read.activities[0].title,'Revised source');assert.equal(read.config.approved[original.id],undefined);assert.equal(read.activities.at(-1).passage,original.passage);await assert.rejects(f.act('gymSourceRead',{textId:'unassigned'},teacher),/assigned/);await assert.rejects(f.act('gymSources'),/teacher/);});

test('identical variants cannot inflate distinct evidence or be approved unchanged',async t=>{const f=fixture(t);await f.enable();const read=await f.act('gymRead',{},teacher),a=read.activities[0];await f.act('gymDuplicateActivity',{activityId:a.id,revision:read.revision},teacher);const updated=await f.act('gymRead',{},teacher),variant=updated.activities.at(-1);await assert.rejects(f.act('gymApprove',{activityId:variant.id,approved:true,revision:updated.revision},teacher),/Change the passage or task/);const attempts=[0,1,2].map(n=>({id:'r'+n,activityId:'different-'+n,evidenceKey:evidenceKey(a),target:a.target,genre:n?'letter':'speech',createdAt:new Date(n*8*DAY).toISOString(),assessment:{verdict:'demonstrated'},support:false}));assert.equal(summarize(attempts)[0].demonstrations,1);assert(!selectActivities([variant],attempts,[a.target]).length);});

test('atomized preview is teacher-only and does not enable student practice',async t=>{const f=fixture(t);for(const action of ['gymPreviewBank','gymPreviewAssess'])await assert.rejects(()=>f.act(action),e=>e.code===403);const bank=await f.act('gymPreviewBank',{},teacher);assert.equal(bank.items.length,174);assert.equal((await readRecord(f.db,'main','teacher','gym-config:'+classId)).revision,0);assert.equal(f.requests(),0);});
test('preview feedback validates IDs, caches retries, and never writes learner evidence',async t=>{const f=fixture(t);await assert.rejects(()=>f.act('gymPreviewAssess',{itemId:'invented',response:'Answer',requestId:'one'},teacher));const input={itemId:'camera-exigence',response:'Criticism of filming kindness prompted the post.',requestId:'preview-one'};const result=await f.act('gymPreviewAssess',input,teacher);assert.equal(result.verdict,'demonstrated');assert.deepEqual(await f.act('gymPreviewAssess',input,teacher),result);assert.equal(f.requests(),1);assert.equal([...f.rows.keys()].some(k=>/^gym_(attempts|assessments|progress):/.test(k)),false);});
test('preview shares the hard Gym allowance and preserves provider errors',async t=>{const f=fixture(t);await writeRecord(f.db,'main','teacher','gym-budget:'+monthKey(),{used:5},0);await assert.rejects(()=>f.act('gymPreviewAssess',{itemId:'vocab-ethos',response:'Credibility.',requestId:'capped'},teacher),/monthly AI limit/);assert.equal(f.requests(),0);});

test('preview rejects fabricated evidence and preserves uncertainty',async()=>{const {pilotBank,validatePilotFeedback}=await import('./gym-pilot.js');const item=pilotBank[0],value={verdict:'uncertain',feedback:'Could use review.',criteria:[{result:'met',evidence:'trigger'}]};assert.equal(validatePilotFeedback(value,item,'A trigger').verdict,'uncertain');assert.throws(()=>validatePilotFeedback(value,item,'A purpose'));});
test('preview tolerates JSON fences and typographic quotation differences without fabricating evidence',async()=>{const {pilotBank,validatePilotFeedback}=await import('./gym-pilot.js');const value={verdict:'demonstrated',feedback:'Precise.',criteria:[{result:'met',evidence:"speaker's credibility"}]};const result=validatePilotFeedback('```json\n'+JSON.stringify(value)+'\n```',pilotBank[0],'The speaker’s credibility.');assert.equal(result.criteria[0].evidence,'speaker’s credibility');assert.throws(()=>validatePilotFeedback({...value,criteria:[null]},pilotBank[0],'answer'));});

test('expanded pilot has reviewed, short sources and varied coverage without changing original IDs',async()=>{
 const {pilotBank}=await import('./gym-pilot.js'),{extraPilotSources}=await import('./gym-pilot-sources.js');
 assert.equal(pilotBank.length,54);assert.equal(new Set(pilotBank.map(i=>i.id)).size,pilotBank.length);
 const rhetoric=pilotBank.filter(i=>i.kind==='rhetoric');assert.equal(new Set(rhetoric.map(i=>i.variant)).size,8);
 for(const track of new Set(rhetoric.map(i=>i.track)))assert.ok(rhetoric.filter(i=>i.track===track).length>=4);
 for(const {id,source,tasks} of extraPilotSources){assert.equal(source.reviewedOn,'2026-12-04');assert.match(source.url,/^https:\/\//);assert.ok(!source.text.includes('\n'));assert.ok(source.text.split(/\s+/).length<=60);if(id!=='reddit-wings')assert.ok(source.text.split(/\s+/).length<=25);assert.ok(tasks.every(([skill,anchor])=>skill&&anchor.length>40));}
 for(const id of ['camera-exigence','cart-purpose','vocab-ethos'])assert.ok(pilotBank.some(i=>i.id===id));
});

test('seven-area training has all 60 individually tracked writing skills and two tasks each',async()=>{
 const {trainingBank}=await import('./gym-training.js'),{gymAreas,writingSkills,writingBank}=await import('./gym-writing.js');
 assert.equal(gymAreas.length,7);assert.equal(writingSkills.length,60);assert.equal(writingBank.length,120);
 assert.equal(new Set(trainingBank.map(i=>i.id)).size,174);
 assert.equal(new Set(trainingBank.map(i=>i.area)).size,7);
 for(const s of writingSkills){const variants=writingBank.filter(i=>i.track===s.id+'-use');assert.equal(variants.length,2);assert.notEqual(variants[0].prompt,variants[1].prompt);assert(variants.every(i=>i.criteria.length&&i.area===s.area));}
});
test('student training is account-scoped, available without legacy weekly enablement, and strips answer anchors',async t=>{
 const f=fixture(t),r=await f.act('gymTrainRead');assert.equal(r.items.length,174);assert.equal(r.state.attempts.length,0);assert(r.items.every(i=>!('anchor' in i)));
 await assert.rejects(f.act('gymTrainRead',{}, {...student,memberClassIds:new Set()}),e=>e.code===403);assert.equal(f.requests(),0);
});
test('training saves once, rates on the server, and restores the same FSRS schedule',async t=>{
 const f=fixture(t),input={itemId:'writing-01-use-v1-1',response:'The library closed early; we studied outside.',requestId:'train-one'};
 await f.act('gymTrainAssess',input);await f.act('gymTrainAssess',input);assert.equal(f.requests(),1);
 const rated=await f.act('gymTrainRate',{...input,rating:4});assert.equal(rated.state.attempts.length,1);assert.equal(rated.state.attempts[0].rating,4);
 assert.deepEqual((await f.act('gymTrainRate',{...input,rating:4})).state,rated.state);
 assert.deepEqual((await f.act('gymTrainRead')).state,rated.state);
 assert.equal((await f.act('gymTrainRead',{},teacher)).state.attempts.length,0);
 await assert.rejects(f.act('gymTrainAssess',{...input,response:'different'}),e=>e.code===409);
 await assert.rejects(f.act('gymTrainRate',{itemId:input.itemId,requestId:'not-assessed',rating:4}),/feedback/);
});
test('training milestones count distinct completed prompts across recent and archived history',async t=>{
 const f=fixture(t);
 const input={itemId:'writing-01-use-v1-1',response:'The library closed early; we studied outside.',requestId:'new-milestone'};
 await writeRecord(f.db,'main','student','gym-training:v1:'+classId,{
  version:1,cards:{},attempts:[{id:'recent',itemId:'prompt-0'}],
 },0);
 for(let n=0;n<108;n++){
  await writeRecord(f.db,'main','student','gym-train-response:archive-'+n,{
   classId,itemId:'prompt-'+(n<100?0:n-99),recorded:true,
  },0);
 }
 await writeRecord(f.db,'main','student','gym-train-response:other-class',{
  classId:'other',itemId:'different',recorded:true,
 },0);
 f.setMode('malformed');
 await f.act('gymTrainHelp',input);
 await f.act('gymTrainAssess',input);
 assert.equal((await f.act('gymTrainRead')).completedCount,9);
 const rated=await f.act('gymTrainRate',{...input,rating:2});
 assert.equal(rated.completedCount,10);
 assert.equal(rated.milestone,10);
 assert.equal(rated.state.attempts.at(-1).rating,0);
 assert.deepEqual(await f.act('gymTrainRate',{...input,rating:2}),rated);
 assert.equal((await f.act('gymTrainRead')).completedCount,10);
 const repeat={...input,requestId:'repeat-prompt'};
 await f.act('gymTrainAssess',repeat);
 const repeated=await f.act('gymTrainRate',{...repeat,rating:2});
 assert.equal(repeated.completedCount,10);
 assert.equal(repeated.milestone,undefined);
});
test('server-recorded help cannot be undone by the rating payload',async t=>{
 const f=fixture(t),input={itemId:'writing-01-use-v1-1',response:'The library closed early; we studied outside.',requestId:'helped-one'};
 await f.act('gymTrainHelp',input);await f.act('gymTrainAssess',{...input,supported:false});const r=await f.act('gymTrainRate',{...input,rating:4,supported:false});assert.equal(r.state.attempts[0].supported,true);assert.equal(r.state.attempts[0].rating,2);
});
test('training respects the teacher budget and preserves responses when feedback cannot run',async t=>{
 const f=fixture(t);await writeRecord(f.db,'main','teacher','gym-budget:'+monthKey(),{used:5,pending:0},0);
 await assert.rejects(f.act('gymTrainAssess',{itemId:'vocab-ethos',response:'Credibility.',requestId:'budget-training'}),/monthly AI limit/);assert.equal(f.requests(),0);
 assert([...f.rows.values()].some(r=>r.kind?.startsWith('gym-train-response:')&&JSON.parse(r.dataJson).response==='Credibility.'));
 assert.equal(Object.keys((await f.act('gymTrainRead')).state.cards).length,0);
});

test('training report is teacher-only and exposes actual class responses',async t=>{const f=fixture(t);await assert.rejects(f.act('gymTrainReport'),e=>e.code===403);const report=await f.act('gymTrainReport',{},teacher);assert.equal(report.learners.length,1);assert.equal(report.learners[0].name,'Learner');assert.equal(report.learners[0].attempts.length,0);});

test('both World Literature sections receive training while AP-only workouts stay restricted',async t=>{
 const f=fixture(t);
 for(const [id,name] of [['lit-blue','Blue Sect. 2'],['lit-red','Red - Sect. 1']]){
  f.rows.set('classes:'+id,{$id:id,teacherId:'teacher',courseName:'World Literature',name,status:'active'});
  const member={...student,memberClassIds:new Set([id])};
  assert.equal((await f.act('gymLibrary',{},member)).items[0].id,id);
  const read=await f.act('gymRead',{classId:id},member);assert.equal(read.training,true);assert.equal(read.trainingOnly,true);
  assert.equal((await f.act('gymTrainRead',{classId:id},member)).items.length,174);
  assert.equal((await f.act('gymPreviewBank',{classId:id},teacher)).items.length,174);
  await assert.rejects(f.act('gymStart',{classId:id},member),/only available for AP Language/);
  await assert.rejects(f.act('gymTrainRead',{classId:id},student),e=>e.code===403);
 }
 assert.equal((await f.act('gymLibrary',{},teacher)).items.length,3);
 assert.equal((await f.act('gymTrainRead')).items.length,174);
 f.rows.set('classes:ethics',{$id:'ethics',teacherId:'teacher',courseName:'Ethics and Leadership',status:'active'});
 await assert.rejects(f.act('gymTrainRead',{classId:'ethics'},{...student,memberClassIds:new Set(['ethics'])}),e=>e.code===403);
 f.rows.get('classes:lit-blue').status='archived';
 assert.equal((await f.act('gymLibrary',{},teacher)).items.length,2);
});

test('feedback normalization tolerates whitespace and quote wrappers but never invents evidence',async()=>{
 const {validateGymFeedback,prepareGymFeedback}=await import('./gym-feedback.js');const item={criteria:['Meaning']};
 const raw={verdict:'demonstrated',feedback:'Clear meaning.',criteria:[{result:'met',evidence:'"the speaker\'s credibility"'}]};
 const response='It means the speaker’s\n  credibility.';
 assert.equal(validateGymFeedback(raw,item,response).criteria[0].evidence,'the speaker’s\n  credibility');
 assert.equal(raw.criteria[0].evidence,'"the speaker\'s credibility"');
 const invented=prepareGymFeedback({...raw,criteria:[{result:'met',evidence:'a reliable authority'}]},item,response);
 assert.equal(invented.verdict,'uncertain');assert.equal(invented.needsReview,true);assert.equal(invented.criteria[0].evidence,'');
 assert.equal(prepareGymFeedback('not json',item,response).verdict,'uncertain');
 assert.equal(validateGymFeedback({...raw,verdict:'needs-practice'},item,response).verdict,'uncertain');
 assert.equal(validateGymFeedback({verdict:'needs_practice',feedback:'Explain the connection.',criteria:[{result:'not_yet',evidence:''}]},item,response).verdict,'needs-practice');
});
test('malformed training feedback becomes reviewable uncertainty, with no paid retry or FSRS advance',async t=>{
 const f=fixture(t);f.setMode('malformed');const input={itemId:'vocab-ethos',response:'Credibility.',requestId:'malformed-training'};
 const feedback=await f.act('gymTrainAssess',input);assert.equal(feedback.verdict,'uncertain');assert.equal(feedback.needsReview,true);
 assert.deepEqual(await f.act('gymTrainAssess',input),feedback);assert.equal(f.requests(),1);
 const rated=await f.act('gymTrainRate',{...input,rating:4});assert.deepEqual(rated.state.cards,{});assert.equal(rated.state.attempts[0].rating,0);
});
test('retry after feedback-save failure replays the retained AI reply without charging again',async t=>{
 const f=fixture(t),input={itemId:'vocab-ethos',response:'Credibility.',requestId:'save-failure'},update=f.db.updateDocument;let failOnce=true;
 f.db.updateDocument=async(...args)=>{const value=args[3];if(failOnce&&value.kind?.startsWith('gym-train-response:')&&JSON.parse(value.dataJson).feedback){failOnce=false;throw Error('Storage unavailable');}return update(...args);};
 await assert.rejects(f.act('gymTrainAssess',input),/Storage unavailable/);assert.equal(f.requests(),1);
 const before=(await readRecord(f.db,'main','teacher','gym-budget:'+monthKey())).value;
 assert.equal((await f.act('gymTrainAssess',input)).verdict,'demonstrated');assert.equal(f.requests(),1);
 assert.deepEqual((await readRecord(f.db,'main','teacher','gym-budget:'+monthKey())).value,before);
});
test('teacher recovery reassesses a legacy answer once, exposes saved feedback, and leaves schedules untouched',async t=>{
 const f=fixture(t),input={itemId:'vocab-ethos',response:'Credibility.',requestId:'legacy-failure'};
 await f.act('gymTrainAssess',input);
 const responseRow=[...f.rows.values()].find(r=>r.kind?.startsWith('gym-train-response:')),value=JSON.parse(responseRow.dataJson);
 const {feedback,classId:removedClass,requestId:removedId,...legacy}=value;
 await writeRecord(f.db,'main','student',responseRow.kind,legacy,responseRow.revision);
 const paidRow=[...f.rows.values()].find(r=>r.kind?.startsWith('ai-request:')),paid=JSON.parse(paidRow.dataJson);delete paid.completion;delete paid.fingerprint;await writeRecord(f.db,'main','teacher',paidRow.kind,paid,paidRow.revision);
 const recovery={learnerId:'student',responseKey:responseRow.kind,allowReassessment:true};
 await assert.rejects(f.act('gymTrainRecover',recovery),e=>e.code===403);
 await assert.rejects(f.act('gymTrainRecover',{...recovery,allowReassessment:false},teacher),/Authorize a single reassessment/);
 const before=(await f.act('gymTrainRead')).state,result=await f.act('gymTrainRecover',recovery,teacher);assert.equal(result.recovered,true);assert.equal(f.requests(),2);
 const read=await f.act('gymTrainRead');assert.deepEqual(read.state,before);assert.equal(read.pending[0].recovered,true);assert.equal(read.pending[0].feedback.verdict,'demonstrated');
 await f.act('gymTrainRecover',recovery,teacher);assert.equal(f.requests(),2);
 const p=read.pending[0];await f.act('gymTrainRate',{itemId:p.itemId,requestId:p.requestId,responseKey:p.responseKey,rating:2});assert.equal((await f.act('gymTrainRead')).pending.length,0);
});
test('saved-response references cannot cross learners or classes',async t=>{
 const f=fixture(t);await f.act('gymTrainAssess',{itemId:'vocab-ethos',response:'Credibility.',requestId:'private-one'});
 const p=(await f.act('gymTrainRead')).pending[0];
 await assert.rejects(f.act('gymTrainRate',{itemId:p.itemId,requestId:p.requestId,responseKey:p.responseKey,rating:4},{...student,userId:'different-student'}),e=>e.code===403);
 f.rows.set('classes:other',{$id:'other',teacherId:'teacher',courseName:'World Literature',status:'active'});
 await assert.rejects(f.act('gymTrainRate',{classId:'other',itemId:p.itemId,requestId:p.requestId,responseKey:p.responseKey,rating:4},{...student,memberClassIds:new Set(['other'])}),e=>e.code===403);
});

test('legacy recovery refuses ambiguous classes and remains subject to the existing Gym cap',async t=>{
 const f=fixture(t);await f.act('gymTrainAssess',{itemId:'vocab-ethos',response:'Credibility.',requestId:'legacy-capped'});
 const row=[...f.rows.values()].find(r=>r.kind?.startsWith('gym-train-response:')),v=JSON.parse(row.dataJson);delete v.feedback;delete v.classId;delete v.requestId;await writeRecord(f.db,'main','student',row.kind,v,row.revision);
 const paidRow=[...f.rows.values()].find(r=>r.kind?.startsWith('ai-request:')),paid=JSON.parse(paidRow.dataJson);delete paid.completion;await writeRecord(f.db,'main','teacher',paidRow.kind,paid,paidRow.revision);
 f.rows.set('classes:second',{$id:'second',teacherId:'teacher',courseName:'World Literature',status:'active'});f.rows.set('class_members:second',{userId:'student',classId:'second',role:'student'});
 const input={learnerId:'student',responseKey:row.kind,allowReassessment:true};await assert.rejects(f.act('gymTrainRecover',input,teacher),/ambiguous/);assert.equal(f.requests(),1);
 f.rows.delete('class_members:second');const budget=await readRecord(f.db,'main','teacher','gym-budget:'+monthKey());await writeRecord(f.db,'main','teacher','gym-budget:'+monthKey(),{used:5,pending:0},budget.revision);
 await assert.rejects(f.act('gymTrainRecover',input,teacher),/monthly AI limit/);assert.equal(f.requests(),1);assert.equal((await readRecord(f.db,'main','student',row.kind)).value.feedback,undefined);
});
