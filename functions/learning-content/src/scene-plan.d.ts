import type {StoryPackage} from './story-engine.js';
import type {Intensity} from './facial-performance.js';

export const CHOREOGRAPHY:Record<string,{face:string;gaze?:string;listener?:string;shot?:string;reason:string}>;
export interface PlanEvent {at:string|number;actor?:string;partner?:string;intent?:string;action?:string;object?:string;mark?:string;hand?:'left'|'right';intensity?:Intensity;shot?:string;turn?:boolean}
export interface ScenePlan {version?:1|2;title?:string;purpose?:string;roles?:Record<string,string>;positions?:Record<string,string>;location?:string;beats?:{actor:string;text:string}[];events?:PlanEvent[];refinements?:Record<string,string[]>}
export interface DirectionReport {
 version:number;purpose:string;sourceBeats:number;events:number;generatedDirections:number;correctedBeats:number;
 turningPoint:{line:number;text:string;intent:string;basis:string}|null;
 decisions:{line:number;text:string;actor:string;partner?:string;intent:string;basis:string;reason:string;cues:string[]}[];
 corrections:{line:number;before:string[];after:string[]}[];warnings:{line:number;message:string;omitted?:string[]}[];
}
export interface Cuts {basic:string;automatic:string;refined:string;report:DirectionReport}
export function directScene(pack:StoryPackage,plan?:ScenePlan):Cuts;
export function prepareScene(assets:StoryPackage['assets'],plan:ScenePlan):Cuts & {pack:StoryPackage;location:string;positions:Record<string,string>};
