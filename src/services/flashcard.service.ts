import { isStudyDay, loadReviewCalendar, reviewTime, startOfDay } from './review-calendar';
import {ensureDeckCards} from './flashcard-cache';
import { databases, DATABASE_ID, COLLECTIONS } from '@/lib/appwrite';
import { db, SIGN_OUT_LOCK } from '@/db/schema';
import { generateId, getTimestamp, parseTags } from '@/utils/helpers';
import { addToQueue, processQueue } from './sync.service';
import {
  createNewCard,
  scheduleReview,
  getCardFromState,
  cardToJson,
  getCardStatus,
  getNextDueDate,
  getCardReviewFields,
  toFsrsRating,
} from '@/lib/fsrs';
import type {
  FlashcardDeck,
  FlashcardCard,
  DeckAssignment,
  CardReview,
  FlashcardReviewEvent,
  FlashcardStudySession,
  StudentCardState,
  StudentDeckNote,
  ReviewRating,
  CsvMapping,
} from '@/types';
import { joinBackValues, parseCsvContent, readFileAsText } from '@/utils/csv-parser';
import { executeLearningContent } from './learning-content.service';

export async function createDeck(
  creatorId: string,
  title: string,
  description: string,
  type: 'teacher' | 'personal',
): Promise<FlashcardDeck> {
  const id = generateId();
  const now = getTimestamp();
  const deck: FlashcardDeck = {
    $id: id,
    creatorId,
    title,
    description,
    type,
    status: 'draft',
    createdAt: now,
    updatedAt: now,
  };

  await db.flashcard_decks.put(deck);
  try {
    await databases.createDocument(DATABASE_ID, COLLECTIONS.flashcard_decks, id, {
      creatorId,
      title,
      description,
      type,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    });
  } catch {
    await addToQueue(creatorId, 'deck', id, 'create', deck);
  }

  return deck;
}

export async function addCard(
  deckId: string,
  front: string,
  back: string,
  options: { hint?: string; tags?: string[]; languageMedia?:string } = {},
): Promise<FlashcardCard> {
  const existingCards = await db.flashcard_cards.where('deckId').equals(deckId).toArray();
  const sortOrder = existingCards.length;
  const id = generateId();
  const card: FlashcardCard = {
    $id: id,
    deckId,
    front,
    back,
    ...(options.languageMedia ? {languageMedia:options.languageMedia} : {}),
    frontMarkdown: front,
    backMarkdown: back,
    hint: options.hint || '',
    tags: options.tags || [],
    sortOrder,
    createdAt: getTimestamp(),
  };

  await db.flashcard_cards.put(card);
  try {
    await databases.createDocument(DATABASE_ID, COLLECTIONS.flashcard_cards, id, {
      deckId,
      front,
      back,
      ...(card.languageMedia ? {languageMedia:card.languageMedia} : {}),
      frontMarkdown: card.frontMarkdown,
      backMarkdown: card.backMarkdown,
      hint: card.hint,
      tags: card.tags,
      sortOrder,
      createdAt: card.createdAt,
    });
  } catch {
    const owner=await db.flashcard_decks.get(deckId);
    await addToQueue(owner?.creatorId||'', 'card', id, 'create', card);
  }

  await touchDeckRevision(deckId);
  return card;
}

export async function touchDeckRevision(deckId:string):Promise<void>{
 const deck=await db.flashcard_decks.get(deckId);if(!deck)return;
 const updatedAt=getTimestamp();await db.flashcard_decks.update(deckId,{updatedAt});
 try{await databases.updateDocument(DATABASE_ID,COLLECTIONS.flashcard_decks,deckId,{updatedAt});}
 catch{await addToQueue(deck.creatorId,'deck',deckId,'update',{$id:deckId,updatedAt});}
}

export async function importDeckFromCsv(
  creatorId: string,
  title: string,
  file: File,
  mapping: CsvMapping,
  type: 'teacher' | 'personal' = 'personal',
  files:import('./card-media-authoring').SelectedFiles={},
): Promise<{ deck: FlashcardDeck; cards: FlashcardCard[] }> {
  const content = await readFileAsText(file);
  const preview = parseCsvContent(content, mapping);

  const deck = await createDeck(creatorId, title, `Imported from ${file.name}`, type);
  const cards: FlashcardCard[] = [];
  const {csvMedia}=await import('./card-media');
  const upload=(await import('./card-media-authoring')).mediaUploader(files);

  for (const row of preview.rows) {
    const front = row[mapping.front] || '';
    const back = joinBackValues(row, mapping.back);
    const hint = mapping.hint ? row[mapping.hint] || '' : '';
    const tags = mapping.tags ? parseTags(row[mapping.tags]) : [];
    const source = mapping.source ? row[mapping.source] || '' : '';
    if (source && !tags.includes(source)) tags.push(source);
    if (front && back) {
      const card = await addCard(deck.$id, front, back, { hint, tags,languageMedia:await upload(deck.$id,csvMedia(row)) });
      cards.push(card);
    }
  }

  return { deck, cards };
}

