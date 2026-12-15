import type {IllustrationDrawing,XY,DrawnHand} from '../../../functions/learning-content/src/seated-illustration.js';

export function Surface({d,uid}:{d:IllustrationDrawing;uid:string}){
 const {desk:s}=d,l=s.left,r=s.right,b=s.back,f=s.front;
 return <g data-performance-desk="station" strokeLinejoin="round">
  <defs><linearGradient id={uid+'-top'} x2=".13" y2="1" gradientUnits="objectBoundingBox"><stop stopColor={s.wood}/><stop offset="1" stopColor={s.rim}/></linearGradient></defs>
  <path d={`M${l+25} ${f-6}l17 1 -4 ${d.height-f-12}h-12Z M${r-36} ${f-7}l13 -2 8 ${d.height-f-11}h-13Z`} fill={s.shadow} stroke="#263239" strokeWidth="2"/>
  <path d={`M${l+12} ${f-4}L${r-5} ${f-15}v26L${l+16} ${f+33}Z`} fill={s.wood} stroke={s.shadow} strokeWidth="2"/>
  <path d={`M${l+18} ${b+5}L${r-33} ${b-8}l37 34L${l+12} ${f+2}l-13 -7Z`} fill={'url(#'+uid+'-top)'} stroke={s.shadow} strokeWidth="2"/>
  <path d={`M${l+2} ${f-6}l12 6L${r+2} ${f-14}`} fill="none" stroke="#9ba5a1" strokeWidth="1.8"/>
  <path d={`M${l+31} ${f+22}l${r-l-49} -17`} stroke="#84908c" strokeWidth=".8" opacity=".5"/>
  <rect data-film-anchor="desk" x={l+63} y={b+1} width="55" height="42" fill="none"/>
  <circle data-desk-touch="visitor" cx={l+83} cy={b+18} r=".25" fill="none" stroke="none" pointerEvents="none"/>
 </g>;
}

