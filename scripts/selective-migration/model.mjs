import { createHash } from 'node:crypto';
export const hash = (value) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex');
const opaque = (prefix, values) => prefix + hash(values).slice(0, 24);
const norm = (s) =>
  typeof s === 'string'
    ? s.normalize('NFC').trim().toLowerCase().replace(/\s+/gu, ' ')
    : '';
const timestamp = (s) =>
  typeof s === 'string' &&
  /^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(s) &&
  Number.isFinite(Date.parse(s));
const states = ['New', 'Learning', 'Review', 'Relearning'];
export function fsrsSnapshot(w) {
  const state = states.indexOf(w.fsrsState);
  if (state < 0 || !timestamp(w.fsrsDueAt)) return null;
  const ints = [
    w.fsrsIntervalDays,
    w.fsrsLearningSteps,
    w.fsrsRepetitions,
    w.fsrsLapses,
  ];
  if (
    !ints.every((n) => Number.isSafeInteger(n) && n >= 0) ||
    w.fsrsLapses > w.fsrsRepetitions
  )
    return null;
  if (
    !Number.isFinite(w.fsrsStability) ||
    w.fsrsStability < 0 ||
    !Number.isFinite(w.fsrsDifficulty) ||
    w.fsrsDifficulty < 0 ||
    w.fsrsDifficulty > 10
  )
    return null;
  if (
    state === 0 &&
    (w.fsrsRepetitions ||
      w.lastReviewedAt ||
      w.fsrsStability ||
      w.fsrsDifficulty ||
      w.fsrsIntervalDays ||
      w.fsrsLearningSteps)
  )
    return null;
  if (
    state !== 0 &&
    (!w.fsrsRepetitions ||
      !timestamp(w.lastReviewedAt) ||
      !w.fsrsStability ||
      w.fsrsDifficulty < 1 ||
      Date.parse(w.fsrsDueAt) < Date.parse(w.lastReviewedAt))
  )
    return null;
  return {
    state,
    due: new Date(w.fsrsDueAt).toISOString(),
    stability: w.fsrsStability,
    difficulty: w.fsrsDifficulty,
    elapsed_days: 0,
    scheduled_days: w.fsrsIntervalDays,
    learning_steps: w.fsrsLearningSteps,
    reps: w.fsrsRepetitions,
    lapses: w.fsrsLapses,
    ...(state ? { last_review: new Date(w.lastReviewedAt).toISOString() } : {}),
  };
}
function sameState(a, b) {
  return (
    a &&
    Object.keys(b).every((k) => a[k] === b[k]) &&
    Object.keys(a).every((k) => a[k] === b[k])
  );
}
export function planMigration(source, destination, scope) {
  if (
    destination?.format !== 'lif-selected-v1' ||
    scope?.destinationOwner !== destination.owner ||
    !destination.owner ||
    !Array.isArray(destination.cards) ||
    !Array.isArray(destination.episodes)
  )
    throw Error('Invalid or unauthorized destination snapshot.');
  if (source === null)
    return {
      rows: null,
      items: [],
      episodes: null,
      sourceStatus: 'Unavailable',
      counts: null,
    };
  if (
    source.format !== 'chunky-selected-v1' ||
    source.scheduler !== 'ts-fsrs@5.4.0' ||
    source.owner !== scope.sourceOwner ||
    !source.owner ||
    !Array.isArray(source.words) ||
    !Array.isArray(source.episodes)
  )
    throw Error('Unsupported source or owner mismatch.');
  const rows = [],
    items = [],
    seen = new Set(),
    events = new Map();
  for (const w of source.words)
    if (Array.isArray(w.reviews))
      for (const e of w.reviews) {
        if (e?.id) events.set(e.id, (events.get(e.id) || 0) + 1);
      }
  const bySpelling = new Map(),
    byOrigin = new Map();
  const destinationIds = new Set(destination.cards.map((c) => c.id));
  for (const card of destination.cards) {
    if (card.historyOwner && card.historyOwner !== destination.owner)
      throw Error('Destination contains another owner’s learning evidence.');
    const k = norm(card.language) + '|' + norm(card.word);
    const group = bySpelling.get(k) || [];
    group.push(card);
    bySpelling.set(k, group);
    if (card.origin) {
      if (byOrigin.has(card.origin))
        throw Error('Conflicting destination origins.');
      byOrigin.set(card.origin, card);
    }
  }
  const selected = new Map();
  for (const w of source.words) {
    if (!w.id || typeof w.id !== 'string' || seen.has(w.id))
      throw Error('Missing or duplicate source identity.');
    seen.add(w.id);
    const k = JSON.stringify([
      norm(w.language),
      norm(w.word),
      norm(w.pinyin),
      norm(w.meaning),
    ]);
    selected.set(k, 1 + (selected.get(k) || 0));
  }
  for (const w of [...source.words].sort((a, b) => a.id.localeCompare(b.id))) {
    const origin = opaque('cc_', [source.owner, w.id]),
      id = opaque('mv_', [destination.owner, origin]);
    const sense = [
      norm(w.language),
      norm(w.word),
      norm(w.pinyin),
      norm(w.meaning),
    ];
    const row = {
      source: origin,
      kind: 'vocabulary',
      fingerprint: hash(sense),
      action: 'Review',
      reason: '',
      destination: null,
      history: Array.isArray(w.reviews) ? w.reviews.length : null,
      recording: w.recording ? opaque('audio_', [w.recording]) : null,
      bytes: null,
    };
    rows.push(row);
    if (
      w.authorized !== true ||
      (w.owner && w.owner !== source.owner) ||
      w.archivedAt
    ) {
      row.action = 'Excluded';
      row.reason = 'Outside selected authorized active vocabulary';
      continue;
    }
    if (
      sense.some((v) => !v) ||
      !timestamp(w.createdAt) ||
      !timestamp(w.updatedAt)
    ) {
      row.reason = 'Incomplete identity or timestamps';
      continue;
    }
    const card = fsrsSnapshot(w);
    const unstarted =
      !w.fsrsDueAt &&
      !w.lastReviewedAt &&
      (!w.fsrsState || w.fsrsState === 'New') &&
      !w.reviews?.length &&
      [
        w.fsrsRepetitions,
        w.fsrsLapses,
        w.fsrsLearningSteps,
        w.fsrsIntervalDays,
        w.fsrsStability,
        w.fsrsDifficulty,
      ].every((x) => x === undefined || x === 0);
    if (card?.state === 0) {
      row.reason =
        'Explicit due date on an unintroduced word requires a scheduling decision';
      continue;
    }
    if (!card && !unstarted) {
      row.reason = 'Incomplete or inconsistent scheduler evidence';
      continue;
    }
    if (w.buriedUntil && !timestamp(w.buriedUntil)) {
      row.reason = 'Invalid burial timestamp';
      continue;
    }
    const reviews = w.reviews ?? [];
    if (
      !Array.isArray(reviews) ||
      reviews.some(
        (e) =>
          !e?.id ||
          !timestamp(e.at) ||
          !['again', 'hard', 'good', 'easy'].includes(e.rating) ||
          events.get(e.id) !== 1,
      ) ||
      new Set(reviews.map((e) => e.id)).size !== reviews.length
    ) {
      row.reason = 'Invalid historical event identity, time or rating';
      continue;
    }
    const original = byOrigin.get(origin);
    const sameWord = bySpelling.get(sense[0] + '|' + sense[1]) || [];
    const exact = sameWord.filter(
      (c) => norm(c.pinyin) === sense[2] && norm(c.meaning) === sense[3],
    );
    const candidate = original || exact[0];
    if (original && !exact.includes(original)) {
      row.reason = 'Stable origin now identifies different content';
      continue;
    }
    if (
      (sameWord.length && !candidate) ||
      (!original && exact.length > 1) ||
      selected.get(JSON.stringify(sense)) > 1
    ) {
      row.reason = 'Verify the intended vocabulary sense';
      continue;
    }
    if (candidate) {
      row.destination = candidate.id;
      const eventsKey = (list) =>
        list
          .map((e) => JSON.stringify([e?.id, e?.at, e?.rating]))
          .sort()
          .join('\n');
      const competingEvents =
        Array.isArray(candidate.reviews) &&
        Array.isArray(w.reviews) &&
        eventsKey(candidate.reviews) !== eventsKey(w.reviews);
      row.action =
        competingEvents ||
        (candidate.fsrs
          ? !card || !sameState(candidate.fsrs, card)
          : (card?.reps || 0) > 0)
          ? 'Conflicting history'
          : 'Reuse existing';
      row.reason = 'Preserve destination identity and history';
      continue;
    }
    if (destinationIds.has(id)) {
      row.reason = 'Destination identity collision';
      continue;
    }
    const asset =
      w.recording &&
      destination.recordings?.find(
        (a) =>
          a.source === w.recording &&
          a.authorized === true &&
          /^[a-f0-9]{64}$/.test(a.sha256) &&
          a.sha256 === w.recordingDigest &&
          /^pronunciation\/v1\/[a-f0-9]{24}\.mp3$/.test(a.ref),
      );
    row.bytes = asset?.bytes ?? null;
    row.action = 'Optional import';
    row.destination = id;
    row.reason =
      w.recording && !asset
        ? 'Recording unavailable; text and schedule can be retained'
        : 'Validated identity and schedule';
    items.push({
      origin,
      id,
      language: w.language,
      word: w.word,
      meaning: w.meaning,
      pinyin: w.pinyin,
      createdAt: w.createdAt,
      updatedAt: w.updatedAt,
      card,
      recording: asset?.ref,
      example: w.example || '',
      memoryAid: w.memoryAid || '',
      suspended: w.suspended === true,
      buriedUntil: w.buriedUntil || null,
      reviews: reviews.map(({ id, at, rating }) => ({ id, at, rating })),
    });
  }
  const episodes = source.episodes.map((e) => {
    const existing = destination.episodes.find((d) => d.id === e.id),
      permitted =
        e.authorized === true && (!e.owner || e.owner === source.owner);
    const exact =
      existing &&
      /^[a-f0-9]{64}$/.test(e.digest) &&
      e.edition === existing.edition &&
      e.digest === existing.digest;
    const stable =
      Array.isArray(e.lines) &&
      e.lines.length > 0 &&
      e.lines.every(
        (l) =>
          typeof l.id === 'string' &&
          l.id &&
          Array.isArray(l.expressions) &&
          l.expressions.every((x) => typeof x === 'string' && x.length) &&
          new Set(l.expressions).size === l.expressions.length,
      ) &&
      new Set(e.lines.map((l) => l.id)).size === e.lines.length;
    return {
      source: opaque('ep_', [e.id]),
      edition: e.edition,
      action: !permitted
        ? 'Excluded'
        : exact
          ? 'Already present'
          : existing
            ? 'Review edition'
            : stable
              ? 'Dry run only'
              : 'Review identities',
      lines: stable ? e.lines.length : null,
    };
  });
  const counts = {};
  for (const row of rows) counts[row.action] = (counts[row.action] || 0) + 1;
  return { sourceStatus: 'Selected snapshot', rows, counts, episodes, items };
}
