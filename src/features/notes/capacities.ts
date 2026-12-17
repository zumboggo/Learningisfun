import type JSZip from 'jszip';
import { limited } from './attachment-backup';
import { attachmentText, describeAttachment, maxFileBytes, mime, type Attachment } from './attachments';
import { normalize } from './pages';
import { documentPieces, splitText, tagToken, type Piece } from './writing';

export interface ImportItem {
  key:string;
  revision:string;
  path:string;
  title:string;
  type:string;
  folder:string;
  kind:'page'|'day'|'template';
  date:string;
  created:string;
  updated:string;
  tags:string[];
  collections:string[];
  pieces:Piece[];
  files:Attachment[];
  warnings:string[];
  references:number;
  linkOnly:boolean;
}

export interface Preview {
  items:ImportItem[];
  assets:Map<string,{ref:Attachment;entry:JSZip.JSZipObject}>;
  skipped:{path:string;reason:string}[];
  images:number;
  pdfs:number;
  audio:number;
  emptyDays:number;
  repeatedDays:number;
  sourceCount:number;
}

const decoder=new TextDecoder('utf-8',{fatal:true});
const nameOf=(path:string)=>path.split('/').at(-1)!;
const stem=(path:string)=>nameOf(path).replace(/\.md$/i,'');
const timestamp=(s:string)=>s&&/^\d{4}-\d\d-\d\d(?:T|$)/.test(s)&&Number.isFinite(Date.parse(s))&&Date.parse(s)>0&&Date.parse(s)<=Date.now()+86400000
  ? new Date(s).toISOString() : '';
const validDay=(s:string)=>/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;

export async function fingerprint(value:string) {
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes,0,16),n=>n.toString(16).padStart(2,'0')).join('');
}

