import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BlockHandle } from '@/features/notes/BlockHandle';

beforeEach(() => vi.useFakeTimers());
afterEach(() => { cleanup(); vi.useRealTimers(); });

function setup() {
  const drop = vi.fn();
  const { container, unmount } = render(<section className="notes-writing">
    {['one','two','three','four'].map(id =>
      <article className="notes-block" data-block-id={id} key={id}>
        <details><BlockHandle label={id} onDrop={drop}/></details>
      </article>)}
  </section>);
  const rows = Array.from(container.querySelectorAll('article'));
  const box = (top:number) => new DOMRect(40, top, 300, 40);
  container.querySelector('section')!.getBoundingClientRect = () => box(100);
  rows.forEach((row,i) => { row.getBoundingClientRect = () => box(100 + 50*i); });
  const grip = rows[0].querySelector('summary')!;
  const menu = rows[0].querySelector('details')!;
  grip.setPointerCapture = vi.fn();
  grip.hasPointerCapture = () => true;
  grip.releasePointerCapture = vi.fn();
  const touch = (type:string, y=120) => fireEvent(grip,new PointerEvent(type,{
    bubbles:true, pointerId:5, pointerType:'touch', isPrimary:true, button:0, clientX:24, clientY:y,
  }));
  const hold = () => { touch('pointerdown'); act(() => vi.advanceTimersByTime(400)); };
  return { drop, grip, menu, touch, hold, unmount };
}

it('keeps a tap native and suppresses the click after a long press and drop', () => {
  const {drop, grip, menu, touch, hold} = setup();
  touch('pointerdown');
  touch('pointerup');
  fireEvent.click(grip, {detail:1});
  expect(menu.open).toBe(true);
  hold();
  expect(menu.open).toBe(false);
  expect(document.querySelector('.notes-drag-preview')).toHaveTextContent('one');
  touch('pointermove',238);
  expect(document.querySelector('.notes-drop-line')).toBeInTheDocument();
  expect(drop).not.toHaveBeenCalled();
  touch('pointerup',238);
  fireEvent.click(grip, {detail:1});
  expect(drop).toHaveBeenCalledExactlyOnceWith('three','after');
  expect(menu.open).toBe(false);
  expect(document.querySelector('.notes-drag-layer')).toBeNull();
  fireEvent.click(grip, {detail:0});
  expect(menu.open).toBe(true);
});

it('never moves a block after an early swipe, stationary hold, Escape, capture loss or navigation', () => {
  const {drop, touch, hold, unmount} = setup();
  touch('pointerdown');
  touch('pointermove',180);
  act(() => vi.advanceTimersByTime(500));
  expect(document.querySelector('.notes-drag-preview')).toBeNull();
  touch('pointerup',180);
  hold();
  touch('pointerup');
  for (const action of ['Escape','lostpointercapture','pointercancel','unmount']) {
    hold();
    touch('pointermove',275);
    expect(document.querySelector('.notes-drop-line')).toBeInTheDocument();
    if (action === 'Escape') fireEvent.keyDown(window,{key:'Escape'});
    else if (action === 'unmount') unmount();
    else touch(action);
    touch('pointerup',275);
    expect(document.querySelector('.notes-drag-layer')).toBeNull();
  }
  expect(drop).not.toHaveBeenCalled();
});
