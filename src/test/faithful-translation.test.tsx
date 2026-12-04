import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {FaithfulTranslation} from '@/components/writing/FaithfulTranslation';
const mocks=vi.hoisted(()=>({execute:vi.fn(),teacher:false}));
vi.mock('@/services/learning-content.service',()=>({executeLearningContent:mocks.execute}));
vi.mock('@/contexts/AuthContext',()=>({useAuth:()=>({user:{$id:'student1'},isTeacher:mocks.teacher})}));
const entry={id:'pair1',original:'原文',translation:'Original writing',sourceLanguage:'Chinese',title:'My work',classId:'class1',studentName:'Li',createdAt:'2026-12-04T12:00:00Z',shared:false};
beforeEach(()=>{mocks.teacher=false;mocks.execute.mockReset();});
describe('faithful translation',()=>{
 it('generates privately and shares the saved pair only after an explicit click',async()=>{
  mocks.execute.mockResolvedValueOnce({classes:[{id:'class1',name:'English'}],entries:[]}).mockResolvedValueOnce({entry}).mockResolvedValueOnce({entry:{...entry,shared:true}});
  render(<FaithfulTranslation/>);
  fireEvent.change(screen.getByLabelText('Your original writing'),{target:{value:'原文'}});
  await waitFor(()=>expect(screen.getByRole('button',{name:'Translate to English'})).toBeEnabled());
  fireEvent.click(screen.getByRole('button',{name:'Translate to English'}));
  await screen.findByRole('button',{name:'Share with teacher'});
  expect(mocks.execute).toHaveBeenCalledTimes(2);
  fireEvent.change(screen.getByLabelText('Your original writing'),{target:{value:'Changed draft'}});
  fireEvent.click(screen.getByRole('button',{name:'Share with teacher'}));
  await screen.findByRole('button',{name:'Stop sharing'});
  expect(mocks.execute).toHaveBeenLastCalledWith({action:'faithfulShare',id:'pair1',shared:true});
  expect(screen.getByText('原文')).toBeInTheDocument();
 });
 it('retains the draft when translation fails',async()=>{
  mocks.execute.mockResolvedValueOnce({classes:[{id:'class1',name:'English'}],entries:[]}).mockRejectedValueOnce(new Error('AI unavailable'));
  render(<FaithfulTranslation/>);fireEvent.change(screen.getByLabelText('Your original writing'),{target:{value:'Keep my draft'}});
  await waitFor(()=>expect(screen.getByRole('button',{name:'Translate to English'})).toBeEnabled());fireEvent.click(screen.getByRole('button',{name:'Translate to English'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('AI unavailable');expect(screen.getByLabelText('Your original writing')).toHaveValue('Keep my draft');
 });
 it('shows shared paired work for teachers without sharing controls',async()=>{
  mocks.teacher=true;mocks.execute.mockResolvedValueOnce({classes:[{id:'class1',name:'English'}],entries:[{...entry,shared:true}]});render(<FaithfulTranslation/>);
  fireEvent.click(await screen.findByRole('button',{name:/Li · My work/}));
  expect(screen.getByText('原文')).toBeInTheDocument();expect(screen.getByText('Original writing')).toBeInTheDocument();expect(screen.queryByRole('button',{name:'Stop sharing'})).not.toBeInTheDocument();
 });
});
