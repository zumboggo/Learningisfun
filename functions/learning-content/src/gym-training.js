import {prepareGymFeedback,gymFeedbackMessages} from './gym-feedback.js';
import {isGymCourse} from './gym-courses.js';
import {Query} from 'node-appwrite';
import {createHash} from 'node:crypto';
import {pilotBank} from './gym-pilot.js';
import {writingBank,gymArea} from './gym-writing.js';
import {emptyPilot,recordPilot,pilotEvidence} from './gym-scheduling.js';
import {gymMilestones} from './gym-milestones.js';
import {atomic,readRecord,writeRecord,fail,allRows} from './teacher-workspace.js';
import {paidCompletion} from './teacher-ai.js';
export const trainingBank=[...pilotBank,...writingBank].map(i=>({...i,area:gymArea(i)}));
export const TRAIN_ACTIONS=['gymTrainRead','gymTrainAssess','gymTrainRate','gymTrainHelp','gymTrainReport','gymTrainRecover'];
const digest=(...parts)=>createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0,36);
const stateKey=classId=>'gym-training:v1:'+classId;
// The account record contains schedules and a bounded recent history. Full attempts are
// archived independently so years of practice cannot exceed the workspace record limit.
export async function trainingAction(args,cls){
 const {body,userId,db,databaseId}=args,key=stateKey(cls.$id);
 if(body.action==='gymTrainRecover')return recoverTrainingFeedback(args,cls);
 if(body.action==='gymTrainReport'){
  if(!['teacher','admin'].includes(args.profile.role)||cls.teacherId!==userId)fail('Class teacher required',403);
  const members=await allRows(db,databaseId,'class_members',[Query.equal('classId',cls.$id),Query.equal('role','student')]);
  const tracks=[...new Map(trainingBank.map(i=>[i.track,i])).values()];
  const learners=await Promise.all([...new Set(members.map(m=>m.userId))].map(async uid=>{
   const r=await readRecord(db,databaseId,uid,key),state=r.value||emptyPilot();
   const profile=await db.getDocument(databaseId,'users',uid).catch(()=>null);
   const pending=await pendingTraining(db,databaseId,uid,cls.$id);
   return {userId:uid,name:profile?.name||'Student',pending,attempts:state.attempts.slice(-20).reverse(),summary:tracks.filter(i=>state.cards[i.track]||state.attempts.some(a=>a.track===i.track)).map(i=>{const e=pilotEvidence(state,i.track);return {track:i.track,skill:i.skill,area:i.area,status:e.status,days:e.days,variants:e.variants,due:e.card?.due};})};
  }));return {learners};
 }
 if(body.action==='gymTrainRead'){
  const r=await readRecord(db,databaseId,userId,key);
  const state=r.value||emptyPilot(),responses=await trainingResponses(db,databaseId,userId,cls.$id);
  return {items:trainingBank.map(({anchor,...i})=>i),state,pending:pendingResponses(responses),completedCount:completedTrainingPromptIds(state,responses).size};
 }
 const item=trainingBank.find(i=>i.id===body.itemId);
 if(!item||typeof body.requestId!=='string'||!/^[-\w]{1,64}$/.test(body.requestId))fail('Choose a training question.');
 let requestKey='gym-train-response:'+digest(cls.$id,body.requestId);
 if(body.responseKey!==undefined){
  if(typeof body.responseKey!=='string'||!/^gym-train-response:[a-f0-9]{36}$/.test(body.responseKey))fail('Invalid saved response.');
  const saved=await readRecord(db,databaseId,userId,body.responseKey);
  if(saved.value?.classId!==cls.$id||saved.value?.requestId!==body.requestId||saved.value?.itemId!==item.id)fail('This saved response is unavailable.',403);
  requestKey=body.responseKey;
 }
 if(body.action==='gymTrainHelp')return atomic(args,async({db})=>{
  const r=await readRecord(db,databaseId,userId,requestKey);
  if(r.value&&r.value.itemId!==item.id)fail('This question changed. Reopen training.',409);
  await writeRecord(db,databaseId,userId,requestKey,{...r.value,classId:cls.$id,requestId:body.requestId,itemId:item.id,supported:true},r.revision);
  return {hint:item.hint};
 });
 if(body.action==='gymTrainAssess'){
  if(typeof body.response!=='string'||!body.response.trim()||body.response.length>1600)fail('Provide a short answer.');
  // Store before asking for feedback, so failures never discard a submitted response.
  const saved=await atomic(args,async({db})=>{
   const r=await readRecord(db,databaseId,userId,requestKey);
   if((r.value?.itemId&&r.value.itemId!==item.id)||(r.value?.response&&r.value.response!==body.response))fail('This request already contains another response.',409);
   const value={...r.value,classId:cls.$id,requestId:body.requestId,itemId:item.id,response:body.response,supported:!!(r.value?.supported||body.supported),at:r.value?.at||new Date().toISOString()};
   await writeRecord(db,databaseId,userId,requestKey,value,r.revision);return value;
  });
  if(saved.feedback)return saved.feedback;
  const raw=await paidCompletion(args,{ownerId:cls.teacherId,learnerId:userId,purpose:'gym',json:true,cacheResponse:true,requestId:digest(userId,requestKey),messages:gymFeedbackMessages(item,saved.response)});
  const result=prepareGymFeedback(raw,item,saved.response);
  return atomic(args,async({db})=>{const r=await readRecord(db,databaseId,userId,requestKey);if(r.value?.feedback)return r.value.feedback;await writeRecord(db,databaseId,userId,requestKey,{...r.value,feedback:result},r.revision);return result;});
 }
 if(body.action==='gymTrainRate')return atomic(args,async({db})=>{
  const response=await readRecord(db,databaseId,userId,requestKey),r=await readRecord(db,databaseId,userId,key);
  if(!response.value?.feedback||response.value.itemId!==item.id)fail('Get feedback before recording a review.');
  if(!Number.isInteger(body.rating)||body.rating<1||body.rating>4)fail('Choose a valid retrieval rating.');
  const v=response.value,current=r.value||emptyPilot();
  const responses=await trainingResponses(db,databaseId,userId,cls.$id);
  const completedIds=completedTrainingPromptIds(current,responses);
  if(v.recorded)return {state:current,completedCount:completedIds.size,milestone:v.milestone};
  const previousCount=completedIds.size;
  completedIds.add(item.id);
  const completedCount=completedIds.size;
  const milestone=gymMilestones.find(total=>total===completedCount&&total>previousCount);
  const next=recordPilot(current,item,{id:body.requestId,at:new Date().toISOString(),answer:v.response,rating:body.rating,feedback:v.feedback,assessor:'ai',supported:!!v.supported});
  // Retain independent-day/source evidence even when older full answers leave the recent window.
  const attempt=next.attempts.at(-1),evidence={...(current.evidence||{})},old=evidence[item.track]||{days:[],variants:[]};
  if(!attempt.supported&&attempt.feedback.verdict==='demonstrated'&&attempt.rating>=3){
   evidence[item.track]={days:[...new Set([...old.days,new Date(attempt.at).toLocaleDateString('en-CA',{timeZone:'Asia/Shanghai'})])].slice(-4),variants:[...new Set([...old.variants,attempt.variant])].slice(-6)};
  }
  const {draft,...completed}=next;
  const state={...completed,evidence,attempts:next.attempts.slice(-200)};
  while(JSON.stringify(state).length>600000&&state.attempts.length>1)state.attempts.shift();
  await writeRecord(db,databaseId,userId,key,state,r.revision);
  await writeRecord(db,databaseId,userId,requestKey,{...v,recorded:true,attempt,milestone},response.revision);
  return {state,completedCount,milestone};
 });
 fail('Unknown training operation');
}