export async function assignDeck(
  deckId: string,
  classId: string,
  isRequired: boolean = false,
  dailyTarget: number | null = null,
): Promise<DeckAssignment> {
  const id = generateId();
  const assignment: DeckAssignment = {
    $id: id,
    deckId,
    classId,
    isRequired,
    dailyTarget,
    assignedAt: getTimestamp(),
  };

  await db.deck_assignments.put(assignment);
  try {
    await databases.createDocument(DATABASE_ID, COLLECTIONS.deck_assignments, id, {
      deckId,
      classId,
      isRequired,
      dailyTarget,
      assignedAt: assignment.assignedAt,
    });
  } catch {
    await addToQueue('', 'deck_assignment', id, 'create', assignment);
  }

  return assignment;
}

export async function getDeckAssignments(deckId: string): Promise<DeckAssignment[]> {
  return db.deck_assignments.where('deckId').equals(deckId).toArray();
}

export async function unassignDeck(deckId: string, classId: string): Promise<void> {
  const existing = await db.deck_assignments
    .where('deckId')
    .equals(deckId)
    .and(a => a.classId === classId)
    .toArray();

  for (const assignment of existing) {
    await db.deck_assignments.delete(assignment.$id);
    try {
      await databases.deleteDocument(DATABASE_ID, COLLECTIONS.deck_assignments, assignment.$id);
    } catch {
      await addToQueue('', 'deck_assignment', assignment.$id, 'delete', assignment);
    }
  }
}

/**
 * Makes the deck's class assignments match `classIds` exactly: adds the missing
 * ones and removes the ones no longer selected. Existing assignments are left
 * alone so their daily target and required flag survive an unrelated edit.
 */
export async function setDeckClasses(
  deckId: string,
  classIds: string[],
  dailyTarget: number | null = null,
): Promise<void> {
  const current = await getDeckAssignments(deckId);
  const currentIds = new Set(current.map(a => a.classId));
  const nextIds = new Set(classIds);

  for (const classId of nextIds) {
    if (!currentIds.has(classId)) await assignDeck(deckId, classId, false, dailyTarget);
  }
  for (const classId of currentIds) {
    if (!nextIds.has(classId)) await unassignDeck(deckId, classId);
  }
}

export async function getClassAssignments(classId: string): Promise<DeckAssignment[]> {
  return db.deck_assignments.where('classId').equals(classId).toArray();
}

/**
 * Mirror of setDeckClasses from the class side: makes the class's assigned decks
 * match `deckIds` exactly.
 */
export async function setClassDecks(
  classId: string,
  deckIds: string[],
  dailyTarget: number | null = null,
): Promise<void> {
  const current = await getClassAssignments(classId);
  const currentIds = new Set(current.map(a => a.deckId));
  const nextIds = new Set(deckIds);

  for (const deckId of nextIds) {
    if (!currentIds.has(deckId)) await assignDeck(deckId, classId, false, dailyTarget);
  }
  for (const deckId of currentIds) {
    if (!nextIds.has(deckId)) await unassignDeck(deckId, classId);
  }
}

export async function publishDeck(deckId: string, creatorId: string): Promise<void> {
  const now = getTimestamp();
  await db.flashcard_decks.update(deckId, { status: 'published', updatedAt: now });
  try {
    await databases.updateDocument(DATABASE_ID, COLLECTIONS.flashcard_decks, deckId, { status: 'published', updatedAt: now });
  } catch {
    await addToQueue(creatorId, 'deck', deckId, 'update', { status: 'published' });
  }
}

export async function getStudentDecks(userId: string): Promise<FlashcardDeck[]> {
  const memberships = await db.class_members.where('userId').equals(userId).toArray();
  const deckIds = new Set<string>();

  for (const m of memberships) {
    const assignments = await db.deck_assignments.where('classId').equals(m.classId).toArray();
    assignments.forEach(a => deckIds.add(a.deckId));
  }

  const personalDecks = await db.flashcard_decks
    .where('creatorId')
    .equals(userId)
    .and(d => d.type === 'personal' && d.status !== 'archived')
    .toArray();

  const decks: FlashcardDeck[] = [...personalDecks];
  for (const id of deckIds) {
    const deck = await db.flashcard_decks.get(id);
    if (deck && deck.status === 'published') decks.push(deck);
  }

  return decks;
}

