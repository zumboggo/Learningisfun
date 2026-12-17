import { AttachmentView } from './AttachmentView';
import { attachment } from './attachments';
import type { NotesStore } from './store';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Block } from './model';
import { pageTitle, type Page } from './pages';
import { checklist, pageRef, tagSpans } from './writing';

export interface ReaderActions {
  store?:NotesStore;
  pages: Page[];
  onTag: (tag: string) => void;
  openPage: (id: string) => void;
}

function tagged(text: string, onTag: ReaderActions['onTag']) {
  const spans = tagSpans(text);
  if (!spans.length) return text;
  const nodes: ReactNode[] = [];
  let start = 0;
  for (const span of spans) {
    nodes.push(text.slice(start,span.start),
      <button type="button" className="nw-tag" key={span.start} onClick={()=>onTag(span.tag)}>
        {text.slice(span.start,span.end)}
      </button>);
    start = span.end;
  }
  nodes.push(text.slice(start));
  return nodes;
}

// Deliberately small Markdown subset. Everything else stays user text.
function inline(text: string, onTag: ReaderActions['onTag']) {
  const nodes: ReactNode[] = [];
  const matches = text.matchAll(/\[([^\][\n]+)\]\((https?:\/\/[^\s<>()]+)\)|(https?:\/\/[^\s<>]+)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|~~([^~\n]+)~~|\x60([^\x60\n]+)\x60/giu);
  let start = 0;
  for (const m of matches) {
    nodes.push(tagged(text.slice(start,m.index),onTag));
    if (m[2] || m[3]) {
      const href = m[2] || m[3].replace(/[.,;!?，。]+$/,'');
      nodes.push(<a key={m.index} href={href} target="_blank" rel="noopener noreferrer">{m[1] || href}</a>);
      if (m[3]) nodes.push(m[3].slice(href.length));
    } else if (m[4]) nodes.push(<strong key={m.index}>{tagged(m[4],onTag)}</strong>);
    else if (m[5]) nodes.push(<em key={m.index}>{tagged(m[5],onTag)}</em>);
    else if (m[6]) nodes.push(<del key={m.index}>{tagged(m[6],onTag)}</del>);
    else nodes.push(<code key={m.index}>{m[7]}</code>);
    start = m.index + m[0].length;
  }
  nodes.push(tagged(text.slice(start),onTag));
  return nodes;
}

const cells = (line:string) => line.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
export function ReadText({text, pages, onTag, openPage, check, store, onCaption}: ReaderActions & {
  text:string; onCaption?:(value:string)=>void; check?:(line:number)=>void;
}) {
  const file=attachment(text);
  if(file&&store)return <AttachmentView key={[store.userId,file.hash,file.size,file.ext].join(':')} store={store} file={file} onCaption={onCaption}>
    {file.caption&&<div className="nf-description">{tagged(file.caption,onTag)}</div>}
  </AttachmentView>;
  const ref = pageRef.exec(text);
  if (ref) {
    const page = pages.find(p => p.id === ref[2]);
    return <button type="button" className="nw-reference" onClick={()=>openPage(ref[2])}>
      <span aria-hidden="true">↗</span> {page ? pageTitle(page) : ref[1]}{page?.trashed && ' (in trash)'}
    </button>;
  }
  const lines = text.split('\n'), result:ReactNode[] = [];
  for (let i=0; i<lines.length; i++) {
    const line=lines[i], index=i;
    if (line.includes('|') && lines[i+1]?.includes('|') && cells(lines[i+1]).every(c=>/^:?-{2,}:?$/.test(c))) {
      const rows = [cells(line)];
      i++;
      while (lines[i+1]?.includes('|')) rows.push(cells(lines[++i]));
      result.push(<div key={index} className="nw-table"><table><tbody>{rows.map((row,r) =>
        <tr key={r}>{row.map((cell,c) => r===0 ? <th key={c}>{inline(cell,onTag)}</th> : <td key={c}>{inline(cell,onTag)}</td>)}</tr>
      )}</tbody></table></div>);
      continue;
    }
    const tick = line.match(checklist);
    if (tick) {
      const done=tick[2]!==' ';
      result.push(<div className={'nw-check'+(done?' is-done':'')} key={index}>
        <input type="checkbox" checked={done} disabled={!check} aria-label={'Checklist item '+(index+1)}
          onChange={()=>check?.(index)} />
        <span>{inline(line.slice(tick[0].length),onTag)}</span>
      </div>);
    } else if (/^#{1,3} /.test(line)) {
      result.push(<div className="nw-heading" key={i}>{inline(line.replace(/^#{1,3} /,''),onTag)}</div>);
    } else if (line.startsWith('> ')) {
      result.push(<blockquote key={i}>{inline(line.slice(2),onTag)}</blockquote>);
    } else {
      result.push(<div key={i}>{inline(line.replace(/^([-*]) /,'• '),onTag)}{!line && <br/>}</div>);
    }
  }
  return <>{result}</>;
}

export type Format = 'bold'|'italic'|'strike'|'bullet'|'number'|'check'|'quote'|'heading';
export function FormatBar({ apply }: { apply:(format:Format)=>void }) {
  const tools:[Format,string,string][] = [
    ['bold','Bold','B'],['italic','Italic','I'],['strike','Strikethrough','S'],
    ['heading','Heading','H'],['bullet','Bullet list','•'],['number','Numbered list','1.'],
    ['check','Checklist','☑'],['quote','Quote','“'],
  ];
  return <div className="nw-format" role="group" aria-label="Format paragraph">
    {tools.map(([action,label,glyph])=><button key={action} type="button" title={label} aria-label={label}
      className={'nw-'+action+'-tool'} onMouseDown={e=>e.preventDefault()} onClick={()=>apply(action)}>{glyph}</button>)}
  </div>;
}

export function MakePage({block, protectedSource, onClose, onCreate}: {
  block: Block; protectedSource:boolean; onClose:()=>void; onCreate:(title:string,keep:boolean)=>Promise<void>;
}) {
  const [title,setTitle]=useState(block.title || block.text.split('\n')[0].replace(/(?:^|\s)#[\p{L}\p{N}_-]+/gu,'').trim().slice(0,90));
  const [keep,setKeep]=useState(protectedSource), [error,setError]=useState(''), [busy,setBusy]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const element=dialog.current!;
    element.showModal();
    element.querySelector('input')?.select();
    return ()=>element.close();
  },[]);
  return <dialog ref={dialog} className="nw-dialog" aria-label="Turn into Page" onCancel={onClose}>
    <form onSubmit={async e=>{
      e.preventDefault();
      if (!title.trim() || busy) return;
      setBusy(true);
      try { await onCreate(title,keep); }
      catch(err) { setError(String(err)); setBusy(false); }
    }}>
      <h2>{protectedSource?'Copy to a Page':'Turn into a Page'}</h2>
      <label>New page title<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={300} required /></label>
      {protectedSource ? <p>The original writing or Planning task will stay where it is.</p> :
        <label><input type="checkbox" checked={keep} onChange={e=>setKeep(e.target.checked)}/> Keep the original paragraph</label>}
      {!keep && <p>A link to the Page will take the paragraph’s place.</p>}
      {error && <p role="alert">{error}</p>}
      <footer><button type="button" disabled={busy} onClick={onClose}>Cancel</button>
        <button className="pl-primary" disabled={busy||!title.trim()}>Create page</button></footer>
    </form>
  </dialog>;
}
