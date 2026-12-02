import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {EnglishCornerTracking} from '../components/EnglishCornerTracking';
import {animatedCall} from '../services/animated-stories';
import {harness} from '../../functions/learning-content/src/english-corner-fixture.mjs';
import {ENGLISH_CORNER_CLASS_ID as classId} from '../../functions/learning-content/src/english-corner-model.js';
import {paidCompletion} from '../../functions/learning-content/src/teacher-ai.js';
vi.mock('../services/animated-stories',()=>({animatedCall:vi.fn()}));
vi.mock('../../functions/learning-content/src/teacher-ai.js',()=>({paidCompletion:vi.fn(()=>{throw Error('Paid AI must not run');})}));
const realNow=Date.now;
let h;
const seed=(id,extra={})=>h.put('episode_records','start-'+id+JSON.stringify(extra),{classId,userId:id,kind:'aa-start',dataJson:JSON.stringify({type:'animated-attempt',assignmentId:'assignment',revision:0,steps:[],...extra})});
beforeEach(()=>{
 h=harness();vi.mocked(animatedCall).mockReset();vi.mocked(paidCompletion).mockClear();
 vi.mocked(animatedCall).mockImplementation((action,body)=>h.call({action,...body}));
 HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};
});
afterEach(()=>{cleanup();Date.now=realNow;expect(paidCompletion).not.toHaveBeenCalled();});
async function openPreview(){render(<EnglishCornerTracking assignmentId="assignment" title="Our story"/>);fireEvent.click(screen.getByRole('button',{name:/Track English Corner/}));const button=await screen.findByRole('button',{name:'Assign to everyone who has started the episode'});await waitFor(()=>expect(button).toBeEnabled());fireEvent.click(button);return screen.findByRole('region',{name:'Started students preview'});}
it('walks the real server preview and confirm from the UI, defaults four, and preserves a two-sentence choice',async()=>{
 seed('student');seed('student',{revision:1});seed('other');
 h.put('users','offline',{name:'Offline learner'});h.put('class_members','offline',{classId,userId:'offline',role:'student'});
 const preview=await openPreview();expect(within(preview).getByText(/Add 2 students/)).toBeVisible();expect(within(preview).queryByText('Offline learner')).toBeNull();
 expect(within(preview).getByLabelText('Sentence requirement for Learner')).toHaveValue('4');expect(within(preview).getByLabelText('Sentence requirement for Other learner')).toHaveValue('4');
 expect((await h.call({action:'englishCornerRead'})).sessions).toHaveLength(0);
 fireEvent.change(within(preview).getByLabelText('Sentence requirement for Learner'),{target:{value:'2'}});
 Date.now=()=>Date.parse('2026-12-02T05:15:00Z');fireEvent.click(within(preview).getByRole('button',{name:'Confirm · assign 2 students for 24 hours'}));
 expect(await screen.findByText(/Tracking 2 students · shared deadline/)).toHaveTextContent('13:15 (China time)');
 const saved=(await h.call({action:'englishCornerRead'})).sessions[0];expect(saved.deadline).toBe('2026-12-03T05:15:00.000Z');expect(saved.students.map(s=>s.minSentences)).toEqual([2,4]);
 fireEvent.click(screen.getByRole('button',{name:'Assign to everyone who has started the episode'}));const empty=await screen.findByRole('region',{name:'Started students preview'});expect(within(empty).getByText(/Add 0 students/)).toBeVisible();expect(within(empty).getByRole('button',{name:/Confirm/})).toBeDisabled();
 fireEvent.click(within(empty).getByRole('button',{name:'Cancel preview'}));const row=screen.getByText('Learner',{selector:'strong'}).closest('article');fireEvent.click(within(row).getByText('Add a note'));fireEvent.change(within(row).getByLabelText('Review note for Learner'),{target:{value:'Absent'}});fireEvent.click(within(row).getByRole('button',{name:'Excuse'}));expect(await screen.findByText('Review decision saved.')).toBeVisible();expect((await h.call({action:'englishCornerRead'})).sessions[0].students[0].status).toBe('Excused');
});
it('surfaces a stale server preview without creating assignments',async()=>{
 seed('student');const preview=await openPreview();seed('other');fireEvent.click(within(preview).getByRole('button',{name:/Confirm/}));expect(await screen.findByRole('alert')).toHaveTextContent('Preview the students again');expect((await h.call({action:'englishCornerRead'})).sessions).toHaveLength(0);
});

it('keeps all four previous students visible while previewing and after adding seven starters',async()=>{
 const existing=[];
 for(let i=0;i<11;i++){const id='person'+i;h.put('users',id,{name:'Person '+i});h.put('class_members',id,{classId,userId:id,role:'student'});seed(id);if(i<4)existing.push({userId:id,minSentences:4});}
 await h.save(existing);const old=(await h.call({action:'englishCornerRead'})).sessions[0];
 const preview=await openPreview();expect(screen.getByText('All tracked students (4)')).toBeVisible();expect(within(preview).getByText('Add 7 students')).toBeVisible();expect(screen.getByRole('article',{name:'Tracking for Person 0'})).toBeVisible();
 fireEvent.click(within(preview).getByRole('button',{name:'Confirm · assign 7 students for 24 hours'}));expect(await screen.findByText('All tracked students (11)')).toBeVisible();expect(screen.getAllByRole('article')).toHaveLength(11);
 const row=screen.getByRole('article',{name:'Tracking for Person 0'});expect(row).toHaveTextContent('00:00');fireEvent.click(within(row).getByRole('button',{name:'Accept completion'}));await screen.findByText('Review decision saved.');
 const sessions=(await h.call({action:'englishCornerRead'})).sessions;const previous=sessions.find(s=>s.key===old.key);expect(previous.deadline).toBe(old.deadline);expect(previous.students[0].override).toBe('complete');expect(sessions.find(s=>s.mode==='rolling24').students).toHaveLength(7);
});
