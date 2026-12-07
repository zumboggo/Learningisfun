import type {Card} from 'ts-fsrs';
import type {PilotState,PilotItem,PilotAttempt} from '../../../src/lib/gym-pilot';
export function emptyPilot():PilotState;
export function pilotKey(userId:string,classId:string):string;
export function pilotCard(json:string):Card;
export function readPilot(json?:string):PilotState;
export function choosePilot(bank:PilotItem[],state:PilotState,now?:Date,recent?:string[]):{item:PilotItem;reason:string}|null;
export function recordPilot(state:PilotState,item:PilotItem,attempt:Omit<PilotAttempt,'track'|'variant'|'itemId'>):PilotState;
export function pilotEvidence(state:PilotState,track:string):{days:number;variants:number;milestone:boolean;status:string;card:Card|null;attempts:PilotAttempt[]};
