import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {LIGHTING_PRESETS,type BackgroundPerformer,type StageAtmosphere} from '../../../functions/learning-content/src/stage-world.js';
import './location-atmosphere.css';

// Keep the authored pigment as the default. Only a stage window pool mixes light
// into stops on the lit side; eye whites, outlines and mouth colors stay intact.
export function WindowPaintStop({offset,base,edge}:{offset:string;base:string;edge:'left'|'right'}){
 return <stop offset={offset} stopColor={base} data-window-edge={edge} style={{'--surface-pigment':base} as CSSProperties}/>;
}

// Compact background drawings use the rounded school-uniform silhouette and warm
// ink of the foreground rigs. Their own book and clipboard never enter story state.
const casualPalettes={
 sage:{top:'#748b77',shadow:'#53695c',skin:'#c9a184',hair:'#3b3533',pants:'#495654'},
 slate:{top:'#798e9d',shadow:'#506879',skin:'#cbaf92',hair:'#413d39',pants:'#434b53'},
 ochre:{top:'#b79b75',shadow:'#917a5b',skin:'#bd9279',hair:'#493c37',pants:'#595550'},
};
function BackgroundFigure({extra,paused,reduced,index,timeMs}:{extra:BackgroundPerformer;paused:boolean;reduced:boolean;index:number;timeMs?:number}){
 const {activity}=extra,read=activity==='read',writing=activity==='write',working=read||writing;
 const colors=casualPalettes[extra.palette??'sage'],ink='#484740';
 return <svg aria-hidden="true" focusable="false" className={'location-extra extra-'+activity} data-background-activity={activity}
  data-extra-index={index} data-frozen={reduced||undefined} viewBox="0 0 120 230" style={{
   left:extra.x+'%',top:extra.y+'%',height:extra.scale*100+'%',width:extra.scale*100*120/230+'cqh',zIndex:extra.depth,
   '--extra-play':paused||reduced?'paused':'running','--extra-delay':(-(index?1700:600)-(reduced?0:timeMs??0))+'ms'} as CSSProperties}>
  <g transform={extra.facing===-1?'translate(120 0) scale(-1 1)':undefined} strokeLinejoin="round" strokeLinecap="round">
   <ellipse cx="60" cy="221" rx="35" ry="4.5" fill="#48443c" opacity=".18"/>
   {working&&<g stroke="#6e5f4b" fill="#9a8769"><path d="M21 156Q42 151 61 154L65 161Q42 166 20 162Z"/><path d="M24 162L21 213H24L31 163Z M54 162L61 213H64L60 161Z"/></g>}
   <g fill={colors.pants} stroke={ink} strokeWidth="1.4">
    <path d={working?'M40 139Q59 142 79 147Q85 148 83 158L70 206L61 205L65 165L43 164Q33 156 34 149Z':'M36 142L57 142L63 165L55 209L45 209L47 168L34 151Z'}/>
    <path d={working?'M34 139Q52 143 71 152Q76 155 73 164L59 214L48 212L56 168L31 162Q25 155 27 147Z':'M25 143L43 144L46 169L38 214L26 213L30 169Z'}/>
    <path d={working?'M61 203Q68 202 71 205L76 210L84 212Q88 218 77 218L59 215Z':'M46 206L55 206L61 210L67 213Q69 217 58 217L45 215Z'} fill="#4d5151"/>
    <path d={working?'M48 209Q54 208 59 212L66 215L71 216Q74 221 64 222L46 218Z':'M26 209Q32 208 39 212L48 216Q52 221 40 222L24 217Z'} fill="#555959"/>
   </g>
   <path d="M35 70L43 57L55 61L53 75L46 80Z" fill={colors.skin} stroke={ink} strokeWidth="1.3"/>
   <path d={working?'M32 72Q40 66 53 72Q63 77 63 93L55 116L53 143Q46 151 26 146Q24 130 23 113Q18 81 32 72Z':'M32 72Q40 66 53 72Q63 77 60 96L53 115L53 145Q38 151 24 145L27 112Q19 82 32 72Z'} fill={colors.top} stroke={ink} strokeWidth="1.7"/>
   <path d="M29 82Q25 106 36 122Q30 132 34 143L26 143L24 115Q20 91 29 82Z" fill={colors.shadow}/>
   <path d="M37 71L44 75L49 82L53 74L56 73" fill="#dbd9c5" stroke={ink} strokeWidth="1.1"/>
   <path d="M28 140Q40 145 51 140M28 88Q33 79 40 79" fill="none" stroke="#efebd4" opacity=".48" strokeWidth="1.4"/>
   <g className="extra-head" transform={working?'rotate(10 44 68)':undefined}>
    <path d="M29 37Q31 16 50 17Q65 19 68 34L67 43L72 49L67 51Q66 62 58 65Q44 66 37 55Q29 50 29 37Z" fill={colors.skin} stroke={ink} strokeWidth="1.6"/>
    <path d={writing?'M28 47Q19 40 23 31Q19 21 30 16L27 12Q38 15 44 10Q56 6 64 17L69 15Q72 23 66 30Q54 29 47 36L43 46L36 46L37 56Q27 55 28 47Z':'M27 48Q19 31 28 20Q39 7 53 12Q68 15 69 28L61 29L66 33Q53 31 46 39L39 44Q34 42 34 50L38 56Q30 58 26 51Q23 61 18 60Q20 53 21 45Z'} fill={colors.hair} stroke={ink} strokeWidth="1.3"/>
    <path d="M28 29Q34 17 48 16 M34 30Q40 20 56 19" fill="none" stroke="#c0b6a1" opacity=".32" strokeWidth="1.2"/>
    <path d="M59 41L65 42M62 56L66 55" fill="none" stroke={ink} strokeWidth="1.1"/>
   </g>
   {working?<g>
    <path d="M48 90Q49 104 59 115L81 108" fill="none" stroke={ink} strokeWidth="9"/><path d="M48 90Q49 104 59 115L81 108" fill="none" stroke={colors.skin} strokeWidth="6.5"/>
    {read?<g transform="rotate(-7 76 109)">
     <path d="M58 101L72 104L89 98L91 113L74 121L59 115Z" fill="#636f69" stroke={ink} strokeWidth="1.4"/>
     <path d="M59 99Q67 98 73 103Q81 96 88 97L89 111Q81 113 74 119Q66 113 60 113Z" fill="#e5dcbd" stroke={ink} strokeWidth=".8"/>
     <path className="extra-page" d="M74 117Q81 111 88 111L87 98Q80 98 73 103Z" fill="#f1e8cb" stroke="#b9ad8d" strokeWidth=".6"/>
     <path d="M61 104L69 106M62 108L69 110M78 104L85 101M79 108L84 106" stroke="#ada88d" strokeWidth=".9"/>
    </g>:<g transform="rotate(-7 77 112)"><path d="M57 117L88 102L95 111L63 128Z" fill="#8b7963" stroke={ink}/><path d="M61 116L87 104L91 111L65 123Z" fill="#e3d9ba"/><path d="M69 117L84 110M73 119L83 115" stroke="#ad9e7f"/></g>}
    <g className={writing?'extra-writing-hand':''}>
     <path d={read?'M37 91Q40 110 46 120L63 114':'M37 91Q40 109 49 116L75 109'} fill="none" stroke={ink} strokeWidth="9"/>
     <path d={read?'M37 91Q40 110 46 120L63 114':'M37 91Q40 109 49 116L75 109'} fill="none" stroke={colors.skin} strokeWidth="6.2"/>
     {writing&&<><path d="M72 97L79 114" stroke="#65583f" strokeWidth="2.4"/><path d="M72 97L77 109" stroke="#cead65" strokeWidth="1.7"/><ellipse cx="75" cy="109" rx="4.2" ry="2.8" fill={colors.skin} stroke={ink} strokeWidth=".9"/></>}
    </g>
   </g>:<g><path d="M36 92Q38 113 42 122L54 128" fill="none" stroke={ink} strokeWidth="9"/><path d="M36 92Q38 113 42 122L54 128" fill="none" stroke={colors.skin} strokeWidth="6.5"/><path d="M49 92L52 120L56 129" fill="none" stroke={colors.skin} strokeWidth="6"/></g>}
   <path d="M31 75Q39 69 45 78L47 92Q42 98 32 97Q27 88 31 75Z" fill={colors.top} stroke={ink} strokeWidth="1.3"/><path d="M32 93L44 90" stroke="#e3dcc8" strokeWidth="1.3"/>
  </g>
 </svg>;
}

