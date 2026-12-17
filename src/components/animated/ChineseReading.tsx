import {useState} from 'react';
export interface ChineseLine {pinyin:string;english:string;interlinear:{chinese:string;pinyin:string;gloss:string}[]}
export interface ChineseSupport {recordedLines?:string[];lines:Record<string,ChineseLine>;audio:Record<string,string>;intro?:{poster:string;video:string;line:string;actor:string}}
export function ChineseReading({text,line,pinyin,gloss,characters=true,interactive=false,onWord,support}:{text:string;line?:ChineseLine;pinyin:boolean;gloss:boolean;characters?:boolean;interactive?:boolean;support?:(p:ChineseLine['interlinear'][number])=>{pinyin:boolean;gloss:boolean};onWord?:(p:ChineseLine['interlinear'][number],index:number)=>void}){
 if(!characters&&!pinyin&&!gloss)return <span className="mandarin-hidden">Listen, then continue when ready.</span>;
 return <span className="mandarin-line" lang="zh-CN">{(line?.interlinear||[{chinese:text,pinyin:'',gloss:''}]).map((chunk,i)=><Chunk key={text+i} chunk={chunk} pinyin={pinyin&&(support?.(chunk).pinyin??true)} gloss={gloss&&(support?.(chunk).gloss??true)} characters={characters} interactive={interactive} onWord={onWord?g=>onWord(g,i):undefined}/>)}</span>;
}
function Chunk({chunk,pinyin,gloss,characters,interactive,onWord}:{chunk:ChineseLine['interlinear'][number];pinyin:boolean;gloss:boolean;characters:boolean;interactive:boolean;onWord?:(p:ChineseLine['interlinear'][number])=>void}){
 const [revealed,setRevealed]=useState(false);
 const content=<>{(pinyin||revealed)&&<span lang="zh-Latn" className="mandarin-pinyin">{chunk.pinyin}</span>}{(characters||revealed)&&<strong>{chunk.chinese}</strong>}{(gloss||revealed)&&<span lang="en" className="mandarin-gloss">{chunk.gloss}</span>}</>;
 if(interactive&&onWord&&chunk.gloss)return <button type="button" className="mandarin-chunk" aria-label={'Inspect '+chunk.chinese} onClick={e=>{e.stopPropagation();onWord(chunk);}}>{content}</button>;
 return interactive&&(!pinyin||!gloss||!characters)?<button type="button" className="mandarin-chunk" aria-label={`Reveal meaning: ${chunk.chinese}`} aria-expanded={revealed} onClick={()=>setRevealed(v=>!v)}>{content}</button>:<span className="mandarin-chunk">{content}</span>;
}
