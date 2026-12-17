import Dexie, {type Table} from 'dexie';
import type {FlashcardCard} from '@/types';
import {parseMedia} from './card-media';
import {executeLearningContent} from './learning-content.service';

interface Entry {key:string; size:number; decks:string[]}
class MediaStore extends Dexie {
  blobs!:Table<{bytes:ArrayBuffer;type:string},string>;
  entries!:Table<Entry,string>;
  constructor(){
    super('LIF pronunciation v1');
    this.version(1).stores({blobs:'',entries:'key,*decks'});
  }
}
const store=new MediaStore();
const previews=new Map<string,{owner:string;file:File}>();
export function previewFile(owner:string,file:File){
  const ref='preview:'+crypto.randomUUID();previews.set(ref,{owner,file});return ref;
}
export function endPreview(ref:string){previews.delete(ref);}
export function localPreview(owner:string,ref?:string){const v=ref&&previews.get(ref);return v&&v.owner===owner?v.file:undefined;}
const scoped=(owner:string,id:string)=>JSON.stringify([owner,id]);
export const atlasImage=(ref:string)=>/^atlas\/v1\/[a-z0-9-]+\.webp$/.test(ref);
export const publicAsset=(ref:string)=>atlasImage(ref)||/^(?:pronunciation\/v1\/[a-f0-9]{24}\.mp3|stories\/shared\/chinese-demos\/audio\/[a-f0-9]{24}\.mp3)$/.test(ref);
export const privateAsset=(ref:string)=>/^clip_[a-f0-9]{30}$/.test(ref);
export const permitted=(ref?:string)=>!!ref&&(publicAsset(ref)||privateAsset(ref));
export function atlasOverview(deck: string) {
  const slug = /^(?:sample-atlas-|atlas45-)(chengdu|china)$/.exec(deck)?.[1];
  return slug ? 'atlas/v1/' + slug + '-overview-bilingual.webp' : undefined;
}
export interface Clip {ref:string;card:Pick<FlashcardCard,'$id'|'deckId'>}
export function packClips(cards:FlashcardCard[],examples:boolean):Clip[] {
  const seen=new Map<string,Clip>();
  for(const card of cards){
    const m=parseMedia(card.languageMedia);
    for(const ref of [m.audio,m.meaningAudio,examples?m.exampleAudio:'',m.image,atlasOverview(card.deckId)])
      if(ref&&permitted(ref))seen.set(ref,{ref,card});
  }
  return [...seen.values()];
}
export async function inspectPack(owner:string,clips:Clip[]){
  const keys=clips.map(c=>scoped(owner,c.ref));
  const entries=await store.entries.bulkGet(keys);
  // Count the actual binary keys too. A manifest alone cannot establish readiness.
  const present=new Set(await store.blobs.where(':id').anyOf(keys).primaryKeys());
  const ready=entries.filter((e):e is Entry=>!!e&&e.size>0&&present.has(e.key));
  return {available:clips.length,downloaded:ready.length,bytes:ready.reduce((a,e)=>a+e.size,0)};
}
export async function cachedAudioRefs(owner:string,refs:string[]){
  const keys=new Map(refs.map(ref=>[scoped(owner,ref),ref]));
  const found=await store.blobs.where(':id').anyOf([...keys.keys()]).primaryKeys();
  return new Set(found.map(key=>keys.get(key)!));
}
export async function hasClip(owner:string,ref:string){
  return !!(await store.blobs.where(':id').equals(scoped(owner,ref)).count());
}
async function attach(owner:string,clip:Clip,blob?:Blob){
  const key=scoped(owner,clip.ref),deck=scoped(owner,clip.card.deckId);
  const bytes=blob?await blob.arrayBuffer():undefined;
  await store.transaction('rw',store.entries,store.blobs,async()=>{
    const row=await store.entries.get(key);
    if(blob&&bytes)await store.blobs.put({bytes,type:blob.type},key);
    if(blob||row){
      const decks=new Set(row?.decks||[]);decks.add(deck);
      await store.entries.put({key,size:blob?.size||row!.size,decks:[...decks]});
    }
  });
}
export async function rememberSourceImage(owner:string,deckId:string,ref:string,image:Blob){
  if(!privateAsset(ref)||!image.type.startsWith('image/'))throw Error('Invalid image association.');
  await attach(owner,{ref,card:{deckId,$id:'source-preview'}},image);
}
export async function removePack(owner:string,deckId:string){
  const deck=scoped(owner,deckId);
  await store.transaction('rw',store.entries,store.blobs,async()=>{
    for(const e of await store.entries.where('decks').equals(deck).toArray()){
      const decks=e.decks.filter(d=>d!==deck);
      if(decks.length)await store.entries.update(e.key,{decks});
      else {await store.entries.delete(e.key);await store.blobs.delete(e.key);}
    }
  });
}
export async function readClip(owner:string,clip:Clip,signal:AbortSignal,requireSave=false):Promise<Blob>{
  signal.throwIfAborted();
  const preview=localPreview(owner,clip.ref);if(preview)return preview;
  if(!owner||!permitted(clip.ref))throw Error('No supported recording.');
  const cached=await store.blobs.get(scoped(owner,clip.ref)).catch(()=>undefined);
  signal.throwIfAborted();
  if(cached?.bytes?.byteLength){
    const blob=new Blob([cached.bytes],{type:cached.type});
    try{if(requireSave&&(atlasImage(clip.ref)||blob.type.startsWith('image/'))&&typeof createImageBitmap==='function'){const bitmap=await createImageBitmap(blob);bitmap.close();}}
    catch{await discardClip(owner,clip.ref);if(!navigator.onLine)throw Error('Downloaded image is damaged. Reconnect to download it again.');return readClip(owner,clip,signal,requireSave);}
    if(requireSave)await attach(owner,clip);return blob;
  }
  if(!navigator.onLine)throw Error('Recording is missing on this device.');
  let url=import.meta.env.BASE_URL+clip.ref;
  if(privateAsset(clip.ref)){
    const access=await executeLearningContent<{url:string}>({action:'readCardMedia',deckId:clip.card.deckId,cardId:clip.card.$id,fileId:clip.ref});
    url=access.url;
  }
  const response=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',cache:privateAsset(clip.ref)?'no-store':'default'});
  if(!response.ok)throw Error('Recording could not be downloaded.');
  const blob=await response.blob();
  if(!blob.size||blob.size>2_000_000||!/^(audio\/|image\/|video\/mp4|application\/mp4|application\/octet-stream)/.test(blob.type))throw Error('Unsupported or empty media.');
  signal.throwIfAborted();
  if((atlasImage(clip.ref)||requireSave&&blob.type.startsWith('image/'))&&typeof createImageBitmap==='function'){const image=await createImageBitmap(blob);image.close();}
  if(requireSave&&!blob.type.startsWith('image/')&&typeof OfflineAudioContext!=='undefined'){
    const decoder=new OfflineAudioContext(1,1,22050);
    await decoder.decodeAudioData(await blob.arrayBuffer());
    signal.throwIfAborted();
  }
  if(requireSave)await attach(owner,clip,blob);
  else await attach(owner,clip,blob).catch(()=>{/* Quota must not prevent this playback. */});
  return blob;
}
export async function discardClip(owner:string,ref:string){
  const key=scoped(owner,ref);
  await store.transaction('rw',store.entries,store.blobs,async()=>{await store.entries.delete(key);await store.blobs.delete(key);});
}
export async function downloadPack(owner:string,clips:Clip[],signal:AbortSignal,update:(done:number,failed:number)=>void){
  let cursor=0,done=0,failed=0;
  async function worker(){
    while(cursor<clips.length&&!signal.aborted){
      const clip=clips[cursor++];
      try{await readClip(owner,clip,signal,true);}
      catch{if(signal.aborted)return;failed++;}
      update(++done,failed);
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  return {done,failed};
}
