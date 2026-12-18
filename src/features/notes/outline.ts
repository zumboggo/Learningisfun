import type { Block, Notebook, Operation } from './model';
import { ownerPage } from './pages';

export type Outline = { depth?:number; toggle?:boolean; folded?:boolean };
export type Layout = Map<string, Outline>;
export const maxDepth = 12;
const marker = 'lif-note-outline-v1';

// The server already transports private, versioned records in hidden templates.
// Keep layout independent of the text draft so typing cannot undo a fold.
export function layoutRecord(id:string, patch:Outline, stamp:string):Operation {
  return { id:crypto.randomUUID(), entity:'outline1', kind:'template', stamp,
    patch:{name:marker, deleted:true, text:JSON.stringify({id,...patch})} };
}
export function readLayout(op:Operation, layout:Layout) {
  if(op.kind!=='template'||op.entity!=='outline1')return false;
  const {name,deleted,text}=op.patch;
  if(name!==marker||deleted!==true||typeof text!=='string')throw Error('Invalid outline record.');
  const {id,...patch}=JSON.parse(text);
  if(typeof id!=='string'||!/^[a-zA-Z0-9-]{1,100}$/.test(id))throw Error('Invalid outline block.');
  for(const [key,value] of Object.entries(patch)){
    if(key==='depth' ? typeof value!=='number'||!Number.isInteger(value)||value<0||value>maxDepth
      : !['toggle','folded'].includes(key)||typeof value!=='boolean')throw Error('Invalid outline field.');
  }
  layout.set(id,{...layout.get(id),...patch});
  return true;
}

export interface Row {
  block:Block; index:number; end:number; depth:number; parent?:Row;
  toggle:boolean; folded:boolean; hidden:boolean;
}
export const foldable=(row:Row)=>row.toggle||row.end>row.index+1;
export const blockOrder=(a:Block,b:Block)=>a.order-b.order||a.id.localeCompare(b.id);
export function documentAt(book:Notebook,page:string,date:string) {
  return (page?book.pageBlocks:book.blocks)
    .filter(b=>!b.deleted&&(page?ownerPage(b.id)===page:b.date===date)).sort(blockOrder);
}
export function documentFor(book:Notebook,source:Block) {
  return documentAt(book,ownerPage(source.id),source.date);
}

// Build ranges before filtering or paginating. A heading owns the following
// prose up to the next heading. Explicit indentation can nest either kind.
export function outline(blocks:Block[], layout:Layout):Row[] {
  const stack:Row[]=[];
  return blocks.map((block,index)=>{
    const meta=layout.get(block.id);
    const depth=Math.min(meta?.depth||0,(stack.at(-1)?.depth??-1)+1);
    while(stack.length){
      const top=stack.at(-1)!;
      if(top.depth<depth || (top.depth===depth && top.block.style==='heading' && block.style!=='heading'))break;
      top.end=index;
      stack.pop();
    }
    const parent=stack.at(-1);
    const row:Row={block,index,end:blocks.length,depth,parent,toggle:!!meta?.toggle,folded:!!meta?.folded,
      hidden:!!parent&&(parent.hidden||parent.folded)};
    stack.push(row);
    return row;
  });
}

export function visibleRows(rows:Row[], reveal:string) {
  const target=rows.find(r=>r.block.id===reveal);
  if(!target?.hidden)return rows.filter(r=>!r.hidden);
  const open=new Set<Row>();
  for(let p=target.parent;p;p=p.parent)open.add(p);
  const visible:Row[]=[];
  for(let i=0;i<rows.length;){
    const row=rows[i], folded=row.folded&&!open.has(row);
    visible.push(folded===row.folded?row:{...row,folded});
    i=folded?row.end:i+1;
  }
  return visible;
}

// Split only on explicit conversion. Keep the words above the selected line
// and use the indented part of an existing list as its body.
export function toggleParts(text:string, caret:number) {
  const start=caret?text.lastIndexOf('\n',caret-1)+1:0;
  const end=text.indexOf('\n',start);
  const label=text.slice(start,end<0?undefined:end);
  if(!label.trim())throw new RangeError('Choose a line with text.');
  const after=end<0?'':text.slice(end+1);
  const list=/^(\s*)(?:[-*]|\d+\.)\s/.exec(label);
  const boundary=list?after.split('\n').findIndex(line=>line.trim()&&line.search(/\S/)<=list[1].length):-1;
  const lines=after.split('\n');
  return {before:text.slice(0,start).trimEnd(),label,
    body:(boundary<0?after:lines.slice(0,boundary).join('\n')).trimEnd(),
    rest:boundary<0?'':lines.slice(boundary).join('\n')};
}
