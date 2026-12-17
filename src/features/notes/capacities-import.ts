import { limited } from './attachment-backup';
import { partsFor, verifiedBytes, type FilePart } from './attachments';
import { fingerprint, type ImportItem, type Preview } from './capacities';
import { normalize, pageRecord } from './pages';
import type { Notebook, Operation } from './model';
import type { NotesStore } from './store';

const uuid=(s:string)=>[s.slice(0,8),s.slice(8,12),s.slice(12,16),s.slice(16,20),s.slice(20,32)].join('-');
const pageKey=(i:ImportItem)=>'page1-'+uuid(i.key);
const sourcePattern=/^cap1-([a-f0-9]{32})-([a-f0-9]{16})-/;
const stamp=(iso:string)=>String(iso?Date.parse(iso):0).padStart(16,'0')+':capacities';

export interface Destination { blocked:string; notice:string }
export function destinations(items:ImportItem[],notebook:Notebook,operations:Operation[]) {
  const imported=new Map<string,string>();
  for(const op of operations){
    const m=sourcePattern.exec(op.id);
    if(m)imported.set(m[1],m[2]);
  }
  const result=new Map<string,Destination>();
  const dates=new Set(notebook.blocks.filter(b=>!b.deleted&&b.text.trim()).map(b=>b.date));
  const names=new Set(notebook.pages.map(p=>normalize(p.title)));
  const templates=new Set(notebook.templates.map(t=>normalize(t.name)));
  for(const i of items){
    const revision=imported.get(i.key);
    let blocked='',notice='';
    if(revision)blocked=i.revision.startsWith(revision)?'Already imported':'Source changed since import. Existing copy kept.';
    else if(i.kind==='day'&&dates.has(i.date))notice='Append to existing day';
    else if(i.kind==='page'&&names.has(normalize(i.title)))notice='Same title. Creates a separate Page.';
    else if(i.kind==='template'&&(templates.has(normalize(i.title))||normalize(i.title)==='daily'))blocked='Template name already in use';
    result.set(i.key,{blocked,notice});
  }
  return result;
}

export function selectionSummary(items:ImportItem[]) {
  const files=new Map(items.flatMap(item=>item.files.map(f=>[f.hash,f] as const)));
  return {
    pages:items.filter(i=>i.kind==='page').length, days:items.filter(i=>i.kind==='day').length,
    templates:items.filter(i=>i.kind==='template').length,files,
    bytes:[...files.values()].reduce((sum,f)=>sum+f.size,0),
    links:items.reduce((sum,i)=>sum+i.references,0),
  };
}

// Source identity is separate from the revision. A different export with the
// same paths cannot overwrite changed, deleted or archived local content.
export async function makeRecords(items:ImportItem[],notebook:Notebook,history:Operation[]) {
  if(!items.length)throw new RangeError('Choose at least one item.');
  const status=destinations(items,notebook,history);
  const records:Operation[]=[];
  const seen=new Set<string>();
  const lastOrder=new Map<string,number>();
  for(const b of notebook.blocks)lastOrder.set(b.date,Math.max(lastOrder.get(b.date)??0,b.order));
  const labels=new Map(notebook.labels.map(l=>[l.id.split('-')[0]+':'+normalize(l.name),l.id]));
  const knownIds=new Set(labels.values());
  async function label(prefix:'type1'|'collection1',name:string){
    const key=prefix+':'+normalize(name);
    const known=labels.get(key);
    if(known)return known;
    const digest=await fingerprint(key);
    const id=prefix+'-'+digest;
    if(!knownIds.has(id)){
      const op=pageRecord(id,{name,icon:''},stamp(''));
      records.push({...op,id:'caplabel-'+digest});
      knownIds.add(id);
    }
    labels.set(key,id);
    return id;
  }
  for(const i of items){
    if(seen.has(i.key)||status.get(i.key)?.blocked)throw new RangeError('Selection changed. Review the preview again.');
    seen.add(i.key);
    const prefix='cap1-'+i.key+'-'+i.revision.slice(0,16)+'-';
    const time=stamp(i.updated);
    if(i.kind==='template'){
      records.push({id:prefix+'0',kind:'template',entity:'capt-'+i.key,stamp:time,patch:{name:i.title,text:i.pieces[0].text}});
      continue;
    }
    const page=i.kind==='page'?pageKey(i):'';
    if(page){
      const typeId=await label('type1',i.type);
      const collections:string[]=[];
      for(const name of i.collections)collections.push(await label('collection1',name));
      const op=pageRecord(page,{title:i.title,createdAt:i.created,typeId,collections,tags:i.tags},time);
      records.push({...op,id:prefix+'0'});
    }
    let order=page?0:lastOrder.get(i.date)??0;
    for(const [index,piece] of i.pieces.entries()){
      const patch={text:piece.text,style:piece.style,date:i.date||i.created.slice(0,10),createdAt:i.created,order:++order};
      const id=prefix+String(index+1);
      if(page){
        const entity=(piece.continuation?'cont1-':'part1-')+page.slice(6)+'-'+uuid(i.key.slice(0,24)+index.toString(16).padStart(8,'0'));
        records.push({...pageRecord(entity,patch,time),id});
      }else{
        const entity=(piece.continuation?'continued-':'')+'capday-'+i.key+'-'+index;
        records.push({id,entity,kind:'block',stamp:time,patch});
      }
    }
    if(!page)lastOrder.set(i.date,order);
  }
  return records;
}

// Nothing touches the notebook until every selected original has been
// rechecked and the user has confirmed the final review.
export async function importSelected(store:NotesStore,preview:Preview,keys:Set<string>,progress?:(done:number,total:number)=>void) {
  const items=preview.items.filter(i=>keys.has(i.key));
  if(!items.length||items.length!==keys.size)throw new RangeError('Review the selected items again.');
  const {files}=selectionSummary(items);
  const parts:FilePart[]=[];
  let done=0;
  for(const [hash,file] of files){
    if(!store.active)throw Error('Notes account changed.');
    const asset=preview.assets.get(hash);
    if(!asset)throw Error('A required original is missing. Nothing imported.');
    const bytes=await limited(asset.entry,file.size);
    parts.push(...partsFor(hash,await verifiedBytes(file,bytes)));
    progress?.(++done,files.size);
  }
  await store.commitImport(parts,(book,history)=>makeRecords(items,book,history));
  return items.length;
}
