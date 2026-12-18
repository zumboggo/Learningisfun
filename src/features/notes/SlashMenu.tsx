import { useLayoutEffect, useRef } from 'react';
import type { Choice } from './slash';
import './slash.css';

export function SlashMenu({id,choices,active,choose}:{
  id:string;choices:Choice[];active:number;choose:(item:Choice)=>void;
}) {
  const panel=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const menu=panel.current!;
    const field=menu.parentElement!;
    const place=()=>{
      const rect=field.getBoundingClientRect();
      const viewport=window.visualViewport;
      const above=rect.top-(viewport?.offsetTop??0)-70;
      const below=(viewport?.height??window.innerHeight)+(viewport?.offsetTop??0)-rect.bottom-12;
      const up=below<Math.min(menu.scrollHeight,346)&&above>below;
      menu.classList.toggle('above',up);
      menu.style.maxHeight=Math.max(118,Math.min(346,up?above:below))+'px';
    };
    place();
    window.addEventListener('resize',place);
    window.visualViewport?.addEventListener('resize',place);
    return ()=>{
      window.removeEventListener('resize',place);
      window.visualViewport?.removeEventListener('resize',place);
    };
  },[choices.length]);
  useLayoutEffect(()=>{
    const menu=panel.current!,item=menu.children[active] as HTMLElement|undefined;
    if(!item||active===0){menu.scrollTop=0;return;}
    if(item.offsetTop<menu.scrollTop)menu.scrollTop=item.offsetTop;
    if(item.offsetTop+item.offsetHeight>menu.scrollTop+menu.clientHeight){
      menu.scrollTop=item.offsetTop+item.offsetHeight-menu.clientHeight;
    }
  },[active]);
  return <div className="notes-slash" ref={panel} id={id} role="listbox" aria-label="Block commands and templates">
    {choices.map((item,index)=>{
      const template=item.id==='template';
      return <button key={template?'template-'+item.template.id:item.id} id={id+'-'+index} type="button"
        role="option" aria-label={template?item.name+' template':item.name} aria-selected={index===active} tabIndex={-1}
        onMouseDown={e=>e.preventDefault()} onClick={()=>choose(item)}>
        <span aria-hidden="true">{item.icon}</span>
        <strong>{item.name}</strong>
        {template?<small>Template</small>:item.id==='todo'?<small>Checkbox</small>:item.id==='task'?<small>#Todo</small>:null}
      </button>;
    })}
  </div>;
}
