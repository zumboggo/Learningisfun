import {Suspense} from 'react';
import {lazy} from 'react';
import {WordPanel} from '@/components/vocabulary/VocabularyEntry';
import {hasChineseWorkspace} from '@/services/personal-workspace';
const FlashcardConversation=lazy(()=>import('./IndependentEpisodePage').then(m=>({default:m.FlashcardConversation})));
import {collectContexts,fieldValue,type Context} from '@/services/vocabulary-private';
import {ReviewFace,type FaceActions} from '@/components/flashcards/ReviewFace';
import {setDeckAudio,useDeckAudio} from '@/services/study-preferences';
import {canPlay,prepareSound} from '@/services/pronunciation';
import {cleanAudio,languagePresets,parseMedia} from '@/services/card-media';
const ListeningPractice=lazy(()=>import('@/components/flashcards/ListeningPractice'));
const OfflinePack=lazy(()=>import('@/components/flashcards/AudioPreferences').then(m=>({default:m.OfflinePack})));
import {StudyPreferences} from '@/components/flashcards/PreferencesButton';
import {Milestone} from '@/components/flashcards/Milestone';
import {normalizedKey,savePreferences,setDeckFocus,studyStyle,useDeckFocus,useStudyPreferences} from '@/services/study-preferences';
import {useReviewClock} from '@/hooks/useReviewClock';
import {reviewForecast,reviewDaysLabel,loadReviewCalendar} from '@/services/review-calendar';
import {ensureDeckCards} from '@/services/flashcard-cache';
import {workshopReturn} from '@/services/workshop-context';
import { CATEGORY_LABELS, FLASHCARD_CATEGORIES, deckVocabularyCategory, vocabularyBuckets, type FlashcardCategory, selectedVocabularyCards, type VocabularySelection } from '@/services/student-vocabulary';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/schema';
import {
  buildFlashcardQueue,
  filterCustomStudyCards,
  getDeckStudySettings,
  remainingNewCards,
  reportFlashcard,
  retentionForIntensity,
  setCardStudyPreference,
  undoLastCardReview,
  finishFlashcardStudySession,
  getDeckProgress,
  reviewCard,
  masteryBucketForState,
  startFlashcardStudySession,
  type FlashcardQueueMode,
} from '@/services/flashcard.service';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { ratingControls } from '@/components/flashcards/StudyCard';
import { LivingBook } from '@/components/common/LivingBook';
import { shuffle } from '@/services/class-picker';
import type { FlashcardCard, ReviewRating, StudentCardState } from '@/types';

/**
 * 'unlimited' is a page-level mode, not a queue mode: it keeps dealing the whole
 * deck round after round and deliberately records no review, so a student can
 * practise for as long as they like without pushing tomorrow's cards away.
 */
type StudyMode = FlashcardQueueMode | 'unlimited';

type Phase = 'new' | 'learning' | 'review';
function phaseOf(state?: StudentCardState): Phase {
  if (state?.status === 'learning' || state?.status === 'relearning') return 'learning';
  return state?.status === 'review' ? 'review' : 'new';
}
type UndoPoint = {
  cards: FlashcardCard[]; index: number; lap: number; phase: Phase;
  state?: StudentCardState; reviewId: string; elapsed: number;
};

const CARD_TIME_CAP_SECONDS = 60;

interface CardTimeRecord {
  cardId: string;
  rating: ReviewRating;
  elapsedSeconds: number;
}

