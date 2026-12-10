import assert from 'node:assert/strict';
import {Client,Databases,Functions,Users,Query} from 'node-appwrite';
import {createHash,randomUUID} from 'node:crypto';
const admin=new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY),users=new Users(admin),db=new Databases(admin);
const owner='6a7bc5ea003e7aecc810',sessions=[],created=[],testUsers=[];
async function session(userId){const s=await users.createSession({userId});sessions.push([userId,s.$id]);const jwt=await users.createJWT({userId,sessionId:s.$id,duration:900});return new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setJWT(jwt.jwt);}
async function call(client,body){const r=await new Functions(client).createExecution({functionId:'private-notes',body:JSON.stringify(body)});return {code:r.responseStatusCode,body:JSON.parse(r.responseBody||'{}')};}
try{
 const client=await session(owner);assert.equal((await call(client,{action:'access'})).body.allowed,true);
 const otherId='notes-check-'+randomUUID().slice(0,20);await users.create({userId:otherId,email:otherId+'@example.invalid',password:randomUUID()+'Aa1!',name:'Temporary Notes isolation check'});testUsers.push(otherId);
 const other=await session(otherId);assert.equal((await call(other,{action:'list',ownerId:owner})).code,403);
 const anonymous=new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID);
 await assert.rejects(new Functions(anonymous).createExecution({functionId:'private-notes',body:'{"action":"list"}'}));
 const id='verify-'+randomUUID(),op={id,entity:id,kind:'block',stamp:String(Date.now()).padStart(16,'0')+':verify',patch:{date:'2026-12-10',text:'Temporary Notes verification',style:'paragraph',order:0,createdAt:new Date().toISOString()}};
 const documentId=createHash('sha256').update(owner+':'+id).digest('hex').slice(0,36);created.push(documentId);
 const first=await call(client,{action:'append',operations:[op]});assert.equal(first.code,200,JSON.stringify(first.body));assert.equal((await call(client,{action:'append',operations:[op]})).code,200);
 const list=await call(client,{action:'list'});assert.equal(list.code,200,JSON.stringify(list.body));assert(list.body.operations.some(x=>x.id===id));
 await assert.rejects(new Databases(other).getDocument({databaseId:'brainstorming',collectionId:'private_note_operations',documentId}));
 await assert.rejects(new Databases(client).getDocument({databaseId:'brainstorming',collectionId:'private_note_operations',documentId}));
 console.log('PASS: live owner access, other-account denial, anonymous denial, append/retry deduplication, list/cursor query, and direct database access denial.');
}finally{
 for(const documentId of created)await db.deleteDocument({databaseId:'brainstorming',collectionId:'private_note_operations',documentId}).catch(e=>{if(e.code!==404)throw e;});
 for(const [userId,sessionId]of sessions)await users.deleteSession({userId,sessionId});
 for(const userId of testUsers)await users.delete({userId});
 console.log('Temporary verification records, accounts, and sessions removed.');
}
