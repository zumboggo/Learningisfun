export type ChairAction='cycle'|'sit'|'hesitate'|'lean'|'stand';
export type ChairStyle='relaxed'|'confident'|'nervous'|'exhausted';
export type ChairPhase='away'|'ready'|'seated';
export type ChairProfile='neutral'|'kevin'|'mei'|'hepting';
export interface ChairDimensions {seatHeight:number;seatDepth:number;backHeight:number;pullDistance:number;deskHeight:number}
export interface ChairStation extends ChairDimensions {entryLeft:string;entryRight:string;side?:'left'|'right'}
export interface ChairHold {object:string;phase:ChairPhase;side:'left'|'right';style:ChairStyle;profile:ChairProfile;origin:string}
export interface ChairArm {upper:number;forearm:number;error:number;shape:string;grip:number;support:number;target:{x:number;y:number}}
export interface ChairFrame {t:number;phase:string;phaseIndex:number;root:number;chairX:number;seatY:number;deskY:number;gripY:number;rail:number;feet:Record<'left'|'right',{x:number;y:number;lift:number}>;arms:Record<'left'|'right',ChairArm>;tilt:number;drop:number;sitting:number;support:number;grip:number;seatContact:boolean;head:number;turn:number;width:number;lookY:number;exitTurn:number;compression:number;seatX:number}
export const CHAIR_PHASES:[number,string][];
export const CHAIR_ACTIONS:ChairAction[];
export const CHAIR_STYLES:ChairStyle[];
export const CHAIR_PROFILES:Record<ChairProfile,{settle:number;attention:number;tempo:number}>;
export const CHAIR_DEFAULTS:ChairDimensions;
export function chairErrors(f:ChairStation,set:unknown):string[];
export function chairEndPhase(action:ChairAction):ChairPhase;
export function chairDuration(action:ChairAction,fromPhase?:ChairPhase):number;
export function chairRigProfile(id:string,character:{name?:string;rig?:{chairProfile?:ChairProfile}}):ChairProfile;
export function sampleChair(args?:{action?:ChairAction;fromPhase?:ChairPhase;ms?:number;fromStyle?:ChairStyle;style?:ChairStyle;profile?:ChairProfile;furniture?:ChairDimensions;entry?:number}):ChairFrame;
