import type { Block } from './model';

// A day has a single trailing insertion point, including older saved empty blocks.
// Keep internal paragraph spacing and saved writing entries; never delete history here.
export function documentBlocks(saved: Block[], draft: Block, focusId: string): Block[] {
 const ordered=[...saved].sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
 const draftExists=ordered.some(b=>b.id===draft.id);
 if(!draftExists)ordered.push({...draft,order:focusId===draft.id?draft.order:Math.max(draft.order,...ordered.map(b=>b.order))+1});
 ordered.sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
 let lastContent=ordered.length-1;
 while(lastContent>=0&&!ordered[lastContent].text.trim()&&ordered[lastContent].style!=='writing')lastContent--;
 const trailing=ordered.slice(lastContent+1);
 const insertion=trailing.find(b=>b.id===focusId)||trailing.find(b=>b.id===draft.id)||trailing[0];
 return [...ordered.slice(0,lastContent+1),...(insertion?[insertion]:[])];
}
