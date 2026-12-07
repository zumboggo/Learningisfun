// One bounded, teacher-authorized recovery batch. Default: read-only manifest creation.
// Usage: node scripts/recover-gym-feedback.mjs /private/tmp/gym-recovery.json [--apply]
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {loadEnvFile} from 'node:process';
import {homedir} from 'node:os';
import {Client,Databases,Functions,Users,Query} from 'node-appwrite';
import {readRecord,allRows} from '../functions/learning-content/src/teacher-workspace.js';
import {trainingBank} from '../functions/learning-content/src/gym-training.js';
import {gymFeedbackMessages} from '../functions/learning-content/src/gym-feedback.js';
import {AI_MODEL,maximumCost} from '../functions/learning-content/src/teacher-ai.js';
const path=process.argv[2];assert(path?.startsWith('/'),'Provide an absolute private manifest path');
const apply=process.argv.includes('--apply');
const times=['2026-12-07T01:51:57.876Z','2026-12-07T01:49:43.774Z','2026-12-07T01:52:11.753Z','2026-12-07T01:52:07.700Z','2026-12-07T01:53:47.537Z','2026-12-07T01:51:32.049Z'];
const classId='09d7f0a7-4c29-462c-820f-e11ea914d375';
loadEnvFile(homedir()+'/.config/learningisfun/appwrite.env');
const client=()=>new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID);
const admin=client().setKey(process.env.APPWRITE_API_KEY),db=new Databases(admin),databaseId=process.env.APPWRITE_DATABASE_ID||'main';
const cls=await db.getDocument(databaseId,'classes',classId),owner=cls.teacherId;
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const digest=(...v)=>hash(v).slice(0,36);
const answerHash=v=>hash([v.itemId,v.response,v.supported,v.at]);
const read=(uid,key)=>readRecord(db,databaseId,uid,key);
assert.equal(AI_MODEL,'openai/gpt-6-luna');
if(!apply){
 const members=await allRows(db,databaseId,'class_members',[Query.equal('classId',classId),Query.equal('role','student')]),rows=[];
 for(const uid of new Set(members.map(m=>m.userId))){
  for(const row of await allRows(db,databaseId,'teacher_workspace',[Query.equal('ownerId',uid),Query.startsWith('kind','gym-train-response:')])){
   const v=JSON.parse(row.dataJson);if(!times.includes(v.at))continue;
   assert(v.response&&!v.feedback&&!v.recorded,'Target already has feedback; retain the original manifest for verification');
   const original=(await read(owner,'ai-request:'+digest(uid,row.kind))).value;assert.equal(original?.status,'settled');assert.equal(original.category,'knowledge-gym');
   const item=trainingBank.find(i=>i.id===v.itemId);assert(item);
   rows.push({uid,key:row.kind,at:v.at,answerHash:answerHash(v),stateHash:hash((await read(uid,'gym-training:v1:'+classId)).value),originalHash:hash(original),maxCost:maximumCost(gymFeedbackMessages(item,v.response),'gym')});
  }
 }
 assert.equal(rows.length,6);assert.equal(new Set(rows.map(r=>r.at)).size,6);
 const maxCost=rows.reduce((sum,r)=>sum+r.maxCost,0);assert(maxCost<=.02);
 await writeFile(path,JSON.stringify({classId,owner,model:AI_MODEL,maxCost,rows},null,2),{mode:0o600,flag:'wx'});
 console.log(JSON.stringify({mode:'read-only plan',answers:rows.length,maximumUSD:maxCost,model:AI_MODEL}));
}else{
 const manifest=JSON.parse(await readFile(path,'utf8'));assert.equal(manifest.classId,classId);assert.equal(manifest.owner,owner);assert.equal(manifest.model,AI_MODEL);assert.equal(manifest.rows.length,6);assert(manifest.maxCost<=.02);
 const results=[];
 for(const row of manifest.rows){
  assert(times.includes(row.at));
  const before=(await read(row.uid,row.key)).value;assert.equal(answerHash(before),row.answerHash);assert.equal(hash((await read(row.uid,'gym-training:v1:'+classId)).value),row.stateHash);
  assert.equal(hash((await read(owner,'ai-request:'+digest(row.uid,row.key))).value),row.originalHash);
  const token=await new Users(admin).createJWT({userId:owner,duration:120});
  const execution=await new Functions(client().setJWT(token.jwt)).createExecution({functionId:'learning-content',body:JSON.stringify({action:'gymTrainRecover',classId,learnerId:row.uid,responseKey:row.key,allowReassessment:true})});
  assert.equal(execution.responseStatusCode,200,execution.responseBody);const result=JSON.parse(execution.responseBody);assert(result.recovered||result.alreadyRecovered);
  const saved=(await read(row.uid,row.key)).value;assert(saved.feedback);assert.equal(answerHash(saved),row.answerHash);assert.equal(hash((await read(row.uid,'gym-training:v1:'+classId)).value),row.stateHash);assert(!saved.recorded);
  const cost=(await read(owner,'ai-request:'+digest('gym-feedback-recovery-v1',row.uid,row.key))).value;assert(!cost||cost.status==='settled');
  results.push({verdict:saved.feedback.verdict,needsReview:!!saved.feedback.needsReview,costUSD:cost?.actual||0});console.log(JSON.stringify({processed:results.length,...results.at(-1),answerPreserved:true,scheduleUnchanged:true}));
 }
 console.log(JSON.stringify({recovered:results.length,costUSD:results.reduce((n,r)=>n+r.costUSD,0),needsReview:results.filter(r=>r.needsReview).length}));
}
