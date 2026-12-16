// Shared browser/server FSRS implementation. No student grades are derived from this schedule.
import {gymArea} from './gym-writing.js';
import { fsrs, createEmptyCard, Rating } from 'ts-fsrs';
export const emptyPilot = () => ({ version: 1, cards: {}, attempts: [] });
export const pilotKey = (userId, classId) => `gym-pilot:v1:${userId}:${classId}`;
const scheduler = fsrs({ request_retention: .9, maximum_interval: 36500, enable_short_term: true, learning_steps: ['1m', '5m'], relearning_steps: ['1m', '5m'] });
export function pilotCard(json) { const c = JSON.parse(json); return { ...c, due: new Date(c.due), last_review: c.last_review ? new Date(c.last_review) : undefined }; }
export function readPilot(json) { if (!json)
    return emptyPilot(); const v = JSON.parse(json); if (v.version !== 1 || !v.cards || !Array.isArray(v.attempts))
    throw Error('Saved pilot data could not be read. It has been preserved.'); for (const value of Object.values(v.cards)) {
    const c = pilotCard(value);
    if (!Number.isFinite(c.due.getTime()) || !Number.isFinite(c.stability) || !Number.isFinite(c.reps))
        throw Error('Saved schedule could not be read. It has been preserved.');
} return v; }
// Gym practice is once per skill per school day, even when a short FSRS step
// falls inside the same workout. The underlying card and its due date are intact.
const day = 86400000, shanghaiOffset = 8 * 3600000;
const dayOf = at => Math.floor((new Date(at).getTime() + shanghaiOffset) / day);
export function pilotReviewDate(card) {
    if (!card.last_review) return card.due;
    const nextDay = (dayOf(card.last_review) + 1) * day - shanghaiOffset;
    return new Date(Math.max(card.due.getTime(), nextDay));
}

const prerequisites = {
    'rhetoric-context-versus-exigence': ['rhetoric-context', 'rhetoric-exigence'],
    'rhetoric-message-versus-purpose': ['rhetoric-message', 'rhetoric-purpose'],
    'rhetoric-audience-values': ['rhetoric-audience'],
};
export function solvedPilotItem(item, state) {
    // Server evidence retains successful variants after the 200-answer window.
    return !!state.evidence?.[item.track]?.variants.includes(item.variant) ||
        state.attempts.some(a => a.itemId === item.id && a.rating >= Rating.Good);
}

