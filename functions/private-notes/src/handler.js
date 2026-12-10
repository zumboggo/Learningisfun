import {createHash} from 'node:crypto';
import {Query} from 'node-appwrite';
const databaseId='brainstorming',collectionId='private_note_operations';
const fail=(message,code=400)=>{throw Object.assign(new Error(message),{code});};
const fields={block:['date','text','style','order','title','duration','sessionId','createdAt','deleted'],template:['name','text','deleted'],task:['blockId','boardId','text','done','archived','detached','removed','slot','order','date'],settings:['defaultBoardId','timezone']};
export function validateOperation(op){
 if(!op||typeof op.id!=='string'||! /^[a-zA-Z0-9-]{1,80}$/.test(op.id)||typeof op.entity!=='string'||! /^[a-zA-Z0-9-]{1,100}$/.test(op.entity)||!fields[op.kind]||! /^\d{16}:[a-zA-Z0-9-]+$/.test(op.stamp)||!op.patch||Array.isArray(op.patch)||typeof op.patch!=='object')fail('Invalid note operation');
 if(Buffer.byteLength(JSON.stringify(op))>120000)fail('This block is too large to save');
 for(const [key,value] of Object.entries(op.patch)){
  if(!fields[op.kind].includes(key))fail('Unknown note field');
  if(['deleted','done','archived','detached','removed'].includes(key)){if(typeof value!=='boolean')fail('Invalid flag');}
  else if(['order','duration','slot'].includes(key)){if(value!==null&&(!Number.isFinite(value)||Math.abs(value)>1e15))fail('Invalid number');}
  else if(typeof value!=='string'||value.length>100000)fail('Invalid note text');
  if(key==='date'&&!/^\d{4}-\d{2}-\d{2}$/.test(value))fail('Invalid date');
  if(key==='style'&&!['paragraph','heading','writing'].includes(value))fail('Invalid block style');
 }
 if(op.baseText!==undefined&&(typeof op.baseText!=='string'||op.baseText.length>100000))fail('Invalid text revision');
 return {id:op.id,entity:op.entity,kind:op.kind,stamp:op.stamp,patch:op.patch,...(op.baseText!==undefined?{baseText:op.baseText}:{})};
}
export async function handleNotes({db,userId,allowedUser,enabled=true,body}){
 if(!userId)fail('Sign in to access Notes',401);
 if(!enabled||!allowedUser||userId!==allowedUser)fail('Notes is private to its owner',403);
 if(body.action==='access')return {allowed:true};
 if(body.action==='list'){
  if(body.cursor!==undefined&&(typeof body.cursor!=='string'||! /^[a-zA-Z0-9]{1,36}$/.test(body.cursor)))fail('Invalid cursor');
  const result=await db.listDocuments(databaseId,collectionId,[Query.equal('ownerId',userId),Query.orderAsc('$sequence'),Query.limit(100),...(body.cursor?[Query.cursorAfter(body.cursor)]:[])]);
  return {operations:result.documents.map(doc=>JSON.parse(doc.payload)),cursor:result.documents.at(-1)?.$id||body.cursor||'',more:result.documents.length===100};
 }
 if(body.action!=='append'||!Array.isArray(body.operations)||body.operations.length>30)fail('Invalid Notes request');
 const operations=body.operations.map(validateOperation);
 const accepted=[];
 for(const op of operations){
  const id=createHash('sha256').update(userId+':'+op.id).digest('hex').slice(0,36),payload=JSON.stringify(op);
  try{await db.createDocument(databaseId,collectionId,id,{ownerId:userId,payload},[]);}
  catch(err){if(err.code!==409)throw err;const existing=await db.getDocument(databaseId,collectionId,id);if(existing.ownerId!==userId||existing.payload!==payload)fail('Operation identity collision',409);}
  accepted.push(op.id);
 }
 return {accepted};
}
