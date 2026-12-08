import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { client, DATABASE_ID } from '@/lib/appwrite';
import { executeLearningContent } from '@/services/learning-content.service';
import { useAuth } from '@/contexts/AuthContext';

type Poll = { $id: string; $updatedAt: string; roundId: string; question: string; optionsJson: string; status: string };
type Vote = { $id: string; classId: string; roundId: string; userId: string; choice: number };
type Snapshot = { poll: Poll | null; votes: Vote[]; owner: boolean; className: string };
const presets: Record<string, string[]> = { '1–4': ['1', '2', '3', '4'], 'A–D': ['A', 'B', 'C', 'D'], 'A–B': ['A', 'B'] };
const button = 'rounded-xl border px-4 py-3 font-semibold disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-indigo-500';

export function ClassPollPage() {
  const { classId = '' } = useParams();
  const { user } = useAuth();
  return <ClassPollRoom key={`${classId}:${user?.$id}`} classId={classId} />;
}

function ClassPollRoom({classId}: {classId: string}) {
  const { user } = useAuth();
  const [poll, setPoll] = useState<Poll | null>(null);
  const [votes, setVotes] = useState<Record<string, Vote>>({});
  const [owner, setOwner] = useState(false);
  const [className, setClassName] = useState('Class poll');
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [question, setQuestion] = useState('');
  const [preset, setPreset] = useState('1–4');
  const [custom, setCustom] = useState('Agree\nDisagree');
  const [showResults, setShowResults] = useState(false);
  const [offline, setOffline] = useState(!navigator.onLine);
  const lock = useRef(false);
  const acceptPoll = useCallback((next: Poll | null) => {
    setPoll(old => !next ? old : !old || next.$updatedAt >= old.$updatedAt ? next : old);
  }, []);
  const mergeVotes = useCallback((incoming: Vote[]) => setVotes(old => ({...old, ...Object.fromEntries(incoming.map(v => [v.$id, v]))})), []);

  useEffect(() => {
    let active = true, loading = false, lastCheck = 0;
    const refresh = async () => {
      if (loading) return;
      loading = true; lastCheck = Date.now();
      try {
        const data = await executeLearningContent<Snapshot>({action: 'readClassPoll', classId});
        if (!active) return;
        acceptPoll(data.poll); mergeVotes(data.votes); setOwner(data.owner); setClassName(data.className); setLoaded(true); setError('');
      } catch (e) { if (active) setError((e as Error).message); }
      finally { loading = false; }
    };
    const unsubscribe = client.subscribe<Poll | Vote>([
      `databases.${DATABASE_ID}.collections.class_polls.documents.${classId}`,
      `databases.${DATABASE_ID}.collections.class_poll_votes.documents`,
    ], event => {
      if (!active) return;
      const data = event.payload;
      if ('optionsJson' in data && data.$id === classId) acceptPoll(data);
      else if ('choice' in data && data.classId === classId) mergeVotes([data]);
    });
    const resume = () => { setOffline(!navigator.onLine); if (!document.hidden && navigator.onLine && Date.now() - lastCheck > 10000) void refresh(); };
    const manual = () => void refresh();
    window.addEventListener('online', resume); window.addEventListener('offline', resume);
    document.addEventListener('visibilitychange', resume); window.addEventListener('class-poll-check', manual);
    void refresh();
    return () => { active = false; unsubscribe(); window.removeEventListener('online', resume); window.removeEventListener('offline', resume); document.removeEventListener('visibilitychange', resume); window.removeEventListener('class-poll-check', manual); };
  }, [classId, user?.$id, acceptPoll, mergeVotes]);

  const run = async (payload: Record<string, unknown>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try {
      const result = await executeLearningContent<{poll?: Poll; vote?: Vote}>({...payload, classId});
      if (result.poll) acceptPoll(result.poll);
      if (result.vote) mergeVotes([result.vote]);
      if (payload.action === 'startClassPoll') { setShowResults(false); setQuestion(''); }
    } catch (e) { setError((e as Error).message); }
    finally { lock.current = false; setBusy(false); }
  };
  const options: string[] = poll ? JSON.parse(poll.optionsJson) : [];
  const currentVotes = Object.values(votes).filter(v => v.roundId === poll?.roundId);
  const mine = currentVotes.find(v => v.userId === user?.$id);
  const draftOptions = preset === 'Custom' ? custom.split('\n').map(s => s.trim()).filter(Boolean) : presets[preset];
  const valid = draftOptions.length >= 2 && draftOptions.length <= 4 && draftOptions.every(s => s.length <= 120);

  return <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-8">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <Link to={`/classes/${classId}`} className="text-sm text-slate-600">← Back to class</Link>
      <button className="text-sm underline" onClick={() => window.dispatchEvent(new Event('class-poll-check'))}>Check connection</button>
    </header>
    <div><p className="text-sm text-slate-500">{className}</p><h1 className="mt-1 text-3xl font-bold">{owner ? 'Class polls' : 'Class vote'}</h1><p className="mt-2 text-slate-600">Keep this screen open. Each new question appears here automatically.</p></div>
    {offline && <p role="status" className="rounded-xl bg-amber-50 p-3">You’re offline. Reconnect before voting.</p>}
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{error} Use Check connection to catch up.</p>}
    {!loaded ? <p>Opening the voting room…</p> : <>
      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm" aria-label="Current question">
        {!poll ? <p className="text-xl">{owner ? 'Ready for your first question.' : 'Waiting for your teacher’s first question…'}</p> : <>
          <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-indigo-600">{poll.status === 'open' ? 'Voting open' : 'Voting closed'}</p>
          <h2 className="mb-6 text-2xl font-semibold">{poll.question || 'Listen to your teacher’s question, then choose.'}</h2>
          <div className="grid grid-cols-2 gap-3">{options.map((option, index) => <button key={`${poll.roundId}-${index}`} disabled={owner || busy || offline || poll.status !== 'open' || Boolean(mine)} aria-pressed={mine?.choice === index} onClick={() => void run({action:'voteClassPoll',roundId:poll.roundId,choice:index})} className={`${button} min-h-24 break-words text-2xl ${mine?.choice === index ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-slate-50'}`}>{option}</button>)}</div>
          {!owner && <p role="status" className="mt-4 text-center font-medium">{mine ? `Vote saved: ${options[mine.choice]}. You’re ready for the next question.` : poll.status === 'open' ? 'Tap once to submit your answer.' : 'Stay here for the next question.'}</p>}
          {owner && <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center gap-3"><strong aria-live="polite">{currentVotes.length} responses</strong><button className={button} onClick={() => setShowResults(!showResults)}>{showResults ? 'Hide results' : 'Show results'}</button>{poll.status === 'open' && <button className={button} disabled={busy || offline} onClick={() => void run({action:'closeClassPoll',roundId:poll.roundId})}>Close voting</button>}</div>
            {showResults && <div className="space-y-3" aria-label="Poll results">{options.map((option,index) => {const count = currentVotes.filter(v=>v.choice===index).length; const percent = currentVotes.length ? Math.round(count/currentVotes.length*100) : 0; return <div key={index}><div className="flex justify-between gap-3 text-sm"><span>{option}</span><strong>{count} · {percent}%</strong></div><div className="mt-1 h-4 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-500" style={{width:`${percent}%`}} /></div></div>;})}</div>}
          </div>}
        </>}
      </section>
      {owner && <form className="space-y-4 rounded-3xl bg-slate-50 p-6" onSubmit={e => {e.preventDefault(); if(valid) void run({action:'startClassPoll',question,options:draftOptions});}}>
        <h2 className="text-xl font-semibold">{poll ? 'Next question' : 'Create poll'}</h2>
        <p className="text-sm text-slate-600">Ask aloud or add a question below. Starting a new question resets everyone’s answer buttons.</p>
        <label className="block text-sm font-medium">Question (optional)<input value={question} maxLength={500} onChange={e=>setQuestion(e.target.value)} placeholder="Ask aloud, or type your question…" className="mt-2 w-full rounded-xl border bg-white p-3" /></label>
        <div className="flex flex-wrap gap-2" aria-label="Answer format">{[...Object.keys(presets),'Custom'].map(key=><button key={key} type="button" aria-pressed={preset===key} className={`${button} ${preset===key?'bg-indigo-600 text-white':'bg-white'}`} onClick={()=>setPreset(key)}>{key}</button>)}</div>
        {preset==='Custom' && <label className="block text-sm font-medium">Choices (2–4 lines, up to 120 characters each)<textarea className="mt-2 w-full rounded-xl border p-3" rows={4} value={custom} onChange={e=>setCustom(e.target.value)} /></label>}
        <button type="submit" disabled={!valid || busy || offline} className={`${button} w-full bg-indigo-600 text-white`}>{busy ? 'Saving…' : poll ? 'Start next question' : 'Start voting'}</button>
        <p className="text-sm text-slate-500">Students: open this class → Class vote. Results are visible only on your screen.</p>
      </form>}
    </>}
    <p className="text-xs text-slate-500">Live updates while this screen is open. No timed refreshes. Returning to the tab or reconnecting checks once for missed updates.</p>
  </main>;
}
