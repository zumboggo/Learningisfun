export type XY=[number,number];
export type ContainerAction='indicate'|'take'|'open'|'sip'|'set-down';
export interface VesselState {open:boolean;held:boolean}
export interface ContainerCue {actor:string;object:string;action:ContainerAction;from:VesselState;line:number}
export interface ArmArt {shoulder:XY;elbow:XY;wrist:XY;upper:string;lower:string;originalHand:string;elbowSign:number}
export interface ContainerArt {id:string;home:XY;lidHome:XY;nearRest:XY;farRest:XY;sip:XY;height:number;width:number}
export interface IllustrationDrawing {restraint?:{bands:number;cord:boolean};expression:string;width:number;height:number;torso:string;head:string;pivot:XY;near:ArmArt;far:ArmArt;cutTether:string;repairs:{path:string;color:string}[];eyes:{at:XY;path:string;size:number}[];mouth:XY;mouthWidth:number;anchors:Record<string,[number,number,number,number]>;palette:Record<string,string>;desk:{left:number;right:number;back:number;front:number;wood:string;rim:string;shadow:string};container:ContainerArt}
export const CONTAINER_ACTIONS:ContainerAction[];
export const CONTAINER_DURATIONS:Record<ContainerAction,number>;
export function containerError(action:ContainerAction,prior:VesselState):string|null;
export function illustrationError(rig:unknown):string|null;
export function containerEnd(action:ContainerAction,prior?:VesselState):VesselState;
export interface DrawnHand {pin:XY;angle:number;curl:number;index:number}
export function sampleContainer(c:ContainerArt,prior:VesselState,action?:ContainerAction,ms?:number):{jar:XY;lid:XY;tip:number;twist:number;lidTilt:number;open:boolean;grip:number;indicating:number;drink:number;lidGrip:number;phase:string;t:number;near:DrawnHand;far:DrawnHand};
export function solveIllustratedArm(a:ArmArt,pin:XY,angle:number,palmLength:number,shoulderShift?:XY):{A:XY;B:XY;C:XY;pin:XY;upper:number;lower:number;error:number};
