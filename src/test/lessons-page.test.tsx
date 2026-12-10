const navigate=vi.hoisted(()=>vi.fn());
const routeParams=vi.hoisted(()=>({classId:undefined as string|undefined,lessonId:undefined as string|undefined}));
vi.mock('react-router-dom',async importOriginal=>({...await importOriginal<typeof import('react-router-dom')>(),useNavigate:()=>navigate,useParams:()=>routeParams}));
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {LessonsPage} from '@/pages/LessonsPage';
const auth=vi.hoisted(()=>({isTeacher:false,user:{$id:'learner'}}));
const request=vi.hoisted(()=>vi.fn());
vi.mock('@/contexts/AuthContext',()=>({useAuth:()=>auth}));
vi.mock('@/services/learning-content.service',()=>({executeLearningContent:request}));
afterEach(()=>{cleanup();localStorage.clear();request.mockReset();routeParams.classId=undefined;routeParams.lessonId=undefined});
const item={id:'pilot',classId:'wl',title:'Annotated entry',className:'World Literature',minutes:13,objective:'Cite and assess a source.'};
it('restores an unsent entry and reports saved completion when coaching is unavailable',async()=>{
 auth.isTeacher=false;localStorage.setItem('lesson-draft:learner:wl:pilot','My entry');
 const player={lesson:{...item,stages:[],final:{title:'New source',source:'Source card',sourceUrl:'https://example.org',rubric:['Summary'],prompt:'Write your entry.',delayedCheck:'Try again.'}},state:{step:0,draft:'',submissions:[],outcome:''},revision:2};
 request.mockResolvedValueOnce({items:[item]}).mockResolvedValueOnce(player).mockResolvedValueOnce({...player,state:{...player.state,draft:'My entry',outcome:'Completed',submissions:[{text:'My entry'}]},warning:'Saved for review.'});
 render(<LessonsPage/>);fireEvent.click(await screen.findByText('Open lesson'));expect(await screen.findByRole('textbox')).toHaveValue('My entry');fireEvent.click(screen.getByText('Submit for feedback'));expect(await screen.findByText('Completed')).toBeVisible();expect(screen.getByText('Saved for review.')).toBeVisible();
});
it('lets a teacher inspect original and revised evidence for their section',async()=>{
 auth.isTeacher=true;request.mockResolvedValueOnce({items:[{...item,className:'Blue',courseName:'World Literature',releaseAt:'2026-11-09T00:00:00+08:00'},{...item,classId:'red',className:'Red',courseName:'World Literature',assignedOn:'2026-11-04'}]}).mockResolvedValueOnce({rubric:['Summary'],rows:[{name:'Example learner',studentId:'1',revision:3,state:{outcome:'Demonstrated with support',checks:[],step:4,submissions:[{text:'First draft'},{text:'Second draft',feedback:'Improved summary',criteria:[true]}]}}]});
 render(<LessonsPage/>);await screen.findAllByText('Annotated entry');
 const groups=screen.getByRole('region',{name:'Lessons by class'}).querySelectorAll('.teacher-section');
 expect(groups).toHaveLength(2);expect(groups[0]).toHaveAttribute('open');expect(groups[1]).not.toHaveAttribute('open');
 fireEvent.click(groups[1].querySelector('summary')!);
 expect(screen.getByText('Release: Nov 9, 2026')).toBeVisible();expect(screen.getByText('Assigned: Nov 4, 2026')).toBeVisible();
 fireEvent.click(within(groups[1] as HTMLElement).getByRole('button',{name:'Student progress'}));expect(request).toHaveBeenLastCalledWith(expect.objectContaining({classId:'red',action:'lessonRoster'}));fireEvent.click(await screen.findByText(/Example learner/));expect(screen.getByText('First draft')).toBeVisible();expect(screen.getByText('Second draft')).toBeVisible();expect(screen.getByText('Improved summary')).toBeVisible();
});

