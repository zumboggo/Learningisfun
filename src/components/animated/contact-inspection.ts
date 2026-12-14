// Geometry from the frame the browser actually painted, in viewport CSS pixels.
export function inspectRenderedContact(stage:HTMLElement, object:string){
  const matches=Array.from(stage.querySelectorAll<SVGGraphicsElement>('[data-contact-object],[data-stage-object]'))
    .filter(el=>(el.dataset.contactObject || el.dataset.stageObject)===object);
  const issues:string[]=[];
  if(matches.length!==1)issues.push(matches.length+' visible instances of '+object);
  if(stage.querySelector('[data-contact-issue="out-of-reach"]'))issues.push('The target exceeds arm reach');
  const prop=matches[0], carrier=prop?.closest<HTMLElement>('[data-actor]');
  const phase=stage.querySelector<SVGElement>('[data-contact-phase]')?.dataset.contactPhase || 'held';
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
  if(prop){
    const p=prop.getBoundingClientRect(),v=stage.getBoundingClientRect();
    if(p.right<=v.left || p.left>=v.right || p.bottom<=v.top || p.top>=v.bottom)issues.push('Object is outside the shot');
  }
  return {phase,owner:carrier?.dataset.actor || 'set',count:matches.length,error,issues};
}
