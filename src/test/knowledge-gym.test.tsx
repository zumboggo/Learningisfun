import {render,screen,fireEvent,waitFor,cleanup,within} from '@testing-library/react';
import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import {MemoryRouter} from 'react-router-dom';
import {KnowledgeGymPage} from '@/pages/KnowledgeGymPage';
import {apLangBonusClassId} from '../../functions/learning-content/src/gym-milestones.js';
const {request,storage}=vi.hoisted(()=>({request:vi.fn(),storage:{get:vi.fn(),put:vi.fn(),delete:vi.fn()}}));
vi.mock('@/services/learning-content.service',()=>({executeLearningContent:request}));
vi.mock('@/contexts/AuthContext',()=>({useAuth:()=>({user:{$id:'learner'},isTeacher:false})}));
vi.mock('@/db/schema',()=>({db:{app_metadata:storage}}));
const activity={id:'a',version:1,target:'claim',standard:'4.A',title:'Library letter',genre:'letter',context:'A student writes to the board.',passage:'The library closes before commuters arrive.',source:'Original classroom scenario.',prompt:'Write a claim with evidence.',teach:'',criteria:['A defensible claim','Relevant evidence','A clear connection'],partial:false};
const learner=()=>({enabled:true,week:'2026-11-30',available:2,session:{week:'2026-11-30',number:1,items:[{activity,support:false,reason:'Build independent evidence',attemptId:null}]},attempts:[null],summary:[]});
function open(){render(<MemoryRouter><KnowledgeGymPage/></MemoryRouter>);}
beforeEach(()=>{vi.clearAllMocks();storage.get.mockResolvedValue(undefined);storage.put.mockResolvedValue(undefined);storage.delete.mockResolvedValue(undefined);});
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
describe('Knowledge Gym',()=>{
 it('blocks pastes and drops only in student answer fields, leaving drafts intact',async()=>{
   request.mockImplementation(async b=>b.action==='gymLibrary'?{items:[{id:'class',name:'AP Lang',enabled:true}]}:learner());
   open();
   const input=await screen.findByLabelText('Your response');
   await waitFor(()=>expect(input).toBeEnabled());
   fireEvent.change(input,{target:{value:'Own idea'}});
   expect(fireEvent.paste(input)).toBe(false);
   expect(fireEvent.drop(input)).toBe(false);
   expect(fireEvent.copy(input)).toBe(true);
   expect(input).toHaveValue('Own idea');
   expect(screen.getByText(/Please type your own answer/)).toBeVisible();
 });
 it('restores account-scoped drafts and keeps them when submission fails',async()=>{storage.get.mockResolvedValue({value:'My saved reasoning'});request.mockImplementation(async b=>{if(b.action==='gymLibrary')return {items:[{id:'class',name:'AP Lang',enabled:true}]};if(b.action==='gymSubmit')throw Error('Connection interrupted');return learner();});open();const input=await screen.findByLabelText('Your response');await waitFor(()=>expect(input).toHaveValue('My saved reasoning'));expect(storage.get).toHaveBeenCalledWith('gym-draft:learner:class:2026-11-30:1:0:a');fireEvent.change(input,{target:{value:'Revised reasoning'}});await waitFor(()=>expect(storage.put).toHaveBeenCalledWith({key:expect.stringContaining('learner:class:'),value:'Revised reasoning'}));fireEvent.click(screen.getByText('Submit response'));await screen.findByText(/Connection interrupted/);expect(storage.delete).not.toHaveBeenCalled();expect(input).toHaveValue('Revised reasoning');});
 it('records help before revealing teaching and labels supported work',async()=>{let helped=false;request.mockImplementation(async b=>{if(b.action==='gymLibrary')return {items:[{id:'class',name:'AP Lang',enabled:true}]};if(b.action==='gymHelp'){helped=true;return {ok:true};}const d=learner();if(helped){d.session.items[0].support=true;d.session.items[0].activity={...activity,teach:'Explain why the fact supports your claim.'};}return d;});open();fireEvent.click(await screen.findByText('Show a teaching hint'));await screen.findByText('Explain why the fact supports your claim.');expect(request).toHaveBeenCalledWith({action:'gymHelp',classId:'class',index:0});expect(screen.getByText(/recorded as supported/)).toBeVisible();});
 it('shows teacher approval controls without exposing student submission UI',async()=>{request.mockImplementation(async b=>b.action==='gymLibrary'?{items:[{id:'class',name:'AP Lang',enabled:false}]}:{teacher:true,revision:0,config:{enabled:false,priorities:['claim'],approved:{}},activities:[{...activity,anchor:'Accept defensible alternatives.'}],targets:[],standards:[],heldOut:[],budget:{limit:5}});open();fireEvent.click(await screen.findByText('Activities & approval'));await screen.findByText('Pilot awaiting your review');expect(screen.getByText('Approve this version')).toBeInTheDocument();expect(screen.queryByText('Submit response')).toBeNull();fireEvent.click(screen.getByText('Approve this version'));await waitFor(()=>expect(request).toHaveBeenCalledWith({action:'gymApprove',classId:'class',activityId:'a',approved:true,revision:0}));});
});