export function GlassJar({at,angle,d,uid}:{at:XY;angle:number;d:IllustrationDrawing;uid:string}){
 const {width:w,height:h}=d.container;
 const glass='M-11 -38 Q-13 -38 -13 -35L-13 -32Q-15 -30 -16 -27L-16 -5Q-16 0 -11 0H11Q16 0 16 -5V-27Q15 -31 12 -33V-38Z';
 return <g data-container-body="jar" transform={`translate(${at.join(' ')}) rotate(${angle}) scale(${w/32} ${h/38})`} strokeLinejoin="round">
  <defs>
   <clipPath id={uid+'-glass'}><path d={glass}/></clipPath>
   <linearGradient id={uid+'-salsa'} x2="1" y2=".15"><stop stopColor="#763429"/><stop offset=".3" stopColor="#bd5838"/><stop offset=".68" stopColor="#a53b28"/><stop offset="1" stopColor="#713227"/></linearGradient>
   <linearGradient id={uid+'-shine'} x2="1" y2="0"><stop stopColor="#def1e9" stopOpacity=".3"/><stop offset=".22" stopColor="#ebf5e8" stopOpacity=".07"/><stop offset=".72" stopColor="#fff" stopOpacity="0"/><stop offset="1" stopColor="#bed8cf" stopOpacity=".55"/></linearGradient>
  </defs>
  <path d={glass} fill="#abc4be" fillOpacity=".69" stroke="#303b38" strokeWidth="1.4"/>
  <g clipPath={'url(#'+uid+'-glass)'}><g transform={`rotate(${-angle} 0 -25)`}>
   <path d="M-24 -27Q-14 -29 -4 -27T24 -28V16H-24Z" fill={'url(#'+uid+'-salsa)'}/>
   <path d="m-9 -24 3 -1m8 3 2 -1m-3 12 3 1m-17 -7 2 .8m17 -5 2 1" fill="none" stroke="#e88a4e" strokeWidth="1.9" strokeLinecap="round"/>
   <path d="m-6 -21 2 1m10 -3 2 -1m-2 8 2 1" stroke="#586342" strokeWidth="1.5" strokeLinecap="round"/>
  </g></g>
  <path d="M-15 -20Q-5 -18 13 -21V-8Q0 -5 -15 -9Z" fill="#e2cb95" stroke="#856342" strokeWidth=".8"/>
  <path d="M-13 -18Q-1 -17 10 -19M-13 -10Q-1 -8 10 -11" stroke="#9b7550" fill="none" strokeWidth=".7"/>
  <text x="-.5" y="-11.8" fill="#86442b" fontFamily="Georgia,serif" fontWeight="bold" textAnchor="middle" fontSize="6.1" letterSpacing=".3">SALSA</text>
  <path d={glass} fill={'url(#'+uid+'-shine)'} stroke="#40504b" strokeWidth="1.1"/>
  <path d="M-12 -28v10m0 5v5m22 -19v18" stroke="#edf6e7" opacity=".65" strokeWidth="1.1" fill="none" strokeLinecap="round"/>
  <ellipse cy="-37" rx="12.4" ry="2.5" fill="#734936" stroke="#a4b7a5" strokeWidth="1.15"/>
  <path d="M-12 -34q11 3 24 -1" fill="none" stroke="#d7e4d4" strokeWidth="1"/>
  <rect data-film-anchor="jar" x="-23" y="-48" width="46" height="56" fill="none"/>
  <circle data-jar-base="surface" cx="0" cy="0" r=".25" fill="none" stroke="none" pointerEvents="none"/>
  <circle data-jar-rim="mouth" cx="11.52" cy="-38" r=".25" fill="none" stroke="none" pointerEvents="none"/>
 </g>;
}
export function JarLid({at,twist,tilt,d}:{at:XY;twist:number;tilt:number;d:IllustrationDrawing}){
 const w=d.container.width;
 return <g data-container-lid="lid" transform={`translate(${at.join(' ')}) rotate(${tilt}) scale(${w/32})`}>
  <path d="M-14 -3Q0 -7 14 -3V1Q0 6 -14 1Z" fill="#465648" stroke="#24342f" strokeWidth="1.1"/>
  <ellipse cy="-3" rx="14.2" ry="3.5" fill="#74856a" stroke="#354b41" strokeWidth=".9"/>
  <ellipse cy="-3.2" rx="10.8" ry="2" fill="none" stroke="#a1ad86" strokeWidth=".7"/>
  {Array.from({length:19},(_,i)=>{
   const a=i*2*Math.PI/19+twist*Math.PI/180,z=Math.cos(a);
   if(z<=0)return null;
   const x=13.4*Math.sin(a),y=-2.7+2.8*z;
   return <path key={i} d={`M${x} ${y}v2.7`} stroke="#b1b696" strokeWidth={.4+.42*z}/>;
  })}
  <rect data-film-anchor="lid" x="-17" y="-10" width="34" height="18" fill="none"/>
 </g>;
}
export function Sleeve({from,to,upper,d,uid}:{from:XY;to:XY;upper:boolean;d:IllustrationDrawing;uid:string}){
 const dx=to[0]-from[0],dy=to[1]-from[1],len=Math.hypot(dx,dy),rot=Math.atan2(dy,dx)*180/Math.PI;
 const {palette:c}=d,r=upper?19:16.8,start=upper?14.4:17.8;
 return <g transform={`translate(${from.join(' ')}) rotate(${rot})`} strokeLinejoin="round" strokeLinecap="round">
  <path d={`M-4 ${-start*.86}Q5 ${-start-3} 16 ${-start-2}Q${len*.61} ${-r-2} ${len-9} ${-r+1}Q${len+2} ${-r} ${len+3} ${-r*.53}Q${len+5} 1 ${len} ${r*.64}Q${len-2} ${r+1} ${len-10} ${r}L${len*.54} ${r*.90}Q12 ${r+1} -4 ${start*.81}Q-10 0 -4 ${-start*.86}Z`} fill={`url(#${uid}-sleeve)`} stroke={c.ink} strokeWidth="1.5"/>
  {upper?<><path d={`M7 ${start*.24}Q${len*.42} ${r*.91} ${len*.75} ${r*.65}Q${len*.44} ${r*.92} ${len*.18} ${r*.81}Z M${len*.58} ${-r*.63}Q${len*.82} ${-r*.18} ${len*.92} ${-r*.4}Q${len*.83} ${-r*.02} ${len*.73} ${-r*.12}Z`} fill={c.cuff}/>
   <path d={`M-1 ${-start*.85}Q3 0 -1 ${start*.76}`} stroke={c.ink} opacity=".45" fill="none" strokeWidth=".7"/></>:
   <>{Array.from({length:d.restraint?.bands||0},(_,i)=>(i+.65)/((d.restraint?.bands||0)+.4)).map((u,i)=><g key={i}><path d={`M${len*u} ${-r+1}Q${len*u+5.5} -6 ${len*u+3.7} 4Q${len*u+3} 12 ${len*u-.8} ${r-.4}`} stroke="#a86827" strokeWidth="4.6" fill="none"/>
    <path d={`M${len*u} ${-r+1}Q${len*u+5.5} -6 ${len*u+3.7} 4Q${len*u+3} 12 ${len*u-.8} ${r-.4}`} stroke={c.tether} strokeWidth="2.7" fill="none"/>
    <path d={`M${len*u+1} ${-r+2}Q${len*u+4} -5 ${len*u+3.7} 2`} stroke="#ffe7a2" strokeWidth="1.15" fill="none"/></g>)}
   <path d={`M${len-5} ${-r*.74}Q${len+1} -1 ${len-6} ${r*.82}`} fill="none" stroke={c.ink} strokeWidth="1.5"/></>}
 </g>;
}

