import {Client,Databases,Storage} from 'node-appwrite';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {loadEnvFile} from 'node:process';
import {setTimeout as wait} from 'node:timers/promises';
loadEnvFile(join(homedir(),'.config/learningisfun/appwrite.env'));
const client=new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY);
const db=new Databases(client),storage=new Storage(client);
const column={databaseId:process.env.APPWRITE_DATABASE_ID||'main',collectionId:'flashcard_cards',key:'languageMedia'};
const bucketId='original-pdfs',bucket=await storage.getBucket({bucketId});
if(bucket.$permissions.length||bucket.fileSecurity||!bucket.enabled)throw Error('Expected the existing private reading-file bucket.');
let attr;
try{attr=await db.getAttribute(column);}catch(e){if(e.code!==404)throw e;await db.createStringAttribute({...column,size:1_000_000,required:false});}
for(let i=0;i<60&&attr?.status!=='available';i++){
  await wait(1000);attr=await db.getAttribute(column);
  if(['failed','stuck'].includes(attr.status))throw Error('Optional column failed to become available.');
}
if(attr?.status!=='available'||attr.required||attr.size<16000||attr.type!=='string')throw Error('Unexpected optional column.');
const ext=[...new Set([...bucket.allowedFileExtensions,'mp3','m4a','ogg','wav'])];
if(bucket.allowedFileExtensions.length&&ext.length!==bucket.allowedFileExtensions.length){
  await storage.updateBucket({bucketId,name:bucket.name,permissions:bucket.$permissions,fileSecurity:bucket.fileSecurity,enabled:bucket.enabled,maximumFileSize:bucket.maximumFileSize,allowedFileExtensions:ext,compression:bucket.compression,encryption:bucket.encryption,antivirus:bucket.antivirus,transformations:bucket.transformations});
}
console.log('Optional card column ready. Existing private media bucket ready.');
