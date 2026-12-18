import { deleteText } from '@/services/text.service';
import { Modal } from '@/components/common/Modal';
import TeacherExamples from '@/components/teachers/TeacherExamples';
import { assignedReadingLink } from '@/utils/assigned-reading-link';
import { TextDiscussionButton } from '@/components/texts/TextDiscussionButton';
import { useWeeklyTextDiscussions } from '@/hooks/useWeeklyTextDiscussions';
import type { ReadingDiscussionListing } from '@/services/reading-discussion.service';
import { CreateTextModal } from '@/components/texts/CreateTextModal';
import { TextPurposeLabels } from '@/components/texts/TextPurpose';
import { CopyTextLinkButton } from '@/components/texts/CopyTextLinkButton';
import { textAssignmentAvailable } from '@/services/text-schedule';
import { lazy, Suspense, useState } from 'react';
import { PERSONAL_WORKSPACE_OWNER_ID } from '@/services/personal-workspace';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/db/schema';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { TextEditorModal } from '@/components/texts/TextEditorModal';
import { classLabel } from '@/utils/helpers';
import type { Class, LearningText } from '@/types';

const CopyToPages = lazy(()=>import('@/features/notes/CopyWriting').then(m=>({default:m.CopyToPages})));

export function TextsPage() {
  const [copying,setCopying]=useState<LearningText|null>(null);
  const { user, isTeacher } = useAuth(); const [creating, setCreating] = useState(false); const [editing,setEditing]=useState<LearningText|null>(null);
  const notesOwner=isTeacher && user?.$id===PERSONAL_WORKSPACE_OWNER_ID;
  const [deleting, setDeleting] = useState<LearningText | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  async function confirmDelete() {
    if (!deleting || !user || !isTeacher || deleteBusy) return;
    setDeleteBusy(true); setDeleteError('');
    try { await deleteText(deleting.$id, user.$id); setDeleting(null); }
    catch (error) { setDeleteError(error instanceof Error ? error.message : 'Could not delete the text. Please try again.'); }
    finally { setDeleteBusy(false); }
  }
  const discussions = useWeeklyTextDiscussions(undefined, user?.$id);
  const classes = useLiveQuery(async () => user ? (isTeacher ? db.classes.where('teacherId').equals(user.$id).toArray() : Promise.all((await db.class_members.where('userId').equals(user.$id).toArray()).map(m => db.classes.get(m.classId))).then(x => x.filter(Boolean))) : [], [user?.$id, isTeacher]);
  const rows = useLiveQuery(async () => {
    if (!user) return [];
    const texts = isTeacher ? await db.texts.where('teacherId').equals(user.$id).toArray() : await (async () => { const ids = [...new Set((await db.text_assignments.where('classId').anyOf((classes || []).map(c => c!.$id)).toArray()).filter(a=>textAssignmentAvailable(a)).map(a => a.textId))]; return ids.length ? db.texts.where('$id').anyOf(ids).toArray() : []; })();
    return Promise.all(texts.map(async text => ({ text, assignments: (await db.text_assignments.where('textId').equals(text.$id).toArray()).filter(a=>isTeacher||((classes||[]).some(c=>c?.$id===a.classId)&&textAssignmentAvailable(a))) })));
  }, [user?.$id, isTeacher, classes]);
  return <div className="p-4 max-w-4xl mx-auto space-y-5"><header className={isTeacher?"teacher-page-head":"space-y-5"}><div><h1 className="text-2xl font-bold">Texts</h1><p className="text-sm text-gray-500">Assigned readings open with the text and discussion side by side. Choose Text only whenever you prefer.</p>
      {isTeacher && <Link to="/discussions" className="mt-2 inline-block text-sm font-medium text-blue-700 underline">View all discussions and writing prompts</Link>}
    </div>{isTeacher && <div className="flex flex-wrap items-center justify-center gap-3">
      {notesOwner && <Link className="text-sm underline" to="/create/text?resume=1">Resume draft</Link>}
      <Button size="lg" className="shrink-0" onClick={() => setCreating(true)}>Add a Text</Button></div>}</header>
    <div className={isTeacher?"teacher-library-grid":""}><div className="teacher-library-main">
    {rows?.length ? <TextsByWeek rows={rows} classes={classes||[]} isTeacher={isTeacher} discussions={discussions} onEdit={setEditing} onCopy={notesOwner?setCopying:undefined} onDelete={text => { setDeleteError(''); setDeleting(text); }}/> : <EmptyState title="No texts yet" message={isTeacher ? 'Upload a text for close reading and discussion.' : 'Assigned readings will appear here.'}/>}
    </div>{isTeacher&&<aside className="teacher-library-aside"><TeacherExamples section="texts"/></aside>}</div>
    {notesOwner && copying && <Suspense fallback={<p role="status">Opening private Notes…</p>}>
      <CopyToPages key={copying.$id} text={copying} close={()=>setCopying(null)}/>
    </Suspense>}
    {deleting && <Modal open title="Delete text?" onClose={() => { if (!deleteBusy) setDeleting(null); }}>
      <p>Delete “{deleting.title}” from your texts and all assigned classes? Students will no longer be able to open this reading. This cannot be undone.</p>
      {deleteError && <p role="alert" className="mt-3 text-sm text-red-700">{deleteError}</p>}
      <div className="mt-4 flex justify-end gap-2"><Button variant="secondary" disabled={deleteBusy} onClick={() => setDeleting(null)}>Cancel</Button><Button variant="danger" loading={deleteBusy} onClick={() => void confirmDelete()}>Delete text</Button></div>
    </Modal>}
    {creating && user && classes && <CreateTextModal teacherId={user.$id} classes={classes.map(c => ({id:c!.$id,name:classLabel(c)}))} onClose={() => setCreating(false)}/>}
    {editing&&user&&classes&&<TextEditorModal text={editing} teacherId={user.$id} classes={classes.map(c=>({id:c!.$id,name:classLabel(c)}))} onClose={()=>setEditing(null)}/>}
  </div>;
}

