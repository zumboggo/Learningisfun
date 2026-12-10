import {expect,it} from 'vitest';
import {documentBlocks} from '@/features/notes/document-flow';
import type {Block} from '@/features/notes/model';
const block=(id:string,text:string,order:number,style:Block['style']='paragraph'):Block=>({id,text,order,style,date:'2026-12-10',createdAt:'2026-12-10'});
it('collapses saved empty tails and a new draft into one insertion point without altering history',()=>{
 const saved=[block('task','Review poetry #Todo',1),block('empty-a','',2),block('empty-b','',3)],draft=block('draft','',4);
 expect(documentBlocks(saved,draft,'').map(b=>b.id)).toEqual(['task','draft']);expect(saved).toHaveLength(3);
 expect(documentBlocks(saved,draft,'empty-a').map(b=>b.id)).toEqual(['task','empty-a']);
});
it('keeps the active draft stable as it becomes saved content',()=>{
 const draft=block('draft','',2),saved=[block('first','First paragraph',1),block('draft','Next paragraph',2)];
 expect(documentBlocks(saved,draft,'draft').map(b=>b.id)).toEqual(['first','draft']);
 expect(documentBlocks(saved,block('next','',3),'draft').map(b=>b.id)).toEqual(['first','draft','next']);
});
it('preserves internal spacing, inserted paragraphs, and collapsed writing',()=>{
 const saved=[block('first','First paragraph',1),block('spacing','\n',2),block('writing','',3,'writing'),block('last','Last paragraph',4)];
 expect(documentBlocks(saved,block('insert','',3.5),'insert').map(b=>b.id)).toEqual(['first','spacing','writing','insert','last']);
});