it('runs a teacher-only pilot with saved answers, feedback, and isolated scheduling',async()=>{
 const item={id:'camera-exigence',track:'rhetoric-exigence',kind:'rhetoric',skill:'Exigence',standard:'1.A',variant:'camera',prompt:'What prompted this post?',anchor:'Criticism of filming kindness.',hint:'Identify the trigger.',criteria:['Identifies the trigger.']};
 request.mockImplementation(async b=>b.action==='gymLibrary'?{items:[{id:'class',name:'AP Lang',enabled:false}]}:b.action==='gymPreviewBank'?{items:[item]}:b.action==='gymPreviewAssess'?{verdict:'demonstrated',feedback:'You identified the criticism. Keep distinguishing it from purpose.',criteria:[{result:'met',evidence:'Criticism'}]}:{teacher:true,revision:0,config:{enabled:false,priorities:[],approved:{}},activities:[],targets:[],standards:[],heldOut:[]});
 open();await waitFor(()=>expect(screen.getByText('Train Now')).toBeEnabled());fireEvent.click(screen.getByText('Train Now'));
 const dialog=screen.getByRole('dialog',{name:'Knowledge Gym teacher pilot'});expect(dialog).toHaveAttribute('open');
 expect(fireEvent.paste(screen.getByLabelText('Your answer'))).toBe(true);
 fireEvent.change(screen.getByLabelText('Your answer'),{target:{value:'Criticism of filming the kindness prompted the post.'}});
 fireEvent.click(screen.getByText('Get feedback'));
 await screen.findByText('You identified the criticism. Keep distinguishing it from purpose.');
 expect(screen.getByText('Good')).toBeVisible();
 fireEvent.click(screen.getByRole('button',{name:'Next question'}));
 await screen.findByText('A good place to pause.');
 expect(storage.put).toHaveBeenCalledWith({key:'gym-pilot:v1:learner:class',value:expect.stringContaining('rhetoric-exigence')});
 const saved=storage.put.mock.calls.map(([v])=>JSON.parse(v.value)).find(v=>v.attempts?.length===1);expect(saved.cards['rhetoric-exigence']).toBeTruthy();
 fireEvent.click(screen.getByText('Close preview'));expect(dialog).not.toHaveAttribute('open');
 expect(request.mock.calls.every(([b])=>['gymLibrary','gymRead','gymPreviewBank','gymPreviewAssess'].includes(b.action))).toBe(true);
});
it('keeps the new teacher design preview out of student practice',async()=>{
 request.mockImplementation(async b=>b.action==='gymLibrary'?{items:[{id:'class',name:'AP Lang',enabled:true}]}:learner());
 open();await screen.findByLabelText('Your response');
 expect(screen.queryByText('Train Now')).toBeNull();
 expect(screen.queryByText('Train & preview')).toBeNull();
});

