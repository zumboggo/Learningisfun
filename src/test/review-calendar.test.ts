import 'fake-indexeddb/auto';
import {afterEach,expect,it,vi} from 'vitest';
import {db} from '@/db/schema';
import {loadReviewCalendar,reviewTime,reviewForecast} from '@/services/review-calendar';
import {buildFlashcardQueue,reviewCard,undoLastCardReview} from '@/services/flashcard.service';
import type {Class,ClassMember,DeckAssignment,FlashcardCard,StudentCardState,User} from '@/types';
vi.mock('@/services/flashcard-cache',()=>({ensureDeckCards:vi.fn()}));
const at=(day:number,hour=0)=>new Date(2026,11,day,hour);
const state=(id:string,day:number)=>({$id:'u_'+id,cardId:id,deckId:'d',userId:'u',status:'review',dueDate:at(day,17).toISOString(),lastReviewAt:at(1).toISOString()} as StudentCardState);

afterEach(()=>vi.restoreAllMocks());

it('moves a Tuesday due date to Thursday and keeps it owed the following week',async()=>{
  const mask=(1<<1)|(1<<4);
  await db.classes.put({$id:'c',reviewDays:mask} as Class);
  await db.class_members.put({$id:'m',userId:'u',classId:'c',role:'student'} as ClassMember);
  await db.deck_assignments.put({$id:'a',classId:'c',deckId:'d'} as DeckAssignment);
  const calendar=await loadReviewCalendar('u');
  expect(calendar('d')).toBe(mask);
  expect(calendar('personal')).toBe(127);
  expect(reviewTime(state('early',15),mask)).toBe(at(17).getTime());
  const step={...state('step',14),status:'learning' as const,lastReviewAt:at(14,16).toISOString()};
  expect(reviewTime(step,mask)).toBe(at(14,17).getTime());
  await db.flashcard_cards.bulkPut(['early','later','new'].map(($id,i)=>({$id,deckId:'d',sortOrder:i}) as FlashcardCard));
  await db.student_card_state.bulkPut([state('early',15),state('later',18)]);
  const clock=vi.spyOn(Date,'now').mockReturnValue(at(16,10).getTime());
  expect(await buildFlashcardQueue('u','d')).toHaveLength(0);
  clock.mockReturnValue(at(21,10).getTime());
  expect((await buildFlashcardQueue('u','d','mixed',1)).map(c=>c.$id)).toEqual(['early']);
  expect(await reviewForecast('u',['d'])).toMatchObject({due:2,overdue:1});
  await db.users.put({$id:'u',reviewDays:42} as User);
  expect((await loadReviewCalendar('u'))('d')).toBe(42);
  await db.users.update('u',{reviewDays:0});
  expect((await loadReviewCalendar('u'))('d')).toBe(mask);
});

it('reopening a set cannot renew its new allowance and undo restores the slot',async()=>{
  const user='p',deck='p';
  await db.app_metadata.put({key:'deckStudySettings:p:p',value:'{"newLimit":1}'});
  await db.flashcard_cards.bulkPut(['p1','p2'].map(($id,i)=>({$id,deckId:deck,sortOrder:i}) as FlashcardCard));
  const first=await buildFlashcardQueue(user,deck);
  await reviewCard(user,first[0].$id,deck,'easy',{reviewId:'review-p1'});
  expect(await buildFlashcardQueue(user,deck)).toHaveLength(0);
  await undoLastCardReview(user,first[0].$id,'review-p1');
  expect(await buildFlashcardQueue(user,deck)).toHaveLength(1);
});

it('forecasts selected, eligible cards through the week and keeps earlier work separate',async()=>{
  vi.spyOn(Date,'now').mockReturnValue(at(16,12).getTime());
  await db.users.put({$id:'forecast-u',reviewDays:18} as User);
  const make=(id:string,day:number)=>({...state('fc-'+id,day),$id:'forecast-'+id,deckId:'fc-deck',userId:'forecast-u'});
  const states=[make('overdue',12),make('thursday',15),make('buried',12),make('suspended',15),make('omitted',15)];
  await db.flashcard_cards.bulkPut(states.map(s=>({$id:s.cardId,deckId:s.deckId}) as FlashcardCard));
  await db.student_card_state.bulkPut(states);
  for(const name of ['buried','suspended'])await db.student_deck_notes.put({$id:'forecast-'+name,userId:'forecast-u',cardId:'fc-'+name,personalNote:'',personalExample:'',suspended:name==='suspended',buriedUntil:name==='buried'?at(18).toISOString():null});
  const result=await reviewForecast('forecast-u',['fc-deck'],new Set(states.slice(0,4).map(s=>s.cardId)));
  expect(result.overdue).toBe(1);expect(result.week.map(d=>d.count)).toEqual([0,1,1,0,0,0,0]);
  expect(result.week.map(d=>d.planned)).toEqual([false,true,false,false,false,true,false]);
  expect((await db.student_card_state.get('forecast-thursday'))!.dueDate).toBe(states[1].dueDate);
});

it('keeps scheduled recalls and new allowances accurate through a missed day, an interruption and a longer break',async()=>{
  vi.useFakeTimers({toFake:['Date']});
  try {
    const owner='journey-owner',deck='journey',first='journey-1';
    vi.setSystemTime(at(14,10)); // Monday
    await db.users.put({$id:owner,reviewDays:(1<<1)|(1<<4)} as User);
    await db.app_metadata.put({key:'deckStudySettings:'+owner+':'+deck,value:'{"newLimit":1}'});
    await db.flashcard_cards.bulkPut([first,'journey-2','journey-3'].map(($id,sortOrder)=>({$id,deckId:deck,sortOrder}) as FlashcardCard));
    expect((await buildFlashcardQueue(owner,deck,'new')).map(c=>c.$id)).toEqual([first]);
    const deliberate=await reviewCard(owner,first,deck,'easy',{reviewId:'journey-first'});
    expect(await buildFlashcardQueue(owner,deck,'new')).toHaveLength(0);
    vi.setSystemTime(at(15,10)); // Tuesday permits unlimited practice
    expect(await buildFlashcardQueue(owner,deck,'new')).toHaveLength(0);
    expect(await buildFlashcardQueue(owner,deck,'all')).toHaveLength(3);
    expect(await db.student_card_state.get(deliberate.$id)).toEqual(deliberate);
    vi.setSystemTime(at(28,10)); // two weeks later; multiple study days missed
    expect((await buildFlashcardQueue(owner,deck,'mixed')).map(c=>c.$id)).toEqual([first]);
    expect((await buildFlashcardQueue(owner,deck,'new')).map(c=>c.$id)).toEqual(['journey-2']);
    await reviewCard(owner,first,deck,'hard',{reviewId:'journey-return'});
    await reviewCard(owner,first,deck,'hard',{reviewId:'journey-return'});
    expect(await db.flashcard_review_events.where('userId').equals(owner).count()).toBe(2);
    expect((await db.student_card_state.get(deliberate.$id))?.reviewCount).toBe(2);
  } finally {vi.useRealTimers()}
});
