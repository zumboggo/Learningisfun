import {describe,it,expect} from 'vitest';
import {harness} from './reading-discussion-test-harness.mjs';
import {qftAction} from './qft.js';
function setup(){const h=harness();h.storage.class_sessions=[];h.storage.teacher_workspace=[];const call=(body,userId='teacher',role=userId==='teacher'?'teacher':'student',classes=['blue'])=>qftAction({body,userId,profile:{role,name:'Private Name'},memberClassIds:new Set(classes),db:h.db,databaseId:'main'});return {...h,call};}
async function start(){const h=setup();const {sessionId}=await h.call({action:'createQft',classId:'blue',title:'What makes a good question?'});const call=(action,fields={},user='teacher')=>h.call({action,sessionId,...fields},user);return {...h,call,sessionId};}
describe('QFT permissions, anonymity and votes',()=>{
 it('defaults to oral capture and never stores or returns question identities',async()=>{const h=await start();await expect(h.call('addQftQuestion',{content:'Why?'},'student')).rejects.toThrow('recording');const data=await h.call('addQftQuestion',{content:'  Why exactly?  '});expect(data.config.votesPerStudent).toBe(5);expect(data.config.allowStackedVotes).toBe(true);expect(data.questions[0].content).toBe('  Why exactly?  ');const state=JSON.parse(h.storage.teacher_workspace[0].dataJson);expect(state.questions[0]).not.toHaveProperty('authorId');expect(JSON.stringify(data.questions)).not.toContain('Private Name');await expect(h.call('voteQft',{questionId:data.questions[0].id,delta:1},'student')).rejects.toThrow('closed');});
 it('permits late questions and replies during voting; hides totals until closed',async()=>{const h=await start();await h.call('updateQft',{settings:{studentQuestions:true,studentReplies:true,votingOpen:true}});const q=(await h.call('addQftQuestion',{content:'Late question'},'student')).questions[0];let data=await h.call('replyQft',{questionId:q.id,content:'An idea'},'student');expect(data.replies[0].label).toBe('Anonymous');expect(data.replies[0]).not.toHaveProperty('authorId');data=await h.call('voteQft',{questionId:q.id,delta:1},'student');expect(data.questions[0]).not.toHaveProperty('votes');expect(data.remaining).toBe(4);data=await h.call('updateQft',{settings:{votingOpen:false,anonymousReplies:false}});expect(data.questions[0].votes).toBe(1);expect(data.replies[0].label).toBe('Private Name');data=await h.call('replyQft',{questionId:q.id,content:'We think…'});expect(data.replies[1].label).toBe('Teacher');await expect(h.call('voteQft',{questionId:q.id,delta:-1},'student')).rejects.toThrow('closed');});
 it('enforces total allowance under concurrent requests and allows reallocation',async()=>{const h=await start();const q=(await h.call('addQftQuestion',{content:'Question'})).questions[0];await h.call('updateQft',{settings:{votingOpen:true,votesPerStudent:1}});const results=await Promise.allSettled([h.call('voteQft',{questionId:q.id,delta:1},'student'),h.call('voteQft',{questionId:q.id,delta:1},'student')]);expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);const data=await h.call('voteQft',{questionId:q.id,delta:-1},'student');expect(data.remaining).toBe(1);await expect(h.call('voteQft',{questionId:q.id,delta:-1},'student')).rejects.toThrow('not available');});
 it('enforces stacking toggle and prevents invalidating existing ballots',async()=>{const h=await start();const q=(await h.call('addQftQuestion',{content:'Question'})).questions[0];await h.call('updateQft',{settings:{votingOpen:true,allowStackedVotes:false}});await h.call('voteQft',{questionId:q.id,delta:1},'student');await expect(h.call('voteQft',{questionId:q.id,delta:1},'student')).rejects.toThrow('not available');await h.call('updateQft',{settings:{allowStackedVotes:true}});await h.call('voteQft',{questionId:q.id,delta:1},'student');await expect(h.call('updateQft',{settings:{allowStackedVotes:false}})).rejects.toThrow('Existing votes');await expect(h.call('updateQft',{settings:{votesPerStudent:1}})).rejects.toThrow('Existing votes');});
 it('rejects outsiders, parent participation and student controls',async()=>{const h=await start();await expect(h.call('updateQft',{settings:{votingOpen:true}},'student')).rejects.toThrow('Teacher');await expect(qftAction({body:{action:'readQft',sessionId:h.sessionId},profile:{role:'parent'},userId:'parent',memberClassIds:new Set(['blue']),db:h.db,databaseId:'main'})).rejects.toThrow('Class access');await expect(qftAction({body:{action:'readQft',sessionId:h.sessionId},profile:{role:'student'},userId:'other',memberClassIds:new Set(['red']),db:h.db,databaseId:'main'})).rejects.toThrow('Class access');});
});
it('lets students and teachers switch and clear a shared question type without names',async()=>{
 const h=await start();const q=(await h.call('addQftQuestion',{content:'Why?'})).questions[0];
 expect(q.questionType).toBeUndefined();
 let result=await h.call('classifyQftQuestion',{questionId:q.id,questionType:'closed'},'student');
 expect(result.questions[0].questionType).toBe('closed');
 result=await h.call('classifyQftQuestion',{questionId:q.id,questionType:'open'});
 expect(result.questions[0].questionType).toBe('open');
 result=await h.call('readQft',{},'student');expect(result.questions[0].questionType).toBe('open');
 result=await h.call('classifyQftQuestion',{questionId:q.id,questionType:null},'student');
 expect(result.questions[0].questionType).toBeNull();expect(result.questions[0]).not.toHaveProperty('authorId');
 await expect(h.call('classifyQftQuestion',{questionId:q.id,questionType:'anything'},'student')).rejects.toThrow('Choose closed');
 await expect(h.call('classifyQftQuestion',{questionId:'missing',questionType:'open'},'student')).rejects.toThrow('unavailable');
 await expect(qftAction({body:{action:'classifyQftQuestion',sessionId:h.sessionId,questionId:q.id,questionType:'open'},profile:{role:'student'},userId:'outsider',memberClassIds:new Set(['red']),db:h.db,databaseId:'main'})).rejects.toThrow('Class access');
});