it('shows the labeled model for teaching and folds it for the next recall question',async()=>{
 auth.isTeacher=false;
 const stage={title:'Leave a trail',shortTitle:'Cite a source',modelRows:[['Citation','Spar, Ira.']],questions:[{prompt:'First check'},{prompt:'Fresh check'}]};
 const lesson={...item,stages:[stage],final:{shortTitle:'Write your entry'}};
 const state={step:0,misses:0,checks:[],draft:'',submissions:[],outcome:'',notice:''};
 request.mockResolvedValueOnce({items:[item]}).mockResolvedValueOnce({lesson,state,revision:0}).mockResolvedValueOnce({lesson,state:{...state,step:1},revision:1});
 render(<LessonsPage/>);fireEvent.click(await screen.findByText('Open lesson'));
 const model=(await screen.findByText('Worked example')).closest('details');
 expect(model).toHaveAttribute('open');expect(screen.getByText('Spar, Ira.')).toBeVisible();
 fireEvent.change(screen.getByLabelText('Your answer'),{target:{value:'Spar'}});fireEvent.click(screen.getByText('Check answer'));
 await screen.findByText('Fresh check');expect(screen.getByText('Worked example').closest('details')).not.toHaveAttribute('open');
 fireEvent.click(screen.getByText('Worked example'));expect(screen.getByText('Spar, Ira.')).toBeVisible();
});

it('renders both real citation banks in sequence and advances after ordering each',async()=>{
 const {default:catalog}=await import('../../functions/learning-content/src/lesson-catalog.json');
 const l=catalog[0],questions=l.stages[1].questions;
 let step=2;
 const player=()=>({lesson:l,state:{step,misses:0,checks:[],draft:'',submissions:[],outcome:'',notice:''},revision:step});
 auth.isTeacher=false;
 request.mockImplementation(async b=>{if(b.action==='lessonLibrary')return {items:[{...item,id:l.id}]};if(b.action==='lessonAnswer'){expect(b.answer).toBe(questions[step-2].answers[0]);step++;}return player()});
 render(<LessonsPage/>);fireEvent.click(await screen.findByText('Open lesson'));
 for(const [i,q] of questions.entries()){
 await screen.findByText(q.prompt);expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
 if(!('pieces' in q))throw Error('Missing citation pieces');const pieces=q.pieces;
 const order=i===0?[3,2,0,4,1]:[2,4,1,3,0];
 for(const [pos,idx] of order.entries()){
 const piece=screen.getByRole('button',{name:pieces[idx]});
 const slot=screen.getByRole('button',{name:(pos+1)+' Place piece here'});
 if(i===0){fireEvent.click(piece);fireEvent.click(slot);}else{const dt={setData:vi.fn(),getData:()=>String(idx)};fireEvent.dragStart(piece,{dataTransfer:dt});fireEvent.drop(slot,{dataTransfer:dt});}}
 fireEvent.click(screen.getByText('Check answer'));
 }
 await screen.findByText(l.stages[2].questions[0].prompt);
});

it('places the diagram with the model and makes room for original writing before comparison',async()=>{
 const {default:catalog}=await import('../../functions/learning-content/src/lesson-catalog.json');
 const lesson=catalog.find(l=>l.id==='nested-quotes-evidence-v3')!;
 const question=lesson.stages[0].questions[1];if(!('rehearsal' in question)||!question.rehearsal)throw Error('Missing rehearsal');
 const state={step:0,misses:0,checks:[],draft:'',submissions:[],outcome:'',notice:''};
 auth.isTeacher=false;
 request.mockResolvedValueOnce({items:[{...item,id:lesson.id}]}).mockResolvedValueOnce({lesson,state,revision:0}).mockResolvedValueOnce({lesson,state:{...state,step:1},revision:1});
 render(<LessonsPage/>);fireEvent.click(await screen.findByText('Open lesson'));
 expect(await screen.findByRole('img',{name:/quotation-mark characters/i})).toHaveAttribute('src',expect.stringContaining('engagement-quote.webp'));
 fireEvent.change(screen.getByLabelText('Your answer'),{target:{value:'a wall'}});fireEvent.click(screen.getByText('Check answer'));
 const compare=await screen.findByText('Compare with a model');expect(compare).toBeDisabled();expect(screen.queryByText(question.rehearsal.sample)).toBeNull();
 fireEvent.change(screen.getByLabelText('Practice in your own words'),{target:{value:'The editor calls the paper “a window” into the school.'}});fireEvent.click(compare);expect(screen.getByText(question.rehearsal.sample)).toBeVisible();
});

