import { hostReadingImages } from './reading-image.service';
import { textSchedule } from './text-schedule';
import { ID } from 'appwrite';
import mammoth from 'mammoth';
import { db } from '@/db/schema';
import { addToQueue } from '@/services/sync.service';
import { FUNCTION_IDS } from '@/lib/appwrite';
import { executeLearningContent } from '@/services/learning-content.service';
import { getTimestamp } from '@/utils/helpers';
import { htmlToMarkdown } from '@/utils/rich-text';
import type { LearningText, TextAnnotation, TextAssignment, TextParagraph, TextSupportLevel, TextVersion, TextVersionParagraph } from '@/types';

export const ANNOTATIONS_TO_UNLOCK = 3;

export async function reconcileTextParagraphs(textId: string, remote: TextParagraph[]) {
  await db.transaction('rw', db.text_paragraphs, db.sync_queue, async () => {
    const pending = await db.sync_queue.where('entityType').equals('text_paragraph').filter(row => row.syncStatus !== 'synced').toArray();
    const protectedIds = new Set(pending.map(row => row.entityId));
    const remoteIds = new Set(remote.map(row => row.$id));
    const local = await db.text_paragraphs.where('textId').equals(textId).toArray();
    await db.text_paragraphs.bulkDelete(local.filter(row => !remoteIds.has(row.$id) && !protectedIds.has(row.$id)).map(row => row.$id));
    await db.text_paragraphs.bulkPut(remote.filter(row => !protectedIds.has(row.$id)));
  });
}

export async function loadTextForEditing(textId: string) {
  if (FUNCTION_IDS.learningContent) {
    const result = await executeLearningContent<{paragraphs: TextParagraph[]}>({action: 'readTextForEditing', textId});
    await reconcileTextParagraphs(textId, result.paragraphs);
  }
  return db.text_paragraphs.where('textId').equals(textId).sortBy('sortOrder');
}

export function tqeProgress(rows: TextAnnotation[]) {
  const eligible = rows.filter(a => (a.visibility || 'class') === 'class' && (a.kind || 'annotation') === 'annotation' && a.moderationStatus === 'visible' && a.content.trim());
  return { thought: eligible.some(a => a.tqeType === 'thought'), question: eligible.some(a => a.tqeType === 'question'), epiphany: eligible.some(a => a.tqeType === 'epiphany') };
}

export async function setAnnotationMode(textId: string, annotationMode: 'tqe'|'regular', tqeStage: 'thought'|'full' = 'full') {
  await executeLearningContent({ action: 'setAnnotationMode', textId, annotationMode, tqeStage });
  await db.texts.update(textId, { annotationMode, tqeStage });
}

