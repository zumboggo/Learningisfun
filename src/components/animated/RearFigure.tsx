import {WindowPaintStop} from './LocationAtmosphere';
import {useId} from 'react';
import {armGeometry,legGeometry} from './character-geometry';
const tone=(hex:string,amount:number)=>'#'+[1,3,5].map(i=>{
 const v=parseInt(hex.slice(i,i+2),16);return Math.round(v+(amount<0?v:255-v)*amount).toString(16).padStart(2,'0');
}).join('');
type Pose=Record<string,number>;
type RearProps={variant:'back'|'rear-three-quarter';tousled:boolean;longHair:boolean;coat:boolean;name:string;
 skin:string;shirt:string;hair:string;ink:string;trousers:string;pose:Pose};
// The occiput, nape, collar seam, pockets and heel are separate rear-view drawings.
// They use the same skull, shoulder, hip and ankle anchors as the facing rig.
export default function RearFigure({variant,tousled,longHair,coat,name,skin,shirt,hair,ink,trousers,pose}:RearProps){
 const id=useId().replace(/:/g,'');
 const fill=(part:string)=>'url(#'+id+part+')';
 const quarter=variant==='rear-three-quarter',skew=quarter?8:0,drop=pose.bodyDrop||0;
 const arm=(side:'left'|'right')=>{
  const a=armGeometry(side,pose[side+'UpperArm']||0,pose[side+'Forearm']||0);
  const shift=quarter?(side==='right'?-7:5):0;
  return <g key={side} transform={`translate(${shift} 0)`} data-rear-arm={side}>
   <path d={a.path} fill="none" stroke={ink} strokeWidth="20" strokeLinecap="round"/>
   <path d={a.path} fill="none" stroke={coat?fill('cloth'):fill('skin')} strokeWidth="16" strokeLinecap="round"/>
   <g transform={`translate(${a.x} ${a.y}) rotate(${a.a*180/Math.PI})`}>
    <path d="M-13 -12Q-12 -24 2 -22Q17 -20 14 -4L12 24Q1 28 -12 21Z" fill={fill('cloth')} stroke={ink} strokeWidth="2"/>
    <path d="M-11 18Q0 23 12 18" fill="none" stroke={ink} opacity=".38"/>
   </g><path transform={`translate(${a.wx} ${a.wy})`} d="M-6 -3 Q-8 4 -7 11 Q-5 20 -2 19 L-2 14 Q1 23 4 20 L5 14 Q8 20 9 15 L8 5 Q10 -2 4 -5Z" fill={fill('skin')} stroke={ink} strokeWidth="1.8"/>
  </g>;
 };
 const backHair=longHair
  ?'M76 116Q70 72 95 55Q119 37 147 53Q172 65 169 110Q166 144 177 193Q176 199 167 194Q171 203 159 198L152 190Q151 205 138 203L131 198Q123 207 114 201Q97 206 93 195Q85 205 78 199L82 193L74 196Q80 177 76 169L70 182Q73 145 76 116Z'
  :tousled?'M77 119Q65 107 76 92L68 87Q80 83 80 75L73 70Q92 70 95 59L88 55Q103 55 114 45L113 53Q134 42 148 55L161 53L158 62Q172 67 175 82L168 79Q179 101 164 122L159 146L153 139Q150 159 135 162L134 156L121 169L115 161L105 168L99 154L95 159Q84 148 83 133L79 141Z'
  :'M78 119Q69 83 89 62Q113 39 144 54Q172 66 166 110L159 140Q154 161 137 165Q118 173 99 161Q84 150 80 136Z';
 const garment=quarter?'M99 187Q79 193 74 208L86 254Q87 306 82 343Q119 357 158 343Q152 287 157 248L162 212Q160 193 138 187Z':'M102 188Q82 190 73 205Q80 229 83 263Q85 290 79 344Q119 359 161 344Q155 303 157 269Q161 230 167 205Q153 190 138 188Z';
 return <svg className="puppet-actor" data-angle={variant} data-rear-silhouette={longHair?'long-hair':tousled?'tousled':'short-hair'} viewBox="0 0 240 600" role="img" aria-label={name+' facing away'}>
  <defs>{[['cloth',shirt],['pants',trousers],['skin',skin],['locks',hair]].map(([part,base])=><linearGradient key={part} id={id+part} x1="0" y1=".1" x2="1" y2=".7">
   <stop stopColor={tone(base,-.16)}/><stop offset=".19" stopColor={tone(base,.13)}/><WindowPaintStop offset=".32" base={tone(base,.19)} edge="left"/><WindowPaintStop offset=".58" base={base} edge="right"/><stop offset="1" stopColor={tone(base,-.24)}/>
  </linearGradient>)}
  <linearGradient id={id+'glaze'} x1="0" y1="0" x2="1" y2=".32"><stop stopColor="#fff7dc" stopOpacity=".05"/><stop offset=".27" stopColor="#fff6d9" stopOpacity=".26"/><stop offset=".59" stopColor="#583d30" stopOpacity=".03"/><stop offset="1" stopColor="#201d29" stopOpacity=".28"/></linearGradient></defs>
  <g strokeLinejoin="round" strokeLinecap="round">
   <ellipse cx="119" cy="581" rx="50" ry="8" fill="#3d342b" opacity=".13"/>
   {(['left','right'] as const).map(side=>{
    const g=legGeometry(side,drop,(pose[side+'FootX']||0)*(quarter?.6:.22),side==='left'?-1:1,pose[side+'FootLift']||0);
    return <g key={side}><path d={g.path} fill="none" stroke={ink} strokeWidth="33" strokeLinecap="round"/><path d={g.path} fill="none" stroke={fill('pants')} strokeWidth="29"/><path d={`M${g.x+7} ${g.y+9}Q${g.kx+8} ${g.ky} ${g.fx+6} ${g.fy-11}`} fill="none" stroke="#bcc5c4" opacity=".25" strokeWidth="1.5"/>
    <g transform={`translate(${g.fx} ${g.fy})`}><path d="M-13 -5Q0 -9 13 -4L16 7Q19 13 11 15H-10Q-22 13 -16 4Z" fill="#343a3c" stroke={ink} strokeWidth="2"/><path d="M-14 9Q0 14 14 8" fill="none" stroke="#a0a4a0" strokeWidth="2"/></g></g>;
   })}
   <g transform={`translate(0 ${drop}) rotate(${pose.torso||0} 120 345)`}>
    {arm('right')}
    <path d="M82 335Q120 326 156 336L156 369Q145 382 121 371Q99 383 83 371Z" fill={fill('pants')} stroke={ink} strokeWidth="2"/>
    <path d="M89 351L111 354L109 363L92 361Z M132 354L152 350L150 361L133 364Z" fill="none" stroke="#b9c0c0" opacity=".32" strokeWidth="1.6"/>
    <path d="M103 159L104 192Q121 202 138 190L136 157Z" fill={fill('skin')} stroke={ink} strokeWidth="2"/>
    <path d={garment} fill={fill('cloth')} stroke={ink} strokeWidth="2.5"/>
    <path d="M81 205Q91 215 91 233L99 222Q94 257 98 271L88 261Z M147 217Q139 242 150 268L155 236Z M85 338Q113 342 125 331Q112 344 99 346Z" fill={ink} opacity=".13"/>
    <path d="M82 202Q89 191 101 190L104 194Q90 197 85 208Z M89 226Q94 239 92 260 M137 307Q143 294 146 278" fill="none" stroke="#fff7de" opacity=".34" strokeWidth="2"/>
    <path d={coat?'M102 188Q117 200 139 186L146 200L123 208L96 198Z':'M102 187Q119 195 138 186L144 194Q125 205 96 196Z'} fill={coat?shirt:'#e4dfd4'} stroke={ink} strokeWidth="1.6"/>
    <path d="M87 210Q116 221 153 207 M83 339Q116 350 157 339" stroke={ink} fill="none" opacity=".28" strokeWidth="1.5"/>
    {arm('left')}
    <g transform={`translate(${skew} 0) rotate(${pose.head||0} 120 177)`}>
     <path d="M89 83Q122 53 152 77Q164 93 159 119Q161 131 165 135L159 140Q157 155 145 165Q129 176 113 166Q86 149 84 121Z" fill={fill('skin')} stroke={ink} strokeWidth="2.2"/>
     {quarter&&<path d="M157 121Q166 117 164 130Q162 140 155 140" fill={fill('skin')} stroke={ink} strokeWidth="1.7"/>}
     <path d={backHair} fill={fill('locks')} stroke={ink} strokeWidth="2.4" transform={quarter?'translate(-5 0)':undefined}/>
     {quarter&&<><path d="M153 105Q160 106 160 119L164 132L159 135L156 145Q151 154 144 158Q150 147 149 140Q155 130 151 122Z" fill={fill('skin')} stroke={ink} strokeWidth="1.7"/>
      <path d="M147 121Q157 117 157 129Q155 141 149 143Q142 140 143 131Q142 125 147 121Z" fill={fill('skin')} stroke={ink} strokeWidth="1.6"/><path d="M146 132Q146 125 152 125Q155 128 150 133" fill="none" stroke="#a37961" strokeWidth="1.4"/>
      {coat&&<path d="M150 126L160 119" fill="none" stroke="#337f9e" strokeWidth="2"/>}</>}
     <path d={backHair} fill={fill('glaze')} opacity=".47" transform={quarter?'translate(-5 0)':undefined}/>
     <path d={longHair?'M85 101Q86 57 117 51 M91 165Q98 132 96 100 M120 60Q151 66 150 115Q148 148 160 184 M108 191Q115 165 111 133':'M87 92Q89 65 115 59 M94 110Q102 83 128 75 M112 101Q132 84 148 80 M129 130Q149 108 153 95'} stroke="#d1c1b3" fill="none" opacity=".3" strokeWidth="2"/>
     {quarter&&<><path d="M153 105Q160 106 160 119L164 132L159 135L156 145Q151 154 144 158Q150 147 149 140Q155 130 151 122Z" fill={fill('skin')} stroke={ink} strokeWidth="1.7"/>
      <path d="M147 121Q157 117 157 129Q155 141 149 143Q142 140 143 131Q142 125 147 121Z" fill={fill('skin')} stroke={ink} strokeWidth="1.6"/><path d="M146 132Q146 125 152 125Q155 128 150 133" fill="none" stroke="#a37961" strokeWidth="1.4"/>
      {coat&&<path d="M150 126L160 119" fill="none" stroke="#337f9e" strokeWidth="2"/>}</>}
     <path d={backHair} fill={fill('glaze')} opacity=".47" transform={quarter?'translate(-5 0)':undefined}/>
     <path d={longHair?'M93 99Q90 146 82 179 M137 118Q133 172 149 192':'M83 115Q85 138 103 150 M110 138L115 153 M130 141Q148 131 153 114'} stroke="#11181c" fill="none" opacity=".45" strokeWidth="2.5"/>
    </g>
   </g>
  </g>
 </svg>;
}
