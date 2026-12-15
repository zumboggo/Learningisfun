export type AnimalAction='notice'|'brace'|'dodge'|'settle'|'discard'|'lift'|'handle';
export type AnimalPhase='free'|'alert'|'braced'|'startled'|'boxed'|'carried'|'at-door';
export interface CompanionState {actor:string;animal:string;phase:AnimalPhase;discarded:boolean}
export interface AnimalStation {animal:string;exit:string;bin:string;handle:string}
export interface AnimalCue {actor:string;animal:string;object:string;action:AnimalAction;line:number;from:AnimalPhase;wasDiscarded?:boolean}
interface Point{x:number;y:number}
interface Arm {upper:number;forearm:number;gap:number;actual:Point}
export interface CatFrame extends Point{tilt:number;squash:number;swat:number;sit:number;ears:number;head:number;tail:number;turn:number;mouth:number;look:number;paws:Record<string,Point>}
export interface AnimalFrame {t:number;hip:number;drop:number;tilt:number;head:number;leftArm:Arm;rightArm:Arm;leftContact:number;rightContact:number;lockLeft:number;lockRight:number;cat:CatFrame;carrier:Point&{gate:number;lift:number};contained:boolean;tin:Point&{spin:number;visible:boolean};tinPicked:boolean;door:number;handle:Point;steady:boolean;low:boolean;lookY:number;recoil:number;lift:number;gate:number;picked:boolean}
export const ANIMAL_DURATIONS:Record<AnimalAction,number>;
export const ANIMAL_END:Record<AnimalAction,AnimalPhase>;
export const carrierReachPoint:Point;
export function animalError(action:AnimalAction,phase:AnimalPhase):string|null;
export function catRigError(rig:unknown):string|null;
export function carrierError(set:unknown,object:unknown):string|null;
export function sampleAnimal(options?:{action?:AnimalAction;phase?:AnimalPhase;ms?:number;discarded?:boolean}):AnimalFrame;
