import { MemoryRouter } from 'react-router-dom';
const notes=vi.hoisted(()=>({allowed:false,store:null as any}));
vi.mock('@/features/notes/use-notes',()=>({useNotes:()=>({...notes,error:''})}));
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DangerousWriting } from '@/components/writing/DangerousWriting';

const input = () => screen.getByRole('textbox', { name: 'Dangerous writing text' });
const write = (value: string) => fireEvent.change(input(), { target: { value } });
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe('Dangerous Writing', () => {
  beforeEach(() => {
    notes.allowed=false;notes.store=null;
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-09-23T00:00:00Z'));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockResolvedValue(undefined) } });
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

  it('defaults to five minutes, offers all durations, and waits for actual writing', () => {
    render(<DangerousWriting />);
    expect(screen.getByLabelText('Writing duration')).toHaveValue('5');
    expect(screen.getAllByRole('option').map(option => option.getAttribute('value'))).toEqual(['1', '3', '5', '8', '10', '15', '20']);
    advance(60_000);
    expect(screen.getByRole('timer')).toHaveTextContent('05:00');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    write('First thought');
    expect(screen.getByLabelText('Writing duration')).toBeDisabled();
    advance(1000);
    expect(screen.getByRole('timer')).toHaveTextContent('04:59');
  });

  it('warns progressively, clears warnings on edits, and locks the editor at five seconds', () => {
    render(<DangerousWriting />);
    write('A thought');
    advance(4000);
    expect(input()).toHaveClass('dangerous-writing-shake');
    expect(Number(input().style.opacity)).toBeLessThan(0.5);
    write('A thought grows');
    expect(input()).not.toHaveClass('dangerous-writing-shake');
    expect(input()).toHaveStyle({ opacity: '1' });
    advance(4999);
    expect(input()).toBeInTheDocument();
    advance(1);
    expect(screen.getByRole('alert')).toHaveTextContent('You lost your progress!');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('recovers the exact lost text using the subtle copy action', async () => {
    render(<DangerousWriting />);
    write('A valuable idea\n值得保留。');
    advance(5000);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy text so far' })));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('A valuable idea\n值得保留。');
    expect(screen.getByText('Copied!')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(input()).toHaveValue('');
    expect(screen.getByRole('timer')).toHaveTextContent('05:00');
  });

  it('unlocks Copy Text at the goal and stops penalizing inactivity', async () => {
    render(<DangerousWriting />);
    fireEvent.change(screen.getByLabelText('Writing duration'), { target: { value: '1' } });
    write('Start');
    for (let second = 4; second < 60; second += 4) { advance(4000); write(`Draft at ${second}`); }
    expect(screen.queryByRole('button', { name: 'Copy Text' })).not.toBeInTheDocument();
    advance(4000);
    expect(screen.getByRole('timer')).toHaveTextContent('00:00');
    advance(60_000);
    write('Finished and revised');
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy Text' })));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('Finished and revised');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('does not let delayed timers or late input revive an expired session', () => {
    render(<DangerousWriting />);
    write('Original');
    vi.setSystemTime(Date.now() + 6000);
    write('Too late');
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('uses the earlier deadline when a background tab wakes after both deadlines', () => {
    render(<DangerousWriting />);
    fireEvent.change(screen.getByLabelText('Writing duration'), { target: { value: '1' } });
    write('Original');
    vi.setSystemTime(Date.now() + 120_000);
    fireEvent(document, new Event('visibilitychange'));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copy Text' })).not.toBeInTheDocument();
  });

  it('does not count arrow keys as writing', () => {
    render(<DangerousWriting />);
    write('Original');
    advance(4000);
    fireEvent.keyDown(input(), { key: 'ArrowLeft' });
    advance(1000);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('offers manual recovery when clipboard access is blocked', async () => {
    vi.mocked(navigator.clipboard.writeText).mockRejectedValue(new Error('Blocked'));
    render(<DangerousWriting />);
    write('Keep this');
    advance(5000);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy text so far' })));
    expect(screen.getByLabelText('Text to copy manually')).toHaveValue('Keep this');
  });
  it('enters distraction-free mode, keeps text and timing, and exits with Escape', async () => {
    render(<DangerousWriting />);
    write('Keep my words');
    advance(1000);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Enter full screen' })));
    expect(screen.getByRole('region', { name: 'Dangerous Writing' })).toHaveClass('dangerous-writing-focus');
    expect(input()).toHaveValue('Keep my words');
    expect(input()).toHaveFocus();
    advance(1000);
    expect(screen.getByRole('timer')).toHaveTextContent('04:58');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByRole('region', { name: 'Dangerous Writing' })).not.toHaveClass('dangerous-writing-focus');
    expect(input()).toHaveValue('Keep my words');
  });

  it('changes and remembers text size across fullscreen and remounts without changing the draft', async () => {
    const view = render(<DangerousWriting />);
    write('Keep my draft');
    fireEvent.click(screen.getByRole('button', { name: 'Increase text size' }));
    expect(input()).toHaveStyle({ fontSize: '20px' });
    expect(input()).toHaveValue('Keep my draft');
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Enter full screen' })));
    expect(input()).toHaveStyle({ fontSize: '20px' });
    view.unmount();
    render(<DangerousWriting />);
    expect(input()).toHaveStyle({ fontSize: '20px' });
    for (let i = 0; i < 20; i++) fireEvent.click(screen.getByRole('button', { name: 'Decrease text size' }));
    expect(input()).toHaveStyle({ fontSize: '16px' });
    expect(screen.getByRole('button', { name: 'Decrease text size' })).toBeDisabled();
  });

  it('softens the visible timer during typing and restores it after a brief pause', () => {
    render(<DangerousWriting />);
    const timer = screen.getByRole('timer');
    expect(timer).not.toHaveClass('writing-clock-quiet');
    write('First thought');
    expect(timer).toHaveClass('writing-clock-quiet');
    expect(timer).toHaveTextContent('05:00');
    advance(1250);
    expect(timer).not.toHaveClass('writing-clock-quiet');
    expect(timer).toHaveTextContent('04:59');
    write('First thought continues');
    expect(timer).toHaveClass('writing-clock-quiet');
  });

  it('uses Enter for paragraphs and Shift+Enter for lines, preserving both when copied', async () => {
    render(<DangerousWriting />);
    write('First paragraph');
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(input()).toHaveValue('First paragraph\n\n');
    write('First paragraph\n\nSecond paragraph');
    fireEvent.keyDown(input(), { key: 'Enter', shiftKey: true });
    expect(input()).toHaveValue('First paragraph\n\nSecond paragraph\n');
    advance(5000);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy text so far' })));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('First paragraph\n\nSecond paragraph\n');
  });

  it('inserts a paragraph at the selection and ignores Enter used to confirm IME text', () => {
    render(<DangerousWriting />);
    write('Before selected after');
    const field = input() as HTMLTextAreaElement;
    field.setSelectionRange(6, 15);
    fireEvent.keyDown(field, { key: 'Enter', isComposing: true });
    expect(field).toHaveValue('Before selected after');
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(field).toHaveValue('Before\n\n after');
    expect(field.selectionStart).toBe(8);
  });

  it('supports mobile paragraph input and refuses edits after the deadline', () => {
    render(<DangerousWriting />);
    write('Mobile');
    fireEvent(input(), new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertLineBreak' }));
    expect(input()).toHaveValue('Mobile\n\n');
    vi.setSystemTime(Date.now() + 6000);
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

});

it('saves a completed Dangerous Writing session once and links to its note',async()=>{
 vi.useFakeTimers();notes.allowed=true;notes.store={status:'Saved on this device',saveWriting:vi.fn().mockResolvedValue({id:'saved-session',date:'2026-12-10'})};
 try{
  render(<MemoryRouter><DangerousWriting/></MemoryRouter>);
  expect(screen.queryByRole('button',{name:'Save to Notes'})).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Writing duration'),{target:{value:'1'}});write('Start');
  for(let second=4;second<60;second+=4){advance(4000);write('My finished story '+second);}advance(4000);
  await act(async()=>fireEvent.click(screen.getByRole('button',{name:'Save to Notes'})));
  expect(notes.store.saveWriting).toHaveBeenCalledTimes(1);expect(notes.store.saveWriting.mock.calls[0].slice(1)).toEqual(['My finished story 56',1]);
  expect(screen.getByRole('button',{name:'Saved to Notes'})).toBeDisabled();expect(screen.getByRole('link',{name:'Open note'})).toHaveAttribute('href','/notes?date=2026-12-10&block=saved-session');
 }finally{cleanup();notes.allowed=false;notes.store=null;vi.useRealTimers();}
});
