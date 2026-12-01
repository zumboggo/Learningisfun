import {WorkshopLink as Link} from '@/components/WorkshopLink';
import {WritingDiscussionPanel} from '@/components/discussions/WritingDiscussionPanel';
import { Markdown } from '@/components/common/Markdown';
import { MarkdownPasteEditor } from '@/components/common/MarkdownPasteEditor';
import { useCallback, useEffect, useRef, useState } from 'react';
import {useParams} from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { controlLivePresentation, readLivePresentation, submitLiveAnswer, updateWritingPrompt, type LivePresentationState, type WritingPromptSize } from '@/services/presentation.service';

export function LivePresentationPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [state, setState] = useState<LivePresentationState | null>(null);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [revising, setRevising] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState(false);
  const [promptDraft, setPromptDraft] = useState('');
  const [exampleDraft, setExampleDraft] = useState('');
  const [sizeDraft, setSizeDraft] = useState<WritingPromptSize>('large');
  const editing = useRef(false);

  const refresh = useCallback(async () => {
    if (!sessionId || editing.current) return;
    try { setState(await readLivePresentation(sessionId)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load the writing prompt.'); }
  }, [sessionId]);

  useEffect(() => {
    const initial = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(initial);
  }, [refresh]);

  const submit = async () => {
    if (!sessionId || !answer.trim()) return;
    setBusy(true); setError(''); editing.current = false;
    try { await submitLiveAnswer(sessionId, answer); setRevising(false); if(state?.isTeacher)setAnswer(''); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not submit your response.'); }
    finally { setBusy(false); }
  };

  const finish = async () => {
    if (!sessionId || !state) return;
    setBusy(true);setError('');
    try{await controlLivePresentation(sessionId,'end');await refresh();}
    catch(cause){setError(cause instanceof Error?cause.message:'Could not finish the prompt');}
    finally{setBusy(false);}
  };

  const openPromptEditor = () => {
    if (!state) return;
    editing.current = true;
    setPromptDraft(state.activeQuestion?.text || state.session.promptMarkdown || '');
    setExampleDraft(state.exampleResponse || '');
    setSizeDraft(state.promptSize || 'large');
    setEditingPrompt(true);
  };

  const savePrompt = async () => {
    if (!sessionId || !promptDraft.trim()) return;
    setBusy(true); setError('');
    try {
      await updateWritingPrompt(sessionId, promptDraft, true, sizeDraft, exampleDraft);
      setEditingPrompt(false); editing.current = false;
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update the writing prompt.'); }
    finally { setBusy(false); }
  };

  const closePromptEditor = () => { if (busy) return; setEditingPrompt(false); editing.current = false; };

  if (!state) return <main className="flex min-h-screen items-center justify-center bg-gray-950 p-6 text-white">{error || 'Opening writing prompt…'}</main>;
  const question = state.activeQuestion;
  const canSubmit=state.discussion?.canSubmit??state.session.status==='active';

  if (state.isTeacher) {
    return <main className="writing-page"><div className="writing-page-inner">
      <header className="writing-prompt-header">
        <div className="writing-prompt-heading"><Link to={`/classes/${state.session.classId}`} className="text-sm">← Class</Link><h1>Writing Prompt</h1>
          <Markdown preserveLineBreaks content={question?.text || state.session.promptMarkdown || ''} className={`writing-prompt-content ${promptHeadingClass(state.promptSize||'large')} writing-prompt-${state.promptSize||'large'}`}/>
          <p className="writing-progress">{state.answeredCount} of {state.enrolledCount} students submitted</p>
        </div>
        <div className="writing-prompt-actions"><Button variant="secondary" onClick={openPromptEditor}>Edit prompt</Button>{state.session.status==='active'&&<Button variant="danger" loading={busy} onClick={() => window.confirm('Finish this prompt and add its responses to this week?') && void finish()}>Finish and save to week</Button>}</div>
        {state.exampleResponse&&<details className="writing-example"><summary>Example response</summary><Markdown preserveLineBreaks content={state.exampleResponse}/></details>}
      </header>
      {error&&<p role="alert" className="text-red-700">{error}</p>}
      {question&&canSubmit&&<section className="my-5 rounded-xl border bg-white p-4 text-slate-900">
        <h2 className="mb-2 text-lg font-semibold">Add a teacher response</h2>
        <p className="mb-3 text-sm text-slate-600">Each response adds a separate contribution. Students can see it when submissions are shared.</p>
        <MarkdownPasteEditor label="Teacher response" rows={6} placeholder="Contribute a response to the discussion…" value={answer} onChange={setAnswer}/>
        <Button className="mt-3" loading={busy} disabled={!answer.trim()} onClick={()=>void submit()}>Add response</Button>
      </section>}
      {state.discussion&&<WritingDiscussionPanel classId={state.session.classId} sessionId={sessionId!} data={state.discussion} refresh={refresh}/>}
    </div>{editingPrompt&&<WritingPromptEditor prompt={promptDraft} setPrompt={setPromptDraft} example={exampleDraft} setExample={setExampleDraft} size={sizeDraft} setSize={setSizeDraft} busy={busy} error={error} onClose={closePromptEditor} onSave={()=>void savePrompt()}/>}</main>;
  }

  if (!question) return <main className="flex min-h-screen items-center justify-center bg-gray-950 p-8 text-center text-white"><div><h1 className="text-3xl font-bold">This writing prompt is finished</h1><Link to={`/classes/${state.session.classId}`} className="mt-5 inline-block underline">Back to class</Link></div></main>;

  return <main className="min-h-screen bg-slate-950 p-4 text-white sm:p-8"><div className="mx-auto max-w-3xl"><p className="text-sm font-semibold uppercase tracking-wide text-blue-200">Writing Prompt</p><Markdown preserveLineBreaks content={question.text} className={`writing-prompt-content mt-3 ${promptHeadingClass(state.promptSize||'large')}`} />{state.exampleResponse&&<details className="mt-6 rounded-xl border border-white/20 bg-white/10"><summary className="cursor-pointer px-4 py-3 font-semibold text-blue-100">See an example response</summary><Markdown preserveLineBreaks className="border-t border-white/20 px-4 py-4 text-base leading-7 text-white" content={state.exampleResponse}/></details>}{!canSubmit&&<p className="my-4 rounded border border-white/20 p-3">This writing prompt is finished and read-only.</p>}{state.ownAnswer !== null && (!revising||!canSubmit) ? <div className="mt-8 space-y-5"><div className="rounded-xl border border-white/20 bg-white/10 p-5 text-white"><p className="mb-2 text-sm text-blue-100">Your response</p><Markdown preserveLineBreaks className="text-lg leading-8 text-white" content={state.ownAnswer}/></div><p className="text-center text-blue-100">Submitted. You can edit and resubmit while this prompt is open. Your teacher can share it anonymously.</p>{canSubmit&&(question.type === 'paragraph' || state.allowResubmission)&&<Button className="w-full" size="lg" variant="secondary" onClick={()=>{setAnswer(state.ownAnswer||'');setRevising(true);editing.current=true}}>Revise and resubmit</Button>}</div> : canSubmit ? <div className="mt-8"><div className="rounded-xl bg-white p-3 text-gray-950"><MarkdownPasteEditor label="Your response" autoFocus={revising} rows={12} placeholder="Write your paragraph response…" value={answer} onFocus={() => { editing.current = true; }} onBlur={() => { editing.current = false; void refresh(); }} onChange={setAnswer}/></div><Button className="mt-4 w-full" size="lg" loading={busy} disabled={!answer.trim()} onMouseDown={() => { editing.current = false; }} onClick={() => void submit()}>{revising?'Update response':'Submit response'}</Button>{revising&&<button className="mt-3 w-full text-sm text-blue-200" onClick={()=>{setRevising(false);editing.current=false;setAnswer('')}}>Cancel revision</button>}</div>:null}{state.discussion&&<div className="mt-8"><WritingDiscussionPanel classId={state.session.classId} sessionId={sessionId!} data={state.discussion} refresh={refresh}/></div>}{error && <p className="mt-4 text-red-300">{error}</p>}</div></main>;
}

function promptHeadingClass(size: WritingPromptSize): string {
  if (size === 'standard') return 'text-base font-normal';
  if (size === 'extra-large') return 'text-4xl sm:text-6xl';
  return 'text-3xl sm:text-5xl';
}

function WritingPromptEditor({prompt,setPrompt,example,setExample,size,setSize,busy,error,onClose,onSave}:{prompt:string;setPrompt:(value:string)=>void;example:string;setExample:(value:string)=>void;size:WritingPromptSize;setSize:(value:WritingPromptSize)=>void;busy:boolean;error:string;onClose:()=>void;onSave:()=>void}) {
  return <Modal open onClose={onClose} title="Edit writing prompt"><div className="space-y-4">{error&&<p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}<div><p className="mb-1 text-sm font-medium">Prompt</p><MarkdownPasteEditor autoFocus rows={5} value={prompt} onChange={setPrompt} placeholder="What would you like students to write about?" /></div><label className="block text-sm font-medium">Prompt text size<select className="mt-1 w-full rounded-lg border px-3 py-2" value={size} onChange={event=>setSize(event.target.value as WritingPromptSize)}><option value="standard">Standard</option><option value="large">Large</option><option value="extra-large">Extra large</option></select></label><div><p className="text-sm font-medium">Example response (optional)</p><MarkdownPasteEditor label="Example response" rows={6} value={example} onChange={setExample} placeholder="Show students what a strong response might look like…"/></div><p className="text-sm text-gray-500">Students can edit and resubmit while this prompt is open. Their newest response replaces the previous version.</p><Button className="w-full" loading={busy} disabled={!prompt.trim()} onClick={onSave}>Save prompt</Button></div></Modal>;
}
