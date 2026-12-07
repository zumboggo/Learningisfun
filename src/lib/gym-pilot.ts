import type {Card} from 'ts-fsrs';
import * as shared from '../../functions/learning-content/src/gym-scheduling.js';
export {gymAreas,gymArea} from '../../functions/learning-content/src/gym-writing.js';
export interface PilotItem {id:string;track:string;kind:string;skill:string;standard:string;variant:string;prompt:string;anchor:string;hint:string;criteria:string[];area?:string;demand?:string;version?:number;source?:{title?:string;format?:string;reviewedOn?:string;text:string;context:string;url:string;label:string}}
export interface PilotFeedback {needsReview?:boolean;verdict:'demonstrated'|'needs-practice'|'uncertain';feedback:string;criteria:{result:string;evidence:string}[]}
export interface PilotAttempt {id:string;itemId:string;track:string;variant:string;at:string;answer:string;rating:number;feedback:PilotFeedback;assessor:'ai'|'teacher';supported:boolean}
export interface PilotState {version:1;parkedDrafts?:Record<string,NonNullable<PilotState['draft']>>;evidence?:Record<string,{days:string[];variants:string[]}>;cards:Record<string,string>;attempts:PilotAttempt[];draft?:{responseKey?:string;itemId:string;answer:string;supported:boolean;requestId:string;feedback?:PilotFeedback;assessor?:'ai'|'teacher'}}

export const emptyPilot:()=>PilotState=shared.emptyPilot;
export const pilotKey:(userId:string,classId:string)=>string=shared.pilotKey;
export const pilotCard:(json:string)=>Card=shared.pilotCard;
export const readPilot:(json?:string)=>PilotState=shared.readPilot;
export const choosePilot:(bank:PilotItem[],state:PilotState,now?:Date,recent?:string[])=>{item:PilotItem;reason:string}|null=shared.choosePilot;
export const recordPilot:(state:PilotState,item:PilotItem,attempt:Omit<PilotAttempt,'track'|'variant'|'itemId'>)=>PilotState=shared.recordPilot;
export const pilotEvidence:(state:PilotState,track:string)=>{days:number;variants:number;milestone:boolean;status:string;card:Card|null;attempts:PilotAttempt[]}=shared.pilotEvidence;
