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
export const {choosePilot, pilotReviewDate, solvedPilotItem} = shared;
export const recordPilot:(state:PilotState,item:PilotItem,attempt:Omit<PilotAttempt,'track'|'variant'|'itemId'>)=>PilotState=shared.recordPilot;
export const pilotEvidence:(state:PilotState,track:string)=>{days:number;variants:number;milestone:boolean;status:string;card:Card|null;attempts:PilotAttempt[]}=shared.pilotEvidence;

export const ratingNames = ['Unrated', 'Again', 'Hard', 'Good', 'Easy'] as const;

// The existing AI assesses correctness. Use observed help and prior independent
// recall to choose spacing without asking the model to guess the learner's effort.
export function suggestedPilotRating(state:PilotState, item:PilotItem, draft:NonNullable<PilotState['draft']>, now = new Date()) {
  if (draft.assessor !== 'ai' || !draft.feedback || draft.feedback.verdict === 'uncertain') return null;
  if (draft.feedback.verdict === 'needs-practice') return 1;
  if (draft.supported) return 2;
  const today = now.toLocaleDateString('en-CA', {timeZone:'Asia/Shanghai'});
  const last = state.attempts.findLast(a => a.track === item.track);
  const recalledBefore = last
    ? last.assessor === 'ai' && last.rating >= 3 && !last.supported && last.feedback.verdict === 'demonstrated'
      && new Date(last.at).toLocaleDateString('en-CA', {timeZone:'Asia/Shanghai'}) !== today
    : state.evidence?.[item.track]?.days.some(day => day !== today);
  return recalledBefore ? 4 : 3;
}
