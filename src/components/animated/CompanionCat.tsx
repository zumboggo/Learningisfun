import {memo,useId} from 'react';
import {sampleAnimal,type CatFrame} from '../../../functions/learning-content/src/animal-motion.js';

export interface CatPalette {fur:string;shadow:string;stripe:string;cream:string;ink:string;eye:string;nose:string}
type Leg='hindFar'|'foreFar'|'hindNear'|'foreNear';
const rootFrame=sampleAnimal().cat;
export const CatDrawing=memo(function CatDrawing({cat:c,palette:p}:{cat:CatFrame;palette:CatPalette}){
 const uid='tabby'+useId().replace(/[^a-zA-Z0-9_-]/g,''),coat='url(#'+uid+'-coat)',cream='url(#'+uid+'-cream)';
 const sit=c.sit,low=c.squash;
 const headX=-36+28*c.turn,headY=-26+9*low-6*sit;
 const nose=-19+20*c.turn;
 const leg=(name:Leg)=>{
  const hind=name.startsWith('hind'),far=name.endsWith('Far'),foot=c.paws[name];
  const a={x:hind?29+(far?2:0):-28+(far?7:0),y:hind?9+5*sit:5+low*6};
  const k={x:hind?(a.x+foot.x)/2-9-9*sit:(a.x+foot.x)/2+4*(1-c.swat),y:a.y+(foot.y-a.y)*.48};
  const h={x:(k.x+foot.x)*.5+(hind?8:2),y:k.y+(foot.y-k.y)*.59};
  return <g key={name} data-animal-leg={name}>
   <path d={`M${a.x-7} ${a.y-3}Q${k.x-8} ${k.y-4} ${k.x-5} ${k.y+3}L${h.x-3} ${h.y+2}L${foot.x-4} ${foot.y-4}Q${foot.x-11} ${foot.y-2} ${foot.x-8} ${foot.y+1}Q${foot.x-3} ${foot.y+3} ${foot.x+4} ${foot.y}L${h.x+4} ${h.y+1}Q${k.x+7} ${k.y+2} ${a.x+8} ${a.y}Z`} fill={far?p.shadow:coat} stroke={p.ink} strokeWidth="1.2"/>
   <path d={`M${k.x-4} ${k.y+2}q4 2 8 -1m-7 4q3 1 6 -1`} stroke={p.stripe} strokeWidth="1.7" fill="none"/>
   <path d={`M${foot.x-8} ${foot.y-.3}q1 -2 3 -2m1 3q0 -2 2 -2`} fill="none" stroke={p.ink} strokeWidth=".8"/>
   <circle data-cat-paw={name} cx={foot.x} cy={foot.y} r="0"/>
  </g>;
 };
 const tailY=10+sit*5,tipY=-34+c.tail*.57;
 // Fold the raised tail around the near flank as the rump clears the rim.
 const tail=`M38 ${tailY} C${63-18*c.turn} ${tailY+10} ${73-27*c.turn} ${tailY-5} ${74-34*c.turn} ${tailY-20} S${67-30*c.turn} ${tipY-8+30*c.turn} ${83-62*c.turn} ${tipY-5+32*c.turn}`;
 return <g data-cat-drawing="true" transform={`translate(${c.x} ${c.y}) rotate(${c.tilt}) scale(${1-.27*c.turn} 1)`} strokeLinejoin="round" strokeLinecap="round">
  <defs><linearGradient id={uid+'-coat'} x1=".25" y1="0" x2=".7" y2="1"><stop stopColor="#e9ae73"/><stop offset=".45" stopColor={p.fur}/><stop offset="1" stopColor={p.shadow}/></linearGradient>
   <linearGradient id={uid+'-cream'} x2="0" y2="1"><stop stopColor="#f6e9cf"/><stop offset="1" stopColor={p.cream}/></linearGradient>
  </defs>
  <g data-cat-tail="true"><path d={tail} fill="none" stroke={p.ink} strokeWidth="10.3"/><path d={tail} fill="none" stroke={p.fur} strokeWidth="8"/><path d={tail} fill="none" stroke={p.stripe} strokeWidth="8.3" strokeDasharray="3 8 4 9" strokeDashoffset="2"/></g>
  {leg('hindFar')}{leg('foreFar')}
  <g transform={`translate(0 ${low*3}) scale(1 ${1-low*.14})`}>
   <path d={`M-42 -12Q-37 -28 -19 -26Q-3 ${-27+sit*6} 11 ${-29+sit*4}Q30 ${-30+sit*7} 42 -15Q51 0 44 16Q39 ${28+sit*3} 25 27Q14 27 4 22Q-10 21 -21 18Q-37 22 -44 7Q-49 -3 -42 -12Z`} fill={coat} stroke={p.ink} strokeWidth="1.9"/>
   <path d="M-39 -16Q-31 -15 -26 -11Q-28 4 -13 14Q-21 18 -29 17L-27 21Q-36 19 -39 13L-39 17Q-45 10 -45 -1Z" fill={cream}/>
   <path d="M-18 -24q9 5 11 13q-7 -5 -13 -7Zm15 -1q8 7 8 15q-4 -6 -10 -9Zm17 -2q7 6 7 15q-5 -7 -10 -9Zm17 2q10 7 9 15q-6 -7 -13 -10Z" fill={p.stripe} opacity=".84"/>
   <path d="M-9 10q7 4 15 2m4 6q9 4 16 1M25 -11q14 2 15 12" stroke={p.shadow} strokeWidth="1.5" fill="none"/>
  </g>
  {leg('hindNear')}{leg('foreNear')}
  <g data-cat-head="true" transform={`translate(${headX} ${headY}) rotate(${c.head})`}>
   <g data-cat-ear="far" transform={`rotate(${c.ears*.82} -12 -13)`}><path d="M-18 -8L-22 -31Q-22 -35 -18 -32L-5 -20Z" fill={p.fur} stroke={p.ink} strokeWidth="1.6"/><path d="M-18 -17l-2 -11 9 8Z" fill="#b77f71"/></g>
   <g data-cat-ear="near" transform={`rotate(${-c.ears*.68} 7 -16)`}><path d="M-1 -17L14 -35Q17 -38 16 -32L14 -10Z" fill={coat} stroke={p.ink} strokeWidth="1.6"/><path d="M3 -19l10 -10 -3 13Z" fill="#c99281"/></g>
   <path d="M-21 -13Q-15 -22 -2 -21Q12 -21 18 -11Q24 -2 18 8L21 8Q16 16 8 18L8 21Q0 22 -8 17Q-16 16 -21 9L-24 9Q-22 5 -23 1Q-26 -5 -21 -13Z" fill={coat} stroke={p.ink} strokeWidth="1.6"/>
   <path d="M-16 -18l4 5 2 -7 5 6 2 -7 3 5 3 -3 -4 12 -5 -7 -4 5Z M12 -10l8 -1 -5 5 -8 2Zm2 8 7 -3 -5 6 -10 2Z" fill={p.stripe} opacity=".93"/>
   <g transform={`translate(${c.turn*4} 0)`}><path d="M-21 -6q4 -5 9 -2q-2 6 -7 5Z" fill={p.eye} stroke={p.ink} strokeWidth="1.05"/><path d="M-8 -7q7 -6 14 -2q-3 7 -10 6Z" fill={p.eye} stroke={p.ink} strokeWidth="1.1"/>
    <ellipse cx={-17.4-c.look} cy="-6.5" rx=".75" ry="2.1" fill={p.ink}/><ellipse cx={-1.2-1.7*c.look} cy="-7.5" rx=".96" ry="2.5" fill={p.ink}/><circle cx="-2.9" cy="-8.8" r=".7" fill="#fff4ce"/>
   </g>
   <path d={`M${nose-4} 1q7 -6 11 0q3 -2 8 1q5 4 0 8q-3 2 -7 2q-4 3 -9 1q-8 -3 -5 -9Z`} fill={cream}/>
   <path d={`M${nose-2} .8q4 -2 7 .3l-3 3q-2 1 -4 -1Z`} fill={p.nose} stroke={p.ink} strokeWidth=".7"/>
   <path d={`M${nose+2} 4v2q2 3 6 2m-6 -2q-1 2 -4 2`} fill="none" stroke={p.ink} strokeWidth=".9"/>
   {c.mouth>.1&&<path d={`M${nose-1} 8q4 2 8 -.2q-2 ${5*c.mouth} -6 ${4*c.mouth}Z`} fill="#684940"/>}
   <g stroke="#695544" strokeWidth=".7" fill="none"><path d={`M${nose+7} 4q13 -1 21 0m-20 3q10 0 17 3m-19 -1q8 2 12 5M${nose-3} 4l-10 -2m11 5 -11 1`}/></g>
  </g>
 </g>;
});
export default function SoloCat({character}:{character:any}){
 return <svg viewBox="0 0 240 600" className="puppet-actor" role="img" aria-label={character.name}><CatDrawing cat={{...rootFrame,x:105}} palette={character.rig.palette}/></svg>;
}
