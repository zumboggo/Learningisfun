// Measure the caret with the textarea's actual font and wrapping, including IME
// and edits in the middle of a draft. A line count alone misses wrapped lines.
export function centerWritingCaret(editor: HTMLTextAreaElement) {
  if (!editor.clientHeight || !editor.clientWidth || editor.selectionStart !== editor.selectionEnd) return;
  const style = getComputedStyle(editor);
  const mirror = document.createElement('div');
  mirror.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;white-space:pre-wrap;overflow-wrap:break-word;box-sizing:border-box;';
  for (const property of ['font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'word-spacing', 'tab-size', 'text-indent', 'text-align', 'direction', 'padding-left', 'padding-right', 'padding-top']) {
    mirror.style.setProperty(property, style.getPropertyValue(property));
  }
  mirror.style.width = `${editor.clientWidth}px`;
  mirror.textContent = editor.value.slice(0, editor.selectionStart);
  const caret = document.createElement('span');
  caret.textContent = editor.value.slice(editor.selectionStart) || '\u200b';
  mirror.append(caret);
  editor.parentElement?.append(mirror);
  const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.45;
  const top = caret.getClientRects()[0]?.top ?? mirror.getBoundingClientRect().top;
  editor.scrollTop = Math.max(0, top - mirror.getBoundingClientRect().top + lineHeight / 2 - editor.clientHeight / 2);
  mirror.remove();
}