export async function getDeckCards(deckId: string): Promise<FlashcardCard[]> {
  return db.flashcard_cards.where('deckId').equals(deckId).sortBy('sortOrder');
}

export interface DeckStudySettings { newLimit: number; reviewLimit: number; intensity: 'gentle'|'balanced'|'intensive'; order: 'due'|'random' }
export const DEFAULT_DECK_STUDY_SETTINGS: DeckStudySettings = { newLimit: 10, reviewLimit: 50, intensity: 'balanced', order: 'due' };
export async function getDeckStudySettings(userId: string, deckId: string): Promise<DeckStudySettings> {
  const row = await db.app_metadata.get(`deckStudySettings:${userId}:${deckId}`);
  try { return { ...DEFAULT_DECK_STUDY_SETTINGS, ...JSON.parse(row?.value || '{}') } as DeckStudySettings; } catch { return DEFAULT_DECK_STUDY_SETTINGS; }
}
export async function saveDeckStudySettings(userId: string, deckId: string, settings: DeckStudySettings): Promise<void> {
  await db.app_metadata.put({ key:`deckStudySettings:${userId}:${deckId}`, value:JSON.stringify(settings) });
}
export const retentionForIntensity = (intensity: DeckStudySettings['intensity']) => intensity === 'gentle' ? 0.85 : intensity === 'intensive' ? 0.95 : 0.9;

export async function setCardStudyPreference(userId: string, cardId: string, patch: { buriedUntil?: string|null; suspended?: boolean }): Promise<void> {
  const id = `${userId}_${cardId}`;
  const current = await db.student_deck_notes.get(id);
  await db.student_deck_notes.put({ $id:id, userId, cardId, personalNote:current?.personalNote || '', personalExample:current?.personalExample || '', buriedUntil: patch.buriedUntil === undefined ? current?.buriedUntil : patch.buriedUntil, suspended: patch.suspended === undefined ? current?.suspended : patch.suspended });
  try { await executeLearningContent({action:'setFlashcardPreference',cardId,buriedUntil:patch.buriedUntil === undefined ? current?.buriedUntil || null : patch.buriedUntil,suspended:patch.suspended === undefined ? Boolean(current?.suspended) : patch.suspended}); } catch { /* The local preference still works offline. */ }
}

const reviewTables = [db.student_card_state, db.card_reviews, db.flashcard_review_events, db.flashcard_study_sessions, db.sync_queue];
const undoWindowMs = 120_000;

async function releaseUndoHold(sessionId: string) {
  await db.sync_queue.where('syncStatus').equals('pending')
    .filter(op => op.undoSession === sessionId && Boolean(op.sendAfter))
    .modify({sendAfter: 0});
}

export async function undoLastCardReview(userId: string, cardId: string, expectedId?: string): Promise<StudentCardState | null> {
  return db.transaction('rw', reviewTables, async () => {
    const reviews = await db.card_reviews.where('userId').equals(userId).and(r => r.cardId === cardId).toArray();
    const latest = reviews.sort((a,b) => b.reviewAt.localeCompare(a.reviewAt))[0];
    if (!latest && !expectedId) return null;
    if (!latest || (expectedId && latest.$id !== expectedId)) throw new Error('This card has a newer review. Reopen the deck.');
    const event = latest.eventId ? await db.flashcard_review_events.get(latest.eventId) :
      await db.flashcard_review_events.where('userId').equals(userId).and(e => e.cardId === cardId && e.reviewedAt === latest.reviewAt).first();
    const ids = event ? [latest.$id, event.$id] : [latest.$id];
    const queued = await db.sync_queue.where('entityId').anyOf(ids).toArray();
    // A batch boundary may send the session total before the event itself.
    const sessionSnapshot = event && await db.flashcard_study_sessions.get(event.sessionId);
    const sentTotal = sessionSnapshot && await db.sync_queue.where('entityId').equals(sessionSnapshot.$id)
      .and(op => Boolean(op.attempted) && (op.payload as FlashcardStudySession).cardsReviewed >= sessionSnapshot.cardsReviewed).first();
    if (sentTotal || latest.syncStatus === 'synced' || queued.length !== ids.length || queued.some(op => op.attempted || op.syncStatus !== 'pending')) {
      throw new Error('This answer has already been sent for synchronization. Its review history is saved.');
    }
    const stateId = userId + '_' + cardId;
    const current = await db.student_card_state.get(stateId);
    if (current?.fsrsState !== latest.newState) throw new Error('This card has changed since your answer.');
    const previous = getCardFromState(latest.previousState);
    const state = latest.previousRecord !== undefined ? latest.previousRecord : previous.reps ? {
      ...current, fsrsState:latest.previousState, dueDate:getNextDueDate(previous).toISOString(),
      status:getCardStatus(previous), ...getCardReviewFields(previous), lastReviewAt:previous.last_review?.toISOString() || '',
      reviewCount:Math.max(0,current.reviewCount-1)
    } : null;
    if (state) await db.student_card_state.put(state);
    else await db.student_card_state.delete(stateId);
    await db.card_reviews.delete(latest.$id);
    await db.sync_queue.bulkDelete(queued.map(row => row.id!));
    if (event) {
      await db.flashcard_review_events.delete(event.$id);
      const session = sessionSnapshot;
      if (session) {
        const counter = `${event.rating}Count` as const;
        const restored = {...session, endedAt:null, activeSeconds:Math.max(0,session.activeSeconds-event.elapsedSeconds),
          cardsReviewed:Math.max(0,session.cardsReviewed-1), [counter]:Math.max(0,session[counter]-1), syncStatus:'local' as const};
        await db.flashcard_study_sessions.put(restored);
        await addToQueue(userId,'flashcard_study_session',session.$id,'update',restored);
      }
    }
    return state;
  });
}