export function FlashcardReviewPage({demo}:{demo?:{cards:FlashcardCard[];title:string}} = {}) {
  const { deckId:routeDeckId } = useParams<{ deckId: string }>();
  const [searchParams] = useSearchParams();
  const auth=useAuth();
  const deckId=demo?.cards[0]?.deckId||routeDeckId;
  const user=demo?{$id:'lif-public-practice',role:'preview'}:auth.user;
  const isTeacher=!demo&&auth.isTeacher,isParent=!demo&&auth.isParent;
  const navigate = useNavigate();
  const combinedDeckIds = useMemo(() => deckId === 'combined'
    ? [...new Set((searchParams.get('decks') || '').split(',').filter(Boolean))]
    : deckId ? [deckId] : [], [deckId, searchParams]);
  const category = FLASHCARD_CATEGORIES.includes(searchParams.get('category') as FlashcardCategory) ? searchParams.get('category') as FlashcardCategory : null;
  const sessionTitle=category?CATEGORY_LABELS[category]:'Mixed decks';
  const sessionLimit = Math.min(200, Math.max(5, Number(searchParams.get('limit') || 30) || 30));
  const customFilter = searchParams.get('filter') as 'all'|'due'|'new'|'difficult'|null;
  const customTags = useMemo(() => (searchParams.get('tags') || '').split('|').map(tag => tag.trim()).filter(Boolean), [searchParams]);
  const isCombined = deckId === 'combined';

  const cachedDeck = useLiveQuery(() => (!demo && deckId && !isCombined ? db.flashcard_decks.get(deckId) : undefined), [deckId, isCombined]);
  useEffect(()=>{if(!demo&&!isCombined&&deckId&&user?.$id&&!cachedDeck){void ensureDeckCards(user.$id,deckId).catch(()=>{});}},[deckId,isCombined,user?.$id,!!cachedDeck,!!demo]);
  const deck=demo?{title:demo.title,description:'Practice with original recordings. Your preview ratings stay on this device.'}:cachedDeck;
  const hasSources=useLiveQuery(async()=>!!deckId&&!demo&&!isCombined&&!!(await db.flashcard_cards.where('deckId').equals(deckId).filter(c=>c.$id.startsWith('g_')).first()),[deckId,isCombined,!!demo]);
  const progress = useLiveQuery(
    () => (!demo && deckId && !isCombined && user ? getDeckProgress(user.$id, deckId) : undefined),
    [deckId, isCombined, user?.$id],
  );
  const sessionClasses = useRef<Record<string,string>>({});

  const startingRef=useRef(false);
  const [starting,setStarting]=useState(false);
  const [cards, setCards] = useState<FlashcardCard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [queueMode, setQueueMode] = useState<StudyMode>('mixed');
  const [selectedQueueMode, setSelectedQueueMode] = useState<StudyMode>('mixed');
  const [lapCount, setLapCount] = useState(0);
  const [studySessionId, setStudySessionId] = useState('');
  const [activeSeconds, setActiveSeconds] = useState(0);
  const [emptyMessage, setEmptyMessage] = useState('');
  const [cardTimes, setCardTimes] = useState<CardTimeRecord[]>([]);
  const [sessionFinished, setSessionFinished] = useState(0);
  const [sessionCardCount, setSessionCardCount] = useState(0);
  const [undoPoint, setUndoPoint] = useState<UndoPoint | null>(null);
  const [busy,setBusy] = useState(false);
  const locked = useRef(false);
  const [leaving,setLeaving] = useState<ReviewRating | null>(null);
  const [entryOpen,setEntryOpen]=useState(false),[conversation,revisitConversation]=useState<Context|null>(null);
  const openConversation=(c:Context)=>{if(!isTeacher||auth.workshopMode||!hasChineseWorkspace(user)||c.sourceType!=='episode'||c.book.startsWith('assignment:'))return false;revisitConversation(c);setMenu(true);return true};
  const [menu,setMenu] = useState(false);
  const prefs=useStudyPreferences(user?.$id);
  const face=useRef<FaceActions|null>(null);
  const [listening,setListening]=useState<FlashcardCard[]|null>(null),[packOpen,setPackOpen]=useState(false);
  const [eligibility,setEligibility]=useState('');
  const [seed,setSeed]=useState('');
  const [manualPause,setManualPause]=useState(false);
  const [preferencesOpen,setPreferencesOpen]=useState(false);
  const [handlingAccess,setHandlingAccess]=useState(false);
  const focusDeck=cards[currentIndex]?.deckId || deckId || '';
  const deckOverride=useDeckFocus(user?.$id||'',focusDeck);
  const audio=useDeckAudio(user?.$id||'',focusDeck)??prefs.audio;
  const focusEnabled=deckOverride??prefs.focus;
  const motion=prefs.reduce?'none':prefs.animation;
  const themed={'data-preset':prefs.preset,'data-theme':prefs.theme,'data-font':prefs.font,'data-motion':motion,style:studyStyle(prefs)};
  useEffect(()=>{
    if(!sessionStarted)return;
    try{sessionStorage.setItem('lif:study:paint',prefs.theme)}catch{/* Optional first paint hint. */}
    document.documentElement.removeAttribute('data-study-loading');
  },[sessionStarted,prefs.theme]);
  const [states,setStates] = useState(new Map<string,StudentCardState>());
  const [reportingCard, setReportingCard] = useState<FlashcardCard | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [controlMessage, setControlMessage] = useState('');
  const cardStartedAt = useRef(Date.now());
  const activeSecondsRef = useRef(0);
  const lastInteraction=useRef(Date.now());
  useEffect(()=>{
    if(!sessionStarted||sessionComplete)return;
    // A long unattended gap is unknown thinking time. Only credit observed foreground intervals.
    function activity(){
      const now=Date.now(),gap=now-Math.max(lastInteraction.current,cardStartedAt.current);
      if(gap>CARD_TIME_CAP_SECONDS*1000)cardStartedAt.current+=gap;
      lastInteraction.current=now;
    }
    window.addEventListener('pointerdown',activity,true);
    window.addEventListener('keydown',activity,true);
    window.addEventListener('scroll',activity,true);
    return()=>{window.removeEventListener('pointerdown',activity,true);window.removeEventListener('keydown',activity,true);window.removeEventListener('scroll',activity,true)};
  },[sessionStarted,sessionComplete]);
  const studySessionIdRef = useRef('');
  const sessionCategoryRef = useRef(new Map<string, Phase>());
  const autoStartedRef = useRef(false);

  const owner = user?.$id;
  useEffect(() => {
    if (!owner||demo) return;
    const key = 'lif:open-review:' + owner;
    // A refresh can interrupt page teardown. Close the previous tab session
    // from its committed totals before the learner starts another one.
    let previous: string | null = null;
    try { previous = sessionStorage.getItem(key); } catch { /* Optional recovery. */ }
    if (previous) void db.flashcard_study_sessions.get(previous).then(async session => {
      if (session && session.userId === owner && !session.endedAt)
        await finishFlashcardStudySession(session.$id, owner, session.activeSeconds);
      if (sessionStorage.getItem(key) === previous) sessionStorage.removeItem(key);
    }).catch(() => {});
    return () => {
      const id = studySessionIdRef.current;
      if (id) void finishFlashcardStudySession(id, owner, activeSecondsRef.current).catch(() => {});
    };
  }, [owner]);

  // Exclude overlapping pauses once, even when the app is hidden with a dialog open.
  const studyPaused=manualPause||!!listening||menu||preferencesOpen||Boolean(reportingCard)||handlingAccess;
  const pauseStart=useRef<number|null>(null);
  useEffect(()=>{
    function sync(){
      if(document.hidden||studyPaused){pauseStart.current??=Date.now();return}
      if(pauseStart.current!==null){
        cardStartedAt.current+=Math.max(0,Date.now()-Math.max(cardStartedAt.current,pauseStart.current));
        pauseStart.current=null;
      }
    }
    sync();document.addEventListener('visibilitychange',sync);
    return()=>document.removeEventListener('visibilitychange',sync);
  },[studyPaused]);

  const minute = useReviewClock();
  const [forecastScope,setForecastScope] = useState<{decks:string[];cards?:Set<string>}>();
  const forecast=useLiveQuery(()=>user && forecastScope && !isParent && (!sessionStarted||sessionComplete)
    ? reviewForecast(user.$id,forecastScope.decks,forecastScope.cards) : undefined,[user?.$id,forecastScope,minute,isParent,sessionStarted,sessionComplete]);
  const forecastText=forecast ? `${forecast.due} due · ${forecast.overdue} overdue · ${reviewDaysLabel(forecast.mask)}` : '';

  const personal=useLiveQuery(async()=>!demo&&!isParent&&!auth.workshopMode&&owner&&sessionStarted?collectContexts(db):undefined,[owner,sessionStarted,demo,isParent,auth.workshopMode]);
  const currentCard = cards[currentIndex];
  const memoryAid=useLiveQuery(async()=>!demo&&owner&&currentCard&&showAnswer?(await db.student_deck_notes.get(owner+'_'+currentCard.$id))?.personalNote:'',[owner,currentCard?.$id,showAnswer]);
  function queueSeedScope(){return combinedDeckIds.join(',')+':'+new Date().toLocaleDateString();}
  async function listeningPool(pool:FlashcardCard[]){
    const ready=await Promise.all(pool.map(c=>canPlay(owner||'',c,'word',parseMedia(c.languageMedia))));
    const result=pool.filter((_,i)=>ready[i]&&audio.volume>0);
    setEligibility(result.length+' of '+pool.length+' eligible for listening.');
    return result;
  }
  const prepareSession = async (mode: StudyMode, practiceIds?: Set<string>) => {
    if (!user) return;
    const seedKey='lif:recall-seed:'+user.$id+':'+queueSeedScope();
    let nextSeed=crypto.randomUUID() as string;
    try{nextSeed=sessionComplete?'':sessionStorage.getItem(seedKey)||'';nextSeed||=crypto.randomUUID();sessionStorage.setItem(seedKey,nextSeed);}catch{/* Optional continuity. */}
    setSeed(nextSeed);setEligibility('');setManualPause(false);
    if(demo){
      let pool=demo.cards;
      if(audio.mode==='listening')pool=await listeningPool(pool);
      if(!pool.length){setEmptyMessage('No playable pronunciations in this deck. Choose another presentation.');return;}
      setCards(pool);setCurrentIndex(0);setLapCount(0);setShowAnswer(false);setQueueMode('unlimited');setSessionStarted(true);setSessionComplete(false);
      setReviewedCount(0);setCardTimes([]);setUndoPoint(null);activeSecondsRef.current=0;setActiveSeconds(0);cardStartedAt.current=Date.now();return;
    }
    if (!combinedDeckIds.length) {setEmptyMessage(category?`No ${CATEGORY_LABELS[category]} cards have been assigned yet.`:'No cards have been assigned to this class yet.');return;}
    let selection:VocabularySelection|null=null;
    if(['vocabulary','challenges'].includes(searchParams.get('selection')||'')){
      try{selection=JSON.parse(sessionStorage.getItem((searchParams.get('selection')==='challenges'?'challenge-session:':'vocabulary-session:')+user.$id)||'null');}catch{/* fail closed */}
      if(!selection||selection.userId!==user.$id||!Array.isArray(selection.cardIds)||!Array.isArray(selection.deckIds)){setEmptyMessage('This selection expired. Return to Cards and choose what to study again.');return;}
    }
    if(category){
      try{
        const decks=(await db.flashcard_decks.bulkGet(combinedDeckIds)).filter(d=>!!d).filter(d=>d.type!=='personal'&&d.status==='published'&&deckVocabularyCategory(d)===category);
        const categoryIds=decks.map(d=>d.$id);
        await Promise.all(categoryIds.map(id=>ensureDeckCards(user.$id,id)));
        const pool=categoryIds.length?await db.flashcard_cards.where('deckId').anyOf(categoryIds).toArray():[];
        const categoryCards=vocabularyBuckets(pool,decks)[category].filter(card=>!searchParams.get('week')||card.tags.includes('week:'+searchParams.get('week')));
        selection={userId:user.$id,deckIds:categoryIds,cardIds:categoryCards.map(card=>card.$id)};
      }catch(e){setEmptyMessage(e instanceof Error?e.message:'Unable to load class flashcards.');return;}
    }
    const queueDeckIds=selection?.deckIds??combinedDeckIds;
    setForecastScope(mode === 'unlimited' || customFilter || customTags.length ? undefined : {decks:queueDeckIds,cards:selection?new Set(selection.cardIds):undefined});
    const existingStates = await db.student_card_state.where('userId').equals(user.$id).and(state => combinedDeckIds.includes(state.deckId)).toArray();
    const stateByCard = new Map(existingStates.map(state => [state.cardId, state]));
    const customMode: FlashcardQueueMode = customFilter === 'due' || customFilter === 'new' ? customFilter : 'all';
    const requiresFullPool = Boolean(customFilter || customTags.length);
    // Unlimited practice runs over the whole deck, shuffled, with no cap.
    let queues:FlashcardCard[][];
    try{
      const singleWord=searchParams.get('practiceWord');
      let allowed=singleWord && mode==='unlimited'?new Set([singleWord]):selection?new Set(selection.cardIds):undefined;
      const source=searchParams.get('source');
      if(source){await Promise.all(queueDeckIds.map(id=>ensureDeckCards(user.$id,id)));const rows=await db.flashcard_cards.where('deckId').anyOf(queueDeckIds).toArray();
        allowed=new Set(rows.filter(c=>(!allowed||allowed.has(c.$id))&&parseMedia(c.languageMedia).generated?.sourceId===source).map(c=>c.$id));}
      if(audio.mode==='listening'){
        await Promise.all(queueDeckIds.map(id=>ensureDeckCards(user.$id,id)));
        const pool=await db.flashcard_cards.where('deckId').anyOf(queueDeckIds).toArray();
        const eligible=await listeningPool(pool.filter(c=>(!allowed||allowed.has(c.$id))&&(!practiceIds||practiceIds.has(c.$id))));
        allowed=new Set(eligible.map(c=>c.$id));
        if(!allowed.size){setEmptyMessage('No playable pronunciations in the selected review set.');return;}
      }
      queues = await Promise.all(queueDeckIds.map(id => buildFlashcardQueue(
      user.$id, id, mode === 'unlimited' ? 'all' : requiresFullPool ? customMode : mode, mode === 'unlimited' || requiresFullPool ? Number.MAX_SAFE_INTEGER : sessionLimit, allowed,
    )));
    }catch(e){setEmptyMessage(e instanceof Error?e.message:'Unable to download cards.');return;}
    const matchingCards = customFilter || customTags.length
      ? filterCustomStudyCards(queues.flat(), existingStates, customTags, customFilter || 'all',customFilter==='due'?await loadReviewCalendar(user.$id):undefined)
      : queues.flat();
    const scoped = selection ? selectedVocabularyCards(matchingCards,selection) : matchingCards;
    const scopedCards = practiceIds ? scoped.filter(card=>practiceIds.has(card.$id)) : scoped;
    const scheduled = mode !== 'unlimited' && !requiresFullPool && mode !== 'all';
    const dueCards = scopedCards.filter(card => stateByCard.has(card.$id));
    let batchLimit=sessionLimit;
    if (scheduled && !dueCards.length && queueDeckIds.length>1 && scopedCards.length) {
      const limits=await Promise.all(queueDeckIds.map(id=>getDeckStudySettings(user.$id,id)));
      batchLimit=Math.min(batchLimit,await remainingNewCards(user.$id,queueDeckIds,Math.max(...limits.map(s=>s.newLimit)),existingStates,Date.now()));
    }
    const sessionCards = scheduled
      ? (dueCards.length ? dueCards.sort((a,b) => Date.parse(stateByCard.get(a.$id)!.dueDate) - Date.parse(stateByCard.get(b.$id)!.dueDate)) : scopedCards).slice(0,batchLimit)
      : shuffle(scopedCards).slice(0,mode === 'unlimited' ? Number.MAX_SAFE_INTEGER : sessionLimit);
    // Among already eligible prompts, separate adjacent siblings when another source is available.
    if(sessionCards.some(c=>c.$id.startsWith('g_'))){
      const sources=new Map(sessionCards.map(c=>[c.$id,parseMedia(c.languageMedia).generated?.sourceId]));
      for(let i=1;i<sessionCards.length;i++){const previous=sources.get(sessionCards[i-1].$id);if(!previous||sources.get(sessionCards[i].$id)!==previous)continue;
        const j=sessionCards.findIndex((c,n)=>n>i&&sources.get(c.$id)!==previous&&phaseOf(stateByCard.get(c.$id))===phaseOf(stateByCard.get(sessionCards[i].$id)));
        if(j!==-1)sessionCards.splice(i,0,sessionCards.splice(j,1)[0]);
      }
    }
    if (sessionCards.length === 0) {
      setEmptyMessage(
        mode === 'due' ? 'No due cards right now.'
          : mode === 'new' ? 'No new cards are available on this schedule within today’s limit.'
            : searchParams.get('week') ? 'No core vocabulary is assigned for this week yet.' : 'You’re caught up for this schedule. New cards become available on study days within your daily limit. Unlimited practice is always available.',
      );
      return;
    }
    setLapCount(0);

    sessionCategoryRef.current = new Map(sessionCards.map(card=>[card.$id, phaseOf(stateByCard.get(card.$id))]));
    setStates(stateByCard);
    setUndoPoint(null);
    setControlMessage('');
    setSessionFinished(0);
    setSessionCardCount(sessionCards.length);

    const classes: Record<string,string> = {};
    if (!isParent) {
      const memberships = await db.class_members.where('userId').equals(user.$id).toArray();
      const assignments = await db.deck_assignments.where('classId').anyOf(memberships.map(m => m.classId)).toArray();
      for (const assignment of assignments) {
        if (queueDeckIds.includes(assignment.deckId)) classes[assignment.deckId] ??= assignment.classId;
      }
    }
    sessionClasses.current = classes;
    const studySession = isParent ? null : await startFlashcardStudySession(user.$id, sessionCards[0].deckId, classes[sessionCards[0].deckId] || null);
    activeSecondsRef.current = 0;
    setActiveSeconds(0);
    studySessionIdRef.current = studySession?.$id || '';
    if (studySession) try { sessionStorage.setItem('lif:open-review:' + user.$id, studySession.$id); } catch { /* Optional recovery. */ }
    setStudySessionId(studySessionIdRef.current);
    setQueueMode(mode);
    setCards(sessionCards);
    setCurrentIndex(0);
    setShowAnswer(false);
    setSessionStarted(true);
    setSessionComplete(false);
    setReviewedCount(0);
    setEmptyMessage('');
    setCardTimes([]);
    cardStartedAt.current = Date.now();
  };

  const startSession=async(mode:StudyMode, practiceIds?: Set<string>)=>{
    if(startingRef.current || locked.current)return;
    if(demo||audio.mode!=='standard'||audio.autoPrompt||audio.onReveal)prepareSound();startingRef.current=true;setStarting(true);setEmptyMessage('');
    try{await finishSession();await prepareSession(mode,practiceIds);}catch(error){setEmptyMessage(error instanceof Error?error.message:'Could not start this study session. Please try again.');}
    finally{startingRef.current=false;setStarting(false);}
  };

  useEffect(() => {
    if (searchParams.get('autostart') !== '1' || !user || autoStartedRef.current) return;
    autoStartedRef.current = true;
    const mode=searchParams.get('mode');
    void startSession(mode==='unlimited' || mode==='due' || mode==='new' ? mode : 'mixed');
  }, [combinedDeckIds, searchParams, user]);

  async function finishSession() {
    if (!studySessionIdRef.current || !user) return;
    await finishFlashcardStudySession(studySessionIdRef.current,user.$id,activeSecondsRef.current);
    try { sessionStorage.removeItem('lif:open-review:' + user.$id); } catch { /* Optional recovery. */ }
    studySessionIdRef.current = '';
    setStudySessionId('');
    setUndoPoint(null);
  }

  // All input paths take this lock synchronously, before the first database read.
  async function runAction(action:() => Promise<void>) {
    if (locked.current) return;
    face.current?.stop();locked.current = true; setBusy(true);setControlMessage('');
    try { await action(); }
    catch (error) { setControlMessage(error instanceof Error ? error.message : 'Could not save this change. Please try again.'); }
    finally { setLeaving(null);setBusy(false);locked.current=false; }
  }

  const finishReceipt=()=>runAction(async()=>{await finishSession();if(demo){setSessionStarted(false);setSessionComplete(false);}else navigate(isCombined?'/decks':workshopReturn('/dashboard'));});

  const handleExit = () => runAction(async()=>{
    await finishSession();
    setUndoPoint(null);
    if (queueMode==='unlimited' && reviewedCount>0) setSessionComplete(true);
    else {setSessionStarted(false);setSessionComplete(false);}
  });

  function handleRate(rating:ReviewRating) {
    if (manualPause || listening || !user || !currentCard || isParent || !showAnswer || sessionComplete || menu || preferencesOpen || reportingCard) return;
    void runAction(async()=>{
      const duration=Math.max(0,Math.round((Date.now()-cardStartedAt.current)/1000));
      const elapsed=Math.min(CARD_TIME_CAP_SECONDS,duration);
      const previousState = states.get(currentCard.$id);
      const phase = sessionCategoryRef.current.get(currentCard.$id) || 'new';
      const point = {cards,index:currentIndex,lap:lapCount,phase,state:previousState,reviewId:crypto.randomUUID(),elapsed};
      let repeat = false;
      let ratedState: StudentCardState | undefined;
      if (queueMode!=='unlimited') {
        const settings=await getDeckStudySettings(user.$id,currentCard.deckId);
        const next = await reviewCard(user.$id,currentCard.$id,currentCard.deckId,rating,{
          presentation:face.current?.side||'standard', reviewId:point.reviewId, lastInQueue:currentIndex === cards.length-1, classId:sessionClasses.current[currentCard.deckId] || null,
          sessionId:studySessionId, elapsedSeconds:elapsed, requestRetention:retentionForIntensity(settings.intensity),
        });
        ratedState=next;
        repeat=next.intervalDays<1;
        setStates(old=>new Map(old).set(currentCard.$id,next));
        if (repeat) sessionCategoryRef.current.set(currentCard.$id,phaseOf(next));
        else {sessionCategoryRef.current.delete(currentCard.$id);setSessionFinished(n=>n+1);}
      }
      activeSecondsRef.current+=elapsed;
      setActiveSeconds(activeSecondsRef.current);
      setCardTimes(old=>[...old,{cardId:currentCard.$id,rating,elapsedSeconds:elapsed}]);
      setReviewedCount(n=>n+1);
      setUndoPoint(point);
      if(prefs.haptics)navigator.vibrate?.(10);
      setLeaving(rating);
      if (motion!=='none' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
        await new Promise(resolve => setTimeout(resolve,motion==='quiet'?85:205));
      const queue=repeat?[...cards,currentCard]:[...cards];
      // Keep short learning steps in the pass while other cards are ready.
      // If all remaining steps are in the future the learner can leave.
      const nextIndex=queue.findIndex((card,i)=>{
        if (i<=currentIndex) return false;
        const state=card.$id===currentCard.$id ? ratedState : states.get(card.$id);
        return queueMode==='unlimited' || !state || !['learning','relearning'].includes(state.status) || Date.parse(state.dueDate)<=Date.now() || !cardTimes.some(t=>t.cardId===card.$id) && card.$id!==currentCard.$id;
      });
      if(demo && reviewedCount+1>=30){setSessionComplete(true);}
      else if(nextIndex!==-1){
        [queue[currentIndex+1],queue[nextIndex]]=[queue[nextIndex],queue[currentIndex+1]];
        setCards(queue);setCurrentIndex(currentIndex+1);
      }
      else if(queueMode==='unlimited'){const next=shuffle(cards);if(next.length>1&&next[0].$id===currentCard.$id)[next[0],next[1]]=[next[1],next[0]];setCards(next);setCurrentIndex(0);setLapCount(n=>n+1);}
      else setSessionComplete(true);
      setShowAnswer(false);cardStartedAt.current=Date.now();
    });
  }

  const browseNext = () => { setCurrentIndex((currentIndex+1)%cards.length);setShowAnswer(false); };
  function skipCurrentCard(kind:'bury'|'suspend') {
    if(!user || !currentCard || isParent)return;
    setMenu(false);
    void runAction(async()=>{
      const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);tomorrow.setHours(0,0,0,0);
      await setCardStudyPreference(user.$id,currentCard.$id,kind==='bury'?{buriedUntil:tomorrow.toISOString()}:{suspended:true});
      const remaining=cards.slice(currentIndex+1).filter(c=>c.$id!==currentCard.$id);
      const practice=cards.filter(c=>c.$id!==currentCard.$id);
      if (queueMode==='unlimited') {
        setCards(practice);setCurrentIndex(practice.length?Math.max(0,practice.indexOf(remaining[0])):0);
        if(!practice.length)setSessionComplete(true);
      } else {
        setCards(remaining);setCurrentIndex(0);if(!remaining.length)setSessionComplete(true);
      }
      sessionCategoryRef.current.delete(currentCard.$id);setSessionCardCount(n=>Math.max(0,n-1));
      setUndoPoint(null);setShowAnswer(false);cardStartedAt.current=Date.now();
      setControlMessage(kind==='bury'?'Card buried until tomorrow.':'Card suspended. Restore it in deck settings.');
    });
  }
  function undoLast() {
    if(!user || !undoPoint || isParent)return;
    void runAction(async()=>{
      const card=undoPoint.cards[undoPoint.index];
      if(queueMode!=='unlimited') {
        await undoLastCardReview(user.$id,card.$id,undoPoint.reviewId);
        if (!sessionCategoryRef.current.has(card.$id))setSessionFinished(n=>Math.max(0,n-1));
        sessionCategoryRef.current.set(card.$id,undoPoint.phase);
        setStates(old=>{const restored=new Map(old);if(undoPoint.state)restored.set(card.$id,undoPoint.state);else restored.delete(card.$id);return restored;});
      }
      setCards(undoPoint.cards);setCurrentIndex(undoPoint.index);setLapCount(undoPoint.lap);
      setReviewedCount(n=>Math.max(0,n-1));setCardTimes(old=>old.slice(0,-1));
      activeSecondsRef.current=Math.max(0,activeSecondsRef.current-undoPoint.elapsed);setActiveSeconds(activeSecondsRef.current);
      setSessionComplete(false);setShowAnswer(true);setUndoPoint(null);cardStartedAt.current=Date.now();
      setControlMessage('Last answer undone.');
    });
  }
  const lastInput=useRef({key:'',time:-Infinity});
  function sendReport() {
    if (!reportingCard || reportReason.trim().length<3)return;
    void runAction(async()=>{await reportFlashcard(reportingCard.$id,reportReason);setReportingCard(null);setReportReason('');setControlMessage('Card reported to your teacher.');});
  }
  useEffect(()=>{
    const keydown=(e:KeyboardEvent)=>{
      if(listening||menu||preferencesOpen||reportingCard||locked.current||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
      const target=e.target instanceof Element?e.target:null;
      if(target?.closest('input,textarea,select,[contenteditable=true],[role=dialog]'))return;
      const key=normalizedKey(e.key);
      const now=performance.now();if(lastInput.current.key===key&&now-lastInput.current.time<90){e.preventDefault();return;}lastInput.current={key,time:now};
      if(!sessionStarted||sessionComplete){
        if(target?.closest('button,a,summary'))return;
        if(key===prefs.keys.reveal||key==='Enter'||key===prefs.keys.again){e.preventDefault();void startSession(sessionComplete?queueMode:selectedQueueMode);}
        else if(sessionComplete&&key===prefs.keys.undo&&undoPoint){e.preventDefault();undoLast();}
        else if(sessionComplete&&key===prefs.keys.exit){e.preventDefault();void finishReceipt();}
        return;
      }
      if(key===prefs.keys.pause){e.preventDefault();setManualPause(v=>!v);return}
      if(manualPause)return;
      if(key===prefs.keys.flow&&user){e.preventDefault();savePreferences(user.$id,{...prefs,flow:!prefs.flow});return;}
      if(key===prefs.keys.listening){e.preventDefault();setListening(cards);return;}
      for(const [action,k] of [['replay','word'],['example','example'],['meaning','meaning']] as const)if(key===prefs.keys[action]){e.preventDefault();face.current?.play(k);return;}
      if(key===prefs.keys.undo&&undoPoint){e.preventDefault();undoLast();return}
      if(key===prefs.keys.exit){e.preventDefault();void handleExit();return}
      if(!showAnswer&&(key===prefs.keys.reveal||key==='Enter')){
        if(target?.closest('button,a,summary')&&(key==='Space'||key==='Enter'))return;
        e.preventDefault();setShowAnswer(true);
      } else if(showAnswer&&!isParent){
        const item=ratingControls.find(item=>prefs.keys[item.rating]===key);
        if(item){e.preventDefault();handleRate(item.rating)}
      }
    };
    window.addEventListener('keydown',keydown);return()=>window.removeEventListener('keydown',keydown);
  });

  const preferencesDialog=preferencesOpen&&user&&<Suspense fallback={null}><StudyPreferences key={user.$id} owner={user.$id} student={!demo&&user.role==='student'} deck={!isCombined||sessionStarted?focusDeck:undefined} previewCards={demo?.cards} onClose={()=>setPreferencesOpen(false)}/></Suspense>;
  const listeningDialog=listening&&user&&<Suspense fallback={null}><ListeningPractice owner={user.$id} cards={listening} p={audio} keys={prefs.keys} close={()=>setListening(null)}/></Suspense>;
  if (!deck && !isCombined) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading deck...</div>
      </div>
    );
  }

  if (!sessionStarted) {
    return (
      <div className="p-4 max-w-lg mx-auto">
        <button onClick={() => navigate(-1)} className="text-gray-500 mb-4">Back</button>
        <h1 className="text-2xl font-bold mb-2">{isCombined ? sessionTitle : deck!.title}</h1>
        {!isCombined && deck!.description && <p className="text-gray-500 mb-6">{deck!.description}</p>}

        {progress && (
          <div className="grid grid-cols-4 gap-3 mb-6">
            <ProgressStat label="New" value={progress.newCount} tone="blue" />
            <ProgressStat label="Familiar" value={progress.familiar} tone="yellow" />
            <ProgressStat label="Known" value={progress.known} tone="green" />
            <ProgressStat label="Due" value={progress.due} tone="red" />
          </div>
        )}

        <div className="deck-sound-tools"><button onClick={()=>setPreferencesOpen(true)}>Study preferences</button>{!isCombined&&user&&<><button onClick={()=>setPackOpen(v=>!v)}>{hasSources||deckId?.startsWith('atlas45-')?'Offline media':'Offline audio'}</button>{(hasSources||deckId?.startsWith('atlas45-'))&&<button onClick={()=>navigate('/decks/'+deckId+'/explore')}>Explore sources</button>}<button onClick={async()=>{try{prepareSound();if(demo)setListening(demo.cards);else{await ensureDeckCards(user.$id,deckId!);setListening(await db.flashcard_cards.where('deckId').equals(deckId!).toArray());}}catch(e){setEmptyMessage((e as Error).message);}}}>Hands-free practice</button></>}</div>
        {packOpen&&user&&deckId&&<Suspense fallback={null}><OfflinePack owner={user.$id} deck={deckId} cards={demo?.cards}/></Suspense>}
        {demo&&deckId==='sample-zh'&&user&&<button className="book-primary mb-3" onClick={()=>{setDeckAudio(user.$id,deckId,cleanAudio({...prefs.audio,...languagePresets['Mandarin Balanced']}));savePreferences(user.$id,{...prefs,flow:true,focus:true,seconds:5,expiry:'reveal',buttons:false});setDeckFocus(user.$id,deckId,'on');setEmptyMessage('Mandarin Balanced · two pronunciations · five seconds to recall. Press Study now.');}}>Use Mandarin controller setup</button>}
        {preferencesDialog}{listeningDialog}
        {eligibility&&<p>{eligibility}</p>}
        {forecastText && <p className="mb-3 text-sm">{forecastText}</p>}
        {emptyMessage && <div className="mb-4 rounded-lg bg-gray-100 p-3 text-sm text-gray-600">{emptyMessage}</div>}

        {!demo&&<><div className="mb-2 grid grid-cols-3 rounded-lg bg-gray-100 p-1">
          <QueueModeButton label="Scheduled" active={selectedQueueMode === 'mixed'} onClick={() => setSelectedQueueMode('mixed')} />
          <QueueModeButton label={isCombined?'Due cards':`Due ${progress?.due || 0}`}  active={selectedQueueMode === 'due'} onClick={() => setSelectedQueueMode('due')} />
          <QueueModeButton label={isCombined?'New cards':`New ${progress?.newCount || 0}`}  active={selectedQueueMode === 'new'} onClick={() => setSelectedQueueMode('new')} />
        </div>

        <button
          onClick={() => setSelectedQueueMode('unlimited')}
          className={`mb-4 w-full rounded-lg border p-3 text-left transition-colors ${
            selectedQueueMode === 'unlimited'
              ? 'border-blue-300 bg-blue-50'
              : 'border-gray-200 hover:bg-gray-50'
          }`}
        >
          <span className="block text-sm font-semibold text-gray-900">Unlimited study</span>
          <span className="block text-xs text-gray-500">
            Go through the whole deck as many times as you like. Nothing is scheduled, so none of
            your cards get pushed further away — they still come back when they were going to.
          </span>
        </button>

        </>}
        <Button loading={starting} disabled={starting} onClick={() => void startSession(selectedQueueMode)} className="w-full" size="lg">
          {demo?'Study now':selectedQueueMode === 'unlimited' ? 'Start unlimited study' : `Start ${selectedQueueMode} session`}
        </Button>

        {isTeacher && !isCombined && (
          <div className="mt-4 rounded-xl border border-gray-200 bg-white p-4">
            <h3 className="font-medium">Teach this deck</h3>
            <p className="mt-1 text-sm text-gray-500">
              Open a full-screen slideshow to work through the cards with the whole class. Nothing is
              recorded against your own review history.
            </p>
            <Button
              onClick={() => navigate(`/decks/${deckId}/present`)}
              variant="secondary"
              className="mt-3 w-full"
            >
              Present to class
            </Button>
          </div>
        )}
      </div>
    );
  }

  const title = isCombined ? sessionTitle : deck!.title;
  if (sessionComplete) {
    const difficult = new Set(cardTimes.filter(t=>t.rating==='again'||t.rating==='hard').map(t=>t.cardId));
    const practice = queueMode==='unlimited';
    const completed = practice ? new Set(cardTimes.map(t=>t.cardId)).size : sessionFinished;
    return <section className="book-study book-receipt" {...themed}>
      {prefs.celebration!=='off'&&<LivingBook size={58}/>}<h2>{practice?'Practice complete':'Session complete'}</h2>
      <p>{practice?completed:new Set(cardTimes.map(t=>t.cardId)).size} {new Set(cardTimes.map(t=>t.cardId)).size===1?'card':'cards'} {practice?'practised':'reviewed'} · {Math.floor(activeSeconds/60)}m {activeSeconds%60}s focused</p>
      {!practice && forecastText && <p>{forecastText}{forecast && !forecast.due && Number.isFinite(forecast.next) ? ' · Next review '+new Date(forecast.next).toLocaleString(undefined,{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}) : ''}</p>}
      {user&&!practice&&!isParent&&reviewedCount>0&&prefs.celebration!=='off'&&<Milestone owner={user.$id} cleared={forecast?.due===0} level={prefs.celebration}/>}
      {practice&&<p>Unlimited practice leaves due dates unchanged.</p>}
      <details><summary>Review details</summary><div className="grid grid-cols-4 gap-2 py-3">{ratingControls.map(item=><div key={item.rating}><b>{cardTimes.filter(t=>t.rating===item.rating).length}</b> {item.label}</div>)}</div></details>
      {controlMessage&&<p role="status">{controlMessage}</p>}{emptyMessage&&<p role="status">{emptyMessage}</p>}
      <div><button className="book-primary" disabled={busy||starting} onClick={()=>void startSession(queueMode)}>Continue studying</button>
      {difficult.size>0&&<button disabled={busy||starting} onClick={()=>void startSession('unlimited',difficult)}>Practise difficult cards</button>}</div>
      {undoPoint&&<button disabled={busy||starting} onClick={undoLast}>Undo last answer</button>}
      <button disabled={busy||starting} onClick={()=>void finishReceipt()}>Finish for now</button>
    </section>;
  }
  const phaseCounts = {new:0,learning:0,review:0};
  for(const phase of sessionCategoryRef.current.values())phaseCounts[phase]++;
  const state = currentCard && states.get(currentCard.$id);
  const bucket = state ? masteryBucketForState(state) : 'new';
  const mastery = phaseOf(state)==='learning'?'Learning':bucket==='known'?'Known':bucket==='familiar'?'Familiar':'New';
  const unlimited=queueMode==='unlimited';
  const label=isParent?'Browse':unlimited?'Unlimited practice':'Scheduled review';
  const position=isParent||unlimited?`${currentIndex+1} / ${cards.length}`:label;
  return <section className="book-study" {...themed} data-flow={prefs.flow} data-left={prefs.leftHand} onFocusCapture={e=>setHandlingAccess((e.target as Element).matches('.book-reading[data-scrollable=true]'))} onBlurCapture={()=>setHandlingAccess(false)}>
    <header className="book-tools">{!prefs.flow&&<button disabled={busy} onClick={()=>void handleExit()}>{unlimited?'Finish practice':'Exit session'}</button>}<div>
      {undoPoint&&!prefs.flow&&<button disabled={busy} onClick={undoLast}>Undo</button>}
      <button aria-label="Study controls" disabled={busy} onClick={()=>setMenu(true)}>Controls</button></div></header>
    <div className="book-title"><LivingBook size={28}/><h1>{title}</h1></div>
    {prefs.counters&&<div className="book-counts" aria-label="Session progress">{isParent||unlimited?<span>{label}{unlimited?` · Round ${lapCount+1} · ${reviewedCount} ratings`:''}</span>:<>
      <span className="groups">{(['new','learning','review'] as const).map(group=><span key={group}><b>{phaseCounts[group]}</b> {group}</span>)}</span>
      <span className="book-leaves">{[1,2,3,4,5,6].map(n=><i key={n} aria-hidden="true" data-filled={sessionCardCount>0 && sessionFinished*6>=n*sessionCardCount}/>)}<span>{sessionFinished} / {sessionCardCount} done</span></span></>}</div>}
    {eligibility&&!prefs.flow&&<p className="audio-status">{eligibility}</p>}
    {manualPause&&<button className="book-reveal" onClick={()=>setManualPause(false)}>Resume study</button>}
    {currentCard&&<ReviewFace key={currentCard.$id+':'+currentIndex+':'+lapCount} card={currentCard} next={cards[currentIndex+1]} title={label} position={isParent||unlimited?position:''} mastery={prefs.mastery?mastery:''} sensitivity={{light:32,standard:48,firm:72}[prefs.sensitivity]}
      onContext={isTeacher&&!auth.workshopMode&&hasChineseWorkspace(user)?openConversation:undefined} actions={face} seed={seed+':'+currentCard.$id+(unlimited?':'+lapCount:'')} prefs={prefs} audio={audio} owner={owner||''} focus={!isParent&&focusEnabled} paused={studyPaused} arrival={motion==='none'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:motion==='expressive'?280:motion==='quiet'?80:180}
      examples={personal?.contexts.get(currentCard.$id)} favourite={personal&&fieldValue(personal.fields,currentCard.$id,'favourite')} rotation={(state?.reviewCount||0)+lapCount} memoryAid={(personal&&fieldValue(personal.fields,currentCard.$id,'note'))??memoryAid} revealed={showAnswer} disabled={busy||manualPause||!!listening||menu||preferencesOpen||!!reportingCard} leaving={leaving} browse={isParent} onReveal={()=>setShowAnswer(true)} onRate={handleRate} onBrowse={browseNext}/>}
    {!isParent&&<div className="book-ratings" data-concealed={!prefs.buttons||prefs.flow} aria-label="Choose a rating">{ratingControls.map(r=><button key={r.rating} disabled={!showAnswer||busy} aria-label={r.label+', keyboard '+prefs.keys[r.rating]} onClick={()=>handleRate(r.rating)}><span>{r.arrow}</span>{r.label}</button>)}</div>}
    {!isParent&&prefs.guide&&!prefs.flow&&<p className="book-guide">Reveal, then swipe. ← Again · ↑ Hard · → Good · ↓ Easy <button onClick={()=>user&&savePreferences(user.$id,{...prefs,guide:false})}>Got it</button></p>}
    {controlMessage&&!reportingCard&&<p role="status" className="book-message">{controlMessage}</p>}
    {menu&&<Modal open title="Study controls" onClose={()=>{setMenu(false);setEntryOpen(false);revisitConversation(null);}}><div className="book-actions">
      {conversation?<Suspense fallback={<p>Opening conversation…</p>}><FlashcardConversation slug={conversation.book} id={conversation.id} close={()=>{revisitConversation(null);setMenu(false);setEntryOpen(false)}}/></Suspense>:entryOpen&&currentCard&&owner?<WordPanel revisit={openConversation} owner={owner} id={currentCard.$id} onClose={()=>setEntryOpen(false)}/>:<>
      {showAnswer&&!demo&&!isParent&&!auth.workshopMode&&<button onClick={()=>setEntryOpen(true)}>My Vocabulary</button>}
      {user&&<><button onClick={()=>{setMenu(false);setPreferencesOpen(true)}}>Study preferences</button>
      <label><input type="checkbox" checked={prefs.flow} onChange={e=>savePreferences(user.$id,{...prefs,flow:e.target.checked})}/> Flow Mode</label>
      {!isParent&&<label><input type="checkbox" checked={focusEnabled} onChange={e=>{if(deckOverride===undefined)savePreferences(user.$id,{...prefs,focus:e.target.checked});else setDeckFocus(user.$id,focusDeck,e.target.checked?'on':'off')}}/> Speed Focus</label>}</>}
      {prefs.flow&&<><button onClick={()=>{setMenu(false);void handleExit()}}>Finish session</button>{undoPoint&&<button onClick={()=>{setMenu(false);undoLast()}}>Undo</button>}</>}
      <button onClick={()=>{setMenu(false);setListening(cards);}}>Hands-free practice</button>
      {!demo&&!isParent&&<>
      <button onClick={()=>{if(user&&currentCard)void db.app_metadata.put({key:'challenge-pin:'+user.$id+':'+currentCard.$id,value:'1'}).then(()=>{setMenu(false);setControlMessage('Pinned to My challenge cards.')})}}>Pin to My challenge cards</button>
      <button onClick={()=>skipCurrentCard('bury')}>Bury until tomorrow</button><button onClick={()=>skipCurrentCard('suspend')}>Suspend card</button>
      <button onClick={()=>{setMenu(false);setReportingCard(currentCard);}}>Report a card</button></>}
      <button onClick={()=>setMenu(false)}>Return to card</button></>}</div></Modal>}
    {preferencesDialog}{listeningDialog}
    {reportingCard&&<Modal open title="Report a card" onClose={()=>setReportingCard(null)}><label>What needs correcting?<textarea className="my-3 w-full rounded border p-2" rows={4} value={reportReason} onChange={e=>setReportReason(e.target.value)}/></label>{controlMessage&&<p role="alert">{controlMessage}</p>}<Button disabled={busy||reportReason.trim().length<3} onClick={sendReport}>Send report</Button></Modal>}
  </section>;
}

function QueueModeButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
        active ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
      }`}
    >
      {label}
    </button>
  );
}

function ProgressStat({ label, value, tone }: { label: string; value: number; tone: 'blue' | 'yellow' | 'green' | 'red' }) {
  const classes = {
    blue: 'bg-blue-50 text-blue-700',
    yellow: 'bg-yellow-50 text-yellow-700',
    green: 'bg-green-50 text-green-700',
    red: 'bg-red-50 text-red-700',
  };
  return (
    <div className={`rounded-xl p-3 text-center ${classes[tone]}`}>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-xs">{label}</div>
    </div>
  );
}

export function Confetti() {
  const pieces = Array.from({ length: 40 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 0.8,
    duration: 1.5 + Math.random() * 1.5,
    color: ['#e94c9d', '#5b7cff', '#22c55e', '#f59e0b', '#a855f7', '#0284c7'][i % 6],
    size: 6 + Math.random() * 6,
    rotation: Math.random() * 360,
  }));

  return (
    <div className="confetti-container" aria-hidden="true">
      {pieces.map(p => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            backgroundColor: p.color,
            width: `${p.size}px`,
            height: `${p.size}px`,
            transform: `rotate(${p.rotation}deg)`,
          }}
        />
      ))}
    </div>
  );
}