it('preserves the pilot answer when AI feedback fails and does not schedule it',async()=>{
 const item={id:'word',track:'vocab-ethos',kind:'vocabulary',skill:'ethos',standard:'Vocabulary foundation',variant:'ethos',prompt:'What is ethos?',anchor:'Credibility.',hint:'Think credibility.',criteria:['Meaning']};
 request.mockImplementation(async b=>{if(b.action==='gymLibrary')return {items:[{id:'class',name:'AP Lang',enabled:false}]};if(b.action==='gymPreviewBank')return {items:[item]};if(b.action==='gymPreviewAssess')throw Error('Provider unavailable');return {teacher:true,revision:0,config:{enabled:false,priorities:[],approved:{}},activities:[],targets:[],standards:[],heldOut:[]};});
 open();await waitFor(()=>expect(screen.getByText('Train Now')).toBeEnabled());fireEvent.click(screen.getByText('Train Now'));fireEvent.change(screen.getByLabelText('Your answer'),{target:{value:'Credibility of the speaker.'}});fireEvent.click(screen.getByText('Get feedback'));await screen.findByText(/Provider unavailable/);expect(screen.getByLabelText('Your answer')).toHaveValue('Credibility of the speaker.');expect(storage.put.mock.calls.every(([v])=>JSON.parse(v.value).attempts.length===0)).toBe(true);
});

it('offers seven areas to students and uses server-saved reviews without teacher controls',async()=>{
 const item={id:'writing-01-use-v1-1',track:'writing-01-use',area:'clarity',kind:'writing',skill:'Repairing a comma splice',standard:'Writing practice',variant:'one',prompt:'Repair the comma splice.',hint:'Separate the independent clauses.',criteria:['Repairs the boundary.']};
 const state={version:1,cards:{},attempts:[]};
 request.mockImplementation(async b=>{
  if(b.action==='gymLibrary')return {items:[{id:'class',name:'AP Lang',enabled:false}]};
  if(b.action==='gymRead')return {training:true,enabled:false};
  if(b.action==='gymTrainRead')return {items:[item],state};
  if(b.action==='gymTrainAssess')return {verdict:'demonstrated',feedback:'Your semicolon separates two complete clauses.',criteria:[{result:'met',evidence:';'}]};
  if(b.action==='gymTrainRate')return {state:{...state,cards:{[item.track]:JSON.stringify({due:'2099-01-01',stability:8,difficulty:1,reps:1,scheduled_days:8,last_review:new Date().toISOString()})},attempts:[{id:b.requestId,itemId:item.id,track:item.track,variant:item.variant,at:new Date().toISOString(),answer:'It rained; we stayed inside.',rating:4,feedback:{verdict:'demonstrated',feedback:'Clear.'},assessor:'ai',supported:false}]}};
 });
 open();await waitFor(()=>expect(screen.getByRole('button',{name:'Train Now'})).toBeEnabled());
 expect(screen.getByText('Don’t skip brain day.')).toBeVisible();expect(screen.getByAltText(/cheerful pink brain/)).toHaveAttribute('src',import.meta.env.BASE_URL+'images/knowledge-gym/brain-day.webp');expect(screen.getAllByRole('button',{pressed:false})).toHaveLength(7);
 fireEvent.click(screen.getByRole('button',{name:/Write clear, correct sentences/}));
 fireEvent.click(screen.getByRole('button',{name:'Train Now'}));
 await screen.findByRole('dialog',{name:'Knowledge Gym training'});
 expect(screen.queryByText('Teacher self-review')).toBeNull();
 fireEvent.change(screen.getByLabelText('Your answer'),{target:{value:'It rained; we stayed inside.'}});fireEvent.click(screen.getByText('Get feedback'));
 await screen.findByText('Your semicolon separates two complete clauses.');fireEvent.click(screen.getByRole('button',{name:'Change rating'}));fireEvent.click(screen.getByRole('button',{name:'Easy'}));
 await screen.findByText('A good place to pause.');expect(request).toHaveBeenCalledWith(expect.objectContaining({action:'gymTrainRate',rating:4}));
 fireEvent.click(screen.getByText('Finish training'));fireEvent.click(screen.getByRole('button',{name:'Progress'}));
 expect(screen.getByText('Repairing a comma splice')).toBeInTheDocument();
});