export async function trainingResponses(db,databaseId,userId,classId){
 const rows=await allRows(db,databaseId,'teacher_workspace',[Query.equal('ownerId',userId),Query.startsWith('kind','gym-train-response:')]);
 return rows.map(r=>({responseKey:r.kind,...JSON.parse(r.dataJson)})).filter(v=>v.classId===classId);
}
export function completedTrainingPromptIds(state,responses){
 // Older completions may appear only in the archive. Count each prompt ID once.
 return new Set([
  ...(state?.attempts||[]).map(attempt=>attempt.itemId),
  ...responses.filter(response=>response.recorded).map(response=>response.itemId),
 ]);
}
function pendingResponses(responses){
 return responses.filter(v=>!v.recorded&&v.response&&v.requestId).sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,30).map(v=>({responseKey:v.responseKey,requestId:v.requestId,itemId:v.itemId,answer:v.response,supported:!!v.supported,feedback:v.feedback,assessor:'ai',at:v.at,recovered:!!v.recoveredAt}));
}
async function pendingTraining(db,databaseId,userId,classId){
 return pendingResponses(await trainingResponses(db,databaseId,userId,classId));
}
async function recoverTrainingFeedback(args,cls){
 const {db,databaseId,body,userId,profile}=args,uid=body.learnerId,key=body.responseKey;
 if(!['teacher','admin'].includes(profile.role)||cls.teacherId!==userId)fail('Class teacher required',403);
 if(typeof uid!=='string'||typeof key!=='string'||!/^gym-train-response:[a-f0-9]{36}$/.test(key))fail('Choose a saved response.');
 const members=await allRows(db,databaseId,'class_members',[Query.equal('classId',cls.$id),Query.equal('userId',uid),Query.equal('role','student')]);
 if(!members.length)fail('This learner is not in the class.',403);
 const r=await readRecord(db,databaseId,uid,key),v=r.value;
 if(!v?.response||!trainingBank.some(i=>i.id===v.itemId))fail('Saved answer unavailable.',404);
 if(v.classId&&v.classId!==cls.$id)fail('This answer belongs to another class.',403);
 // Legacy rows had no class ID. Only infer it when membership is unambiguous.
 if(!v.classId){
  const enrollments=await allRows(db,databaseId,'class_members',[Query.equal('userId',uid),Query.equal('role','student')]);
  const classes=await Promise.all(enrollments.map(m=>db.getDocument(databaseId,'classes',m.classId)));
  const eligible=classes.filter(c=>c.status==='active'&&isGymCourse(c.courseName,c.$id));
  if(new Set(eligible.map(c=>c.$id)).size!==1||eligible[0].$id!==cls.$id)fail('Legacy answer class is ambiguous; no recovery was attempted.',409);
 }
 if(v.feedback||v.recorded)return {feedback:v.feedback,alreadyRecovered:true};
 const original=await readRecord(db,databaseId,cls.teacherId,'ai-request:'+digest(uid,key));
 if(original.value?.category!=='knowledge-gym'||original.value.status!=='settled')fail('Original request has no confirmed completion. No new AI call was made.',409);
 const item=trainingBank.find(i=>i.id===v.itemId);
 let raw=original.value.completion?.content;
 if(typeof raw!=='string'){
  if(body.allowReassessment!==true)fail('The original AI reply was not retained. Authorize a single reassessment to recover feedback.',409);
  raw=await paidCompletion({...args,transactionOwner:uid},{ownerId:cls.teacherId,learnerId:uid,purpose:'gym',json:true,cacheResponse:true,requestId:digest('gym-feedback-recovery-v1',uid,key),messages:gymFeedbackMessages(item,v.response)});
 }
 const feedback=prepareGymFeedback(raw,item,v.response);
 return atomic({...args,transactionOwner:uid},async({db})=>{
  const latest=await readRecord(db,databaseId,uid,key);
  if(latest.value?.feedback||latest.value?.recorded)return {feedback:latest.value.feedback,alreadyRecovered:true};
  if(latest.value?.response!==v.response||latest.value?.itemId!==v.itemId)fail('The saved answer changed; no feedback was applied.',409);
  await writeRecord(db,databaseId,uid,key,{...latest.value,classId:cls.$id,requestId:latest.value.requestId||'recovered-'+digest(key),feedback,recoveredAt:new Date().toISOString(),recovery:{originalReplyReused:typeof original.value.completion?.content==='string',version:1}},latest.revision);
  return {feedback,recovered:true,scheduleChanged:false};
 });
}
