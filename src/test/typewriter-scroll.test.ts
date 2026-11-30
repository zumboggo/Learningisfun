import { afterEach, expect, it, vi } from 'vitest';
import { centerWritingCaret } from '@/components/writing/typewriter-scroll';

afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });

it('centers measured wrapped text and cleans up its hidden measurement element', () => {
  const editor = document.createElement('textarea');
  document.body.append(editor);
  editor.style.cssText = 'font-size:20px;line-height:30px;padding:16px';
  editor.value = 'A long wrapped paragraph\n下一段';
  editor.setSelectionRange(editor.value.length, editor.value.length);
  Object.defineProperties(editor, { clientHeight: { value: 400 }, clientWidth: { value: 600 } });
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{ top: 600 }] as unknown as DOMRectList);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ top: 100 } as DOMRect);
  centerWritingCaret(editor);
  expect(editor.scrollTop).toBe(315);
  expect(document.body.children).toHaveLength(1);
});

it('leaves scrolling alone when selecting text', () => {
  const editor = document.createElement('textarea');
  document.body.append(editor);
  editor.value = 'Select this passage';
  editor.setSelectionRange(0, 6);
  editor.scrollTop = 70;
  Object.defineProperties(editor, { clientHeight: { value: 400 }, clientWidth: { value: 600 } });
  centerWritingCaret(editor);
  expect(editor.scrollTop).toBe(70);
});
