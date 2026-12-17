import {lazy,Suspense} from 'react';
const StudyInsights=lazy(()=>import('@/components/flashcards/StudyInsights'));
import {prepareSound} from '@/services/pronunciation';
import {PreferencesButton} from '@/components/flashcards/PreferencesButton';
import {PersonalReviewSchedule} from '@/components/ReviewDaysPicker';
import TeacherSection from '@/components/teachers/TeacherSection';
import {ensureDeckCards} from '@/services/flashcard-cache';
import { StudentVocabularyChooser } from '@/components/StudentVocabularyChooser';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/schema';
import { syncDecksFromServer, DEFAULT_DECK_STUDY_SETTINGS, deletePersonalDeck, getDeckCards, getDeckProgress, getDeckStudySettings, getStudentDecks, saveDeckStudySettings, setCardStudyPreference, updateEntireDeck, type DeckStudySettings, type EditableDeckCard } from '@/services/flashcard.service';
import { buildFlashcardDeckCsv } from '@/utils/csv-parser';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { AssignDeckModal } from '@/components/common/AssignDeckModal';
import { classLabel } from '@/utils/helpers';
import type { FlashcardCard, FlashcardDeck } from '@/types';

import {MediaEditor} from '@/components/flashcards/MediaEditor';
import {parseMedia} from '@/services/card-media';
import {mediaUploader,type SelectedFiles} from '@/services/card-media-authoring';
interface DeckEditorState {
  deck: FlashcardDeck;
  cards: FlashcardCard[];
}

interface StudentDeckInsight {
  classNames: string[];
  due: number;
  learning: number;
  newCount: number;
  longTerm: number;
}
interface CustomStudyPreset { id: string; name: string; deckIds: string[]; tags: string[]; filter: 'all'|'due'|'new'|'difficult'; limit: number }