export async function reportFlashcard(cardId: string, reason: string): Promise<void> {
  await executeLearningContent({ action:'reportFlashcard', cardId, reason:reason.trim() });
}

export async function listFlashcardReports(classId: string) {
  return executeLearningContent<{reports:Array<{id:string;cardId:string;deckTitle:string;front:string;studentName:string;reason:string;createdAt:string}>}>({ action:'listFlashcardReports', classId });
}
export async function resolveFlashcardReport(reportId:string):Promise<void>{await executeLearningContent({action:'resolveFlashcardReport',reportId});}

export interface EditableDeckCard {
  languageMedia?:string;
  id?: string;
  front: string;
  back: string;
  hint: string;
  tags: string[];
}

export async function updateEntireDeck(
  deckId: string,
  creatorId: string,
  updates: { title: string; description: string; cards: EditableDeckCard[] },
): Promise<void> {
  const localDeck = await db.flashcard_decks.get(deckId);
  if (!localDeck || localDeck.creatorId !== creatorId) throw new Error('Only the deck creator can edit it');
  const result = await executeLearningContent<{ deck: FlashcardDeck; cards: FlashcardCard[] }>({
    action: 'updateFlashcardDeck',
    deckId,
    title: updates.title,
    description: updates.description,
    cards: updates.cards,
  });

  const oldIds = await db.flashcard_cards.where('deckId').equals(deckId).primaryKeys();
  await db.transaction('rw', db.flashcard_decks, db.flashcard_cards, async () => {
    await db.flashcard_decks.put(result.deck);
    await db.flashcard_cards.bulkDelete(oldIds);
    await db.flashcard_cards.bulkPut(result.cards);
  });
}

export async function deletePersonalDeck(deckId: string, creatorId: string): Promise<void> {
  const deck = await db.flashcard_decks.get(deckId);
  if (!deck || deck.creatorId !== creatorId || deck.type !== 'personal') throw new Error('Only the owner can delete this personal deck');
  await executeLearningContent({ action: 'deletePersonalFlashcardDeck', deckId });
  await db.transaction('rw', db.flashcard_decks, db.flashcard_cards, async () => {
    await db.flashcard_cards.where('deckId').equals(deckId).delete();
    await db.flashcard_decks.delete(deckId);
  });
}

