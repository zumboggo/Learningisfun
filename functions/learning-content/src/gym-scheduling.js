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
export function choosePilot(bank, state, now = new Date(), recent = []) {
    const tracks = [...new Set(bank.map(i => i.track))];
    const prerequisites = { 'rhetoric-context-versus-exigence': ['rhetoric-context', 'rhetoric-exigence'], 'rhetoric-message-versus-purpose': ['rhetoric-message', 'rhetoric-purpose'], 'rhetoric-audience-values': ['rhetoric-audience'] };
    const eligible = tracks.filter(t => !recent.slice(-2).includes(t) && (prerequisites[t] || []).every(p => (state.evidence?.[p]?.days?.length || state.attempts.some(a => a.track === p && a.feedback.verdict === 'demonstrated'))));
    const due = eligible.filter(t => state.cards[t] && pilotCard(state.cards[t]).due <= now).sort((a, b) => pilotCard(state.cards[a]).due.getTime() - pilotCard(state.cards[b]).due.getTime());
    // A first mixed workout begins with a concrete, familiar word-choice task.
    // Respect filtered banks, existing schedules, and all previous practice.
    if (!state.attempts.length && !Object.keys(state.cards).length && !Object.keys(state.evidence || {}).length) {
        const warmup = bank.find(i => i.id === 'writing-21-use-v1-1' && eligible.includes(i.track));
        if (warmup) return {item: warmup, reason: 'A quick word-choice warm-up'};
    }
    const fresh = eligible.filter(t => !state.cards[t]);
    // FSRS owns review timing. Fresh work rotates across areas; due work comes first.
    const areaHistory=state.attempts.map(a=>bank.find(i=>i.track===a.track)).filter(Boolean).map(gymArea);
    const freshAreas=[...new Set(fresh.map(t=>gymArea(bank.find(i=>i.track===t))))];
    freshAreas.sort((a,b)=>areaHistory.lastIndexOf(a)-areaHistory.lastIndexOf(b));
    const newTrack=fresh.find(t=>gymArea(bank.find(i=>i.track===t))===freshAreas[0]);
    const track=due[0]||newTrack,reason=due.length?'Ready to revisit':'A small new challenge';
    if (!track)
        return null;
    const variants = bank.filter(i => i.track === track), last = state.attempts.findLast(a => a.track === track);
    const rhetoric = state.attempts.filter(a => a.track.startsWith('rhetoric-'));
    const recentSources = rhetoric.slice(-2).map(a => a.variant);
    // Rotate across the entire history, not just the last example for this skill.
    // Avoid immediate source repetition; then prefer under-practiced and unseen sources.
    const rank = (i) => [
        Number(i.variant === last?.variant), Number(recentSources.includes(i.variant)),
        state.attempts.filter(a => a.track === track && a.variant === i.variant).length,
        rhetoric.filter(a => a.variant === i.variant).length,
        rhetoric.findLastIndex(a => a.variant === i.variant),
    ];
    variants.sort((a, b) => { const ra = rank(a), rb = rank(b); for (let j = 0; j < ra.length; j++)
        if (ra[j] !== rb[j])
            return ra[j] - rb[j]; return 0; });
    return { item: variants[0], reason };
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
