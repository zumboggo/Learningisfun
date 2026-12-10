// Reuses the existing deployment account; never prints credentials or private content.
import { Client, Databases, Functions, Users, Query, ID } from 'node-appwrite';
import { InputFile } from 'node-appwrite/file';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const client = new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY);
const db = new Databases(client), functions = new Functions(client);
const users = await new Users(client).list({queries:[Query.equal('email',['david.hepting@cdischina.com'])]});
if(users.users.length!==1||users.users[0].$id!=='6a7bc5ea003e7aecc810')throw Error('Notes owner identity needs verification');
const databaseId='brainstorming',collectionId='private_note_operations',functionId='private-notes';
async function ensure(get,create){try{return await get()}catch(err){if(err.code!==404)throw err;return create()}}
const collection=await ensure(()=>db.getCollection({databaseId,collectionId}),()=>db.createCollection({databaseId,collectionId,name:'Private Notes history',permissions:[],documentSecurity:true}));
if(collection.$permissions.length||!collection.documentSecurity)throw Error('Unexpected Notes permissions');
for(const [key,size]of [['ownerId',36],['payload',130000]])await ensure(()=>db.getAttribute({databaseId,collectionId,key}),()=>db.createStringAttribute({databaseId,collectionId,key,size,required:true}));
for(let i=0;i<60;i++){const list=await db.listAttributes({databaseId,collectionId});if(list.attributes.length===2&&list.attributes.every(a=>a.status==='available'))break;if(i===59||list.attributes.some(a=>a.status==='failed'))throw Error('Notes attributes unavailable');await new Promise(r=>setTimeout(r,1000));}
await ensure(()=>db.getIndex({databaseId,collectionId,key:'owner'}),()=>db.createIndex({databaseId,collectionId,key:'owner',type:'key',attributes:['ownerId']}));
await ensure(()=>functions.get({functionId}),()=>functions.create({functionId,name:'Private Notes',runtime:'node-22',execute:['users'],enabled:true,logging:false,entrypoint:'src/main.js',commands:'npm install',scopes:['databases.read','documents.read','documents.write']}));
const fn=await functions.get({functionId});if(JSON.stringify(fn.execute)!==JSON.stringify(['users']))throw Error('Unexpected Notes execute permissions');
const variables=await functions.listVariables({functionId});
for(const [key,value]of Object.entries({APPWRITE_ENDPOINT:process.env.APPWRITE_ENDPOINT,NOTES_OWNER_ID:users.users[0].$id,NOTES_ENABLED:'true'})){
 const found=variables.variables.find(v=>v.key===key);if(found)await functions.updateVariable({functionId,variableId:found.$id,key,value});else await functions.createVariable({functionId,variableId:ID.unique(),key,value});
}
const temporary=mkdtempSync(join(tmpdir(),'lif-notes-'));
try{
 const path=join(temporary,'notes.tar.gz');execFileSync('tar',['-czf',path,'-C',resolve('functions/private-notes'),'package.json','src']);
 const deployment=await functions.createDeployment({functionId,code:InputFile.fromPath(path),activate:true,entrypoint:'src/main.js',commands:'npm install'});
 console.log('Notes deployment submitted:',deployment.$id);
 for(let i=0;i<120;i++){const state=await functions.getDeployment({functionId,deploymentId:deployment.$id});if(state.status==='ready'){console.log('Private Notes backend ready');break;}if(state.status==='failed'||i===119)throw Error('Notes deployment '+state.status);await new Promise(r=>setTimeout(r,2000));}
}finally{rmSync(temporary,{recursive:true,force:true})}
