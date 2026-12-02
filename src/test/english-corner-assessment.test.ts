import {beforeEach,expect,it,vi} from 'vitest';
const {paid,records,session,answer}=vi.hoisted(()=>({paid:vi.fn(),records:new Map<string,unknown>(),session:{assignmentId:'assignment',teacherId:'teacher',title:'Helping',dueDate:'2026-12-02',deadline:'2026-12-02T16:00:00Z',prompts:['Why did you help?'],students:[{userId:'student',minSentences:2}]},answer:{type:'animated-attempt',assignmentId:'assignment',complete:true,writing:{question:0,submitted:true,text:'I helped my friend. He needed me.'}}}));
vi.mock('../../functions/learning-content/src/teacher-ai.js',()=>({paidCompletion:paid}));
vi.mock('../../functions/learning-content/src/teacher-workspace.js',()=>({
 atomic:vi.fn(),recordId:vi.fn(),fail:(message:string)=>{throw Error(message);},
 allRows:async(_db:unknown,_id:string,collection:string)=>collection==='teacher_workspace'?[{kind:'english-corner:assignment:2026-12-02',revision:1,dataJson:JSON.stringify(session)}]:[{$createdAt:'2026-12-02T15:00:00Z',userId:'student',dataJson:JSON.stringify(answer)}],
 readRecord:async(_db:unknown,_id:string,_owner:string,key:string)=>({value:records.get(key),revision:records.has(key)?1:0}),
 writeRecord:async(_db:unknown,_id:string,_owner:string,key:string,value:unknown)=>{records.set(key,value);},
}));
import {checkEnglishCornerSubmission} from '../../functions/learning-content/src/english-corner.js';
const args={db:{getDocument:async()=>({teacherId:'teacher',status:'active'})},databaseId:'db',pack:{script:'I: Help your friend.\nend'}};
beforeEach(()=>{records.clear();paid.mockReset();session.students[0].minSentences=2;answer.writing.text='I helped my friend. He needed me.';});
it('counts periods without calling AI or writing assessments',async()=>{const result=await checkEnglishCornerSubmission({...args},'assignment','student');expect(result?.status).toBe('Ready for review');expect(result?.periodCount).toBe(2);await checkEnglishCornerSubmission({...args},'assignment','student');expect(paid).not.toHaveBeenCalled();expect(records.size).toBe(0);});
it('keeps short answers for teacher review without paying for AI',async()=>{session.students[0].minSentences=5;const result=await checkEnglishCornerSubmission({...args},'assignment','student');expect(result?.status).toBe('Below period target');expect(result?.reason).toMatch(/2 of 5 periods/);expect(paid).not.toHaveBeenCalled();});
it('does not claim repeated punctuation is a good answer',async()=>{answer.writing.text='....';const result=await checkEnglishCornerSubmission({...args},'assignment','student');expect(result?.periodCount).toBe(4);expect(result?.status).toBe('Ready for review');expect(result?.reason).toMatch(/teacher will check/);expect(paid).not.toHaveBeenCalled();});
