import { visibleText } from './attachments';
import { noteDay, shiftDay, tagsIn, type Block, type Notebook } from './model';
import { indexPages, normalize, ownerPage, pageTitle } from './pages';

const storageKey=(owner:string)=>'lif-notes-recent-pages-'+owner;
function recentPages(owner:string):string[]{
  try{
    const value=JSON.parse(localStorage.getItem(storageKey(owner))||'[]');
    return Array.isArray(value)?value.filter(i=>typeof i==='string').slice(0,8):[];
  }catch{return [];}
}
export function rememberPage(owner:string,id:string) {
  const recent=recentPages(owner);
  if(recent[0]===id)return;
  try{localStorage.setItem(storageKey(owner),JSON.stringify([id,...recent.filter(i=>i!==id)].slice(0,8)));}
  catch{ /* Browsing still works with storage disabled. */ }
}

const months='january february march april may june july august september october november december'.split(' ');
export function dateQuery(query:string,today=noteDay()){
  const word=normalize(query);
  const relative=['yesterday','today','tomorrow'].indexOf(word);
  if(relative!==-1)return shiftDay(today,relative-1);
  if(/^\d{4}-(0[1-9]|1[0-2])$/.test(word))return word;
  const named=/^([a-z]{3,9})\.?\s+(?:(\d{1,2}),?\s+)?(\d{4})$/.exec(word);
  let value=word;
  if(named){
    const month=months.findIndex(m=>m===named[1]||m.slice(0,3)===named[1]);
    if(month<0)return;
    value=named[3]+'-'+String(month+1).padStart(2,'0');
    if(!named[2])return value;
    value+='-'+named[2].padStart(2,'0');
  }
  if(/^\d{4}-\d\d-\d\d$/.test(value)&&!isNaN(Date.parse(value))&&new Date(value).toISOString().startsWith(value))return value;
}

type Result={title:string;kind:string;body:string;page?:string;block?:string;date?:string};
type Item=Result & {search:string;tags:string[]};
const dayTitle=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});

// Build only while the dialog is open. The persisted recents list holds IDs,
// never titles, queries, or snippets of writing.
export function searchIndex(book:Notebook,owner:string){
  const active=indexPages(book,tagsIn).filter(e=>!e.page.trashed&&!e.page.archived);
  const pages=new Map(active.map(e=>[e.page.id,e]));
  const recent=recentPages(owner).flatMap(id=>pages.get(id)??[]);
  const home=(recent.length?recent:active.slice(0,8)).map(({page,type,body})=>({
    title:pageTitle(page),kind:type.name,body,page:page.id
  }));
  const headings:Item[]=active.map(({page,type,collections,body})=>({
    title:pageTitle(page),kind:type.name,body,page:page.id,tags:page.tags.map(normalize),
    search:normalize([pageTitle(page),type.name,...collections,...page.tags].join(' '))
  }));
  const items:Item[]=[];
  const days=new Map<string,string>();
  const append=(b:Block)=>{
    if(b.deleted||!b.text.trim()&&!b.title)return;
    const page=ownerPage(b.id),parent=pages.get(page);
    if(page&&!parent)return;
    const body=visibleText(b.text);
    if(!page&&!days.has(b.date))days.set(b.date,body);
    items.push({title:parent?pageTitle(parent.page):b.title||b.date,kind:parent?'Page passage':b.title?b.date:'Daily note',
      body,block:b.id,page,date:page?undefined:b.date,tags:tagsIn(b.text),search:normalize((b.title||'')+' '+body)});
  };
  [...book.blocks].sort((a,b)=>b.date.localeCompare(a.date)||a.order-b.order).forEach(append);
  book.pageBlocks.forEach(append);
  return {home,recent:!!recent.length,headings,items,days,active};
}

export function searchNotes(index:ReturnType<typeof searchIndex>,query:string):Result[] {
  const q=normalize(query);
  if(!q)return index.home;
  const date=dateQuery(q);
  if(date){
    const dates=date.length===10?[date]:[...index.days.keys()].filter(d=>d.startsWith(date));
    return dates.map(d=>({date:d,title:dayTitle(d),body:index.days.get(d)||'Open daily note',kind:'Daily note'}));
  }
  const tag=q.startsWith('#')?q.slice(1).replace(/^\[|\]$/g,''):null;
  const words=q.split(/\s+/);
  const match=(item:Item)=>tag!==null?item.tags.some(t=>t===tag):words.every(w=>item.search.includes(w));
  const titles=index.headings.filter(match);
  const passages=index.items.filter(match);
  if(tag!==null){
    if(!titles.length&&!passages.length){
      return [...index.headings,...index.items].filter(item=>item.tags.some(t=>t.startsWith(tag)));
    }
    const tagged=new Set(titles.map(item=>item.page));
    return [...titles,...passages.filter(item=>!item.page||!tagged.has(item.page))];
  }
  const found=new Set([...titles,...passages].map(item=>item.page));
  // A query can span a title and a paragraph, or a storage boundary.
  const other=index.active.flatMap(({page,type,body,search})=>!found.has(page.id)&&words.every(w=>search.includes(w))
    ?[{title:pageTitle(page),kind:type.name,body,page:page.id}]:[]);
  return [...titles,...passages,...other];
}

export function excerpt(body:string,query:string) {
  const term=normalize(query).split(/\s+/)[0];
  const offset=Math.max(0,body.toLowerCase().indexOf(term)-44);
  return (offset?'…':'')+body.slice(offset,offset+150).replace(/\s+/g,' ')+(body.length>offset+150?'…':'');
}
