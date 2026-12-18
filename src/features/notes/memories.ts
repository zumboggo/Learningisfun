import { useMemo, useState } from 'react';
import type { Block } from './model';

// Compare assigned calendar dates, including imported ones. Feb 29 only matches Feb 29.
export function earlierDays(blocks: Block[], date: string, today: string) {
  const days = new Map<string, Block[]>();
  if (date > today) return [];
  const anniversary = date.slice(5);
  for (const block of blocks) {
    if (block.deleted || block.date >= date || block.date.slice(5) !== anniversary || !block.text.trim()) continue;
    const list = days.get(block.date);
    if (list) list.push(block);
    else days.set(block.date,[block]);
  }
  return Array.from(days, ([day, entries]) => ({
    day, entries:entries.sort((a,b) => a.order - b.order || a.id.localeCompare(b.id)),
  })).sort((a,b) => b.day.localeCompare(a.day));
}

export function useMemoryPreference(userId?: string) {
  const key = 'lif:notes:on-this-day:' + userId;
  const [choice,setChoice] = useState<{key:string;enabled:boolean}>();
  const enabled = useMemo(() => {
    if (choice?.key === key) return choice.enabled;
    try { return localStorage.getItem(key) !== 'hide'; } catch { return true; }
  },[choice,key]);
  function change(enabled:boolean) {
    setChoice({key,enabled});
    try { localStorage.setItem(key, enabled ? 'show' : 'hide'); } catch { /* Still applies to this view. */ }
  }
  return [enabled,change] as const;
}
