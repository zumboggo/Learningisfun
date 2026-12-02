// In-memory synthetic fixture; never connects to Appwrite.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {ENGLISH_CORNER_CLASS_ID as classId} from './english-corner-model.js';
import {englishCornerAction} from './english-corner.js';
import {writeRecord} from './teacher-workspace.js';
const before='2026-12-02T15:59:59.999Z';
const student={userId:'student',name:'Learner',minSentences:2};
export function harness(){
 Date.now=()=>Date.parse('2026-12-02T04:00:00Z');
 const rows=new Map();
 const put=(c,id,data)=>{const row={$id:id,$createdAt:before,...data};rows.set(c+':'+id,row);return row;};
 put('classes',classId,{teacherId:'teacher',status:'active'});put('users','student',{name:'Learner'});put('users','other',{name:'Other learner'});
 put('class_members','m',{classId,userId:'student',role:'student'});put('class_members','o',{classId,userId:'other',role:'student'});
 put('episode_records','assignment',{classId,kind:'animated-assignment',dataJson:JSON.stringify({type:'animated-assignment',classId,title:'Episode',fileId:'file',releaseAt:'2026-12-01T00:00:00Z'})});
 const db={getDocument:async(_,c,id)=>{const r=rows.get(c+':'+id);if(!r)throw Object.assign(Error('Missing'),{code:404});return structuredClone(r);},listDocuments:async(_,c,queries=[])=>{let list=[...rows.entries()].filter(([k])=>k.startsWith(c+':')).map(([,r])=>structuredClone(r));for(const raw of queries){const q=JSON.parse(raw);if(q.method==='equal')list=list.filter(r=>q.values.includes(r[q.attribute]));if(q.method==='startsWith')list=list.filter(r=>r[q.attribute]?.startsWith(q.values[0]));if(q.method==='cursorAfter')list=list.slice(list.findIndex(r=>r.$id===q.values[0])+1);if(q.method==='limit')list=list.slice(0,q.values[0]);}return {documents:list};},createDocument:async(_,c,id,data,permissions)=>{assert.deepEqual(permissions,[]);if(rows.has(c+':'+id))throw Object.assign(Error('Conflict'),{code:409});return put(c,id,data);},updateDocument:async(_,c,id,data)=>put(c,id,{...rows.get(c+':'+id),...data}),createTransaction:async()=>({$id:'tx'}),updateTransaction:async()=>({})};
 const storage={getFileDownload:async()=>({format:2,writing:{prompts:['Why help?']},script:'I: Help one another.\nend'})};
 const args={db,databaseId:'db',storage,userId:'teacher',profile:{role:'teacher'}};
 const call=(body,extra={})=>englishCornerAction({...args,...extra,body:{assignmentId:'assignment',...body}});
 const save=(students=[student],extra={})=>call({action:'englishCornerSave',dueDate:'2026-12-02',revision:0,students,...extra});
 const complete=async(at=before,min=2,verdict='pass')=>{const text='I wanted to help. My friend needed me.',prompt='Why help?',key='ec-check:'+createHash('sha256').update(JSON.stringify(['assignment','student',prompt,text,min])).digest('hex').slice(0,32);put('episode_records','attempt-'+at,{classId,userId:'student',kind:'aa-play',$createdAt:at,dataJson:JSON.stringify({type:'animated-attempt',assignmentId:'assignment',complete:true,writing:{question:0,text,submitted:true}})});if(verdict)await writeRecord(db,'db','teacher',key,{verdict,reason:'Addresses the question.'},0);};
 return {args,call,save,rows,complete,put};
}