export async function reviewCard(
  userId: string,
  cardId: string,
  deckId: string,
  rating: ReviewRating,
  context: { presentation?: CardReview['presentation']; lastInQueue?: boolean; reviewId?: string; classId?: string | null; sessionId?: string; elapsedSeconds?: number; requestRetention?: number } = {},
): Promise<StudentCardState> {
  return db.transaction('rw', reviewTables, async () => {
    const reviewId = context.reviewId || generateId();
    const hold = context.reviewId && context.sessionId ? {undoSession:context.sessionId,sendAfter:Date.now()+undoWindowMs} : undefined;
    const existing = await db.card_reviews.get(reviewId);
    if (existing) {
      const current = await db.student_card_state.get(userId + '_' + cardId);
      if (existing.userId === userId && existing.cardId === cardId && existing.deckId === deckId && existing.rating === rating && current?.fsrsState === existing.newState) return current;
      throw new Error('This review has already been recorded. Reopen the deck.');
    }
    if (hold) await releaseUndoHold(hold.undoSession);
    const stateRecord = await db.student_card_state.get(`${userId}_${cardId}`);
    const fsrsCard = stateRecord ? getCardFromState(stateRecord.fsrsState) : createNewCard();
    const previousState = cardToJson(fsrsCard);

    const fsrsRating = toFsrsRating(rating);
    const result = scheduleReview(fsrsCard, fsrsRating, context.requestRetention || 0.9);
    const newCard = result.card;
    const newState = cardToJson(newCard);
    const now = getTimestamp();
    const reviewFields = getCardReviewFields(newCard);

    const cardState: StudentCardState = {
      $id: `${userId}_${cardId}`,
      userId,
      cardId,
      deckId,
      fsrsState: newState,
      dueDate: getNextDueDate(newCard).toISOString(),
      status: getCardStatus(newCard),
      ...reviewFields,
      lastReviewAt: now,
      reviewCount: (stateRecord?.reviewCount || 0) + 1,
    };

    await db.student_card_state.put(cardState);

    const eventId = generateId();
    const review: CardReview = {
      $id: reviewId,
      userId,
      cardId,
      deckId,
      rating,
      reviewAt: now,
      previousState,
      newState,
      deviceId: '',
      operationId: reviewId,
      syncStatus: 'local',
    };

    await db.card_reviews.put({...review, presentation:context.presentation, eventId, previousRecord:stateRecord || null});
    await addToQueue(userId, 'card_review', reviewId, 'create', review, hold);

    const sessionId = context.sessionId || `flashcards:${reviewId}`;
    const event: FlashcardReviewEvent = {
      $id: eventId,
      userId,
      classId: context.classId || null,
      deckId,
      cardId,
      sessionId,
      rating,
      reviewedAt: now,
      elapsedSeconds: Math.max(0, Math.round(context.elapsedSeconds || 0)),
      syncStatus: 'local',
    };
    await db.flashcard_review_events.put(event);
    await addToQueue(userId, 'flashcard_review_event', event.$id, 'create', event, hold);

    if (context.sessionId) {
      await incrementStudySession(context.sessionId, rating, context.elapsedSeconds || 0);
      if (context.lastInQueue && cardState.intervalDays >= 1) {
        await db.flashcard_study_sessions.update(context.sessionId, {endedAt:now});
      }
      const session = await db.flashcard_study_sessions.get(context.sessionId);
      if (session) await addToQueue(userId,'flashcard_study_session',session.$id,'update',session,hold);
    }

    return cardState;
  });
}

export async function getDueCards(userId: string, deckId: string): Promise<FlashcardCard[]> {
  const now = Date.now();
  const days = (await loadReviewCalendar(userId))(deckId);
  const states = await db.student_card_state.where('userId').equals(userId)
    .and(s => s.deckId === deckId && reviewTime(s,days) <= now).toArray();

  const cards: FlashcardCard[] = [];
  for (const s of states) {
    const card = await db.flashcard_cards.get(s.cardId);
    if (card) cards.push(card);
  }

  return cards;
}

export async function getNewCards(userId: string, deckId: string): Promise<FlashcardCard[]> {
  const allCards = await db.flashcard_cards.where('deckId').equals(deckId).toArray();
  const studied = await db.student_card_state
    .where('userId')
    .equals(userId)
    .and(s => s.deckId === deckId)
    .toArray();
  const studiedIds = new Set(studied.map(s => s.cardId));
  return allCards.filter(c => !studiedIds.has(c.$id));
}

export type FlashcardQueueMode = 'due' | 'new' | 'mixed' | 'all';
export type CustomStudyFilter = 'all' | 'due' | 'new' | 'difficult';

export function filterCustomStudyCards(cards: FlashcardCard[], states: StudentCardState[], tags: string[], filter: CustomStudyFilter, calendar: (deckId:string)=>number = ()=>127): FlashcardCard[] {
  const stateByCard = new Map(states.map(state => [state.cardId, state]));
  const now = Date.now();
  return cards.filter(card => {
    if (tags.length && !card.tags.some(tag => tags.includes(tag))) return false;
    const state = stateByCard.get(card.$id);
    if (filter === 'new') return !state;
    if (filter === 'due') return Boolean(state && reviewTime(state,calendar(card.deckId)) <= now);
    if (filter === 'difficult') return Boolean(state && (state.lapses > 0 || state.difficulty >= 7));
    return true;
  });
}