export function choosePilot(bank, state, now = new Date(), recent = [], {randomize = false, includeSolved = false} = {}) {
    const today = dayOf(now);
    const practiced = state.attempts.filter(a => dayOf(a.at) === today);
    const excluded = new Set([...recent, ...practiced.map(a => a.track)]);
    const byTrack = new Map();
    for (const item of bank) {
        if (excluded.has(item.track) || (!includeSolved && solvedPilotItem(item, state))) continue;
        if (!byTrack.has(item.track)) byTrack.set(item.track, []);
        byTrack.get(item.track).push(item);
    }

    const demonstrated = track => state.evidence?.[track]?.days.length ||
        state.attempts.some(a => a.track === track && a.feedback.verdict === 'demonstrated');
    const fresh = [], due = [];
    for (const [track, variants] of byTrack) {
        if (!(prerequisites[track] || []).every(demonstrated)) continue;
        const last = state.attempts.findLast(a => a.track === track);
        const card = state.cards[track] && pilotCard(state.cards[track]);
        if (card && pilotReviewDate(card) > now) continue;
        if (!card && !last) fresh.push(track);
        else due.push({
            track, at: card ? card.due.getTime() : Date.parse(last.at),
            unseen: variants.some(i => !state.attempts.some(a => a.itemId === i.id) && !solvedPilotItem(i, state)),
        });
    }

    if (!randomize && !state.attempts.length && !Object.keys(state.cards).length && !Object.keys(state.evidence || {}).length) {
        const warmup = bank.find(i => i.id === 'writing-21-use-v1-1' && fresh.includes(i.track));
        if (warmup) return {item: warmup, reason: 'A quick word-choice warm-up'};
    }

    // Skips don't consume a slot. Reopening the gym doesn't reset the mix.
    const reviewSlot = randomize ? Math.random() < 1/3 : practiced.length % 3 === 2;
    const review = due.length > 0 && (!fresh.length || reviewSlot);
    if (!review && !fresh.length) return null;
    const pick = list => list[randomize ? Math.floor(Math.random() * list.length) : 0];
    let track;
    if (review) {
        const unseen = due.filter(d => d.unseen);
        const options = unseen.length ? unseen : due;
        track = pick(options.sort((a,b) => a.at - b.at)).track;
    } else {
        const areas = new Map(bank.map(i => [i.track, gymArea(i)]));
        const history = state.attempts.map(a => areas.get(a.track));
        fresh.sort((a,b) => history.lastIndexOf(areas.get(a)) - history.lastIndexOf(areas.get(b)));
        track = pick(fresh);
    }
    const variants = byTrack.get(track);
    const last = state.attempts.findLast(a => a.track === track);
    const rhetoric = state.attempts.filter(a => a.track.startsWith('rhetoric-'));
    const recentSources = rhetoric.slice(-2).map(a => a.variant);
    const rank = i => [
        Number(solvedPilotItem(i, state)),
        Number(state.attempts.some(a => a.itemId === i.id)),
        Number(i.variant === last?.variant), Number(recentSources.includes(i.variant)),
        state.attempts.filter(a => a.track === track && a.variant === i.variant).length,
        rhetoric.filter(a => a.variant === i.variant).length,
        rhetoric.findLastIndex(a => a.variant === i.variant),
    ];
    const compare = (a,b) => {
        const ra = rank(a), rb = rank(b);
        for (let j = 0; j < ra.length; j++) if (ra[j] !== rb[j]) return ra[j] - rb[j];
        return 0;
    };
    variants.sort(compare);
    const item = pick(variants.filter(i => compare(i, variants[0]) === 0));
    return {item, reason: review ? 'Ready to revisit' : 'A small new challenge'};
}
export function recordPilot(state, item, attempt) {
    if (state.attempts.some(a => a.id === attempt.id))
        return state;
    const now = new Date(attempt.at), card = state.cards[item.track] ? pilotCard(state.cards[item.track]) : createEmptyCard(now);
    if (![1, 2, 3, 4].includes(attempt.rating))
        throw Error('Choose a valid retrieval rating.');
    // Uncertainty leaves retention unchanged; supported retrieval cannot receive Good/Easy.
    if (attempt.feedback.verdict === 'uncertain')
        return { ...state, draft: undefined, attempts: [...state.attempts, { ...attempt, rating: 0, track: item.track, variant: item.variant, itemId: item.id }] };
    const rating = attempt.feedback.verdict === 'needs-practice' ? Rating.Again : attempt.supported ? Math.min(attempt.rating, Rating.Hard) : attempt.rating;
    const next = scheduler.repeat(card, now)[rating].card;
    return { ...state, draft: undefined, cards: { ...state.cards, [item.track]: JSON.stringify(next) }, attempts: [...state.attempts, { ...attempt, rating, track: item.track, variant: item.variant, itemId: item.id }] };
}
export function pilotEvidence(state, track) {
    const attempts = state.attempts.filter(a => a.track === track), success = attempts.filter(a => !a.supported && a.assessor === 'ai' && a.feedback.verdict === 'demonstrated' && a.rating >= 3);
    const saved=state.evidence?.[track];
    const days = new Set([...(saved?.days||[]),...success.map(a => new Date(a.at).toLocaleDateString('en-CA',{timeZone:'Asia/Shanghai'}))]).size, variants = new Set([...(saved?.variants||[]),...success.map(a => a.variant)]).size;
    const milestone = days >= 3 && (track.startsWith('vocab-') || variants >= 2);
    const card = state.cards[track] ? pilotCard(state.cards[track]) : null;
    const status = attempts.at(-1)?.feedback.verdict === 'uncertain' ? 'Awaiting review' : !card ? 'Not started' : attempts.at(-1)?.rating === 1 ? 'Needs another look' : card.scheduled_days >= 14 ? 'Longer spacing' : 'Building';
    return { days, variants, milestone, status, card, attempts };
}
