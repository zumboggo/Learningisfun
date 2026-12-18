import { attachment } from './attachments';
import type { Block, Notebook } from './model';
import { normalize, ownerPage, pageTitle, partId, pageRef } from './pages';

export const tagToken = (tag: string) => /^[\p{L}\p{N}_-]+$/u.test(tag) ? '#'+tag : '#['+tag+']';

// Match punctuation and adjacent tags without indexing URL fragments or inline code.
export function tagSpans(text: string) {
  const out: { tag:string; start:number; end:number }[] = [];
  const file=attachment(text);
  if(file)text=' '.repeat(text.length-file.caption.length)+file.caption;
  const tokens = /https?:\/\/[^\s<>]+|`[^`\n]*`|#(?:\[([^\]\r\n]{1,80})\]|([\p{L}\p{N}_-]+))/giu;
  for (const match of text.matchAll(tokens)) {
    if (!match[0].startsWith('#')) continue;
    const start = match.index;
    if (start && /[#/]/.test(text[start-1])) continue;
    const tag = normalize(match[1] || match[2]);
    if (tag) out.push({tag, start, end:start + match[0].length});
  }
  return out;
}
export const tagsIn = (s: string) => [...new Set(tagSpans(s).map(m => m.tag))];
// This is the original Planning trigger. Recognizing more tags must never
// retroactively send incidental text or historical checklists to Planning.
export const canSchedule = (id:string) => !ownerPage(id)&&!/^(?:continued-)?(?:capday|copied)-/.test(id);
export const planningTodo = (s: string) => !attachment(s) && /(?:^|\s)#todo(?=$|[^\p{L}\p{N}_-])/iu.test(s);
export const checklist = /^(\s*[-*] \[)([ xX])(\](?:[ \t]+|$))/;
export { pageRef } from './pages';
export const sectionLimit = 8000;

export function changeCheck(text: string, line: number) {
  const lines = text.split('\n');
  lines[line] = lines[line].replace(checklist, (_, before, tick, after) =>
    before + (tick === ' ' ? 'x' : ' ') + after);
  return lines.join('\n');
}
export function continueList(line: string) {
  const match = line.match(/^([ \t]*)([-*] \[[ xX]\]|[-*]|[0-9]{1,6}\.)[ \t]+(.*)$/);
  if (!match) return;
  const [,indent,marker,rest] = match;
  const next = marker.includes('[') ? '- [ ]' : marker.endsWith('.') ? (parseInt(marker,10)+1)+'.' : marker;
  return { empty: !rest.trim(), prefix:indent+next+' ' };
}

export function asTemplate(blocks: Block[]) {
  return blocks.filter(b=>!b.deleted && b.text.trim() && b.style !== 'writing' && !pageRef.test(b.text) && !attachment(b.text))
    .map(b => (b.style === 'heading' ? '## ' : '') + b.text.replace(/^([ \t]*[-*] \[)[xX]\]/gm,'$1 ]'))
    .join('\n\n');
}

export type Piece = Pick<Block, 'text'|'style'> & { continuation?: boolean };

// Count UTF-16 units conservatively so even escaped Unicode and a full base
// revision fit in a single journal operation. Avoid chopping a surrogate pair.
export function splitText(text: string): string[] {
  const pieces: string[] = [];
  let start = 0;
  while (start + sectionLimit < text.length) {
    const stop = start + sectionLimit;
    const part = text.slice(start,stop);
    let cut = start + part.lastIndexOf('\n')+1;
    if (cut < start+sectionLimit/2) cut = start + part.lastIndexOf(' ')+1;
    if (cut < start+sectionLimit/2) cut = stop;
    if (/[\uD800-\uDBFF]/.test(text[cut-1])) cut--;
    pieces.push(text.slice(start,cut));
    start = cut;
  }
  pieces.push(text.slice(start));
  return pieces;
}

export function documentPieces(raw: string): Piece[] {
  const text = raw.replace(/\r\n?/g,'\n');
  // Keep the number of editors reasonable for book-length pastes. Small
  // documents get separate, movable paragraphs. Large ones retain line breaks.
  if (text.length > 64000 || text.split('\n\n', 251).length > 250) {
    return splitText(text).map((value,i)=>({text:value, style:'paragraph', continuation:i>0}));
  }
  return text.split(/\n\n/).flatMap(chunk => {
    const heading = /^#{1,3}[ \t]+/.test(chunk);
    return splitText(chunk.replace(/^#{1,3}[ \t]+/,'')).map((value, i):Piece =>
      ({text:value, style:heading && !i ? 'heading' : 'paragraph', continuation:i>0}));
  });
}

export function placedBlocks(pieces: Piece[], date:string, page:string, after: number, before?: number, first?: Block) {
  const step = before === undefined ? 1 : (before-after)/(pieces.length+1);
  const createdAt = new Date().toISOString();
  let last = after;
  return pieces.map(({continuation,...piece},i):Block => {
    if (i === 0 && first) return {...first, ...piece};
    const order = after + step*(i+(first?0:1));
    if (order <= last || (before !== undefined && order >= before)) {
      throw new RangeError('No space between these paragraphs. Paste at the end of this note.');
    }
    last = order;
    return {...piece, id:page ? partId(page,continuation) : (continuation?'continued-':'')+crypto.randomUUID(), date, createdAt, order};
  });
}

export interface Passage { id:string; date:string; page?:string; title?:string; blocks:Block[]; order:number; whole:boolean }
export function tagIndex(book: Notebook) {
  const index = new Map<string, Passage[]>();
  const dates = new Intl.DateTimeFormat('en-CA',{timeZone:book.settings.timezone,year:'numeric',month:'2-digit',day:'2-digit'});
  function add(tag:string, item:Passage) {
    const list = index.get(tag) || [];
    list.push(item);
    index.set(tag,list);
  }
  for (const b of book.blocks) {
    if (b.deleted) continue;
    for (const tag of tagsIn(b.text)) add(tag,{id:b.id, date:b.date, title:b.title, blocks:[b], order:b.order, whole:false});
  }
  const byPage = new Map<string,Block[]>();
  for (const b of book.pageBlocks) {
    if (b.deleted || !b.text.trim()) continue;
    const key = ownerPage(b.id), blocks=byPage.get(key) || [];
    blocks.push(b);
    byPage.set(key,blocks);
  }
  for (const page of book.pages) {
    if (page.trashed || page.archived) continue;
    const blocks = (byPage.get(page.id) || []).sort((a,b)=>a.order-b.order || a.id.localeCompare(b.id));
    const item = {page:page.id, title:pageTitle(page), date:dates.format(new Date(page.createdAt))};
    const whole = new Set(page.tags.map(normalize));
    for (const tag of whole) add(tag,{...item, id:page.id, blocks, order:0, whole:true});
    for (const b of blocks) {
      for (const tag of tagsIn(b.text)) {
        if (!whole.has(tag)) add(tag,{...item, date:b.date, id:b.id, blocks:[b], order:b.order, whole:false});
      }
    }
  }
  return index;
}
