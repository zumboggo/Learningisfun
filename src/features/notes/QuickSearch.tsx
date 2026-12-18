import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { excerpt, searchIndex, searchNotes } from './quick-search';
import { useNotes } from './use-notes';
import type { NotesStore } from './store';
import './quick-search.css';

type Props={close:()=>void;store:NotesStore|null;error:string};
export function QuickSearch({close,store,error}:Props) {
  const dialog=useRef<HTMLDialogElement>(null);
  const navigate=useNavigate();
  const [query,setQuery]=useState('');
  const [active,setActive]=useState(0),[limit,setLimit]=useState(30);
  const book=store?.notebook,owner=store?.userId;
  const index=useMemo(()=>book&&owner?searchIndex(book,owner):null,[book,owner]);
  const results=useMemo(()=>index?searchNotes(index,query):[],[index,query]);
  const selected=Math.max(0,Math.min(active,results.length-1));
  useEffect(()=>{
    const element=dialog.current!;
    const previous=document.activeElement;
    element.showModal();
    element.querySelector('input')?.focus();
    return ()=>{
      element.close();
      if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true});
    };
  },[]);
  useEffect(()=>{
    dialog.current?.querySelector('[data-current="true"]')?.scrollIntoView?.({block:'nearest'});
  },[selected,query]);
  function go(i:number) {
    const result=results[i];
    if(!result)return;
    const params=new URLSearchParams();
    if(result.page)params.set('page',result.page);
    if(result.date)params.set('date',result.date);
    if(result.block)params.set('block',result.block);
    close();
    navigate('/notes?'+params);
  }
  return <dialog ref={dialog} className="notes-quick" aria-label="Quick search" onCancel={close}
    onKeyDown={e=>{
      if(e.key==='Escape'){e.preventDefault();close();}
    }}
    onClick={e=>{if(e.target===e.currentTarget)close();}}>
    <div>
      <header>
        <input type="search" aria-label="Search your writing" placeholder="Search notes, #tags or dates…" value={query}
          autoComplete="off" spellCheck={false} aria-controls="notes-quick-results"
          aria-activedescendant={results.length?'quick-result-'+selected:undefined}
          onChange={e=>{setQuery(e.target.value);setActive(0);setLimit(30);}}
          onKeyDown={e=>{
            if(e.nativeEvent.isComposing||!results.length)return;
            if(e.key==='Enter'){e.preventDefault();go(selected);}
            if(e.key==='ArrowDown'||e.key==='ArrowUp'){
              e.preventDefault();
              const next=Math.max(0,Math.min(results.length-1,selected+(e.key==='ArrowUp'?-1:1)));
              setActive(next);
              if(next>=limit)setLimit(limit+30);
            }
          }}/>
        <button type="button" onClick={close} aria-label="Close quick search">Esc</button>
      </header>
      <p role="status">{!index?error||'Opening your private notebook…':query.trim()?
        results.length?results.length+(results.length===1?' match':' matches'):'No matching notes':
        results.length?index.recent?'Recently opened Pages':'Recently edited Pages':'Try “yesterday”, “May 2025” or a tag.'}</p>
      <div id="notes-quick-results">
        {results.slice(0,limit).map((item,i)=><button key={item.block||item.page||item.date} data-current={i===selected}
          id={'quick-result-'+i} onClick={()=>go(i)} aria-label={'Open '+item.title}
          aria-describedby={'quick-detail-'+i}>
          <strong>{item.title}</strong><small>{item.kind}</small>
          <span id={'quick-detail-'+i}>{excerpt(item.body,query)}</span>
        </button>)}
        {limit<results.length&&<button onClick={()=>setLimit(limit+30)}>Show more</button>}
      </div>
      {!!results.length&&<footer>↑ ↓ to choose · Enter to open</footer>}
    </div>
  </dialog>;
}

// Other teacher routes mount this lazy chunk only after the shortcut. On
// /notes the editor passes its own store, including unpromoted typing drafts.
export default function WorkspaceSearch({close}:{close:()=>void}) {
  const {store,allowed,error}=useNotes();
  return allowed?<QuickSearch store={store} error={error} close={close}/>:null;
}
