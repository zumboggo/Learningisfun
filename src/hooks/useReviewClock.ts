import {useEffect,useState} from 'react';

export function useReviewClock() {
  const [minute,setMinute]=useState(()=>Math.floor(Date.now()/60000));
  useEffect(()=>{
    const update=()=>setMinute(Math.floor(Date.now()/60000));
    const timer=window.setInterval(update,15000);
    window.addEventListener('focus',update);
    return ()=>{window.clearInterval(timer);window.removeEventListener('focus',update);};
  },[]);
  return minute;
}
