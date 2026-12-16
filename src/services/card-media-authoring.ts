import {executeLearningContent} from './learning-content.service';
import {csvMedia,type LanguageMedia} from './card-media';
import {permitted} from './pronunciation-pack';

export const assetFields=['audio','meaningAudio','exampleAudio','image'] as const;
export type SelectedFiles=Record<string,File>;
const valid=(name:string,image:boolean)=>image?/\.(webp|png|jpe?g|gif)$/i.test(name):/\.(mp3|m4a|ogg|wav)$/i.test(name);
const existing=(ref:string,image:boolean)=>permitted(ref)||(image&&/^(reading-image:|https:\/\/)/.test(ref));
export function assessImport(rows:Record<string,string>[],files:SelectedFiles){
  let linked=0,missing=0,unsupported=0,duplicates=0,reverse=0,recorded=0;const seen=new Set<string>();
  for(const row of rows){
    const m=csvMedia(row);if(m.reverse)reverse++;
    for(const k of assetFields){const ref=m[k];if(!ref)continue;
      if(seen.has(ref))duplicates++;seen.add(ref);
      if(existing(ref,k==='image')){linked++;if(k==='audio')recorded++;continue;}
      const file=files[ref];if(!valid(ref,k==='image')||file?.size>1_500_000){unsupported++;continue;}
      if(!file){missing++;continue;}linked++;if(k==='audio')recorded++;
    }
  }
  return {linked,missing,unsupported,duplicates,reverse,recorded};
}
export function mediaUploader(files:SelectedFiles){
  const uploads=new Map<string,Promise<string>>();
  async function upload(deckId:string,file:File){
    const bytes=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();
      reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(Error('File could not be read.'));reader.readAsDataURL(file);});
    return (await executeLearningContent<{fileId:string}>({action:'uploadCardMedia',deckId,bytes})).fileId;
  }
  return async(deckId:string,m:LanguageMedia)=>{
    const result={...m};
    for(const key of assetFields){
      const ref=m[key];if(!ref||existing(ref,key==='image'))continue;
      const file=files[ref];
      if(!file||!valid(file.name,key==='image')||file.size>1_500_000){delete result[key];continue;}
      const id=deckId+'|'+ref;if(!uploads.has(id))uploads.set(id,upload(deckId,file));result[key]=await uploads.get(id);
    }
    const active=Object.fromEntries(Object.entries(result).filter(([,v])=>Boolean(v)));
    return Object.keys(active).length?JSON.stringify(active):undefined;
  };
}
