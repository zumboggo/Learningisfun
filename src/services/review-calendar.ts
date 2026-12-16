import { db } from '@/db/schema';
import type { StudentCardState } from '@/types';

export const EVERY_DAY = 127;
export const WEEKDAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
export const frequencyPresets = [2, 18, 42, 54, 62, 126, EVERY_DAY];

export function isStudyDay(mask: number, date: Date) {
  return Boolean(mask & (1 << date.getDay()));
}

export function startOfDay(time: number) {
  const date = new Date(time);
  date.setHours(0,0,0,0);
  return date.getTime();
}

export function nextStudyDay(time: number, mask: number) {
  const date = new Date(startOfDay(time));
  const days = Number.isInteger(mask) && mask>0 && mask<=EVERY_DAY ? mask : EVERY_DAY;
  while (!isStudyDay(days, date)) date.setDate(date.getDate()+1);
  return date.getTime();
}

// Long intervals become available at the start of the designated study day.
// FSRS keeps its actual timestamps for retention and subsequent ratings.
export function reviewTime(state: StudentCardState, mask: number) {
  const time = Date.parse(state.dueDate);
  if (!Number.isFinite(time)) return 0;
  if ((state.status === 'learning' || state.status === 'relearning') &&
      (isStudyDay(mask,new Date(time)) || startOfDay(time) === startOfDay(Date.parse(state.lastReviewAt)))) return time;
  return nextStudyDay(time,mask);
}

export function reviewDaysLabel(mask: number) {
  return mask === EVERY_DAY ? 'Every day' : [1,2,3,4,5,6,0].filter(i => mask & (1<<i)).map(i => WEEKDAYS[i]).join(', ');
}

export async function loadReviewCalendar(userId: string) {
  const [user, memberships] = await Promise.all([
    db.users.get(userId), db.class_members.where('userId').equals(userId).toArray(),
  ]);
  const ids = memberships.map(m => m.classId);
  const classes = await db.classes.bulkGet(ids);
  const byClass = new Map(classes.flatMap(c => c ? [[c.$id,c.reviewDays || EVERY_DAY] as const] : []));
  const byDeck = new Map<string,number>();
  const assignments = await db.deck_assignments.where('classId').anyOf(ids).toArray();
  for (const a of assignments) byDeck.set(a.deckId,(byDeck.get(a.deckId) || 0) | (byClass.get(a.classId) || EVERY_DAY));
  const personalDays=user?.reviewDays || [...byClass.values()].reduce((mask,days)=>mask|days,0) || EVERY_DAY;
  return Object.assign((deckId:string)=>user?.reviewDays || byDeck.get(deckId) || EVERY_DAY,{personalDays});
}

export async function reviewForecast(userId:string, deckIds:string[], selected?:Set<string>) {
  const [calendar,notes,cards,states]=await Promise.all([
    loadReviewCalendar(userId),
    db.student_deck_notes.where('userId').equals(userId).toArray(),
    db.flashcard_cards.where('deckId').anyOf(deckIds).toArray(),
    db.student_card_state.where('userId').equals(userId).toArray(),
  ]);
  const now=Date.now(), today=startOfDay(now);
  const eligible=new Set(cards.filter(c=>!selected || selected.has(c.$id)).map(c=>c.$id));
  const buried=new Map<string,number>();
  for(const note of notes){
    if(note.suspended)eligible.delete(note.cardId);
    const until=Date.parse(note.buriedUntil||'');
    if(until>now)buried.set(note.cardId,until);
  }
  const mask=deckIds.reduce((days,id)=>days|calendar(id),0) || EVERY_DAY;
  const week=Array.from({length:7},(_,i)=>{const d=new Date(today);d.setDate(d.getDate()+i);return {time:d.getTime(),count:0,planned:isStudyDay(mask,d)}});
  const counts=new Map(week.map(d=>[d.time,d]));
  let due=0, overdue=0, next=Infinity;
  for(const state of states) {
    if(!eligible.has(state.cardId))continue;
    const time=Math.max(reviewTime(state,calendar(state.deckId)),buried.get(state.cardId)||0);
    const day=counts.get(startOfDay(time));if(day)day.count++;
    if(time<=now) {due++;if(time<today)overdue++;}
    else next=Math.min(next,time);
  }
  return {due,overdue,next,mask,week};
}
