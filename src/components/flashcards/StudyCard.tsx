import { useLayoutEffect, useRef, useState } from 'react';
import { Markdown } from '../common/Markdown';
import { useSwipeCard, type SwipeDir } from '@/hooks/useSwipeCard';
import type { FlashcardCard, ReviewRating } from '@/types';
import './study.css';
import "./themes.css";

export const ratingControls = [
  {rating:'again', direction:'left', label:'Again', arrow:'←'},
  {rating:'hard', direction:'up', label:'Hard', arrow:'↑'},
  {rating:'good', direction:'right', label:'Good', arrow:'→'},
  {rating:'easy', direction:'down', label:'Easy', arrow:'↓'},
] as const;

type Props = {
  content?:React.ReactNode; tools?:React.ReactNode; promptLength?:number; memoryAid?:string; timer?:React.ReactNode; sensitivity?:number; card: FlashcardCard; next?: FlashcardCard; title: string; position: string; mastery: string;
  revealed: boolean; leaving: ReviewRating | null; disabled: boolean; browse: boolean;
  onReveal: () => void; onRate: (rating: ReviewRating) => void; onBrowse: () => void;
};
export function StudyCard({content,tools,promptLength,memoryAid,timer,sensitivity=48,card,next,title,position,mastery,revealed,leaving,disabled,browse,onReveal,onRate,onBrowse}: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [scrollable,setScrollable] = useState(false);
  const swipe = useSwipeCard(revealed && !disabled && !browse, (dir:SwipeDir) => {
    const control = ratingControls.find(item => item.direction === dir);
    if (control) onRate(control.rating);
  },sensitivity);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.scrollTop = 0;
    const measure = () => setScrollable(el.scrollHeight > el.clientHeight + 2);
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    if (el.firstElementChild) observer?.observe(el.firstElementChild);
    el.addEventListener('load',measure,true);
    return () => {observer?.disconnect();el.removeEventListener('load',measure,true);};
  },[card.$id,revealed]);
  const front = card.frontMarkdown || card.front;
  const level = ['New','Learning','Familiar','Known'].indexOf(mastery);
  return <div className="book-stack" data-leaving={leaving || undefined}>
    <div className="book-under" aria-hidden="true"><span>{next?.front}</span></div>
    <div ref={swipe.cardRef} className="book-drag" {...swipe.handlers}>
      <article className="study-paper" data-back={revealed} onClick={event=>{
        if (!revealed && !disabled && !(event.target as Element).closest('a,button,[data-map],[data-scrollable=true]')) onReveal();
      }}>
        <div className="book-folio"><span>{title}</span><span>{position}</span></div>
        <div ref={box} data-scrollable={scrollable} tabIndex={scrollable ? 0 : undefined} className="book-reading">
          <div key={revealed?'answer':'prompt'} className={revealed?'book-answer':'book-prompt'} data-long={(promptLength??front.length)>32}>
            {content??<><Markdown content={front} className={revealed?'book-reminder':''}/>
            {revealed && <><Markdown content={card.backMarkdown || card.back}/>{memoryAid && <p className="book-hint"><strong>My memory aid</strong> {memoryAid}</p>}{card.hint && <p className="book-hint"><strong>Hint</strong> {card.hint}</p>}</>}</>}
          </div>
        </div>
        {tools}
        {!revealed ? <button type="button" className="book-reveal" onClick={onReveal}>Reveal answer</button> :
          browse ? <button className="book-reveal" onClick={onBrowse}>Next card</button> :
          mastery && <div className="book-mastery"><span aria-hidden="true">{[0,1,2].map(n=><i key={n} data-filled={n<level}/>)}</span>{mastery}</div>}
      {timer}</article>
      <div className="book-cues" aria-hidden="true">{ratingControls.map(item=><span key={item.rating} data-cue={item.direction}>{item.arrow} {item.label}</span>)}</div>
    </div>
  </div>;
}
