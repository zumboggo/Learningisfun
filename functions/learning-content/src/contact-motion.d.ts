export type ContactAction='offer'|'withdraw'|'give'|'write'|'turn'|'pickup'|'place'|'return'|'tuck'|'slide'|'operate'|'examine'|'catch'|'unfold'|'fold';
export type Hand='left'|'right';
export interface Point {x:number;y:number}
export const CONTACT_MS:Record<ContactAction,number>;
export function contactPhase(action:ContactAction,elapsed:number,extended?:boolean):{giver?:number;receiver?:number;owner?:'giver'|'receiver';phase:string;attached?:boolean;reach?:number;travel?:number;inspection?:number;write?:number;turn?:number};
export function solveWrist(side:Hand,target:Point,elbowOut?:boolean):{upper:number;forearm:number;wx:number;wy:number;clamped:boolean};
export function activeContactCue(cues:any[]|undefined,objects:Record<string,import('./cinematic-stage.js').PlacedObject>|undefined):any;
