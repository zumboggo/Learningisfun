import { parseCsvRows } from '@/utils/csv-parser';
import {
  blanks,
  projectSource,
  stableKey,
  validateSource,
  type Source,
  type SourceRecord,
} from './generated-sources';
import { privateAsset, readClip, rememberSourceImage } from './pronunciation-pack';
import { mediaUploader } from './card-media-authoring';
type Attachment = { type: string; bytes: string };
export type SourcePackage = {
  format: 'lif-sources';
  version: 1;
  sources: Source[];
  media?: Record<string, Attachment>;
};
export function pastedRows(
  text: string,
  delimiter: string,
  existing: { front: string; back: string }[],
) {
  const sep =
    delimiter || (/\t/.test(text) ? '\t' : text.split('\n')[0].includes(' — ') ? '—' : ',');
  const rows = parseCsvRows(text, sep),
    seen = new Set(existing.map((c) => JSON.stringify([c.front, c.back])));
  let duplicates = 0,
    invalid = 0;
  const cards = rows.flatMap(([f, b, h, ...tags]) => {
    const front = f?.trim(),
      back = b?.trim();
    if (!front && !back) return [];
    if (!front || !back) {
      invalid++;
      return [];
    }
    const k = JSON.stringify([front, back]);
    if (seen.has(k)) {
      duplicates++;
      return [];
    }
    seen.add(k);
    return [
      {
        front,
        back,
        hint: h?.trim() || '',
        tags: tags
          .join(',')
          .split(/[,|]/)
          .map((t) => t.trim())
          .filter(Boolean),
      },
    ];
  });
  return { cards, duplicates, invalid };
}
export async function csvSources(input: string) {
  const [header, ...rows] = parseCsvRows(input.replace(/^\uFEFF/, ''));
  if (!header?.includes('source_text')) throw Error('Cloze CSV needs a source_text column.');
  const result = new Map<string, Source>(),
    originals = new Map<string, string>();
  for (const [index, cells] of rows.entries()) {
    if (!cells.some((v) => v.trim())) continue;
    const r = Object.fromEntries(header.map((k, i) => [k.trim(), cells[i]?.trim() || '']));
    if (!r.source_text) throw Error('Missing sentence on row ' + (index + 2));
    const id = r.source_id || (await stableKey('import', r.source_text)),
      s =
        result.get(id) ||
        ({
          id,
          title: r.title || r.source_text.replace(/\{\{.*?\}\}/g, '…').slice(0, 110),
          kind: 'cloze',
          language: r.language || '',
          text: r.source_text,
          translation: r.translation,
          tags: r.tags?.split('|').filter(Boolean) || [],
          targets: [],
        } as Source);
    if (originals.has(id) && originals.get(id) !== r.source_text)
      throw Error('Rows for a source must agree on the sentence.');
    originals.set(id, r.source_text);
    let text = s.text || '';
    if (!r.source_text.includes('{{')) {
      if (!r.target || r.target.includes('{') || r.target.includes('}'))
        throw Error('Choose an unambiguous target on row ' + (index + 2));
      const parts = blanks(text),
        matches = parts.filter((p) => !p.key && p.text.includes(r.target));
      if (matches.length !== 1 || matches[0].text.split(r.target).length !== 2)
        throw Error('Mark repeated targets with numbered cloze syntax.');
      const key = 'c' + (s.targets.length + 1);
      text = parts
        .map((p) =>
          p.key
            ? '{{' + p.key + '::' + p.text + (p.hint ? '::' + p.hint : '') + '}}'
            : p === matches[0]
              ? p.text.replace(r.target, '{{' + key + '::' + r.target + '}}')
              : p.text,
        )
        .join('');
    }
    s.text = text;
    for (const p of blanks(text)) {
      if (!p.key || s.targets.some((t) => t.key === p.key) || (r.target && p.text !== r.target))
        continue;
      s.targets.push({
        id: r.target_id || (await stableKey('cloze', id, p.key)),
        key: p.key,
        answer: [...new Set(blanks(text).filter(part=>part.key===p.key).map(part=>part.text))].join(' · '),
        hint: r.hint || p.hint || '',
        meaning: r.meaning,
        pronunciation: r.pronunciation,
        example: r.example,
      });
    }
    result.set(id, s);
  }
  return [...result.values()].map(validateSource);
}
function refs(s: Source) {
  return [s.image, ...s.targets.flatMap((t) => [t.audio, t.exampleAudio])].filter(
    (r): r is string => !!r,
  );
}
export function inspectSources(pkg: SourcePackage, records: SourceRecord[]) {
  if (
    pkg.format !== 'lif-sources' ||
    pkg.version !== 1 ||
    !Array.isArray(pkg.sources) ||
    !pkg.sources.length ||
    pkg.sources.length > 500
  )
    throw Error('Choose a version 1 LIF source package.');
  const seen = new Set<string>();
  let added = 0,
    updated = 0,
    archived = 0,
    matches = 0;
  const missing = new Set<string>();
  for (const s of pkg.sources) {
    validateSource(s);
    if (seen.has(s.id)) throw Error('Duplicate source ID ' + s.id);
    seen.add(s.id);
    const old = records.find((r) => r.source.id === s.id),
      ids = new Set(s.targets.map((t) => t.id));
    if (old?.retired.some((id) => ids.has(id)))
      throw Error('Import contains a retired target. Replace it with a fresh identity.');
    for (const t of s.targets) {
      const prev = old?.source.targets.find((item) => item.id === t.id);
      if (!prev) added++;
      else if (
        JSON.stringify(prev) === JSON.stringify(t) &&
        old?.source.text === s.text &&
        old?.source.image === s.image
      )
        matches++;
      else updated++;
    }
    archived += old?.source.targets.filter((t) => !ids.has(t.id)).length || 0;
    for (const ref of refs(s)) if (privateAsset(ref) && !pkg.media?.[ref]) missing.add(ref);
  }
  return { added, updated, archived, matches, missing: [...missing] };
}
export async function exportSources(
  owner: string,
  deck: string,
  sources: Source[],
): Promise<SourcePackage> {
  const media: Record<string, Attachment> = {};
  for (const s of sources) {
    const cards = await projectSource(deck, s, '');
    for (const [i, t] of s.targets.entries())
      for (const ref of [s.image, t.audio, t.exampleAudio]) {
        if (!ref || !privateAsset(ref) || media[ref]) continue;
        const blob = await readClip(owner, { ref, card: cards[i] }, new AbortController().signal);
        const bytes = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result).split(',')[1]);
          r.onerror = reject;
          r.readAsDataURL(blob);
        });
        media[ref] = { type: blob.type, bytes };
      }
  }
  return { format: 'lif-sources', version: 1, sources, media };
}
export async function importMedia(owner: string, deck: string, pkg: SourcePackage) {
  const replacements = new Map<string, string>();
  for (const s of pkg.sources)
    for (const ref of refs(s)) {
      if (!privateAsset(ref) || replacements.has(ref)) continue;
      const a = pkg.media?.[ref];
      if (!a || typeof a.bytes !== 'string' || a.bytes.length > 2_000_000)
        throw Error('Invalid attachment ' + ref);
      const raw = atob(a.bytes),
        bytes = Uint8Array.from(raw, (v) => v.charCodeAt(0));
      let ext: string;
      if (s.image === ref) {
        const m = await createImageBitmap(new Blob([bytes]));
        m.close();
        ext = 'webp';
      } else ext = 'mp3';
      const name = 'media.' + ext,
        file = new File([bytes], name, { type: a.type }),
        k = s.image === ref ? 'image' : 'audio';
      const data = await mediaUploader({ [name]: file })(deck, { [k]: name });
      const id = JSON.parse(data!)[k];
      replacements.set(ref, id);
      if (k === 'image') await rememberSourceImage(owner, deck, id, file);
    }
  return pkg.sources.map((s) => ({
    ...s,
    image: s.image && (replacements.get(s.image) || s.image),
    targets: s.targets.map((t) => ({
      ...t,
      audio: t.audio && (replacements.get(t.audio) || t.audio),
      exampleAudio: t.exampleAudio && (replacements.get(t.exampleAudio) || t.exampleAudio),
    })),
  }));
}