it('filters assigned lessons by class and title, and clears an empty search',async()=>{
 auth.isTeacher=true;request.mockResolvedValueOnce({items:[
  {...item,classId:'history',className:'Section 1',courseName:'History'},
  {...item,id:'argument',title:'Making an argument',classId:'writing',className:'Section 1',courseName:'Writing'},
  {...item,id:'writing-2',title:'Editing an argument',classId:'writing-2',className:'Section 2',courseName:'Writing'},
 ]});
 render(<LessonsPage/>);await screen.findByText('Making an argument');
 const filter=screen.getByLabelText('Filter by class');
 expect(within(filter).getAllByRole('option').map(option=>option.textContent)).toEqual(['All classes','History','Writing · Section 1','Writing · Section 2']);
 fireEvent.change(filter,{target:{value:'history'}});expect(screen.queryByText('Making an argument')).toBeNull();expect(screen.getByText('Annotated entry')).toBeVisible();fireEvent.change(screen.getByLabelText('Search lessons'),{target:{value:'no match'}});expect(screen.getByText('No matching lessons')).toBeVisible();fireEvent.click(screen.getByText('Clear filters'));expect(screen.getByText('Making an argument')).toBeInTheDocument();
});
it('opens drafts directly without creating a record or requesting AI',async()=>{
 auth.isTeacher=true;request.mockImplementation(async b=>b.action==='lessonLibrary'?{items:[]}:b.action==='lessonBuilderLibrary'?{drafts:[{id:'draft',title:'A saved idea'}],classes:[]}:Promise.reject(Error('Unexpected mutation')));
 render(<LessonsPage/>);fireEvent.click(await screen.findByRole('button',{name:'Drafts'}));expect(navigate).toHaveBeenCalledWith('/create/lesson?resume=1');expect(request.mock.calls.every(([b])=>['lessonLibrary','lessonBuilderLibrary'].includes(b.action))).toBe(true);
});

it('opens previous lesson versions through a separate read-only library request',async()=>{
 auth.isTeacher=true;request.mockImplementation(async b=>({items:[{...item,id:b.previousVersions?'old':'new',title:b.previousVersions?'Earlier lesson':'Current lesson'}]}));
 render(<LessonsPage/>);await screen.findByText('Current lesson');
 fireEvent.click(screen.getByLabelText(/Previous lesson versions/));
 expect(await screen.findByText('Earlier lesson')).toBeVisible();expect(screen.queryByText('Current lesson')).toBeNull();
 expect(request).toHaveBeenLastCalledWith({action:'lessonLibrary',previousVersions:true});
});

