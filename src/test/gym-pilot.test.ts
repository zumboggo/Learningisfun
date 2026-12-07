import {describe,it,expect} from 'vitest';
import {choosePilot,emptyPilot,pilotCard,pilotEvidence,pilotKey,readPilot,recordPilot,type PilotItem,type PilotAttempt} from '@/lib/gym-pilot';
const item:PilotItem={id:'camera',track:'rhetoric-exigence',kind:'rhetoric',skill:'Exigence',standard:'1.A',variant:'camera',prompt:'Why now?',anchor:'Criticism.',hint:'Trigger.',criteria:['Finds trigger']};
const attempt=(id='one',at='2026-12-04T01:00:00Z'):Omit<PilotAttempt,'track'|'variant'|'itemId'>=>({id,at,answer:'The criticism.',rating:3,feedback:{verdict:'demonstrated',feedback:'Specific trigger.',criteria:[]},assessor:'ai',supported:false});
describe('isolated Gym scheduling',()=>{
 it('persists real FSRS and makes duplicate saves idempotent',()=>{const s=recordPilot(emptyPilot(),item,attempt());expect(pilotCard(s.cards[item.track]).reps).toBe(1);expect(recordPilot(s,item,attempt())).toBe(s);expect(readPilot(JSON.stringify(s))).toEqual(s);expect(pilotKey('a','b')).not.toEqual(pilotKey('a','c'));expect(pilotKey('a','b')).not.toEqual(pilotKey('c','b'));});
 it('does not advance supported, uncertain, or unsuccessful work as easy successes',()=>{for(const a of [{...attempt(),supported:true,rating:4},{...attempt(),feedback:{...attempt().feedback,verdict:'uncertain' as const},rating:4},{...attempt(),feedback:{...attempt().feedback,verdict:'needs-practice' as const},rating:4}]){const s=recordPilot(emptyPilot(),item,a);expect(s.attempts[0].rating).toBeLessThan(3);expect(pilotEvidence(s,item.track).days).toBe(0);}});
 it('requires three distinct days and multiple examples for a rhetorical milestone',()=>{let s=emptyPilot();for(let i=0;i<4;i++)s=recordPilot(s,item,attempt(String(i)));expect(pilotEvidence(s,item.track).days).toBe(1);expect(pilotEvidence(s,item.track).milestone).toBe(false);s=recordPilot(s,{...item,id:'cart',variant:'cart'},attempt('five','2026-12-05T01:00:00Z'));s=recordPilot(s,item,attempt('six','2026-12-06T01:00:00Z'));expect(pilotEvidence(s,item.track).milestone).toBe(true);});
 it('excludes teacher self-review from independent evidence',()=>{const s=recordPilot(emptyPilot(),item,{...attempt(),assessor:'teacher'});expect(pilotEvidence(s,item.track).days).toBe(0);});
 it('rotates examples when due and pauses instead of immediately repeating',()=>{const s=recordPilot(emptyPilot(),item,attempt()),bank=[item,{...item,id:'cart',variant:'cart'}];expect(choosePilot(bank,s,new Date('2026-12-04T01:00:01Z'))).toBeNull();expect(choosePilot(bank,s,new Date('2026-12-05T01:00:00Z'))?.item.id).toBe('cart');expect(choosePilot(bank,s,new Date('2026-12-05T01:00:00Z'),[item.track])).toBeNull();});
 it('preserves unreadable data rather than silently replacing it',()=>{expect(()=>readPilot('{oops')).toThrow();expect(()=>readPilot('{"version":2}')).toThrow();});
});
it('unlocks distinctions only after their component skills have been demonstrated',()=>{const distinction={...item,id:'distinction',track:'rhetoric-context-versus-exigence'};expect(choosePilot([distinction],emptyPilot())).toBeNull();let s=recordPilot(emptyPilot(),item,attempt());s=recordPilot(s,{...item,track:'rhetoric-context'},attempt('context'));expect(choosePilot([distinction],s)?.item.id).toBe('distinction');});

it('rotates through more than two sources and avoids recently used sources across skills',()=>{
 const bank=['camera','cart','park','ikea'].map(variant=>({...item,id:variant,variant}));let s=emptyPilot();
 for(const [n,variant] of ['camera','cart'].entries())s=recordPilot(s,bank.find(i=>i.variant===variant)!,attempt(String(n),'2026-12-0'+(n+1)+'T01:00:00Z'));
 expect(choosePilot(bank,s,new Date('2027-01-01'))?.item.variant).toBe('park');
 s=recordPilot(s,{...item,id:'park-audience',track:'rhetoric-audience',variant:'park'},attempt('audience','2026-12-04T01:00:00Z'));
 expect(choosePilot(bank,s,new Date('2027-01-01'))?.item.variant).toBe('ikea');
});

it('keeps successful skills in the deck with increasingly spaced FSRS reviews',()=>{
 let s=emptyPilot(),now=new Date('2026-12-07T01:00:00Z');const intervals:number[]=[];
 for(let n=0;n<7;n++){s=recordPilot(s,item,{...attempt('review-'+n,now.toISOString()),rating:4});const card=pilotCard(s.cards[item.track]);intervals.push(card.scheduled_days);expect(choosePilot([item],s,new Date(now.getTime()+1000))).toBeNull();now=card.due;expect(choosePilot([item],s,now)?.item.track).toBe(item.track);}
 expect(intervals.at(-1)).toBeGreaterThan(intervals[0]);expect(intervals.at(-1)).toBeGreaterThan(30);
});
it('always schedules unsuccessful supported work Again',()=>{const s=recordPilot(emptyPilot(),item,{...attempt(),supported:true,rating:4,feedback:{...attempt().feedback,verdict:'needs-practice'}});expect(s.attempts[0].rating).toBe(1);});
it('rotates new work across areas and honors a filtered area without disturbing other cards',()=>{
 const bank=[{...item,id:'read',track:'read',area:'reading'},{...item,id:'read2',track:'read2',area:'reading'},{...item,id:'write',track:'write',area:'clarity'}];
 const s=recordPilot(emptyPilot(),bank[0],attempt());
 expect(choosePilot(bank,s,new Date('2026-12-04T01:00:01Z'))?.item.area).toBe('clarity');
 expect(choosePilot(bank.filter(i=>i.area==='reading'),s,new Date('2026-12-04T01:00:01Z'))?.item.id).toBe('read2');
 expect(Object.keys(s.cards)).toEqual(['read']);
});
it('retains milestones when older answers are archived',()=>{const s=emptyPilot();s.evidence={[item.track]:{days:['2026-12-01','2026-12-02','2026-12-03'],variants:['camera','cart']}};expect(pilotEvidence(s,item.track).milestone).toBe(true);});

it('starts with accessible word choice while respecting focus and existing due reviews',async()=>{
 const {writingBank}=await import('../../functions/learning-content/src/gym-writing.js');
 const bank=[item,...writingBank];
 expect(choosePilot(bank,emptyPilot())?.item.id).toBe('writing-21-use-v1-1');
 expect(choosePilot(bank.filter(i=>i.kind==='rhetoric'),emptyPilot())?.item.id).toBe(item.id);
 const existing=recordPilot(emptyPilot(),item,attempt());
 expect(choosePilot(bank,existing,new Date('2027-01-01'))?.item.id).toBe(item.id);
});
