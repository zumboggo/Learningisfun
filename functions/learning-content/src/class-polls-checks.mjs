import test from 'node:test';
import assert from 'node:assert/strict';
import { classPollAction } from './class-polls.js';
function fixture() {
  const rows = {classes: new Map([['class', {$id:'class',teacherId:'teacher',courseName:'English',name:'Period 1'}]]), class_members:new Map([['m',{$id:'m',classId:'class',userId:'student',role:'student'}]]),class_polls:new Map(),class_poll_votes:new Map()};
  let sequence=0;
  const db = {
    async getDocument(_d,c,id){const row=rows[c].get(id);if(!row)throw Object.assign(Error('missing'),{code:404});return structuredClone(row);},
    async createDocument(_d,c,id,data,permissions){if(rows[c].has(id))throw Object.assign(Error('exists'),{code:409}); const row={...data,$id:id,$updatedAt:String(++sequence),$permissions:permissions};rows[c].set(id,row);return structuredClone(row);},
    async updateDocument(_d,c,id,data,permissions){const row={...rows[c].get(id),...data,$updatedAt:String(++sequence),...(permissions?{$permissions:permissions}:{})};rows[c].set(id,row);return structuredClone(row);},
    async listDocuments(_d,c,queries){let documents=[...rows[c].values()];for(const raw of queries){const q=JSON.parse(raw);if(q.method==='equal')documents=documents.filter(r=>q.values.includes(r[q.attribute]));}return {documents,total:documents.length};}
  };
  const call = (body, who='teacher', member=true) => classPollAction({body:{classId:'class',...body},profile:{role:who==='teacher'?'teacher':who==='parent'?'parent':'student'},userId:who,memberClassIds:new Set(member?['class']:[]),db,databaseId:'main'});
  return {call,rows};
}
test('access control, private permissions and valid choice bounds',async()=>{
 const {call,rows}=fixture();
 await assert.rejects(call({action:'readClassPoll'},'outsider',false),{code:403});
 await assert.rejects(call({action:'readClassPoll'},'parent'),{code:403});
 await assert.rejects(call({action:'startClassPoll',question:'',options:['A','B']},'student'),{code:403});
 await assert.rejects(call({action:'startClassPoll',question:'',options:['A']}),{code:400});
 const {poll}=await call({action:'startClassPoll',question:'Choose',options:['A','B']});
 assert.deepEqual(poll.$permissions,['read("user:teacher")','read("user:student")']);
 await assert.rejects(call({action:'voteClassPoll',roundId:poll.roundId,choice:2},'student'),{code:400});
 const {vote}=await call({action:'voteClassPoll',roundId:poll.roundId,choice:1},'student');
 assert.deepEqual(vote.$permissions,['read("user:teacher")']);
 assert.equal(rows.class_poll_votes.size,1);
});
test('one vote per round, retries are safe, new rounds reset and stale submissions fail',async()=>{
 const {call,rows}=fixture();
 const {poll}=await call({action:'startClassPoll',question:'',options:['1','2','3','4']});
 const payload={action:'voteClassPoll',roundId:poll.roundId,choice:0};
 const results=await Promise.all([call(payload,'student'),call({...payload,choice:1},'student')]);
 assert.equal(results[0].vote.$id,results[1].vote.$id);
 assert.equal(rows.class_poll_votes.size,1);
 assert.equal((await call({action:'readClassPoll'})).votes.length,1);
 await assert.rejects(call({action:'closeClassPoll',roundId:poll.roundId},'student'),{code:403});
 await call({action:'closeClassPoll',roundId:poll.roundId});
 await assert.rejects(call(payload,'student'),{code:409});
 const next=await call({action:'startClassPoll',question:'Next',options:['A','B']});
 assert.notEqual(next.poll.roundId,poll.roundId);
 assert.deepEqual((await call({action:'readClassPoll'},'student')).votes,[]);
 await assert.rejects(call(payload,'student'),{code:409});
 await assert.rejects(call({action:'closeClassPoll',roundId:poll.roundId}),{code:409});
 await call({...payload,roundId:next.poll.roundId},'student');
 assert.equal((await call({action:'readClassPoll'})).votes.length,1);
});
