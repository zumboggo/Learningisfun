import type { Block, Template } from './model';
import { normalize } from './pages';
import { documentPieces, type Piece } from './writing';

const commands = [
  {id:'toggle',name:'Toggle',icon:'▸',aliases:['fold']},
  {id:'todo',name:'Todo',icon:'☐',aliases:['checklist','checkbox','to-do']},
  {id:'heading',name:'Heading',icon:'H',aliases:['title','h1','h2']},
  {id:'bullet',name:'Bulleted list',icon:'•',aliases:['list']},
  {id:'number',name:'Numbered list',icon:'1.',aliases:['ordered']},
  {id:'quote',name:'Quote',icon:'“',aliases:['blockquote']},
  {id:'task',name:'Planning task',icon:'↗',aliases:['task']},
] as const;

export type Command = typeof commands[number];
export type Choice = Command | {id:'template';name:string;icon:string;template:Template};
export type Trigger = {start:number;end:number;query:string;slash:boolean};

// Do not reinterpret ordinary paths, URLs or fractions as commands. Plain
// template names are offered only when typed on a line of their own.
export function triggerAt(text:string,end:number,typed:boolean):Trigger|undefined {
  if(end<0 || (end<text.length&&!/\s/.test(text[end])))return;
  const line=text.slice(text.lastIndexOf('\n',end-1)+1,end);
  const slash=/(?:^|\s)\/([\p{L}\p{N}_-]*)$/u.exec(line);
  if(slash)return {start:end-slash[1].length-1,end,query:normalize(slash[1]),slash:true};
  if(typed&&(!text[end]||text[end]==='\n')&&/^[\p{L}\p{N}_-]+$/u.test(line)){
    return {start:end-line.length,end,query:normalize(line),slash:false};
  }
}

export function choicesFor(trigger:Trigger,templates:Template[],canPlan:boolean,canNest:boolean):Choice[] {
  const {query,slash}=trigger;
  const matches:Choice[]=slash?commands.filter(item=>
    (item.id!=='task'||canPlan)&&(item.id!=='toggle'||canNest)&&
    [item.name,...item.aliases].some(name=>normalize(name).startsWith(query))):[];
  for(const template of templates){
    const name=normalize(template.name);
    if(template.deleted||!name.startsWith(query)||(!slash&&query.length<2&&name!==query))continue;
    matches.push({id:'template',name:template.name,icon:'▤',template});
  }
  // An exact template name still wins over a longer command prefix.
  return matches.sort((a,b)=>Number(normalize(b.name)===query)-Number(normalize(a.name)===query));
}

export function insertTemplate(block:Block,trigger:Trigger,template:Template) {
  const before=block.text.slice(0,trigger.start).replace(/\s$/,'');
  const after=block.text.slice(trigger.end).replace(/^\s/,'');
  const pieces:Piece[]=documentPieces(template.text);
  if(before)pieces.unshift({text:before,style:block.style});
  if(after)pieces.push({text:after,style:'paragraph'});
  return pieces;
}

const prefix={todo:'- [ ] ',bullet:'- ',number:'1. ',quote:'> ',task:'#Todo ',heading:'',toggle:''};
export function convertLine(text:string,{start,end}:Trigger,kind:Command['id']){
  const from=start?text.lastIndexOf('\n',start-1)+1:0;
  const next=text.indexOf('\n',end),to=next<0?text.length:next;
  const left=text.slice(from,start),right=text.slice(end,to);
  // Consume just the separator added for the command. Leave the rest
  // of the paragraph, including meaningful list indentation, alone.
  const content=left&&right?left+right.slice(1):left?left.slice(0,-1):right.slice(1);
  const mark=prefix[kind];
  const line=mark?mark+content.replace(/^(?:[-*] \[[ xX]\] |[-*] |\d+\. |> )/,''):content;
  const updated=text.slice(0,from)+line+text.slice(to);
  const style:Block['style']=kind==='heading'?'heading':'paragraph';
  return {text:updated,style,toggle:kind==='toggle',caret:from+line.length};
}