it('preserves an unfinished answer when switching to another area and back',async()=>{
 const base={kind:'writing',standard:'Writing practice',variant:'one',hint:'Try again.',anchor:'A clear response.',criteria:['Clear']};
 const items=[{...base,id:'clarity',track:'clarity',area:'clarity',skill:'Sentence repair',prompt:'Repair this sentence.'},{...base,id:'ideas',track:'ideas',area:'ideas',skill:'A claim',prompt:'Write a claim.'}];
 request.mockImplementation(async b=>b.action==='gymLibrary'?{items:[{id:'class',name:'AP Lang'}]}:b.action==='gymPreviewBank'?{items}:{teacher:true,config:{enabled:false,priorities:[],approved:{}},activities:[],targets:[],standards:[],heldOut:[]});
 open();await waitFor(()=>expect(screen.getByText('Train Now')).toBeEnabled());
 fireEvent.click(screen.getByRole('button',{name:/Write clear, correct sentences/}));fireEvent.click(screen.getByText('Train Now'));
 fireEvent.change(screen.getByLabelText('Your answer'),{target:{value:'Keep my unfinished sentence.'}});fireEvent.click(screen.getByText('Close preview'));
 fireEvent.click(screen.getByRole('button',{name:/Develop and test ideas/}));fireEvent.click(screen.getByText('Train Now'));await screen.findByText('Write a claim.');fireEvent.click(screen.getByText('Close preview'));
 fireEvent.click(screen.getByRole('button',{name:/Write clear, correct sentences/}));fireEvent.click(screen.getByText('Train Now'));expect(screen.getByLabelText('Your answer')).toHaveValue('Keep my unfinished sentence.');
});

it('shows World Literature training without AP weekly workouts',async()=>{
 request.mockImplementation(async b=>b.action==='gymLibrary'?{items:[{id:'lit',name:'World Literature · Blue Sect. 2'}]}:b.action==='gymTrainRead'?{items:[],state:{version:1,cards:{},attempts:[]}}:{training:true,trainingOnly:true,enabled:false});
 open();await waitFor(()=>expect(screen.getByRole('button',{name:'Train Now'})).toBeEnabled());
 expect(screen.getByRole('option',{name:'World Literature · Blue Sect. 2'})).toBeInTheDocument();
 expect(screen.queryByText('Earlier weekly workouts & evidence')).toBeNull();
 expect(screen.queryByText(/AP Lang/)).toBeNull();
});

it('shows recovered feedback and restores the original draft without assessing or rating it',async()=>{
 const item={id:'repair',track:'repair',area:'clarity',kind:'writing',skill:'Sentence repair',standard:'Writing practice',variant:'one',prompt:'Repair this sentence.',hint:'Separate clauses.',criteria:['Clear']};
 const draft={itemId:item.id,answer:'It rained; we stayed home.',requestId:'old-local-id',supported:false};
 storage.get.mockResolvedValue({value:JSON.stringify({version:1,cards:{},attempts:[],draft})});
 const pending={...draft,requestId:'recovered-id',responseKey:'gym-train-response:abc',at:'2026-12-07T01:51:57.876Z',recovered:true,assessor:'ai',feedback:{verdict:'demonstrated',feedback:'Both clauses are complete.',criteria:[{result:'met',evidence:';'}]}};
 request.mockImplementation(async b=>b.action==='gymLibrary'?{items:[{id:'class',name:'World Literature'}]}:b.action==='gymTrainRead'?{items:[item],state:{version:1,cards:{},attempts:[]},pending:[pending]}:{training:true,trainingOnly:true});
 open();await screen.findByText('Saved answers & feedback · 1');
 expect(request.mock.calls.some(([b])=>['gymTrainAssess','gymTrainRate'].includes(b.action))).toBe(false);
 fireEvent.click(screen.getByText('Train Now'));await screen.findByRole('region',{name:'Response feedback'});
 expect(screen.getByText('Both clauses are complete.')).toBeVisible();
 expect(screen.queryByText('Get feedback')).toBeNull();
 expect(request.mock.calls.some(([b])=>['gymTrainAssess','gymTrainRate'].includes(b.action))).toBe(false);
});