export async function buildFlashcardQueue(
  userId: string,
  deckId: string,
  mode: FlashcardQueueMode = 'mixed',
  limit = 30,
  allowedCardIds?: ReadonlySet<string>,
): Promise<FlashcardCard[]> {
  await ensureDeckCards(userId,deckId);
  const [cards, states, preferences, settings] = await Promise.all([
    getDeckCards(deckId),
    db.student_card_state.where('userId').equals(userId).and(s => s.deckId === deckId).toArray(),
    db.student_deck_notes.where('userId').equals(userId).toArray(),
    getDeckStudySettings(userId, deckId),
  ]);
  const now = Date.now();
  const preferenceByCard = new Map(preferences.map(row => [row.cardId,row]));
  const availableCards = cards.filter(card => { if(allowedCardIds&&!allowedCardIds.has(card.$id))return false;const preference=preferenceByCard.get(card.$id);return !preference?.suspended && (!preference?.buriedUntil || Date.parse(preference.buriedUntil) <= now); });
  if (mode === 'all') return (settings.order === 'random' ? [...availableCards].sort(()=>Math.random()-.5) : availableCards).slice(0, limit);

  const stateByCard = new Map(states.map(s => [s.cardId, s]));
  const days = (await loadReviewCalendar(userId))(deckId);
  const due = availableCards.filter(card => {
    const state = stateByCard.get(card.$id);
    return state && reviewTime(state, days) <= now;
  }).sort((a,b) => Date.parse(stateByCard.get(a.$id)!.dueDate) - Date.parse(stateByCard.get(b.$id)!.dueDate));
  if (mode === 'due' || (mode === 'mixed' && due.length)) return due.slice(0, Math.min(limit, settings.reviewLimit));
  if (!isStudyDay(days, new Date(now))) return [];

  const allowance = await remainingNewCards(userId,deckId,settings.newLimit,states,now);
  return availableCards.filter(card => !stateByCard.has(card.$id)).slice(0,Math.min(limit,allowance));
}

export async function remainingNewCards(userId: string, deckId: string | string[], limit: number, states: StudentCardState[], now: number) {
  // Reopening the deck on the same day must not mint another batch of new cards.
  const today = new Date(startOfDay(now)).toISOString();
  const scope = new Set(Array.isArray(deckId)?deckId:[deckId]);
  const activeToday = states.filter(state => scope.has(state.deckId) && state.lastReviewAt >= today).map(state => state.cardId);
  const introduced = new Set<string>();
  if (activeToday.length) {
    await db.card_reviews.where('cardId').anyOf(activeToday)
      .and(r => r.userId === userId && scope.has(r.deckId) && r.reviewAt >= today)
      .each(r => {
        if (r.previousRecord === null || (r.previousRecord === undefined && getCardFromState(r.previousState).reps === 0)) introduced.add(r.cardId);
      });
  }
  return Math.max(0,limit-introduced.size);
}

export function masteryBucketForState(
  state: StudentCardState | undefined,
  knownIntervalDays = 14,
): 'new' | 'familiar' | 'known' {
  if (!state || state.reviewCount === 0 || state.repetitions === 0) return 'new';
  return (state.intervalDays || 0) >= knownIntervalDays ? 'known' : 'familiar';
}

export async function getDeckProgress(userId: string, deckId: string): Promise<{
  total: number;
  newCount: number;
  learning: number;
  review: number;
  due: number;
  completedToday: number;
  familiar: number;
  known: number;
}> {
  const allCards = await db.flashcard_cards.where('deckId').equals(deckId).toArray();
  const states = await db.student_card_state
    .where('userId')
    .equals(userId)
    .and(s => s.deckId === deckId)
    .toArray();

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();

  const days = (await loadReviewCalendar(userId))(deckId);
  const eligible = new Set(allCards.map(c => c.$id));
  for (const pref of await db.student_deck_notes.where('userId').equals(userId).toArray()) {
    if (pref.suspended || (pref.buriedUntil && pref.buriedUntil > now.toISOString())) eligible.delete(pref.cardId);
  }
  const studiedIds = new Set(states.map(s => s.cardId));
  let learning = 0;
  let review = 0;
  let due = 0;
  let completedToday = 0;
  let familiar = 0;
  let known = 0;

  for (const s of states) {
    if (s.status === 'learning' || s.status === 'relearning') learning++;
    if (s.status === 'review') review++;
    if (eligible.has(s.cardId) && reviewTime(s,days) <= now.getTime()) due++;
    if (s.lastReviewAt >= todayStart) completedToday++;
    const bucket = masteryBucketForState(s);
    if (bucket === 'familiar') familiar++;
    if (bucket === 'known') known++;
  }

  return {
    total: allCards.length,
    newCount: allCards.length - studiedIds.size,
    learning,
    review,
    due,
    completedToday,
    familiar,
    known,
  };
}