function lightField(preset:typeof LIGHTING_PRESETS[string]){
 switch(preset.field){
  case 'lamp':return `radial-gradient(ellipse at 35% 67%, ${preset.light} 0%, transparent 38%, ${preset.shade} 94%)`;
  case 'horizon':return `linear-gradient(96deg, ${preset.light}, transparent 66%), linear-gradient(0deg, transparent 30%, ${preset.shade} 100%)`;
  case 'sky':return `linear-gradient(180deg, ${preset.light} 0%, #cadada 38%, transparent 75%, ${preset.shade} 100%)`;
  default:return `linear-gradient(${preset.direction}deg,${preset.light},transparent 47%,transparent 66%,${preset.shade})`;
 }
}
export function LocationAtmosphere({settings,paused,reduced,timeMs}:{settings:StageAtmosphere;paused:boolean;reduced:boolean;timeMs?:number}){
 const root=useRef<HTMLDivElement>(null),[visible,setVisible]=useState(true);
 useEffect(()=>{
  const el=root.current?.closest('.story-stage');
  if(!el||typeof IntersectionObserver==='undefined')return;
  const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));
  observer.observe(el);return ()=>observer.disconnect();
 },[]);
 const stopped=paused||!visible||timeMs!==undefined;
 const preset=LIGHTING_PRESETS[settings.lighting];
 if(!preset)return null;
 return <>
  <div ref={root} className="location-light" data-lighting={settings.lighting} aria-hidden="true" style={{
   background:lightField(preset),opacity:preset.strength}}/>
  {(settings.extras??[]).slice(0,2).map((extra,index)=><BackgroundFigure key={extra.id} extra={extra} index={index} reduced={reduced} paused={stopped} timeMs={timeMs}/>)}
  {!reduced&&(settings.ambient??[]).slice(0,3).map((e,i)=><div key={i} className={'location-ambient ambient-'+e.recipe} aria-hidden="true"
   style={{left:e.x+'%',top:e.y+'%',width:e.width+'%',height:e.height+'%','--ambient-delay':-(timeMs??0)+'ms',animationPlayState:stopped?'paused':'running','--ambient-play':stopped?'paused':'running'} as CSSProperties}><i/></div>)}
 </>;
}