it('retries feedback with the same saved request and keeps API errors separate from local-save errors',async()=>{
 const item={id:'repair',track:'repair',area:'clarity',kind:'writing',skill:'Sentence repair',standard:'Writing practice',variant:'one',prompt:'Repair this sentence.',hint:'Separate clauses.',criteria:['Clear']};let calls=0;
 request.mockImplementation(async b=>{if(b.action==='gymLibrary')return {items:[{id:'class',name:'World Literature'}]};if(b.action==='gymTrainRead')return {items:[item],state:{version:1,cards:{},attempts:[]}};if(b.action==='gymTrainAssess'){if(++calls===1)throw Error('Save interrupted');return {verdict:'uncertain',feedback:'Saved for review.',criteria:[{result:'uncertain',evidence:''}]};}return {training:true,trainingOnly:true};});
 open();await waitFor(()=>expect(screen.getByText('Train Now')).toBeEnabled());fireEvent.click(screen.getByText('Train Now'));fireEvent.change(screen.getByLabelText('Your answer'),{target:{value:'My answer.'}});fireEvent.click(screen.getByText('Get feedback'));await screen.findByText('Save interrupted');expect(screen.queryByText('Retry saving')).toBeNull();
 fireEvent.click(screen.getByText('Get feedback'));await screen.findByText('Saved for review.');
 const submissions=request.mock.calls.filter(([b])=>b.action==='gymTrainAssess').map(([b])=>b);expect(submissions).toHaveLength(2);expect(submissions[1]).toEqual(submissions[0]);expect(screen.getByText('Save for review')).toBeVisible();expect(screen.queryByRole('button',{name:'Easy'})).toBeNull();
});

it('submits with Return but preserves Shift+Return and input-method confirmation',async()=>{
 const item={id:'repair',track:'repair',area:'clarity',kind:'writing',skill:'Sentence repair',standard:'Writing practice',variant:'one',prompt:'Repair this sentence.',hint:'Separate clauses.',criteria:['Clear']};
 request.mockImplementation(async b=>{if(b.action==='gymLibrary')return {items:[{id:'class',name:'World Literature'}]};if(b.action==='gymTrainRead')return {items:[item],state:{version:1,cards:{},attempts:[]}};if(b.action==='gymTrainAssess')return {verdict:'uncertain',feedback:'Saved for review.',criteria:[{result:'uncertain',evidence:''}]};return {training:true,trainingOnly:true};});
 open();await waitFor(()=>expect(screen.getByText('Train Now')).toBeEnabled());fireEvent.click(screen.getByText('Train Now'));
 const input=screen.getByLabelText('Your answer');
 expect(fireEvent.paste(input)).toBe(false);
 expect(fireEvent.drop(input)).toBe(false);
 fireEvent.keyDown(input,{key:'Enter'});
 fireEvent.change(input,{target:{value:'My sentence.'}});
 expect(fireEvent.keyDown(input,{key:'Enter',shiftKey:true})).toBe(true);
 expect(fireEvent.keyDown(input,{key:'Enter',isComposing:true})).toBe(true);
 expect(fireEvent.keyDown(input,{key:'Enter',keyCode:229})).toBe(true);
 fireEvent.keyDown(input,{key:'Enter',repeat:true});
 expect(request.mock.calls.filter(([b])=>b.action==='gymTrainAssess')).toHaveLength(0);
 expect(fireEvent.keyDown(input,{key:'Enter'})).toBe(false);
 fireEvent.keyDown(input,{key:'Enter'});
 await screen.findByText('Saved for review.');
 expect(request.mock.calls.filter(([b])=>b.action==='gymTrainAssess')).toHaveLength(1);
 expect(request).toHaveBeenCalledWith(expect.objectContaining({action:'gymTrainAssess',response:'My sentence.'}));
});

