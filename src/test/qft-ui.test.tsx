import {afterEach,it,expect,vi} from 'vitest';
import {cleanup,render,screen,fireEvent,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {CreateQftModal,QftDiscussion} from '@/components/discussions/QftDiscussion';
const mock=vi.hoisted(()=>({execute:vi.fn()}));
vi.mock('@/services/learning-content.service',()=>({executeLearningContent:mock.execute}));
vi.mock('@/services/class-session.service',()=>({syncMyClassSessionsFromServer:vi.fn().mockResolvedValue(undefined)}));
vi.mock('@/contexts/AuthContext',()=>({useAuth:()=>({user:{$id:'teacher'}})}));
const config={studentQuestions:false,studentReplies:false,anonymousReplies:true,votesPerStudent:5,allowStackedVotes:true,votingOpen:false,votingStarted:false};
const data={title:'Look closely',classId:'blue',teacher:true,config,paragraph:'Model paragraph',imageUrl:'',remaining:5,questions:[{id:'q',content:'Why?',mineVotes:0}],replies:[]};
afterEach(()=>{cleanup();vi.clearAllMocks();vi.restoreAllMocks();});
it('creates QFT with oral defaults and optional model paragraph',async()=>{mock.execute.mockResolvedValue({sessionId:'new'});const created=vi.fn();render(<MemoryRouter><CreateQftModal classId="blue" onClose={()=>{}} onCreated={created}/></MemoryRouter>);expect(screen.getByLabelText('Votes per student')).toHaveValue(5);expect(screen.getByLabelText('Allow multiple votes on one question')).toBeChecked();expect(screen.getByLabelText('Who can add questions?')).toHaveValue('false');fireEvent.change(screen.getByLabelText('Title / statement'),{target:{value:'Look closely'}});fireEvent.click(screen.getByRole('button',{name:'Start QFT'}));await waitFor(()=>expect(created).toHaveBeenCalledWith('new'));expect(mock.execute).toHaveBeenCalledWith(expect.objectContaining({action:'createQft',settings:config}));});
it('captures exact wording with Enter and keeps question entry after opening voting',async()=>{mock.execute.mockImplementation(async body=>body.action==='updateQft'?{...data,config:{...config,votingOpen:true}}:data);render(<MemoryRouter><QftDiscussion sessionId="session"/></MemoryRouter>);const input=await screen.findByLabelText('Capture a question exactly as spoken');fireEvent.change(input,{target:{value:'  Why this wording?  '}});fireEvent.keyDown(input,{key:'Enter'});await waitFor(()=>expect(mock.execute).toHaveBeenCalledWith({action:'addQftQuestion',sessionId:'session',content:'  Why this wording?  '}));await waitFor(()=>expect(input).toHaveValue(''));fireEvent.click(screen.getByRole('button',{name:'Open voting'}));await screen.findByRole('button',{name:'Close voting'});expect(screen.getByLabelText('Capture a question exactly as spoken')).toBeInTheDocument();expect(screen.getByLabelText('Reply to question 1')).toBeInTheDocument();});
it('students see their allocations, no totals, and no teacher controls',async()=>{mock.execute.mockResolvedValue({...data,teacher:false,remaining:4,config:{...config,votingOpen:true},questions:[{id:'q',content:'Why?',mineVotes:1}]});render(<MemoryRouter><QftDiscussion sessionId="session"/></MemoryRouter>);await screen.findByLabelText('Your votes: 1');expect(screen.queryByRole('button',{name:'Close voting'})).not.toBeInTheDocument();expect(screen.queryByLabelText('Reply to question 1')).not.toBeInTheDocument();expect(screen.getByLabelText('Add vote to question 1')).toBeEnabled();expect(screen.getByText(/4 of 5 votes remaining/)).toBeInTheDocument();expect(screen.queryByText('1 votes')).not.toBeInTheDocument();});
it('students can mark, switch and clear C/O buttons while oral capture and voting are closed',async()=>{
 let questionType:'closed'|'open'|null=null;
 mock.execute.mockImplementation(async body=>{if(body.action==='classifyQftQuestion')questionType=body.questionType;return {...data,teacher:false,questions:[{...data.questions[0],questionType}]};});
 render(<MemoryRouter><QftDiscussion sessionId="session"/></MemoryRouter>);
 const closed=await screen.findByRole('button',{name:'Closed question 1'}),open=screen.getByRole('button',{name:'Open question 1'});
 expect(closed).toHaveAttribute('aria-pressed','false');expect(open).toHaveClass('bg-transparent');
 fireEvent.click(closed);await waitFor(()=>expect(closed).toHaveAttribute('aria-pressed','true'));expect(closed).toHaveClass('bg-slate-800');
 fireEvent.click(open);await waitFor(()=>expect(open).toHaveAttribute('aria-pressed','true'));expect(closed).toHaveAttribute('aria-pressed','false');
 fireEvent.click(open);await waitFor(()=>expect(open).toHaveAttribute('aria-pressed','false'));expect(open).toHaveClass('bg-transparent');
 expect(mock.execute).toHaveBeenLastCalledWith({action:'classifyQftQuestion',sessionId:'session',questionId:'q',questionType:null});
});
it('refreshes and ranks questions by votes with stable arrival-order ties',async()=>{
 const questions=[{id:'a',content:'First question',mineVotes:0,votes:1},{id:'b',content:'Favourite question',mineVotes:0,votes:5},{id:'c',content:'Another favourite',mineVotes:0,votes:5}];
 mock.execute.mockResolvedValue({...data,config:{...config,votingStarted:true},questions});
 render(<MemoryRouter><QftDiscussion sessionId="session"/></MemoryRouter>);
 await screen.findByText('First question');expect(screen.queryByText('Correct wording')).not.toBeInTheDocument();
 const contents=()=>screen.getAllByRole('article').map(row=>row.querySelector('p')?.textContent);
 expect(contents()).toEqual(['Favourite question','Another favourite','First question']);
 mock.execute.mockResolvedValue({...data,questions:[{...questions[0],votes:8},...questions.slice(1)]});
 fireEvent.click(screen.getByRole('button',{name:'Refresh'}));
 await waitFor(()=>expect(contents()).toEqual(['First question','Favourite question','Another favourite']));
 expect(screen.getByRole('button',{name:'Closed question 2'}).closest('article')).toHaveTextContent('Favourite question');
 expect(screen.getByLabelText('Replies to question 2').closest('details')).not.toHaveAttribute('open');
});

it('lets teachers confirm deletion and removes the question after saving',async()=>{
 mock.execute.mockImplementation(async body=>body.action==='deleteQftQuestion'?{...data,questions:[]}:data);
 const confirm=vi.spyOn(window,'confirm').mockReturnValue(false);
 render(<MemoryRouter><QftDiscussion sessionId="session"/></MemoryRouter>);
 const button=await screen.findByRole('button',{name:'Delete question 1'});
 fireEvent.click(button);expect(mock.execute).toHaveBeenCalledTimes(1);
 confirm.mockReturnValue(true);fireEvent.click(button);
 await waitFor(()=>expect(screen.queryByText('Why?')).not.toBeInTheDocument());
 expect(mock.execute).toHaveBeenLastCalledWith({action:'deleteQftQuestion',sessionId:'session',questionId:'q'});
});
it('hides question deletion from students',async()=>{
 mock.execute.mockResolvedValue({...data,teacher:false});
 render(<MemoryRouter><QftDiscussion sessionId="session"/></MemoryRouter>);
 await screen.findByText('Why?');expect(screen.queryByRole('button',{name:/Delete question/})).not.toBeInTheDocument();
});
