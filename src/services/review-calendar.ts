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
  return (deckId: string) => user?.reviewDays || byDeck.get(deckId) || EVERY_DAY;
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
  for (const note of notes) if(note.suspended || Date.parse(note.buriedUntil || '')>now) eligible.delete(note.cardId);
  let due=0, overdue=0, next=Infinity;
  for(const state of states) {
    if(!eligible.has(state.cardId))continue;
    const time=reviewTime(state,calendar(state.deckId));
    if(time<=now) {due++;if(time<today)overdue++;}
    else next=Math.min(next,time);
  }
  const mask=deckIds.reduce((days,id)=>days|calendar(id),0) || EVERY_DAY;
  return {due,overdue,next,mask};
}
