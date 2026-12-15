import type {StoryPackage} from './story-engine.js';
import type {Intensity} from './facial-performance.js';

type Sequence='suppressed-reaction'|'delayed-realization'|'significant-object'|'almost-spoken'|'anticipation-release'|'deadpan'|'connection';
type Framing='hold'|'two'|'listener'|'insert'|'return';
type Signal='eyes'|'mouth'|'hand'|'posture'|'pair'|'object'|'stillness';
type Timing='anticipate'|'during'|'after';
type Confidence='supported'|'possible'|'uncertain';
type Relation='contradiction'|'correction'|'disclosure'|'salience'|'omission'|'anticlimax'|'understatement'|'solidarity';
type Evidence=Partial<Record<'spoken'|'thought'|'behavior'|'wants'|'knows'|'expects'|'outcome'|'unspoken'|'shift',string>>;
export interface ConversationBeat extends Evidence {
 at:string|number;actor?:string;listener?:string;focus?:'actor'|'listener';sequence?:Sequence;relation?:Relation;
 signal?:Signal;object?:string;performance?:string;framing?:Framing;timing?:Timing;duration?:number;intensity?:Intensity;confidence?:Confidence;
}
export interface ConversationPlan {roles?:Record<string,string>;conversation?:{beats?:ConversationBeat[]}}
export const CONVERSATION_SEQUENCES:Record<Sequence,{subject:'actor'|'listener';face:string;framing:Framing;timing:Timing;reason:string}>;
export interface ConversationDecision {
 line:number;text:string;previous:number|null;sequence:Sequence|null;basis:'author reading'|'script alone';
 confidence:Confidence;evidence:Evidence;reason:string;cues:string[];actor?:string;listener?:string;reacting?:string;
 signal?:Signal;composition?:string;performance?:string;timing?:Timing;delayMs?:number;framing?:Framing;
}
export function directConversation(pack:StoryPackage,plan?:ConversationPlan):{basic:string;automatic:string;refined:string;report:{
 version:number;sourceBeats:number;authoredBeats:number;generatedDirections:number;decisions:ConversationDecision[];warnings:{line:number;message:string}[]
}};