it('gives the teacher and student independent equal ballots', async () => {
 const h = await start();
 const questionId = (await h.call('addQftQuestion', {content:'Why?'})).questions[0].id;
 await h.call('updateQft', {settings:{votingOpen:true, votesPerStudent:1}});
 for (const user of ['teacher','student']) {
  const vote = () => h.call('voteQft', {questionId,delta:1}, user);
  expect((await vote()).remaining).toBe(0);
  await expect(vote()).rejects.toThrow('all your votes');
 }
 const result = await h.call('updateQft', {settings:{votingOpen:false}});
 expect(result.questions[0].votes).toBe(2);
});

it('only lets the class teacher delete a question, removing replies and refunding all ballots',async()=>{
 const h=await start();const q=(await h.call('addQftQuestion',{content:'Delete me'})).questions[0];
 const other=(await h.call('addQftQuestion',{content:'Keep me'})).questions.find(item=>item.id!==q.id);
 await h.call('replyQft',{questionId:q.id,content:'Remove reply'});
 await h.call('replyQft',{questionId:other.id,content:'Keep reply'});
 await h.call('updateQft',{settings:{votingOpen:true}});
 for(const user of ['student','teacher']){
  await h.call('voteQft',{questionId:q.id,delta:1},user);
  await h.call('voteQft',{questionId:other.id,delta:1},user);
 }
 await expect(h.call('deleteQftQuestion',{questionId:q.id},'student')).rejects.toThrow('Class teacher required');
 const result=await h.call('deleteQftQuestion',{questionId:q.id});
 expect(result.questions.map(item=>item.id)).toEqual([other.id]);
 expect(result.replies.map(item=>item.content)).toEqual(['Keep reply']);
 expect(result.remaining).toBe(4);
 expect((await h.call('readQft',{},'student')).remaining).toBe(4);
 expect((await h.call('deleteQftQuestion',{questionId:q.id})).questions).toHaveLength(1);
});
