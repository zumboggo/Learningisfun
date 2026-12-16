import {createHash} from 'node:crypto';
import {InputFile} from 'node-appwrite/file';
import {readFlashcardDeck} from './flashcard-read.js';
import {IMAGE_BUCKET,imageExtension} from './reading-images.js';

const hash=data=>createHash('sha256').update(data).digest('hex');
function format(bytes){
  if(bytes.length<12||bytes.length>1_500_000)throw Error('Choose media between 12 bytes and 1.5 MB.');
  if(bytes.subarray(0,3).toString()==='ID3'||(bytes[0]===255&&(bytes[1]&224)===224))return 'mp3';
  if(bytes.subarray(4,8).toString()==='ftyp')return 'm4a';
  if(bytes.subarray(0,4).toString()==='OggS')return 'ogg';
  if(bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WAVE')return 'wav';
  return imageExtension(bytes);
}
export async function cardMediaAction(args){
  const {body,userId,profile,db,databaseId,storage,tokens,endpoint,projectId}=args;
  const {deck}=await readFlashcardDeck({...args,body:{deckId:body.deckId,accessOnly:true}});
  const prefix='clip_'+hash(deck.$id).slice(0,12);
  if(body.action==='uploadCardMedia'){
    if(deck.creatorId!==userId||!(['teacher','admin'].includes(profile.role)||(profile.role==='student'&&deck.type==='personal')))throw Object.assign(Error('Only the deck owner can attach media.'),{code:403});
    if(typeof body.bytes!=='string'||body.bytes.length>2_000_000)throw Error('File exceeds 1.5 MB.');
    const bytes=Buffer.from(body.bytes,'base64'),ext=format(bytes),fileId=prefix+hash(bytes).slice(0,18);
    try{await storage.createFile({bucketId:IMAGE_BUCKET,fileId,file:InputFile.fromBuffer(bytes,'card.'+ext),permissions:[]});}
    catch(e){if(e.code!==409)throw e;}
    return {fileId};
  }
  const card=await db.getDocument(databaseId,'flashcard_cards',body.cardId);
  const id=body.fileId;
  if(typeof id!=='string'||!/^clip_[0-9a-f]{30}$/.test(id)||!id.startsWith(prefix)||card.deckId!==deck.$id)throw Object.assign(Error('Media unavailable.'),{code:403});
  const m=JSON.parse(card.languageMedia||'{}');
  if(![m.audio,m.meaningAudio,m.exampleAudio,m.image].includes(id))throw Object.assign(Error('Media unavailable.'),{code:403});
  const token=await tokens.createFileToken({bucketId:IMAGE_BUCKET,fileId:id,expire:new Date(Date.now()+300000).toISOString()});
  const url=new URL(endpoint.replace(/\/$/,'')+'/storage/buckets/'+IMAGE_BUCKET+'/files/'+id+'/view');
  url.searchParams.set('project',projectId);url.searchParams.set('token',token.secret);
  return {url:url.href};
}
