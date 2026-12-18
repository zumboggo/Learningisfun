import { useId, useMemo, useState } from 'react';
import type { Block } from './model';
import { noteDay } from './model';
import { attachment } from './attachments';
import { pageRef } from './pages';
import { ReadText, type ReaderActions } from './WritingTools';
import { earlierDays } from './memories';
import './on-this-day.css';

const calendar = new Intl.DateTimeFormat('en-GB', { weekday:'long', day:'numeric', month:'long', year:'numeric', timeZone:'UTC' });
function Memory({ day, entries, actions, open }: {
  day:string; entries:Block[]; actions:ReaderActions; open:(day:string)=>void;
}) {
  const [limit,setLimit] = useState(0);
  // Keep the first look short even for multi-page journals. Expand in place
  // without switching dates, starting a draft or checking off a historical task.
  const lead = entries.find(b => b.style !== 'heading' && !attachment(b.text) && !pageRef.test(b.text)) ?? entries[0];
  const long = lead.text.length > 320 && !attachment(lead.text) && !pageRef.test(lead.text);
  const preview = long ? { ...lead, text:Array.from(lead.text).slice(0,300).join('').trimEnd()+'…' } : lead;
  const rows = limit ? entries.slice(0,limit) : [preview];
  const more = limit ? limit < entries.length : long || entries.length > 1;
  return <article className="memory-year">
    <header>
      <time dateTime={day}>{calendar.format(new Date(day+'T12:00:00Z'))}</time>
      <button type="button" aria-label={'Open daily note '+day} onClick={()=>open(day)}>Open note <span aria-hidden="true">↗</span></button>
    </header>
    {rows.map(block => <div className={'nw-passage '+block.style} key={block.id}>
      {block.title && <h3>{block.title}</h3>}
      <ReadText {...actions} text={block.text} />
    </div>)}
    {more && <button type="button" className="memory-more" onClick={()=>setLimit(limit+8)}>
      {limit ? 'Read more' : 'Read the rest here'}
    </button>}
    {limit>0 && <button type="button" className="memory-more" onClick={()=>setLimit(0)}>Show less</button>}
  </article>;
}

export function OnThisDay({ date, blocks, actions, open }: {
  date:string; blocks:Block[]; actions:ReaderActions; open:(day:string)=>void;
}) {
  const [expanded,setExpanded] = useState(false);
  const id = useId();
  const today = noteDay();
  const days = useMemo(() => earlierDays(blocks,date,today),[blocks,date,today]);
  if (!days.length) return null;
  const years = Number(date.slice(0,4)) - Number(days[0].day.slice(0,4));
  const hint = days.length > 1 ? days.length+' past years'
    : date !== today ? 'From '+days[0].day.slice(0,4)
    : years === 1 ? '1 year ago' : years+' years ago';
  return <aside className="notes-memories" aria-label="On this day">
    <button type="button" className="memory-toggle" aria-expanded={expanded} aria-controls={id}
      onClick={()=>setExpanded(!expanded)}>
      <svg width="25" height="25" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        <path d="M3 18h22M6 22h16M8 18a6 6 0 0 1 12 0" />
        <path d="M14 5v3M5 9l2 2M23 9l-2 2M2 14l2 .6m22-.6-2 .6" />
      </svg>
      <span>On this day</span>
      <small>{hint}</small>
      <svg className="memory-chevron" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="m3 6 5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </button>
    <div hidden={!expanded} id={id}>
      {expanded && days.map(memory => <Memory key={memory.day} {...memory} actions={actions} open={open}/>)}
    </div>
  </aside>;
}
