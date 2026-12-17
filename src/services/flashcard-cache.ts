import {deckRefreshBoundary,deckRefreshKey} from './deck-refresh-policy';
import {db} from '@/db/schema';
import {executeLearningContent} from './learning-content.service';
import type {FlashcardCard,FlashcardDeck} from '@/types';
const inFlight=new Map<string,Promise<void>>();
export const deckCacheKey=(userId:string,deckId:string)=>`deck-cards:${userId}:${deckId}`;
export async function ensureDeckCards(userId:string,deckId:string,force=false):Promise<void>{
 const account=db;
 const key=deckCacheKey(userId,deckId),running=inFlight.get(key);if(running){await running;if(force)return ensureDeckCards(userId,deckId,true);return;}
 const task=(async()=>{
  const initialOwner=(await account.app_metadata.get('currentUserId'))?.value;
  if(initialOwner&&initialOwner!==userId)throw new Error('Account changed. Reopen the deck.');
  const cached=await account.app_metadata.get(key);
  const deck=await account.flashcard_decks.get(deckId);
  const localCount=await account.flashcard_cards.where('deckId').equals(deckId).count();
  const expected=await account.app_metadata.get(key+':count');
  const hasCards=localCount>0 && (expected?Number(expected.value)===localCount:!force);
  if(deck?.creatorId===userId&&deckId.startsWith('rd_')&&await account.sync_queue.where('entityId').equals(deckId).filter(op=>op.entityType==='deck'&&op.operationType==='create'&&op.syncStatus!=='synced').count())return;
  if(!navigator.onLine){
   if(force && !hasCards)throw new Error('Reconnect to verify and repair this deck download.');
   if(cached||deck?.creatorId===userId)return;
   throw new Error('Open this deck while online to download it for offline practice.');
  }
  const stamp=await account.app_metadata.get(deckRefreshKey(userId,deckId));
  const accessOnly=!force&&Boolean(cached?.value)&&hasCards&&Number(stamp?.value||0)>=deckRefreshBoundary();
  const originals=await account.app_metadata.where('key').startsWith('generated-source:'+deckId+':').toArray();
  const versions=new Map(originals.map(row=>[row.key,JSON.parse(row.value).revision]));
  const started=Date.now();
  const result=await executeLearningContent<{deck:FlashcardDeck;revision:string|null;unchanged:boolean;cards?:FlashcardCard[]}>({action:'readFlashcardDeck',deckId,revision:hasCards?cached?.value:undefined,accessOnly});
  if(db!==account)throw new Error('Account changed. Reopen the deck.');
  const owner=(await account.app_metadata.get('currentUserId'))?.value;
  if(owner!==initialOwner||(owner&&owner!==userId))throw new Error('Account changed. Reopen the deck.');
  if(result.unchanged){if(!accessOnly)await account.app_metadata.put({key:deckRefreshKey(userId,deckId),value:String(started)});return;}
  if(!Array.isArray(result.cards))throw new Error('The deck download was incomplete. Please retry.');
  const queued=await account.sync_queue.where('entityType').equals('card').filter(op=>op.syncStatus!=='synced').toArray();
  const protectedIds=new Set(queued.map(op=>op.entityId));
  const cards=result.cards.map(card=>({...card,frontMarkdown:card.frontMarkdown||card.front,backMarkdown:card.backMarkdown||card.back,hint:card.hint||'',tags:card.tags||[]}));
  await account.transaction('rw',account.flashcard_cards,account.flashcard_decks,account.app_metadata,async()=>{
   if(account!==db)throw new Error('Account changed. Reopen the deck.');
   const old=await account.flashcard_cards.where('deckId').equals(deckId).toArray();
   const edits=await account.app_metadata.where('key').startsWith('generated-source:'+deckId+':').toArray();
   const pending=new Set(edits.flatMap(r=>{const item=JSON.parse(r.value);return item.pending?.length||versions.get(r.key)!==item.revision?[item.source.id]:[];}));
   const protectedSource=(c:FlashcardCard)=>{if(!pending.size||!c.$id.startsWith('g_'))return false;try{return pending.has(JSON.parse(c.languageMedia||'{}').generated?.sourceId);}catch{return false;}};
   const remoteIds=new Set(cards.map(card=>card.$id));
   await account.flashcard_cards.bulkDelete(old.filter(card=>!remoteIds.has(card.$id)&&!protectedIds.has(card.$id)&&!protectedSource(card)).map(card=>card.$id));
   await account.flashcard_cards.bulkPut(cards.filter(card=>!protectedIds.has(card.$id)&&!protectedSource(card)));
   await account.flashcard_decks.put(result.deck);
   await account.app_metadata.put({key:deckRefreshKey(userId,deckId),value:result.revision?String(started):'0'});
   await account.app_metadata.put({key:key+':count',value:String(cards.length)});
   if(result.revision)await account.app_metadata.put({key,value:result.revision});
   else await account.app_metadata.put({key,value:''});
  });
 })().catch(async error=>{if(error?.code===403&&db===account){await account.app_metadata.bulkDelete([key,key+':count',deckRefreshKey(userId,deckId)]);}throw error;}).finally(()=>inFlight.delete(key));inFlight.set(key,task);return task;
}
export async function invalidateDeckCards(userId:string,deckId:string){await db.app_metadata.delete(deckRefreshKey(userId,deckId));const key=deckCacheKey(userId,deckId);if(await db.app_metadata.get(key))await db.app_metadata.put({key,value:''});}

// Local-only eligibility check on the normal visible-page sync. No server cron.
export async function refreshDueDeckCards(userId:string):Promise<void>{
 if(!navigator.onLine)return;
 const keys=await db.app_metadata.where('key').startsWith(`deck-cards:${userId}:`).toArray();
 for(const row of keys){
  if(row.key.endsWith(':count'))continue;
  if((await db.app_metadata.get('currentUserId'))?.value!==userId)return;
  const deckId=row.key.slice(`deck-cards:${userId}:`.length);
  const checked=Number((await db.app_metadata.get(deckRefreshKey(userId,deckId)))?.value||0);
  const retryKey=`deck-content-attempt:${userId}:${deckId}`;
  const attempted=Number((await db.app_metadata.get(retryKey))?.value||0);
  if(checked>=deckRefreshBoundary()||Date.now()-attempted<60_000)continue;
  await db.app_metadata.put({key:retryKey,value:String(Date.now())});
  try{await ensureDeckCards(userId,deckId);}catch{/* Retry next visible sync; never mark a failed refresh complete. */}
 }
}
