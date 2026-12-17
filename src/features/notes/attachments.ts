import type { Operation } from './model';

export const maxFileBytes = 10 * 1024 * 1024;
export const mime = { jpg:'image/jpeg', png:'image/png', webp:'image/webp', gif:'image/gif', pdf:'application/pdf' } as const;
export const acceptedFiles = Object.values(mime).join(',');
export type Extension = keyof typeof mime;
export interface Attachment { hash:string; size:number; ext:Extension; name:string; caption:string }
export interface FilePart { id:string; hash:string; index:number; bytes:Uint8Array; pending:number }
export interface PreparedFile { ref:Attachment; parts:FilePart[] }
export const formatBytes = (bytes:number) => bytes<1048576 ? Math.max(1,Math.round(bytes/1024))+' KB' : (bytes/1048576).toFixed(1)+' MB';
export const assetPath = (ref:Attachment) => 'Attachments/'+ref.hash+'.'+ref.ext;

// The reference is the entire paragraph. No arbitrary URL or user-supplied
// file path ever reaches the viewer, archive or network.
export function attachment(text:string):Attachment | undefined {
  const m=/^!?\[([^\n\r\]]{1,180})\]\(lif-file:([a-f0-9]{64})\/(\d{1,8})\.(jpg|png|webp|gif|pdf)\)(?:\n([\s\S]*))?$/.exec(text);
  if (!m || +m[3]<1 || +m[3]>maxFileBytes || /[\\/\p{Cc}]/u.test(m[1])) return;
  if(safeName(m[1],m[4] as Extension)!==m[1])return;
  return { name:m[1],hash:m[2],size:+m[3],ext:m[4] as Extension,caption:m[5]||'' };
}
export function attachmentText(ref:Attachment) {
  return (ref.ext==='pdf'?'':'!')+'['+ref.name+'](lif-file:'+ref.hash+'/'+ref.size+'.'+ref.ext+')'+(ref.caption?'\n'+ref.caption:'');
}
export function visibleText(text:string) {
  const ref=attachment(text);
  return ref ? [ref.name.replaceAll('#','＃'),ref.caption].filter(Boolean).join('\n') : text;
}
export function attachmentMarkdown(ref:Attachment, depth=0) {
  const label=ref.name.replaceAll('[','\\[');
  return (ref.ext==='pdf'?'':'!')+'['+label+']('+'../'.repeat(depth)+assetPath(ref)+')'+(ref.caption?'\n\n'+ref.caption:'');
}
function safeName(name:string,ext:Extension) {
  const stem=name.replace(/\.[a-z0-9]{1,8}$/i,'').replace(/[\\/\]\p{Cc}\u202a-\u202e\u2066-\u2069]/gu,'_').trim().slice(0,165).trimEnd();
  const suffix = ext==='jpg' && /\.jpeg$/i.test(name) ? 'jpeg' : ext;
  return (stem && !/^\.+$/.test(stem)?stem:ext==='pdf'?'Document':'Image')+'.'+suffix;
}

export function fileExtension(bytes:Uint8Array):Extension {
  const starts=(...sig:number[])=>sig.every((v,i)=>bytes[i]===v);
  const ascii=(start:number,end:number)=>String.fromCharCode(...bytes.subarray(start,end));
  if(bytes.length<12 || bytes.length>maxFileBytes)throw new RangeError('Choose a valid image or PDF up to 10 MB.');
  if(starts(137,80,78,71,13,10,26,10) && ascii(12,16)==='IHDR')return 'png';
  if(starts(255,216,255))return 'jpg';
  if(/^GIF8[79]a$/.test(ascii(0,6)))return 'gif';
  if(ascii(0,4)==='RIFF' && ascii(8,12)==='WEBP' && ascii(12,15)==='VP8')return 'webp';
  if(/^%PDF-\d\.\d/.test(ascii(0,8)) && ascii(Math.max(0,bytes.length-2048),bytes.length).includes('%%EOF'))return 'pdf';
  throw new RangeError('Choose a JPEG, PNG, GIF, WebP or PDF file.');
}
async function digest(bytes:Uint8Array) {
  const hash=await crypto.subtle.digest('SHA-256',bytes.slice().buffer);
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
}

// Keep 100 private-notes records below 1 MB of file payload per cursor page.
// The content hash, sequence and fixed wire stamp make retries byte-identical
// across devices. Only the transport encodes bytes, never the text history.
const partBytes = 6144;
const marker='lif-notes-file-v1';
const prefix='file1-';
const stamp='0000000000000000:file1';
const partKey=(hash:string,index:number)=>prefix+hash+'-'+index;
export function partsFor(hash:string,bytes:Uint8Array):FilePart[] {
  const parts:FilePart[]=[];
  for(let index=0;index*partBytes<bytes.length;index++)parts.push({
    id:partKey(hash,index),hash,index,pending:1,bytes:bytes.slice(index*partBytes,(index+1)*partBytes),
  });
  return parts;
}

export async function prepareFile(file:File):Promise<PreparedFile> {
  if(!file.size||file.size>maxFileBytes)throw new RangeError('Each image or PDF must be between 1 byte and 10 MB.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  const ref=await describeAttachment(file.name,bytes,file.type);
  return {ref,parts:partsFor(ref.hash,bytes)};
}

export async function describeAttachment(name:string,bytes:Uint8Array,type=''):Promise<Attachment> {
  const ext=fileExtension(bytes);
  if(type && type!=='application/octet-stream' && type!==mime[ext]) {
    throw new RangeError('The file type does not match its contents.');
  }
  const hash=await digest(bytes);
  return {name:safeName(name,ext),hash,size:bytes.length,ext,caption:''};
}
export async function verifiedBytes(ref:Attachment, bytes:Uint8Array) {
  if(bytes.length!==ref.size || fileExtension(bytes)!==ref.ext || await digest(bytes)!==ref.hash) {
    throw new Error('This file did not pass its integrity check.');
  }
  return bytes;
}
export async function joinFile(ref:Attachment,parts:FilePart[]) {
  const bytes=new Uint8Array(ref.size);
  if(parts.length!==Math.ceil(ref.size/partBytes))throw new Error('Waiting for this file to finish syncing.');
  parts.sort((a,b)=>a.index-b.index).forEach((part,index)=>{
    if(part.hash!==ref.hash || part.index!==index || part.bytes.length!==Math.min(partBytes,ref.size-index*partBytes)) {
      throw new Error('Incomplete file. Try syncing again.');
    }
    bytes.set(part.bytes,index*partBytes);
  });
  return verifiedBytes(ref,bytes);
}

export function packet(part:FilePart):Operation {
  return {id:part.id,entity:prefix+part.hash,kind:'template',stamp,
    patch:{name:marker,text:btoa(String.fromCharCode(...part.bytes)),deleted:true}};
}
export function filePacket(op:Operation) {
  return op.kind==='template' && op.id.startsWith(prefix);
}
export function unpack(op:Operation):FilePart {
  const match=/^file1-([0-9a-f]{64})-(\d{1,4})$/.exec(op.id);
  const {name,text,deleted}=op.patch;
  if(!match || op.entity!==prefix+match[1] || op.kind!=='template'|| op.stamp!==stamp ||
     +match[2]>=Math.ceil(maxFileBytes/partBytes) || name!==marker || deleted!==true ||
     typeof text!=='string' || !text.length || text.length>8192)throw Error('Invalid Notes file transfer.');
  const bytes=Uint8Array.from(atob(text),c=>c.charCodeAt(0));
  return {id:op.id,hash:match[1],index:+match[2],bytes,pending:0};
}
