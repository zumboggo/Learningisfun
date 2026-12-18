import type { LearningText, TextParagraph } from '@/types';
import { newTextDraft, type SavedText } from '@/services/text-authoring';
import { executeLearningContent } from '@/services/learning-content.service';
import { attachment } from './attachments';
import { NOTES_OWNER_ID, type Block } from './model';
import { continues, ownerPage, pageRef, type Page } from './pages';

export type CopyContent = { title:string; content:string };

const image = /!\[[^\]\n]*\]\([^)\n]*\)/g;
const privateReference = /(?:lif-file:|lif-page:|reading-image:|#\/notes(?:\?|\b)|page1-[a-f\d-]{36})/i;

// Build a plain, reviewable snapshot. Never dereference private links, fetch
// pictures, or pass the original Page, its labels or its history to Texts.
export function pageWriting(page:Page, blocks:Block[]):CopyContent {
  let content = '';
  for (const block of blocks.filter(b => !b.deleted && ownerPage(b.id) === page.id)
    .sort((a,b) => a.order-b.order || a.id.localeCompare(b.id))) {
    if (attachment(block.text) || pageRef.test(block.text)) continue;
    if (content && !continues(block.id)) content += '\n\n';
    content += (block.style === 'heading' ? '## ' : '') + block.text;
  }
  return { title:page.title, content:content.replace(image,'').trim() };
}

export function classroomWriting(text:LearningText, paragraphs:TextParagraph[]):CopyContent {
  if (text.teacherId !== NOTES_OWNER_ID) throw Error('Choose one of your own texts.');
  const writing = paragraphs.filter(p => p.textId === text.$id)
    .sort((a,b) => a.sortOrder-b.sortOrder).map(p => p.content.replace(image,''))
    .filter(content => content.trim()).join('\n\n').trim();
  const link = /^https?:\/\//i.test(text.externalUrl || '') ? text.externalUrl : '';
  const body = text.contentMode === 'link' ? link : writing;
  if (!body) throw Error('This text has no writing or link to copy. Attached files stay in Texts.');
  return { title:text.title, content:[text.author && 'By '+text.author, body].filter(Boolean).join('\n\n') };
}

export function copyProblem(copy:CopyContent, toTexts:boolean) {
  if (!copy.title.trim()) return 'Give the copy a title.';
  if (!copy.content.trim()) return 'Add some writing to copy.';
  if (copy.title.length > (toTexts ? 255 : 300)) return 'Shorten the title for the copy.';
  if (toTexts && copy.content.length > 70000) return 'Select a shorter passage. Text drafts hold up to 70,000 characters.';
  if (privateReference.test(copy.title+'\n'+copy.content)) return 'Remove private links from the copy before saving.';
  if (copy.content.match(image)) return 'Remove image links from the copy. You can add images separately.';
  return '';
}

export async function saveClassroomDraft(copy:CopyContent, draftId:string) {
  const problem = copyProblem(copy,true);
  if (problem) throw Error(problem);
  const value = newTextDraft();
  value.title = copy.title.trim();
  value.content = copy.content;
  value.brief.illustrations = 0;
  // The studio requires a separate review and explicit publication. Never
  // create a published LearningText or preselect classes for a private copy.
  try {
    await executeLearningContent<SavedText>({action:'textSaveDraft', draftId, revision:0, value});
  } catch (error) {
    if ((error as {code?:number}).code !== 409) throw error;
    // A lost response can leave a saved draft. A retry must not overwrite edits.
    const saved = await executeLearningContent<SavedText>({action:'textReadDraft', draftId});
    if (saved.value.title !== value.title || saved.value.content !== value.content) {
      throw Error('A different version is already saved. Open Resume draft in Create to review it.',{cause:error});
    }
  }
}
