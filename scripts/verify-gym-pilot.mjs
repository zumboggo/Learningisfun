// Authenticated smoke check: no student records or class settings are changed.
// --feedback additionally requests one small, budget-capped teacher AI assessment.
import assert from 'node:assert/strict';
import {loadEnvFile} from 'node:process';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {Client,Databases,Functions,Users} from 'node-appwrite';
loadEnvFile(join(homedir(),'.config','learningisfun','appwrite.env'));
const configure=()=>new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID);
const admin=configure().setKey(process.env.APPWRITE_API_KEY),db=new Databases(admin),users=new Users(admin),classId='88421c66-9cda-4002-8e15-086312b7805e';
const cls=await db.getDocument(process.env.APPWRITE_DATABASE_ID||'main','classes',classId),token=await users.createJWT({userId:cls.teacherId,duration:120}),functions=new Functions(configure().setJWT(token.jwt));
async function call(body){const result=await functions.createExecution({functionId:'learning-content',body:JSON.stringify({classId,...body})});assert.equal(result.responseStatusCode,200,result.responseBody);return JSON.parse(result.responseBody);}
const bank=await call({action:'gymPreviewBank'});assert.equal(bank.items.length,174);assert.equal(new Set(bank.items.map(i=>i.track)).size,81);assert.equal(new Set(bank.items.filter(i=>i.source).map(i=>i.variant)).size,8);assert.equal(new Set(bank.items.map(i=>i.area)).size,7);console.log('Authenticated teacher pilot: 174 prompts, 81 tracks, seven areas, eight attributed sources.');
if(process.argv.includes('--feedback')){const result=await call({action:'gymPreviewAssess',itemId:'vocab-ethos',response:'Ethos is an appeal based on the speaker’s credibility or character.',requestId:'pilot-deployment-smoke-v2'});assert.equal(result.criteria.length,1);assert.ok(['demonstrated','needs-practice','uncertain'].includes(result.verdict));console.log('Live teacher AI feedback verified:',result.verdict);}
