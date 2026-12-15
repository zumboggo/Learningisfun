import {carrierError} from './animal-motion.js';
import {chairErrors} from './chair-motion.js';
import {worldErrors} from './stage-world.js';
// Portable geometry and continuity for optional Story 2 scenery. No DOM or player dependencies.
const within=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
const table=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const identifier=id=>typeof id==='string'&&/^[A-Za-z][A-Za-z0-9_-]*$/.test(id)&&!(id in Object.prototype);
// Package import embeds WebP. Bundled location packs reference same-site files.
const layerSource=src=>typeof src==='string'&&(
 /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(src)||
 /^(?:\.\/|\/(?!\/))?[A-Za-z0-9_-][A-Za-z0-9_./-]*\.webp$/i.test(src)&&!src.split('/').includes('..')
);
// Player pause preserves these finite animations. Navigation cancels them normally.
export const MARK_MOTION_ID='story-mark-motion';
export const STAGE_CAMERAS=['shoulder','extreme','push','pullback','track','insert','reveal','detail','medium-two','negative'];
export const MARK_POSITIONS={'far-left':10,left:25,center:50,right:75,'far-right':90};

// Distances and sockets use the same 240 × 600 local space as cartoon-v1.
// grip is the distance from the centre to either actor's pinch point.
export const OBJECT_RIGS={
 pencil:{portable:true,grip:19,slot:'tool'},
 notebook:{portable:true,grip:24,slot:'paper'},
 book:{portable:true,grip:24,slot:'paper'},
 'book-stack':{portable:true,grip:24,slot:'stack'},
 note:{portable:true,grip:16,slot:'paper'},
 carrier:{portable:false,grip:0,slot:'fixture'},
 bin:{portable:false,grip:0,slot:'fixture'},
 'door-handle':{portable:false,grip:0,slot:'fixture'},
 jar:{portable:false,grip:0,slot:'fixture'},
 chair:{portable:false,grip:0,slot:'fixture'},
 door:{portable:false,grip:0,slot:'fixture'}
};
export function nearHand(actor,other,set){
 const toward=stageX(other,set)-stageX(actor,set);
 return toward*(actor.facing||1)<0?'left':'right';
}
export function stageErrors(set){
 if(!table(set)||!table(set.marks)||!Object.keys(set.marks).length)return ['A layered stage needs named marks'];
 const errors=[];
 for(const [id,m] of Object.entries(set.marks)){
  if(!identifier(id)||!m||!within(m.x,0,100)||!within(m.y,0,110)||!within(m.scale,.12,1.6)||!within(m.depth,0,100))errors.push('Invalid stage mark '+id);
 }
 const objects=set.objects??{};
 if(!table(objects))return [...errors,'Stage objects must be a dictionary'];
 for(const [id,o] of Object.entries(objects)){
  if(o?.kind==='carrier'){const problem=carrierError(set,o);if(problem)errors.push(problem);}
  if(o?.furniture!==undefined){if(o.kind!=='chair'||o.surface)errors.push('A seat station requires a freestanding chair');else errors.push(...chairErrors(o.furniture,set));}
  if(!identifier(id)||!o||!Object.hasOwn(OBJECT_RIGS,o.kind)||!Object.hasOwn(set.marks,o.mark)||
    o.surface!==undefined&&(!table(o.surface)||o.surface.angle!==undefined&&!within(o.surface.angle,-180,180)||o.surface.scale!==undefined&&!within(o.surface.scale,.25,3))||
    o.on!==undefined&&(o.kind!=='book'||objects[o.on]?.kind!=='book-stack')||
    o.inscription!==undefined&&(typeof o.inscription!=='string'||o.inscription.length>42)||
    !within(o.x,0,100)||!within(o.y,0,110)||!within(o.depth,0,100)||o.state!==undefined&&!['open','closed'].includes(o.state))errors.push('Invalid stage object '+id);
 }
 const layers=set.layers??[];
 if(!Array.isArray(layers))return [...errors,'Stage layers must be a list'];
 const names=new Set();
 for(const l of layers){
  if(!l||!identifier(l.id)||names.has(l.id)||!layerSource(l.src)||!within(l.x,-100,100)||!within(l.y,-100,110)||
    !within(l.width,.01,300)||!within(l.height,.01,300)||!within(l.depth,0,100)||l.parallax!==undefined&&!within(l.parallax,-1,1)||
    l.mirror!==undefined&&typeof l.mirror!=='boolean'||
    l.hinge!==undefined&&(!['left','right'].includes(l.hinge)||l.when?.state!=='closed'||objects[l.when?.object]?.kind!=='door')||
    l.when&&(!Object.hasOwn(objects,l.when.object)||!['open','closed'].includes(l.when.state)))errors.push('Invalid scenery layer '+(l?.id??''));
  names.add(l?.id);
 }
 return [...errors,...worldErrors(set)];
}

// Only logical state is stored in a save. Hosts supply their own artwork.
export function initialStageObjects(set){
 return Object.fromEntries(Object.entries(set.objects??{}).map(([id,o])=>[id,{mark:o.mark,state:o.state??'closed',...(o.inscription?{inscription:o.inscription}:{})}]));
}

export function stageX(actor,set){
 return (actor?.mark&&set?.marks[actor.mark]?.x)??MARK_POSITIONS[actor?.position]??50;
}

export function allowsHeldGesture(heldItem,key){
 if(!heldItem)return true;
 return key==='read-book'&&(heldItem==='open-book'||heldItem==='open-notebook')||
        key==='take-notes'&&heldItem==='open-notebook';
}

// Apply the same registered surface offset when an object moves to another mark.
export function surfacePosition(set,id,markId){
 const o=set.objects[id],origin=set.marks[o.mark],mark=set.marks[markId];
 const ratio=mark.scale/origin.scale;
 return {x:mark.x+(o.x-origin.x)*ratio,y:mark.y+(o.y-origin.y)*ratio,
  scale:mark.scale*(o.surface?.scale??1),depth:mark.depth+(o.depth-origin.depth),angle:o.surface?.angle??0};
}