it.each([10,20,30])('shows the account total and celebrates the %i-prompt milestone after rating',async milestone=>{
 const item={id:'repair',track:'repair',area:'clarity',kind:'writing',skill:'Sentence repair',prompt:'Repair this sentence.',criteria:['Clear']};
 const state={version:1,cards:{},attempts:[]};
 const apLang=milestone===30;
 const classId=apLang?apLangBonusClassId:'lit';
 const createOscillator=vi.fn(()=>({type:'',frequency:{value:0},connect:vi.fn(),start:vi.fn(),stop:vi.fn()}));
 vi.stubGlobal('AudioContext',class {
  state='running';
  currentTime=0;
  destination={};
  resume=vi.fn().mockResolvedValue(undefined);
  close=vi.fn().mockResolvedValue(undefined);
  createOscillator=createOscillator;
  createGain=()=>({gain:{setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn(),exponentialRampToValueAtTime:vi.fn()},connect:vi.fn()});
 });
 request.mockImplementation(async b=>{
  if(b.action==='gymLibrary')return {items:[{id:classId,name:apLang?'AP Lang':'World Literature'}]};
  if(b.action==='gymTrainRead')return {items:[item],state,completedCount:milestone-1};
  if(b.action==='gymTrainAssess')return {verdict:'uncertain',feedback:'Ready for review.',criteria:[]};
  if(b.action==='gymTrainRate')return {state,completedCount:milestone,milestone};
  return {training:true,trainingOnly:true};
 });
 open();
 await waitFor(()=>expect(screen.getByRole('button',{name:'Train Now'})).toBeEnabled());
 fireEvent.click(screen.getByRole('button',{name:'Train Now'}));
 const training=screen.getByRole('dialog',{name:'Knowledge Gym training'});
 fireEvent.click(within(training).getByRole('button',{name:'Progress'}));
 const badgeBefore=milestone===10?10:30;
 expect(within(training).getByLabelText(`Next badge at ${badgeBefore} prompts`)).toHaveValue(milestone-1);
 expect(within(training).getByText(String(milestone-1))).toBeVisible();
 expect(createOscillator).not.toHaveBeenCalled();
 fireEvent.click(within(training).getByRole('button',{name:'Return to practice'}));
 fireEvent.change(within(training).getByLabelText('Your answer'),{target:{value:'I repaired the sentence.'}});
 fireEvent.click(within(training).getByRole('button',{name:'Get feedback'}));
 expect(await within(training).findByText('Ready for review.')).toBeVisible();
 expect(within(training).queryByText(/Congratulations/)).toBeNull();
 fireEvent.click(within(training).getByRole('button',{name:'Save for review'}));
 const heading=await within(training).findByRole('heading',{name:'Congratulations! You have completed '+milestone+' distinct prompts.'});
 expect(heading).toHaveFocus();
 expect(createOscillator).toHaveBeenCalledTimes(4);
 if(apLang)expect(within(training).getByText(/earned the full AP Lang bonus/)).toBeVisible();
 else expect(within(training).queryByText(/AP Lang bonus/)).toBeNull();
 fireEvent.click(within(training).getByRole('button',{name:'Continue training'}));
 fireEvent.click(within(training).getByRole('button',{name:'Progress'}));
 const badgeAfter=milestone===30?50:30;
 expect(within(training).getByLabelText(`Next badge at ${badgeAfter} prompts`)).toHaveValue(milestone);
 expect(within(within(training).getByRole('list',{name:'Prompt badges'})).getAllByText('Earned')).toHaveLength(milestone===30?2:1);
 expect(within(training).queryByText(/Congratulations/)).toBeNull();
});

