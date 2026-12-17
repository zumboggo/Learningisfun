import {
  cleanup,
  fireEvent,
  render,
  screen,
  act,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import SentenceReader from '@/components/texts/SentenceReader';
import { validateBook } from '@/services/sentence-book';
import { readFileSync } from 'node:fs';
const api = vi.hoisted(() => ({ voice: vi.fn(), prepare: vi.fn() }));
vi.mock('@/services/reader-library', async (orig) => ({
  ...(await orig<typeof import('@/services/reader-library')>()),
  voice: api.voice,
  readiness: async () => ({ downloaded: 0, available: 1, bytes: 0 }),
}));
vi.mock('@/services/pronunciation', async (orig) => ({
  ...(await orig<typeof import('@/services/pronunciation')>()),
  prepareSound: api.prepare,
}));
const book = validateBook(
  JSON.parse(readFileSync('public/reader/lost-in-chengdu.json', 'utf8')),
);
const open = () => render(<SentenceReader book={book} onExit={() => {}} />);
beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  api.voice.mockImplementation(() => new Promise(() => {}));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
it('keeps every discrete controller step delivered before the next render', () => {
  open();
  act(() => {
    for (const k of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft'])
      window.dispatchEvent(new KeyboardEvent('keydown', { key: k }));
  });
  expect(screen.getByText('3 / 24')).toBeInTheDocument();
});
const key = (k: string, repeat = false) =>
  fireEvent.keyDown(window, { key: k, repeat });
it('toggles all assistance independently, remembers the exact sentence, and ignores held inputs', () => {
  open();
  key('i');
  expect(screen.getByText('gāng dào')).toBeInTheDocument();
  key('m');
  expect(screen.getByText('just arrived at')).toBeInTheDocument();
  key('t');
  expect(screen.getByText(/Dad tucked/)).toBeInTheDocument();
  key('i');
  expect(screen.queryByText('gāng dào')).toBeNull();
  key('ArrowRight', true);
  expect(screen.getByText(/Dad tucked/)).toBeInTheDocument();
  key('ArrowRight');
  expect(screen.queryByText(/Dad tucked/)).toBeNull();
  cleanup();
  open();
  expect(screen.getByRole('button', { name: '当导游' })).toBeInTheDocument();
});
it('cancels audio on rapid replay, dialog open, tab hide, navigation and unmount', () => {
  const ui = open(),
    signal = () => api.voice.mock.lastCall![5] as AbortSignal;
  key('6');
  const a = signal();
  key('6');
  expect(a.aborted).toBe(true);
  const b = signal();
  fireEvent.click(screen.getByRole('button', { name: '爸爸' }));
  expect(b.aborted).toBe(true);
  key('ArrowRight');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Close dialog'));
  key('6');
  const c = signal();
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    value: true,
  });
  fireEvent(document, new Event('visibilitychange'));
  expect(c.aborted).toBe(true);
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    value: false,
  });
  key('6');
  const d = signal();
  key('ArrowRight');
  expect(d.aborted).toBe(true);
  key('6');
  const e = signal();
  ui.unmount();
  expect(e.aborted).toBe(true);
});
it('ignores late audio completions during continuous listening', async () => {
  vi.useFakeTimers();
  localStorage.setItem(
    'lif:reader::prefs',
    JSON.stringify({ continuous: true, pause: 0 }),
  );
  let finish!: () => void;
  api.voice.mockImplementationOnce(
    () => new Promise<void>((r) => (finish = r)),
  );
  open();
  await act(async () => vi.advanceTimersByTimeAsync(150));
  key('ArrowRight');
  await act(async () => {
    finish();
    await vi.advanceTimersByTimeAsync(1500);
  });
  expect(screen.getByRole('button', { name: '当导游' })).toBeInTheDocument();
});
it('keeps the source readable after blocked audio in listening-first mode', async () => {
  localStorage.setItem('lif:reader::prefs', JSON.stringify({ text: false }));
  api.voice.mockRejectedValueOnce(Error('Sound requires a gesture.'));
  open();
  key('6');
  expect(
    await screen.findByText('Sound requires a gesture.'),
  ).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '刚到' })).toBeInTheDocument();
});