export async function getTeacherDeckProgress(classId: string): Promise<{
  deckId: string;
  deckTitle: string;
  notStarted: number;
  newCount: number;
  learning: number;
  reviewing: number;
  due: number;
  completedToday: number;
}[]> {
  const assignments = await db.deck_assignments.where('classId').equals(classId).toArray();
  const members = await db.class_members.where('classId').equals(classId).and(m => m.role === 'student').toArray();
  const result: {
    deckId: string;
    deckTitle: string;
    notStarted: number;
    newCount: number;
    learning: number;
    reviewing: number;
    due: number;
    completedToday: number;
  }[] = [];

  for (const assignment of assignments) {
    const deck = await db.flashcard_decks.get(assignment.deckId);
    if (!deck) continue;

    let notStarted = 0;
    let newCount = 0;
    let learning = 0;
    let reviewing = 0;
    let due = 0;
    let completedToday = 0;

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();

    for (const member of members) {
      const states = await db.student_card_state
        .where('userId')
        .equals(member.userId)
        .and(s => s.deckId === assignment.deckId)
        .toArray();

      if (states.length === 0) {
        notStarted++;
        continue;
      }

      const days = (await loadReviewCalendar(member.userId))(assignment.deckId);
      for (const s of states) {
        if (s.status === 'new') newCount++;
        if (s.status === 'learning' || s.status === 'relearning') learning++;
        if (s.status === 'review') reviewing++;
        if (reviewTime(s,days) <= now.getTime()) due++;
        if (s.lastReviewAt >= todayStart) completedToday++;
      }
    }

    result.push({
      deckId: assignment.deckId,
      deckTitle: deck.title,
      notStarted,
      newCount,
      learning,
      reviewing,
      due,
      completedToday,
    });
  }

  return result;
}

export async function startFlashcardStudySession(
  userId: string,
  deckId: string,
  classId: string | null = null,
): Promise<FlashcardStudySession> {
  const now = getTimestamp();
  const session: FlashcardStudySession = {
    $id: generateId(),
    userId,
    classId,
    deckId,
    startedAt: now,
    endedAt: null,
    activeSeconds: 0,
    cardsReviewed: 0,
    againCount: 0,
    hardCount: 0,
    goodCount: 0,
    easyCount: 0,
    syncStatus: 'local',
  };
  await db.transaction('rw', db.flashcard_study_sessions, db.sync_queue, async () => {
    await db.flashcard_study_sessions.put(session);
    await addToQueue(userId, 'flashcard_study_session', session.$id, 'create', session);
  });
  return session;
}

export async function finishFlashcardStudySession(
  sessionId: string,
  userId: string,
  activeSeconds: number,
): Promise<void> {
  const now = getTimestamp();
  await db.transaction('rw', db.flashcard_study_sessions, db.sync_queue, async () => {
    const current = await db.flashcard_study_sessions.get(sessionId);
    if (!current || current.userId !== userId) return;
    await releaseUndoHold(sessionId);
    await db.flashcard_study_sessions.update(sessionId, {
      endedAt: current.endedAt || now,
      activeSeconds: Math.max(current.activeSeconds, Math.round(activeSeconds)),
      syncStatus: 'local',
    });
    const session = await db.flashcard_study_sessions.get(sessionId);
    if (session) await addToQueue(userId, 'flashcard_study_session', sessionId, 'update', session);
  });
  void processQueue(); // Flush at session end; queued records survive offline exits.
}

