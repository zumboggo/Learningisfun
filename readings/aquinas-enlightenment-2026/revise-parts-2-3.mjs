// Revise the existing reading through its owner's authorized application API.
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {Client,Databases,Users,Functions,Query} from 'node-appwrite';
const root=path.dirname(fileURLToPath(import.meta.url));
const manifest=JSON.parse(await readFile(path.join(root,'manifest.json'),'utf8'));
const databaseId=process.env.APPWRITE_DATABASE_ID||'main';
for(const part of manifest.parts.slice(1)){
const textId=part.id;
const admin=new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY);
const db=new Databases(admin),users=new Users(admin);
const cls=await db.getDocument({databaseId,collectionId:'classes',documentId:manifest.classId});
const current=await db.getDocument({databaseId,collectionId:'texts',documentId:textId});
if(cls.courseName!=='Ethics and Leadership'||cls.status!=='active'||current.teacherId!==cls.teacherId)throw Error('Ownership/class mismatch');
const owner=await users.get({userId:cls.teacherId});if(!/^(davidh|david hepting)$/i.test(owner.name))throw Error('Unexpected owner');
const {jwt}=await users.createJWT({userId:owner.$id,duration:3600});
const api=new Functions(new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setJWT(jwt));
async function call(body){const r=await api.createExecution({functionId:'learning-content',body:JSON.stringify(body),async:false});const data=JSON.parse(r.responseBody||'{}');if(r.responseStatusCode>=400||data.error||r.status==='failed')throw Error(data.error||'Application request failed');return data;}
const checkpoint=JSON.parse(await readFile(path.join(root,'checkpoint.json'),'utf8'));
function paragraphs(raw){let body=raw.slice(raw.indexOf('\n')+1).trim();for(const relative of part.images){const fileId=checkpoint.uploads[relative].fileId;body=body.replaceAll(`](${relative})`,`](reading-image:${textId}:${fileId})`);}return body.split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean);}
const oldRaw=await readFile(path.join(root,`revisions/part-${part.part}-original.md`),'utf8');
const newRaw=await readFile(path.join(root,part.file),'utf8');
if(createHash('sha256').update(newRaw).digest('hex')!==part.contentSha256)throw Error('Source hash mismatch');
const before=paragraphs(oldRaw),after=paragraphs(newRaw);
const rows=await db.listDocuments({databaseId,collectionId:'text_paragraphs',queries:[Query.equal('textId',textId),Query.orderAsc('sortOrder'),Query.limit(100)]});
if(rows.total>after.length||rows.documents.some((r,i)=>r.sortOrder!==i||![before[i],after[i]].includes(r.content)))throw Error('Conflicting live edits; preserving them');
if(![oldRaw.split('\n')[0].slice(2),part.title].includes(current.title))throw Error('Conflicting title');
for(const collectionId of ['text_annotations','text_discussion_posts']){const r=await db.listDocuments({databaseId,collectionId,queries:[Query.equal('textId',textId),Query.limit(1)]});if(r.total)throw Error('New student contributions detected; reconcile anchors before editing');}
const assigned=await db.listDocuments({databaseId,collectionId:'text_assignments',queries:[Query.equal('textId',textId),Query.equal('classId',cls.$id),Query.limit(10)]});
if(assigned.total!==1||assigned.documents[0].dueDate!==part.date)throw Error('Assignment mismatch');
for(let i=0;i<after.length;i++){
 const existing=rows.documents[i];if(existing?.content===after[i])continue;
 await call({action:'mutate',collection:'text_paragraphs',operation:existing?'update':'create',id:existing?.$id||`${textId}-p${i}`,data:{textId,sortOrder:i,content:after[i]}});
}
const verified=await db.listDocuments({databaseId,collectionId:'text_paragraphs',queries:[Query.equal('textId',textId),Query.orderAsc('sortOrder'),Query.limit(100)]});
if(verified.total!==after.length||verified.documents.some((r,i)=>r.content!==after[i]||r.sortOrder!==i))throw Error('Paragraph verification failed');
await call({action:'mutate',collection:'texts',operation:'update',id:textId,data:{title:part.title,updatedAt:new Date().toISOString()}});
const visible=await call({action:'readTexts',classIds:[cls.$id],textId,includeContent:true});
if(!visible.texts?.some(t=>t.$id===textId&&t.title===part.title&&t.status==='published')||visible.paragraphs?.filter(p=>p.textId===textId).length!==after.length)throw Error('Teacher readback failed');
for(const relative of part.images){const r=await call({action:'readReadingImage',textId,fileId:checkpoint.uploads[relative].fileId});const img=await fetch(r.url);if(!img.ok||!img.headers.get('content-type')?.startsWith('image/'))throw Error('Image verification failed');await img.arrayBuffer();}
const finalAssignment=await db.getDocument({databaseId,collectionId:'text_assignments',documentId:assigned.documents[0].$id});
for(const key of ['textId','classId','assignedAt','dueDate','isAssignedReading','isCopywork'])if(finalAssignment[key]!==assigned.documents[0][key])throw Error('Assignment changed');
const receipt=JSON.parse(await readFile(path.join(root,'publication.json'),'utf8'));
Object.assign(receipt.readings[part.part-1],{title:part.title,wordCount:part.wordCount,paragraphs:after.length,revisedAt:new Date().toISOString()});receipt.verifiedAt=new Date().toISOString();
await writeFile(path.join(root,'publication.json'),JSON.stringify(receipt,null,2)+'\n');
await writeFile(path.join(root,`revisions/part-${part.part}-narrative.json`),JSON.stringify({textId,verifiedAt:receipt.verifiedAt,previousSource:`part-${part.part}-original.md`,contentSha256:part.contentSha256,paragraphs:after.length,images:4,assignmentPreserved:true,date:finalAssignment.dueDate,studentContributionsBeforeEdit:0,existingParagraphIdsPreserved:true},null,2)+'\n');
console.log(`Verified revised reading: ${after.length} paragraphs, 4 existing images, due ${finalAssignment.dueDate}`);

}
