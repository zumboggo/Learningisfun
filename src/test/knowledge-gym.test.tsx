import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import {MemoryRouter} from 'react-router-dom';
import {KnowledgeGymPage} from '@/pages/KnowledgeGymPage';
const {request,storage}=vi.hoisted(()=>({request:vi.fn(),storage:{get:vi.fn(),put:vi.fn(),delete:vi.fn()}}));
vi.mock('@/services/learning-content.service',()=>({executeLearningContent:request}));
vi.mock('@/contexts/AuthContext',()=>({useAuth:()=>({user:{$id:'learner'},isTeacher:false})}));
vi.mock('@/db/schema',()=>({db:{app_metadata:storage}}));
const activity={id:'a',version:1,target:'claim',standard:'4.A',title:'Library letter',genre:'letter',context:'A student writes to the board.',passage:'The library closes before commuters arrive.',source:'Original classroom scenario.',prompt:'Write a claim with evidence.',teach:'',criteria:['A defensible claim','Relevant evidence','A clear connection'],partial:false};
const learner=()=>({enabled:true,week:'2026-11-30',available:2,session:{week:'2026-11-30',number:1,items:[{activity,support:false,reason:'Build independent evidence',attemptId:null}]},attempts:[null],summary:[]});
function open(){render(<MemoryRouter><KnowledgeGymPage/></MemoryRouter>);}
beforeEach(()=>{vi.clearAllMocks();storage.get.mockResolvedValue(undefined);storage.put.mockResolvedValue(undefined);storage.delete.mockResolvedValue(undefined);});
afterEach(cleanup);
describe('Knowledge Gym',()=>{
 it('restores account-scoped drafts and keeps them when submission fails',async()=>{storage.get.mockResolvedValue({value:'My saved reasoning'});request.mockImplementation(async b=>{if(b.action==='gymLibrary')return {items:[{id:'class',name:'AP Lang',enabled:true}]};if(b.action==='gymSubmit')throw Error('Connection interrupted');return learner();});open();const input=await screen.findByLabelText('Your response');await waitFor(()=>expect(input).toHaveValue('My saved reasoning'));expect(storage.get).toHaveBeenCalledWith('gym-draft:learner:class:2026-11-30:1:0:a');fireEvent.change(input,{target:{value:'Revised reasoning'}});await waitFor(()=>expect(storage.put).toHaveBeenCalledWith({key:expect.stringContaining('learner:class:'),value:'Revised reasoning'}));fireEvent.click(screen.getByText('Submit response'));await screen.findByText(/Connection interrupted/);expect(storage.delete).not.toHaveBeenCalled();expect(input).toHaveValue('Revised reasoning');});
 it('records help before revealing teaching and labels supported work',async()=>{let helped=false;request.mockImplementation(async b=>{if(b.action==='gymLibrary')return {items:[{id:'class',name:'AP Lang',enabled:true}]};if(b.action==='gymHelp'){helped=true;return {ok:true};}const d=learner();if(helped){d.session.items[0].support=true;d.session.items[0].activity={...activity,teach:'Explain why the fact supports your claim.'};}return d;});open();fireEvent.click(await screen.findByText('Show a teaching hint'));await screen.findByText('Explain why the fact supports your claim.');expect(request).toHaveBeenCalledWith({action:'gymHelp',classId:'class',index:0});expect(screen.getByText(/recorded as supported/)).toBeVisible();});
 it('shows teacher approval controls without exposing student submission UI',async()=>{request.mockImplementation(async b=>b.action==='gymLibrary'?{items:[{id:'class',name:'AP Lang',enabled:false}]}:{teacher:true,revision:0,config:{enabled:false,priorities:['claim'],approved:{}},activities:[{...activity,anchor:'Accept defensible alternatives.'}],targets:[],standards:[],heldOut:[],budget:{limit:5}});open();fireEvent.click(await screen.findByText('Activities & approval'));await screen.findByText('Pilot awaiting your review');expect(screen.getByText('Approve this version')).toBeInTheDocument();expect(screen.queryByText('Submit response')).toBeNull();fireEvent.click(screen.getByText('Approve this version'));await waitFor(()=>expect(request).toHaveBeenCalledWith({action:'gymApprove',classId:'class',activityId:'a',approved:true,revision:0}));});
});

it('offers the design preview only in the teacher workspace without changing pilot settings',async()=>{
 request.mockImplementation(async b=>b.action==='gymLibrary'?{items:[{id:'class',name:'AP Lang',enabled:false}]}:{teacher:true,revision:0,config:{enabled:false,priorities:[],approved:{}},activities:[],targets:[],standards:[],heldOut:[]});
 open();fireEvent.click(await screen.findByText('Open fullscreen preview'));
 const dialog=screen.getByRole('dialog',{name:'Knowledge Gym design preview'});
 expect(dialog).toHaveAttribute('open');
 expect(screen.getByRole('button',{name:'Compare'})).toBeDisabled();
 fireEvent.change(screen.getByLabelText('Your answer'),{target:{value:'Criticism of filming the kindness prompted the post.'}});
 fireEvent.click(screen.getByRole('button',{name:'Compare'}));
 expect(screen.getByText('Example comparison · no assessment or progress recorded')).toBeVisible();
 fireEvent.click(screen.getByText('Revisit my answer'));
 expect(screen.getByLabelText('Your answer')).toHaveValue('Criticism of filming the kindness prompted the post.');
 fireEvent.click(screen.getByText('Close preview'));
 expect(dialog).not.toHaveAttribute('open');
 expect(request.mock.calls.every(([b])=>['gymLibrary','gymRead'].includes(b.action))).toBe(true);
 expect(storage.put).not.toHaveBeenCalled();
});
it('keeps the new teacher design preview out of student practice',async()=>{
 request.mockImplementation(async b=>b.action==='gymLibrary'?{items:[{id:'class',name:'AP Lang',enabled:true}]}:learner());
 open();await screen.findByLabelText('Your response');
 expect(screen.queryByText('Open fullscreen preview')).toBeNull();
 expect(screen.queryByText('New Gym preview')).toBeNull();
});