export function IllustratedHand({hand,wrist,d,front,side}:{hand:DrawnHand;wrist:XY;d:IllustrationDrawing;front:boolean;side:'near'|'far'}){
 const {palette:c}=d,curl=hand.curl,point=hand.index;
 // Draw the entire grasp across the rim while attached. The sleeves remain
 // behind both palms, so the upper arm cannot hide the opposite thumb.
 if(front&&curl<.05||!front&&curl>=.05)return null;
 // The wrist and metacarpals stay connected as the middle, ring and little
 // fingers close behind the glass. The opposing thumb crosses the near face.
 return <g data-illustrated-hand={side} transform={`translate(${wrist.join(' ')}) rotate(${hand.angle}) scale(1 ${side==='far'?-1:1})`} stroke={c.ink} strokeWidth=".95" strokeLinejoin="round" strokeLinecap="round">
  {<>
   <path d="M-4 -5Q1 -8 8 -7L19 -6Q25 -6 28 -1L27 4Q22 9 14 9L5 6Q0 5 -4 6Z" fill={c.skin}/>
   {[3,2,1,0].map((i)=>{
    const x=17+(i===0?2:0),y=-4+i*3.4,reach=13.5+(i===1?3:i===3?-4:0);
    const folded=i===0?curl:Math.max(curl,.83*point),tip=x+reach*(1-.32*folded),down=(1.3+i*.45)*(1-folded)+(6-i*.3)*folded;
    return <g key={i}><path d={`M${x} ${y}Q${x+6} ${y-1.3} ${tip} ${y+down}q2.5 2 -.2 3.3Q${x+3} ${y+4.2} ${x-2} ${y+3.3}`} fill={c.skin}/><path d={`M${tip-2.7} ${y+down+.3}q2.5 -.2 2 1.7`} fill="none" stroke={c.nail} strokeWidth="1.1"/></g>;
   })}
   <path d="M1 -3Q8 -6 15 -4M11 5Q16 4 19 6" stroke={c.skinShadow} fill="none" strokeWidth="1"/>
  </>}
  {<g data-furniture-thumb={side}>
   <path d={`M10 -5Q15 ${-8.5-curl} 20 ${-8.5-curl}Q25 ${-10+curl} 27 ${-7+.8*curl}Q28 -5 25 -4.9L19 -5.9Q16 -2.6 12 -.2`} fill={c.skin}/>
   <path d={`M24 ${-9+2*curl}q3 .2 3.5 2`} stroke={c.nail} fill="none"/>
  </g>}
  {<><circle data-container-grip={side} cx="27" cy="0" r=".25" fill="none" stroke="none" pointerEvents="none"/><rect data-film-anchor={side==='near'?'right-hand':'left-hand'} x="-5" y="-15" width="48" height="35" fill="none" stroke="none"/></>}
 </g>;
}
