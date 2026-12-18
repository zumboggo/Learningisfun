import type { Block, Notebook, Operation } from './model';
import { continues, ownerPage, pageRecord, partId } from './pages';
import { documentAt, documentFor, foldable, layoutRecord, maxDepth, outline, toggleParts, type Outline } from './outline';
import { planningTodo } from './writing';

export type OutlineAction =
  | {type:'indent'|'outdent'} | {type:'duplicate'}
  | {type:'toggle'; caret:number}
  | {type:'fold'|'foldAll'; folded:boolean}
  | {type:'insert'; text:string; child:boolean}
  | {type:'reorder'; target:string; side?:'before'|'after'}
  | {type:'transfer'; page?:string; date?:string; copy:boolean};

export function needsOriginal(book:Notebook, b:Block) {
  return b.style==='writing'||book.tasks.some(t=>t.blockId===b.id&&!t.detached&&!t.removed);
}

// Allocate one gap for the whole branch. Only renumber the document when
// coincident positions or floating point precision prevent a strict ordering.
function orders(list:Block[], index:number, count:number, renumber:(b:Block,order:number)=>void) {
  const left=list[index-1]?.order, right=list[index]?.order;
  const start=left??((right??count+1)-count-1);
  const step=right===undefined?1:(right-start)/(count+1);
  const values=Array.from({length:count},(_,i)=>start+step*(i+1));
  if(values.every((v,i)=>Math.abs(v)<=1e15 && v>(values[i-1]??start) && (right===undefined||v<right)))return values;
  list.forEach((b,i)=>{
    const value=i+1+(i>=index?count:0);
    if(b.order!==value)renumber(b,value);
  });
  return values.map((_,i)=>index+i+1);
}

