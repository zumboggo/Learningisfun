export type Intensity='normal'|'strong'|'subtle';
export type FacialDirection={intention:string;intensity:Intensity};
export type FacePose=Record<'left'|'right'|'lids'|'look'|'lift'|'smile'|'open'|'asym'|'cheek'|'tilt'|'chin'|'lean',number>;
export interface PhysicalProfile {label:string;tempo:number;amplitude:number;brow:number;lean:number;asymmetry:number;voice:number;gesture:number;posture:number;listener:string}
export const FACE_REST:FacePose;
export const PERFORMANCE_PROFILES:Record<'neutral'|'kevin'|'mei'|'hepting',PhysicalProfile>;
export const INTENTIONS:Record<string,{label:string;category:string;description:string;stages:{at:number;thought:string;pose:Partial<FacePose>}[]}>;
export function actingDirection(actor:string,intention:string,intensity?:Intensity):string;
export function actingAt(lines:string[],node?:{line?:number;type?:string}):Record<string,FacialDirection>;
export function sampleIntention(cue:FacialDirection|undefined,elapsed:number,profile?:PhysicalProfile):FacePose;
export function suggestListening(emotion:string|undefined,profile?:PhysicalProfile):FacialDirection|undefined;
