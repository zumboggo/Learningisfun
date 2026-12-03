import { useEffect, useId, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { WorkshopLink as Link } from '@/components/WorkshopLink';
import { GameLaunchLink } from '@/components/GameLaunchLink';
import { EditReadingContribution } from '@/components/discussions/EditReadingContribution';
import { executeLearningContent } from '@/services/learning-content.service';
import { readingDiscussion, readingWeek, currentReadingWeek, type ReadingDiscussionListing, type ReadingDiscussionPost } from '@/services/reading-discussion.service';
import { localEntries, readPortfolio, type Entry } from '@/services/ethics-portfolio.service';
import { readAnimatedLibrary, invalidateAnimatedLibrary } from '@/services/use-animated-library';
import { STONE_CLASS_ID } from '@/services/stone.service';

export type MyResponse = { reading: ReadingDiscussionListing; post: ReadingDiscussionPost; canEdit: boolean; context: ReadingDiscussionPost[]; teacherReplies: ReadingDiscussionPost[] };
type NotebookAssignment = { assignmentId: string; classId: string; id: string; title: string; releaseAt: string; notebookAssigned?: boolean };
type Group = { id: string; title: string; date: string; responses: MyResponse[]; notebook?: NotebookAssignment; entry?: Entry };
const kind = (post: ReadingDiscussionPost) => post.parentId ? 'Reply' : ({ question: 'Question', thought: 'Thought', connection: 'Connection' }[post.category]);
const date = (value: string) => new Date(value).toLocaleString(undefined, { timeZone: 'Asia/Shanghai' });

export function MyResponses({ classId, userId }: { classId: string; userId: string }) {
  const panelId = useId();
  const ethics = classId === STONE_CLASS_ID;
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<MyResponse[]>();
  const [notebooks, setNotebooks] = useState<NotebookAssignment[]>([]);
  const [error, setError] = useState(''), [loading, setLoading] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [openWeeks, setOpenWeeks] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<string>(), [busy, setBusy] = useState(false), [saved, setSaved] = useState('');
  const [refresh, setRefresh] = useState(0);
  const entries = useLiveQuery(() => ethics ? localEntries(userId, classId) : [], [ethics, userId, classId], []);
  useEffect(() => {
    if (!open) return;
    let active = true;
    void Promise.allSettled([
      executeLearningContent<{ responses: MyResponse[] }>({ action: 'listMyReadingResponses', listingClassId: classId }).then(result => { if (active) setRows(result.responses); }),
      ethics ? (async () => {
        const library = await readAnimatedLibrary(userId, false) as { assignments: NotebookAssignment[] };
        await readPortfolio(userId, classId);
        if (active) setNotebooks(library.assignments.filter(row => row.classId === classId));
      })() : Promise.resolve(),
    ]).then(results => {
      if (!active) return;
      if (results.some(result => result.status === 'rejected')) setError('Some responses could not be loaded.');
      setLoading(false);
    });
    return () => { active = false; };
  }, [classId, userId, ethics, open, refresh]);
  useEffect(() => {
    const update = (event: Event) => {
      if (event.type !== 'online' && (event as CustomEvent).detail !== classId) return;
      if (ethics) invalidateAnimatedLibrary(userId);
      setLoading(true); setError(''); setRefresh(value => value + 1);
    };
    window.addEventListener('class-materials-refreshed', update);
    window.addEventListener('online', update);
    return () => { window.removeEventListener('class-materials-refreshed', update); window.removeEventListener('online', update); };
  }, [classId, userId, ethics]);
  const groups = new Map<string, Group>();
  for (const row of rows || []) {
    if (!groups.has(row.reading.id)) groups.set(row.reading.id, {...row.reading, responses: []});
    groups.get(row.reading.id)!.responses.push(row);
  }
  for (const notebook of notebooks) {
    const entry = entries.find(entry => !entry.preview && entry.source.kind === 'episode-notes' && entry.source.format === 'animated' && entry.source.episode === notebook.id);
    if (!entry?.answers.some(answer => answer.trim())) continue;
    groups.set('notebook:' + notebook.assignmentId, {id: 'notebook:' + notebook.assignmentId, title: notebook.title, date: notebook.releaseAt || '', responses: [], notebook, entry});
  }
  const currentWeek = currentReadingWeek();
  const weeks = new Map<string, Group[]>([[currentWeek, []]]);
  for (const group of groups.values()) {
    const week = readingWeek(group.date);
    weeks.set(week, [...(weeks.get(week) || []), group]);
  }
  const orderedWeeks = [...weeks].sort(([a], [b]) => a === b ? 0 : a === currentWeek ? -1 : b === currentWeek ? 1 : a === 'Unscheduled' ? 1 : b === 'Unscheduled' ? -1 : b.localeCompare(a));
  return <section aria-label="My responses" className="min-w-0 overflow-hidden rounded-xl border border-teal-200 bg-white">
    <button type="button" aria-expanded={open} aria-controls={panelId} onClick={() => { if (!open) { setLoading(true); setError(''); } setOpen(value => !value); }} className="flex min-h-11 w-full items-center justify-between gap-3 bg-teal-50 px-4 py-2 text-left font-semibold text-teal-950 hover:bg-teal-100">
      <span>My Responses</span><span aria-hidden="true">{open ? '▴' : '▾'}</span>
    </button>
    <div id={panelId} hidden={!open} className="space-y-3 border-t border-teal-200 p-3">
      {loading && <p role="status">Loading responses…</p>}
      {error && <p role="alert">{error} <button className="underline" onClick={() => { setLoading(true); setError(''); setRefresh(value => value + 1); }}>Retry</button></p>}
      {saved && <p role="status" className="text-sm text-teal-800">{saved}</p>}
      {orderedWeeks.map(([week, weekGroups]) => <section key={week} className="rounded-lg border border-slate-200">
        <button className="flex min-h-11 w-full items-center justify-between gap-2 p-3 text-left font-semibold text-teal-950" disabled={!!editing} aria-expanded={openWeeks[week] ?? week === currentWeek} aria-controls={panelId + week} onClick={() => setOpenWeeks(value => ({...value, [week]: !(value[week] ?? week === currentWeek)}))}>
          <span>{week === currentWeek ? 'This week · ' + week : week === 'Unscheduled' ? week : 'Week of ' + week}</span><span aria-hidden="true">{(openWeeks[week] ?? week === currentWeek) ? '▴' : '▾'}</span>
        </button>
        <div id={panelId + week} hidden={!(openWeeks[week] ?? week === currentWeek)} className="divide-y divide-slate-200 px-3 pb-2">
          {!weekGroups.length && !loading && <p className="text-sm text-gray-600">{error ? 'Retry to check this week’s work.' : 'No responses this week yet.'}</p>}
          {weekGroups.map(group => <section key={group.id} className="min-w-0">
            <h3><button type="button" aria-label={group.title} className="flex min-h-10 w-full items-center gap-2 py-2 text-left text-sm text-teal-950 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-teal-700" disabled={group.responses.some(row => row.post.id === editing)} aria-expanded={!!openGroups[group.id]} aria-controls={panelId + '-reading-' + group.id} onClick={() => setOpenGroups(value => ({...value, [group.id]: !value[group.id]}))}>
              <span className="min-w-0 flex-1 truncate font-semibold" title={group.title}>{group.title}</span>
              <span className="shrink-0 text-xs text-gray-500">{group.notebook ? `${group.entry?.answers.filter(answer => answer.trim()).length || 0} answers` : `${group.responses.length} ${group.responses.length === 1 ? 'response' : 'responses'}`}</span>
              <span aria-hidden="true">{openGroups[group.id] ? '▴' : '▾'}</span>
            </button></h3>
            <div id={panelId + '-reading-' + group.id} hidden={!openGroups[group.id]} className="space-y-3 pb-3">
            {group.notebook && <div className="space-y-2 text-sm"><p className="text-gray-600">{group.entry?.submitted ? 'Submitted notebook' : 'Saved notebook'}</p>{group.entry?.answers.map((answer, index) => answer.trim() && <div key={index}><strong>Answer {index + 1}</strong><p className="whitespace-pre-wrap">{answer}</p></div>)}<GameLaunchLink className="inline-flex min-h-11 items-center text-teal-800 underline" to={`/game/play/${group.notebook.assignmentId}?notebook=1`}>Edit notebook</GameLaunchLink></div>}
{group.responses.map(row => <article key={row.post.id} className="space-y-3 rounded-xl border border-slate-200 p-3 text-sm [overflow-wrap:anywhere]">
        <div className="flex flex-wrap justify-between gap-2"><strong>{kind(row.post)}</strong><span className="text-xs text-gray-500">{row.post.updatedAt ? 'Edited ' + date(row.post.updatedAt) : date(row.post.createdAt)}</span></div>
        {row.context.map(parent => <blockquote key={parent.id} className="border-l-2 border-teal-200 pl-3 text-gray-600"><strong className="block">{parent.teacher ? 'Teacher' : 'Discussion context'}</strong><p className="whitespace-pre-wrap">{parent.content}</p></blockquote>)}
        {editing === row.post.id ? <EditReadingContribution post={row.post} busy={busy} onCancel={() => setEditing(undefined)} onSave={async fields => {
          setBusy(true); setSaved('');
          try {
            await readingDiscussion('editReadingDiscussion', row.reading.textId, classId, { postId: row.post.id, ...fields });
            setSaved('Response saved. Any mark change requires reassessment.');
            window.dispatchEvent(new CustomEvent('class-materials-refreshed', { detail: classId }));
          } finally { setBusy(false); }
        }} /> : <><p className="whitespace-pre-wrap">{row.post.content}</p>{row.post.quotation && <blockquote className="border-l-2 pl-3 whitespace-pre-wrap">{row.post.quotation}{row.post.paragraph && <span className="block text-xs">Paragraph {row.post.paragraph}</span>}</blockquote>}</>}
        {row.teacherReplies.map(reply => <div key={reply.id} className="rounded-lg bg-teal-50 p-3"><strong>Teacher reply</strong><p className="whitespace-pre-wrap">{reply.content}</p></div>)}
        <div className="flex flex-wrap items-center gap-3">{row.canEdit ? editing !== row.post.id && <button className="min-h-11 font-semibold text-teal-800 underline" disabled={!!editing} onClick={() => { setEditing(row.post.id); setSaved(''); }}>Edit response</button> : <span className="text-gray-500">This thread is locked.</span>}<Link className="min-h-11 inline-flex items-center text-teal-800 underline" to={`/discussions/texts/${row.reading.textId}/${classId}`}>Open discussion</Link></div>
      </article>)}

            </div>
          </section>)}
        </div>
      </section>)}
    </div>
  </section>;
}
