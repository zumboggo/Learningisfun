import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { ClassPollPage } from '@/pages/ClassPollPage';
const mocks=vi.hoisted(()=>({execute:vi.fn(),subscribe:vi.fn(),unsubscribe:vi.fn(),event:null as null | ((event: {payload: unknown})=>void)}));
vi.mock('@/lib/appwrite',()=>({DATABASE_ID:'main',client:{subscribe:mocks.subscribe}}));
vi.mock('@/services/learning-content.service',()=>({executeLearningContent:mocks.execute}));
vi.mock('@/contexts/AuthContext',()=>({useAuth:()=>({user:{$id:'student',role:'student'}})}));
const poll={$id:'class',$updatedAt:'2026-12-08T01:00:00Z',roundId:'round1',question:'First question',optionsJson:'["A","B"]',status:'open'};
const mount=()=>render(<MemoryRouter initialEntries={['/classes/class/poll']}><Routes><Route path="/classes/:classId/poll" element={<ClassPollPage/>}/></Routes></MemoryRouter>);
beforeEach(()=>{vi.clearAllMocks();mocks.subscribe.mockImplementation((_channels,cb)=>{mocks.event=cb;return mocks.unsubscribe;});mocks.execute.mockResolvedValue({poll,votes:[],owner:false,className:'English'});});
afterEach(()=>vi.useRealTimers());
describe('class voting room',()=>{
 it('stays open across questions without periodic reads and cleans up its subscription',async()=>{
  const view=mount();await screen.findByText('First question');
  vi.useFakeTimers();await act(async()=>vi.advanceTimersByTime(120000));expect(mocks.execute).toHaveBeenCalledTimes(1);vi.useRealTimers();
  mocks.execute.mockResolvedValueOnce({vote:{$id:'vote1',classId:'class',roundId:'round1',userId:'student',choice:0}});
  fireEvent.click(screen.getByRole('button',{name:'A'}));
  await screen.findByText(/Vote saved: A/);
  expect(screen.getByRole('button',{name:'B'})).toBeDisabled();
  act(()=>mocks.event?.({payload:{...poll,$updatedAt:'2026-12-08T01:01:00Z',roundId:'round2',question:'Second question'}}));
  await screen.findByText('Second question');
  expect(screen.getByRole('button',{name:'B'})).toBeEnabled();
  expect(mocks.execute).toHaveBeenCalledTimes(2);
  view.unmount();expect(mocks.unsubscribe).toHaveBeenCalledOnce();
 });
 it('deduplicates vote events in teacher counts and keeps results hidden initially',async()=>{
  mocks.execute.mockResolvedValueOnce({poll,votes:[],owner:true,className:'English'});
  mount();await screen.findByText('First question');
  const vote={$id:'vote1',classId:'class',roundId:'round1',userId:'student',choice:0};
  act(()=>{mocks.event?.({payload:vote});mocks.event?.({payload:vote});});
  expect(screen.getByText('1 responses')).toBeInTheDocument();
  expect(screen.queryByLabelText('Poll results')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Show results'}));expect(screen.getByLabelText('Poll results')).toBeInTheDocument();
  expect(mocks.execute).toHaveBeenCalledTimes(1);
 });
 it('retains newer realtime state when an older opening snapshot arrives late',async()=>{
  let resolve!: (value:unknown)=>void;mocks.execute.mockReturnValueOnce(new Promise(r=>{resolve=r;}));mount();
  act(()=>mocks.event?.({payload:{...poll,$updatedAt:'2026-12-08T01:01:00Z',question:'New question',roundId:'round2'}}));
  await act(async()=>resolve({poll,votes:[],owner:false,className:'English'}));
  await waitFor(()=>expect(screen.getByText('New question')).toBeInTheDocument());
 });
});
