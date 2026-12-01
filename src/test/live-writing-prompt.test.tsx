import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const read = vi.fn();
const submit = vi.fn();
const update = vi.fn();
vi.mock('@/services/presentation.service', () => ({
  readLivePresentation: (...args: unknown[]) => read(...args),
  submitLiveAnswer: (...args:unknown[])=>submit(...args),
  controlLivePresentation: vi.fn(),
  updateWritingPrompt: (...args: unknown[]) => update(...args),
}));

const state = {
  session: { $id: 'session-1', classId: 'class-1', title: 'Writing Prompt', promptMarkdown: 'Explain the ending.', status: 'active' },
  questions: [],
  activeQuestion: { id: 'question-1', type: 'paragraph', text: 'Explain the ending.', options: [], answer: '', sortOrder: 0 },
  ownAnswer: null,
  answeredCount: 2,
  enrolledCount: 20,
  mcCounts: [],
  reveal: false,
  responses: [],
  isTeacher: false,
  allowResubmission: false,
};

describe('Live writing prompt', () => {
  beforeEach(() => { vi.useFakeTimers(); read.mockReset(); submit.mockReset(); read.mockResolvedValue(state); });
  afterEach(() => { vi.useRealTimers(); });
  it('pauses server polling while the student is typing so focus is preserved', async () => {
    const { LivePresentationPage } = await import('@/pages/LivePresentationPage');
    render(<MemoryRouter initialEntries={['/presentations/session-1/live']}><Routes><Route path="/presentations/:sessionId/live" element={<LivePresentationPage />}/></Routes></MemoryRouter>);
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    const editor = screen.getByPlaceholderText(/paragraph response/i);
    act(() => { editor.focus(); });
    fireEvent.change(editor, { target: { value: 'My developing paragraph' } });
    const callsWhileFocused = read.mock.calls.length;
    await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
    expect(read).toHaveBeenCalledTimes(callsWhileFocused);
    expect(editor).toHaveFocus();
    expect(editor).toHaveValue('My developing paragraph');
    fireEvent.blur(editor);
    await act(async () => { await Promise.resolve(); });
    expect(read.mock.calls.length).toBeGreaterThan(callsWhileFocused);
  });
  it('lets a student replace a submitted response while an existing writing prompt is open', async () => {
    read.mockResolvedValue({...state,ownAnswer:'First response',allowResubmission:false});
    const { LivePresentationPage } = await import('@/pages/LivePresentationPage');
    render(<MemoryRouter initialEntries={['/presentations/session-1/live']}><Routes><Route path="/presentations/:sessionId/live" element={<LivePresentationPage />}/></Routes></MemoryRouter>);
    await act(async()=>{await vi.advanceTimersByTimeAsync(1)});
    fireEvent.click(screen.getByRole('button',{name:/revise and resubmit/i}));
    const editor=screen.getByPlaceholderText(/paragraph response/i);
    expect(editor).toHaveValue('First response');
    fireEvent.change(editor,{target:{value:'Improved response'}});
    fireEvent.click(screen.getByRole('button',{name:/update response/i}));
    await act(async()=>{await Promise.resolve()});
    expect(submit).toHaveBeenCalledWith('session-1','Improved response');
  });
  it('keeps a revision available after a failed submission', async () => {
    read.mockResolvedValue({...state,ownAnswer:'First response'});
    submit.mockRejectedValue(new Error('Network unavailable'));
    const { LivePresentationPage } = await import('@/pages/LivePresentationPage');
    render(<MemoryRouter initialEntries={['/presentations/session-1/live']}><Routes><Route path="/presentations/:sessionId/live" element={<LivePresentationPage />}/></Routes></MemoryRouter>);
    await act(async()=>{await vi.advanceTimersByTimeAsync(1)});
    fireEvent.click(screen.getByRole('button',{name:/revise and resubmit/i}));
    fireEvent.change(screen.getByPlaceholderText(/paragraph response/i),{target:{value:'My revised response'}});
    fireEvent.click(screen.getByRole('button',{name:/update response/i}));
    await act(async()=>{await Promise.resolve()});
    expect(screen.getByPlaceholderText(/paragraph response/i)).toHaveValue('My revised response');
    expect(screen.getByText('Network unavailable')).toBeInTheDocument();
  });
  it('does not offer submission or revision after the prompt is finished', async () => {
    read.mockResolvedValue({...state,session:{...state.session,status:'published'},ownAnswer:'Saved response',allowResubmission:true});
    const { LivePresentationPage } = await import('@/pages/LivePresentationPage');
    render(<MemoryRouter initialEntries={['/presentations/session-1/live']}><Routes><Route path="/presentations/:sessionId/live" element={<LivePresentationPage />}/></Routes></MemoryRouter>);
    await act(async()=>{await vi.advanceTimersByTimeAsync(1)});
    expect(screen.getByText(/writing prompt is finished/i)).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:/resubmit|submit response/i})).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it.each([false, true])('renders formatted standard prompts for teacher=%s', async (isTeacher) => {
    read.mockResolvedValue({...state,isTeacher,promptSize:'standard',activeQuestion:{...state.activeQuestion,text:'First line\nSecond line\n\n**Evidence**\n\n- One\n- Two'}});
    const { LivePresentationPage } = await import('@/pages/LivePresentationPage');
    const { container } = render(<MemoryRouter initialEntries={['/presentations/session-1/live']}><Routes><Route path="/presentations/:sessionId/live" element={<LivePresentationPage />}/></Routes></MemoryRouter>);
    await act(async()=>{await vi.advanceTimersByTimeAsync(1)});
    const prompt = container.querySelector('.writing-prompt-content')!;
    expect(prompt).toHaveClass('text-base', 'font-normal');
    expect(prompt.querySelector('strong')).toHaveTextContent('Evidence');
    expect(prompt.querySelectorAll('li')).toHaveLength(2);
    expect(prompt.querySelector('p')?.textContent).toBe('First line\nSecond line');
  });
  it('preserves rich clipboard formatting when editing and saving a prompt', async () => {
    read.mockResolvedValue({...state,isTeacher:true});
    const { LivePresentationPage } = await import('@/pages/LivePresentationPage');
    render(<MemoryRouter initialEntries={['/presentations/session-1/live']}><Routes><Route path="/presentations/:sessionId/live" element={<LivePresentationPage />}/></Routes></MemoryRouter>);
    await act(async()=>{await vi.advanceTimersByTimeAsync(1)});
    fireEvent.click(screen.getByRole('button',{name:'Edit prompt'}));
    const editor = screen.getByRole('textbox',{name:'Text content'}) as HTMLTextAreaElement;
    editor.setSelectionRange(0, editor.value.length);
    fireEvent.paste(editor,{clipboardData:{getData:(type:string)=>type==='text/html'?'<p><strong>Explain</strong> <em>why</em>.</p><ul><li>Use evidence</li></ul>':''}});
    expect(editor.value).toContain('**Explain**');
    expect(editor.value).toContain('*why*');
    expect(editor.value).toContain('- Use evidence');
    fireEvent.click(screen.getByRole('button',{name:'Save prompt'}));
    await act(async()=>{await Promise.resolve()});
    expect(update).toHaveBeenCalledWith('session-1',editor.value,true,'large','');
  });

  it('keeps pasted formatting when saving an example response and a student answer',async()=>{
    read.mockResolvedValue({...state,isTeacher:true});
    const {LivePresentationPage}=await import('@/pages/LivePresentationPage');
    const view=render(<MemoryRouter initialEntries={['/presentations/session-1/live']}><Routes><Route path="/presentations/:sessionId/live" element={<LivePresentationPage/>}/></Routes></MemoryRouter>);
    await act(async()=>{await vi.advanceTimersByTimeAsync(1)});
    fireEvent.click(screen.getByRole('button',{name:'Edit prompt'}));
    fireEvent.paste(screen.getByRole('textbox',{name:'Example response'}),{clipboardData:{getData:()=>'<p><span style="font-weight:700">Claim</span></p><p><i>Evidence</i></p>'}});
    fireEvent.click(screen.getByRole('button',{name:'Save prompt'}));
    await act(async()=>{await Promise.resolve()});
    expect(update).toHaveBeenCalledWith('session-1','Explain the ending.',true,'large','**Claim**\n\n*Evidence*');
    view.unmount();read.mockResolvedValue(state);
    render(<MemoryRouter initialEntries={['/presentations/session-1/live']}><Routes><Route path="/presentations/:sessionId/live" element={<LivePresentationPage/>}/></Routes></MemoryRouter>);
    await act(async()=>{await vi.advanceTimersByTimeAsync(1)});
    fireEvent.paste(screen.getByRole('textbox',{name:'Your response'}),{clipboardData:{getData:()=>'<p><b>My claim</b></p><p><em>My evidence</em></p>'}});
    fireEvent.click(screen.getByRole('button',{name:'Submit response'}));
    await act(async()=>{await Promise.resolve()});
    expect(submit).toHaveBeenCalledWith('session-1','**My claim**\n\n*My evidence*');
  });

  it('lets teachers add several separate responses and clears the editor after saving',async()=>{
    read.mockResolvedValue({...state,isTeacher:true,discussion:undefined});
    const {LivePresentationPage}=await import('@/pages/LivePresentationPage');
    render(<MemoryRouter initialEntries={['/presentations/session-1/live']}><Routes><Route path="/presentations/:sessionId/live" element={<LivePresentationPage/>}/></Routes></MemoryRouter>);
    await act(async()=>{await vi.advanceTimersByTimeAsync(1)});
    for(const response of ['First perspective','Second perspective']){
      fireEvent.change(screen.getByRole('textbox',{name:'Teacher response'}),{target:{value:response}});
      fireEvent.click(screen.getByRole('button',{name:'Add response'}));
      await act(async()=>{await Promise.resolve()});
      expect(submit).toHaveBeenLastCalledWith('session-1',response);
      expect(screen.getByRole('textbox',{name:'Teacher response'})).toHaveValue('');
    }
  });

});
