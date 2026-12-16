import { useEffect, useRef, useState } from 'react';
import { readClip, discardClip } from '@/services/pronunciation-pack';
import type { FlashcardCard } from '@/types';
import type { Generated, Mask } from '@/services/generated-sources';
type CardRef = Pick<FlashcardCard, 'deckId' | '$id'>;
type Cached = { url: Promise<string>; uses: number };
const images = new Map<string, Cached>();
export function useStudyImage(owner: string, card: CardRef, ref: string) {
  const [loaded, setLoaded] = useState({ key: '', url: '' }),
    key = JSON.stringify([owner, ref]);
  useEffect(() => {
    let live = true,
      entry = images.get(key);
    if (!entry) {
      const url = readClip(owner, { card, ref }, new AbortController().signal).then((blob) =>
        URL.createObjectURL(blob),
      );
      entry = { url, uses: 0 };
      images.set(key, entry);
    }
    const current = entry;
    current.uses++;
    current.url
      .then((url) => {
        if (live) setLoaded({ key, url });
      })
      .catch(() => {
        if (images.get(key) === current) images.delete(key);
        if (live) setLoaded({ key, url: 'error' });
      });
    return () => {
      live = false;
      current.uses--;
      for (const [id, v] of images) {
        if (images.size <= 5) break;
        if (!v.uses) {
          images.delete(id);
          v.url.then((url) => URL.revokeObjectURL(url)).catch(() => {});
        }
      }
    };
  }, [key, owner, ref, card.$id, card.deckId]);
  return loaded.key === key ? loaded.url : '';
}
export function MaskShape({ shape, ...props }: { shape: Mask } & React.SVGProps<SVGElement>) {
  const { x, y, w, h } = shape;
  if (shape.type === 'polygon')
    return (
      <polygon
        {...(props as React.SVGProps<SVGPolygonElement>)}
        points={shape.vertices?.map(([a, b]) => x + a * w + ',' + (y + b * h)).join(' ')}
      />
    );
  return shape.type === 'ellipse' ? (
    <ellipse
      {...(props as React.SVGProps<SVGEllipseElement>)}
      cx={x + w / 2}
      cy={y + h / 2}
      rx={w / 2}
      ry={h / 2}
    />
  ) : (
    <rect {...(props as React.SVGProps<SVGRectElement>)} x={x} y={y} width={w} height={h} />
  );
}
type View = { z: number; x: number; y: number };
const fit: View = { z: 1, x: 0, y: 0 };
function frame(z: number, x: number, y: number): View {
  const size = 1 / Math.max(1, Math.min(7, z));
  return {
    z: 1 / size,
    x: Math.min(1 - size, Math.max(0, x - size / 2)),
    y: Math.min(1 - size, Math.max(0, y - size / 2)),
  };
}
export function SourceFigure({
  owner,
  card,
  image,
  g,
  revealed,
  mode = 'source',
  ready,
  onLocate,
  onExplore,
}: {
  owner: string;
  card: CardRef;
  image: string;
  g: Generated;
  revealed: boolean;
  mode?: 'source' | 'one' | 'all' | 'locate' | 'explore';
  ready?: (v: boolean) => void;
  onLocate?: () => void;
  onExplore?: (id: string) => void;
}) {
  const url = useStudyImage(owner, card, image),
    [view, setView] = useState(fit),
    [feedback, setFeedback] = useState(''),
    [loaded, load] = useState(false);
  const svg = useRef<SVGSVGElement>(null),
    points = useRef(new Map<number, [number, number]>()),
    moved = useRef(false),
    lastTap = useRef(0);
  const active = g.masks?.find((t) => t.id === g.targetId)?.shapes[0],
    locate = mode === 'locate' && !revealed,
    explore = mode === 'explore';
  function focus() {
    if (active)
      setView(
        frame(Math.min(2.6, 0.91 / active.w), active.x + active.w / 2, active.y + active.h / 2),
      );
  }
  useEffect(() => {
    setView(fit);
    setFeedback('');
    if (window.innerWidth < 500 && !locate && !explore && active) focus();
  }, [g.targetId, mode]);
  useEffect(() => {
    load(false);
    ready?.(false);
  }, [url, ready]);
  function choose(id: string) {
    if (explore) onExplore?.(id);
    else if (locate) {
      if (id === g.targetId) {
        setFeedback('Found it');
        onLocate?.();
      } else setFeedback('Try another location');
    }
  }
  function coords(e: React.PointerEvent) {
    const b = svg.current!.getBoundingClientRect();
    return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height] as [number, number];
  }
  function move(e: React.PointerEvent) {
    const p = points.current,
      prev = p.get(e.pointerId);
    if (!prev) return;
    const [x, y] = coords(e);
    if (Math.hypot(x - prev[0], y - prev[1]) < 0.003) return;
    moved.current = true;
    const other = [...p].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const ratio =
        Math.hypot(x - other[0], y - other[1]) /
        Math.max(0.005, Math.hypot(prev[0] - other[0], prev[1] - other[1]));
      setView((v) => {
        const z = Math.max(1, Math.min(7, v.z * ratio));
        return frame(
          z,
          v.x + (prev[0] + other[0]) / (2 * v.z) + (1 - x - other[0]) / (2 * z),
          v.y + (prev[1] + other[1]) / (2 * v.z) + (1 - y - other[1]) / (2 * z),
        );
      });
    } else
      setView((v) => frame(v.z, v.x + (0.5 + prev[0] - x) / v.z, v.y + (0.5 + prev[1] - y) / v.z));
    p.set(e.pointerId, [x, y]);
  }
  return (
    <div data-map="" className="map-reader">
      <div className="source-figure" style={{ aspectRatio: g.aspect || 1.5 }}>
        {url && url !== 'error' ? (
          <svg
            ref={svg}
            role="group"
            aria-label="Study diagram"
            viewBox={[view.x, view.y, 1 / view.z, 1 / view.z].join(' ')}
            preserveAspectRatio="none"
            style={{ touchAction: 'none' }}
            onPointerDown={(e) => {
              if (!points.current.size) moved.current = false;
              points.current.set(e.pointerId, coords(e));
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={move}
            onPointerCancel={(e) => points.current.delete(e.pointerId)}
            onPointerUp={(e) => {
              points.current.delete(e.pointerId);
              if (moved.current) return;
              const id = document
                .elementFromPoint(e.clientX, e.clientY)
                ?.closest('[data-choice]')
                ?.getAttribute('data-choice');
              if (id && (locate || explore)) {
                choose(id);
                return;
              }
              const now = performance.now();
              if (now - lastTap.current < 330) {
                const [x, y] = coords(e);
                setView(view.z > 1 ? fit : frame(2.5, x, y));
              }
              lastTap.current = now;
            }}
          >
            <image
              href={url}
              width="1"
              height="1"
              preserveAspectRatio="none"
              onLoad={() => {
                load(true);
                ready?.(true);
              }}
              onError={() => {
                load(false);
                ready?.(false);
                const id = JSON.stringify([owner, image]),
                  entry = images.get(id);
                images.delete(id);
                entry?.url.then((v) => URL.revokeObjectURL(v)).catch(() => {});
                void discardClip(owner, image).catch(() => {});
                setFeedback('Image could not be opened.');
              }}
            />
            {g.masks?.map((t, n) => {
              const target = t.id === g.targetId,
                hideAll = mode === 'all' || (mode === 'source' && g.hideAll) || mode === 'locate',
                selectable = locate || explore;
              return (
                <g
                  key={t.id}
                  data-choice={t.id}
                  role={selectable ? 'button' : undefined}
                  tabIndex={selectable ? 0 : undefined}
                  aria-label={selectable ? 'Location ' + (n + 1) : undefined}
                  onKeyDown={(e) => {
                    if (selectable && [' ', 'Enter'].includes(e.key)) {
                      e.preventDefault();
                      e.stopPropagation();
                      choose(t.id);
                    }
                  }}
                >
                  {(target || hideAll || explore) &&
                    t.shapes.map((shape, i) => (
                      <MaskShape
                        key={i}
                        shape={shape}
                        className={
                          explore
                            ? 'map-hit'
                            : locate
                              ? 'mask-other'
                              : target
                                ? revealed
                                  ? 'mask-shown'
                                  : 'mask-active'
                                : 'mask-other'
                        }
                        vectorEffect="non-scaling-stroke"
                      />
                    ))}
                  {selectable && t.anchor && (
                    <ellipse
                      cx={t.anchor[0]}
                      cy={t.anchor[1]}
                      rx=".007"
                      ry=".009"
                      fill="#ae6844"
                      stroke="#fffaf1"
                      vectorEffect="non-scaling-stroke"
                    />
                  )}
                </g>
              );
            })}
          </svg>
        ) : (
          <p role="status">
            {url === 'error'
              ? 'Image unavailable. Download the source while online.'
              : 'Opening image…'}
          </p>
        )}
      </div>
      {loaded && (
        <div className="map-actions">
          <button
            aria-label="Zoom in on map"
            onClick={() => setView((v) => frame(v.z * 1.6, v.x + 0.5 / v.z, v.y + 0.5 / v.z))}
          >
            ＋
          </button>
          <button onClick={() => setView(fit)}>Fit</button>
          {!locate && !explore && <button onClick={focus}>Frame target</button>}
        </div>
      )}
      {feedback && <small role="status">{feedback}</small>}
    </div>
  );
}