it('lets Ethics 1 choices respond before rehearsal while explaining and preserving the check gate',async()=>{
 const {default:catalog}=await import('../../functions/learning-content/src/lesson-catalog.json');
 const lesson=catalog.find(l=>l.id==='ethics-reason-v2')!;
 const q=lesson.stages[0].questions[1],nextQuestion=lesson.stages[1].questions[0];
 if(!('options' in q)||!('options' in nextQuestion))throw Error('Expected Ethics 1 multiple-choice questions');
 auth.isTeacher=false;
 const state={step:1,misses:0,checks:[],draft:'',submissions:[],outcome:'',notice:''};
 request.mockResolvedValueOnce({items:[{...item,id:lesson.id}]}).mockResolvedValueOnce({lesson,state,revision:1}).mockResolvedValueOnce({lesson,state:{...state,step:2},revision:2});
 render(<LessonsPage/>);fireEvent.click(await screen.findByText('Open lesson'));
 const choice=await screen.findByRole('radio',{name:q.options![0]});
 expect(choice).toBeEnabled();expect(screen.getByText(/You can select an answer below/)).toBeVisible();
 fireEvent.click(screen.getByText(q.options![0]));expect(choice).toBeChecked();
 const check=screen.getByRole('button',{name:'Check answer'});expect(check).toBeDisabled();
 fireEvent.change(screen.getByLabelText('Practice in your own words'),{target:{value:'One result does not establish the cause.'}});
 expect(check).toBeDisabled();fireEvent.click(screen.getByRole('button',{name:'Compare with a model'}));
 expect(check).toBeEnabled();expect(choice).toBeChecked();expect(screen.queryByText(/You can select an answer below/)).toBeNull();
 fireEvent.change(screen.getByLabelText('Practice in your own words'),{target:{value:'The meeting topic might also explain attendance.'}});
 expect(check).toBeDisabled();expect(choice).toBeChecked();
 fireEvent.click(screen.getByRole('button',{name:'Compare with a model'}));fireEvent.click(check);
 await screen.findByText(lesson.stages[1].questions[0].prompt);
 expect(screen.getByRole('button',{name:'Check answer'})).toBeDisabled();
 const next=screen.getByRole('radio',{name:nextQuestion.options![1]});fireEvent.click(next);expect(next).toBeChecked();
 expect(screen.getByRole('button',{name:'Check answer'})).toBeDisabled();
});

it('submits optional final practice with an empty entry and preserves the local draft',async()=>{
 auth.isTeacher=false;
 const player={lesson:{...item,finalOptional:true,stages:[],final:{title:'New source',source:'Source card',sourceUrl:'',rubric:[],prompt:'Write your entry.',delayedCheck:'Try again.'}},state:{step:0,draft:'',submissions:[],outcome:''},revision:2};
 request.mockResolvedValueOnce({items:[item]}).mockResolvedValueOnce(player).mockResolvedValueOnce({...player,state:{...player.state,outcome:'Completed',practiceSubmittedAt:'2026-11-10T00:00:00Z'}});
 render(<LessonsPage/>);fireEvent.click(await screen.findByText('Open lesson'));
 const submit=await screen.findByRole('button',{name:'Submit lesson without final application'});expect(submit).toBeEnabled();
 expect(screen.getByRole('button',{name:'Submit for feedback'})).toBeDisabled();
 localStorage.setItem('lesson-draft:learner:wl:pilot','Unsent work');fireEvent.click(submit);
 expect(await screen.findByRole('button',{name:'Lesson submitted without final application'})).toBeDisabled();
 expect(request).toHaveBeenLastCalledWith(expect.objectContaining({action:'lessonComplete',revision:2}));expect(localStorage.getItem('lesson-draft:learner:wl:pilot')).toBe('Unsent work');
});

it('opens an assigned lesson as a revision draft in Creator',async()=>{
 auth.isTeacher=true;navigate.mockClear();
 request.mockImplementation(async b=>{if(b.action==='lessonLibrary')return {items:[item]};if(b.action==='lessonEditAssigned')return {draftId:'revision-test',reused:false};throw Error('Unexpected '+b.action)});
 render(<LessonsPage/>);fireEvent.click(await screen.findByRole('button',{name:'Edit with AI'}));
 await vi.waitFor(()=>expect(navigate).toHaveBeenCalledWith('/create/lesson?draft=revision-test'));
 expect(request).toHaveBeenCalledWith({action:'lessonEditAssigned',lessonId:item.id,classId:item.classId});
 expect(request.mock.calls.some(([b])=>b.action==='lessonAssign')).toBe(false);
});

it('keeps an assigned lesson visible when opening a revision fails',async()=>{
 auth.isTeacher=true;request.mockImplementation(async b=>{if(b.action==='lessonLibrary')return {items:[item]};throw Error('Could not open revision. Please retry.')});
 render(<LessonsPage/>);fireEvent.click(await screen.findByRole('button',{name:'Edit with AI'}));expect(await screen.findByRole('alert')).toHaveTextContent('Could not open revision');expect(screen.getByText(item.title)).toBeVisible();expect(screen.getByRole('button',{name:'Edit with AI'})).toBeEnabled();
});

