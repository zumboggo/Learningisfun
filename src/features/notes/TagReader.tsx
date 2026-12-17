import { useState } from 'react';
import type { Passage } from './writing';
import { ReadText, type ReaderActions } from './WritingTools';

function PassageText({item, actions}: {item:Passage; actions:ReaderActions}) {
  const [limit,setLimit]=useState(8);
  return <>
    {item.blocks.slice(0,limit).map(b=><div key={b.id} className={'nw-passage '+b.style}>
      <ReadText {...actions} text={b.text} />
    </div>)}
    {limit<item.blocks.length && <button onClick={()=>setLimit(n=>n+24)}>Read more of this page</button>}
  </>;
}

export function TagReader({ index, tag, actions, jump }: {
  index: Map<string,Passage[]>; tag:string; actions:ReaderActions; jump:(item:Passage)=>void;
}) {
  const [oldest,setOldest]=useState(false), [limit,setLimit]=useState(30);
  const [filter,setFilter]=useState('');
  const tags=[...index.keys()].sort((a,b)=>a.localeCompare(b));
  const found=tags.filter(t=>t.includes(filter.trim().replace(/^#/,'').toLowerCase()));
  const items=[...(index.get(tag)||[])].sort((a,b)=>
    (oldest?1:-1)*a.date.localeCompare(b.date) || (a.page||'').localeCompare(b.page||'') || a.order-b.order);
  return <section className="nw-reader" aria-label="Read by tag">
    <h1 className="notes-day-title">Tags</h1>
    {tags.length>10 && <input type="search" aria-label="Find a tag" className="notes-search" placeholder="Find a tag…"
      value={filter} onChange={e=>setFilter(e.target.value)} />}
    <div className="notes-tags">{found.map(t=><button key={t} aria-pressed={t===tag} onClick={()=>{
      setLimit(30);setFilter('');actions.onTag(t);
    }}>#{t} · {index.get(t)?.length}</button>)}</div>
    {!tag && <p className="notes-empty">{tags.length?'Choose a tag to read the passages together.':'Add #Stories to a paragraph or tag a Page to collect it here.'}</p>}
    {tag && <>
      <div className="nw-reader-head"><h2>#{tag}</h2>
        <select aria-label="Reading order" value={oldest?'oldest':'newest'} onChange={e=>setOldest(e.target.value==='oldest')}>
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
        </select>
      </div>
      {!items.length && <p className="notes-empty">No active notes with this tag.</p>}
      {items.slice(0,limit).map((item,i)=><article key={item.id}>
        {item.date!==items[i-1]?.date && <h3><time dateTime={item.date}>{new Date(item.date+'T12:00:00Z')
          .toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}</time></h3>}
        <button className="nw-source" aria-label={item.page?'Open '+item.title:'Open daily note '+item.date}
          onClick={()=>jump(item)}>{item.title || 'Daily note'} <span aria-hidden="true">↗</span></button>
        <PassageText item={item} actions={actions} />
      </article>)}
      {items.length>limit && <button className="pl-primary" onClick={()=>setLimit(n=>n+30)}>Read more</button>}
    </>}
  </section>;
}
