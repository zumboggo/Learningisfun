// Read-only live verification: no student submissions, settings changes, or AI requests.
import assert from 'node:assert/strict';
import {loadEnvFile} from 'node:process';
import {homedir} from 'node:os';
import {Client,Databases,Functions,Users,Query} from 'node-appwrite';
loadEnvFile(homedir()+'/.config/learningisfun/appwrite.env');
const client=()=>new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID);
const admin=client().setKey(process.env.APPWRITE_API_KEY),db=new Databases(admin),users=new Users(admin),databaseId=process.env.APPWRITE_DATABASE_ID||'main';
const ids=['88421c66-9cda-4002-8e15-086312b7805e','b0496f4d-5fe7-4cc2-8940-d1ba2e50a28c','09d7f0a7-4c29-462c-820f-e11ea914d375'];
async function actor(userId){const token=await users.createJWT({userId,duration:120}),fn=new Functions(client().setJWT(token.jwt));return async body=>{const r=await fn.createExecution({functionId:'learning-content',body:JSON.stringify(body)});assert.equal(r.responseStatusCode,200,r.responseBody);return JSON.parse(r.responseBody);};}
const ap=await db.getDocument(databaseId,'classes',ids[0]),teacher=await actor(ap.teacherId),library=await teacher({action:'gymLibrary'});
for(const classId of ids){
 const cls=await db.getDocument(databaseId,'classes',classId);assert.equal(cls.status,'active');assert.equal(cls.teacherId,ap.teacherId);assert(library.items.some(c=>c.id===classId));
 const members=await db.listDocuments(databaseId,'class_members',[Query.equal('classId',classId),Query.equal('role','student'),Query.limit(1)]);assert(members.documents.length,'No enrolled student available for verification');
 const learner=await actor(members.documents[0].userId),read=await learner({action:'gymRead',classId}),training=await learner({action:'gymTrainRead',classId});
 assert.equal(read.training,true);assert.equal(training.items.length,174);assert.equal(new Set(training.items.map(i=>i.area)).size,7);assert(training.items.every(i=>!('anchor' in i)));assert.equal(training.state.version,1);
 assert((await learner({action:'gymLibrary'})).items.some(c=>c.id===classId));
 if(classId!==ids[0]){assert.equal(read.trainingOnly,true);assert.equal((await teacher({action:'gymRead',classId})).trainingOnly,true);assert.equal((await teacher({action:'gymTrainReport',classId})).learners.length,members.total);}
 console.log(JSON.stringify({course:cls.courseName,section:cls.name,students:members.total,training:'verified',areas:7,prompts:training.items.length}));
}