// Plan the complete edit against the latest promoted drafts. The store appends
// the returned operations in one transaction, including both sides of a move.
export function planEdit(book:Notebook, source:Block, action:OutlineAction, stamp:()=>string) {
  const page=ownerPage(source.id);
  const list=documentFor(book,source);
  const rows=outline(list,book.layout);
  const root=rows.find(r=>r.block.id===source.id);
  const changed=()=>new RangeError('The note changed. Choose blocks in the same note.');
  if(!root || (page&&!book.pages.some(p=>p.id===page&&!p.trashed)))throw changed();
  const branch=rows.slice(root.index,root.end);
  const records:Operation[]=[];
  let focus='';
  const metadata=(id:string,patch:Outline)=>records.push(layoutRecord(id,patch,stamp()));
  const update=(id:string,delta:Partial<Omit<Block,'id'>>,baseText?:string)=>{
    const op:Operation=ownerPage(id)?pageRecord(id,delta,stamp(),baseText):{
      id:crypto.randomUUID(),kind:'block',entity:id,stamp:stamp(),patch:delta,
      ...(baseText===undefined?{}:{baseText})
    };
    if(new TextEncoder().encode(JSON.stringify(op)).length>120000)throw new RangeError('Split this paragraph before moving it.');
    records.push(op);
  };
  const renumber=(b:Block,order:number)=>update(b.id,{order});
  const shift=(amount:number)=>{
    if(!amount)return;
    if(branch.some(r=>r.depth+amount>maxDepth||r.depth+amount<0))throw new RangeError('This section has reached the indentation limit.');
    for(const r of branch)metadata(r.block.id,{depth:r.depth+amount});
  };
  const move=(slot:number)=>{
    if(slot>=root.index&&slot<=root.end)return;
    const remaining=[...list.slice(0,root.index),...list.slice(root.end)];
    const position=slot>root.end?slot-branch.length:slot;
    const positions=orders(remaining,position,branch.length,renumber);
    branch.forEach((r,i)=>renumber(r.block,positions[i]));
  };
  const create=(text:string,depth:number,order:number,style:Block['style']='paragraph')=>{
    const id=page?partId(page):crypto.randomUUID();
    update(id,{text,order,style,date:root.block.date,createdAt:new Date().toISOString()});
    if(depth)metadata(id,{depth});
    return id;
  };

  switch(action.type){
    case 'fold':
    case 'foldAll':
      for(const row of action.type==='fold'?[root]:rows){
        if(foldable(row)&&row.folded!==action.folded)metadata(row.block.id,{folded:action.folded});
      }
      break;
    case 'indent': {
      let previous=rows[root.index-1];
      while(previous&&previous.depth>root.depth&&previous.parent)previous=previous.parent;
      if(!previous||previous.depth<root.depth)throw new RangeError('Indent below a preceding line at the same level.');
      shift(1);
      if(previous.folded)metadata(previous.block.id,{folded:false});
      break;
    }
    case 'outdent': {
      if(!root.depth)break;
      shift(-1);
      // Keep following siblings attached to their original parent.
      let parent=root.parent;
      while(parent&&parent.depth===root.depth)parent=parent.parent;
      if(parent)move(parent.end);
      break;
    }
    case 'reorder': {
      const target=rows.find(r=>r.block.id===action.target);
      if(!target)throw changed();
      if(target.index>=root.index&&target.index<root.end)break;
      const after=action.side?action.side==='after':root.index<target.index;
      const slot=after?target.end:target.index;
      if(slot===root.end||slot===root.index)break;
      shift(target.depth-root.depth);
      move(slot);
      break;
    }
    case 'insert': {
      const depth=root.depth+Number(action.child);
      if(depth>maxDepth)throw new RangeError('Use Shift+Tab to return to a higher level.');
      const [order]=orders(list,root.index+1,1,renumber);
      const heading=/^#{1,3}\s/.test(action.text);
      focus=create(action.text.replace(/^#{1,3}\s/,''),depth,order,heading?'heading':'paragraph');
      if(root.folded)metadata(source.id,{folded:false});
      break;
    }
    case 'toggle': {
      if(root.toggle){
        metadata(source.id,{toggle:false,folded:false});
        for(const r of branch.slice(1))if(r.depth>root.depth)metadata(r.block.id,{depth:r.depth-1});
        break;
      }
      if(root.depth>=maxDepth)throw new RangeError('Outdent this line before making it a toggle.');
      if(source.text!==root.block.text)throw changed();
      if(!source.text.includes('\n')||needsOriginal(book,root.block)||planningTodo(source.text)){
        metadata(source.id,{toggle:true,folded:false});
        focus=source.id;
        break;
      }
      const {before,label,body,rest}=toggleParts(source.text,action.caret);
      const positions=orders(list,root.index+1,[before,body,rest].filter(Boolean).length,renumber);
      update(source.id,{text:before||label},source.text);
      focus=before?create(label,root.depth,positions.shift()!):source.id;
      metadata(focus,{toggle:true,folded:false});
      if(body)create(body,root.depth+1,positions.shift()!);
      if(rest)create(rest,root.depth,positions.shift()!);
      break;
    }
    case 'duplicate':
    case 'transfer': {
      const duplicate=action.type==='duplicate';
      const toPage=duplicate?page:action.page||'';
      const date=duplicate?source.date:action.date;
      const copy=duplicate||action.copy;
      if(!duplicate){
        if(toPage){
          if(toPage===page||!book.pages.some(p=>p.id===toPage&&!p.trashed&&!p.archived))throw new RangeError('Choose another available Page.');
          if(!copy&&branch.some(r=>needsOriginal(book,r.block)))throw new RangeError('This section contains saved writing or a linked task. Use Copy to Page to keep the original.');
        }else if(!date||!/^\d{4}-\d\d-\d\d$/.test(date)||isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||(!page&&date===source.date)){
          throw new RangeError('Choose another day.');
        }
      }
      const destination=duplicate?list:documentAt(book,toPage,date||source.date);
      const positions=orders(destination,duplicate?root.end:destination.length,branch.length,renumber);
      const createdAt=new Date().toISOString();
      branch.forEach(({block:b,depth,toggle,folded},i)=>{
        const order=positions[i];
        const level=duplicate?depth:depth-root.depth;
        if(!page&&!toPage&&!copy){
          update(b.id,{date,order});
          if(level!==depth)metadata(b.id,{depth:level});
          const task=book.tasks.find(t=>t.blockId===b.id&&!t.detached&&!t.removed);
          if(task)records.push({kind:'task',entity:task.id,id:crypto.randomUUID(),stamp:stamp(),patch:{date:date!}});
          if(!i)focus=b.id;
          return;
        }
        const id=toPage?partId(toPage,continues(b.id)):
          (continues(b.id)?'continued-':'')+(planningTodo(b.text)?'copied-':'')+crypto.randomUUID();
        const writing=b.style==='writing';
        const text=writing&&b.title?b.title+'\n\n'+b.text:b.text;
        update(id,{date:date||b.date,order,text,style:writing?'paragraph':b.style,createdAt});
        if(level||toggle||folded)metadata(id,{depth:level,toggle,folded});
        if(!copy)update(b.id,{deleted:true});
        if(!i)focus=id;
      });
      break;
    }
  }
  return {records,focus};
}
