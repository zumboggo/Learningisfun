// Additive private storage; no existing data, memberships, or AI allowances are changed.
import {Client,Databases} from 'node-appwrite';
import {loadEnvFile} from 'node:process';
import {homedir} from 'node:os';
loadEnvFile(homedir()+'/.config/learningisfun/appwrite.env');
const db=new Databases(new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY));
for(const collectionId of ['gym_attempts','gym_assessments','gym_progress']){
 const target={databaseId:process.env.APPWRITE_DATABASE_ID||'main',collectionId};
 try{const c=await db.getCollection(target);if(c.$permissions.length||c.documentSecurity)throw Error('Unexpected gym permissions');}catch(e){if(e.code!==404)throw e;await db.createCollection({...target,name:collectionId,permissions:[],documentSecurity:false});}
 for(const [key,size]of [['userId',64],['classId',64],['createdAt',32],['dataJson',50000]]){
  try{const a=await db.getAttribute({...target,key});if(a.type!=='string'||a.size!==size||!a.required)throw Error('Unexpected attribute '+key);}catch(e){if(e.code!==404)throw e;await db.createStringAttribute({...target,key,size,required:true});}
 }
 let ready=false;for(let n=0;n<60;n++){const {attributes}=await db.listAttributes(target);if(attributes.some(a=>a.status==='failed'))throw Error('Attribute provisioning failed');if(attributes.length===4&&attributes.every(a=>a.status==='available')){ready=true;break;}await new Promise(r=>setTimeout(r,1000));}if(!ready)throw Error('Attributes still provisioning; rerun safely');
 for(const [key,attributes]of [['class',['classId']],['owner',['classId','userId']],['chronology',['classId','createdAt']],['history',['classId','userId','createdAt']]]){
  try{await db.getIndex({...target,key});}catch(e){if(e.code!==404)throw e;await db.createIndex({...target,key,type:'key',attributes});}
 }
 for(let n=0;n<60;n++){const {indexes}=await db.listIndexes(target);if(indexes.some(i=>i.status==='failed'))throw Error('Index provisioning failed');if(indexes.length>=4&&indexes.every(i=>i.status==='available')){console.log(collectionId+' ready');break;}if(n===59)throw Error('Indexes still provisioning; rerun safely');await new Promise(r=>setTimeout(r,1000));}
}
