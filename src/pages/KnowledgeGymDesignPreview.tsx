import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import './knowledge-gym-design.css';

const skills=[
 ['Writer','Identify who is speaking.'],
 ['Audience','Identify the intended readers or listeners.'],
 ['Context','Describe the wider setting.'],
 ['Exigence','Identify what prompted this response.'],
 ['Purpose','Identify the effect the writer seeks.'],
 ['Message','State the central idea conveyed.'],
];
export function KnowledgeGymDesignPreview(){
 const [open,setOpen]=useState(false),[answer,setAnswer]=useState(''),[comparing,setComparing]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null),input=useRef<HTMLTextAreaElement>(null),revise=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(!open)return;const el=dialog.current!;const overflow=document.body.style.overflow;el.showModal();document.body.style.overflow='hidden';return()=>{if(el.open)el.close();document.body.style.overflow=overflow;};},[open]);
 useEffect(()=>{if(!open)return;if(comparing)revise.current?.focus();else if(input.current){input.current.style.height='auto';input.current.style.height=Math.max(82,input.current.scrollHeight)+'px';}},[answer,comparing,open]);
 return <>
  <section className="gym-card"><p className="gym-eyebrow">Teacher design preview</p><h2>One quiet question at a time.</h2><p>Try the centered text, write a short answer, and compare it with an example. This is a design rehearsal: no AI grading, student records, or scheduling changes.</p><button onClick={()=>setOpen(true)}>Open fullscreen preview</button><p className="gym-muted">Your answer stays in this preview while it is open. It is not saved to your account.</p></section>
  <section className="gym-card" aria-label="Proposed rhetorical situation subskill map"><h2>A small AP Lang subskill map</h2><p><strong>1.A · Identify and describe the rhetorical situation.</strong> Each item is a separate short task, not six questions on one screen.</p><dl className="kg-design-map">{skills.map(([name,description])=><div key={name}><dt>{name}</dt><dd>{description}</dd></div>)}</dl><h3>Then distinguish</h3><ul><li>Context versus exigence: the wider setting versus the immediate trigger.</li><li>Message versus purpose: the central idea versus the intended effect.</li></ul><h3>Then explain</h3><p><strong>1.B:</strong> Explain an audience’s beliefs, values, or needs using evidence from the argument.</p><p className="gym-muted">Proposed progression: identify → distinguish → explain on unfamiliar examples. No mastery measurements are shown in this preview.</p></section>
  {createPortal(<dialog ref={dialog} className="kg-design-dialog" aria-label="Knowledge Gym design preview" onClose={()=>setOpen(false)}>
   <div className="kg-design-toolbar"><span>Teacher preview · no assessment recorded</span><button type="button" onClick={()=>dialog.current?.close()}>Close preview</button></div>
   <div id="kg-design">
    <header className="kg-top"><span className="kg-wordmark">Knowledge</span><span className="kg-mode">Gym</span></header>
    <div className="kg-center"><div className="kg-composition">
     {!comparing?<section aria-label="Practice question">
      <p className="kg-label">Read closely</p>
      <blockquote cite="https://www.reddit.com/r/changemyview/comments/oboo2p/">“I saw a video of a guy buying some strawberries from a street vendor and noticed a bunch of comments about how recording yourself for ‘clout’ is inappropriate and shouldn’t be done etc.”</blockquote>
      <p className="kg-credit">Opening excerpt · <a href="https://www.reddit.com/r/changemyview/comments/oboo2p/" target="_blank" rel="noreferrer">r/changemyview</a> · July 2021</p>
      <h2>What prompted this post?</h2><p className="kg-instruction">Name the immediate trigger in one sentence.</p>
      <label className="kg-sr" htmlFor="kg-design-answer">Your answer</label><textarea ref={input} id="kg-design-answer" rows={2} maxLength={1000} value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Your thought…"/>
      <div className="kg-actions"><button disabled={!answer.trim()} onClick={()=>setComparing(true)}>Compare</button></div>
     </section>:<section aria-label="Example comparison">
      <p className="kg-label">An example to compare</p><h2>The moment that called<br/>for a response.</h2>
      <p className="kg-model">The writer saw people criticizing the filming of a kind act. That criticism—not simply the strawberry purchase—prompted this response.</p>
      <p className="kg-label kg-own-label">Your thought</p><p className="kg-own">{answer}</p>
      <p className="kg-note">Did you identify the criticism, or describe what the writer hopes to achieve? The first is exigence; the second is purpose.</p>
      <div className="kg-actions"><button ref={revise} onClick={()=>{setComparing(false);requestAnimationFrame(()=>input.current?.focus());}}>Revisit my answer</button></div>
      <p className="kg-note">Example comparison · no assessment or progress recorded</p>
     </section>}
    </div></div><footer className="kg-footer">AP Lang · Rhetorical situation</footer>
   </div>
  </dialog>,document.body)}
 </>;
}
