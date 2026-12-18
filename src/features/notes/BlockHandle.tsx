import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';

type Side = 'before' | 'after';
type Drop = { id:string; side:Side; top:number };
type Preview = { x:number; y:number; left:number; width:number; drop?:Drop };

function insertionPoint(rows: HTMLElement[], source: HTMLElement, y: number): Drop | undefined {
  // Treat an expanded section as one drop target. The preview line then
  // lands at the same edge as the complete branch in the saved document.
  const groups:{row:HTMLElement;top:number;bottom:number;end:number}[]=[];
  const fromIndex=Number(source.dataset.outlineIndex);
  const fromDepth=Number(source.dataset.outlineDepth);
  for(const row of rows){
    const {top,bottom}=row.getBoundingClientRect();
    const index=Number(row.dataset.outlineIndex),end=Number(row.dataset.outlineEnd);
    const last=groups.at(-1);
    if(last&&index<last.end){last.bottom=bottom;continue;}
    const ancestor=index<fromIndex&&fromIndex<end;
    const group=!ancestor&&Number(row.dataset.outlineDepth)<=fromDepth;
    groups.push({row,top,bottom,end:group?end:index+1});
  }
  rows=groups.map(g=>g.row);
  const boxes=groups;
  if (y < boxes[0].top - 56 || y > boxes[boxes.length-1].bottom + 64) return;
  const from = rows.indexOf(source);
  const next = boxes.findIndex((box, index) => {
    const middle = (box.top + box.bottom) / 2;
    return index < from ? y <= middle : y < middle;
  });
  const slot = next < 0 ? rows.length : next;
  if (slot === from || slot === from + 1) return;
  const before = slot < from;
  const index = before ? slot : slot - 1;
  return {
    id:rows[index].dataset.blockId!, side:before ? 'before' : 'after',
    top:before ? boxes[index].top - 5 : boxes[index].bottom + 5,
  };
}

interface Props {
  label: string;
  onDrop?: (target: string, side: Side) => void;
}

// Keep native summary activation for taps and keyboard users. Capture only the
// grip, so swiping, selecting text and dropping files in the editor still work.
export function BlockHandle({label, onDrop}: Props) {
  const [preview, setPreview] = useState<Preview>();
  const cancel = useRef<(() => void) | null>(null);
  const suppressClick = useRef(false);
  useEffect(() => () => cancel.current?.(), []);

  function press(event: ReactPointerEvent<HTMLElement>) {
    if (event.button !== 0 || event.isPrimary === false || cancel.current) return;
    suppressClick.current = false;
    if (!onDrop) return;
    const grip: HTMLElement = event.currentTarget;
    const source = grip.closest<HTMLElement>('.notes-block')!;
    const editor = source.closest<HTMLElement>('.notes-writing')!;
    const visibleRows = () => Array.from(editor.querySelectorAll<HTMLElement>('.notes-block[data-block-id]'));
    const rows = visibleRows();
    if (rows.length < 2 || !rows.includes(source)) return;
    const { pointerId, clientX:startX, clientY:startY, pointerType } = event;
    const listeners = new AbortController();
    const options = { signal:listeners.signal };
    const header = document.querySelector('.workbench-head');
    let x = startX, y = startY, active = false, moved = false, frame = 0;
    grip.setPointerCapture(pointerId);

    function position() {
      const {left,width} = editor.getBoundingClientRect();
      const inside = x >= left - 52 && x <= left + width + 52 && y >= 0 && y <= innerHeight;
      const drop = inside && moved ? insertionPoint(rows, source, y) : undefined;
      setPreview({ x, y, left, width, drop });
      return drop;
    }
    function scroll() {
      frame = 0;
      const top = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
      const edge = 60;
      const speed = y < top + edge ? y - top - edge : Math.max(0, y - innerHeight + edge);
      if (!speed || !moved) return;
      const previous = window.scrollY;
      window.scrollBy(0, Math.sign(speed) * Math.min(16, Math.ceil(Math.abs(speed) / 4)));
      if (window.scrollY !== previous) {
        frame = requestAnimationFrame(scroll);
      }
    }
    function lift() {
      active = true;
      suppressClick.current = true;
      (grip.parentElement as HTMLDetailsElement).open = false;
      position();
    }
    const timer = window.setTimeout(lift, 340);
    function stop() {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      listeners.abort();
      cancel.current = null;
      setPreview(undefined);
      if (grip.hasPointerCapture(pointerId)) grip.releasePointerCapture(pointerId);
    }
    function abort() {
      suppressClick.current = true;
      stop();
    }
    cancel.current = abort;
    grip.addEventListener('pointermove', e => {
      if (e.pointerId !== pointerId) return;
      x = e.clientX; y = e.clientY;
      if (!active) {
        if (Math.hypot(x-startX, y-startY) < 9) return;
        if (pointerType !== 'mouse') return abort();
        clearTimeout(timer);
        lift();
      }
      moved ||= Math.abs(y-startY) >= 4;
      position();
      if (!frame) frame = requestAnimationFrame(scroll);
    }, options);
    grip.addEventListener('pointerup', e => {
      if (e.pointerId !== pointerId) return;
      x = e.clientX; y = e.clientY;
      const drop = active && position();
      stop();
      if (!drop) return;
      // A sync or a section change can replace the targets mid-gesture.
      const current = visibleRows();
      if (current.length === rows.length && current.every((row,i) => row === rows[i])) {
        onDrop?.(drop.id, drop.side);
      }
    }, options);
    grip.addEventListener('lostpointercapture', abort, options);
    grip.addEventListener('pointercancel', abort, options);
    window.addEventListener('blur', abort, options);
    window.addEventListener('scroll', () => { if (active) position(); }, options);
    window.addEventListener('keydown', e => { if (e.key === 'Escape') abort(); }, options);
  }

  return <>
    <summary aria-label="Block options" title="Block options"
      aria-description={onDrop ? 'Click for options or hold and drag to move this block.' : undefined}
      className={preview ? 'is-lifted' : onDrop ? 'can-lift' : ''}
      onPointerDown={press}
      onContextMenu={e => { if (cancel.current) e.preventDefault(); }}
      onClick={e => {
        if (suppressClick.current && e.detail !== 0) e.preventDefault();
        suppressClick.current = false;
      }}>
      <svg width="12" height="18" viewBox="0 0 12 18" aria-hidden="true" fill="currentColor">
        <circle cx="3" cy="3" r="1.55"/><circle cx="9" cy="3" r="1.55"/>
        <circle cx="3" cy="9" r="1.55"/><circle cx="9" cy="9" r="1.55"/>
        <circle cx="3" cy="15" r="1.55"/><circle cx="9" cy="15" r="1.55"/>
      </svg>
    </summary>
    {preview && createPortal(<div aria-hidden="true" className="notes-drag-layer">
      <div className="notes-drag-preview" style={{
        left:'clamp(8px, '+(preview.x+14)+'px, 100vw - min(340px, 75vw) - 8px)',
        top:Math.max(58, preview.y - 16),
      }}>{label}</div>
      {preview.drop && <div className="notes-drop-line" style={{
        left:preview.left, width:preview.width, top:preview.drop.top,
      }}/>}
    </div>, document.body)}
  </>;
}
