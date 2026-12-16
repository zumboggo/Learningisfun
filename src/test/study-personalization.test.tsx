import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import {
  applyPreset,
  defaultKeys,
  readPreferences,
  recommended,
  savePreferences,
  deckFocus,
  setDeckFocus,
} from '@/services/study-preferences';
import { buildDays, challengeHistory, consistency, dateRange, dayKey } from '@/services/study-history';
import { FocusTimer } from '@/components/flashcards/FocusTimer';
import type { FlashcardReviewEvent } from '@/types';
import { db } from '@/db/schema';
import { observeSchedule } from '@/services/study-schedule-history';
const event = (day: string, rating: FlashcardReviewEvent['rating'] = 'again', cardId = 'card') =>
  ({ cardId, reviewedAt: day + 'T12:00:00', rating, elapsedSeconds: 5 }) as FlashcardReviewEvent;
const saved = (owner: string) =>
  readPreferences(
    localStorage.getItem('lif:study:v1:' + owner) || '',
    localStorage.getItem('lif:study:v1:' + owner + ':device') || '',
  );
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});
describe('study preferences', () => {
  it('opens immediately with Balanced and preserves explicit legacy controls', () => {
    expect(readPreferences('', '', false, false)).toMatchObject({
      preset: 'Balanced',
      buttons: false,
      guide: false,
      focus: false,
      flow: false,
    });
    expect(readPreferences('{', 'null')).toEqual(recommended);
  });
  it.each(['Minimalist', 'Balanced', 'Playful'] as const)(
    'keeps timing and device choices across the %s preset',
    (name) => {
      const p = applyPreset({ ...recommended, seconds: 20, leftHand: true }, name);
      savePreferences('a', p);
      expect(saved('a')).toEqual(p);
      expect(p.seconds).toBe(20);
      expect(p.leftHand).toBe(true);
      expect(saved('b')).toEqual(recommended);
    },
  );
  it('rejects damaged values, unknown versions and duplicate shortcuts', () => {
    expect(
      readPreferences(
        '{"version":1,"theme":"oops","seconds":-1,"buttons":33}',
        JSON.stringify({ version: 1, keys: { ...defaultKeys, again: 'Space' } }),
      ),
    ).toEqual(recommended);
    expect(readPreferences('{"version":2,"focus":true}', '')).toEqual(recommended);
  });
  it('keeps deck overrides, review history and account scopes separate from appearance resets', () => {
    setDeckFocus('a', 'd', 'on');
    savePreferences('a', recommended);
    expect(deckFocus('a', 'd')).toBe(true);
    expect(deckFocus('b', 'd')).toBeUndefined();
    setDeckFocus('a', 'd', 'inherit');
    expect(deckFocus('a', 'd')).toBeUndefined();
  });
});
describe('foreground recall time', () => {
  it('waits for arrival, pauses for preferences and reveals exactly once', () => {
    vi.useFakeTimers();
    const reveal = vi.fn();
    const ui = (paused: boolean) => (
      <FocusTimer
        seconds={3}
        style="line"
        expiry="reveal"
        paused={paused}
        arrival={180}
        onReveal={reveal}
      />
    );
    const view = render(ui(false));
    act(() => vi.advanceTimersByTime(2180));
    view.rerender(ui(true));
    act(() => vi.advanceTimersByTime(10000));
    expect(reveal).not.toHaveBeenCalled();
    view.rerender(ui(false));
    act(() => vi.advanceTimersByTime(999));
    expect(reveal).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(4));
    expect(reveal).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(8000));
    expect(reveal).toHaveBeenCalledTimes(1);
  });
  it('stops on a manual reveal and cancels stale card timers', () => {
    vi.useFakeTimers();
    const stale = vi.fn(),
      fresh = vi.fn();
    const ui = (key: string, fn: () => void) => (
      <FocusTimer
        key={key}
        seconds={3}
        style="hidden"
        expiry="reveal"
        paused={false}
        arrival={0}
        onReveal={fn}
      />
    );
    const view = render(ui('a', stale));
    act(() => vi.advanceTimersByTime(2000));
    view.rerender(ui('b', fresh));
    act(() => vi.advanceTimersByTime(2000));
    view.unmount();
    act(() => vi.advanceTimersByTime(5000));
    expect(stale).not.toHaveBeenCalled();
    expect(fresh).not.toHaveBeenCalled();
  });
  it('delivers one deferred reminder when a modal opens exactly at the deadline', () => {
    vi.useFakeTimers();
    const reveal=vi.fn();
    const now=vi.spyOn(performance,'now').mockReturnValue(100);
    const timer=(paused:boolean)=><FocusTimer seconds={3} style="hidden" expiry="reveal" paused={paused} arrival={0} onReveal={reveal}/>;
    const view=render(timer(false));
    now.mockReturnValue(3101);
    view.rerender(timer(true));
    expect(reveal).not.toHaveBeenCalled();
    view.rerender(timer(false));
    expect(reveal).toHaveBeenCalledTimes(1);
    view.rerender(timer(true));
    view.rerender(timer(false));
    expect(reveal).toHaveBeenCalledTimes(1);
  });
  it('suspends a hidden tab and pulses without revealing or rating', () => {
    vi.useFakeTimers();
    let hidden = false;
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
    const fn = vi.fn();
    const v = render(
      <FocusTimer seconds={3} style="circle" expiry="pulse" paused={false} arrival={0} onReveal={fn} />,
    );
    act(() => vi.advanceTimersByTime(500));
    hidden = true;
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(5000);
    });
    expect(v.container.firstChild).toHaveAttribute('data-expired', 'false');
    hidden = false;
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(2600);
    });
    expect(v.container.firstChild).toHaveAttribute('data-expired', 'true');
    expect(fn).not.toHaveBeenCalled();
  });
});
describe('study history', () => {
  it('uses local date boundaries and counts only recorded work', () => {
    const e = event('2026-01-01');
    const days = buildDays([e], [e.reviewedAt], [e.reviewedAt]);
    expect(days.get('2026-01-01')).toEqual({
      reviews: 1,
      reading: 1,
      seconds: 5,
      quizzes: 1,
      episodes: 0,
    });
    const now = new Date(2026, 0, 1, 1);
    expect(dateRange('month', now)).toEqual(['2026-01-01']);
    expect(dateRange('previous', now)).toHaveLength(365);
    expect(dateRange('weeks', now)).toHaveLength(84);
  });
  it('uses the schedule observed at the time and excludes rest days or time before monitoring', async () => {
    for (const [day, mask] of [
      ['2026-12-07', 62],
      ['2026-12-14', 18],
    ] as const)
      await observeSchedule('schedule', mask, new Date(day + 'T12:00:00'));
    const points = JSON.parse((await db.app_metadata.get('study-calendar-history:schedule'))!.value);
    const worked = ['07', '08', '09', '10', '11', '14'];
    const days = buildDays(
      worked.map((d) => event('2026-12-' + d)),
      [],
      [],
    );
    const today = new Date(2026, 11, 16);
    expect(consistency(days, points, dateRange('month', today), dayKey(today))).toEqual({
      done: 6,
      due: 6,
    });
    expect(consistency(new Map(), points, dateRange('month', today), dayKey(today))).toEqual({
      done: 0,
      due: 6,
    });
  });
  it('separates repeated in-session attempts from persistent challenges and graduates improved cards', () => {
    const a = event('2026-12-01'),
      b = event('2026-12-04');
    expect(challengeHistory([a, a]).size).toBe(0);
    expect(challengeHistory([a, b]).size).toBe(1);
    expect(challengeHistory([b, a, event('2026-12-06', 'good'), event('2026-12-09', 'easy')]).size).toBe(
      0,
    );
  });
});
