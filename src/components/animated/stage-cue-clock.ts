import {useEffect,useRef,useState} from 'react';

export function useStageCueClock(id:string,end:number,manual:number|undefined,paused:boolean,reduced:boolean,animated:boolean){
 const [sample,setSample]=useState({id,ms:0}),elapsed=useRef({id,ms:0});
 useEffect(()=>{
  if(elapsed.current.id!==id)elapsed.current={id,ms:0};
  if(manual!==undefined||reduced||paused||!animated)return;
  let raf=0,last:number|undefined;
  const tick=(now:number)=>{
   if(last!==undefined)elapsed.current.ms=Math.min(end,elapsed.current.ms+Math.min(80,Math.max(0,now-last)));
   last=now;setSample({id,ms:elapsed.current.ms});if(elapsed.current.ms<end)raf=requestAnimationFrame(tick);
  };
  raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);
 },[id,manual,paused,reduced,end,animated]);
 return Math.max(0,Math.min(end,!animated?end:manual??(reduced?end:sample.id===id?sample.ms:0)));
}
