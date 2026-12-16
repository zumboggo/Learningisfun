import {describe,expect,it,vi} from 'vitest';
// @ts-expect-error Independently deployed JavaScript function.
import {cardMediaAction} from '../../functions/learning-content/src/card-media.js';
function fixture(){
 const deck={$id:'deck-a',creatorId:'teacher',status:'published'},card={deckId:'deck-a',languageMedia:''};
 const db={getDocument:vi.fn(async(_db:string,c:string)=>c==='flashcard_decks'?deck:card),listDocuments:vi.fn(async()=>({documents:[]}))};
 const storage={createFile:vi.fn()},tokens={createFileToken:vi.fn(async()=>({secret:'short-lived-test-token'}))};
 const bytes=Buffer.from('ID3synthetic-audio-fixture').toString('base64');
 const args={body:{action:'uploadCardMedia',deckId:'deck-a',bytes},userId:'teacher',memberClassIds:new Set<string>(),profile:{role:'teacher'},db,databaseId:'fixture',storage,tokens,projectId:'test',endpoint:'https://example.test/v1'};
 return {args,card,db,storage,tokens};
}
describe('private classroom recordings',()=>{
 it('deduplicates bytes within one deck and signs only the associated file for an authorized viewer',async()=>{
  const {args,card,storage,db,tokens}=fixture();
  const {fileId}=await cardMediaAction(args);expect(fileId).toMatch(/^clip_[0-9a-f]{30}$/);
  expect(storage.createFile.mock.calls[0][0].permissions).toEqual([]);
  expect((await cardMediaAction({...args,profile:{role:'admin'}})).fileId).toBe(fileId);
  const read={...args,userId:'learner',profile:{role:'student'},body:{action:'readCardMedia',cardId:'card-a',deckId:'deck-a',fileId}};
  await expect(cardMediaAction(read)).rejects.toThrow();expect(tokens.createFileToken).not.toHaveBeenCalled();
  read.memberClassIds.add('class-a');db.listDocuments.mockResolvedValue({documents:[{}] as never[]});
  await expect(cardMediaAction(read)).rejects.toThrow();card.languageMedia=JSON.stringify({audio:fileId});
  expect((await cardMediaAction(read)).url).toContain('token=short-lived-test-token');
  await expect(cardMediaAction({...read,body:{...read.body,fileId:'clip_'+'a'.repeat(30)}})).rejects.toThrow();
 });
 it('rejects unrelated uploads, unsupported media and oversized input',async()=>{
  const {args,storage}=fixture();
  await expect(cardMediaAction({...args,userId:'another'})).rejects.toThrow();
  await expect(cardMediaAction({...args,body:{...args.body,bytes:Buffer.from('<svg>no audio</svg>').toString('base64')}})).rejects.toThrow();
  await expect(cardMediaAction({...args,body:{...args.body,bytes:'a'.repeat(2000001)}})).rejects.toThrow();
  expect(storage.createFile).not.toHaveBeenCalled();
 });
});
