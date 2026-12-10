import { functions } from '@/lib/appwrite';
export interface NoteBoard { id: string; title: string }
export async function listNoteBoards(userId: string): Promise<NoteBoard[]> {
 const libraries: {boards?: {id:string;data:{title:string};versions?:Record<string,string>}[];deleted?:Record<string,string>}[] = [];
 try { const local = JSON.parse(localStorage.getItem('learning-planning:' + userId) || 'null'); if (local) libraries.push(local); } catch { /* Cloud copy can recover local boards. */ }
 if (navigator.onLine) {
  const result = await functions.createExecution('teacher-planning', JSON.stringify({action:'list'})); const data = JSON.parse(result.responseBody || '{}');
  if (data.error || result.responseStatusCode >= 400) throw Error(data.error || 'Could not load boards');
  for (const doc of data.documents || []) { try { libraries.push(JSON.parse(doc.payload).library); } catch { /* Skip invalid legacy backup. */ } }
 }
 const deleted = new Set(libraries.flatMap(l=>Object.keys(l.deleted || {}))), boards = new Map<string,{id:string;title:string;stamp:string}>();
 for (const library of libraries) for (const b of library.boards || []) if (!deleted.has(b.id) && (!boards.has(b.id) || (b.versions?.title || '') >= boards.get(b.id)!.stamp)) boards.set(b.id,{id:b.id,title:b.data.title || 'Untitled board',stamp:b.versions?.title || ''});
 return [...boards.values()].map(({id,title})=>({id,title}));
}