export function DecksListPage() {
  const { user, isTeacher } = useAuth();
  const [assigningDeck, setAssigningDeck] = useState<FlashcardDeck | null>(null);
  const [editingDeck, setEditingDeck] = useState<DeckEditorState | null>(null);
  const [openingEditorId, setOpeningEditorId] = useState('');
  const [exportingDeckId, setExportingDeckId] = useState('');
  const [actionError, setActionError] = useState('');
  const [toolsOpen,setToolsOpen]=useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshMessage, setRefreshMessage] = useState('');
  const refreshDecks = async () => {
    if (!user || refreshing) return;
    setRefreshing(true); setActionError(''); setRefreshMessage('');
    try {
      if (!navigator.onLine) throw new Error('Reconnect to refresh decks. Your downloaded cards remain available.');
      const memberships = await db.class_members.where('userId').equals(user.$id).toArray();
      const owned = await db.classes.where('teacherId').equals(user.$id).toArray();
      const classIds = [...new Set([...memberships.map(m => m.classId), ...owned.map(c => c.$id)])];
      if (!await syncDecksFromServer(classIds, user.$id)) throw new Error('Could not refresh decks. Please retry.');
      const current = isTeacher ? await db.flashcard_decks.where('creatorId').equals(user.$id).toArray() : await getStudentDecks(user.$id);
      for (const deck of current) await ensureDeckCards(user.$id, deck.$id, true);
      setRefreshMessage('Decks refreshed.');
    } catch (error) { setActionError(error instanceof Error ? error.message : 'Could not refresh decks. Please retry.'); }
    finally { setRefreshing(false); }
  };
  const [deletingDeckId, setDeletingDeckId] = useState('');
  const [selectedDeckIds, setSelectedDeckIds] = useState<Set<string> | null>(null);
  const [sessionSize, setSessionSize] = useState(30);
  const [showCustomStudy, setShowCustomStudy] = useState(false);
  const [customTags, setCustomTags] = useState<Set<string>>(new Set());
  const [customFilter, setCustomFilter] = useState<CustomStudyPreset['filter']>('all');
  const [customLimit, setCustomLimit] = useState(30);
  const [presetName, setPresetName] = useState('');
  const [customPresets, setCustomPresets] = useState<CustomStudyPreset[]>([]);
  const [studySettingsDeck, setStudySettingsDeck] = useState<FlashcardDeck | null>(null);
  const [studySettings, setStudySettings] = useState<DeckStudySettings>(DEFAULT_DECK_STUDY_SETTINGS);
  const [suspendedCards, setSuspendedCards] = useState<FlashcardCard[]>([]);
  const navigate = useNavigate();

  const decks = useLiveQuery(async () => {
    if (!user) return [];
    if (isTeacher) {
      return db.flashcard_decks.where('creatorId').equals(user.$id).toArray();
    }
    return getStudentDecks(user.$id);
  }, [user?.$id, isTeacher]);

  const studentDeckInsights = useLiveQuery(async () => {
    if (!user || isTeacher || !decks) return {} as Record<string, StudentDeckInsight>;
    const memberships = await db.class_members.where('userId').equals(user.$id).toArray();
    const classIds = [...new Set(memberships.map(membership => membership.classId))];
    const [assignments, classes] = await Promise.all([
      classIds.length ? db.deck_assignments.where('classId').anyOf(classIds).toArray() : [],
      Promise.all(classIds.map(id => db.classes.get(id))),
    ]);
    const classNameById = new Map(classes.filter(Boolean).map(cls => [cls!.$id, classLabel(cls!)]));
    const classNamesByDeck = assignments.reduce<Record<string, string[]>>((map, assignment) => {
      const name = classNameById.get(assignment.classId);
      if (name && !(map[assignment.deckId] || []).includes(name)) (map[assignment.deckId] ||= []).push(name);
      return map;
    }, {});
    const rows = await Promise.all(decks.map(async deck => {
      const progress = await getDeckProgress(user.$id, deck.$id);
      return [deck.$id, { classNames: classNamesByDeck[deck.$id] || [], due: progress.due, learning: progress.learning, newCount: progress.newCount, longTerm: progress.known }] as const;
    }));
    return Object.fromEntries(rows) as Record<string, StudentDeckInsight>;
  }, [user?.$id, isTeacher, decks]);

  const recommendedDeckIds = useMemo(() => {
    if (!decks?.length || !studentDeckInsights) return [];
    const personal=decks.filter(deck=>deck.type==='personal');
    const due = personal.filter(deck => {
      const insight = studentDeckInsights[deck.$id];
      return insight && (insight.due > 0 || insight.learning > 0);
    }).map(deck => deck.$id);
    if (due.length) return due;
    const nextNew = personal.find(deck => (studentDeckInsights[deck.$id]?.newCount || 0) > 0);
    return nextNew ? [nextNew.$id] : personal.slice(0, 1).map(deck => deck.$id);
  }, [decks, studentDeckInsights]);
  const availableTags = useLiveQuery(async () => {
    if (isTeacher || !decks?.length) return [];
    const cards = await db.flashcard_cards.where('deckId').anyOf(decks.map(deck => deck.$id)).toArray();
    return [...new Set(cards.flatMap(card => card.tags).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  }, [isTeacher, decks]);

  // Class names per deck, so a teacher can see where a deck is already assigned
  // without opening the dialog.
  const classNamesByDeck = useLiveQuery(async () => {
    if (!user || !isTeacher) return {} as Record<string, string[]>;
    const [assignments, classes] = await Promise.all([
      db.deck_assignments.toArray(),
      db.classes.where('teacherId').equals(user.$id).toArray(),
    ]);
    const nameById = new Map(classes.map(c => [c.$id, classLabel(c)]));
    const map: Record<string, string[]> = {};
    for (const assignment of assignments) {
      const name = nameById.get(assignment.classId);
      if (!name) continue;
      (map[assignment.deckId] ||= []).push(name);
    }
    return map;
  }, [user?.$id, isTeacher]);

  const teacherDecks = decks?.filter(d => d.type === 'teacher') || [];
  const personalDecks = decks?.filter(d => d.type === 'personal') || [];

  useEffect(() => {
    if (!user || isTeacher || !decks || !studentDeckInsights) return;
    void Promise.all([
      db.app_metadata.get(`studyDecks_${user.$id}`),
      db.app_metadata.get(`studySessionSize_${user.$id}`),
    ]).then(([savedDecks, savedSize]) => {
      const available = new Set(decks.filter(deck=>deck.type==='personal').map(deck => deck.$id));
      let ids = recommendedDeckIds;
      if (savedDecks) {
        try { ids = (JSON.parse(savedDecks.value) as string[]).filter(id => available.has(id)); } catch { /* use every deck */ }
      }
      setSelectedDeckIds(new Set(ids.filter(id=>available.has(id))));
      const parsedSize = Number(savedSize?.value || 30);
      setSessionSize(Math.min(100, Math.max(5, Number.isFinite(parsedSize) ? parsedSize : 30)));
    });
  }, [decks, isTeacher, recommendedDeckIds, studentDeckInsights, user]);

  useEffect(() => {
    if (!user || isTeacher) return;
    void db.app_metadata.get(`customStudyPresets:${user.$id}`).then(row => {
      try { setCustomPresets(JSON.parse(row?.value || '[]') as CustomStudyPreset[]); } catch { setCustomPresets([]); }
    });
  }, [isTeacher, user]);

  const saveStudyDecks = (ids: string[]) => {
    if (!user) return;
    const next = new Set(ids);
    setSelectedDeckIds(next);
    void db.app_metadata.put({ key: `studyDecks_${user.$id}`, value: JSON.stringify(ids) });
  };

  const toggleStudyDeck = (deckId: string) => {
    if (!user) return;
    const next = new Set(selectedDeckIds || []);
    if (next.has(deckId)) next.delete(deckId); else next.add(deckId);
    saveStudyDecks([...next]);
  };

  const beginCombinedStudy = () => {
    const ids = [...(selectedDeckIds || [])];
    if (!ids.length) return;
    prepareSound();
    navigate(`/decks/combined/review?decks=${encodeURIComponent(ids.join(','))}&limit=${sessionSize}&autostart=1`);
  };
  const beginCustomStudy = (preset?: CustomStudyPreset) => {
    const deckIds = (preset?.deckIds || [...(selectedDeckIds || [])]).filter(id=>personalDecks.some(deck=>deck.$id===id));
    if (!deckIds.length) return;
    const tags = preset?.tags || [...customTags];
    const filter = preset?.filter || customFilter;
    const limit = preset?.limit || customLimit;
    navigate(`/decks/combined/review?decks=${encodeURIComponent(deckIds.join(','))}&limit=${limit}&filter=${filter}&tags=${encodeURIComponent(tags.join('|'))}&autostart=1`);
  };
  const saveCustomPreset = async () => {
    if (!user || !presetName.trim() || !(selectedDeckIds?.size)) return;
    const preset: CustomStudyPreset = { id: crypto.randomUUID(), name: presetName.trim(), deckIds: [...selectedDeckIds], tags: [...customTags], filter: customFilter, limit: customLimit };
    const next = [...customPresets, preset].slice(-12);
    setCustomPresets(next); setPresetName('');
    await db.app_metadata.put({ key: `customStudyPresets:${user.$id}`, value: JSON.stringify(next) });
  };
  const openStudySettings = async (deck:FlashcardDeck) => { if(!user)return;await ensureDeckCards(user.$id,deck.$id);setStudySettingsDeck(deck);setStudySettings(await getDeckStudySettings(user.$id,deck.$id));const preferences=await db.student_deck_notes.where('userId').equals(user.$id).and(row=>Boolean(row.suspended)).toArray();const ids=new Set(preferences.map(row=>row.cardId));setSuspendedCards((await getDeckCards(deck.$id)).filter(card=>ids.has(card.$id))); };

  const exportDeck = async (deck: FlashcardDeck) => {
    setActionError('');
    setExportingDeckId(deck.$id);
    try {
      if(user)await ensureDeckCards(user.$id,deck.$id);
      const cards = await getDeckCards(deck.$id);
      const csv = `\uFEFF${buildFlashcardDeckCsv(cards)}`;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${deck.title.trim().replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '') || 'flashcards'}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Could not export this deck.');
    } finally {
      setExportingDeckId('');
    }
  };

  const openDeckEditor = async (deck: FlashcardDeck) => {
    setActionError('');
    setOpeningEditorId(deck.$id);
    try {
      if(user)await ensureDeckCards(user.$id,deck.$id);
      const all=await getDeckCards(deck.$id),ordinary=all.filter(c=>!c.$id.startsWith('g_'));
      if(all.length&&!ordinary.length)navigate('/decks/'+deck.$id+'/sources');else setEditingDeck({deck,cards:ordinary});
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Could not open this deck.');
    } finally {
      setOpeningEditorId('');
    }
  };

  const renderDeck = (deck: FlashcardDeck) => {
    const classNames = classNamesByDeck?.[deck.$id] || [];
    const canEdit = deck.creatorId === user?.$id && (isTeacher || deck.type === 'personal');
    return (
      <Card key={deck.$id}>
        <div className="flex items-start justify-between gap-3">
          <Link to={`/decks/${deck.$id}/review`} className="min-w-0 flex-1">
            <h3 className="font-medium">{deck.title}</h3>
            {deck.description && <p className="text-sm text-gray-500">{deck.description}</p>}
            {isTeacher && (
              <p className="text-xs text-gray-400 mt-1">
                {classNames.length > 0 ? `In: ${classNames.join(', ')}` : 'Not in any class yet'}
              </p>
            )}
          </Link>
          {canEdit && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link to={`/decks/${deck.$id}/sources`}><Button size="sm" variant="secondary">Author sources</Button></Link>
              {isTeacher && <Link to={`/decks/${deck.$id}/present`}>
                <Button size="sm">Present</Button>
              </Link>}
              {isTeacher && <Button size="sm" variant="secondary" onClick={() => setAssigningDeck(deck)}>
                Assign
              </Button>}
              <Button size="sm" variant="secondary" loading={exportingDeckId === deck.$id} onClick={() => void exportDeck(deck)}>Export CSV</Button>
              <Button size="sm" variant="secondary" loading={openingEditorId === deck.$id} onClick={() => void openDeckEditor(deck)}>Edit</Button>
              {!isTeacher && <Button size="sm" variant="danger" loading={deletingDeckId === deck.$id} onClick={() => { if (!user || !window.confirm(`Delete “${deck.title}” and all of its cards?`)) return; setDeletingDeckId(deck.$id); void deletePersonalDeck(deck.$id, user.$id).catch(cause => setActionError(cause instanceof Error ? cause.message : 'Could not delete deck.')).finally(() => setDeletingDeckId('')); }}>Delete</Button>}
            </div>
          )}
        </div>
      </Card>
    );
  };

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Knowledge</h1>
        {user && ['student','teacher','admin'].includes(user.role) && <Link className="underline" to="/vocabulary">My Vocabulary</Link>}
        {isTeacher ? (
          <Link to="/decks/new">
            <Button size="sm">New deck</Button>
          </Link>
        ) : (
          <div className="flex gap-2"><Link to="/decks/new"><Button size="sm">Create my deck</Button></Link><Link to="/decks/import"><Button size="sm" variant="secondary">Import CSV</Button></Link></div>
        )}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3"><Button variant="secondary" size="sm" disabled={refreshing} onClick={() => void refreshDecks()}>{refreshing ? 'Refreshing…' : 'Refresh decks'}</Button><span className="text-sm text-slate-500">Words update Fridays after 09:00 China time, or when you next come online.</span>{refreshMessage && <span role="status" className="text-sm">{refreshMessage}</span>}</div>
      {actionError && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{actionError}</p>}

      {user?.role==='student' && <PersonalReviewSchedule userId={user.$id}/>}<details className="mb-3 rounded-lg border p-3" onToggle={e=>setToolsOpen(e.currentTarget.open)}><summary>Study tools</summary><PreferencesButton/> <Link className="underline" to="/practice/pronunciation/zh">Try multimedia flashcards</Link>{toolsOpen&&user?.role==='student'&&decks&&<Suspense fallback={null}><StudyInsights key={user.$id} owner={user.$id} decks={decks} selected={[...(selectedDeckIds||[])]}/></Suspense>}</details>
      {user && decks && <StudentVocabularyChooser userId={user.$id} decks={decks} limit={sessionSize} teacher={isTeacher}/>}
      {!isTeacher && personalDecks.length > 0 && (
        <details className="mb-6"><summary className="cursor-pointer text-sm text-slate-500">Custom study · my personal decks</summary>
        <section className="mb-6 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 pb-24 sm:pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-wider text-blue-700">Recommended session</p><h2 className="mt-1 text-xl font-semibold text-slate-900">Choose what to study</h2><p className="mt-1 text-sm text-slate-500">Due decks are selected first. Your choices are remembered.</p></div>
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <button className="rounded-lg bg-white px-3 py-2 text-blue-700 shadow-sm" onClick={() => saveStudyDecks(recommendedDeckIds)}>Recommended</button>
              <button className="rounded-lg bg-white px-3 py-2 text-slate-600 shadow-sm" onClick={() => saveStudyDecks(personalDecks.map(deck => deck.$id))}>All</button>
              <button className="rounded-lg bg-white px-3 py-2 text-slate-600 shadow-sm" onClick={() => saveStudyDecks([])}>Clear</button>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            {personalDecks.map(deck => {
              const insight = studentDeckInsights?.[deck.$id];
              return (
              <div key={deck.$id} className="flex items-center gap-2 rounded-xl border bg-white p-3">
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                  <input type="checkbox" className="h-5 w-5 rounded" checked={selectedDeckIds?.has(deck.$id) ?? false} onChange={() => toggleStudyDeck(deck.$id)} />
                  <span className="min-w-0 flex-1"><strong className="block truncate text-sm">{deck.title}</strong>{insight?.classNames.length ? <span className="block truncate text-xs font-medium text-blue-600">{insight.classNames.join(' · ')}</span> : deck.description && <span className="block truncate text-xs text-slate-500">{deck.description}</span>}<span className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-semibold"><span className="rounded bg-blue-50 px-1.5 py-0.5 text-blue-700">{insight?.due || 0} due</span><span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-700">{insight?.learning || 0} learning</span><span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">{insight?.newCount || 0} new</span>{Boolean(insight?.longTerm) && <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">{insight?.longTerm} long-term</span>}</span></span>
                </label>
                <details className="relative shrink-0"><summary className="cursor-pointer list-none rounded-lg px-2 py-1 text-xl text-slate-500 hover:bg-slate-100" aria-label={`More options for ${deck.title}`}>•••</summary><div className="absolute right-0 z-20 mt-1 rounded-xl border bg-white p-2 shadow-lg"><button className="block w-full whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-slate-100" onClick={()=>void openStudySettings(deck)}>Study settings</button><button className="block w-full whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-slate-100" disabled={exportingDeckId === deck.$id} onClick={() => void exportDeck(deck)}>{exportingDeckId === deck.$id ? 'Exporting…' : 'Export CSV'}</button></div></details>
              </div>
            );})}
          </div>
          <div className="sticky bottom-20 z-10 mt-4 rounded-2xl border border-blue-200 bg-white/95 p-3 shadow-xl backdrop-blur sm:bottom-3">
            <div className="mb-2 flex items-center justify-between gap-4 text-sm text-slate-600"><span>{selectedDeckIds?.size ?? 0} {selectedDeckIds?.size === 1 ? 'deck' : 'decks'} selected</span><span>{sessionSize} cards</span></div>
            <div className="grid grid-cols-2 gap-2"><Button size="lg" variant="secondary" disabled={(selectedDeckIds?.size ?? 0) === 0} onClick={() => setShowCustomStudy(true)}>Custom study</Button><Button size="lg" className="w-full bg-blue-600" disabled={(selectedDeckIds?.size ?? 0) === 0} onClick={beginCombinedStudy}>Study Now</Button></div>
          </div>
        </section></details>
      )}

      {isTeacher && teacherDecks.length > 0 && (
        <TeacherSection title="Manage source decks" meta={teacherDecks.length}>
          <div className="space-y-3">
            {teacherDecks.map(renderDeck)}
          </div>
        </TeacherSection>
      )}

      {isTeacher && personalDecks.length > 0 && (
        <TeacherSection title="My Cards" tone="lavender" meta={personalDecks.length}>
          <div className="space-y-3">
            {personalDecks.map(renderDeck)}
          </div>
        </TeacherSection>
      )}

      {!isTeacher && personalDecks.length > 0 && <section className="mb-6"><h2 className="mb-3 text-lg font-semibold">My decks</h2><p className="mb-3 text-sm text-slate-500">Your private decks. Edit cards in a table, add new rows, export, or delete them.</p><div className="space-y-3">{personalDecks.map(renderDeck)}</div></section>}

      {decks && decks.length === 0 && (
        <Card className="text-center py-8">
          <p className="text-gray-400">
            {isTeacher ? 'No decks yet. Create one!' : 'No flashcard decks available yet'}
          </p>
        </Card>
      )}

      {user && isTeacher && (
        <AssignDeckModal
          deck={assigningDeck}
          teacherId={user.$id}
          onClose={() => setAssigningDeck(null)}
        />
      )}
      {user && editingDeck && <EditDeckModal deck={editingDeck.deck} initialCards={editingDeck.cards} creatorId={user.$id} onClose={() => setEditingDeck(null)} />}
      {showCustomStudy && <Modal open onClose={() => setShowCustomStudy(false)} title="Custom study"><div className="space-y-4"><p className="text-sm text-slate-600">Build a temporary session from the selected decks. This does not duplicate or move any cards.</p><label className="block text-sm font-medium">Cards to include<select className="mt-1 w-full rounded-lg border px-3 py-2" value={customFilter} onChange={event => setCustomFilter(event.target.value as CustomStudyPreset['filter'])}><option value="all">All matching cards</option><option value="due">Due cards</option><option value="new">New cards</option><option value="difficult">Cards I have struggled with</option></select></label><label className="block text-sm font-medium">Maximum cards<input type="number" min={5} max={200} className="mt-1 w-full rounded-lg border px-3 py-2" value={customLimit} onChange={event => setCustomLimit(Math.min(200, Math.max(5, Number(event.target.value) || 30)))} /></label>{Boolean(availableTags?.length) && <fieldset><legend className="mb-2 text-sm font-medium">Tags <span className="font-normal text-slate-500">(leave empty for every tag)</span></legend><div className="flex max-h-36 flex-wrap gap-2 overflow-y-auto">{availableTags?.map(tag => <button type="button" key={tag} onClick={() => setCustomTags(current => { const next=new Set(current);if(next.has(tag))next.delete(tag);else next.add(tag);return next; })} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${customTags.has(tag)?'border-emerald-700 bg-emerald-50 text-emerald-800':'border-slate-200 bg-white text-slate-600'}`}>{tag}</button>)}</div></fieldset>}<Button className="w-full" onClick={() => beginCustomStudy()}>Start custom study</Button><div className="border-t pt-4"><label className="block text-sm font-medium">Save these choices<input className="mt-1 w-full rounded-lg border px-3 py-2" value={presetName} onChange={event => setPresetName(event.target.value)} placeholder="Friday vocabulary review" /></label><Button size="sm" variant="secondary" className="mt-2" disabled={!presetName.trim()} onClick={() => void saveCustomPreset()}>Save preset</Button>{customPresets.length > 0 && <div className="mt-3 space-y-2"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Saved presets</p>{customPresets.map(preset => <div key={preset.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"><button className="min-w-0 flex-1 truncate text-left text-sm font-semibold" onClick={() => beginCustomStudy(preset)}>{preset.name}</button><button aria-label={`Delete ${preset.name}`} className="ml-2 text-slate-400 hover:text-red-600" onClick={() => { const next=customPresets.filter(item=>item.id!==preset.id);setCustomPresets(next);if(user)void db.app_metadata.put({key:`customStudyPresets:${user.$id}`,value:JSON.stringify(next)}); }}>×</button></div>)}</div>}</div></div></Modal>}
      {studySettingsDeck&&user&&<Modal open onClose={()=>setStudySettingsDeck(null)} title={`Study settings · ${studySettingsDeck.title}`}><div className="space-y-4"><p className="text-sm text-slate-600">Simple controls for how much and how intensely this deck is studied.</p><label className="block text-sm font-medium">New cards per study day<input type="number" min={0} max={100} className="mt-1 w-full rounded-lg border px-3 py-2" value={studySettings.newLimit} onChange={event=>setStudySettings({...studySettings,newLimit:Math.min(100,Math.max(0,Number(event.target.value)||0))})}/></label><label className="block text-sm font-medium">Review cards per session<input type="number" min={5} max={200} className="mt-1 w-full rounded-lg border px-3 py-2" value={studySettings.reviewLimit} onChange={event=>setStudySettings({...studySettings,reviewLimit:Math.min(200,Math.max(5,Number(event.target.value)||50))})}/></label><label className="block text-sm font-medium">Practice intensity<select className="mt-1 w-full rounded-lg border px-3 py-2" value={studySettings.intensity} onChange={event=>setStudySettings({...studySettings,intensity:event.target.value as DeckStudySettings['intensity']})}><option value="gentle">Gentle · fewer repetitions</option><option value="balanced">Balanced</option><option value="intensive">Intensive · stronger retention</option></select></label><label className="block text-sm font-medium">Unlimited practice order<select className="mt-1 w-full rounded-lg border px-3 py-2" value={studySettings.order} onChange={event=>setStudySettings({...studySettings,order:event.target.value as DeckStudySettings['order']})}><option value="due">Most overdue first</option><option value="random">Random</option></select></label><Button className="w-full" onClick={()=>void saveDeckStudySettings(user.$id,studySettingsDeck.$id,studySettings).then(()=>setStudySettingsDeck(null))}>Save settings</Button>{suspendedCards.length>0&&<div className="border-t pt-4"><h3 className="font-semibold">Suspended cards</h3><div className="mt-2 max-h-40 space-y-2 overflow-y-auto">{suspendedCards.map(card=><div key={card.$id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm"><span className="truncate">{card.front}</span><button className="font-semibold text-blue-700" onClick={()=>void setCardStudyPreference(user.$id,card.$id,{suspended:false}).then(()=>setSuspendedCards(current=>current.filter(item=>item.$id!==card.$id)))}>Restore</button></div>)}</div></div>}</div></Modal>}
    </div>
  );
}

interface EditableRow extends EditableDeckCard { clientId: string; }

function EditDeckModal({ deck, initialCards, creatorId, onClose }: {
  deck: FlashcardDeck;
  initialCards: FlashcardCard[];
  creatorId: string;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(deck.title);
  const [description, setDescription] = useState(deck.description);
  const [files,setFiles]=useState<SelectedFiles>({});
  const [rows, setRows] = useState<EditableRow[]>(() => initialCards.map(card => ({
    clientId: card.$id,languageMedia:card.languageMedia,
    id: card.$id,
    front: card.frontMarkdown || card.front,
    back: card.backMarkdown || card.back,
    hint: card.hint,
    tags: card.tags,
  })));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const removedCount = initialCards.length - rows.filter(row => row.id).length;
  const invalidRows = rows.some(row => !row.front.trim() || !row.back.trim());

  const updateRow = (clientId: string, patch: Partial<EditableRow>) => {
    setRows(current => current.map(row => row.clientId === clientId ? { ...row, ...patch } : row));
  };
  const addRow = () => {
    setRows(current => [...current, {
      clientId: `new-${crypto.randomUUID()}`,
      front: '',
      back: '',
      hint: '',
      tags: [],
    }]);
  };
  const save = async () => {
    if (!title.trim() || !rows.length || invalidRows) return;
    setSaving(true);
    setError('');
    try {
      const upload=mediaUploader(files);
      const cards=[];for(const row of rows){const {id,front,back,hint,tags}=row;cards.push({id,front,back,hint,tags,languageMedia:(await upload(deck.$id,parseMedia(row.languageMedia)))??(row.languageMedia!==undefined?'':undefined)});}
      await updateEntireDeck(deck.$id, creatorId, {
        title,
        description,
        cards,
      });
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this deck.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={`Edit deck · ${rows.length} cards`} panelClassName="sm:max-w-6xl">
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium text-gray-700">Deck title
            <input className="mt-1 w-full rounded-lg border px-3 py-2" value={title} onChange={event => setTitle(event.target.value)} />
          </label>
          <label className="text-sm font-medium text-gray-700">Description
            <input className="mt-1 w-full rounded-lg border px-3 py-2" value={description} onChange={event => setDescription(event.target.value)} />
          </label>
        </div>

        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead className="sticky top-0 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
              <tr><th className="w-10 px-3 py-2">#</th><th className="w-[28%] px-3 py-2">Front</th><th className="w-[38%] px-3 py-2">Back</th><th className="w-[14%] px-3 py-2">Hint</th><th className="w-[16%] px-3 py-2">Tags</th><th className="w-12 px-3 py-2"><span className="sr-only">Delete</span></th></tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((row, index) => (
                <tr key={row.clientId} className="align-top">
                  <td className="px-3 py-3 text-gray-400">{index + 1}</td>
                  <td className="p-2"><textarea aria-label={`Card ${index + 1} front`} rows={3} className="w-full resize-y rounded-lg border px-2 py-2" value={row.front} onChange={event => updateRow(row.clientId, { front: event.target.value })} /></td>
                  <td className="p-2"><textarea aria-label={`Card ${index + 1} back`} rows={3} className="w-full resize-y rounded-lg border px-2 py-2" value={row.back} onChange={event => updateRow(row.clientId, { back: event.target.value })} /><MediaEditor owner={creatorId} deckId={deck.$id} cardId={row.id} front={row.front} back={row.back} files={files} onFiles={setFiles} value={parseMedia(row.languageMedia)} onChange={v=>updateRow(row.clientId,{languageMedia:JSON.stringify(v)})}/></td>
                  <td className="p-2"><textarea aria-label={`Card ${index + 1} hint`} rows={3} className="w-full resize-y rounded-lg border px-2 py-2" value={row.hint} onChange={event => updateRow(row.clientId, { hint: event.target.value })} /></td>
                  <td className="p-2"><textarea aria-label={`Card ${index + 1} tags`} rows={3} className="w-full resize-y rounded-lg border px-2 py-2" value={row.tags.join(', ')} onChange={event => updateRow(row.clientId, { tags: event.target.value.split(',').map(tag => tag.trim()).filter(Boolean) })} /></td>
                  <td className="p-2"><button type="button" aria-label={`Delete card ${index + 1}`} title="Delete card" className="rounded-lg px-3 py-2 text-xl text-red-500 hover:bg-red-50" onClick={() => setRows(current => current.filter(item => item.clientId !== row.clientId))}>×</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Button type="button" variant="secondary" onClick={addRow}>+ Add card</Button>
        {removedCount > 0 && <p className="text-sm text-red-600">{removedCount} existing {removedCount === 1 ? 'card' : 'cards'} will be deleted when you save.</p>}
        {!rows.length && <p className="text-sm text-red-600">Add at least one card before saving.</p>}
        {invalidRows && <p className="text-sm text-amber-700">Every card needs both a front and a back.</p>}
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2 border-t pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="button" loading={saving} disabled={!title.trim() || !rows.length || invalidRows} onClick={() => void save()}>Save deck</Button>
        </div>
      </div>
    </Modal>
  );
}
