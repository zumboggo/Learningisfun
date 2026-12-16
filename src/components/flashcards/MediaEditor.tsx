import {previewFile,endPreview} from '@/services/pronunciation-pack';
import {useEffect,useMemo,useRef,useState} from 'react';
import {mediaLabels,defaultAudio,type LanguageMedia,type Side} from '@/services/card-media';
import {assetFields,assessImport,type SelectedFiles} from '@/services/card-media-authoring';
import {ReviewFace,type FaceActions} from './ReviewFace';
import {recommended} from '@/services/study-preferences';
import {prepareSound} from '@/services/pronunciation';
export function ImportMedia({rows,files,onFiles}:{rows:Record<string,string>[];files:SelectedFiles;onFiles:(files:SelectedFiles)=>void}){
  const x=assessImport(rows,files);
  return <details className="media-editor"><summary>Match recordings and images</summary>
    <label>Select referenced files<input type="file" multiple accept=".mp3,.m4a,.wav,.ogg,.webp,.png,.jpg,.jpeg,.gif" onChange={e=>onFiles({...files,...Object.fromEntries(Array.from(e.target.files||[]).map(f=>[f.name,f]))})}/></label>
    <p>{x.linked} matched · {x.missing} missing · {x.unsupported} unsupported · {x.duplicates} reused references</p><p>{x.recorded} recorded listening prompts · {x.reverse} reversible cards. Missing media is skipped.</p>
  </details>;
}
export function MediaEditor({value,onChange,front,back,files,onFiles,owner,deckId='',cardId='preview'}:{value:LanguageMedia;onChange:(m:LanguageMedia)=>void;front:string;back:string;files:SelectedFiles;onFiles:(files:SelectedFiles)=>void;owner:string;deckId?:string;cardId?:string}){
  const [mode,setMode]=useState<Side|null>(null),[shown,show]=useState(false),[error,setError]=useState('');
  const actions=useRef<FaceActions|null>(null);
  return <details className="media-editor" onToggle={e=>{if(!e.currentTarget.open)setMode(null);}}><summary>Language and media</summary>
    <div className="media-fields">{(Object.keys(mediaLabels) as (keyof typeof mediaLabels)[]).map(k=>{
      const fileField=assetFields.some(f=>f===k);
      return <label key={k}>{mediaLabels[k]}<input value={value[k]||''} onChange={e=>onChange({...value,[k]:e.target.value||undefined})}/>
        {fileField&&<input type="file" aria-label={'Attach '+mediaLabels[k]} accept={k==='image'?'.webp,.png,.jpg,.jpeg,.gif':'.mp3,.m4a,.ogg,.wav'} onChange={e=>{const f=e.target.files?.[0];if(!f)return;
          if(f.size>1_500_000){setError('Choose a file under 1.5 MB.');return;}
          if(files[f.name]&&files[f.name]!==f){setError('A file already uses this name. Rename it before attaching.');return;}
          setError('');onFiles({...files,[f.name]:f});onChange({...value,[k]:f.name});}}/>}</label>;
    })}</div>
    <label><input type="checkbox" checked={!!value.reverse} onChange={e=>onChange({...value,reverse:e.target.checked})}/> Allow reverse recall</label>
    <label><input type="checkbox" checked={!!value.imageFront} onChange={e=>onChange({...value,imageFront:e.target.checked})}/> Show image on the standard prompt</label>
    {error&&<p role="alert">{error}</p>}
    {front&&back&&<div className="deck-sound-tools">{(['standard','audio','reverse'] as const).filter(s=>s!=='reverse'||value.reverse).map(s=><button type="button" key={s} onClick={()=>{prepareSound();show(false);setMode(s);}}>Preview {s}</button>)}</div>}
    {mode&&<div className="pref-preview" data-theme="book"><EditorPreview owner={owner} deckId={deckId} cardId={cardId} front={front} back={back} value={value} files={files} mode={mode} shown={shown} show={show} actions={actions}/></div>}
  </details>;
}
function EditorPreview({owner,deckId,cardId,front,back,value,files,mode,shown,show,actions}:{owner:string;deckId:string;cardId:string;front:string;back:string;value:LanguageMedia;files:SelectedFiles;mode:Side;shown:boolean;show:(v:boolean)=>void;actions:React.RefObject<FaceActions|null>}){
  const [material,setMaterial]=useState(value);
  useEffect(()=>{const m={...value},refs:string[]=[];for(const key of assetFields){const file=m[key]&&files[m[key]!];if(file){m[key]=previewFile(owner,file);refs.push(m[key]!);}}setMaterial(m);return ()=>refs.forEach(endPreview);},[value,files,owner]);
  const card=useMemo(()=>({$id:cardId,deckId,front,back,frontMarkdown:'',backMarkdown:'',hint:'',tags:[],sortOrder:0,createdAt:'',languageMedia:JSON.stringify(material)}),[cardId,deckId,front,back,material]);
  const p=useMemo(()=>({...defaultAudio,deviceFirst:false,mode}),[mode]);
  return <><ReviewFace key={mode} card={card} owner={owner} seed="author" actions={actions} prefs={recommended} audio={p} title="Author preview" position="" mastery="" revealed={shown} leaving={null} disabled={false} browse onBrowse={()=>show(false)} onReveal={()=>show(true)} onRate={()=>{}} focus={false} paused={false} arrival={0}/></>;
}
