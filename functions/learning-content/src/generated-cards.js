// The editor, offline projection and server all use this representation.
const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
const safeImage = (ref) =>
  /^clip_[a-f0-9]{30}$/.test(ref) || /^atlas\/v1\/[a-z0-9-]+\.webp$/.test(ref);
export function blanks(text) {
  const parts = [],
    pattern = /\{\{c(\d+)::([^{}]+?)\}\}/g;
  let start = 0;
  for (const match of text.matchAll(pattern)) {
    const [answer, hint, ...rest] = match[2].split('::');
    if (!answer.trim() || rest.length || Number(match[1]) < 1)
      throw Error('Each hidden phrase needs a positive number and an answer.');
    parts.push(
      { text: text.slice(start, match.index) },
      { key: 'c' + match[1], text: answer, hint: hint || '' },
    );
    start = match.index + match[0].length;
  }
  parts.push({ text: text.slice(start) });
  if (parts.some((p) => !p.key && /[{}]{2}/.test(p.text)))
    throw Error('Finish or remove the incomplete cloze mark.');
  return parts;
}
export function validateSource(s) {
  if (
    !s ||
    typeof s.id !== 'string' ||
    !idPattern.test(s.id) ||
    !['cloze', 'image'].includes(s.kind) ||
    typeof s.title !== 'string' ||
    !s.title.trim() ||
    s.title.length > 200
  )
    throw Error('Give this source a title and a valid identity.');
  if (!Array.isArray(s.targets) || s.targets.length > 80 || JSON.stringify(s).length > 180000)
    throw Error('Use up to 80 targets per source.');
  if (
    !s.targets.every(
      (t) =>
        t &&
        typeof t.id === 'string' &&
        idPattern.test(t.id) &&
        typeof t.answer === 'string' &&
        t.answer.trim(),
    ) ||
    new Set(s.targets.map((t) => t.id)).size !== s.targets.length
  )
    throw Error('Each target needs its own identity and answer.');
  for (const v of [s.text, s.instructions, s.attribution, s.translation, s.language])
    if (v !== undefined && (typeof v !== 'string' || v.length > 8000))
      throw Error('A source field is too long.');
  if (s.seconds !== undefined && (!Number.isInteger(s.seconds) || s.seconds < 0 || s.seconds > 120))
    throw Error('Use a recall time between 0 and 120 seconds.');
  if (
    s.tags !== undefined &&
    (!Array.isArray(s.tags) ||
      s.tags.length > 25 ||
      s.tags.some((tag) => typeof tag !== 'string' || tag.length > 80))
  )
    throw Error('Invalid source tags.');
  for (const t of s.targets) {
    for (const [k, v] of Object.entries(t)) {
      if (k === 'shapes' || v === undefined) continue;
      if (typeof v !== 'string' || v.length > 1200) throw Error('Invalid target field.');
    }
    for (const k of ['anchorX', 'anchorY'])
      if (t[k] !== undefined && (!Number.isFinite(+t[k]) || +t[k] < 0 || +t[k] > 1))
        throw Error('Location anchors must fall within the image.');
    for (const ref of [t.audio, t.exampleAudio])
      if (ref && !/^(?:clip_[a-f0-9]{30}|pronunciation\/v1\/[a-f0-9]{24}\.mp3)$/.test(ref))
        throw Error('Select an associated pronunciation recording.');
  }
  if (s.kind === 'cloze') {
    const parts = blanks(s.text || ''),
      keys = new Set(parts.filter((p) => p.key).map((p) => p.key));
    if (keys.size !== s.targets.length || s.targets.some((t) => !keys.delete(t.key)))
      throw Error('Each numbered cloze must match one target.');
    for(const target of s.targets){const words=[...new Set(parts.filter(p=>p.key===target.key).map(p=>p.text))];if(target.answer!==words.join(' · '))throw Error('The cloze answer must match the hidden phrase or group.');}
  } else {
    if (!safeImage(s.image || '') || !Number.isFinite(s.aspect) || s.aspect < 0.08 || s.aspect > 12)
      throw Error('Select a supported source image.');
    for (const t of s.targets) {
      if (!Array.isArray(t.shapes) || !t.shapes.length || t.shapes.length > 24)
        throw Error('Draw at least one mask per target.');
      for (const g of t.shapes) {
        if (
          g.type === 'polygon' &&
          (!Array.isArray(g.vertices) ||
            g.vertices.length < 3 ||
            g.vertices.length > 40 ||
            g.vertices.some(
              (p) =>
                !Array.isArray(p) ||
                p.length !== 2 ||
                p.some((n) => !Number.isFinite(n) || n < 0 || n > 1),
            ))
        )
          throw Error('A polygon needs 3 to 40 points within its bounds.');
        if (
          !['rect', 'ellipse', 'polygon'].includes(g.type) ||
          ![g.x, g.y, g.w, g.h].every(Number.isFinite) ||
          g.x < 0 ||
          g.y < 0 ||
          g.w <= 0 ||
          g.h <= 0 ||
          g.x + g.w > 1.000001 ||
          g.y + g.h > 1.000001
        )
          throw Error('Masks must fit inside the source image.');
      }
    }
  }
  return s;
}
export async function stableKey(deck, source, target) {
  const bytes = new TextEncoder().encode(JSON.stringify([deck, source, target]));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return (
    (target ? 'g_' : 'n_') +
    Array.from(hash.slice(0, 16), (n) => n.toString(16).padStart(2, '0')).join('')
  );
}
export async function projectSource(deckId, s, createdAt) {
  validateSource(s);
  const parts = s.kind === 'cloze' ? blanks(s.text) : [];
  const masks =
    s.kind === 'image'
      ? s.targets.map((t) => ({
          id: t.id,
          shapes: t.shapes,
          anchor: t.anchorX && t.anchorY ? [+t.anchorX, +t.anchorY] : undefined,
        }))
      : undefined;
  return Promise.all(
    s.targets.map(async (t, index) => {
      const front =
        s.kind === 'cloze'
          ? parts
              .map((p) =>
                p.key && (p.key === t.key || s.hideAll)
                  ? '［' + (p.hint || (p.key === t.key ? t.hint : '') || '…') + '］'
                  : p.text,
              )
              .join('')
          : s.instructions || 'Identify the marked location.';
      const full = parts.map((p) => p.text).join('');
      const m = {
        language: s.language,
        translationLanguage: 'en',
        pronunciation: t.pronunciation,
        example: t.example || full,
        exampleTranslation: t.exampleTranslation || s.translation,
        source: s.attribution,
        image: s.image,
        audio: t.audio,
        exampleAudio: t.exampleAudio,
        generated: {
          sourceId: s.id,
          targetId: t.id,
          kind: s.kind,
          answer: t.answer,
          meaning: t.meaning,
          detail: t.detail,
          capital: t.capital,
          aspect: s.aspect,
          masks,
          hideAll: !!s.hideAll,
          seconds: s.seconds,
        },
      };
      return {
        $id: await stableKey(deckId, s.id, t.id),
        deckId,
        front,
        back: [t.answer, t.pronunciation, t.meaning, t.detail].filter(Boolean).join('\n\n'),
        frontMarkdown: front,
        backMarkdown: '',
        hint: t.hint || '',
        tags: ['generated:' + s.kind, ...(s.tags || [])],
        sortOrder: index,
        createdAt,
        languageMedia: JSON.stringify(m),
      };
    }),
  );
}