it('opens both AP Lang social lessons in their original player without requesting generic lesson assessment',async()=>{
 auth.isTeacher=false;
 request.mockResolvedValue({items:[{...item,classId:'88421c66-9cda-4002-8e15-086312b7805e',className:'AP Lang',courseName:'AP English'}]});
 render(<LessonsPage/>);
 for(const title of ['Shopping Cart','The Camera Was Also Feeling Generous']){
  const card=(await screen.findByRole('heading',{name:title})).closest('article')!;
  fireEvent.click(within(card).getByText('Open lesson'));
  await screen.findByLabelText('Why might a reasonable person find this persuasive?');
  expect(screen.getByText('The original post')).toBeVisible();
  expect(screen.getByText('Continue')).toBeDisabled();
  expect(request.mock.calls.every(([b])=>b.action==='lessonLibrary')).toBe(true);
  fireEvent.click(screen.getByText('← All lessons'));
 }
});
it('does not add AP Lang social lessons to another class or the archive',async()=>{
 const {withSocialLessons}=await import('@/services/social-rhetoric-lessons');
 expect(withSocialLessons([item])).toEqual([item]);
 const ap={...item,classId:'88421c66-9cda-4002-8e15-086312b7805e'};
 expect(withSocialLessons([ap],true)).toEqual([ap]);
 expect(withSocialLessons(withSocialLessons([ap]))).toHaveLength(3);
});


it('opens the linked lesson only within the authorized class library',async()=>{
 auth.isTeacher=false;routeParams.classId='wl';routeParams.lessonId='pilot';
 const lesson={...item,stages:[{title:'Direct lesson stage',explanation:'Read this',model:'Model',questions:[{prompt:'Direct check',options:['Yes','No']}]}],final:{title:'Task'}};
 request.mockImplementation(async b=>b.action==='lessonLibrary'?{items:[item]}:{lesson,state:{step:0,draft:'',checks:[],submissions:[],outcome:''},revision:0});
 render(<LessonsPage/>);expect(await screen.findByText('Direct check')).toBeVisible();
 expect(request).toHaveBeenCalledWith({action:'lessonRead',citationBuilder:true,classId:'wl',lessonId:'pilot'});
 fireEvent.click(screen.getByText('← All lessons'));expect(navigate).toHaveBeenCalledWith('/lessons');
});
it('does not request a linked lesson outside the returned class library',async()=>{
 auth.isTeacher=false;routeParams.classId='other';routeParams.lessonId='pilot';request.mockResolvedValue({items:[item]});
 render(<LessonsPage/>);expect(await screen.findByRole('alert')).toHaveTextContent('not available');expect(request).toHaveBeenCalledTimes(1);
});

it('shows saved completion and refreshes the lesson list after earning every writing checkmark',async()=>{
 auth.isTeacher=false;
 const player={complete:false,lesson:{...item,stages:[],final:{title:'New source',source:'Source',rubric:['Summary'],prompt:'Write.',delayedCheck:'Recall.'}},state:{step:0,draft:'My entry',submissions:[],outcome:''},revision:0};
 let complete=false;
 request.mockImplementation(async b=>{
  if(b.action==='lessonLibrary')return {items:[{...item,complete}]};
  if(b.action==='lessonSubmit'){complete=true;return {...player,complete:true,state:{...player.state,submissions:[{text:'My entry',feedback:'Clear summary.',criteria:[true]}]}};}
  return player;
 });
 render(<LessonsPage/>);
 fireEvent.click(await screen.findByText('Open lesson'));
 fireEvent.click(await screen.findByText('Submit for feedback'));
 expect(await screen.findByText('✓ Complete — you have met all the writing criteria.')).toBeVisible();
 fireEvent.click(screen.getByText('← All lessons'));
 expect(await screen.findByText('Complete')).toBeVisible();
});
