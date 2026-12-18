import { useEffect, useState, type RefObject } from 'react';

export function useQuickSearch(enabled:boolean,frame?:RefObject<HTMLIFrameElement|null>) {
  const [open,setOpen]=useState(false);
  useEffect(()=>{
    if(!enabled)return;
    function onKey(event:KeyboardEvent){
      if(event.defaultPrevented||event.isComposing||event.repeat||event.altKey||event.shiftKey||
        !(event.metaKey||event.ctrlKey)||event.key.toLowerCase()!=='k')return;
      if(document.querySelector('dialog[open]:not(.notes-quick)'))return;
      event.preventDefault();
      setOpen(value=>!value);
    }
    window.addEventListener('keydown',onKey);
    // The Planning board is a same-origin srcDoc. Its keyboard events
    // stay in its own document even though it shares the Notes store.
    const board=frame?.current;
    const listen=()=>board?.contentDocument?.addEventListener('keydown',onKey);
    listen();
    board?.addEventListener('load',listen);
    return ()=>{
      window.removeEventListener('keydown',onKey);
      board?.removeEventListener('load',listen);
      board?.contentDocument?.removeEventListener('keydown',onKey);
      setOpen(false);
    };
  },[enabled,frame]);
  return {open:open&&enabled,setOpen};
}
