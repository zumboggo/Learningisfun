export interface StageMark {x:number;y:number;scale:number;depth:number}
export type ObjectState='open'|'closed';
export interface StageLayer {id:string;src:string;x:number;y:number;width:number;height:number;depth:number;parallax?:number;hinge?:'left'|'right';when?:{object:string;state:ObjectState}}
export interface StageObject {kind:'notebook'|'book'|'door'|'pencil';mark:string;x:number;y:number;depth:number;state?:ObjectState}
export interface StageSet {marks:Record<string,StageMark>;layers?:StageLayer[];objects?:Record<string,StageObject>}
export interface PlacedObject {mark:string;state:ObjectState;holder?:string;hand?:'left'|'right';reverseGrip?:boolean;offeredTo?:string;poised?:boolean;inscription?:string}
export const STAGE_CAMERAS:string[];
export const MARK_POSITIONS:Record<string,number>;
export function stageErrors(set:unknown):string[];
export function initialStageObjects(set:StageSet):Record<string,PlacedObject>;
export function stageX(actor:{mark?:string;position:string},set?:StageSet):number;
export function allowsHeldGesture(heldItem:string|undefined,key:string):boolean;
export const MARK_MOTION_ID:string;

export const OBJECT_RIGS:Record<StageObject['kind'],{portable:boolean;grip:number;slot:string}>;
export function nearHand(actor:{position:string;mark?:string;facing:number},other:{position:string;mark?:string},set?:StageSet):'left'|'right';
