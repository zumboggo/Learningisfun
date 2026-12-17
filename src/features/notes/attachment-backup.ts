import type JSZip from 'jszip';
import { validateBackup, type Operation } from './model';
import { isPageOperation } from './pages';
import { assetPath, attachment, partsFor, verifiedBytes, type Attachment, type FilePart } from './attachments';

// Include older revisions and deleted placements too, so history, undo and
// duplicated Pages remain recoverable. A shared original appears just once.
export function fileInventory(ops:Operation[]) {
  const refs=new Map<string,Attachment>();
  for(const op of ops) {
    if(typeof op.patch.text!=='string')continue;
    const text=op.kind==='block' ? op.patch.text : isPageOperation(op) ? JSON.parse(op.patch.text).text : undefined;
    if(typeof text!=='string')continue;
    const ref=attachment(text);
    if(!ref)continue;
    const previous=refs.get(ref.hash);
    if(previous && (previous.size!==ref.size || previous.ext!==ref.ext))throw Error('Inconsistent file references in this notebook.');
    refs.set(ref.hash,ref);
  }
  return [...refs.values()];
}

// Limit actual decompressed bytes. Only exact, generated paths are read.
export function limited(entry:JSZip.JSZipObject|null, max:number):Promise<Uint8Array> {
  if(!entry || entry.dir || (entry.unsafeOriginalName && entry.unsafeOriginalName!==entry.name)) {
    throw Error('A file is missing from this backup. Nothing was restored.');
  }
  const source=entry as JSZip.JSZipObject & {internalStream(t:'uint8array'):JSZip.JSZipStreamHelper<Uint8Array>};
  return new Promise((resolve,reject)=>{
    const stream=source.internalStream('uint8array');
    const chunks:Uint8Array[]=[];
    let count=0;
    stream.on('data',chunk=>{
      count+=chunk.length;
      if(count>max){stream.pause();reject(Error('Backup file exceeds its size limit.'));return;}
      chunks.push(chunk);
    }).on('error',reject).on('end',()=>{
      if(count>max)return;
      const bytes=new Uint8Array(count);
      let offset=0;
      for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
      resolve(bytes);
    }).resume();
  });
}

export async function readArchive(data:ArrayBuffer) {
  const {default:JSZip}=await import('jszip');
  if(data.byteLength>300_000_000)throw Error('This ZIP exceeds the 300 MB restore limit.');
  const zip=await JSZip.loadAsync(data);
  if(!zip.file('notes-backup.json'))throw Error('Choose a private LIF Notes backup ZIP.');
  const raw=await limited(zip.file('notes-backup.json'),50_000_000);
  const operations=validateBackup(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw)));
  const refs=fileInventory(operations);
  if(refs.reduce((total,f)=>total+f.size,0)>220_000_000)throw Error('This backup exceeds the 220 MB attachment restore limit.');
  const parts: FilePart[]=[];
  for(const ref of refs){
    const bytes=await limited(zip.file(assetPath(ref)),ref.size);
    await verifiedBytes(ref,bytes);
    parts.push(...partsFor(ref.hash,bytes));
  }
  return { operations, parts };
}
