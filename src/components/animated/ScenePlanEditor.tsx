import {useState} from 'react';
import {directScene,type Cuts} from '../../../functions/learning-content/src/scene-plan.js';
import type {StoryPackage} from '../../../functions/learning-content/src/story-engine.js';

export default function ScenePlanEditor({pack,apply}:{pack:StoryPackage;apply:(script:string)=>void}){
 const cast=Object.keys(pack.assets.characters);
 const [purpose,pickPurpose]=useState('concealment'),[lead,pickLead]=useState(cast[0]||'');
 const [proposal,preview]=useState<{source:string;cuts:Cuts}>(),[error,setError]=useState('');
 function generate(){
  try{const cuts=directScene(pack,{version:1,purpose,roles:{lead,...(cast.length>1?{partner:cast.find(c=>c!==lead)!}:{})}});
   preview({source:pack.script,cuts});setError('');
  }catch(e){preview(undefined);setError((e as Error).message);}
 }
 const result=proposal?.source===pack.script?proposal.cuts:undefined;
 return <details className="director-plan"><summary>Direct the dialogue</summary>
 <label>Scene purpose <select value={purpose} onChange={e=>{pickPurpose(e.target.value);preview(undefined);}}><option value="concealment">Concealment</option><option value="courtesy">Competing intentions</option><option value="reconciliation">Reconciliation</option></select></label>
 <label>Lead <select value={lead} onChange={e=>{pickLead(e.target.value);preview(undefined);}}>{cast.map(id=><option key={id} value={id}>{pack.assets.characters[id].name||id}</option>)}</select></label>
 <button type="button" onClick={generate}>Preview automatic direction</button>{error&&<p role="alert">{error}</p>}
 {result&&<><p>{result.report.generatedDirections} proposed instructions. {result.report.turningPoint&&<>The turning point is “{result.report.turningPoint.text}”.</>}</p>
 <ol>{result.report.decisions.map(d=><li key={d.line}><strong>{d.text}</strong><p>{d.reason}</p><pre>{d.cues.join('\n')}</pre></li>)}</ol>
 {result.report.warnings.map(w=><p key={w.line} role="status">Line {w.line} · {w.message}</p>)}
 <button type="button" disabled={result.basic===result.automatic} onClick={()=>{apply(result.automatic);preview(undefined);}}>Apply directions to draft</button></>}
 </details>;
}
