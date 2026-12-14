import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { ClassTimerPage } from './ClassTimerPage';

vi.mock('dexie-react-hooks', () => ({ useLiveQuery: () => undefined }));

it('repeats the finish beep until muted and keeps the replay silent', () => {
  vi.useFakeTimers();
  const start = vi.fn();
  class TestAudioContext {
    state = 'running';
    currentTime = 0;
    resume = async () => {};
    close = async () => {};
    createOscillator = () => ({ frequency: {}, connect: vi.fn(), start, stop: vi.fn() });
    createGain = () => ({ gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() }, connect: vi.fn() });
  }
  vi.stubGlobal('AudioContext', TestAudioContext);
  const view = render(<MemoryRouter initialEntries={['/timer?minutes=1']}><ClassTimerPage /></MemoryRouter>);
  try {
    fireEvent.click(screen.getByText('Start'));
    act(() => vi.advanceTimersByTime(59000));
    expect(start).toHaveBeenCalledTimes(0);
    act(() => vi.advanceTimersByTime(1000));
    expect(start).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(1500));
    expect(start).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByLabelText('Beep when time is up'));
    act(() => vi.advanceTimersByTime(3000));
    fireEvent.click(screen.getByText('Again'));
    act(() => vi.advanceTimersByTime(60000));
    expect(start).toHaveBeenCalledTimes(2);
  } finally {
    view.unmount();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