// Only the export's flat metadata dialect. Never interpret arbitrary YAML
// objects, anchors, HTML, embedded instructions or remote media.
function scalar(value:string) {
  const v=value.trim();
  if(v==='null'||v==='[]')return '';
  if(v.length>1&&v.startsWith("'")&&v.endsWith("'"))return v.slice(1,-1).replaceAll("''","'");
  if(v.length>1&&v.startsWith('"')&&v.endsWith('"')){
    try{return String(JSON.parse(v));}catch{return v.slice(1,-1);}
  }
  return v;
}
function labels(value:string,tags=false) {
  const text=value.trim();
  const values=text.startsWith('[')&&text.endsWith(']')
    ? (text.slice(1,-1).match(/'(?:[^']|'')*'|"(?:[^"\\]|\\.)*"|[^,\s][^,]*/g)||[]).map(scalar)
    : text.split(',');
  const unique=new Map<string,string>();
  for(const raw of values) {
    const name=(tags?raw.trim().replace(/^#/,'').replace(/^\[(.*)\]$/,'$1'):raw).trim();
    if(name)unique.set(normalize(name),name);
  }
  if(unique.size>100||[...unique.values()].some(v=>v.length>80))throw Error('Too many labels or a label over 80 characters.');
  return [...unique.values()];
}
interface Source {
  path:string;
  folder:string;
  meta:Record<string,string>;
  body:string;
  exported:string;
}
function source(path:string,text:string,exported:string):Source {
  const match=/^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text.replace(/^\uFEFF/,''));
  if(!match)throw Error('Missing Capacities metadata.');
  const meta:Record<string,string>=Object.create(null);
  for(const line of match[1].split('\n')) {
    if(!line.trim())continue;
    const colon=line.indexOf(':');
    if(colon<1||/^\s/.test(line))throw Error('Unsupported metadata layout.');
    meta[line.slice(0,colon)]=scalar(line.slice(colon+1));
  }
  if(!meta.type)throw Error('Missing object type.');
  return {path,folder:path.split('/').at(-2)!,meta,body:text.slice(match[0].length).trimEnd().replace(/^\n+/,''),exported};
}
function resolvePath(path:string,href:string) {
  const parts=path.split('/');
  parts.pop();
  const base=parts.length-1;
  for(const part of href.split(/[?#]/,1)[0].split('/')){
    if(part==='.')continue;
    if(part==='..'){
      if(parts.length<=base)return '';
      parts.pop();
    }else{
      let decoded:string;
      try{decoded=decodeURIComponent(part).normalize('NFC');}catch{return '';}
      if(!decoded||decoded==='..'||decoded==='.'||/[\\/\p{Cc}]/u.test(decoded))return '';
      parts.push(decoded);
    }
  }
  return parts.join('/');
}
function http(value:string) {
  return /^https?:\/\/[^\s<>]+$/i.test(value||'')?value:'';
}
const friendly:Record<string,string>={Sop:'SOP',VocabPassage:'Vocabulary passage',Weblink:'Web link'};
const link=/!?\[((?:\\[^\n]|[^\]\\\n]){0,1024})\]\(((?:\.\.?\/)(?:[^()\n]|\([^()\n]*\))*)\)/gu;

async function convert(doc:Source,sources:Map<string,Source>,media:Map<string,Attachment>):Promise<ImportItem|null>{
  const {path,folder,meta,body}=doc;
  const daily=folder==='DailyNotes'||meta.type==='DailyNote';
  const template=!daily&&(meta.type==='Template'||meta.isTemplate==='true'||folder==='Templates');
  const title=(meta.title||stem(path)).trim()||'Untitled page';
  if(title.length>300)throw Error('Title exceeds 300 characters.');
  const type=Object.hasOwn(friendly,meta.type)?friendly[meta.type]:meta.type;
  if(!type.trim()||type.length>80)throw Error('Unsupported object type.');
  const tags=labels(meta.tags||'',true),collections=labels(meta.collections||'');
  const fileDate=/^(\d{4}-\d\d-\d\d)(?: \(\d+\))?$/.exec(stem(path))?.[1]||'';
  const date=daily?fileDate||meta.date?.slice(0,10)||'':'';
  if(daily&&!validDay(date))throw Error('Missing or invalid Daily Note date.');
  const when=timestamp(meta.createdAt)||timestamp(meta.date)||timestamp(meta.dateRead);
  const created=(daily?date+'T00:00:00.000Z':when)||doc.exported;
  const updated=timestamp(meta.lastUpdated)||when;
  const warnings=new Set<string>(),pieces:Piece[]=[],files:Attachment[]=[];
  let references=0;
  const parts:string[]=[];
  const external=http(meta.url);
  const mediaObject=folder==='PDFs'||folder==='Images';
  const linkOnly=mediaObject&&!!external&&!body.includes('Media/');
  if(linkOnly)warnings.add('External link only. No local file.');
  if(daily&&fileDate&&meta.date&&fileDate!==meta.date.slice(0,10))warnings.add('Using the calendar date in the filename.');
  if((daily||template)&&tags.length)parts.push(tags.map(tagToken).join(' '));
  if(meta.coverImage)parts.push(meta.coverImage);
  if(external&&!body.includes(external))parts.push(external);
  if(meta.description)parts.push(meta.description);
  for(const [key,label] of [['writtenBy','Written by'],['vocabulary','Vocabulary'],['peopleInvolved','People'],['dateRead','Date read'],['aliases','Aliases']]){
    if(meta[key])parts.push(label+' · '+meta[key]);
  }
  if(!daily&&meta.date)parts.push('Date · '+meta.date.slice(0,10));
  if(!meta.title)warnings.add('Using the filename as the title.');
  if(mediaObject){
    if(!linkOnly)parts.push(body.replace(/^Media:\s*/,''));
    else if(!body.startsWith('Media:'))parts.push(body);
  }else parts.push(body);
  const content=parts.filter(Boolean).join('\n\n').replace(/lif-(file|page):/gi,'lif-$1∶');
  let pending='',pos=0;
  function flush(){
    const text=pending.trimEnd().replace(/^\n+/,'');
    // Keep very long lists and journals compact without losing line breaks.
    if(text.split('\n\n',41).length>40) {
      for(const [i,value] of splitText(text).entries())pieces.push({text:value,style:'paragraph',continuation:i>0});
    }else if(text)pieces.push(...documentPieces(text));
    pending='';
  }
  for(const m of content.matchAll(link)){
    pending+=content.slice(pos,m.index);
    pos=m.index+m[0].length;
    const target=resolvePath(path,m[2]),ref=media.get(target);
    if(ref){
      flush();
      files.push(ref);
      pieces.push({text:attachmentText(ref),style:'paragraph'});
      continue;
    }
    const related=sources.get(target);
    const label=m[1].replace(/\\([[\]])/g,'$1')||stem(target)||'Reference';
    if(/\.md$/i.test(target)){
      references++;
      // Capacities adds a second link to the metadata immediately after a file.
      if(/\/?(Images|PDFs)\//.test(target)&&files.length&&!pending.trim()&&/ - (?:notes|metadata|properties|details|info|object)$/i.test(label))continue;
      const url=http(related?.meta.url||'');
      pending+=url?'['+label+']('+url+')':label;
    }else{
      warnings.add(/\.csv$/i.test(target)?'Collection link kept as text.':/\/(?:Audios|Files)\//.test('/'+target)?'Unsupported attachment kept as text.':'Missing attachment kept as text.');
      pending+='['+label+']';
    }
  }
  pending+=content.slice(pos);
  flush();
  if(daily&&!pieces.length)return null;
  if(template&&(files.length||content.length>40000||title.length>40||!/^[\p{L}\p{N}_-]+$/u.test(title))) {
    warnings.add('Saved as a Page. Use Save as template after import.');
  }
  const asTemplate=template&&!warnings.size&&!!content.trim();
  if(asTemplate){
    pieces.splice(0,pieces.length,{text:content,style:'paragraph'});
  }
  if(!pieces.length)warnings.add('Title only.');
  if(!daily&&!asTemplate&&!updated)warnings.add('No edit date. Listed after dated Pages.');
  const key=await fingerprint(path);
  const revision=await fingerprint(JSON.stringify([meta,body,files.map(f=>f.hash)]));
  return {key,revision,path,title,type:daily?'Daily note':asTemplate?'Template':template?'Page':type,
    kind:daily?'day':asTemplate?'template':'page',folder,date,created,updated,tags,collections,pieces,files,
    warnings:[...warnings],references,linkOnly};
}

export const maxExportBytes=500_000_000;
export async function previewCapacities(data:ArrayBuffer,progress?:(done:number,total:number)=>void,signal?:AbortSignal):Promise<Preview>{
  if(data.byteLength>maxExportBytes)throw Error('Choose a Capacities ZIP under 500 MB.');
  const {default:JSZip}=await import('jszip');
  const zip=await JSZip.loadAsync(data);
  const entries=Object.values(zip.files).filter(f=>!f.dir&&!f.name.startsWith('__MACOSX/'));
  if(entries.length>10000)throw Error('Too many files. Choose a smaller export.');
  const assets:Preview['assets']=new Map(),media=new Map<string,Attachment>();
  const sources=new Map<string,Source>(),skipped:Preview['skipped']=[];
  const paths=new Set<string>();
  const items:ImportItem[]=[];
  let pdfs=0,images=0,audio=0,emptyDays=0,sourceCount=0,textBytes=0,fileBytes=0,done=0;
  const daily=new Map<string,number>();
  for(const entry of entries){
    signal?.throwIfAborted();
    if((++done%20)===0)progress?.(done,entries.length);
    const path=entry.name.normalize('NFC');
    if(entry.unsafeOriginalName&&entry.unsafeOriginalName!==entry.name||path.startsWith('/')||/[\\\p{Cc}]/u.test(path)||
      path.split('/').some(p=>!p||p==='.'||p==='..')||paths.has(path))throw Error('Unsafe or ambiguous paths in this ZIP.');
    paths.add(path);
    if(/(?:^|\/)Audios\//.test(path)){
      if(/\.md$/i.test(path))audio++;
      continue;
    }
    if(/(?:^|\/)Files\//.test(path)){
      if(/(?:^|\/)Files\/[^/]+\.md$/i.test(path))skipped.push({path,reason:'Other file types are excluded.'});
      continue;
    }
    if(/(?:^|\/)(Images|PDFs)\/Media\/[^/]+$/i.test(path)){
      const ext=path.split('.').at(-1)!.toLowerCase().replace(/^jpeg$/,'jpg');
      if(!Object.hasOwn(mime,ext)){skipped.push({path,reason:'Unsupported media format.'});continue;}
      if(fileBytes>=220_000_000)throw Error('Originals exceed the 220 MB backup limit.');
      let bytes:Uint8Array;
      try{bytes=await limited(entry,maxFileBytes);}catch{throw Error('An original exceeds 10 MB or cannot be read. Choose a smaller or undamaged export.');}
      fileBytes+=bytes.length;
      if(fileBytes>220_000_000)throw Error('Originals exceed the 220 MB backup limit.');
      try{
        const ref=await describeAttachment(nameOf(path),bytes,mime[ext as keyof typeof mime]);
        media.set(path,ref);
        assets.set(ref.hash,{ref,entry});
        if(ref.ext==='pdf')pdfs++;else images++;
      }catch{skipped.push({path,reason:'File contents do not match an image or PDF.'});}
      continue;
    }
    if(!/\/[^/]+\.md$/i.test(path)||path.includes('/Media/'))continue;
    sourceCount++;
    const raw=await limited(entry,6_000_000);
    textBytes+=raw.length;
    if(textBytes>35_000_000||sourceCount>5000)throw Error('Choose a smaller export of up to 5,000 notes and 35 MB of writing.');
    try{
      const doc=source(path,decoder.decode(raw).replace(/\r\n?/g,'\n'),entry.date.toISOString());
      sources.set(path,doc);
      if(doc.folder==='DailyNotes'){
        const date=stem(path).slice(0,10);
        daily.set(date,(daily.get(date)||0)+1);
      }
    }catch(e){skipped.push({path,reason:e instanceof Error?e.message:'Unreadable Markdown.'});}
  }
  if(!sources.size)throw Error('No Capacities notes found. Choose the original Markdown export ZIP.');
  progress?.(entries.length,entries.length);
  for(const doc of sources.values()){
    signal?.throwIfAborted();
    try{
      const item=await convert(doc,sources,media);
      if(!item){emptyDays++;continue;}
      if(item.kind==='day'&&(daily.get(item.date)||0)>1)item.warnings.push('Another export file has the same calendar date.');
      items.push(item);
    }catch(e){skipped.push({path:doc.path,reason:e instanceof Error?e.message:'Could not convert this item.'});}
  }
  // Offer standalone originals without a metadata record, including cover art.
  const described=new Set(items.filter(i=>i.folder==='Images'||i.folder==='PDFs').flatMap(i=>i.files.map(f=>f.hash)));
  for(const [path,ref] of media){
    if(described.has(ref.hash))continue;
    const folder=ref.ext==='pdf'?'PDFs':'Images';
    const key=await fingerprint(path);
    items.push({key,revision:ref.hash.slice(0,32),path,folder,kind:'page',title:ref.name,type:ref.ext==='pdf'?'PDF':'Image',
      date:'',created:assets.get(ref.hash)!.entry.date.toISOString(),updated:'',tags:[],collections:[],
      pieces:[{text:attachmentText(ref),style:'paragraph'}],files:[ref],warnings:['Standalone original.'],references:0,linkOnly:false});
    described.add(ref.hash);
  }
  const priority=['Pages','DailyNotes','Recipes','Songs','Writings','Meetings','Templates','Weblinks','Images','PDFs'];
  const rank=(folder:string)=>priority.includes(folder)?priority.indexOf(folder):priority.length;
  items.sort((a,b)=>rank(a.folder)-rank(b.folder)||a.folder.localeCompare(b.folder)||b.date.localeCompare(a.date)||
    b.updated.localeCompare(a.updated)||a.path.localeCompare(b.path));
  return {items,assets,images,pdfs,audio,skipped,sourceCount,emptyDays,repeatedDays:[...daily.values()].filter(n=>n>1).length};
}
