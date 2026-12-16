import { useEffect, useRef, useState } from 'react';
import { MaskShape, useStudyImage } from './SourceFigure';
import { mediaUploader } from '@/services/card-media-authoring';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/schema';
import { parseMedia } from '@/services/card-media';
import { readClip, permitted, rememberSourceImage } from '@/services/pronunciation-pack';
import type { Mask, Source, Target } from '@/services/generated-sources';

const bounded = (n: number, max = 1) => Math.max(0, Math.min(max, n));
type Props = {
  source: Source;
  owner: string;
  deck: string;
  card: string;
  index: number;
  select: (i: number) => void;
  change: (s: Partial<Source>) => void;
  error: (m: string) => void;
};
export function MaskEditor({ source, owner, deck, card, index, select, change, error }: Props) {
  const available = useLiveQuery(async () => {
    const rows = await db.flashcard_cards.where('deckId').equals(deck).toArray(),
      seen = new Set<string>();
    return rows.flatMap((c) => {
      const m = parseMedia(c.languageMedia);
      if (!m.image || !permitted(m.image) || seen.has(m.image)) return [];
      seen.add(m.image);
      return [
        {
          card: c,
          ref: m.image,
          label: m.imageAlt || m.generated?.sourceId || c.front.slice(0, 60),
        },
      ];
    });
  }, [deck]);
  async function pickImage(ref: string) {
    const item = available?.find((v) => v.ref === ref);
    if (!item) return;
    try {
      const blob = await readClip(owner, { ref, card: item.card }, new AbortController().signal),
        image = await createImageBitmap(blob);
      const aspect = image.width / image.height;
      image.close();
      change({ image: ref, aspect });
    } catch (e) {
      error((e as Error).message);
    }
  }
  const url = useStudyImage(owner, { $id: card, deckId: deck }, source.image || '');
  const [tool, setTool] = useState<'select' | 'rect' | 'ellipse' | 'polygon' | 'pan'>('select'),
    [zoom, scale] = useState(1),
    [selected, setSelected] = useState<string[]>([]);
  const [vertices, mark] = useState<[number, number][]>([]);
  useEffect(() => {
    mark([]);
  }, [tool, source.id]);
  function finishPolygon() {
    if (vertices.length < 3) return;
    const xs = vertices.map((p) => p[0]),
      ys = vertices.map((p) => p[1]),
      x = Math.min(...xs),
      y = Math.min(...ys),
      w = Math.max(...xs) - x,
      h = Math.max(...ys) - y;
    if (w < 0.004 || h < 0.004) {
      error('Draw a larger polygon.');
      return;
    }
    const area = vertices.reduce((n, [a, b], i) => {
      const [c, d] = vertices[(i + 1) % vertices.length];
      return n + a * d - c * b;
    }, 0);
    if (Math.abs(area) < 0.00005) {
      error('Choose points enclosing an area.');
      return;
    }
    addTarget({
      type: 'polygon',
      x,
      y,
      w,
      h,
      vertices: vertices.map(([a, b]) => [bounded((a - x) / w), bounded((b - y) / h)]),
    });
  }
  const [draft, draw] = useState<Mask | null>(null),
    [working, setWorking] = useState(false);
  const scroll = useRef<HTMLDivElement>(null),
    overlay = useRef<SVGSVGElement>(null);
  const panStart = useRef<{ id: number; x: number; y: number; left: number; top: number } | null>(
    null,
  );
  const drag = useRef<{
    x: number;
    y: number;
    mode: string;
    start: Mask;
    ti: number;
    mi: number;
  } | null>(null);
  const clampShape = (g: Mask) => ({ ...g, x: bounded(g.x, 1 - g.w), y: bounded(g.y, 1 - g.h) });
  function addTarget(shape: Mask) {
    const target: Target = { id: crypto.randomUUID(), answer: 'New target', shapes: [shape] };
    change({ targets: [...source.targets, target] });
    select(source.targets.length);
    setTool('select');
  }
  function pointer(e: React.PointerEvent) {
    const box = overlay.current!.getBoundingClientRect();
    return [
      bounded((e.clientX - box.left) / box.width),
      bounded((e.clientY - box.top) / box.height),
    ];
  }
  function down(e: React.PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary) {
      drag.current = null;
      draw(null);
      return;
    }
    if (tool === 'pan') {
      if (e.pointerType === 'mouse' && scroll.current) {
        panStart.current = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          left: scroll.current.scrollLeft,
          top: scroll.current.scrollTop,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      return;
    }
    const [x, y] = pointer(e),
      hit = (e.target as SVGElement).closest<SVGElement>('[data-ti]'),
      ti = Number(hit?.dataset.ti),
      mi = Number(hit?.dataset.mi);
    if (tool === 'polygon') {
      if (vertices.length < 40) mark([...vertices, [x, y]]);
      return;
    }
    const shape = source.targets[ti]?.shapes?.[mi];
    if (tool === 'select' && !shape) return;
    const mode = tool === 'select' ? (hit?.dataset.handle ? 'resize' : 'move') : 'draw';
    if (mode !== 'draw') select(ti);
    const start =
      mode === 'draw'
        ? { x, y, w: 0, h: 0, type: tool === 'ellipse' ? ('ellipse' as const) : ('rect' as const) }
        : shape!;
    drag.current = { x, y, mode, start, ti, mi };
    draw(start);
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function geometry(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return null;
    const [x, y] = pointer(e),
      dx = x - d.x,
      dy = y - d.y;
    if (d.mode === 'draw')
      return {
        ...d.start,
        x: Math.min(x, d.x),
        y: Math.min(y, d.y),
        w: Math.abs(dx),
        h: Math.abs(dy),
      };
    if (d.mode === 'resize')
      return {
        ...d.start,
        w: Math.max(0.005, bounded(d.start.w + dx, 1 - d.start.x)),
        h: Math.max(0.005, bounded(d.start.h + dy, 1 - d.start.y)),
      };
    return clampShape({ ...d.start, x: d.start.x + dx, y: d.start.y + dy });
  }
  function up(e: React.PointerEvent) {
    panStart.current = null;
    const d = drag.current,
      g = geometry(e);
    drag.current = null;
    draw(null);
    if (!d || !g || g.w < 0.004 || g.h < 0.004) return;
    if (d.mode === 'draw') {
      addTarget(g);
      return;
    }
    change({
      targets: source.targets.map((t, i) =>
        i === d.ti ? { ...t, shapes: t.shapes?.map((v, j) => (j === d.mi ? g : v)) } : t,
      ),
    });
  }
  async function image(file?: File) {
    if (!file) return;
    setWorking(true);
    try {
      if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type) || file.size > 12_000_000)
        throw Error('Choose a PNG, JPEG, WebP or GIF under 12 MB.');
      const bitmap = await createImageBitmap(file);
      let blob: Blob | null = null;
      const aspect = bitmap.width / bitmap.height;
      try {
        for (const cap of [2200, 1700, 1300]) {
          const factor = Math.min(1, cap / Math.max(bitmap.width, bitmap.height)),
            canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(bitmap.width * factor));
          canvas.height = Math.max(1, Math.round(bitmap.height * factor));
          canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.88));
          if (blob && blob.size <= 1_500_000) break;
        }
      } finally {
        bitmap.close();
      }
      if (!blob || blob.size > 1_500_000)
        throw Error('Crop or reduce this image before attaching.');
      const media = await mediaUploader({
        'source.webp': new File([blob], 'source.webp', { type: 'image/webp' }),
      })(deck, { image: 'source.webp' });
      const ref = JSON.parse(media!).image;
      await rememberSourceImage(owner, deck, ref, blob);
      change({ image: ref, aspect });
      error('');
    } catch (e) {
      error((e as Error).message);
    } finally {
      setWorking(false);
    }
  }
  const remove = () => {
    change({ targets: source.targets.filter((_, i) => i !== index) });
    select(Math.max(0, index - 1));
  };
  const duplicate = () => {
    const t = source.targets[index];
    if (!t) return;
    change({
      targets: [
        ...source.targets,
        {
          ...t,
          id: crypto.randomUUID(),
          shapes: t.shapes?.map((g) => clampShape({ ...g, x: g.x + 0.02, y: g.y + 0.02 })),
        },
      ],
    });
    select(source.targets.length);
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable=true]'))
        return;
      if (e.key === 'Escape') setTool('select');
      if (e.key === 'Delete' && source.targets[index]) {
        e.preventDefault();
        remove();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'd') {
        e.preventDefault();
        duplicate();
      }
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  });
  function group() {
    const chosen = new Set(selected),
      items = source.targets.filter((t) => chosen.has(t.id));
    if (items.length < 2) return;
    const next = source.targets.filter((t) => !chosen.has(t.id));
    next.push({
      id: crypto.randomUUID(),
      answer: items.map((t) => t.answer).join(' · '),
      shapes: items.flatMap((t) => t.shapes || []),
    });
    change({ targets: next });
    select(next.length - 1);
    setSelected([]);
  }
  return (
    <section
      onPaste={(e) => {
        const file = Array.from(e.clipboardData.files).find((f) => f.type.startsWith('image/'));
        if (file) {
          e.preventDefault();
          void image(file);
        }
      }}
    >
      {!!available?.length && (
        <label>
          Existing deck image
          <select
            aria-label="Existing deck image"
            value=""
            onChange={(e) => void pickImage(e.target.value)}
          >
            <option value="">Choose a saved image</option>
            {available.map((item) => (
              <option key={item.ref} value={item.ref}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Source image
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={(e) => void image(e.target.files?.[0])}
        />
      </label>
      {working && <p role="status">Preparing image…</p>}
      <div className="source-tools">
        {(['select', 'rect', 'ellipse', 'polygon', 'pan'] as const).map((k) => (
          <button key={k} aria-pressed={tool === k} onClick={() => setTool(k)}>
            {
              {
                select: 'Select',
                rect: 'Draw rectangle',
                ellipse: 'Draw ellipse',
                polygon: 'Draw polygon',
                pan: 'Pan',
              }[k]
            }
          </button>
        ))}
        <button onClick={() => scale(Math.min(5, zoom + 0.5))}>Zoom in</button>
        <button
          onClick={() => {
            scale(1);
            scroll.current?.scrollTo(0, 0);
          }}
        >
          Fit
        </button>
      </div>
      {tool === 'polygon' && (
        <div className="source-tools">
          <span>Tap the corners in order.</span>
          <button disabled={!vertices.length} onClick={() => mark(vertices.slice(0, -1))}>
            Undo point
          </button>
          <button disabled={vertices.length < 3} onClick={finishPolygon}>
            Finish polygon
          </button>
        </div>
      )}
      <div className="mask-scroll" ref={scroll}>
        <div
          className="mask-board"
          style={{ width: zoom * 100 + '%', aspectRatio: source.aspect || 1.6 }}
        >
          {url && url !== 'error' && (
            <img src={url} alt="Source for mask editing" draggable={false} />
          )}
          <svg
            ref={overlay}
            viewBox="0 0 1 1"
            preserveAspectRatio="none"
            style={{ touchAction: tool === 'pan' ? 'pan-x pan-y' : 'none' }}
            onPointerDown={down}
            onPointerMove={(e) => {
              const p = panStart.current;
              if (p && p.id === e.pointerId)
                scroll.current?.scrollTo(p.left + p.x - e.clientX, p.top + p.y - e.clientY);
              else if (drag.current) draw(geometry(e));
            }}
            onPointerUp={up}
            onPointerCancel={() => {
              panStart.current = null;
              drag.current = null;
              draw(null);
            }}
          >
            {source.targets.flatMap((t, i) =>
              t.shapes?.map((g, j) => (
                <g key={t.id + j}>
                  <MaskShape
                    shape={g}
                    data-ti={i}
                    data-mi={j}
                    className={i === index ? 'edit-active' : 'edit-mask'}
                    vectorEffect="non-scaling-stroke"
                  />
                  {i === index && tool === 'select' && (
                    <rect
                      data-ti={i}
                      data-mi={j}
                      data-handle="1"
                      x={g.x + g.w - 0.012}
                      y={g.y + g.h - 0.012}
                      width=".024"
                      height=".024"
                      fill="#935327"
                    />
                  )}
                </g>
              )),
            )}
            {tool === 'polygon' && vertices.length > 0 && (
              <polyline
                points={vertices.map((p) => p.join(',')).join(' ')}
                className="edit-draft"
                vectorEffect="non-scaling-stroke"
              />
            )}
            {draft && (
              <MaskShape
                shape={draft}
                className="edit-draft"
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
              />
            )}
          </svg>
        </div>
      </div>
      <div className="source-tools">
        <button disabled={!source.targets[index]} onClick={duplicate}>
          Duplicate target
        </button>
        <button disabled={!source.targets[index]} onClick={remove}>
          Remove target
        </button>
      </div>
      {source.targets.length > 1 && (
        <details>
          <summary>Group targets</summary>
          {source.targets.map((t) => (
            <label key={t.id}>
              <span>
                <input
                  type="checkbox"
                  checked={selected.includes(t.id)}
                  onChange={(e) =>
                    setSelected(
                      e.target.checked ? [...selected, t.id] : selected.filter((x) => x !== t.id),
                    )
                  }
                />{' '}
                {t.answer}
              </span>
            </label>
          ))}
          <button disabled={selected.length < 2} onClick={group}>
            Create one new grouped prompt
          </button>
        </details>
      )}
    </section>
  );
}