it.each([
 {total:49, earned:2, next:50},
 {total:75, earned:4, next:100},
 {total:149, earned:5, next:150},
 {total:150, earned:6, next:undefined},
])('shows $earned earned badges when the saved account total is $total',async ({total,earned,next})=>{
 request.mockImplementation(async ({action})=>{
  if(action==='gymLibrary')return {items:[{id:'lit',name:'World Literature'}]};
  if(action==='gymTrainRead')return {items:[],state:{version:1,cards:{},attempts:[]},completedCount:total};
  return {training:true,trainingOnly:true};
 });
 open();
 const progress=await screen.findByRole('button',{name:'Progress'});
 await waitFor(()=>expect(progress).toBeEnabled());
 fireEvent.click(progress);
 const badges=within(screen.getByRole('list',{name:'Prompt badges'}));
 expect(badges.getAllByRole('listitem').map(badge=>Number(badge.querySelector('strong')?.textContent))).toEqual([10,30,50,75,100,150]);
 expect(badges.getAllByText('Earned')).toHaveLength(earned);
 if(next){
  expect(badges.getByText(String(next)).closest('li')).toHaveTextContent('Next');
  expect(screen.getByLabelText(`Next badge at ${next} prompts`)).toHaveValue(total);
 }else{
  expect(badges.queryByText('Locked')).toBeNull();
  expect(screen.queryByRole('progressbar')).toBeNull();
 }
 expect(screen.queryByText(/Congratulations/)).toBeNull();
 expect(request.mock.calls.every(([body])=>['gymLibrary','gymRead','gymTrainRead'].includes(body.action))).toBe(true);
});

