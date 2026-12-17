// Production frontend, isolated browser profile and synthetic Appwrite transport.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.LIF_PREVIEW||'http://127.0.0.1:4194/Learningisfun/';
if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Use a local preview for fixtures.');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
const ctx=await browser.newContext({reducedMotion:'reduce'}),now=new Date().toISOString();
const user={$id:'s4-fixture',name:'Practice learner',role:'student',email:'fixture@example.invalid',lastSyncAt:now,deviceId:'test',createdAt:now};
const cls={$id:'fixture-class',name:'Practice class',courseName:'Practice',teacherId:'teacher-fixture',status:'active',createdAt:now};
const decks=['ordinary','mandarin'].map(id=>({$id:id,creatorId:'teacher-fixture',title:id==='ordinary'?'Core Vocabulary':'Mandarin vocabulary',description:'Synthetic test deck',type:'teacher',status:'published',updatedAt:now,createdAt:now}));
const data=JSON.parse(await readFile('src/data/pronunciation-demo.json'));
const cards=decks.flatMap(d=>(d.$id==='ordinary'?[{word:'Anaphora',meaning:'Repetition at the beginning of successive clauses.'}]:data.zh.slice(0,3)).map((r,i)=>({$id:d.$id+i,deckId:d.$id,front:r.word,back:r.meaning,frontMarkdown:r.word,backMarkdown:r.meaning,tags:[],hint:'',sortOrder:i,createdAt:now,...(r.language?{languageMedia:JSON.stringify({language:r.language,translationLanguage:'en-US',audio:r.audio_filename,meaningAudio:r.meaning_audio_filename,reverse:true,pronunciation:r.pinyin})}:{})})));
const fixtures={users:[user],app_metadata:[{key:'currentUserId',value:user.$id}],classes:[cls],class_members:[{$id:'member',userId:user.$id,classId:cls.$id,role:'student'}],flashcard_decks:decks,deck_assignments:decks.map(d=>({$id:'assign-'+d.$id,deckId:d.$id,classId:cls.$id,isRequired:true,dailyTarget:5,assignedAt:now})),flashcard_cards:cards};
let dropNextReview=false,lostReview='';
const sent=new Map(),ops=[],uploads=[];let page=await ctx.newPage();page.setDefaultTimeout(10000);
page.on('pageerror',e=>console.error('Fixture browser error:',e.message));
page.on('console',msg=>{if(msg.type()==='error'&&msg.text().includes('module'))console.error(msg.text());});
page.on('requestfailed',req=>{if(req.url().includes('/assets/'))console.error('Study code request ended:',req.url().split('/').pop(),req.failure()?.errorText);});
const btn=name=>page.getByRole('button',{name,exact:true});
await ctx.addInitScript(id=>localStorage.setItem('learning-account-scope',id),user.$id);
await ctx.route('**/*',async route=>{
 const req=route.request(),url=new URL(req.url());
 if(url.origin===new URL(base).origin)return route.continue();
 if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Fixtures only.');
 if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}});
 if(!url.pathname.includes('/executions')||req.method()!=='POST')return route.abort();
 const envelope=req.postDataJSON(),b=JSON.parse(envelope.body||'{}');let result;
 if(b.action==='readFlashcardDeck')result={deck:decks.find(d=>d.$id===b.deckId),revision:now,cards:cards.filter(c=>c.deckId===b.deckId),unchanged:false};
 else if(b.action==='saveFlashcardBatch'){for(const op of b.operations){if(op.entityType==='card_review'||op.entityType==='flashcard_review_event'){ops.push(op.id);if(sent.has(op.id))assert.deepEqual(op,sent.get(op.id),'A retried ID changed its review');else sent.set(op.id,op);}}if(dropNextReview && b.operations.some(op=>op.entityType==='card_review')){dropNextReview=false;lostReview=b.operations.find(op=>op.entityType==='card_review').id;return route.abort();}result={results:b.operations.map(o=>({id:o.id,ok:true}))};}
 else if(b.action==='scopedData'&&b.operation==='list')result={documents:fixtures[b.collection]||[],total:fixtures[b.collection]?.length||0};
 else if(b.action==='scopedData'&&b.operation==='get')result=fixtures[b.collection]?.find(d=>d.$id===b.id)||{};
 else if(b.action==='scopedData'&&['create','update'].includes(b.operation)){
   const rows=fixtures[b.collection]||[],existing=rows.find(x=>x.$id===b.id);result={...existing,...b.data,$id:b.id};
   if(existing)Object.assign(existing,result);else rows.push(result);
 }
 else if(b.action==='uploadCardMedia'){uploads.push(b.deckId);result={fileId:'clip_'+'1'.repeat(30)};}
 else if(b.action==='readCardMedia'){result={url:base+data.zh[0].audio_filename};}
 else return route.abort();
 await route.fulfill({json:{status:'completed',responseStatusCode:200,responseBody:JSON.stringify(result)}});
});
async function records(table){
 return page.evaluate(async({id,table})=>{const db=await new Promise(r=>{const q=indexedDB.open('LearningIsFunDB:'+id);q.onsuccess=()=>r(q.result);});try{return await new Promise(r=>{const q=db.transaction(table).objectStore(table).getAll();q.onsuccess=()=>r(q.result);});}finally{db.close();}},{id:user.$id,table});
}
try{
 await page.goto(base+'#/practice/pronunciation/zh');await btn('Study now').waitFor();
 await page.evaluate(async({id,fixtures})=>{
  const db=await new Promise(r=>{const q=indexedDB.open('LearningIsFunDB:'+id);q.onsuccess=()=>r(q.result);});
  await new Promise((resolve,reject)=>{const tx=db.transaction(Object.keys(fixtures),'readwrite');for(const [name,rows] of Object.entries(fixtures))for(const r of rows)tx.objectStore(name).put(r);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});db.close();
 },{id:user.$id,fixtures});
 await page.reload();await page.goto(base+'#/dashboard');await btn('Study Core Vocabulary').click();await btn('Reveal answer').waitFor();
 assert.equal(await page.getByLabel('Play pronunciation').count(),0);await page.keyboard.press('Enter');await page.keyboard.press('4');await page.getByRole('heading',{name:'Session complete'}).waitFor();
 assert.equal((await records('card_reviews')).length,1);await btn('Finish for now').click();await page.waitForURL('**/#/decks');
 await page.goto(base+'#/decks/mandarin/review');await page.reload();await btn('Study preferences').click();await page.getByText('Audio and recall',{exact:true}).click();
 await page.getByLabel('Customize audio for this deck').check();await page.getByLabel('Presentation',{exact:false}).last().selectOption('audio');
 await page.getByLabel('Pronunciation source').selectOption('clip');await page.getByLabel('Word repetitions').selectOption('1');await btn('Apply preferences').click();
 await btn('Offline audio').click();await btn('Download remaining audio').click();await page.getByText(/6 of 6 recordings stored/).waitFor();
 await page.evaluate(()=>navigator.serviceWorker.ready);await ctx.setOffline(true);await page.reload();await btn('Start mixed session').click();
 for(let i=0;i<3;i++){await page.locator('.listen-prompt').waitFor();await page.getByText('Listen again',{exact:true}).waitFor();await page.keyboard.press('Enter');await page.locator('.study-paper[data-back=true]').waitFor();await page.keyboard.press('4');}
 await page.getByRole('heading',{name:'Session complete'}).waitFor();await btn('Finish for now').click();await page.waitForURL('**/#/dashboard');
 await page.close();page=await ctx.newPage();await page.goto(base+'#/decks/mandarin/review');await btn('Start mixed session').waitFor();
 const reviews=await records('card_reviews'),events=await records('flashcard_review_events'),states=await records('student_card_state');
 assert.equal(reviews.length,4);assert.equal(events.length,4);assert.equal(states.length,4);assert.equal(reviews.filter(r=>r.presentation==='audio').length,3);
 dropNextReview=true;
 await ctx.setOffline(false);
 for(let i=0;i<300&&!lostReview;i++)await page.waitForTimeout(200);
 assert(lostReview,'Expected a committed review with a lost acknowledgement');
 await page.reload();await btn('Start mixed session').waitFor();
 const until=Date.now()+60000;let synced=false;
 while(Date.now()<until){
   const rows=await records('card_reviews');
   if(rows.length===4&&rows.every(r=>r.syncStatus==='synced')&&sent.size===8){synced=true;break;}
   await new Promise(r=>setTimeout(r,200));
 }
 if(!synced)console.error('Sync diagnostics', {acknowledged:sent.size,attempted:ops.length,online:await page.evaluate(()=>navigator.onLine),queue:(await records('sync_queue')).map(({entityType,syncStatus,error,retryCount,sendAfter})=>({entityType,syncStatus,error,retryCount,hold:(sendAfter||0)>Date.now()}))});
 assert(synced,'Review and event acknowledgments did not arrive');
 assert.ok(ops.filter(id=>id===lostReview).length>=2);console.log('Lost rating acknowledgement recovered after a client restart.');
 assert.equal(new Set(ops).size,8);assert.equal([...sent.values()].filter(op=>op.entityType==='card_review').length,4);assert((await records('student_card_state')).every(r=>r.reviewCount===1));
 await page.evaluate(async id=>{
   const db=await new Promise(r=>{const q=indexedDB.open('LearningIsFunDB:'+id);q.onsuccess=()=>r(q.result);});
   await new Promise(r=>{const tx=db.transaction('users','readwrite'),store=tx.objectStore('users'),q=store.get(id);q.onsuccess=()=>store.put({...q.result,role:'teacher'});tx.oncomplete=r;});db.close();
 },user.$id);
 user.role='teacher';await page.goto(base+'#/decks/new');await page.reload();await page.getByRole('heading',{name:'Create Flashcard Deck'}).waitFor();
 await page.locator('input[required]').first().fill('Fixture multimedia');await btn('Import CSV').click();
 const upload=page.getByRole('dialog').locator('input[type=file]').first();
 await upload.setInputFiles({name:'example.csv',mimeType:'text/csv',buffer:Buffer.from(['word,meaning,language,pinyin,example,audio_filename','发现,discover,zh-CN,fāxiàn,我发现了一条小路。,word.mp3','终于,finally,zh-CN,zhōngyú,,missing.mp3','坏行,,zh-CN,,,'].join('\n'))});
 await page.getByText('Match recordings and images',{exact:true}).click();await page.getByLabel('Select referenced files').setInputFiles({name:'word.mp3',mimeType:'audio/mpeg',buffer:await readFile('public/'+data.zh[0].audio_filename)});
 await page.getByText(/1 matched · 1 missing/).waitFor();await btn('Import 2 cards').click();
 await btn('Edit or preview 发现').click();const editor=page.getByRole('dialog').locator('details.media-editor');await editor.locator('summary').click();await editor.getByRole('button',{name:'Preview audio'}).click();
 await editor.getByRole('button',{name:'Replay pronunciation'}).waitFor();await editor.getByRole('button',{name:'Reveal answer'}).click();await editor.getByText('fāxiàn',{exact:true}).waitFor();
 await editor.getByRole('button',{name:'Preview reverse'}).click();await editor.locator('.book-prompt').getByText('discover',{exact:true}).waitFor();
 await btn('Done').click();await btn('Create & publish deck (2 cards)').click();await page.waitForURL('**/#/decks');
 const created=decks.find(d=>d.title==='Fixture multimedia');assert(created);assert.deepEqual(uploads,[created.$id]);
 const authored=cards.filter(c=>c.deckId===created.$id);assert.equal(authored.length,2);assert.equal(JSON.parse(authored[0].languageMedia).pronunciation,'fāxiàn');assert.equal(JSON.parse(authored[1].languageMedia).audio,undefined);
 await page.goto(base+'#/decks/'+created.$id+'/review');await page.reload();await btn('Offline audio').click();await btn('Download remaining audio').click();await page.getByText(/1 of 1 recordings stored/).waitFor();
 console.log('Teacher CSV import, matched and missing recordings, invalid row and private download passed.');
 console.log('Standard classroom review, deck-only audio, offline progress, browser reopen, replay of pending sync and four unique ratings passed.');
}catch(error){console.error('Screen:',(await page.locator('body').innerText()).slice(-1300));throw error;}finally{await browser.close();}
