import { tagsIn } from './model';
import type { ExportFile } from './capacities-files';

const markdown = /\.(?:md|markdown)$/i;
const image = /\.(?:jpe?g|png|gif|webp|avif|heic|bmp|tiff?|svg)$/i;
const clean = (s: string) => s.trim().replace(/^(['"])(.*)\1$/, '$2').trim();
const normalized = (s: string) => s.normalize('NFC').toLowerCase();
const stem = (path: string) => path.split('/').at(-1)!.replace(markdown, '');
const kindKey = (name: string) => normalized(name).replace(/[\s_-]/g, '');
type Kind = 'Page' | 'Daily note' | 'Template' | 'Other';
type Reference = { target: string; path?: string; issue?: string };
export interface PreviewNote {
  path: string;
  title: string;
  kind: Kind;
  day?: string;
  tags: string[];
  excerpt: string;
  links: Reference[];
  issues: string[];
}

// Read simple scalars and lists only. Treat everything as text, never as executable YAML or HTML.
function describe(path: string, raw: string) {
  const text = raw.replace(/\r\n?/g, '\n');
  const header = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(text);
  const front = header?.[1] ?? '';
  const body = text.slice(header?.[0].length ?? 0);
  const fields = new Map<string, string>();
  const tags: string[] = [];
  let list = false;
  for (const line of front.split('\n')) {
    const pair = /^([\w -]+):[ \t]*(.*)$/.exec(line);
    if (pair && !/^\s*-/.test(line)) {
      const key = kindKey(pair[1]);
      fields.set(key, clean(pair[2]));
      list = key === 'tags';
      if (list) tags.push(...pair[2].replace(/^\[(.*)\]$/, '$1').split(','));
    } else if (list && /^\s*-\s+/.test(line)) {
      tags.push(line.replace(/^\s*-\s+/, ''));
    } else list = false;
  }

  const title = fields.get('title') || body.match(/^#[ \t]+([^\n]+)/m)?.[1]?.trim() || stem(path);
  const folders = path.split('/').slice(0, -1).map(kindKey);
  const type = kindKey(fields.get('type') || fields.get('objecttype') || '');
  const hint = type || folders.at(-1) || 'page';
  const kind: Kind = folders.includes('templates') || /^templates?$/.test(hint) ? 'Template'
    : /^daily(notes?)?$/.test(hint) ? 'Daily note'
    : /^(page|atomicnote)s?$/.test(hint) ? 'Page' : 'Other';
  const issues: string[] = [];
  let day: string | undefined;
  if (kind === 'Daily note') {
    const dates = new Set([fields.get('date'), fields.get('day'), stem(path), title]
      .map(s => s?.match(/^(\d{4}-\d\d-\d\d)(?=$|T|\s)/)?.[1]).filter(Boolean));
    const candidate = [...dates][0];
    const instant = new Date(candidate + 'T12:00:00Z');
    if (dates.size === 1 && !isNaN(instant.getTime()) && instant.toISOString().slice(0,10) === candidate) {
      day = candidate;
    } else issues.push('Check the daily note date');
  }
  if (kind === 'Other') issues.push('Check the object type');
  if (text.startsWith('---\n') && !header) issues.push('Check the metadata');
  const allTags = [...new Set([...tags.map(t => normalized(clean(t).replace(/^#/, ''))), ...tagsIn(body)].filter(Boolean))];
  if (allTags.includes('todo')) issues.push('Contains #Todo · kept out of Planning');
  return { path, title, kind, day, tags: allTags, body, excerpt: body.trim().slice(0, 600), issues };
}

function relativePath(source: string, target: string) {
  const pieces = source.split('/').slice(0, -1);
  for (const part of target.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (!pieces.length) return;
      pieces.pop();
    } else pieces.push(part);
  }
  return pieces.join('/');
}

function linkResolver(paths: Map<string, ExportFile>) {
  const names = new Map<string, string[]>();
  for (const path of paths.keys()) {
    const key = normalized(stem(path));
    const matches = names.get(key) ?? [];
    matches.push(path);
    names.set(key, matches);
  }
  return (source: string, raw: string, wiki: boolean, embed: boolean): Reference | undefined => {
    if (raw.length > 4096) return { target: 'Long URL or embedded data', issue: 'Not opened' };
    let target = raw.trim().replace(/\s+"[^"]*"$/, '').replace(/^<(.*)>$/, '$1').split(/[?#]/)[0];
    if (!target) return;
    try { target = decodeURIComponent(target).normalize('NFC'); } catch { /* Literal percent in filename. */ }
    if (/^[a-z][a-z\d+.-]*:|^\/\//i.test(target)) {
      return embed ? { target: 'External media', issue: 'Not fetched' } : undefined;
    }
    if (/^\/|[\\\0]/.test(target)) return { target, issue: 'Check path' };
    const local = relativePath(source, target);
    if (!local) return { target, issue: 'Outside export' };
    const candidates = [local, local + '.md', local + '.markdown'].filter(p => paths.has(p));
    if (!candidates.length && wiki && !target.includes('/')) {
      const matches = names.get(normalized(stem(target))) ?? [];
      if (matches.length === 1) return { target, path: matches[0] };
      if (matches.length > 1) return { target, issue: 'Ambiguous' };
    }
    if (candidates.length !== 1) return { target, issue: candidates.length ? 'Ambiguous' : 'Missing' };
    return { target, path: candidates[0] };
  };
}

export async function inspectCapacities(files: ExportFile[], occupied: Set<string>, signal?: AbortSignal) {
  signal?.throwIfAborted();
  if (files.length > 25_000) throw Error('Choose one space at a time, up to 25,000 files.');
  const paths = new Map<string, ExportFile>();
  for (const file of files) {
    const path = file.path.normalize('NFC');
    if (/[\\\0]/.test(path) || path.split('/').some(p => !p || p === '.' || p === '..')) {
      throw Error('Unsafe file path in export. Check the original export.');
    }
    if (/(^|\/)(__MACOSX\/|\.DS_Store$|\._)/.test(path)) continue;
    if (paths.has(path)) throw Error('Duplicate file path. Choose one space at a time.');
    paths.set(path, file);
  }
  const resolve = linkResolver(paths);
  const notes: PreviewNote[] = [];
  const images = new Map([...paths].filter(([path]) => image.test(path)));
  const referenced = new Set<string>();
  const keys = new Map<string, PreviewNote[]>();
  const tags = new Set<string>();
  const otherFiles: string[] = [];
  let remaining = 50_000_000, linksChecked = 0, matched = 0, unresolved = 0;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  for (const [path, file] of paths) {
    signal?.throwIfAborted();
    if (!markdown.test(path)) {
      if (!images.has(path)) otherFiles.push(path);
      continue;
    }
    const bytes = await file.read(Math.min(remaining, 2_000_000));
    remaining -= bytes.length;
    let text: string;
    try { text = decoder.decode(bytes); }
    catch { throw Error('A Markdown file is not valid UTF-8. Check the exported text encoding.'); }
    const { body, ...info } = describe(path, text);
    const note: PreviewNote = { ...info, links: [] };
    notes.push(note);
    for (const tag of note.tags) tags.add(tag);
    if (note.day && occupied.has(note.day)) note.issues.push('This day already has LIF notes on this device');
    const key = note.kind + ':' + (note.day || normalized(note.title));
    const group = keys.get(key) ?? [];
    group.push(note);
    keys.set(key, group);

    // Common Markdown links with one level of parentheses, plus wiki links and embeds.
    const pattern = /(!?)\[\[([^\[\]\n]+)\]\]|(!?)\[[^\[\]\n]*\]\(((?:[^()\n]|\([^()\n]*\))*)\)/g;
    for (const m of body.matchAll(pattern)) {
      if (++linksChecked > 100_000) throw Error('Too many links for one preview. Choose a smaller folder.');
      const ref = resolve(path, m[2]?.split('|')[0] ?? m[4], !!m[2], !!(m[1] || m[3]));
      if (!ref) continue;
      note.links.push(ref);
      if (ref.path) {
        matched++;
        if (images.has(ref.path)) referenced.add(ref.path);
      } else unresolved++;
    }
  }
  if (!notes.length) throw Error('No Markdown notes found. Choose a full Capacities export with .md files.');
  for (const group of keys.values()) {
    if (group.length > 1) for (const note of group) note.issues.push(note.day ? 'Multiple notes for this date' : 'Repeated title');
  }
  const unlinked = [...images.keys()].filter(path => !referenced.has(path));
  return { notes, images, tags, matched, unresolved, unlinked, otherFiles };
}

export type CapacitiesPreview = Awaited<ReturnType<typeof inspectCapacities>>;