export async function getTeacherFlashcardAnalytics(
  classId: string,
  deckId: string,
): Promise<Array<{
  userId: string;
  name: string;
  minutes: number;
  cardsReviewed: number;
  newCount: number;
  familiar: number;
  known: number;
}>> {
  const members = await db.class_members.where('classId').equals(classId).and(m => m.role === 'student').toArray();
  const cards = await db.flashcard_cards.where('deckId').equals(deckId).toArray();
  const rows = [];
  for (const member of members) {
    const [user, sessions, events, states] = await Promise.all([
      db.users.get(member.userId),
      db.flashcard_study_sessions.where('deckId').equals(deckId).and(s => s.userId === member.userId && s.classId === classId).toArray(),
      db.flashcard_review_events.where('deckId').equals(deckId).and(e => e.userId === member.userId && e.classId === classId).toArray(),
      db.student_card_state.where('userId').equals(member.userId).and(s => s.deckId === deckId).toArray(),
    ]);
    const stateMap = new Map(states.map(s => [s.cardId, s]));
    let newCount = 0;
    let familiar = 0;
    let known = 0;
    for (const card of cards) {
      const bucket = masteryBucketForState(stateMap.get(card.$id));
      if (bucket === 'known') known++;
      else if (bucket === 'familiar') familiar++;
      else newCount++;
    }
    rows.push({
      userId: member.userId,
      name: user?.name || 'Unknown',
      minutes: Math.round((sessions.reduce((sum, session) => sum + session.activeSeconds, 0) / 60) * 10) / 10,
      cardsReviewed: events.length,
      newCount,
      familiar,
      known,
    });
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}

async function incrementStudySession(
  sessionId: string,
  rating: ReviewRating,
  elapsedSeconds: number,
): Promise<void> {
  const session = await db.flashcard_study_sessions.get(sessionId);
  if (!session) return;
  const updates: Partial<FlashcardStudySession> = {
    activeSeconds: session.activeSeconds + Math.max(0, Math.round(elapsedSeconds)),
    cardsReviewed: session.cardsReviewed + 1,
    syncStatus: 'local',
  };
  if (rating === 'again') updates.againCount = session.againCount + 1;
  if (rating === 'hard') updates.hardCount = session.hardCount + 1;
  if (rating === 'good') updates.goodCount = session.goodCount + 1;
  if (rating === 'easy') updates.easyCount = session.easyCount + 1;
  await db.flashcard_study_sessions.update(sessionId, updates);
}

export async function addPersonalNote(
  userId: string,
  cardId: string,
  personalNote: string,
  personalExample: string,
): Promise<void> {
  const id = `${userId}_${cardId}`;
  await db.transaction('rw',db.student_deck_notes,async()=>{
    const existing=await db.student_deck_notes.get(id);
    await db.student_deck_notes.put({...existing,$id:id,userId,cardId,personalNote,personalExample});
  });
}

export async function getPersonalNote(userId: string, cardId: string): Promise<StudentDeckNote | undefined> {
  return db.student_deck_notes.get(`${userId}_${cardId}`);
}

export async function syncDecksFromServer(classIds: string[], userId: string): Promise<boolean> {
  try {
    const initialOwner=(await db.app_metadata.get('currentUserId'))?.value;
    const signOutLock=localStorage.getItem(SIGN_OUT_LOCK);
    if(initialOwner&&initialOwner!==userId)return false;
    const catalog = await executeLearningContent<{decks:FlashcardDeck[];assignments:DeckAssignment[];preferences:StudentDeckNote[]}>({action:'readFlashcardCatalog',classIds});
    return await db.transaction('rw',[db.app_metadata,db.flashcard_decks,db.deck_assignments,db.student_deck_notes,db.sync_queue],async()=>{
    const owner=(await db.app_metadata.get('currentUserId'))?.value;
    if(owner!==initialOwner||(owner&&owner!==userId)||localStorage.getItem(SIGN_OUT_LOCK)!==signOutLock)return false;
    const assignmentResult={documents:catalog.assignments},deckResult={documents:catalog.decks};
    for (const doc of deckResult.documents) {
      await db.flashcard_decks.put({
        $id: doc.$id,
        creatorId: doc.creatorId,
        title: doc.title,
        description: doc.description,
        type: doc.type,
        status: doc.status,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
      });
    }

    // This is a catalog refresh. Card bodies are loaded only when requested.
    for (const doc of assignmentResult.documents) {
      await db.deck_assignments.put({
        $id: doc.$id,
        deckId: doc.deckId,
        classId: doc.classId,
        isRequired: doc.isRequired,
        dailyTarget: doc.dailyTarget ?? null,
        assignedAt: doc.assignedAt,
      });
    }
    if (classIds.length) {
      const [localAssignments, queuedAssignmentChanges] = await Promise.all([
        db.deck_assignments.where('classId').anyOf(classIds).toArray(),
        db.sync_queue.where('entityType').equals('deck_assignment').filter(op => op.userId === userId && op.syncStatus !== 'synced').toArray(),
      ]);
      const remoteAssignmentIds = new Set(assignmentResult.documents.map(doc => doc.$id));
      const protectedAssignmentIds = new Set(queuedAssignmentChanges.map(op => op.entityId));
      const staleAssignmentIds = localAssignments
        .filter(assignment => !remoteAssignmentIds.has(assignment.$id) && !protectedAssignmentIds.has(assignment.$id))
        .map(assignment => assignment.$id);
      if (staleAssignmentIds.length) await db.deck_assignments.bulkDelete(staleAssignmentIds);
    }
    for (const preference of catalog.preferences) {
      const local=await db.student_deck_notes.get(preference.$id);
      await db.student_deck_notes.put({...preference,personalNote:local?.personalNote??preference.personalNote,personalExample:local?.personalExample??preference.personalExample});
    }
    return true;
    });
  } catch { return false; }
}
