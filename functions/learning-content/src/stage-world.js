// Optional metadata on layered sets. Topology and sampling use stage percentages and work offline.
export const LIGHTING_PRESETS={
 'morning-classroom':{name:'Morning classroom',light:'#fff1b7',shade:'#5d6b9b',direction:115,strength:.12},
 'bright-afternoon':{name:'Bright afternoon',light:'#fff4cf',shade:'#555f77',direction:125,strength:.09},
 'quiet-library':{name:'Quiet library',light:'#fce6b4',shade:'#665d58',direction:112,strength:.11},
 'warm-evening':{name:'Warm evening interior',light:'#ffcda0',shade:'#654c73',direction:70,strength:.16},
 'rainy-afternoon':{name:'Rainy afternoon',light:'#d8edf1',shade:'#4d6176',direction:110,strength:.16},
 'moonlit':{name:'Moonlit exterior',light:'#c4dafa',shade:'#34425e',direction:60,strength:.19},
 'candlelight':{name:'Candlelit room',light:'#ffd29c',shade:'#5a4052',direction:70,strength:.26,field:'lamp'},
 'sunset':{name:'Sunset',light:'#ffcfac',shade:'#756486',direction:105,strength:.22,field:'horizon'},
 'overcast-market':{name:'Overcast market',light:'#e3e8df',shade:'#607276',direction:178,strength:.18,field:'sky'},
 'predawn':{name:'Predawn window and brass lamp',light:'#d4e5e4',shade:'#3f5260',direction:108,strength:.13},
 'side-light':{name:'Dramatic side light',light:'#ffdfb4',shade:'#4e4654',direction:90,strength:.18}
};
export const AMBIENT_RECIPES=['window-light','rain-pane','steam'];
// Separate figures from all named story actors, props and decisions.
const readingExtra={id:'reader',activity:'read',x:29,y:76,scale:.37,depth:25,facing:1,palette:'sage'};
const writingExtra={id:'writer',activity:'write',x:72,y:74,scale:.34,depth:24,facing:-1,palette:'slate'};
export const EXTRA_REHEARSALS={reading:[readingExtra],writing:[writingExtra],pair:[readingExtra,writingExtra]};
const extraId=/^[a-zA-Z][a-zA-Z0-9_-]{0,31}$/;
// Sample the painted pool at the actor's feet. A feathered edge avoids a flash
// when crossing the window. The same scalar drives the cloth glint and shadow.
export function windowExposure(pool,mark){
 if(!pool||!mark)return 0;
 const x=(mark.x-pool.x)/pool.width*2-1,y=(mark.y-pool.y)/pool.height*2-1;
 const u=Math.max(0,Math.min(1,(1-Math.hypot(x,y))/.72));
 return u*u*(3-2*u);
}
const extent=(n,max=100)=>Number.isFinite(n)&&n>=0&&n<=max;
const box=b=>b&&extent(b.x)&&extent(b.y,110)&&extent(b.width)&&extent(b.height,110)&&b.width>0&&b.height>0&&b.x+b.width<=100.001&&b.y+b.height<=110.001;
// Open interiors are blocked. An artist can run a lane along the edge of a desk.
export function crossesObstacle(a,b,r){
 let lo=0,hi=1;
 for(const [key,size] of [['x','width'],['y','height']]){
  const delta=b[key]-a[key],start=r[key]+.001,end=r[key]+r[size]-.001;
  if(!delta){if(a[key]<=start||a[key]>=end)return false;continue;}
  const p=(start-a[key])/delta,q=(end-a[key])/delta;
  lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));
  if(lo>=hi)return false;
 }
 return true;
}
export function worldErrors(set){
 const errors=[],nav=set?.navigation,at=set?.atmosphere;
 if(nav!==undefined){
  const marks=set.marks??{},obs=nav?.obstacles??[];
  if(!Array.isArray(obs)||!obs.every(box))errors.push('Invalid navigation obstacle bounds');
  if(!Array.isArray(nav?.links)||nav.links.length>512||!nav.links.length)errors.push('Navigation needs 1–512 walkable links');
  else for(const pair of nav.links){
   if(!Array.isArray(pair)||pair.length!==2||pair.some(k=>!Object.hasOwn(marks,k))||pair[0]===pair[1]){errors.push('Navigation link must join two existing marks');continue;}
   if(marks[pair[0]]&&marks[pair[1]]&&Array.isArray(obs)&&obs.filter(box).some(r=>crossesObstacle(marks[pair[0]],marks[pair[1]],r)))errors.push('Walk lane crosses scenery: '+pair.join(' → '));
  }
  const gates=nav?.gates??[];
  if(!Array.isArray(gates)||gates.length>32||gates.some(g=>!g||set.objects?.[g.object]?.kind!=='door'||
   !Array.isArray(nav?.links)||!nav.links.some(pair=>Array.isArray(pair)&&pair.includes(g.from)&&pair.includes(g.to)&&g.from!==g.to)))errors.push('Door gate must name a walkable link and a real door');
 }
 if(at!==undefined){
  if(!at||!Object.hasOwn(LIGHTING_PRESETS,at.lighting))errors.push('Unknown location lighting preset');
  if(at?.windowLight!==undefined&&(!box(at.windowLight)||!['left','right'].includes(at.windowLight.side)))errors.push('Invalid window light footprint or side');
  const extras=at?.extras??[];
  if(!Array.isArray(extras)||extras.length>2||extras.some(e=>!e||!extraId.test(e.id)||typeof e.id!=='string'||
   !['read','write','wait'].includes(e.activity)||!extent(e.x)||!extent(e.y,110)||!extent(e.scale,.65)||e.scale<.15||
   !extent(e.depth)||e.facing!==undefined&&e.facing!==1&&e.facing!==-1||
   e.palette!==undefined&&!['sage','slate','ochre'].includes(e.palette))||
   new Set(extras.map(e=>e.id)).size!==extras.length)errors.push('Invalid background performer (two unique figures maximum)');
  const effects=at?.ambient??[];
  if(!Array.isArray(effects)||effects.length>3||effects.some(e=>!box(e)||!AMBIENT_RECIPES.includes(e.recipe)))errors.push('Invalid ambient recipe or bounds (maximum three)');
 }
 return errors;
}
const dist=(a,b)=>Math.hypot((a.x-b.x)*1.78,a.y-b.y);
function nearLane(a,b,p){
 const dx=(b.x-a.x)*1.78,dy=b.y-a.y,px=(p.x-a.x)*1.78,py=p.y-a.y;
 const t=Math.min(1,Math.max(0,(px*dx+py*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(px-t*dx,py-t*dy)<6*p.scale;
}
export function walkRoute(set,from,to,occupied=[],objects){
 const marks=set.marks;
 if(!marks[from]||!marks[to])return [];
 if(from===to)return [from];
 if(!set.navigation)return [from,to];
 const adjacency=new Map(Object.keys(marks).map(id=>[id,[]]));
 for(const [a,b] of set.navigation.links){
  if(!adjacency.has(a)||!adjacency.has(b))continue;
  if(objects&&(set.navigation.gates??[]).some(g=>((g.from===a&&g.to===b)||(g.from===b&&g.to===a))&&objects[g.object]?.state!=='open'))continue;
  if((set.navigation.obstacles??[]).some(r=>crossesObstacle(marks[a],marks[b],r)))continue;
  const penalty=occupied.filter(p=>nearLane(marks[a],marks[b],p)).length*45;
  const cost=dist(marks[a],marks[b])+penalty;
  adjacency.get(a).push([b,cost]);adjacency.get(b).push([a,cost]);
 }
 const score=new Map([[from,0]]),parents=new Map(),remaining=new Set(adjacency.keys());
 while(remaining.size){
  let best=null,min=Infinity;
  for(const id of remaining)if((score.get(id)??Infinity)<min){best=id;min=score.get(id);}
  if(best===null)return [];
  if(best===to){const steps=[to];while(steps[0]!==from)steps.unshift(parents.get(steps[0]));return steps;}
  remaining.delete(best);
  for(const [next,cost] of adjacency.get(best))if(remaining.has(next)&&min+cost<(score.get(next)??Infinity)){score.set(next,min+cost);parents.set(next,best);}
 }
 return [];
}
// Each segment's local length integrates the actor's varying projected stride.
export function planTravel(points,width,height){
 const segments=[];let distanceMs=0;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=(b.x-a.x)*width/100,dy=(b.y-a.y)*height/100;
  const ratio=b.scale/a.scale,avg=ratio===1?a.scale:(b.scale-a.scale)/Math.log(ratio);
  const time=1050*Math.hypot(dx,dy*.7)/Math.max(1,96*height*avg/600);
  if(time<.001)continue;
  segments.push({index:i-1,a,b,ratio,start:distanceMs,end:distanceMs+time,dx,dy});
  distanceMs+=time;
 }
 const duration=Math.max(460,distanceMs+Math.min(220,distanceMs*.22));
 function sample(progress){
  const clock=Math.max(0,Math.min(1,progress))*distanceMs,seg=segments.find(s=>clock<s.end)??segments.at(-1);
  if(!seg)return {...points[0],segment:0,dx:0,dy:0};
  const t=(clock-seg.start)/(seg.end-seg.start);
  const f=seg.ratio===1?t:(seg.ratio**t-1)/(seg.ratio-1);
  const value=k=>seg.a[k]+(seg.b[k]-seg.a[k])*f;
  return {x:value('x'),y:value('y'),scale:value('scale'),depth:value('depth'),segment:seg.index,dx:seg.dx,dy:seg.dy};
 }
 return {distanceMs,duration,sample,bends:segments.slice(0,-1).map(s=>s.end/distanceMs)};
}
