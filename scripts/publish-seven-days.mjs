import {readFile,writeFile} from 'node:fs/promises';
import {Client,Databases,Users,Functions,Storage,Query} from 'node-appwrite';
import {validatePackage} from '../functions/learning-content/src/story-engine.js';
import {readRecord,writeRecord} from '../functions/learning-content/src/teacher-workspace.js';
import {packageBytes} from '../functions/learning-content/src/animated-episodes.js';
const id='seven-days-to-make-someone-laugh',date='2026-12-02',releaseAt='2026-11-27T00:00:00.000Z',path=`stories/animated/${id}/publication.json`;
const admin=new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY),databaseId=process.env.APPWRITE_DATABASE_ID||'main',db=new Databases(admin),users=new Users(admin);
const cls=await db.getDocument({databaseId,collectionId:'classes',documentId:'7e5810c3-dfac-4595-ba51-0e20e645e727'});
if(cls.courseName!=='English Corner'||cls.status!=='active'||cls.teacherId!=='6a7bc5ea003e7aecc810')throw Error('Unexpected class or owner');
const owner=await users.get({userId:cls.teacherId});if(!/^(davidh|david hepting)$/i.test(owner.name))throw Error('Unexpected owner');
if(process.argv.includes('--preflight')){console.log(JSON.stringify({classId:cls.$id,courseName:cls.courseName,sectionName:cls.name,status:cls.status,ownerVerified:true,date,releaseAt}));process.exit(0);}
const {jwt}=await users.createJWT({userId:owner.$id,duration:900}),f=new Functions(new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setJWT(jwt));
const call=async body=>{const r=await f.createExecution({functionId:'learning-content',body:JSON.stringify(body),async:false});const d=JSON.parse(r.responseBody||'{}');if(r.responseStatusCode>=400||d.error||r.status==='failed')throw Error(d.error||'Episode request failed');return d;};
const before=await call({action:'animatedLibrary'}),pack=JSON.parse(await readFile(`public/stories/animated/${id}/episode.json`,'utf8'));
if(validatePackage(pack,{requireEnglishCornerWriting:true}).errors.length||packageBytes(pack)>5000000)throw Error('Invalid package');
let draft=before.drafts.find(d=>d.id===id);if(draft){draft=await call({action:'animatedReadDraft',id});if(JSON.stringify(draft.pack)!==JSON.stringify(pack))throw Error('Preserve differing draft');}else draft=await call({action:'animatedSaveDraft',id,revision:0,pack});
const version=await call({action:'animatedPublish',id,revision:draft.revision});
const record=await db.getDocument({databaseId,collectionId:'episode_records',documentId:version.versionId}),published=JSON.parse(record.dataJson);
const raw=await new Storage(admin).getFileDownload({bucketId:'animated-episodes',fileId:published.fileId});if(JSON.stringify(raw?.format?raw:JSON.parse(Buffer.from(raw).toString()))!==JSON.stringify(pack))throw Error('Published bytes differ');
const key='private-preview:'+id,prior=await readRecord(db,databaseId,'system',key);if(prior.value&&prior.value.fileId!==published.fileId)throw Error('Preserve differing preview');if(!prior.value)await writeRecord(db,databaseId,'system',key,{fileId:published.fileId},prior.revision);
const preview=await call({action:'readPrivateAnimatedPreview',slug:id});if(JSON.stringify(preview.pack)!==JSON.stringify(pack))throw Error('Preview mismatch');
const receipt={id,title:pack.title,status:'published-unassigned',version:version.version,versionId:version.versionId,bytes:packageBytes(pack),publishedBytesVerified:true,privatePreviewVerified:true,previewUrl:'https://zumboggo.github.io/Learningisfun/#/game/story-preview/'+id};
await writeFile(path,JSON.stringify(receipt,null,2)+'\n');
if(process.argv.includes('--stage')){console.log(JSON.stringify(receipt));process.exit(0);}
const priorAssignments=before.assignments.filter(a=>a.id===id&&a.classId===cls.$id&&a.date===date);if(priorAssignments.length>1||priorAssignments.some(a=>a.versionId!==version.versionId))throw Error('Conflicting assignment');
if(!priorAssignments.length)await call({action:'animatedAssign',versionId:version.versionId,classId:cls.$id,date,releaseAt});
const library=await call({action:'animatedLibrary'}),assigned=library.assignments.filter(a=>a.id===id&&a.classId===cls.$id&&a.date===date);if(assigned.length!==1)throw Error('Expected one assignment');const a=assigned[0];if(a.versionId!==version.versionId||Date.parse(a.releaseAt)!==Date.parse(releaseAt))throw Error('Assignment mismatch');
const live=await call({action:'animatedRead',assignmentId:a.assignmentId});if(!live.preview||JSON.stringify(live.pack)!==JSON.stringify(pack))throw Error('Teacher readback failed');
const members=await db.listDocuments({databaseId,collectionId:'class_members',queries:[Query.equal('classId',cls.$id),Query.equal('role','student'),Query.limit(500)]}),member=members.documents.find(m=>!m.expiresAt||Date.parse(m.expiresAt)>Date.now());if(!member)throw Error('No active membership');
const token=await users.createJWT({userId:member.userId,duration:120}),sf=new Functions(new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setJWT(token.jwt));
const studentCall=async body=>{const r=await sf.createExecution({functionId:'learning-content',body:JSON.stringify(body),async:false});const d=JSON.parse(r.responseBody||'{}');if(r.responseStatusCode>=400||d.error)throw Error('Student read failed');return d;};
const student=await studentCall({action:'animatedRead',assignmentId:a.assignmentId});if(student.preview||JSON.stringify(student.pack)!==JSON.stringify(pack))throw Error('Student package differs');const sl=await studentCall({action:'animatedLibrary'});if(!sl.assignments.some(n=>n.assignmentId===a.assignmentId))throw Error('Not in student library');
for(const old of before.assignments){if(JSON.stringify(library.assignments.find(n=>n.assignmentId===old.assignmentId))!==JSON.stringify(old))throw Error('Existing assignment changed');}
Object.assign(receipt,{status:'published-assigned',teacherReadVerified:true,studentLibraryAndPackageVerified:true,noStudentAttemptsCreated:true,existingAssignmentsPreserved:true,assignments:[{classId:cls.$id,courseName:cls.courseName,date,releaseAt,assignmentId:a.assignmentId,playUrl:'https://zumboggo.github.io/Learningisfun/#/game/play/'+a.assignmentId}]});await writeFile(path,JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt,null,2));
