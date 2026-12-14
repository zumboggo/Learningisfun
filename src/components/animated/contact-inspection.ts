// Geometry from the frame the browser actually painted, in viewport CSS pixels.
export function inspectRenderedContact(stage:HTMLElement, object:string){
  const matches=Array.from(stage.querySelectorAll<SVGGraphicsElement>('[data-contact-object],[data-stage-object]'))
    .filter(el=>(el.dataset.contactObject || el.dataset.stageObject)===object);
  const marker=Array.from(stage.querySelectorAll<HTMLElement>('[data-surface-target]')).find(el=>el.dataset.surfaceTarget===object);
  const door=Array.from(stage.querySelectorAll<HTMLElement>('[data-door-socket]')).find(el=>el.dataset.doorSocket===object);
  const stored=Array.from(stage.querySelectorAll<HTMLElement>('[data-stored-object]')).find(el=>el.dataset.storedObject===object);
  const count=matches.length+(door?1:0),concealed=marker?marker.dataset.concealed==='true':!!stored;
  const issues:string[]=[];
  if(count!==(concealed?0:1))issues.push(count+' visible instances of '+object);
  if(stage.querySelector('[data-contact-issue="out-of-reach"]'))issues.push('The target exceeds arm reach');
  const prop=matches[0], carrier=prop?.closest<HTMLElement>('[data-actor]');
  const phase=marker?.dataset.phase||stage.querySelector<SVGElement>('[data-contact-phase]')?.dataset.contactPhase || 'held';
  const socket=prop?.querySelector<SVGCircleElement>('[data-opposite-socket]');
  const other=Array.from(stage.querySelectorAll<SVGGElement>('[data-contact-wrist]')).find(w=>w.closest('[data-actor]')!==carrier);
  const socketMatrix=socket?.getScreenCTM(),wristMatrix=other?.getScreenCTM();
  let error:number|undefined;
  if(phase==='shared-contact'){
    if(socket && socketMatrix && wristMatrix){
      const a=new DOMPoint(socket.cx.baseVal.value,socket.cy.baseVal.value).matrixTransform(socketMatrix);
      const b=new DOMPoint(0,0).matrixTransform(wristMatrix);
      error=Math.hypot(a.x-b.x,a.y-b.y);
      if(error>3)issues.push('Second wrist misses its grip by '+error.toFixed(1)+' px');
    }else issues.push('Could not locate both contact anchors');
  }
  const anchor=marker?.getBoundingClientRect();
  const surfaceTarget=anchor?{x:anchor.x,y:anchor.y}:undefined;
  const whose=marker?.dataset.owner||carrier?.dataset.actor;
  const wrist=whose&&Array.from(stage.querySelectorAll<SVGGElement>('[data-contact-wrist]')).find(el=>
    el.closest<HTMLElement>('[data-actor]')?.dataset.actor===whose&&el.dataset.contactWrist===(marker?.dataset.hand||prop?.dataset.gripHand));
  const wristCTM=wrist&&wrist.getScreenCTM();
  if(marker?.dataset.touching==='true'&&wristCTM&&surfaceTarget){
   const target=door?.getBoundingClientRect()??surfaceTarget;
   error=Math.hypot(wristCTM.e-target.x,wristCTM.f-target.y);
   if(error>3)issues.push('Wrist misses the surface socket by '+error.toFixed(1)+' px');
  }else if(carrier&&wristCTM&&phase!=='shared-contact'){
   const grip=prop?.querySelector<SVGCircleElement>('[data-grip-socket]')?.getScreenCTM();
   if(grip)error=Math.hypot(wristCTM.e-grip.e,wristCTM.f-grip.f);
  }
  if(prop){
    const p=prop.getBoundingClientRect(),v=stage.getBoundingClientRect();
    if(p.right<=v.left || p.left>=v.right || p.bottom<=v.top || p.top>=v.bottom)issues.push('Object is outside the shot');
  }
  return {phase,owner:carrier?.dataset.actor || (concealed?'container':'set'),count,error,surfaceTarget,issues};
}
