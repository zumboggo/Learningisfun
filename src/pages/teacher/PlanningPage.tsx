import mobileBoard from '@/features/planning/mobile-board.js?raw';
import mobileStyles from '@/features/planning/mobile-board.css?raw';
import { QuickSearch } from '@/features/notes/QuickSearch';
import { useQuickSearch } from '@/features/notes/use-quick-search';
import { useNotes } from '@/features/notes/use-notes';
import notesBridge from '@/features/planning/notes.js?raw';
import { Navigate, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { functions } from '@/lib/appwrite';
import markup from '@/features/planning/editor.html?raw';
import styles from '@/features/planning/editor.css?raw';
import teacherStyles from '@/features/planning/teacher.css?raw';
import editor from '@/features/planning/editor.js?raw';
import merge from '@/features/planning/merge.js?raw';
import sync from '@/features/planning/sync.js?raw';

// Keep the established editor's styles and print layout isolated from app chrome.
// No separate login, service worker, or public editor URL is introduced.
export function PlanningPage() {
  const { user, isTeacher } = useAuth();
  const {store:notesStore,allowed:notesAllowed,error}=useNotes();
  const notesRef=useRef(notesStore);notesRef.current=notesStore;
  const navigate=useNavigate();
  const frame = useRef<HTMLIFrameElement>(null);
  const quick=useQuickSearch(isTeacher&&notesAllowed,frame);
  const userId = user?.$id;
  const canPlan = !!user && ['student', 'teacher', 'admin'].includes(user.role);
  const document = useMemo(() => {
    if (!userId || !canPlan) return '';
    const script = `window.PLANNING_NOTES=${JSON.stringify(notesAllowed)};window.PLANNING_USER=${JSON.stringify(userId)};window.PLANNING_ORIGIN=${JSON.stringify(window.location.origin)};\n${editor}\n${merge}\n${sync}\n${notesBridge}\n${isTeacher ? mobileBoard : ''}`.replace(/<\/script/gi, '<\\/script');
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Planning</title><style>${styles}\n${teacherStyles}\n${isTeacher ? mobileStyles : ''}</style></head><body>${isTeacher ? markup : markup.replace(' brainstorming', ' planner')}<script>${script}</script></body></html>`;
  }, [userId, canPlan, isTeacher, notesAllowed]);

  useEffect(() => {
    if (!userId || !canPlan) return;
    let active = true;
    const receive = async (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      const request = event.data;
      if(request?.type==='notes-open'&&notesAllowed&&typeof request.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(request.date)&&typeof request.blockId==='string'){navigate('/notes?date='+request.date+'&block='+encodeURIComponent(request.blockId));return;}
      if (request?.type !== 'planning-request' || typeof request.id !== 'string') return;
      if (!['list', 'save', 'delete', 'notes-state', 'notes-task', 'notes-page'].includes(request.action)) return;
      const target = frame.current?.contentWindow;
      try {
        if(request.action.startsWith('notes-')){
          const store=notesRef.current;if(!notesAllowed||!store)throw Error('Private Notes is not ready yet.');
          if(request.action==='notes-page'){
            if(typeof request.title!=='string'||typeof request.content!=='string')throw Error('Invalid board export.');
            const page=await store.createPageFromText(request.title,request.content);
            if(active){
              target?.postMessage({type:'planning-response',id:request.id,data:{page}},window.location.origin);
              navigate('/notes?page='+encodeURIComponent(page));
            }
            return;
          }
          if(request.action==='notes-task'){
            const task=store.notebook.tasks.find(t=>t.id===request.taskId);if(!task)throw Error('Source task is unavailable.');
            const patch=request.patch||{};if(Object.keys(patch).some(key=>!['done','archived','removed','detached','slot','order','boardId'].includes(key)))throw Error('Invalid task update');
            await store.setTask(task.id,patch);
          }else await store.sync();
          if(active)target?.postMessage({type:'planning-response',id:request.id,data:{tasks:store.notebook.tasks}},window.location.origin);
          return;
        }
        const execution = await functions.createExecution('teacher-planning', JSON.stringify({
          action: request.action, deviceId: request.deviceId, payload: request.payload,
        }));
        const data = JSON.parse(execution.responseBody || '{}');
        if (execution.status === 'failed' || execution.responseStatusCode >= 400 || data.error) {
          throw new Error(data.error || 'Could not sync planning. Your local boards are safe.');
        }
        if (active) target?.postMessage({ type: 'planning-response', id: request.id, data }, window.location.origin);
      } catch (error) {
        if (active) target?.postMessage({ type: 'planning-response', id: request.id,
          error: error instanceof Error ? error.message : 'Could not sync planning.' }, window.location.origin);
      }
    };
    window.addEventListener('message', receive);
    return () => { active = false; window.removeEventListener('message', receive); };
  }, [userId, canPlan, notesAllowed, navigate]);

  if (!userId || !canPlan) return <Navigate to="/dashboard" replace />;
  return <>
    {quick.open&&<QuickSearch store={notesStore} error={error} close={()=>quick.setOpen(false)}/>}
    <iframe key={userId} ref={frame} srcDoc={document} title="Private planning boards"
    allow="clipboard-write" className={isTeacher ? 'planning-frame' : 'w-full border-0'} style={isTeacher ? undefined : { height: 'calc(100dvh - 130px)', minHeight: 540 }} />
  </>;
}