function TextsByWeek({rows,classes,isTeacher,onEdit,onDelete,onCopy,discussions}:{rows:Array<{text:LearningText;assignments:Array<{classId:string;assignedAt:string;isCopywork?:boolean;isAssignedReading?:boolean}>}>;classes:Array<Class|undefined>;isTeacher:boolean;onEdit:(text:LearningText)=>void;onCopy?:(text:LearningText)=>void;onDelete:(text:LearningText)=>void;discussions:ReadingDiscussionListing[]}) {
  const groups=new Map<string,typeof rows>(); for(const row of rows){const date=row.assignments.map(a=>a.assignedAt).sort()[0]||row.text.createdAt,key=weekKey(date);groups.set(key,[...(groups.get(key)||[]),row]);}
  const weeks=[...groups.entries()].sort((a,b)=>b[0].localeCompare(a[0])); const [open,setOpen]=useState<Set<string>>(new Set());
  return <div className="space-y-3">{weeks.map(([week,items])=>{const isOpen=open.has(week);return <div key={week} className="teacher-week-group"><button aria-expanded={isOpen} className="w-full rounded-lg border bg-white p-3 text-left font-semibold" onClick={()=>setOpen(current=>{const next=new Set(current);if(next.has(week))next.delete(week);else next.add(week);return next})}>{isOpen?'▾':'▸'} Week of {new Date(`${week}T00:00:00`).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})} <span className="text-sm font-normal text-gray-500">({items.length})</span></button>{isOpen&&<div className="mt-2 space-y-2">{items.map(({text,assignments})=><Card key={text.$id}><div className="flex justify-between gap-3"><Link to={assignedReadingLink(text.$id, assignments)}><h2 className="font-semibold">{text.title}</h2><p className="text-sm text-gray-500">{text.author||'Unknown author'} · {assignments.map(a=>classLabel(classes.find(c=>c?.$id===a.classId))).join(', ')||'Not assigned'}</p><span className="mt-2 flex flex-wrap gap-2">{assignments.map(a=><span key={a.classId} className="text-xs">{assignments.length>1&&`${classLabel(classes.find(c=>c?.$id===a.classId))}: `}<TextPurposeLabels value={a}/></span>)}</span></Link>{isTeacher&&<div className="flex flex-wrap gap-2"><CopyTextLinkButton textId={text.$id} title={text.title}/><Link to={`/texts/${text.$id}/present`}><Button size="sm">Present</Button></Link><Button size="sm" variant="secondary" onClick={()=>onEdit(text)}>Edit text & access</Button>
      {onCopy && text.teacherId===PERSONAL_WORKSPACE_OWNER_ID && <Button size="sm" variant="secondary" onClick={()=>onCopy(text)}>Save a copy to Pages…</Button>}
      <Button size="sm" variant="danger" onClick={()=>onDelete(text)}>Delete</Button></div>}</div>{assignments.filter(a=>a.isAssignedReading).length>1&&<div className="mt-2 flex flex-wrap gap-2" aria-label="Choose class discussion">{assignments.filter(a=>a.isAssignedReading).map(a=><Link key={a.classId} to={assignedReadingLink(text.$id,[a])} className="rounded-lg border bg-blue-50 px-3 py-2 text-sm font-medium text-blue-800">Discussion · {classLabel(classes.find(c=>c?.$id===a.classId))}</Link>)}</div>}{!isTeacher&&<div className="flex flex-wrap gap-2">{discussions.filter(row=>row.textId===text.$id&&assignments.some(a=>a.classId===row.classId)).map(row=><div key={row.id}>{discussions.filter(d=>d.textId===text.$id).length>1&&<span className="mr-2 text-xs text-gray-600">{classLabel(classes.find(c=>c?.$id===row.classId))}</span>}<TextDiscussionButton discussion={row}/></div>)}</div>}</Card>)}</div>}</div>})}</div>;
}
function weekKey(value:string){const d=new Date(value),day=(d.getDay()+6)%7;d.setDate(d.getDate()-day);return d.toISOString().slice(0,10)}
