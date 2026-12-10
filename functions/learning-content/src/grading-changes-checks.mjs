import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gradingChanges} from './grading-changes.js';
import {mergeCheck, requestSince, markGraded, fingerprint} from '../../../scripts/grading-checkpoint.mjs';
const now='2026-12-10T10:00:00.000Z', old='2026-12-08T10:00:00.000Z';
const scope={teacherId:'teacher',courseId:'canvas',assignmentId:'task',classId:'class',targetId:'text',source:'text-annotations',eligibleUserIds:['student']};
function harness() {
 const storage={classes:[{$id:'class',teacherId:'teacher'}],texts:[{$id:'text'}],text_assignments:[{$id:'assignment',classId:'class',textId:'text'}],text_annotations:[],episode_records:[{$id:'episode',kind:'animated-assignment',dataJson:JSON.stringify({classId:'class'})}],ethics_portfolio:[],reading_posts:[]};
 const calls=[];
 const db={
  async getDocument(_,collection,id){const row=storage[collection]?.find(r=>r.$id===id);if(!row)throw Error('Missing');return row;},
  async listDocuments(_,collection,queries){
   calls.push({collection,queries});let rows=[...storage[collection]],limit=100;
   for(const raw of queries){const q=JSON.parse(raw),v=q.values?.[0];
    if(q.method==='equal')rows=rows.filter(r=>q.values.includes(r[q.attribute]));
    if(q.method==='startsWith')rows=rows.filter(r=>r[q.attribute]?.startsWith(v));
    if(q.method==='greaterThanEqual')rows=rows.filter(r=>r[q.attribute]>=v);
    if(q.method==='lessThanEqual')rows=rows.filter(r=>r[q.attribute]<=v);
    if(q.method==='orderAsc')rows.sort((a,b)=>a[q.attribute].localeCompare(b[q.attribute]));
    if(q.method==='cursorAfter')rows=rows.slice(rows.findIndex(r=>r.$id===v)+1);
    if(q.method==='limit')limit=v;
   }return {documents:rows.slice(0,limit)};
  }
 };
 const call=(body={},profile={role:'teacher'},userId='teacher')=>gradingChanges({body:{...scope,...body},profile,userId,db,databaseId:'main',now});
 const annotation=(id,updated=now,extra={})=>({$id:id,$createdAt:old,$updatedAt:updated,classId:'class',textId:'text',authorId:'student',content:'original',...extra});
 return {storage,db,calls,call,annotation};
}
test('server filter returns new/edited records, overlap, all pages, only eligible students',async()=>{
 const h=harness();h.storage.text_annotations=Array.from({length:205},(_,i)=>h.annotation(String(i).padStart(3,'0')));
 h.storage.text_annotations.push(h.annotation('old',old),h.annotation('excluded',now,{authorId:'other'}),h.annotation('future','2026-12-10T10:00:01.000Z'),h.annotation('overlap','2026-12-10T09:58:30.000Z'));
 const result=await h.call({since:'2026-12-10T09:59:00.000Z'});
 assert.equal(result.records.length,206);assert.equal(result.checkedThrough,now);
 assert.equal(h.calls.filter(c=>c.collection==='text_annotations').length,3);
 assert.ok(h.calls.some(c=>c.queries.some(q=>JSON.parse(q).method==='greaterThanEqual')));
});
test('authorization and invalid dates fail before reading student records',async()=>{
 const h=harness();await assert.rejects(h.call({}, {role:'student'}));await assert.rejects(h.call({}, {role:'teacher'},'other'));
 await assert.rejects(h.call({since:'tomorrow'}));await assert.rejects(h.call({since:'2099-01-01T00:00:00Z'}));assert.equal(h.calls.length,0);
});
test('private notes never expose content; missing collection is a failed check',async()=>{
 const h=harness();h.storage.text_annotations=[h.annotation('private',now,{visibility:'private'})];
 assert.deepEqual((await h.call()).records[0].data,{unavailable:true});
 h.db.listDocuments=async()=>{throw Error('Missing collection');};await assert.rejects(h.call());
});
test('episode revisions preserve submitted and draft snapshots and exclude other tasks/previews',async()=>{
 const h=harness();const row=(id,source,extra={})=>({$id:id,$createdAt:now,userId:'student',classId:'class',kind:'entry',dataJson:JSON.stringify({source:{kind:'episode-notes',assignmentId:source},revision:1,submitted:true,...extra})});
 h.storage.ethics_portfolio=[row('one','episode'),row('two','episode',{revision:2,submitted:false}),row('other','unrelated'),row('preview','episode',{preview:true})];
 const result=await h.call({source:'episode-answers',targetId:'episode'});
 assert.deepEqual(result.records.map(r=>r.data.submitted),[true,false]);
});
test('checking twice leaves ungraded versions pending; verified grading is separate; edits reopen pending',async()=>{
 const h=harness();h.storage.text_annotations=[h.annotation('one')];const result=await h.call();
 const first=mergeCheck(null,scope,result);assert.equal(first.state.lastGraded,null);assert.equal(first.pending.length,1);
 const second=mergeCheck(first.state,scope,{...result,since:now,full:false});assert.equal(second.changed.length,0);assert.equal(second.pending.length,1);
 const row=second.state.records.one,receipt={verifiedPostedAt:now,approvedDraftVersion:'review-v1',canvasVerification:'verified Canvas grade and comment',versions:[{id:'one',version:fingerprint([row.hash,row.removed,second.state.metadataHash])}]};
 const graded=markGraded(second.state,receipt);assert.equal(graded.lastGraded,now);
 assert.equal(mergeCheck(graded,scope,{...result,since:now,full:false}).pending.length,0);
 result.records[0].data.content='edited';const edited=mergeCheck(graded,scope,{...result,since:now,full:false});assert.equal(edited.pending.length,1);assert.throws(()=>markGraded(edited.state,receipt));
 assert.equal(edited.state.lastGraded,now);
});
test('failed/stale batches cannot advance; full reconciliation invalidates deletions and metadata changes',async()=>{
 const h=harness();h.storage.text_annotations=[h.annotation('one')];const result=await h.call(),first=mergeCheck(null,scope,result);
 assert.throws(()=>mergeCheck(first.state,scope,{...result,complete:false}));assert.throws(()=>mergeCheck(first.state,scope,{...result,since:old,full:false}));
 const reconciled=mergeCheck(first.state,scope,{...result,records:[],metadata:{changed:true}});assert.equal(reconciled.state.records.one.removed,true);assert.equal(reconciled.metadataChanged,true);
 assert.equal(requestSince(first.state,Date.parse(now)+8*86400000),null);assert.equal(requestSince(first.state,Date.parse(now)),now);
});
test('failure on a later page rejects the entire batch',async()=>{
 const h=harness();h.storage.text_annotations=Array.from({length:101},(_,i)=>h.annotation(String(i).padStart(3,'0')));
 const list=h.db.listDocuments;h.db.listDocuments=async(...args)=>{if(args[2].some(q=>JSON.parse(q).method==='cursorAfter'))throw Error('Page failed');return list(...args);};
 await assert.rejects(h.call(),/Page failed/);
});
test('animated writing excludes previews, quiz-only activity and unrelated assignments',async()=>{
 const h=harness();const row=(id,extra={})=>({$id:id,$createdAt:now,classId:'class',userId:'student',kind:'aa-play',dataJson:JSON.stringify({type:'animated-attempt',assignmentId:'episode',id:'play',revision:2,writing:{question:0,text:'Answer',submitted:true,revision:1},...extra})});
 h.storage.episode_records.push(row('answer'),row('preview',{preview:true}),row('other',{assignmentId:'other'}),row('quiz',{writing:undefined}));
 const result=await h.call({source:'animated-writing',targetId:'episode'});assert.deepEqual(result.records.map(r=>r.id),['answer']);
});
test('reading discussion changes include withdrawal and edit evidence in the correct workspace',async()=>{
 const {discussionKey}=await import('./reading-discussion.js');const h=harness();
 h.storage.reading_posts=[{$id:'reply',$createdAt:old,$updatedAt:now,workspaceId:discussionKey('text','class'),authorId:'student',dataJson:JSON.stringify({parentId:'question',content:'Revised',withdrawn:true})},{$id:'other',$updatedAt:now,workspaceId:'elsewhere',authorId:'student',dataJson:'{}'}];
 const result=await h.call({source:'reading-posts',since:old});assert.equal(result.records.length,1);assert.equal(result.records[0].data.withdrawn,true);
});
