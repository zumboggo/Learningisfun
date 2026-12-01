import {writingWorkspace, writingSettings, writingArchive, writingRoots} from './writing-discussion.js';
import { createHash } from 'node:crypto';
import { Query } from 'node-appwrite';
import { atomicDiscussion, guardWorkspace, curatedActions, allocateQuestions } from './curated-questions.js';
import { votingBallot, allocatePreferredQuestions } from './question-voting.js';
import { textAssignmentAvailable } from './text-schedule.js';

export const discussionKey = (textId, classId) => createHash('sha256').update(JSON.stringify([textId, classId])).digest('hex').slice(0, 32);
const key = (...parts) => createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 32);
const fail = message => { throw Object.assign(new Error(message), { code: 403 }); };
const quotationText=value=>typeof value==='string'?value.slice(0,3000):'';
const short = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
export const categories = ['thought', 'question', 'connection'];

// These collections are server-only. Workspaces are implicit text/class pairs:
// listing/reading never creates documents, and reassignment reuses the same pair.
export async function readingDiscussionAction(args) { return atomicDiscussion(args, discussionAction); }
async function discussionAction({ body, profile, userId, memberClassIds, db, databaseId, transactionId }) {
  const list = async (collection, queries = []) => {
    const documents = []; let cursor;
    do {
      const page = await db.listDocuments(databaseId, collection, [...queries, Query.limit(100), ...(cursor ? [Query.cursorAfter(cursor)] : [])]);
      documents.push(...page.documents); cursor = page.documents.length === 100 ? page.documents.at(-1).$id : null;
    } while (cursor);
    return documents;
  };
  if (body.action === 'listReadingDiscussions' || body.action === 'listMyReadingResponses') {
    const ownResponses = body.action === 'listMyReadingResponses';
    if (ownResponses && (profile.role !== 'student' || !memberClassIds.has(body.listingClassId))) fail('Class access required');
    const accessibleClasses = profile.role === 'teacher'
      ? await list('classes', [Query.equal('teacherId', userId)])
      : memberClassIds.size ? await list('classes', [Query.equal('$id', [...memberClassIds])]) : [];
    // Intersect the requested view with authorized classes before reading posts.
    const classes = body.listingClassId === undefined ? accessibleClasses : accessibleClasses.filter(c => c.$id === body.listingClassId);
    if (!classes.length) return { readings: [] };
    const assignments = await list('text_assignments', [Query.equal('classId', classes.map(c => c.$id))]);
    const available = assignments.filter(a => a.isAssignedReading === true && (profile.role === 'teacher' || textAssignmentAvailable(a)));
    const ids = [...new Set(available.map(a => a.textId))];
    const texts = ids.length ? await list('texts', [Query.equal('$id', ids)]) : [];
    const seen = new Set();
    const readings = available.flatMap(a => {
      const text = texts.find(t => t.$id === a.textId), cls = classes.find(c => c.$id === a.classId);
      const id = discussionKey(a.textId, a.classId);
      if (!text || !cls || seen.has(id) || (profile.role !== 'teacher' && text.status !== 'published')) return [];
      seen.add(id);
      return [{ id, textId: text.$id, classId: cls.$id,       title: text.title, className: `${cls.courseName || ''} · ${cls.name}`, date: a.dueDate || a.assignedAt.slice(0, 10), available: text.status === 'published' && textAssignmentAvailable(a) }];
    });
    if (ownResponses) {
      const responses = [];
      for (let offset = 0; offset < readings.length; offset += 100) {
        const batch = readings.slice(offset, offset + 100);
        const rows = await list('reading_posts', [Query.equal('workspaceId', batch.map(row => row.id))]);
        const posts = rows.map(row => ({...JSON.parse(row.dataJson), id:row.$id, workspaceId:row.workspaceId, authorId:row.authorId}));
        const byId = new Map(posts.map(post => [post.id, post]));
        const chain = post => {
          const result = [], seen = new Set(); let current = post;
          while (current) {
            if (seen.has(current.id) || current.workspaceId !== post.workspaceId || current.hidden || current.withdrawn) return null;
            seen.add(current.id); result.push(current);
            if (current.parentId && !byId.has(current.parentId)) return null;
            current = current.parentId ? byId.get(current.parentId) : null;
          }
          return result;
        };
        const safe = post => ({id:post.id, parentId:post.parentId, category:post.category, content:post.content, quotation:post.quotation || '', paragraph:post.paragraph ?? null, label:post.label, teacher:post.teacher, mine:post.authorId===userId, createdAt:post.createdAt, updatedAt:post.updatedAt, hidden:false, locked:!!post.locked, pinned:!!post.pinned, score:0, voted:false});
        for (const post of posts) {
          if (post.authorId !== userId) continue;
          const ancestors = chain(post);
          if (!ancestors) continue;
          const reading = batch.find(row => row.id === post.workspaceId);
          responses.push({reading, post:safe(post), canEdit:!ancestors.some(row => row.locked), context:ancestors.slice(1).reverse().map(safe), teacherReplies:posts.filter(reply => reply.parentId===post.id && reply.teacher && chain(reply)).map(safe)});
        }
      }
      responses.sort((a,b) => b.reading.date.localeCompare(a.reading.date) || a.reading.id.localeCompare(b.reading.id) || b.post.createdAt.localeCompare(a.post.createdAt) || a.post.id.localeCompare(b.post.id));
      return {responses};
    }
    if (body.missingOnly === true) {
      if (profile.role !== 'student') return { readings: [] };
      const missing = [];
      for (let offset = 0; offset < readings.length; offset += 100) {
        const batch = readings.slice(offset, offset + 100);
        const workspaces = [Query.equal('workspaceId', batch.map(row => row.id))];
        const [settings, rounds] = await Promise.all([
          list('reading_settings', [Query.equal('$id', batch.map(row => row.id))]),
          list('reading_reply_rounds', workspaces),
        ]);
        const requirements = new Map(settings.map(row => [row.workspaceId, JSON.parse(row.dataJson).requirements]));
        const pending = new Map();
        for (const row of rounds) {
          const round = JSON.parse(row.dataJson);
          if (round.type === 'voting') continue;
          const count = round.assignments.filter(a => a.studentId === userId && a.status === 'pending').length;
          pending.set(row.workspaceId, (pending.get(row.workspaceId) || 0) + count);
        }
        const withRequirements = [...requirements].filter(([, r]) => r?.questions || r?.replies).map(([id]) => id);
        const rows = withRequirements.length ? await list('reading_posts', [Query.equal('workspaceId', withRequirements)]) : [];
        const posts = rows.map(row => ({ ...JSON.parse(row.dataJson), id: row.$id, workspaceId: row.workspaceId, authorId: row.authorId }));
        const byId = new Map(posts.map(post => [post.id, post]));
        const counts = new Map();
        for (const post of posts) {
          if (post.authorId !== userId || !requirements.get(post.workspaceId)) continue;
          // Count work using the same withdrawal and quotation rules as the teacher's completion report.
          let current = post, valid = true;
          const visited = new Set();
          while (current) {
            if (current.withdrawn || visited.has(current.id) || visited.size > 3 || current.workspaceId !== post.workspaceId) { valid = false; break; }
            visited.add(current.id);
            current = current.parentId ? byId.get(current.parentId) : null;
          }
          if (!valid) continue;
          const own = counts.get(post.workspaceId) || { questions: 0, replies: 0, quotedReplies: 0 };
          if (post.parentId) {
            own.replies++;
            if (post.quotation?.trim()) own.quotedReplies++;
          } else if (post.category === 'question') own.questions++;
          counts.set(post.workspaceId, own);
        }
        for (const row of batch) {
          const requirement = requirements.get(row.id), own = counts.get(row.id);
          const questions = Math.max(0, (requirement?.questions || 0) - (own?.questions || 0));
          const replies = Math.max(0, (requirement?.replies || 0) - ((requirement?.replyQuoteRequired ? own?.quotedReplies : own?.replies) || 0));
          const assignedReplies = pending.get(row.id) || 0;
          if (questions || replies || assignedReplies) missing.push({ ...row, questions, replies, quoteRequired: requirement?.replyQuoteRequired === true, assignedReplies });
        }
      }
      return { readings: missing };
    }
    if(body.includeActivity===false)return {readings};
    const activity = new Map();
    for(let offset=0;offset<readings.length;offset+=100) {
      const rows=await list('reading_posts',[Query.equal('workspaceId',readings.slice(offset,offset+100).map(row=>row.id))]);
      const posts=rows.map(row=>({...JSON.parse(row.dataJson),id:row.$id,workspaceId:row.workspaceId}));
      const byId=new Map(posts.map(post=>[post.id,post]));
      for(const post of posts) {
        let current=post;const seen=new Set();let visible=true;
        while(current) {
          if(current.withdrawn||current.hidden||seen.has(current.id)||seen.size>3||current.workspaceId!==post.workspaceId){visible=false;break;}
          seen.add(current.id);
          if(current.parentId&&!byId.has(current.parentId)){visible=false;break;}
          current=current.parentId?byId.get(current.parentId):null;
        }
        if(!visible)continue;
        const counts=activity.get(post.workspaceId)||{questionCount:0,replyCount:0,observationCount:0};
        if(post.parentId)counts.replyCount++;else if(post.category==='question')counts.questionCount++;else counts.observationCount++;
        activity.set(post.workspaceId,counts);
      }
    }
    return {readings:readings.map(row=>({...row,...(activity.get(row.id)||{questionCount:0,replyCount:0,observationCount:0})}))};
  }
  let writing = body.writingSessionId ? await db.getDocument(databaseId,'class_sessions',body.writingSessionId) : null;
  if(writing && writing.discussionType!=='presentation')fail('Not a writing prompt');
  if(!writing&&['exportWritingResponses','setWritingDiscussionSettings'].includes(body.action))fail('A writing session is required');
  let config=writing?writingSettings(writing):null;
  const cls = await db.getDocument(databaseId, 'classes', writing?.classId || body.classId);
  const teacher = profile.role === 'teacher' && cls.teacherId === userId;
  if (!teacher && (profile.role === 'teacher' || !memberClassIds.has(cls.$id))) fail('Class access required');
  if(writing&&transactionId){await guardWorkspace(db,databaseId,writingWorkspace(writing.$id));writing=await db.getDocument(databaseId,'class_sessions',writing.$id);config=writingSettings(writing);}
  let text,eligible,workspaceId;
  if(writing){
    text={title:writing.promptMarkdown||writing.title};eligible=writing.status==='active';workspaceId=writingWorkspace(writing.$id);
    const allowed=['readReadingDiscussion','exportWritingResponses','setWritingDiscussionSettings','previewReadingAssignments','publishReadingAssignments','postReadingDiscussion','editReadingDiscussion','voteReadingDiscussion','reportReadingDiscussion','moderateReadingDiscussion'];
    if(!allowed.includes(body.action))fail('This action is not available for writing prompts');
    if(['exportWritingResponses','setWritingDiscussionSettings'].includes(body.action)&&!teacher)fail('Only the class teacher may use this action');
    if(!teacher&&!config.studentsCanView&&body.action!=='readReadingDiscussion')fail('Submissions are private');
    if(!['readReadingDiscussion','exportWritingResponses','setWritingDiscussionSettings','moderateReadingDiscussion'].includes(body.action)&&(!eligible||!config.discussionMode||(!teacher&&!config.studentsCanView)))fail('This discussion is read-only');
  }else{
    text=await db.getDocument(databaseId,'texts',body.textId);
    const assigned=await list('text_assignments',[Query.equal('textId',text.$id),Query.equal('classId',cls.$id)]);
    if(!assigned.some(a=>teacher||textAssignmentAvailable(a))||(!teacher&&text.status!=='published'))fail('This reading is not available to this class yet');
    eligible=assigned.some(a=>a.isAssignedReading===true);
    if(!eligible&&!teacher)fail('Only Assigned Readings have text discussions');
    if(!eligible&&!['readReadingDiscussion','moderateReadingDiscussion'].includes(body.action))fail('Mark this text as Assigned Reading to contribute');
    workspaceId=discussionKey(text.$id,cls.$id);
  }
  if(transactionId&&!writing)await guardWorkspace(db,databaseId,workspaceId);
  let settings;
  try { settings = await db.getDocument(databaseId,'reading_settings',workspaceId); }
  catch (error) { if(error.code!==404)throw error; }
  const savedSettings=settings?JSON.parse(settings.dataJson):{};
  const requirements = savedSettings.requirements || null;
  const liveNominations = savedSettings.liveNominations || {};
  const nominationKey = key(workspaceId, userId);
  const showStudentNames = !writing && savedSettings.showStudentNames===true;
  if(body.action==='setWritingDiscussionSettings'){
    const next={...config};
    if(typeof body.discussionMode==='boolean'){next.discussionMode=body.discussionMode;if(body.discussionMode&&!config.discussionMode)next.studentsCanView=true;}
    if(typeof body.studentsCanView==='boolean')next.studentsCanView=body.studentsCanView;
    await db.updateDocument(databaseId,'class_sessions',writing.$id,{notesMarkdown:JSON.stringify(next),publishedNotesMarkdown:writing.status==='published'?writingArchive(writing):'',updatedAt:new Date().toISOString()});
    return {ok:true};
  }
  if(body.action==='setReadingRequirements') {
    if(!teacher||writing)fail('Only the class teacher may set reading requirements');
    const r=body.requirements;
    if(!r||!Number.isInteger(r.questions)||r.questions<0||r.questions>100||!Number.isInteger(r.replies)||r.replies<0||r.replies>100||typeof r.replyQuoteRequired!=='boolean')fail('Choose 0–100 questions and replies and a quote setting');
    const data={workspaceId,dataJson:JSON.stringify({...savedSettings,requirements:{questions:r.questions,replies:r.replies,replyQuoteRequired:r.replyQuoteRequired},updatedBy:userId,updatedAt:new Date().toISOString()})};
    if(settings)await db.updateDocument(databaseId,'reading_settings',workspaceId,data);
    else await db.createDocument(databaseId,'reading_settings',workspaceId,data,[]);
    return {ok:true};
  }
  if(body.action==='setReadingDiscussionIdentity') {
    if(!teacher)fail('Only the class teacher may change name visibility');
    if(typeof body.showStudentNames!=='boolean')fail('Choose a name visibility setting');
    const data={workspaceId,dataJson:JSON.stringify({...savedSettings,showStudentNames:body.showStudentNames,updatedBy:userId,updatedAt:new Date().toISOString()})};
    if(settings)await db.updateDocument(databaseId,'reading_settings',workspaceId,data);
    else {
      try { await db.createDocument(databaseId,'reading_settings',workspaceId,data,[]); }
      catch(error) { if(error.code!==409)throw error;await db.updateDocument(databaseId,'reading_settings',workspaceId,data); }
    }
    return {ok:true};
  }
  const showNames = teacher || (profile.role==='student' && showStudentNames);
  const queries = [Query.equal('workspaceId', workspaceId)];
  const rows = await list('reading_posts', queries);
  const unpack = r => ({ ...JSON.parse(r.dataJson), id: r.$id, authorId: r.authorId });
  const roots=writing?await writingRoots(db,databaseId,writing,cls.teacherId):[];
  const posts = [...roots.map(p=>({...p,...savedSettings.submissions?.[p.id]})),...rows.map(unpack)];
  const savePost=async(post,patch)=>{
    const {id,authorId,...data}=post;
    if(post.writingRoot){
      savedSettings.submissions={...savedSettings.submissions,[id]:{...savedSettings.submissions?.[id],...patch}};
      const payload={workspaceId,dataJson:JSON.stringify(savedSettings)};
      if(settings)await db.updateDocument(databaseId,'reading_settings',workspaceId,payload);
      else {settings=await db.createDocument(databaseId,'reading_settings',workspaceId,payload,[]);}
    }else await db.updateDocument(databaseId,'reading_posts',id,{dataJson:JSON.stringify({...data,...patch})});
  };
  const byId = new Map(posts.map(p => [p.id, p]));
  const ancestors = post => {
    const result = []; const seen = new Set(); let current = post;
    while (current) {
      if (seen.has(current.id)) fail('Invalid reply thread');
      seen.add(current.id);
      result.push(current); current = current.parentId ? byId.get(current.parentId) : null;
    }
    return result;
  };
  const visible = p => (!writing||teacher||config.studentsCanView)&&ancestors(p).every(a=>!a.withdrawn)&&(teacher || ancestors(p).every(a => !a.hidden));
  const ownQuestions=posts.filter(p=>p.authorId===userId&&!p.parentId&&p.category==='question'&&!p.withdrawn);
  const publishedCount=ownQuestions.length;
  const draftRows=!writing&&profile.role==='student'?await list('reading_question_drafts',[...queries,Query.equal('authorId',userId)]):[];
  const drafts=draftRows.map(unpack);
  const roundRows=await list('reading_reply_rounds',queries);
  const allRounds=roundRows.map(r=>({...JSON.parse(r.dataJson),id:r.$id}));
  const rounds=allRounds.filter(r=>r.type!=='voting');
  const votingSessions=allRounds.filter(r=>r.type==='voting').sort((a,b)=>b.createdAt.localeCompare(a.createdAt)||b.id.localeCompare(a.id));
  const activeVoting=votingSessions.find(r=>r.active);
  const writeRound=round=>{const {id,...saved}=round;return db.updateDocument(databaseId,'reading_reply_rounds',id,{dataJson:JSON.stringify(saved)});};
  const questionCandidates=async()=>{
    const votes=await list('reading_votes',queries);
    return posts.filter(p=>!p.parentId&&p.category==='question'&&!p.withdrawn&&!p.hidden&&!p.locked).map(p=>({...p,unanswered:!posts.some(r=>r.parentId===p.id),score:votes.filter(v=>v.postId===p.id).length}));
  };
  if (body.action === 'startReadingQuestionVoting') {
    if (!teacher) fail('Only the class teacher may start question voting');
    const roundCount = body.roundCount ?? 3, questionsPerRound = body.questionsPerRound ?? 3;
    if (!Number.isInteger(roundCount) || roundCount < 1 || roundCount > 10 || !Number.isInteger(questionsPerRound) || questionsPerRound < 2 || questionsPerRound > 10) fail('Choose 1–10 rounds and 2–10 questions per round');
    const requestId = short(body.requestId,100); if (!requestId) fail('A voting request ID is required');
    const id = key(workspaceId,'voting',userId,requestId);
    if (votingSessions.some(r=>r.id===id)) return {ok:true};
    if (activeVoting) fail('End the current voting activity before starting another');
    const questions = await questionCandidates();
    if (questions.length < 2) fail('Publish at least two available questions before voting');
    const members = await list('class_members',[Query.equal('classId',cls.$id),Query.equal('role','student')]);
    const ballots = [...new Set(members.map(m=>m.userId))].map(studentId=>({studentId,choices:[]}));
    if (!ballots.length || ballots.length > 500) fail('Voting requires a class roster of 1–500 students');
    const data = {type:'voting',active:true,roundCount,questionsPerRound,questionIds:questions.map(q=>q.id),ballots,createdAt:new Date().toISOString(),teacherId:userId};
    await db.createDocument(databaseId,'reading_reply_rounds',id,{workspaceId,dataJson:JSON.stringify(data)},[]);
    return {ok:true};
  }
  if (body.action === 'endReadingQuestionVoting') {
    if (!teacher) fail('Only the class teacher may end question voting');
    const session = votingSessions.find(r=>r.id===body.sessionId);
    if (!session) fail('Voting activity is not available');
    await writeRound({...session,active:false});
    return {ok:true};
  }
  if (body.action === 'chooseReadingQuestionVote') {
    if (teacher || profile.role !== 'student') fail('Only students may choose a voting question');
    const session = votingSessions.find(r=>r.id===body.sessionId);
    const ballot = session?.ballots.find(b=>b.studentId===userId);
    if (!session || !ballot) fail('Voting activity is not available to you');
    if (!Number.isInteger(body.roundIndex) || body.roundIndex < 0 || typeof body.postId !== 'string' || !body.postId) fail('Choose a voting round and question');
    if (ballot.choices[body.roundIndex] === body.postId) return {ok:true};
    const current = votingBallot(session,userId,await questionCandidates());
    if (!session.active || current.completed || body.roundIndex !== ballot.choices.length || !current.questionIds.includes(body.postId)) fail('Voting questions changed. Refresh and choose from your current round');
    const id = key(workspaceId,body.postId,userId);
    try { await db.getDocument(databaseId,'reading_votes',id); }
    catch(error) { if(error.code!==404)throw error;await db.createDocument(databaseId,'reading_votes',id,{workspaceId,postId:body.postId,userId},[]); }
    ballot.choices.push(body.postId);
    await writeRound(session);
    return {ok:true};
  }
  if(curatedActions.includes(body.action)) {
    if(['previewReadingAssignments','publishReadingAssignments'].includes(body.action)){
      if(!teacher)fail('Only the class teacher may assign questions');
      const members=await list('class_members',[Query.equal('classId',cls.$id),Query.equal('role','student')]);
      const roster=new Set(members.map(m=>m.userId));
      const students=[...new Set(Array.isArray(body.studentIds)?body.studentIds:[])];
      if(students.length>500||students.some(id=>!roster.has(id)))fail('Choose students from the current class roster');
      const existing=body.roundId?rounds.find(r=>r.id===body.roundId):null;
      if(body.roundId&&!existing)fail('Assignment round is not available');
      const retained=existing?existing.assignments.filter(a=>a.status==='completed'||(a.status==='pending'&&roster.has(a.studentId))):[];
      const participants=students.filter(id=>!retained.some(a=>a.studentId===id));
      const candidates=(await questionCandidates()).map(q=>({...q,unanswered:q.unanswered&&!retained.some(a=>a.questionId===q.id)}));
      const preferences=new Map();
      for(const session of [...votingSessions].reverse())for(const ballot of session.ballots){
        if(ballot.choices.length)preferences.set(ballot.studentId,ballot.choices);
      }
      const allocation=preferences.size?allocatePreferredQuestions(participants,candidates,preferences):allocateQuestions(participants,candidates);
      const preview=[...retained,...allocation];
      if(body.action==='previewReadingAssignments')return {assignments:preview};
      const requestId=short(body.requestId,100);if(!requestId)fail('A publication request ID is required');
      const id=existing?.id||key(workspaceId,'round',userId,requestId);
      if(!existing&&rounds.some(r=>r.id===id))return {ok:true};
      // Preview is untrusted. Validate roster and self exclusions, then compare
      // its allocation with current available questions and coverage constraints.
      const proposed=Array.isArray(body.assignments)?body.assignments:[];
      if(proposed.length!==preview.length||new Set(proposed.map(a=>a.studentId)).size!==proposed.length)fail('Preview changed. Shuffle and review again');
      for(const entry of preview){
        const chosen=proposed.find(a=>a.studentId===entry.studentId);
        const kept=retained.find(a=>a.studentId===entry.studentId);
        if(kept){if(chosen?.questionId!==kept.questionId)fail('Completed and pending work must be preserved');continue;}
        if(chosen?.questionId===null){if(candidates.some(q=>q.authorId!==entry.studentId))fail('Eligible question available; refresh preview');}
        else if(!candidates.some(q=>q.id===chosen?.questionId&&q.authorId!==entry.studentId))fail('Question changed. Refresh preview');
      }
      const fresh=proposed.filter(a=>!retained.some(r=>r.studentId===a.studentId));
      const distinct=new Set(fresh.map(a=>a.questionId).filter(Boolean)).size;
      const expectedDistinct=new Set(preview.filter(a=>!retained.some(r=>r.studentId===a.studentId)).map(a=>a.questionId).filter(Boolean)).size;
      const unansweredIds=new Set(candidates.filter(q=>q.unanswered).map(q=>q.id));
      const freshUnanswered=new Set(fresh.filter(a=>unansweredIds.has(a.questionId)).map(a=>a.questionId)).size;
      const expectedUnanswered=new Set(preview.filter(a=>!retained.some(r=>r.studentId===a.studentId)&&unansweredIds.has(a.questionId)).map(a=>a.questionId)).size;
      if(distinct<expectedDistinct||freshUnanswered<expectedUnanswered)fail('Question coverage changed. Refresh preview');
      const assignments=[...retained,...fresh.map(a=>({studentId:a.studentId,questionId:a.questionId,status:a.questionId?'pending':'gap'}))];
      const data={assignments,createdAt:existing?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString(),teacherId:userId};
      if(existing)await writeRound({id,...data});else await db.createDocument(databaseId,'reading_reply_rounds',id,{workspaceId,dataJson:JSON.stringify(data)},[]);
      return {ok:true};
    }
    if(teacher||profile.role!=='student')fail('Question notebooks belong to students');
    if(body.action==='saveReadingQuestionDraft'){
      const draftId=short(body.draftId,100),content=short(body.content,10000);if(!draftId||!content)fail('Write a question before saving');
      const id=key(workspaceId,userId,'draft',draftId),old=drafts.find(d=>d.id===id);
      if(old?.publishedId)fail('This draft has already been published');
      if(old&&body.expectedUpdatedAt!==old.updatedAt&&content!==old.content)throw Object.assign(Error('This draft changed on another device. Your local writing is preserved; refresh and compare before saving.'),{code:409});
      if(old&&content===old.content)return {ok:true};
      const dataJson=JSON.stringify({content,draftId,updatedAt:new Date().toISOString()});
      if(old)await db.updateDocument(databaseId,'reading_question_drafts',id,{dataJson});else await db.createDocument(databaseId,'reading_question_drafts',id,{workspaceId,authorId:userId,dataJson},[]);
      return {ok:true};
    }
    if(body.action==='deleteReadingQuestionDraft'){const draft=drafts.find(d=>d.id===body.draftId);if(!draft||draft.publishedId)fail('Private draft is not available');await db.deleteDocument(databaseId,'reading_question_drafts',draft.id);return {ok:true};}
    if(body.action==='publishReadingQuestions'){
      const ids=[...new Set(Array.isArray(body.draftIds)?body.draftIds:[])];
      if(!ids.length)fail('Choose at least one saved draft');
      const chosen=ids.map(id=>drafts.find(d=>d.id===id));if(chosen.some(d=>!d))fail('Private draft is not available');
      const fresh=chosen.filter(d=>!d.publishedId);
      for(const draft of fresh){
        const id=key(workspaceId,userId,'published',draft.id);
        const data={parentId:null,category:'question',content:draft.content,quotation:'',paragraph:null,label:`Reader ${key(workspaceId,userId).slice(0,6).toUpperCase()}`,teacher:false,createdAt:new Date().toISOString(),hidden:false,locked:false,pinned:false};
        await db.createDocument(databaseId,'reading_posts',id,{workspaceId,authorId:userId,dataJson:JSON.stringify(data)},[]);
        const {id:unused,authorId,...saved}=draft;void unused;void authorId;
        await db.updateDocument(databaseId,'reading_question_drafts',draft.id,{dataJson:JSON.stringify({...saved,publishedId:id})});
      }return {ok:true};
    }
    if(body.action==='withdrawReadingQuestion'){
      const selected=byId.get(body.postId);if(!selected||selected.authorId!==userId||selected.parentId||selected.category!=='question')fail('Only your own questions can be withdrawn');
      if(selected.withdrawn)return {ok:true};
      if(selected.everReplied||posts.some(p=>p.parentId===selected.id))fail('This question has a reply. Edit its wording instead');
      if(selected.locked)fail('This thread is locked');
      const {id,authorId,...saved}=selected;void authorId;
      await db.updateDocument(databaseId,'reading_posts',id,{dataJson:JSON.stringify({...saved,withdrawn:true,withdrawnAt:new Date().toISOString()})});
      for(const round of rounds){let changed=false;for(const a of round.assignments)if(a.questionId===id&&a.status==='pending'){a.status='cancelled';a.cancelledReason='Question withdrawn';changed=true;}if(changed)await writeRound(round);}
      return {ok:true};
    }
  }
  if (body.action === 'readReadingDiscussion' || body.action==='exportWritingResponses') {
    const votes = await list('reading_votes', queries);
    const reports = teacher ? await list('reading_reports', queries) : [];
    const members = teacher ? await list('class_members', [Query.equal('classId', cls.$id), Query.equal('role', 'student')]) : [];
    const studentIds = [...new Set(members.map(m => m.userId))];
    const nameIds=showNames?[...new Set([...studentIds,...posts.filter(visible).map(p=>p.authorId)])]:[];
    const people = nameIds.length ? await list('users', [Query.equal('$id', nameIds)]) : [];
    const votingSession=activeVoting||votingSessions[0];
    const votingQuestions=votingSession?await questionCandidates():[];
    const studentBallot=votingSession?.ballots.find(b=>b.studentId===userId);
    const voting=teacher&&votingSession?{sessionId:votingSession.id,active:votingSession.active,roundCount:votingSession.roundCount,questionsPerRound:votingSession.questionsPerRound,
      progress:votingSession.ballots.filter(b=>studentIds.includes(b.studentId)).map(b=>{const ballot=votingBallot(votingSession,b.studentId,votingQuestions);return {studentId:b.studentId,completedRounds:ballot.completedRounds,totalRounds:ballot.totalRounds,completed:ballot.completed};})}
      :profile.role==='student'&&studentBallot?votingBallot(votingSession,userId,votingQuestions):undefined;
    if(body.action==='exportWritingResponses')return {prompt:writing.promptMarkdown,className:`${cls.courseName||''} · ${cls.name}`,date:writing.sessionDate,posts:posts.filter(p=>body.includeReplies||!p.parentId).map(p=>({id:p.id,parentId:p.parentId,label:p.label,content:p.content,createdAt:p.createdAt,...(body.includeNames?{name:p.teacher?'Teacher':people.find(person=>person.$id===p.authorId)?.name||'Unknown student'}:{})}))};
    return {
      ...(writing?{discussionMode:config.discussionMode,studentsCanView:config.studentsCanView,canSubmit:eligible&&Boolean(writing.assignmentId)&&(teacher||profile.role==='student'),canReply:eligible&&config.discussionMode&&(teacher||config.studentsCanView)}:{}),
      ...(voting?{voting}:{}),
      curatedReady:true, ...(profile.role==='student'?{notebook:drafts.filter(d=>!d.publishedId).map(({id,content,draftId,updatedAt})=>({id,content,draftId,updatedAt})),publishedCount,assignments:(writing&&!config.studentsCanView?[]:rounds).flatMap(r=>r.assignments.filter(a=>a.studentId===userId).map(a=>({...a,roundId:r.id,createdAt:r.createdAt})))}:{}),
      ...(teacher?{rounds:rounds.map(round=>({...round,assignments:round.assignments.map(a=>a.status==='pending'&&!studentIds.includes(a.studentId)?{...a,status:'cancelled',cancelledReason:'Student left class'}:a)})),awaitingReplies:posts.filter(p=>!p.parentId&&p.category==='question'&&!p.withdrawn&&!p.hidden&&!posts.some(r=>r.parentId===p.id)).map(p=>p.id)}:{}),
      requirements,
      title: text.title, className: `${cls.courseName || ''} · ${cls.name}`, teacher, showStudentNames, canWrite: eligible && (teacher || profile.role === 'student') && (!writing || (config.discussionMode && (teacher||config.studentsCanView))),
      posts: posts.filter(visible).map(p => {
        const { authorId, ...safe } = p;
        return { ...safe, everReplied:p.everReplied||posts.some(r=>r.parentId===p.id), mine: authorId === userId, ...(teacher ? {authorId} : {}), ...(showNames ? {username:people.find(person=>person.$id===authorId)?.name||p.label} : {}),
          ...(!writing ? {fireCount:Object.values(liveNominations).filter(id=>id===p.id).length, nominated:liveNominations[nominationKey]===p.id} : {}),
          score: votes.filter(v => v.postId === p.id).length,
          voted: votes.some(v => v.postId === p.id && v.userId === userId),
          ...(teacher ? { reports: reports.filter(r => r.postId === p.id).map(r => ({ id: r.$id, reason: r.reason })) } : {}) };
      }),
      participation: people.filter(person=>studentIds.includes(person.$id)).map(person => ({ id: person.$id, name: person.name,
        ...Object.fromEntries(categories.map(category => [category, posts.filter(p => p.authorId === person.$id && !p.withdrawn && !p.parentId && p.category === category).length])),
        replies: posts.filter(p => p.authorId === person.$id && p.parentId && ancestors(p).every(a=>!a.withdrawn)).length,
        quotedReplies: posts.filter(p => p.authorId === person.$id && p.parentId && ancestors(p).every(a=>!a.withdrawn) && p.quotation?.trim()).length })),
    };
  }
  if (!teacher && profile.role !== 'student') fail('This account is read-only');
  const selected = byId.get(body.postId);
  if (body.action === 'postReadingDiscussion') {
    const content = short(body.content, 10000), requestId = short(body.requestId, 100);
    if (!content || !requestId) fail('Write a contribution before posting');
    const id = key(workspaceId, userId, requestId);
    if (byId.has(id)) return { ok: true }; // A retry after a dropped response is safe.
    const parent = body.parentId ? byId.get(body.parentId) : null;
    if(writing&&!parent)fail('Submit your response using the writing prompt');
    if (body.parentId && (!parent || ancestors(parent).some(p => p.withdrawn || p.hidden || p.locked))) fail('This thread is hidden or locked');
    const category = parent?.category || body.category;
    if (!categories.includes(category)) fail('Choose a contribution category');
    const inheritedQuote = !writing && parent && body.useParentQuotation === true ? ancestors(parent).find(p=>p.quotation?.trim()) : null;
    if(body.useParentQuotation === true && !inheritedQuote)fail('This thread has no quotation to use');
    const paragraph = inheritedQuote ? inheritedQuote.paragraph : body.paragraph === '' || body.paragraph == null ? null : Number(body.paragraph);
    if (paragraph !== null && (!Number.isInteger(paragraph) || paragraph < 1 || paragraph > 10000)) fail('Use a paragraph number between 1 and 10000');
    const data = { parentId: parent?.id || null, category, content, quotation: inheritedQuote ? inheritedQuote.quotation : quotationText(body.quotation), paragraph,
      label: teacher ? 'Teacher' : `Reader ${key(workspaceId, userId).slice(0, 6).toUpperCase()}`, teacher,
      createdAt: new Date().toISOString(), hidden: false, locked: false, pinned: false };
    try { await db.createDocument(databaseId, 'reading_posts', id, { workspaceId, authorId: userId, dataJson: JSON.stringify(data) }, []); }
    catch (error) { if (error.code !== 409) throw error; }
    if(parent){
      const root=ancestors(parent).at(-1),rootId=root.id;
      await savePost(root,{everReplied:true});
      if(parent.id===rootId)for(const round of rounds){let changed=false;for(const a of round.assignments)if(a.studentId===userId&&a.questionId===rootId&&a.status==='pending'){a.status='completed';a.replyId=id;a.completedAt=data.createdAt;changed=true;}if(changed)await writeRound(round);}
    }
    return { ok: true };
  }
  if (!selected || !visible(selected)) fail('Contribution is not available');
  if (body.action === 'editReadingDiscussion') {
    if(writing&&selected.writingRoot)fail('Revise your submission using the writing prompt');
    if(selected.authorId!==userId)fail('Only your own contributions can be edited');
    if(ancestors(selected).some(p=>p.hidden||p.locked))fail('This thread is hidden or locked');
    if(body.expectedUpdatedAt!==(selected.updatedAt||selected.createdAt))throw Object.assign(new Error('This post changed. Refresh before editing again.'),{code:409});
    const content=short(body.content,10000),quotation=quotationText(body.quotation);
    if(!content)fail('Write a contribution before saving');
    const paragraph=body.paragraph===''||body.paragraph==null?null:Number(body.paragraph);
    if(paragraph!==null&&(!Number.isInteger(paragraph)||paragraph<1||paragraph>10000))fail('Use a paragraph number between 1 and 10000');
    const {id,authorId,...saved}=selected;
    await db.updateDocument(databaseId,'reading_posts',id,{dataJson:JSON.stringify({...saved,content,quotation,paragraph,updatedAt:new Date().toISOString()})});
    return {ok:true};
  }
  if (body.action === 'nominateReadingDiscussion') {
    if(writing)fail('Live nominations are for text discussions');
    if(ancestors(selected).some(p=>p.hidden||p.withdrawn))fail('Contribution is hidden');
    if(typeof body.nominated!=='boolean')fail('Choose nominate or remove');
    const next={...liveNominations};
    if(body.nominated)next[nominationKey]=selected.id;
    else if(next[nominationKey]===selected.id)delete next[nominationKey];
    const payload={workspaceId,dataJson:JSON.stringify({...savedSettings,liveNominations:next})};
    if(settings)await db.updateDocument(databaseId,'reading_settings',workspaceId,payload);
    else await db.createDocument(databaseId,'reading_settings',workspaceId,payload,[]);
    return {ok:true};
  }
  if (body.action === 'voteReadingDiscussion') {
    if (ancestors(selected).some(p => p.hidden)) fail('Contribution is hidden');
    if (typeof body.upvoted !== 'boolean') fail('Choose upvote or neutral');
    const id = key(workspaceId, selected.id, userId);
    if (body.upvoted) {
      try { await db.createDocument(databaseId, 'reading_votes', id, { workspaceId, postId: selected.id, userId }, []); }
      catch (error) { if (error.code !== 409) throw error; }
    } else { try { await db.deleteDocument(databaseId, 'reading_votes', id); } catch (error) { if (error.code !== 404) throw error; } }
    return { ok: true };
  }
  if (body.action === 'reportReadingDiscussion') {
    const reason = short(body.reason, 1000); if (reason.length < 3) fail('Please explain your concern');
    try { await db.createDocument(databaseId, 'reading_reports', key(workspaceId, selected.id, userId), { workspaceId, postId: selected.id, userId, reason }, []); }
    catch (error) { if (error.code !== 409) throw error; }
    return { ok: true };
  }
  if (body.action === 'moderateReadingDiscussion') {
    if (!teacher) fail('Only the class teacher may moderate');
    if(body.operation==='delete'){
      const branch=posts.filter(post=>ancestors(post).some(ancestor=>ancestor.id===selected.id));
      for(const post of branch){
        for(const collection of ['reading_votes','reading_reports']){
          for(const row of await list(collection,[...queries,Query.equal('postId',post.id)])) await db.deleteDocument(databaseId,collection,row.$id);
        }
        await db.deleteDocument(databaseId,post.writingRoot?'discussion_answers':'reading_posts',post.id);
      }
      return {ok:true};
    }
    const fields = { hide: ['hidden', true], show: ['hidden', false], lock: ['locked', true], unlock: ['locked', false], pin: ['pinned', true], unpin: ['pinned', false] };
    if (body.operation === 'dismissReports') {
      const reports = await list('reading_reports', [...queries, Query.equal('postId', selected.id)]);
      for (const report of reports) await db.deleteDocument(databaseId, 'reading_reports', report.$id);
    } else {
      const change = fields[body.operation]; if (!change) fail('Invalid moderation action');
      await savePost(selected,{[change[0]]:change[1]});
    }
    return { ok: true };
  }
  fail('Unknown text discussion action');
}