export function splitParagraphs(content: string): string[] {
  return content.replace(/\r\n?/g, '\n').split(/\n[ \t]*\n+/).map(block => {
    const lines=block.split('\n').map(line=>line.trim()).filter(Boolean);
    const hasMarkdownStructure=lines.some(line=>/^(#{1,3}\s|[-*]\s|\d+\.\s|>\s?|```|\|)/.test(line)) || lines.some(line=>/^\|?\s*:?-{3,}/.test(line));
    return (hasMarkdownStructure?lines.join('\n'):lines.join(' ')).trim();
  }).filter(Boolean);
}

export async function paragraphsFromFile(file: File): Promise<string[]> {
  const extension = file.name.toLowerCase().split('.').pop();
  if (!['doc', 'docx', 'pdf', 'md', 'txt'].includes(extension || '')) throw new Error('Please choose a DOC, DOCX, PDF, Markdown (.md) or TXT file.');
  if (!file.size) throw new Error('This file is empty.');
  if (file.size > (extension === 'doc' ? 2 : 10) * 1024 * 1024) throw new Error(`This file is too large. The limit is ${extension === 'doc' ? 2 : 10} MB.`);
  let content: string;
  if (extension === 'docx') {
    const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
    content = htmlToMarkdown(result.value, undefined, true);
  } else if (extension === 'pdf') {
    const { textFromPdf } = await import('./pdf-import');
    content = await textFromPdf(file);
  } else if (extension === 'doc') {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
    const result = await executeLearningContent<{ text: string }>({ action: 'importLegacyWord', data: btoa(binary) });
    content = result.text;
  } else {
    content = await file.text();
  }
  const paragraphs = splitParagraphs(content.replace(/^\uFEFF/, ''));
  if (!paragraphs.length) throw new Error('No readable text was found in this file.');
  return paragraphs;
}

export async function createText(params: { publicReadEnabled?: boolean; teacherId: string; title: string; author: string; source: string; paragraphs: string[]; classIds: string[]; contentMode?: 'full' | 'link'; externalUrl?: string; originalPdf?: File; classPurposes?: Record<string,{isCopywork?:boolean;isAssignedReading?:boolean}>; classDates?: Record<string,string>; schedule?: { assignedAt: string; dueClassNumber?: number; dueDate?: string; isCopywork?:boolean; isAssignedReading?:boolean } }): Promise<LearningText> {
  let originalPdfId: string | undefined;
  if (params.originalPdf) {
    const file = params.originalPdf;
    if (file.size > 5 * 1024 * 1024) throw new Error('Original PDFs must be 5 MB or smaller.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
    const uploaded = await executeLearningContent<{fileId:string}>({ action: 'uploadOriginalPdf', name: file.name, data: btoa(binary) });
    originalPdfId = uploaded.fileId;
  }
  const textId = ID.unique();
  const hostedParagraphs = splitParagraphs(await hostReadingImages(params.paragraphs.join('\n\n'), textId));
  const now = getTimestamp();
  const text: LearningText = { $id: textId, teacherId: params.teacherId, title: params.title, author: params.author,
    publicReadEnabled: params.publicReadEnabled ?? false, annotationMode: 'tqe', source: params.source, ...(originalPdfId ? { originalPdfId } : {}), contentMode: params.contentMode || 'full', externalUrl: params.externalUrl || '', status: 'published', createdAt: now, updatedAt: now, syncStatus: 'local' };
  await db.transaction('rw', db.texts, db.text_paragraphs, db.sync_queue, async () => {
  await db.texts.put(text); await addToQueue(params.teacherId, 'text', text.$id, 'create', text);
  for (let i = 0; i < hostedParagraphs.length; i++) {
    const paragraph: TextParagraph = { $id: `p_${text.$id}_${i}`, textId: text.$id, sortOrder: i, content: hostedParagraphs[i] };
    await db.text_paragraphs.put(paragraph); await addToQueue(params.teacherId, 'text_paragraph', paragraph.$id, 'create', paragraph);
  }
  });
  await setTextClasses(text.$id, params.classIds, params.teacherId, params.schedule);
  if(params.classDates||params.classPurposes) await updateTextAssignments(text.$id,params.teacherId,params.classIds.map(classId=>({classId,...textSchedule(params.classDates?.[classId]||'',params.schedule?.assignedAt || now),isCopywork:params.classPurposes?.[classId]?.isCopywork||false,isAssignedReading:params.classPurposes?.[classId]?.isAssignedReading||false})));
  return text;
}

export async function updateTextMetadata(textId:string,teacherId:string,updates:{title:string;author:string;source:string;externalUrl?:string}):Promise<void>{const text=await db.texts.get(textId);if(!text||text.teacherId!==teacherId)throw new Error('Only the text creator can edit it');const patch={title:updates.title.trim(),author:updates.author.trim(),source:updates.source.trim(),externalUrl:updates.externalUrl===undefined ? (text.externalUrl||'') : updates.externalUrl.trim(),updatedAt:getTimestamp(),syncStatus:'local' as const};await db.texts.update(textId,patch);const updated=await db.texts.get(textId);if(updated)await addToQueue(teacherId,'text',textId,'update',updated);}

export async function updateTextParagraphs(textId:string,teacherId:string,contents:string[]):Promise<void>{
  const text=await db.texts.get(textId); if(!text||text.teacherId!==teacherId)throw new Error('Only the text creator can edit it');
  await loadTextForEditing(textId);
  contents = splitParagraphs(await hostReadingImages(contents.join('\n\n'), textId));
  await db.transaction('rw', db.text_paragraphs, db.text_annotations, db.sync_queue, async () => {
  const existing=await db.text_paragraphs.where('textId').equals(textId).sortBy('sortOrder');
  if(existing.length!==contents.length && contents.some(content=>/!\[[^\]]*\]\(/.test(content)) && await db.text_annotations.where('textId').equals(textId).count())throw new Error('This reading has student annotations. Add pictures inside existing paragraphs, without adding blank-line paragraph breaks, so the notes stay attached to the right passages.');
  const removed=existing.slice(contents.length); if(removed.length){const annotatedIds=new Set((await db.text_annotations.where('textId').equals(textId).toArray()).map(row=>row.paragraphId));const blocked=removed.find(row=>annotatedIds.has(row.$id));if(blocked)throw new Error(`Paragraph ${blocked.sortOrder+1} has student annotations and cannot be removed. You can still rewrite it.`);}
  for(let index=0;index<contents.length;index++){const content=contents[index].trim();const current=existing[index];if(current){if(current.content===content&&current.sortOrder===index)continue;const updated={...current,content,sortOrder:index};await db.text_paragraphs.put(updated);await addToQueue(teacherId,'text_paragraph',current.$id,'update',updated);}else{const paragraph:TextParagraph={$id:`p_${textId}_${index}`,textId,sortOrder:index,content};await db.text_paragraphs.put(paragraph);await addToQueue(teacherId,'text_paragraph',paragraph.$id,'create',paragraph);}}
  for(const paragraph of removed){await db.text_paragraphs.delete(paragraph.$id);await addToQueue(teacherId,'text_paragraph',paragraph.$id,'delete',paragraph);}
  });
  const versions=await db.text_versions.where('textId').equals(textId).toArray(); if(versions.length){await db.text_versions.bulkDelete(versions.map(row=>row.$id));await db.text_version_paragraphs.where('textId').equals(textId).delete();}
}

export async function updateTextAssignments(textId:string,userId:string,access:Array<{classId:string;assignedAt:string;dueDate?:string;isCopywork?:boolean;isAssignedReading?:boolean}>):Promise<void>{
  const current=await db.text_assignments.where('textId').equals(textId).toArray(),wanted=new Map(access.map(row=>[row.classId,row]));
  for(const [classId,schedule] of wanted){const {assignedAt,dueDate}=schedule;const existing=current.find(row=>row.classId===classId);const purpose={isCopywork:schedule.isCopywork??existing?.isCopywork??false,isAssignedReading:schedule.isAssignedReading??existing?.isAssignedReading??false};if(existing){if(existing.assignedAt!==assignedAt || existing.dueDate!==dueDate || existing.isCopywork!==purpose.isCopywork || existing.isAssignedReading!==purpose.isAssignedReading){const updated={...existing,...purpose,assignedAt,dueDate:dueDate||''};await db.text_assignments.put(updated);await addToQueue(userId,'text_assignment',existing.$id,'update',updated);}}else{const assignment:TextAssignment={$id:ID.unique(),textId,classId,...purpose,assignedAt,dueDate:dueDate||''};await db.text_assignments.put(assignment);await addToQueue(userId,'text_assignment',assignment.$id,'create',assignment);}}
  for(const assignment of current)if(!wanted.has(assignment.classId)){await db.text_assignments.delete(assignment.$id);await addToQueue(userId,'text_assignment',assignment.$id,'delete',assignment);}
}

export async function setTextClasses(textId: string, classIds: string[], userId: string, schedule?: { assignedAt: string; dueClassNumber?: number; dueDate?: string; isCopywork?:boolean; isAssignedReading?:boolean }): Promise<void> {
  const current = await db.text_assignments.where('textId').equals(textId).toArray(); const wanted = new Set(classIds);
  for (const classId of wanted) if (!current.some(a => a.classId === classId)) {
    const a: TextAssignment = { $id: ID.unique(), textId, classId, assignedAt: schedule?.assignedAt || getTimestamp(), isCopywork:schedule?.isCopywork||false,isAssignedReading:schedule?.isAssignedReading||false, dueDate: schedule?.dueDate || '', dueClassNumber: schedule?.dueClassNumber };
    await db.text_assignments.put(a); await addToQueue(userId, 'text_assignment', a.$id, 'create', a);
  }
  if (schedule) for (const a of current) if (wanted.has(a.classId) && (a.dueDate !== schedule.dueDate || a.assignedAt !== schedule.assignedAt || a.dueClassNumber !== schedule.dueClassNumber || (schedule.isCopywork!==undefined && a.isCopywork!==schedule.isCopywork) || (schedule.isAssignedReading!==undefined && a.isAssignedReading!==schedule.isAssignedReading))) {
    const updated = { ...a, ...(schedule.isCopywork!==undefined?{isCopywork:schedule.isCopywork}:{}), ...(schedule.isAssignedReading!==undefined?{isAssignedReading:schedule.isAssignedReading}:{}), dueDate: schedule.dueDate || '', assignedAt: schedule.assignedAt, dueClassNumber: schedule.dueClassNumber };
    await db.text_assignments.put(updated); await addToQueue(userId, 'text_assignment', a.$id, 'update', updated);
  }
  for (const a of current) if (!wanted.has(a.classId)) { await db.text_assignments.delete(a.$id); await addToQueue(userId, 'text_assignment', a.$id, 'delete', a); }
}

export async function setTextAssignmentDueDate(assignmentId: string, userId: string, assignedAt: string): Promise<void> {
  const assignment = await db.text_assignments.get(assignmentId);
  if (!assignment) throw new Error('Text assignment not found');
  const updated: TextAssignment = { ...assignment, ...textSchedule(assignedAt.slice(0,10), assignment.dueDate ? undefined : assignment.assignedAt) };
  await db.text_assignments.put(updated);
  await addToQueue(userId, 'text_assignment', assignmentId, 'update', updated);
}

export async function addAnnotation(params: { textId: string; paragraphId: string; classId: string; authorId: string; type: TextAnnotation['type']; tqeType?: TextAnnotation['tqeType']; content: string; kind?: NonNullable<TextAnnotation['kind']>; selectedText?: string; tags?: string[]; parentId?: string | null; visibility?: NonNullable<TextAnnotation['visibility']> }): Promise<TextAnnotation> {
  const now = getTimestamp(); const id = ID.unique();
  const annotation: TextAnnotation = { $id: id, textId: params.textId, paragraphId: params.paragraphId, classId: params.classId,
    tqeType: params.tqeType, authorId: params.authorId, anonymousLabel: `Reader ${params.authorId.slice(-4).toUpperCase()}`, type: params.type, kind: params.kind || 'annotation', content: params.content.trim(),
    selectedText: params.selectedText?.trim() || '', tagsJson: JSON.stringify((params.tags || []).map(tag=>tag.trim().toLowerCase()).filter(Boolean).slice(0,8)), parentId: params.parentId || null, visibility: params.visibility || 'class',
    moderationStatus: 'visible', flagged: false, flagReason: '', createdAt: now, updatedAt: now, syncStatus: 'local' };
  await db.text_annotations.put(annotation); await addToQueue(params.authorId, 'text_annotation', id, 'create', annotation); return annotation;
}

export async function updateAnnotation(annotationId: string, userId: string, content: string, tags: string[], tqeType?: TextAnnotation['tqeType']): Promise<void> {
  const annotation = await db.text_annotations.get(annotationId);
  if (!annotation || annotation.authorId !== userId) throw new Error('You can only edit your own annotation');
  const updated: TextAnnotation = { ...annotation, tqeType: tqeType || annotation.tqeType, type: tqeType ? (tqeType === 'question' ? 'question' : 'observation') : annotation.type, content: content.trim(), tagsJson: JSON.stringify(tags.map(tag=>tag.trim().toLowerCase()).filter(Boolean).slice(0,8)), updatedAt: getTimestamp(), syncStatus: 'local' };
  await db.text_annotations.put(updated); await addToQueue(userId, 'text_annotation', annotationId, 'update', updated);
}

export async function deleteAnnotation(annotationId: string, userId: string): Promise<void> {
  const annotation = await db.text_annotations.get(annotationId);
  if (!annotation || annotation.authorId !== userId) throw new Error('You can only delete your own annotation');
  const replies = await db.text_annotations.where('parentId').equals(annotationId).toArray();
  await db.text_annotations.bulkDelete([annotationId, ...replies.map(reply=>reply.$id)]);
  await addToQueue(userId, 'text_annotation', annotation.$id, 'delete', annotation);
}

export async function flagAnnotation(annotationId: string, reason: string): Promise<void> {
  await executeLearningContent({ action: 'flagTextAnnotation', annotationId, reason: reason.trim() });
}

export async function moderateAnnotation(annotationId: string, command: 'hide'|'show'|'delete'|'dismissFlag'): Promise<void> {
  await executeLearningContent({ action: 'moderateTextAnnotation', annotationId, command });
  if (command === 'delete') await db.text_annotations.delete(annotationId);
  else { const item=await db.text_annotations.get(annotationId); if(item)await db.text_annotations.put({...item,moderationStatus:command==='hide'?'hidden':command==='show'?'visible':item.moderationStatus,flagged:false,flagReason:''}); }
}

export async function canSeePeerAnnotations(textId: string, classId: string, userId: string): Promise<boolean> {
  const text = await db.texts.get(textId);
  const rows = await db.text_annotations.where('[textId+classId]').equals([textId, classId]).and(a => a.authorId === userId && (a.visibility || 'class') === 'class' && (a.kind || 'annotation') === 'annotation' && a.moderationStatus === 'visible').toArray();
  return text?.annotationMode === 'regular' ? rows.length >= ANNOTATIONS_TO_UNLOCK : text?.tqeStage === 'thought' ? tqeProgress(rows).thought : Object.values(tqeProgress(rows)).every(Boolean);
}

export async function syncTextsFromServer(classIds: string[], _userId: string, isTeacher: boolean): Promise<boolean> {
  if (!FUNCTION_IDS.learningContent || !classIds.length) return true;
  try {
    const result = await executeLearningContent<{ assignments: TextAssignment[]; texts: LearningText[]; paragraphs: TextParagraph[]; annotations: TextAnnotation[] }>({ action: 'readTexts', classIds, includeContent: false });
    const assignments = result.assignments;
    await db.text_assignments.bulkPut(assignments); const ids = [...new Set(assignments.map(a => a.textId))];
    const [localAssignments,queuedAssignmentChanges]=await Promise.all([db.text_assignments.where('classId').anyOf(classIds).toArray(),db.sync_queue.where('entityType').equals('text_assignment').filter(row=>row.syncStatus!=='synced').toArray()]);
    const remoteAssignmentIds=new Set(assignments.map(row=>row.$id)),protectedAssignmentIds=new Set(queuedAssignmentChanges.map(row=>row.entityId));
    const staleAssignmentIds=localAssignments.filter(row=>!remoteAssignmentIds.has(row.$id)&&!protectedAssignmentIds.has(row.$id)).map(row=>row.$id);if(staleAssignmentIds.length)await db.text_assignments.bulkDelete(staleAssignmentIds);
    if (!ids.length && !isTeacher) return true;
    for (const text of result.texts) await db.texts.put({ ...text, syncStatus: 'synced' });
    for (const annotation of result.annotations) await db.text_annotations.put({ ...annotation, syncStatus: 'synced' });
    return true;
  } catch { return false; }
}

export async function generateSharedTextVersion(textId: string, level: TextSupportLevel): Promise<TextVersion> {
  const result = await executeLearningContent<{ version: TextVersion; paragraphs: TextVersionParagraph[] }>({ action: 'generateTextVersion', textId, level });
  await db.text_versions.put(result.version);
  if (result.paragraphs.length) await db.text_version_paragraphs.bulkPut(result.paragraphs);
  return result.version;
}

export async function syncTextFromServer(textId: string, classId: string): Promise<boolean> {
  if (!FUNCTION_IDS.learningContent || !textId || !classId) return true;
  try {
    const result = await executeLearningContent<{ assignments: TextAssignment[]; texts: LearningText[]; paragraphs: TextParagraph[]; versions?: TextVersion[]; versionParagraphs?: TextVersionParagraph[]; annotations: TextAnnotation[] }>({
      action: 'readTexts', classIds: [classId], textId, includeContent: true,
    });
    if (result.assignments.length) await db.text_assignments.bulkPut(result.assignments);
    for (const text of result.texts) await db.texts.put({ ...text, syncStatus: 'synced' });
    await reconcileTextParagraphs(textId, result.paragraphs);
    for (const version of result.versions || []) await db.text_versions.put(version);
    for (const paragraph of result.versionParagraphs || []) await db.text_version_paragraphs.put(paragraph);
    const localAnnotations = await db.text_annotations.where('[textId+classId]').equals([textId,classId]).toArray();
    const pendingAnnotations = await db.sync_queue.where('entityType').equals('text_annotation').filter(row => row.syncStatus !== 'synced').toArray();
    const pendingIds = new Set(pendingAnnotations.map(row => row.entityId));
    const returnedIds = new Set(result.annotations.map(row => row.$id));
    await db.text_annotations.bulkDelete(localAnnotations.filter(row => !returnedIds.has(row.$id) && !pendingIds.has(row.$id)).map(row => row.$id));
    for (const annotation of result.annotations) if (!pendingIds.has(annotation.$id)) await db.text_annotations.put({ ...annotation, syncStatus: 'synced' });
    const remoteVersionIds=new Set((result.versions||[]).map(row=>row.$id)),localVersions=await db.text_versions.where('textId').equals(textId).toArray(),staleVersions=localVersions.filter(row=>!remoteVersionIds.has(row.$id));
    if(staleVersions.length){await db.text_versions.bulkDelete(staleVersions.map(row=>row.$id));for(const version of staleVersions)await db.text_version_paragraphs.where('versionId').equals(version.$id).delete();}
    return true;
  } catch { return false; }
}

/** Delete only after the server confirms removal; failed requests leave the library intact. */
export async function deleteText(textId: string, teacherId: string): Promise<void> {
  const text = await db.texts.get(textId);
  if (!text || text.teacherId !== teacherId) throw new Error('Only the text creator can delete it');
  await executeLearningContent({ action: 'mutate', collection: 'texts', operation: 'delete', id: textId, data: {} });
  await db.transaction('rw', db.texts, db.text_assignments, db.sync_queue, async () => {
    await db.sync_queue.filter(row => row.entityType === 'text' && row.entityId === textId || (row.payload as {textId?: string})?.textId === textId).delete();
    await db.text_assignments.where('textId').equals(textId).delete();
    await db.texts.delete(textId);
  });
}
