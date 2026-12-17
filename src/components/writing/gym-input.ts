import { useState, type SyntheticEvent } from 'react';

export function useGymInput(student = true) {
  const [blocked, setBlocked] = useState(false);
  const prevent = (event: SyntheticEvent<HTMLTextAreaElement>) => {
    event.preventDefault();
    setBlocked(true);
  };
  return {
    handlers: student
      ? {
          onPaste: prevent,
          onDrop: prevent,
          onDragOver: (event: SyntheticEvent) => event.preventDefault(),
          onBeforeInput: (event: SyntheticEvent<HTMLTextAreaElement>) => {
            if (/^insertFrom(Paste|Drop)/.test((event.nativeEvent as InputEvent).inputType)) prevent(event);
          },
          onInput: (event: SyntheticEvent<HTMLTextAreaElement>) => {
            if (!/^insertFrom(Paste|Drop)/.test((event.nativeEvent as InputEvent).inputType)) setBlocked(false);
          },
        }
      : {},
    notice: student && blocked ? 'Pasting and dropping text are disabled. Please type your own answer.' : '',
  };
}
