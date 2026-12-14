import type {StageMark,StageSet} from './cinematic-stage.js';
export interface Bounds {x:number;y:number;width:number;height:number}
export interface StageNavigation {links:[string,string][];obstacles?:Bounds[];gates?:{from:string;to:string;object:string}[]}
export interface BackgroundPerformer {id:string;activity:'read'|'write'|'wait';x:number;y:number;scale:number;depth:number;facing?:1|-1;palette?:'sage'|'slate'|'ochre'}
export interface WindowPool extends Bounds {side:'left'|'right'}
export interface StageAtmosphere {lighting:string;extras?:BackgroundPerformer[];windowLight?:WindowPool;ambient?:(Bounds & {recipe:'window-light'|'rain-pane'|'steam'})[]}
export const LIGHTING_PRESETS:Record<string,{name:string;light:string;shade:string;direction:number;strength:number;field?:'lamp'|'horizon'|'sky'}>;
export const EXTRA_REHEARSALS:Record<'reading'|'writing'|'pair',BackgroundPerformer[]>;
export function windowExposure(pool:WindowPool|undefined,mark:{x:number;y:number}|undefined):number;
export const AMBIENT_RECIPES:string[];
export function crossesObstacle(a:StageMark,b:StageMark,r:Bounds):boolean;
export function worldErrors(set:StageSet):string[];
export function walkRoute(set:StageSet,from:string,to:string,occupied?:StageMark[],objects?:Record<string,{state:string}>):string[];
export function planTravel(points:StageMark[],width:number,height:number):{distanceMs:number;duration:number;bends:number[];sample(progress:number):StageMark & {dx:number;dy:number;segment:number}};