describe('Train Now question controls',()=>{
 const items=['First','Second','Third','Fourth'].map((skill,n)=>({
  id:'task-'+n,track:'skill-'+n,variant:'one',area:n===3?'ideas':'clarity',
  kind:'writing',skill,prompt:skill+' question',hint:'Look for a subject.',criteria:['Clear'],
 }));
 const state={version:1,cards:{},attempts:[]};
 async function start(){
  request.mockImplementation(async b=>{
   if(b.action==='gymLibrary')return {items:[{id:'class',name:'World Literature'}]};
   if(b.action==='gymTrainRead')return {items,state,completedCount:0};
   if(b.action==='gymTrainAssess')return {verdict:'demonstrated',feedback:'A clear sentence.',criteria:[{result:'met',evidence:'It'}]};
   if(b.action==='gymTrainRate')return {state,completedCount:1};
   return {training:true,trainingOnly:true};
  });
  open();
  await waitFor(()=>expect(screen.getByText('Train Now')).toBeEnabled());
  fireEvent.click(screen.getByRole('button',{name:/Write clear, correct sentences/}));
  fireEvent.click(screen.getByText('Train Now'));
 }
 it('preserves multiple skipped drafts and hints, stays in focus and never submits or awards credit',async()=>{
  await start();
  fireEvent.change(screen.getByLabelText('Your answer'),{target:{value:'My first draft'}});
  fireEvent.click(screen.getByText('A small hint'));
  await screen.findByText(/Supported practice/);
  fireEvent.click(screen.getByText('Skip'));
  await screen.findByText('Second question');
  fireEvent.change(screen.getByLabelText('Your answer'),{target:{value:'Second draft'}});
  fireEvent.click(screen.getByText('Randomize'));
  await screen.findByText('Third question');
  fireEvent.click(screen.getByText('Randomize'));
  expect(screen.getByText(/last available question/)).toBeVisible();
  expect(screen.getByText('Third question')).toBeVisible();
  fireEvent.click(screen.getByText('Skip'));
  await screen.findByText('A good place to pause.');
  fireEvent.click(screen.getByText('Finish training'));
  expect(screen.getByText('Resume Second')).toBeVisible();
  fireEvent.click(screen.getByText('Resume First'));
  expect(screen.getByLabelText('Your answer')).toHaveValue('My first draft');
  expect(screen.getByText(/Supported practice/)).toBeVisible();
  expect(request.mock.calls.every(([b])=>['gymLibrary','gymRead','gymTrainRead','gymTrainHelp'].includes(b.action))).toBe(true);
  await waitFor(()=>expect(JSON.parse(storage.put.mock.calls.at(-1)![0].value).draft?.answer).toBe('My first draft'));
  const saved=JSON.parse(storage.put.mock.calls.at(-1)![0].value);
  expect(saved.parkedDrafts['task-1'].answer).toBe('Second draft');
  expect(saved.cards).toEqual({});
  expect(saved.attempts).toEqual([]);
 });
 it('uses feedback for a one-tap default and keeps rating changes separate from assessing',async()=>{
  await start();
  fireEvent.change(screen.getByLabelText('Your answer'),{target:{value:'It is clear.'}});
  fireEvent.click(screen.getByText('Get feedback'));
  await screen.findByText('Good');
  expect(request.mock.calls.filter(([b])=>b.action==='gymTrainRate')).toHaveLength(0);
  const next=screen.getByRole('button',{name:'Next question'});
  expect(next).toHaveFocus();
  fireEvent.click(next);
  await screen.findByText('Second question');
  expect(request).toHaveBeenCalledWith(expect.objectContaining({action:'gymTrainRate',rating:3,itemId:'task-0'}));
  fireEvent.click(screen.getByText('A small hint'));
  await screen.findByText(/Supported practice/);
  fireEvent.change(screen.getByLabelText('Your answer'),{target:{value:'It is clear too.'}});
  fireEvent.click(screen.getByText('Get feedback'));
  await screen.findByText('Hard');
  fireEvent.click(screen.getByText('Change rating'));
  expect(screen.queryByRole('button',{name:'Good'})).toBeNull();
  expect(screen.queryByRole('button',{name:'Easy'})).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Again'}));
  await screen.findByText('Third question');
  expect(request).toHaveBeenCalledWith(expect.objectContaining({action:'gymTrainRate',rating:1,itemId:'task-1'}));
  expect(request.mock.calls.filter(([b])=>b.action==='gymTrainAssess')).toHaveLength(2);
  expect(request.mock.calls.filter(([b])=>b.action==='gymTrainRate')).toHaveLength(2);
 });
 it('rechecks stale empty drafts and lets a learner intentionally review solved examples',async()=>{
  storage.get.mockResolvedValue({value:JSON.stringify({...state,draft:{itemId:items[0].id,requestId:'old',answer:'',supported:false}})});
  const evidence=Object.fromEntries(items.map(i=>[i.track,{days:['2025-01-01'],variants:['one']}]));
  request.mockImplementation(async b=>b.action==='gymLibrary'?{items:[{id:'class',name:'AP Language'}]}:
   b.action==='gymTrainRead'?{items,state:{...state,evidence}}:{training:true,trainingOnly:true});
  open();
  await waitFor(()=>expect(screen.getByText('Train Now')).toBeEnabled());
  fireEvent.click(screen.getByText('Train Now'));
  expect(screen.getByText('A good place to pause.')).toBeVisible();
  fireEvent.click(screen.getByText('Finish training'));
  fireEvent.click(screen.getByRole('checkbox',{name:/Include questions/}));
  fireEvent.click(screen.getByText('Train Now'));
  expect(screen.getByText('First question')).toBeVisible();
 });
});
