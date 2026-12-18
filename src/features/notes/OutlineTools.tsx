import { useEffect, useRef, useState } from 'react';
import { noteDay, shiftDay, type Block } from './model';
import { ownerPage, pageTitle, normalize, type PageEntry } from './pages';
import { foldable, type Row } from './outline';
import type { OutlineAction } from './outline-edits';

export type Edit = (block:Block,action:OutlineAction)=>void;
export type Transfer = {block:Block; kind:'day'|'move'|'copy'; count:number; protectedSource:boolean};

export function FoldButton({row,edit,reading=false}:{row:Row;edit:Edit;reading?:boolean}) {
  const empty=row.end===row.index+1;
  if(!foldable(row)||empty&&reading)return null;
  const label=empty?'Add inside toggle':row.folded?'Expand section':'Collapse section';
  return <button className="notes-fold" aria-label={label} title={label} aria-expanded={!empty&&!row.folded}
    onClick={()=>edit(row.block,empty?{type:'insert',text:'',child:true}:{type:'fold',folded:!row.folded})}>
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5 3.5 11 8l-6 4.5Z" stroke="currentColor" strokeLinejoin="round" fill={empty?'none':'currentColor'}/>
    </svg>
  </button>;
}

export function TransferDialog({action,pages,close,submit}:{
  action:Transfer;pages:PageEntry[];close:()=>void;submit:(date:string,page:string)=>Promise<void>;
}) {
  const {block,kind,count,protectedSource}=action;
  const daily=kind==='day',copy=kind==='copy';
  const today=noteDay();
  const [date,setDate]=useState(!ownerPage(block.id)&&block.date===today?shiftDay(today,1):today);
  const [query,setQuery]=useState(''),[selected,setSelected]=useState('');
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  const matches=pages.filter(e=>e.page.id!==ownerPage(block.id)&&normalize(pageTitle(e.page)).includes(normalize(query)));
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const element=dialog.current!;
    element.showModal();
    return ()=>element.close();
  },[]);
  const title=daily?'Move to another day':copy?'Copy to Page':'Move to Page';
  return <dialog ref={dialog} className="nw-dialog" aria-label={title} onCancel={e=>{if(busy)e.preventDefault();else close();}}>
    <form onSubmit={async e=>{
      e.preventDefault();
      if(busy)return;
      setBusy(true);
      try{await submit(daily?date:'',daily?'':selected);}
      catch(err){setError(err instanceof Error?err.message:String(err));setBusy(false);}
    }}>
      <h2>{title}</h2>
      {count>1&&<p>Includes all {count-1} blocks under this line, even when collapsed.</p>}
      {protectedSource&&<p>{daily?'Any linked tasks will move to the same day in Planning.':'The original writing and linked tasks will stay here.'}</p>}
      {daily?<label>Destination date<input type="date" required value={date} onChange={e=>setDate(e.target.value)}/></label>:<>
        <label>Find a Page<input type="search" value={query} onChange={e=>{setQuery(e.target.value);setSelected('');}}/></label>
        <div className="notes-destinations">
          {matches.map(({page,type})=><button key={page.id} type="button" aria-pressed={selected===page.id} onClick={()=>setSelected(page.id)}>
            {pageTitle(page)} <small>{type.name}</small>
          </button>)}
          {!matches.length&&<p>No other active Pages match.</p>}
        </div>
      </>}
      {error&&<p role="alert">{error}</p>}
      <footer><button type="button" disabled={busy} onClick={close}>Cancel</button>
        <button className="pl-primary" disabled={busy||(daily?!date||(!ownerPage(block.id)&&date===block.date):!selected)}>{copy?'Copy':'Move'}</button></footer>
    </form>
  </dialog>;
}
