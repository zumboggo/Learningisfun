import {useEffect,useRef,useState} from 'react';

export function useStageCueClock(id:string,end:number,manual:number|undefined,paused:boolean,reduced:boolean,animated:boolean,framesPerSecond=60){
 const [sample,setSample]=useState({id,ms:0}),elapsed=useRef({id,ms:0});
 useEffect(()=>{
  if(elapsed.current.id!==id)elapsed.current={id,ms:0};
  if(manual!==undefined||reduced||paused||!animated)return;
  let raf=0,last:number|undefined,painted=-Infinity;
  const tick=(now:number)=>{
   if(last!==undefined)elapsed.current.ms=Math.min(end,elapsed.current.ms+Math.min(80,Math.max(0,now-last)));
   last=now;if(now-painted>=1000/framesPerSecond-1||elapsed.current.ms>=end){setSample({id,ms:elapsed.current.ms});painted=now;}if(elapsed.current.ms<end)raf=requestAnimationFrame(tick);
  };
  raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);
 },[id,manual,paused,reduced,end,animated,framesPerSecond]);
 return Math.max(0,Math.min(end,!animated?end:manual??(reduced?end:sample.id===id?sample.ms:0)));
}
