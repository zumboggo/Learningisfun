import type {StageNavigation,StageAtmosphere} from './stage-world.js';
export interface StageMark {x:number;y:number;scale:number;depth:number}
export type ObjectState='open'|'closed';
export interface StageLayer {mirror?:boolean;id:string;src:string;x:number;y:number;width:number;height:number;depth:number;parallax?:number;hinge?:'left'|'right';when?:{object:string;state:ObjectState}}
export interface StageObject {carrier?:import('./animal-motion.js').AnimalStation;furniture?:import('./chair-motion.js').ChairStation;kind:'notebook'|'book'|'door'|'pencil'|'note'|'book-stack'|'chair'|'jar'|'carrier'|'bin'|'door-handle';mark:string;x:number;y:number;depth:number;surface?:{angle?:number;scale?:number};on?:string;inscription?:string;state?:ObjectState}
export interface StageSet {navigation?:StageNavigation;atmosphere?:StageAtmosphere;marks:Record<string,StageMark>;layers?:StageLayer[];objects?:Record<string,StageObject>}
export interface PlacedObject {pet?:import('./animal-motion.js').CompanionState;vessel?:{actor:string;held:boolean};chairSide?:'left'|'right';container?:string;socket?:number;mark:string;state:ObjectState;holder?:string;hand?:'left'|'right';reverseGrip?:boolean;offeredTo?:string;poised?:boolean;inscription?:string}
export const STAGE_CAMERAS:string[];
export const MARK_POSITIONS:Record<string,number>;
export function stageErrors(set:unknown):string[];
export function initialStageObjects(set:StageSet):Record<string,PlacedObject>;
export function stageX(actor:{mark?:string;position:string},set?:StageSet):number;
export function allowsHeldGesture(heldItem:string|undefined,key:string):boolean;
export const MARK_MOTION_ID:string;

export const OBJECT_RIGS:Record<StageObject['kind'],{portable:boolean;grip:number;slot:string}>;
export function nearHand(actor:{position:string;mark?:string;facing:number},other:{position:string;mark?:string},set?:StageSet):'left'|'right';

export function surfacePosition(set:StageSet,id:string,markId:string):{x:number;y:number;scale:number;depth:number;angle:number};
