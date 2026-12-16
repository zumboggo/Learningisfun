import {afterEach, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render} from '@testing-library/react';
import {StudyCard} from '@/components/flashcards/StudyCard';
import {SwipeMotion} from '@/hooks/swipeMotion';
import type {FlashcardCard} from '@/types';

afterEach(cleanup);

it('distinguishes short flicks from held drags and follows the dominant axis', () => {
  const drag = () => new SwipeMotion({x:0,y:0,time:0});
  expect(drag().read(-25,4,30,48)).toMatchObject({direction:'left',committed:true});
  expect(drag().read(4,25,30,48)).toMatchObject({direction:'down',committed:true});
  expect(drag().read(25,4,150,48).committed).toBe(false);
  const held = drag();
  held.read(0,-25,20,48);
  expect(held.read(0,-25,180,48).committed).toBe(false);
  expect(drag().read(52,8,300,48)).toMatchObject({direction:'right',committed:true});
});

it('a cancelled or interrupted gesture cannot rate the revealed card on a late release', () => {
  const rate = vi.fn();
  const card = {$id:'a',deckId:'d',front:'Anaphora',back:'Repetition'} as FlashcardCard;
  const {container} = render(<StudyCard card={card} title="Scheduled review" position="" mastery="New"
    revealed leaving={null} disabled={false} browse={false} onReveal={()=>{}} onRate={rate} onBrowse={()=>{}}/>);
  const paper = container.querySelector('.book-drag')!;
  const point = {isPrimary:true,pointerId:4,button:0,clientX:10,clientY:10};
  const release = () => fireEvent.pointerUp(paper,{...point,clientX:90});
  for (const cancel of [()=>fireEvent.pointerCancel(paper,point),()=>fireEvent(window,new Event('blur'))]) {
    fireEvent.pointerDown(paper,point);
    fireEvent.pointerMove(paper,{...point,clientX:70});
    cancel();
    release();
  }
  expect(rate).not.toHaveBeenCalled();
  fireEvent.pointerDown(paper,point);
  release();
  release();
  expect(rate.mock.calls).toEqual([['good']]);
});
