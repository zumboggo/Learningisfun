import { gradingChanges } from './grading-changes.js';
import { POLL_ACTIONS, classPollAction } from './class-polls.js';
import {STUDIO_ACTIONS,studioAction,expireStudioHistory} from './writing-studio.js';
import {FAITHFUL_ACTIONS,faithfulAction} from './faithful-translation.js';
import {englishCornerAction,ENGLISH_CORNER_ACTIONS,runEnglishCornerSchedule} from './english-corner.js';
import {gymAction,GYM_ACTIONS} from './knowledge-gym.js';
import {textTranslationAction} from './text-translation.js';
import {qftAction,QFT_ACTIONS} from './qft.js';
import {PEER_WORK_ACTIONS,peerWorkAction,listPeerWork,requirePeerWork} from './peer-work.js';
import {validatePeerRubric,peerRatingData} from './peer-rubric.js';
import {ethicsPresentationAction} from './ethics-presentation.js';
import {textAuthoringAction,TEXT_ACTIONS} from './text-authoring.js';
import {readFlashcardCatalog} from './flashcard-catalog.js';
import {lessonAuthoringAction} from './lesson-authoring.js';
import {lessonAction} from './lessons.js';
import {rhetoricalSituationAction} from './rhetorical-situation.js';
import { classBannerAction } from './class-banner.js';
import {WORKSHOP_CLASS_ID} from './workshop-policy.js';
import {canJoinWorkshop,workshopAccess,workshopRequestContext} from './workshop-access.js';
import {authorizeContentMutation} from './content-ownership.js';
import {privateEpisodeAction,privateAnimatedPreviewAction} from './private-episodes.js';
import {generatedSourceAction} from './generated-source-action.js';
import {scopedDataAction} from './scoped-data.js';
import {generalPlannerAction} from './general-planner.js';
import {episodeAuthoringAction} from './episode-authoring.js';
import {BILLING_ACTIONS,aiBillingAction} from './ai-billing.js';
import {imageCatalog} from './image-models.js';
import {AI_MODEL,teacherAIAction,paidCompletion} from './teacher-ai.js';
import {teachingDefaultsAction} from './teaching-defaults.js';
import {vocabularyAction} from './private-vocabulary.js';
import {teacherWorkspaceAction, allRows} from './teacher-workspace.js';
import {episodeSharingAction} from './public-episode.js';
import {usageSummary} from './usage-summary.js';
import {writingSettings,writingArchive,writingWorkspace,listAll} from './writing-discussion.js';
import {atomicDiscussion,guardWorkspace} from './curated-questions.js';
import {animatedEpisodeAction} from './animated-episodes.js';
import {episodeTextAction} from './episode-text.js';
import {ethicsPortfolioAction} from './ethics-portfolio.js';
import {episodeAction} from './episodes.js';
import {saveFlashcardBatch} from './flashcard-batch.js';
import {readingWordContext} from './reading-word-context.js';
import {cardMediaAction} from './card-media.js';
import {readFlashcardDeck} from './flashcard-read.js';
import { stoneAction } from './stone.js';
import { selfProfile, canReadProfile, projectProfile } from './profiles.js';
import { presentationFileAction, ownsPlannerPresentation } from './presentation-files.js';
import { textAssignmentAvailable } from './text-schedule.js';
import { Client, Databases, ID, Query, Users, Storage, Tokens } from 'node-appwrite';
import { createHash } from 'node:crypto';
import { validateObservations } from './copywork.js';
import { planningAction, slotAgenda } from './planning.js';
import { importLegacyWord } from './document-import.js';
import { readingImageAction } from './reading-images.js';
import { originalPdfAction, authorizeTextMutation, readEditableParagraphs } from './original-pdf.js';
import { handleTqe } from './tqe.js';
import { publicSharingAction } from './public-reading.js';
import { readingDiscussionAction } from './reading-discussion.js';

const studentCollections = new Set(['quiz_attempts', 'writing_submissions', 'peer_reviews', 'discussion_questions', 'discussion_answers', 'question_votes', 'text_annotations', 'text_discussion_posts', 'text_discussion_votes']);
const substitutePostCollections = new Set(['discussion_questions', 'discussion_answers', 'text_annotations', 'text_discussion_posts']);
const teacherCollections = new Set(['class_sessions','classes', 'deck_assignments', 'quizzes', 'quiz_assignments', 'quiz_questions', 'writing_prompts', 'writing_prompt_assignments', 'texts', 'text_assignments', 'text_paragraphs']);
const clean = document => { const output = { ...document }; for (const key of Object.keys(output)) if (key.startsWith('$')) delete output[key]; output.$id = document.$id; return output; };
const membershipId = (classId, userId) => `member_${createHash('sha256').update(`${classId}:${userId}`).digest('hex').slice(0, 29)}`;
const stableId = (prefix, value) => `${prefix}_${createHash('sha256').update(value).digest('hex').slice(0, 30-prefix.length)}`;
const nicknameTokens = value => String(value || '').normalize('NFKD').toLowerCase().replace(/[013457@$!]/g, character => ({ '0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','@':'a','$':'s','!':'i' }[character] || character)).split(/[^a-z]+/).filter(Boolean);
const nicknameError = value => {
  const nickname = String(value || '').trim().replace(/\s+/g, ' ');
  if (nickname.length < 2 || nickname.length > 24) return 'Use between 2 and 24 characters';
  if (!/^[\p{L}\p{N} ._'’-]+$/u.test(nickname)) return 'Nickname contains unsupported characters';
  const tokens = nicknameTokens(nickname), compact = tokens.join('');
  const exact = new Set(['porn','sex','dick','penis','vagina','whore','slut','retard','nazi','hitler','kkk','teacher','admin','administrator']);
  const strong = ['fuck','shit','bitch','cunt','nigger','nigga','faggot','asshole','pornhub'];
  if (tokens.some(token=>exact.has(token)) || strong.some(term=>compact.includes(term))) return 'Please choose a school-appropriate nickname';
  return null;
};
const ensureSingleMembership = async (db, databaseId, classId, memberUserId, role, expiresAt = null) => {
  const existing = await db.listDocuments(databaseId, 'class_members', [Query.equal('classId', classId), Query.equal('userId', memberUserId), Query.limit(500)]);
  if (existing.total) {
    const keep = existing.documents[0];
    for (const duplicate of existing.documents.slice(1)) await db.deleteDocument(databaseId, 'class_members', duplicate.$id);
    if (keep.role !== role || keep.expiresAt !== expiresAt) return db.updateDocument(databaseId, 'class_members', keep.$id, { role, expiresAt });
    return keep;
  }
  const data = { classId, userId: memberUserId, role, joinedAt: new Date().toISOString(), expiresAt };
  const id = membershipId(classId, memberUserId);
  try { return await db.createDocument(databaseId, 'class_members', id, data); }
  catch { return db.getDocument(databaseId, 'class_members', id); }
};
const deleteQuizCascade = async (db, databaseId, quizId) => {
  for (const collectionId of ['quiz_assignments', 'quiz_questions', 'quiz_attempts']) {
    const result = await db.listDocuments(databaseId, collectionId, [Query.equal('quizId', quizId), Query.limit(5000)]);
    for (const document of result.documents) await db.deleteDocument(databaseId, collectionId, document.$id);
  }
  await db.deleteDocument(databaseId, 'quizzes', quizId);
};
const quizAttemptLimit = quiz => quiz.allowedAttempts === 2 ? 2 : 1;
const normalizeQuizAnswer = value => String(value ?? '').trim().toLowerCase();
const quizIsAssignedToMember = async (db, databaseId, quizId, memberClassIds) => {
  const assignments = await db.listDocuments(databaseId, 'quiz_assignments', [Query.equal('quizId', quizId), Query.limit(500)]);
  return assignments.documents.some(row => memberClassIds.has(row.classId) && textAssignmentAvailable(row));
};
const questionVoteWeight = vote => Math.max(1, Number(vote?.weight) || 1);
const normalizeSourceLink = data => {
  const sourceTitle = String(data.sourceTitle || '').trim().slice(0, 255);
  const sourceUrl = String(data.sourceUrl || '').trim().slice(0, 2048);
  if (!sourceTitle && !sourceUrl) return { sourceTitle: '', sourceUrl: '' };
  if (!sourceTitle || !sourceUrl) throw new Error('A source link needs both a title and a URL');
  let parsed;
  try { parsed = new URL(sourceUrl); } catch { throw new Error('Enter a valid source URL'); }
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Source links must use http or https');
  return { sourceTitle, sourceUrl: parsed.toString() };
};
const questionVoteTotals = votes => {
  const totals = new Map();
  for (const vote of votes) totals.set(vote.questionId, (totals.get(vote.questionId) || 0) + questionVoteWeight(vote));
  return totals;
};
const updateQuestionVoteTotal = async (db, databaseId, questionId) => {
  const result = await db.listDocuments(databaseId, 'question_votes', [Query.equal('questionId', questionId), Query.limit(5000)]);
  const voteCount = result.documents.reduce((sum, vote) => sum + questionVoteWeight(vote), 0);
  await db.updateDocument(databaseId, 'discussion_questions', questionId, { voteCount });
  return voteCount;
};

const TEXT_SUPPORT_PROMPT_VERSION = '2026-08-26-v1';
const textVersionId = (textId, level) => `tv_${createHash('sha256').update(`${textId}:${level}`).digest('hex').slice(0, 30)}`;
const textVersionParagraphId = (versionId, paragraphId) => `tvp_${createHash('sha256').update(`${versionId}:${paragraphId}`).digest('hex').slice(0, 28)}`;
const parseAiJson = value => {
  const text = String(value || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  return JSON.parse(text);
};
const paragraphBatches = paragraphs => {
  const batches = []; let current = [], size = 0;
  for (const paragraph of paragraphs) {
    const nextSize = String(paragraph.content || '').length + 100;
    if (current.length && size + nextSize > 12000) { batches.push(current); current = []; size = 0; }
    current.push(paragraph); size += nextSize;
  }
  if (current.length) batches.push(current);
  return batches;
};
async function adaptTextParagraphs(paragraphs, level, aiArgs, ownerId) {
  const guidance = level === 'highly_supported'
    ? 'Use very clear, direct English, mostly short sentences, and explicitly identify pronoun referents and implied relationships. Keep essential academic or literary terms and briefly explain them in context.'
    : 'Use clearer sentence structure and moderately simpler English while retaining the original detail, tone, sequence, and important academic or literary vocabulary.';
  const output = [];
  for (const batch of paragraphBatches(paragraphs)) {
    const content=await paidCompletion(aiArgs,{ownerId,messages:[{ role: 'system', content: `You adapt grade-level classroom readings for multilingual secondary students. ${guidance} Preserve every fact, name, event, argument, theme, and paragraph boundary. Do not summarize, censor, add facts, add headings, or answer questions about the text. For literary writing, preserve meaningful imagery and explain difficult meaning through clearer wording rather than deleting it. Return only JSON: {"paragraphs":[{"id":"the supplied id","content":"adapted paragraph"}]}. Return exactly one item for every supplied paragraph in the same order.` },{role:'user',content:JSON.stringify({paragraphs:batch.map(row=>({id:row.$id,content:row.content}))})}]});
    const result=parseAiJson(content);
    if (!Array.isArray(result.paragraphs) || result.paragraphs.length !== batch.length) throw new Error('AI returned an incomplete text version');
    const byId = new Map(result.paragraphs.map(row => [String(row.id), String(row.content || '').trim()]));
    for (const paragraph of batch) {
      const content = byId.get(paragraph.$id);
      if (!content) throw new Error('AI omitted a paragraph');
      output.push({ originalParagraphId: paragraph.$id, sortOrder: paragraph.sortOrder, content });
    }
  }
  return output;
}

export default async ({ req, res, error }) => {
  try {
    if(req.headers['x-appwrite-trigger']==='schedule'){
      const scheduledClient=new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_FUNCTION_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY);
      await expireStudioHistory(new Databases(scheduledClient),process.env.APPWRITE_DATABASE_ID||'main').catch(()=>error('Writing Studio retention pass failed'));
      return res.json(await runEnglishCornerSchedule({db:new Databases(scheduledClient),databaseId:process.env.APPWRITE_DATABASE_ID||'main',storage:new Storage(scheduledClient)}));
    }
    const userId = req.headers['x-appwrite-user-id'];
    if (!userId) return res.json({ error: 'Authentication required' }, 401);
    const body = JSON.parse(req.bodyText || '{}');
    const client = new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_FUNCTION_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY);
    const db = new Databases(client), users = new Users(client), databaseId = process.env.APPWRITE_DATABASE_ID || 'main';
    if (body.action === 'selfProfile') return res.json({ profile: await selfProfile({ db, users, databaseId, userId }) });
    const accountProfile = await db.getDocument(databaseId, 'users', userId);
    if(body.action==='readWorkshopAccess'){try{return res.json(await workshopAccess({db,databaseId,userId,profile:accountProfile}));}catch(e){return res.json({error:e.message},e.code||500);}}
    let workshop;try{workshop=await workshopRequestContext({body,profile:accountProfile,userId,db,databaseId});}catch(e){return res.json({error:e.message},e.code||500);}
    const profile=workshop.profile;
    if(['listCardSources','saveCardSource'].includes(body.action)){try{return res.json(await generatedSourceAction({db,databaseId,body,userId,profile}));}catch(e){return res.json({error:e.message},e.code>=400&&e.code<500?e.code:400);}}
    if(body.action==='scopedData'){try{return res.json(await scopedDataAction({body,profile,userId,db,databaseId}));}catch(e){return res.json({error:e.message},e.code||500);}}
    if(['readGeneralPlanner','saveGeneralPlanner','readGeneralPlannerHistory','publishGeneralLesson','readGeneralPlannerMaterials'].includes(body.action)){try{return res.json(await generalPlannerAction({body,profile,userId,db,databaseId,storage:new Storage(client)}));}catch(e){return res.json({error:e.message},e.code||500);}}
    if(BILLING_ACTIONS.includes(body.action)){try{return res.json(await aiBillingAction({body,profile,userId,db,databaseId}));}catch(e){return res.json({error:e.message},e.code||500);}}
    if(body.action==='readImageModels'){if(!['teacher','admin'].includes(profile.role))return res.json({error:'Teacher account required'},403);return res.json(await imageCatalog({body,profile,userId,db,databaseId}));}
    if(['generateCharacterRecipes','readEpisodeAuthoring','savePersonalCharacter','generateEpisodeDraft','chatEpisode','generateEpisodeBackground','readEpisodeBackground'].includes(body.action)){try{return res.json(await episodeAuthoringAction({body,profile,userId,db,databaseId}));}catch(e){return res.json({error:e.message},e.code||500);}}
    if(['generateTeacherAI','reconcileAIUsage','readAIAllowance','manageAIAllowance','listAIAllowances'].includes(body.action)){try{return res.json(await teacherAIAction({body,profile,userId,db,databaseId}));}catch(e){return res.json({error:e.message},e.code||500);}}
    if(['readTeachingDefaults','saveTeachingDefaults'].includes(body.action))return res.json(await teachingDefaultsAction({body,profile,userId,db,databaseId}));
    if(['listPrivateVocabulary','savePrivateVocabulary'].includes(body.action))return res.json(await vocabularyAction({body,profile,userId,db,databaseId}));
    if(['redeemTeacherInvitation','readTeacherPreferences','saveTeacherPreferences','manageTeacherInvitation','readTeacherInvitation'].includes(body.action)) {try{return res.json(await teacherWorkspaceAction({body,profile,userId,db,databaseId}));}catch(e){return res.json({error:e.message},e.code||500);}}
    if(['readFamilyContacts','saveFamilyContacts'].includes(body.action))return res.json({error:'The family contact form has been retired.'},410);
    if (body.action === 'gradingChanges') return res.json(await gradingChanges({body,profile,userId,db,databaseId}));
    if (['usageSummary','teacherData'].includes(body.action)) {
      try { return res.json(await usageSummary({body,profile,userId,db,databaseId,storage:new Storage(client)})); }
      catch (cause) { if ([400,403,404].includes(cause.code)) return res.json({error:cause.message},cause.code); throw cause; }
    }
    if (body.action === 'readUserProfile') {
      if (!await canReadProfile({ db, databaseId, userId, profile, targetId: body.userId })) return res.json({ error: 'Profile unavailable' }, 403);
      return res.json({ profile: projectProfile(await db.getDocument(databaseId, 'users', body.userId)) });
    }
    if(['readTextPublicSharing','setTextPublicSharing'].includes(body.action)) {
      try{return res.json(await publicSharingAction({body,profile,userId,db,databaseId}));}
      catch{return res.json({error:'Only the text owner can manage public sharing'},403);}
    }
    if(['readEpisodePublicSharing','setEpisodePublicSharing'].includes(body.action)){try{return res.json(await episodeSharingAction({body,profile,userId,db,databaseId}));}catch(cause){return res.json({error:cause.message},[400,403,404].includes(cause.code)?cause.code:500);}}
    if (body.action === 'importLegacyWord') return res.json(await importLegacyWord(profile, body.data));
    const memberships = {documents:(await allRows(db,databaseId,'class_members',[Query.equal('userId',userId)])).filter(m=>!workshop.learner||(m.classId===WORKSHOP_CLASS_ID&&m.role==='student'&&(!m.expiresAt||Date.parse(m.expiresAt)>Date.now())))};
    const nowTime = Date.now();
    const memberClassIds = new Set(memberships.documents.filter(row => row.role !== 'substitute' || (row.expiresAt && new Date(row.expiresAt).getTime() > nowTime)).map(row => row.classId));
    if(['readingWordContexts','saveReadingContext','saveVocabularyEdit'].includes(body.action)){
      if(workshop.learner)return res.json({error:'Personal learning account required.'},403);
      try{return res.json(await readingWordContext({db,databaseId,body,userId,profile,memberClassIds:new Set(memberships.documents.filter(m=>!m.expiresAt||Date.parse(m.expiresAt)>nowTime).map(m=>m.classId))}));}
      catch(e){return res.json({error:e.message},[403,404,409].includes(e.code)?e.code:400);}
    }
    if(['uploadCardMedia','readCardMedia'].includes(body.action)){try{return res.json(await cardMediaAction({body,userId,profile,memberClassIds,db,databaseId,storage:new Storage(client),tokens:new Tokens(client),endpoint:process.env.APPWRITE_ENDPOINT,projectId:process.env.APPWRITE_FUNCTION_PROJECT_ID}));}catch(e){return res.json({error:e.message},[403,404].includes(e.code)?e.code:400);}}
    if(POLL_ACTIONS.includes(body.action)){try{return res.json(await classPollAction({body,profile,userId,memberClassIds:new Set(memberships.documents.filter(m=>m.role==='student'&&(!m.expiresAt||Date.parse(m.expiresAt)>nowTime)).map(m=>m.classId)),db,databaseId}));}catch(e){return res.json({error:e.message},[400,403,404,409].includes(e.code)?e.code:500);}}
    if(STUDIO_ACTIONS.includes(body.action)){
      const students = new Set(memberships.documents.filter(m=>m.role==='student'&&(!m.expiresAt||Date.parse(m.expiresAt)>nowTime)).map(m=>m.classId));
      try{return res.json(await studioAction({body,profile,userId,memberClassIds:students,db,databaseId}));}
      catch(e){return res.json({error:e.message},e.code||500);}
    }
    if(FAITHFUL_ACTIONS.includes(body.action)){try{return res.json(await faithfulAction({body,profile,userId,memberClassIds:new Set(memberships.documents.filter(m=>m.role==='student'&&(!m.expiresAt||Date.parse(m.expiresAt)>nowTime)).map(m=>m.classId)),db,databaseId}));}catch(e){return res.json({error:e.message},e.code||500);}}
    if(body.action==='ethicsPresentationSuggestions'){try{return res.json(await ethicsPresentationAction({body,profile,userId,memberClassIds:new Set(memberships.documents.filter(m=>m.role==='student'&&(!m.expiresAt||Date.parse(m.expiresAt)>nowTime)).map(m=>m.classId)),db,databaseId}));}catch(e){return res.json({error:e.message},e.code||500);}}
    if(QFT_ACTIONS.includes(body.action)){try{return res.json(await qftAction({body,profile,userId,memberClassIds:new Set(memberships.documents.filter(m=>m.role==='student'&&(!m.expiresAt||Date.parse(m.expiresAt)>nowTime)).map(m=>m.classId)),db,databaseId,tokens:new Tokens(client),endpoint:process.env.APPWRITE_ENDPOINT,projectId:process.env.APPWRITE_FUNCTION_PROJECT_ID}));}catch(e){return res.json({error:e.message},e.code||500);}}
    if(TEXT_ACTIONS.includes(body.action)){try{return res.json(await textAuthoringAction({body,profile,userId,db,databaseId,storage:new Storage(client),tokens:new Tokens(client),endpoint:process.env.APPWRITE_ENDPOINT,projectId:process.env.APPWRITE_FUNCTION_PROJECT_ID}));}catch(e){return res.json({error:e.message},e.code||500);}}
    if(['lessonBuilderLibrary','lessonReadBuilderDraft','lessonSaveBuilderDraft','lessonChat','lessonGenerate','lessonRefineStage','lessonEditPage','lessonPreview','lessonAssign','lessonUploadImage','lessonReadImage'].includes(body.action)){try{return res.json(await lessonAuthoringAction({body,profile,userId,db,databaseId,storage:new Storage(client),tokens:new Tokens(client),endpoint:process.env.APPWRITE_ENDPOINT,projectId:process.env.APPWRITE_FUNCTION_PROJECT_ID}));}catch(e){return res.json({error:e.message},e.code||500);}}
    if(GYM_ACTIONS.includes(body.action)){try{return res.json(await gymAction({body,profile,userId,memberClassIds:new Set(memberships.documents.filter(m=>m.role==='student'&&(!m.expiresAt||Date.parse(m.expiresAt)>nowTime)).map(m=>m.classId)),db,databaseId}));}catch(e){return res.json({error:e.message},e.code||500);}}
    if(['lessonLibrary','lessonEditAssigned','lessonRead','lessonAnswer','lessonDraft','lessonSubmit','lessonComplete','lessonRoster','lessonReview'].includes(body.action)){try{return res.json(await lessonAction({body,profile,userId,memberClassIds:new Set(memberships.documents.filter(m=>m.role==='student'&&(!m.expiresAt||Date.parse(m.expiresAt)>nowTime)).map(m=>m.classId)),db,databaseId,tokens:new Tokens(client),endpoint:process.env.APPWRITE_ENDPOINT,projectId:process.env.APPWRITE_FUNCTION_PROJECT_ID}));}catch(e){return res.json({error:e.message},e.code||500);}}
    if(['readRhetoricalSituation','saveRhetoricalSituation'].includes(body.action)) {
      const validMembers=new Set(memberships.documents.filter(row=>row.role==='student'&&(!row.expiresAt||Date.parse(row.expiresAt)>nowTime)).map(row=>row.classId));
      try{return res.json(await rhetoricalSituationAction({body,profile,userId,memberClassIds:validMembers,db,databaseId}));}
      catch(e){return res.json({error:e.message},e.code||500);}
    }
    if(ENGLISH_CORNER_ACTIONS.includes(body.action)){try{return res.json(await englishCornerAction({body,profile,userId,db,databaseId,storage:new Storage(client)}));}catch(e){return res.json({error:e.message},[400,403,404,409].includes(e.code)?e.code:500);}}
    if(body.action==='readPrivateAnimatedPreview'){try{return res.json(await privateAnimatedPreviewAction({body,userId,db,databaseId,storage:new Storage(client),tokens:new Tokens(client),endpoint:process.env.APPWRITE_ENDPOINT,projectId:process.env.APPWRITE_FUNCTION_PROJECT_ID}));}catch(e){return res.json({error:e.message},e.code||500);}}
    if(body.action==='readPrivateEpisode'){try{return res.json(await privateEpisodeAction({body,profile,userId,memberClassIds:new Set(memberships.documents.filter(r=>r.role==='student').map(r=>r.classId)),db,databaseId,storage:new Storage(client)}));}catch(e){return res.json({error:e.message},e.code||500);}}
    if(['animatedExampleMedia','animatedLibrary','animatedSaveDraft','animatedReadDraft','animatedPublish','animatedAssign','animatedArchiveAssignment','animatedSetNotebookAssignment','animatedRead','animatedSaveAttempt'].includes(body.action)){const validMembers=new Set(memberships.documents.filter(r=>r.role==='student'&&(!r.expiresAt||Date.parse(r.expiresAt)>nowTime)).map(r=>r.classId));try{return res.json(await animatedEpisodeAction({body,profile,userId,memberClassIds:validMembers,db,databaseId,storage:new Storage(client),tokens:new Tokens(client),endpoint:process.env.APPWRITE_ENDPOINT,projectId:process.env.APPWRITE_FUNCTION_PROJECT_ID}));}catch(cause){if([400,403,404,409].includes(cause.code))return res.json({error:cause.message},cause.code);throw cause;}}
    if(['readTextTranslation','generateTextTranslation','reportTextTranslation'].includes(body.action)){try{return res.json(await textTranslationAction({body,db,databaseId,profile,userId,memberClassIds:new Set(memberships.documents.filter(m=>!m.expiresAt||Date.parse(m.expiresAt)>nowTime).map(m=>m.classId))}));}catch(cause){return res.json({error:cause.message},cause.code||400);}}
    if(body.action==='saveFlashcardBatch'){if(!['student','teacher','admin'].includes(profile.role))return res.json({error:'Practice saving requires a student or teacher account'},403);return res.json(await saveFlashcardBatch({body,userId,memberClassIds,db,databaseId}));}
    if(body.action==='readFlashcardCatalog'){try{return res.json(await readFlashcardCatalog({body,profile,userId,memberClassIds:new Set(memberships.documents.filter(m=>!m.expiresAt||Date.parse(m.expiresAt)>Date.now()).map(m=>m.classId)),db,databaseId,includeOwned:!workshop.learner}));}catch(cause){if(cause.code===403)return res.json({error:cause.message},403);throw cause;}}
    if(body.action==='readFlashcardDeck'){try{return res.json(await readFlashcardDeck({body,userId,memberClassIds,db,databaseId}));}catch(cause){if(cause.code===403)return res.json({error:cause.message},403);throw cause;}}
    if (['readEpisodeText','saveEpisodeText'].includes(body.action)) {
      try { const validMembers=new Set(memberships.documents.filter(row=>row.role==='student'&&(!row.expiresAt||Date.parse(row.expiresAt)>nowTime)).map(row=>row.classId)); return res.json(await episodeTextAction({body,profile,userId,memberClassIds:validMembers,db,databaseId})); }
      catch(cause) { return res.json({error:cause.message},cause.code||500); }
    }
    if (['readEpisodes','saveEpisode','episodeAI','episodeBoard','episodeWriting','readJournalReflection','saveJournalReflection'].includes(body.action)) {
      try { const episodeMemberships=new Set(memberships.documents.filter(row=>row.role==='student'&&(!row.expiresAt||Date.parse(row.expiresAt)>nowTime)).map(row=>row.classId)); return res.json(await episodeAction({body,profile,userId,memberClassIds:episodeMemberships,db,databaseId})); }
      catch (cause) { return res.json({error:cause.message},cause.code||500); }
    }
    if (['readEthicsPortfolio','saveEthicsPortfolio','setEthicsPortfolioStage'].includes(body.action)) {
      try { const validMembers=new Set(memberships.documents.filter(row=>row.role==='student'&&(!row.expiresAt||Date.parse(row.expiresAt)>nowTime)).map(row=>row.classId)); return res.json(await ethicsPortfolioAction({body,profile,userId,memberClassIds:validMembers,db,databaseId})); }
      catch(cause) { return res.json({error:cause.message},cause.code||500); }
    }
    if (['readStone','saveStone'].includes(body.action)) {
      try { return res.json(await stoneAction({body,profile,userId,memberClassIds,db,databaseId})); }
      catch(cause) { if([400,403,409].includes(cause.code)) return res.json({error:cause.message},cause.code); throw cause; }
    }
    if (body.action === 'saveTqe' || ['flagTextAnnotation','moderateTextAnnotation','setAnnotationMode'].includes(body.action) || (body.action === 'mutate' && body.collection === 'text_annotations')) {
      return res.json({ error: 'Legacy annotations and TQE are read-only. Your existing work is preserved; use Discussions → Texts for new contributions.' }, 403);
    }
    if (['exportWritingResponses','setWritingDiscussionSettings','startReadingQuestionVoting','endReadingQuestionVoting','chooseReadingQuestionVote','saveReadingQuestionDraft','deleteReadingQuestionDraft','publishReadingQuestions','withdrawReadingQuestion','previewReadingAssignments','publishReadingAssignments','setReadingRequirements','setReadingDiscussionIdentity','listReadingDiscussions','listMyReadingResponses','readReadingDiscussion','postReadingDiscussion','editReadingDiscussion','voteReadingDiscussion','nominateReadingDiscussion','reportReadingDiscussion','moderateReadingDiscussion'].includes(body.action)) {
      try { return res.json(await readingDiscussionAction({ body, profile, userId, memberClassIds, db, databaseId })); }
      catch (cause) { if([403,409].includes(cause.code))return res.json({error:cause.message},cause.code);throw cause; }
    }
    if (PEER_WORK_ACTIONS.includes(body.action)) {
      try { const studentClasses=new Set(memberships.documents.filter(row=>row.role==='student'&&(!row.expiresAt||Date.parse(row.expiresAt)>nowTime)).map(row=>row.classId)); return res.json(await peerWorkAction({body,profile,userId,memberClassIds:studentClasses,db,databaseId,storage:new Storage(client),tokens:new Tokens(client),endpoint:process.env.APPWRITE_ENDPOINT,projectId:process.env.APPWRITE_FUNCTION_PROJECT_ID})); }
      catch(cause) { return res.json({error:cause.message},cause.code||500); }
    }
    if (['uploadPresentationFile','downloadPresentationFile','uploadPlannerPresentation'].includes(body.action)) return res.json(await presentationFileAction({body,profile,userId,memberClassIds,db,databaseId,storage:new Storage(client),tokens:new Tokens(client),endpoint:process.env.APPWRITE_ENDPOINT,projectId:process.env.APPWRITE_FUNCTION_PROJECT_ID}));
    if (['importReadingImage','readReadingImage'].includes(body.action)) return res.json(await readingImageAction({body,profile,userId,memberClassIds,db,databaseId,storage:new Storage(client),tokens:new Tokens(client),endpoint:process.env.APPWRITE_ENDPOINT,projectId:process.env.APPWRITE_FUNCTION_PROJECT_ID}));
    if (['uploadOriginalPdf', 'readOriginalPdf'].includes(body.action)) return res.json(await originalPdfAction({ body, profile, userId, memberClassIds, db, databaseId, storage: new Storage(client), tokens: new Tokens(client), endpoint: process.env.APPWRITE_ENDPOINT, projectId: process.env.APPWRITE_FUNCTION_PROJECT_ID }));
    if (['readPlanningUnits','savePlanningUnit','readPlanningMaterials','consolidatePlanningDecks'].includes(body.action)) {
      return res.json(await planningAction({body,profile,userId,memberClassIds,db,databaseId}));
    }

    if (body.action === 'importRosterStudent') {
      const cls = await db.getDocument(databaseId, 'classes', body.classId);
      if (profile.role !== 'teacher' || cls.teacherId !== userId) return res.json({ error: 'Not the class owner' }, 403);
      const email = String(body.email || '').trim().toLowerCase();
      const matches = await users.list({ queries: [Query.equal('email', email), Query.limit(1)] });
      let target = matches.users[0];
      const existed = Boolean(target);
      if (target && !await canReadProfile({ db, databaseId, userId, profile, targetId: target.$id })) {
        return res.json({ error: 'Account cannot be imported. Ask the student to join with the class code.' }, 403);
      }
      if (!target) target = await users.create({ userId: ID.unique(), email, password: String(body.password || ''), name: String(body.name || '').trim() });
      const student = await selfProfile({ db, users, databaseId, userId: target.$id });
      if (student.role !== 'student') return res.json({ error: 'Only student accounts can be imported' }, 403);
      const membership = await ensureSingleMembership(db, databaseId, cls.$id, target.$id, 'student');
      return res.json({ student, membership: clean(membership), existed });
    }

    if (body.action === 'listManagedUsers') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const classes=await allRows(db,databaseId,'classes',[Query.equal('teacherId',userId)]);
      const owned=new Map(classes.map(row=>[row.$id,row.name===row.courseName?row.name:`${row.courseName} · ${row.name}`]));
      const members=(await Promise.all(classes.map(cls=>allRows(db,databaseId,'class_members',[Query.equal('classId',cls.$id)])))).flat();
      const rows=[];
      for(const id of new Set(members.map(row=>row.userId))){
        const row=await db.getDocument(databaseId,'users',id);if(!['student','parent'].includes(row.role))continue;
        let account;try{account=await users.get({userId:id});}catch(e){if(e.code!==404)throw e;}
        rows.push({$id:row.$id,name:row.name,email:row.email,role:row.role,classNames:[...new Set(members.filter(m=>m.userId===id).map(m=>owned.get(m.classId)))],hasLogin:Boolean(account),verified:Boolean(account?.emailVerification)});
      }
      rows.sort((a,b)=>a.name.localeCompare(b.name));
      return res.json({ users: rows });
    }

    if (body.action === 'updateManagedUserRole') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const target=await db.getDocument(databaseId,'users',body.targetUserId),role=body.role;
      if(!['student','parent'].includes(target.role)||!['student','parent'].includes(role))return res.json({error:'That role cannot be changed here'},403);
      const targetMemberships=await allRows(db,databaseId,'class_members',[Query.equal('userId',target.$id)]),owned=await allRows(db,databaseId,'classes',[Query.equal('teacherId',userId)]),ownedIds=new Set(owned.map(row=>row.$id));
      if(!targetMemberships.length||targetMemberships.some(row=>!ownedIds.has(row.classId)))return res.json({error:'This account belongs to a class you do not manage'},403);
      for(const member of targetMemberships)await db.updateDocument(databaseId,'class_members',member.$id,{role});
      const updated=await db.updateDocument(databaseId,'users',target.$id,{role});return res.json({user:clean(updated)});
    }

    if (body.action === 'resetManagedUserAccount') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const target=await db.getDocument(databaseId,'users',body.targetUserId);if(!['student','parent'].includes(target.role))return res.json({error:'Teacher accounts cannot be reset here'},403);
      const checks=[['card_reviews','userId'],['flashcard_review_events','userId'],['flashcard_study_sessions','userId'],['student_card_state','userId'],['student_deck_notes','userId'],['quiz_attempts','userId'],['writing_submissions','authorId'],['peer_reviews','reviewerId'],['presentation_peer_reviews','reviewerId'],['presentation_peer_reviews','presenterId'],['peer_review_work','studentId'],['discussion_questions','authorId'],['discussion_answers','authorId'],['question_votes','userId'],['text_annotations','authorId'],['text_discussion_posts','authorId'],['text_discussion_votes','userId'],['copywork_entries','userId'],['nickname_reports','reporterId'],['nickname_reports','targetUserId']];
      for(const [collection,field] of checks){const result=await db.listDocuments(databaseId,collection,[Query.equal(field,target.$id),Query.limit(1)]);if(result.total)return res.json({error:'This account has student work. Change its role instead of resetting it.'},409);}
      const targetMemberships=await allRows(db,databaseId,'class_members',[Query.equal('userId',target.$id)]),owned=await allRows(db,databaseId,'classes',[Query.equal('teacherId',userId)]),ownedIds=new Set(owned.map(row=>row.$id));if(!targetMemberships.length||targetMemberships.some(row=>!ownedIds.has(row.classId)))return res.json({error:'This account belongs to a class you do not manage'},403);
      await users.delete({userId:target.$id});
      for(const member of targetMemberships)await db.deleteDocument(databaseId,'class_members',member.$id);
      await db.deleteDocument(databaseId,'users',target.$id);
      return res.json({deleted:true});
    }

    if (body.action === 'readCopywork') {
      if (profile.role !== 'student') return res.json({ error: 'Student role required' }, 403);
      const result = await db.listDocuments(databaseId, 'copywork_entries', [Query.equal('userId', userId), Query.orderDesc('createdAt'), Query.limit(500)]);
      return res.json({ entries: result.documents.map(clean) });
    }

    if (body.action === 'addCopywork') {
      if (profile.role !== 'student') return res.json({ error: 'Student role required' }, 403);
      const content = String(body.content || '').trim(), sourceTitle = String(body.sourceTitle || '').trim(), sourceUrl = String(body.sourceUrl || '').trim();
      if (!content || content.length > 50000) return res.json({ error: 'Copywork must be between 1 and 50,000 characters' }, 400);
      if (sourceTitle.length > 500 || sourceUrl.length > 2000 || (sourceUrl && !/^https?:\/\//i.test(sourceUrl))) return res.json({ error: 'The source details are invalid' }, 400);
      let observations;
      try { observations = validateObservations(body.observations); }
      catch (error) { return res.json({ error: error.message }, 400); }
      const now = new Date().toISOString();
      const entry = await db.createDocument(databaseId, 'copywork_entries', ID.unique(), { userId, content, sourceTitle, sourceUrl, observations, createdAt: now, updatedAt: now });
      return res.json({ entry: clean(entry) });
    }

    if (body.action === 'deleteCopywork') {
      if (profile.role !== 'student') return res.json({ error: 'Student role required' }, 403);
      const entry = await db.getDocument(databaseId, 'copywork_entries', body.entryId);
      if (entry.userId !== userId) return res.json({ error: 'Not your copywork' }, 403);
      await db.deleteDocument(databaseId, 'copywork_entries', entry.$id);
      return res.json({ deleted: true });
    }

    if (body.action === 'readPlanner') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const [sourceResult, planResult] = await Promise.all([
        db.listDocuments(databaseId, 'planner_sources', [Query.equal('teacherId', userId), Query.orderDesc('createdAt'), Query.limit(100)]),
        db.listDocuments(databaseId, 'weekly_plans', [Query.equal('teacherId', userId), Query.orderAsc('weekStart'), Query.limit(500)]),
      ]);
      return res.json({ sources: sourceResult.documents.map(clean), plans: planResult.documents.map(clean) });
    }

    if (body.action === 'importPlannerSource') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const sourceText = String(body.sourceText || ''), parsedJson = String(body.parsedJson || ''), mappingJson = String(body.mappingJson || '{}');
      if (sourceText.length < 100 || sourceText.length > 900000) return res.json({ error: 'Planner source size is invalid' }, 400);
      let parsed, mapping;
      try { parsed = JSON.parse(parsedJson); mapping = JSON.parse(mappingJson); } catch { return res.json({ error: 'Planner source data is invalid' }, 400); }
      if (!Array.isArray(parsed.weeks) || !parsed.weeks.length || parsed.weeks.length > 60) return res.json({ error: 'Planner source contains no usable weeks' }, 400);
      const ownedClasses = await db.listDocuments(databaseId, 'classes', [Query.equal('teacherId', userId), Query.limit(500)]), ownedIds = new Set(ownedClasses.documents.map(row => row.$id));
      if (Object.values(mapping).some(classId => classId && !ownedIds.has(classId))) return res.json({ error: 'A planner block is mapped to a class you do not own' }, 403);
      const existing = await db.listDocuments(databaseId, 'planner_sources', [Query.equal('teacherId', userId), Query.limit(100)]);
      for (const source of existing.documents.filter(row => row.active)) await db.updateDocument(databaseId, 'planner_sources', source.$id, { active: false });
      const now = new Date().toISOString(), source = await db.createDocument(databaseId, 'planner_sources', ID.unique(), { teacherId:userId, filename:String(body.filename||'PLANNER_SOURCE.txt').slice(0,255), schoolYear:String(body.schoolYear||'').slice(0,255), version:existing.total+1, sourceText, parsedJson, mappingJson, active:true, createdAt:now });
      return res.json({ source: clean(source) });
    }

    if (body.action === 'updatePlannerMapping') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const source = await db.getDocument(databaseId, 'planner_sources', body.sourceId);if(source.teacherId!==userId)return res.json({error:'Not your planner source'},403);
      const mapping=JSON.parse(String(body.mappingJson||'{}')),owned=await db.listDocuments(databaseId,'classes',[Query.equal('teacherId',userId),Query.limit(500)]),ids=new Set(owned.documents.map(row=>row.$id));
      if(Object.values(mapping).some(classId=>classId&&!ids.has(classId)))return res.json({error:'Invalid class mapping'},403);
      return res.json({source:clean(await db.updateDocument(databaseId,'planner_sources',source.$id,{mappingJson:JSON.stringify(mapping)}))});
    }

    if (body.action === 'saveWeeklyPlan') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const source=await db.getDocument(databaseId,'planner_sources',body.sourceId);if(source.teacherId!==userId)return res.json({error:'Not your planner source'},403);
      let planData;try{planData=JSON.parse(String(body.planJson||''));}catch{return res.json({error:'Weekly plan is invalid'},400);}if(!Array.isArray(planData.lessons)||planData.week?.key!==body.weekKey)return res.json({error:'Weekly plan does not match its source week'},400);
      const mapping=JSON.parse(source.mappingJson||'{}'),allowed=new Set(Object.values(mapping).filter(Boolean));if(planData.lessons.some(lesson=>lesson.classId&&!allowed.has(lesson.classId)))return res.json({error:'Lesson contains an invalid class mapping'},403);
      const now=new Date().toISOString(),payload={teacherId:userId,sourceId:source.$id,weekKey:String(body.weekKey).slice(0,255),weekStart:String(body.weekStart).slice(0,64),status:body.status==='ready'?'ready':'draft',planJson:JSON.stringify(planData),updatedAt:now};let plan;
      if(body.planId){const prior=await db.getDocument(databaseId,'weekly_plans',body.planId);if(prior.teacherId!==userId)return res.json({error:'Not your weekly plan'},403);plan=await db.updateDocument(databaseId,'weekly_plans',prior.$id,payload);}else{const prior=await db.listDocuments(databaseId,'weekly_plans',[Query.equal('teacherId',userId),Query.equal('weekKey',body.weekKey),Query.limit(1)]);plan=prior.total?await db.updateDocument(databaseId,'weekly_plans',prior.documents[0].$id,payload):await db.createDocument(databaseId,'weekly_plans',ID.unique(),{...payload,publishedJson:'',createdAt:now});}
      return res.json({plan:clean(plan)});
    }

    if (body.action === 'publishWeeklyPlan') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const plan=await db.getDocument(databaseId,'weekly_plans',body.planId);if(plan.teacherId!==userId)return res.json({error:'Not your weekly plan'},403);if(plan.status==='draft')return res.json({error:'Mark the week ready before publishing'},409);
      if(body.expectedUpdatedAt && body.expectedUpdatedAt!==plan.updatedAt)return res.json({error:'This plan changed on another device. Reload and review it before sharing.'},409);
      const data=JSON.parse(plan.planJson),source=await db.getDocument(databaseId,'planner_sources',plan.sourceId),mapping=JSON.parse(source.mappingJson||'{}'),owned=await db.listDocuments(databaseId,'classes',[Query.equal('teacherId',userId),Query.limit(500)]),ownedIds=new Set(owned.documents.map(row=>row.$id));let agendas=0,texts=0,presentations=0;const now=new Date().toISOString();
      for(const course of data.courses||[])for(const item of course.presentations||[])if(item.publish&&String(item.url||'').startsWith('presentation-file:')&&!ownsPlannerPresentation(userId,item.url))return res.json({error:'This attached PowerPoint does not belong to you. Upload it from the resource editor.'},403);
      for(const course of data.courses||[]){const classId=mapping[course.classCode];if(!classId||!ownedIds.has(classId))continue;const lessons=(data.lessons||[]).filter(lesson=>lesson.classCode===course.classCode);
        if(data.publishAgenda){const agendaId=stableId('pa',`${userId}:${plan.weekKey}:${classId}`),markdown=[`# Week of ${data.week.startDate}`,course.texts?.length?`## Texts\n${course.texts.filter(item=>item.publish).map(item=>`- ${item.title}${item.date?` — ${item.date}`:''}`).join('\n')}`:'',course.presentations?.some(item=>item.publish)?`## Presentations\n${course.presentations.filter(item=>item.publish).map(item=>`- ${item.title}`).join('\n')}`:'',`## Lessons\n${lessons.map(lesson=>lesson.slots?slotAgenda(lesson):`### ${lesson.date} · ${lesson.daytype}\n- **I do:** ${lesson.iDo}\n- **We do:** ${lesson.weDo}\n- **They do:** ${lesson.theyDo}\n- **Check:** ${lesson.check}${lesson.due?.length?`\n- **Due:** ${lesson.due.join(' · ')}`:''}${lesson.reminders?.length?`\n- **Remember:** ${lesson.reminders.join(' · ')}`:''}`).join('\n\n')}`].filter(Boolean).join('\n\n');const payload={classId,assignmentId:null,discussionType:'notes',textId:null,promptMarkdown:'',title:`Weekly agenda · ${plan.weekKey}`,sessionDate:data.week.startDate,status:'published',votesPerStudent:0,allowStackedVotes:false,notesMarkdown:markdown,publishedNotesMarkdown:markdown,publishedAt:now,updatedAt:now};try{await db.getDocument(databaseId,'class_sessions',agendaId);await db.updateDocument(databaseId,'class_sessions',agendaId,payload);}catch{await db.createDocument(databaseId,'class_sessions',agendaId,{...payload,createdAt:now});}agendas++;}
        for(const item of (course.presentations||[]).filter(item=>item.publish)){const id=stableId('pp',`${userId}:${plan.weekKey}:${classId}:${item.resourceId||item.title}`),payload={teacherId:userId,classId,title:String(item.title).slice(0,255),url:String(item.url||''),assignedAt:item.date||data.week.startDate,watchedAt:null};try{await db.getDocument(databaseId,'presentation_links',id);await db.updateDocument(databaseId,'presentation_links',id,payload);}catch{await db.createDocument(databaseId,'presentation_links',id,payload);}presentations++;}
        for(const item of (course.texts||[]).filter(item=>item.publish&&item.url)){const textId=stableId('pt',`${userId}:${plan.weekKey}:${item.resourceId||item.title}`),assignmentId=stableId('pta',`${textId}:${classId}`),textPayload={teacherId:userId,title:String(item.title).slice(0,255),author:'',source:'Weekly Planner',contentMode:'link',externalUrl:String(item.url),status:'published',updatedAt:now};try{await db.getDocument(databaseId,'texts',textId);await db.updateDocument(databaseId,'texts',textId,textPayload);}catch{await db.createDocument(databaseId,'texts',textId,{...textPayload,createdAt:now});}const assignmentPayload={textId,classId,assignedAt:item.date||data.week.startDate};try{await db.getDocument(databaseId,'text_assignments',assignmentId);await db.updateDocument(databaseId,'text_assignments',assignmentId,assignmentPayload);}catch{await db.createDocument(databaseId,'text_assignments',assignmentId,assignmentPayload);}texts++;}
      }
      const published={agendas,texts,presentations},updated=await db.updateDocument(databaseId,'weekly_plans',plan.$id,{status:'published',publishedJson:JSON.stringify(published),updatedAt:now});return res.json({plan:clean(updated),published});
    }

    if (body.action === 'updateNickname') {
      if (profile.role !== 'student') return res.json({ error: 'Only students can change nicknames' }, 403);
      const nickname = String(body.nickname || '').trim().replace(/\s+/g, ' '), invalid = nicknameError(nickname);
      if (invalid) return res.json({ error: invalid }, 400);
      if (profile.nicknameUpdatedAt && Date.now() - new Date(profile.nicknameUpdatedAt).getTime() < 24 * 60 * 60 * 1000) return res.json({ error: 'You can change your nickname once every 24 hours' }, 429);
      const updated = await db.updateDocument(databaseId, 'users', userId, { name: nickname, nicknameUpdatedAt: new Date().toISOString(), nicknameModerationStatus: 'visible' });
      return res.json({ profile: clean(updated) });
    }

    if (body.action === 'readClassNicknames') {
      const targetClass = await db.getDocument(databaseId, 'classes', body.classId);
      const owns = profile.role === 'teacher' && targetClass.teacherId === userId;
      if (!memberClassIds.has(body.classId) && !owns) return res.json({ error: 'Not enrolled' }, 403);
      const roster = await db.listDocuments(databaseId, 'class_members', [Query.equal('classId', body.classId), Query.equal('role', 'student'), Query.limit(500)]);
      const ids = [...new Set(roster.documents.map(row=>row.userId))];
      const users = ids.length ? await db.listDocuments(databaseId, 'users', [Query.equal('$id', ids), Query.limit(500)]) : { documents: [] };
      const nicknames = users.documents.map(row=>({userId:row.$id,nickname:row.name || 'Student'})).sort((a,b)=>a.nickname.localeCompare(b.nickname));
      let reports = [];
      if (owns) {
        const result = await db.listDocuments(databaseId, 'nickname_reports', [Query.equal('classId', body.classId), Query.equal('status', 'open'), Query.limit(500)]);
        const names = new Map(users.documents.map(row=>[row.$id,row.name || 'Student']));
        reports = result.documents.map(row=>({...clean(row),targetName:names.get(row.targetUserId)||row.nickname,reporterName:names.get(row.reporterId)||'Student'}));
      }
      return res.json({ nicknames, reports, isTeacher: owns });
    }

    if (body.action === 'reportNickname') {
      if (profile.role !== 'student' || !memberClassIds.has(body.classId)) return res.json({ error: 'Student class membership required' }, 403);
      if (body.targetUserId === userId) return res.json({ error: 'You cannot report your own nickname' }, 400);
      const targetMembership = await db.listDocuments(databaseId, 'class_members', [Query.equal('classId', body.classId), Query.equal('userId', body.targetUserId), Query.equal('role', 'student'), Query.limit(1)]);
      if (!targetMembership.total) return res.json({ error: 'That student is not in this class' }, 404);
      const reason = String(body.reason || '').trim().slice(0,500);
      if (reason.length < 3) return res.json({ error: 'Please briefly explain the concern' }, 400);
      const prior = await db.listDocuments(databaseId, 'nickname_reports', [Query.equal('classId', body.classId), Query.equal('reporterId', userId), Query.equal('targetUserId', body.targetUserId), Query.equal('status', 'open'), Query.limit(1)]);
      if (prior.total) return res.json({ ok: true });
      const target = await db.getDocument(databaseId, 'users', body.targetUserId);
      await db.createDocument(databaseId, 'nickname_reports', ID.unique(), { classId:body.classId,reporterId:userId,targetUserId:target.$id,nickname:target.name || 'Student',reason,status:'open',createdAt:new Date().toISOString() });
      return res.json({ ok: true });
    }

    if (body.action === 'moderateNicknameReport') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const report = await db.getDocument(databaseId, 'nickname_reports', body.reportId);
      const targetClass = await db.getDocument(databaseId, 'classes', report.classId);
      if (targetClass.teacherId !== userId) return res.json({ error: 'Not the class owner' }, 403);
      if (!['dismiss','reset'].includes(body.command)) return res.json({ error: 'Invalid moderation command' }, 400);
      const now = new Date().toISOString();
      if (body.command === 'reset') await db.updateDocument(databaseId, 'users', report.targetUserId, { name:`Student ${report.targetUserId.slice(-4).toUpperCase()}`,nicknameModerationStatus:'reset',nicknameUpdatedAt:now });
      await db.updateDocument(databaseId, 'nickname_reports', report.$id, { status:body.command==='reset'?'resolved':'dismissed',resolvedBy:userId,resolvedAt:now });
      return res.json({ ok: true });
    }

    if (body.action === 'joinClass') {
      const role = body.role === 'parent' ? 'parent' : body.role === 'substitute' ? 'substitute' : 'student';
      const targetClass = await db.getDocument(databaseId, 'classes', body.classId);
      if (profile.role !== role && !(role==='student'&&await canJoinWorkshop({profile,userId,cls:targetClass}))) return res.json({ error: `A ${profile.role} account cannot join as ${role}` }, 403);
      const validCode = role === 'parent'
        ? targetClass.parentCodeActive && targetClass.parentCode === body.joinCode
        : role === 'substitute'
          ? targetClass.substituteCodeActive && targetClass.substituteCode === body.joinCode && targetClass.substituteExpiresAt && new Date(targetClass.substituteExpiresAt).getTime() > Date.now()
        : targetClass.joinCodeActive && targetClass.joinCode === body.joinCode;
      if (!validCode || targetClass.status !== 'active') return res.json({ error: 'Invalid or expired class code' }, 403);
      const membership = await ensureSingleMembership(db, databaseId, targetClass.$id, userId, role, role === 'substitute' ? targetClass.substituteExpiresAt : null);
      return res.json({ membership: clean(membership) });
    }

    if (body.action === 'createSubstituteCode') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const targetClass = await db.getDocument(databaseId, 'classes', body.classId);
      if (targetClass.teacherId !== userId) return res.json({ error: 'Not the class owner' }, 403);
      const hours = Math.min(168, Math.max(1, Number(body.hours) || 24));
      const code = createHash('sha256').update(`${targetClass.$id}:${Date.now()}:${Math.random()}`).digest('hex').slice(0, 6).toUpperCase();
      const expiresAt = new Date(Date.now() + hours * 3600000).toISOString();
      await db.updateDocument(databaseId, 'classes', targetClass.$id, { substituteCode:code, substituteCodeActive:true, substituteExpiresAt:expiresAt });
      return res.json({ code, expiresAt });
    }

    if (body.action === 'revokeSubstituteCode') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const targetClass = await db.getDocument(databaseId, 'classes', body.classId);
      if (targetClass.teacherId !== userId) return res.json({ error: 'Not the class owner' }, 403);
      await db.updateDocument(databaseId, 'classes', targetClass.$id, { substituteCodeActive:false, substituteExpiresAt:new Date().toISOString() });
      return res.json({ ok:true });
    }

    if (body.action === 'addStudentToClass') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const targetClass = await db.getDocument(databaseId, 'classes', body.classId);
      if (targetClass.teacherId !== userId) return res.json({ error: 'Not the class owner' }, 403);
      const membership = await ensureSingleMembership(db, databaseId, targetClass.$id, body.studentId, 'student');
      return res.json({ membership: clean(membership) });
    }

    if (body.action === 'removeStudent') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const targetClass = await db.getDocument(databaseId, 'classes', body.classId);
      if (targetClass.teacherId !== userId) return res.json({ error: 'Not the class owner' }, 403);
      const matches = await db.listDocuments(databaseId, 'class_members', [Query.equal('classId', body.classId), Query.equal('userId', body.studentId), Query.limit(500)]);
      const studentMemberships = matches.documents.filter(row => row.role === 'student');
      for (const membership of studentMemberships) await db.deleteDocument(databaseId, 'class_members', membership.$id);
      return res.json({ removedIds: studentMemberships.map(row => row.$id) });
    }

    if (body.action === 'deduplicateClassRoster') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const targetClass = await db.getDocument(databaseId, 'classes', body.classId);
      if (targetClass.teacherId !== userId) return res.json({ error: 'Not the class owner' }, 403);
      const roster = await db.listDocuments(databaseId, 'class_members', [Query.equal('classId', body.classId), Query.limit(5000)]);
      const seen = new Set(), removedIds = [];
      for (const membership of roster.documents) {
        const key = `${membership.userId}:${membership.role}`;
        if (!seen.has(key)) { seen.add(key); continue; }
        await db.deleteDocument(databaseId, 'class_members', membership.$id);
        removedIds.push(membership.$id);
      }
      return res.json({ removedIds });
    }

    if (body.action === 'moveStudent') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const sourceClass = await db.getDocument(databaseId, 'classes', body.sourceClassId);
      const targetClass = await db.getDocument(databaseId, 'classes', body.targetClassId);
      if (sourceClass.teacherId !== userId || targetClass.teacherId !== userId) return res.json({ error: 'You must own both classes' }, 403);
      const sourceResult = await db.listDocuments(databaseId, 'class_members', [Query.equal('classId', body.sourceClassId), Query.equal('userId', body.studentId), Query.limit(500)]);
      const sourceMemberships = sourceResult.documents.filter(row => row.role === 'student');
      if (!sourceMemberships.length) return res.json({ error: 'Student is not in the source class' }, 404);
      const targetResult = await db.listDocuments(databaseId, 'class_members', [Query.equal('classId', body.targetClassId), Query.equal('userId', body.studentId), Query.limit(500)]);
      const removedIds = sourceMemberships.map(row => row.$id);
      if (targetResult.total) {
        for (const source of sourceMemberships) await db.deleteDocument(databaseId, 'class_members', source.$id);
        for (const duplicate of targetResult.documents.slice(1)) await db.deleteDocument(databaseId, 'class_members', duplicate.$id);
        return res.json({ removedIds, membership: clean(targetResult.documents[0]) });
      }
      const membership = await db.updateDocument(databaseId, 'class_members', sourceMemberships[0].$id, { classId: body.targetClassId });
      for (const duplicate of sourceMemberships.slice(1)) await db.deleteDocument(databaseId, 'class_members', duplicate.$id);
      return res.json({ removedIds, membership: clean(membership) });
    }

    if (['saveClassBanner','readClassBanner'].includes(body.action)) return res.json(await classBannerAction({body,profile,userId,memberClassIds,db,databaseId,storage:new Storage(client),tokens:new Tokens(client),endpoint:process.env.APPWRITE_ENDPOINT,projectId:process.env.APPWRITE_FUNCTION_PROJECT_ID}));

    if (body.action === 'saveMyReviewDays') {
      if (profile.role !== 'student') return res.json({error:'Student account required'},403);
      if (!Number.isInteger(body.reviewDays) || body.reviewDays < 0 || body.reviewDays > 127) return res.json({error:'Invalid review weekdays'},400);
      await db.updateDocument(databaseId,'users',userId,{reviewDays:body.reviewDays});
      return res.json({reviewDays:body.reviewDays});
    }

    if (body.action === 'updateClassDetails') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const existingClass = await db.getDocument(databaseId, 'classes', body.classId);
      if (existingClass.teacherId !== userId) return res.json({ error: 'Not the class owner' }, 403);
      const courseName = String(body.courseName || '').trim(), name = String(body.name || '').trim();
      if (!courseName || !name || courseName.length > 200 || name.length > 200) return res.json({ error: 'Course name and section are required' }, 400);
      const canvasCourseId=body.canvasCourseId===undefined?existingClass.canvasCourseId||'':String(body.canvasCourseId).trim();
      if(canvasCourseId&&!/^\d{1,32}$/.test(canvasCourseId))return res.json({error:'Canvas course ID must contain only digits'},400);
      if (body.reviewDays !== undefined && (!Number.isInteger(body.reviewDays) || body.reviewDays < 1 || body.reviewDays > 127)) return res.json({error:'Select at least one review weekday'},400);
      const updatedClass = await db.updateDocument(databaseId, 'classes', body.classId, { courseName, name, canvasCourseId, ...(body.reviewDays === undefined ? {} : {reviewDays:body.reviewDays}) });
      return res.json({ class: clean(updatedClass) });
    }

    if (body.action === 'readPresentationLinks') {
      const requested = [...new Set(Array.isArray(body.classIds) ? body.classIds.filter(Boolean) : [])];
      const owned = profile.role === 'teacher' ? await db.listDocuments(databaseId, 'classes', [Query.equal('teacherId', userId), Query.limit(500)]) : { documents: [] };
      const ownedIds = new Set(owned.documents.map(row => row.$id));
      const allowed = requested.filter(id => memberClassIds.has(id) || ownedIds.has(id));
      if (!allowed.length) return res.json({ links: [], liveSessions: [] });
      const [result, sessionResult] = await Promise.all([
        db.listDocuments(databaseId, 'presentation_links', [Query.equal('classId', allowed), Query.limit(5000)]),
        db.listDocuments(databaseId, 'class_sessions', [Query.equal('classId', allowed), Query.equal('discussionType', 'presentation'), Query.limit(5000)]),
      ]);
      return res.json({ links: result.documents.map(clean), liveSessions: sessionResult.documents.map(session=>clean({...session,publishedNotesMarkdown:session.status==='published'?writingArchive(session):''})) });
    }

    if (body.action === 'addPresentationLinks') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const title = String(body.title || '').trim(), url = String(body.url || '').trim();
      const classIds = [...new Set(Array.isArray(body.classIds) ? body.classIds.filter(Boolean) : [])];
      if (!title || title.length > 255 || !/^https?:\/\//i.test(url) || url.length > 1000000 || !classIds.length) return res.json({ error: 'Valid title, link, and class are required' }, 400);
      const classes = await db.listDocuments(databaseId, 'classes', [Query.equal('$id', classIds), Query.equal('teacherId', userId), Query.limit(500)]);
      if (classes.total !== classIds.length) return res.json({ error: 'You must own every selected class' }, 403);
      const assignedAt = String(body.assignedAt || new Date().toISOString());
      const links = [];
      for (const classId of classIds) links.push(await db.createDocument(databaseId, 'presentation_links', ID.unique(), { teacherId: userId, classId, title, url, assignedAt, watchedAt: null }));
      return res.json({ links: links.map(clean) });
    }

    if (body.action === 'setPresentationWatched' || body.action === 'deletePresentationLink') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const link = await db.getDocument(databaseId, 'presentation_links', body.linkId);
      if (link.teacherId !== userId) return res.json({ error: 'Not the presentation owner' }, 403);
      if (body.action === 'deletePresentationLink') { await db.deleteDocument(databaseId, 'presentation_links', link.$id); return res.json({ deleted: link.$id }); }
      const updated = await db.updateDocument(databaseId, 'presentation_links', link.$id, { watchedAt: body.watched ? new Date().toISOString() : null });
      return res.json({ link: clean(updated) });
    }

    if (body.action === 'createLivePresentation') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const targetClass = await db.getDocument(databaseId, 'classes', body.classId);
      if (targetClass.teacherId !== userId) return res.json({ error: 'Not the class owner' }, 403);
      const questions = Array.isArray(body.questions) ? body.questions.slice(0, 100) : [];
      const validTypes = new Set(['mc', 'short', 'paragraph', 'cloze']);
      if (!questions.length || questions.some(q => !validTypes.has(q.type) || !String(q.text || '').trim())) return res.json({ error: 'Add at least one valid question' }, 400);
      const normalizedQuestions = questions.map(q => ({ ...q, options: q.type === 'mc' ? (Array.isArray(q.options) ? q.options.slice(0, 4).map(value => String(value).trim()) : []) : [] }));
      if (normalizedQuestions.some(q => q.type === 'mc' && (q.options.length < 2 || q.options.some(value => !value)))) return res.json({ error: 'Multiple-choice questions need at least two choices' }, 400);
      const now = new Date().toISOString();
      const allowResubmission = normalizedQuestions.some(q => q.type === 'paragraph') || Boolean(body.allowResubmission);
      const promptSize = ['standard', 'large', 'extra-large'].includes(body.promptSize) ? body.promptSize : 'large';
      const exampleResponse = String(body.exampleResponse || '').trim().slice(0, 10000);
      const session = await db.createDocument(databaseId, 'class_sessions', ID.unique(), { classId: body.classId, assignmentId: null, discussionType: 'presentation', textId: null, promptMarkdown: String(normalizedQuestions[0].text).trim(), title: String(body.title || '').trim() || 'Writing Prompt', sessionDate: now.slice(0, 10), status: 'active', votesPerStudent: 0, allowStackedVotes: false, notesMarkdown: JSON.stringify({ reveal: false, allowResubmission, promptSize, exampleResponse, discussionMode:body.discussionMode===true, studentsCanView:body.discussionMode===true }), publishedNotesMarkdown: '', publishedAt: null, createdAt: now, updatedAt: now });
      let firstQuestionId = null;
      for (let index = 0; index < normalizedQuestions.length; index++) {
        const q = normalizedQuestions[index], options = q.options;
        const created = await db.createDocument(databaseId, 'discussion_questions', ID.unique(), { classSessionId: session.$id, authorId: userId, questionText: String(q.text).trim(), selectedPassage: JSON.stringify({ type: q.type, options, answer: String(q.answer || '') }), voteCount: index, moderationStatus: 'visible', discussionStatus: 'none', discussionNotesMarkdown: '', notesUpdatedAt: null, isTeacherQuestion: true, teacherVisibleBeforeSubmission: true, createdAt: now });
        if (!firstQuestionId) firstQuestionId = created.$id;
      }
      await db.updateDocument(databaseId, 'class_sessions', session.$id, { assignmentId: firstQuestionId, notesMarkdown: JSON.stringify({ reveal: false, lastQuestionId: firstQuestionId, allowResubmission, promptSize, exampleResponse, discussionMode:body.discussionMode===true, studentsCanView:body.discussionMode===true }) });
      return res.json({ sessionId: session.$id });
    }

    if (body.action === 'updateWritingPrompt') {
      return await atomicDiscussion({body,db,databaseId},async({db,transactionId})=>{
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      let session = await db.getDocument(databaseId, 'class_sessions', body.sessionId);
      if (session.discussionType !== 'presentation') return res.json({ error: 'Not a writing prompt' }, 400);
      const targetClass = await db.getDocument(databaseId, 'classes', session.classId);
      if (targetClass.teacherId !== userId) return res.json({ error: 'Not the class owner' }, 403);
      if(transactionId){await guardWorkspace(db,databaseId,writingWorkspace(body.sessionId));session=await db.getDocument(databaseId,'class_sessions',body.sessionId);}
      const prompt = String(body.prompt || '').trim();
      if (!prompt || prompt.length > 10000) return res.json({ error: 'Enter a valid prompt' }, 400);
      const promptSize = ['standard', 'large', 'extra-large'].includes(body.promptSize) ? body.promptSize : 'large';
      const exampleResponse = String(body.exampleResponse || '').trim().slice(0, 10000);
      let priorState = {}; try { priorState = JSON.parse(session.notesMarkdown || '{}'); } catch { /* invalid state */ }
      const questionResult = await db.listDocuments(databaseId, 'discussion_questions', [Query.equal('classSessionId', session.$id), Query.limit(1)]);
      if (questionResult.total) await db.updateDocument(databaseId, 'discussion_questions', questionResult.documents[0].$id, { questionText: prompt });
      const now = new Date().toISOString();
      const notesMarkdown = JSON.stringify({ ...priorState, allowResubmission: true, promptSize, exampleResponse });
      let publishedNotesMarkdown = session.publishedNotesMarkdown || '';
      if(session.status==='published')publishedNotesMarkdown=writingArchive({...session,promptMarkdown:prompt});
      const updated = await db.updateDocument(databaseId, 'class_sessions', session.$id, { promptMarkdown: prompt, notesMarkdown, publishedNotesMarkdown, updatedAt: now });
      return res.json({ session: clean(updated) });
      });
    }

    if (body.action === 'deleteClassDiscussion') {
      const session = await db.getDocument(databaseId, 'class_sessions', body.sessionId);
      const cls = await db.getDocument(databaseId, 'classes', session.classId);
      if (profile.role !== 'teacher' || cls.teacherId !== userId) return res.json({error:'Class teacher required'},403);
      if (!['qft','text','presentation'].includes(session.discussionType)) return res.json({error:'Choose a discussion or writing prompt'},400);
      await atomicDiscussion({body,db,databaseId}, async ({db}) => {
        const removeRows = async (collection, field, value) => {
          const rows = await listAll(db,databaseId,collection,[Query.equal(field,value)]);
          for (const row of rows) await db.deleteDocument(databaseId,collection,row.$id);
        };
        if (session.discussionType === 'presentation') {
          const workspace = writingWorkspace(session.$id);
          await guardWorkspace(db,databaseId,workspace);
          for (const collection of ['reading_posts','reading_reports','reading_votes','reading_settings','reading_reply_rounds'])
            await removeRows(collection,'workspaceId',workspace);
        }
        if (session.notesMarkdown === '{"qftVersion":2}') await removeRows('teacher_workspace','ownerId',session.$id);
        const questions = await listAll(db,databaseId,'discussion_questions',[Query.equal('classSessionId',session.$id)]);
        for (const question of questions) {
          await removeRows('discussion_answers','questionId',question.$id);
          await db.deleteDocument(databaseId,'discussion_questions',question.$id);
        }
        for (const collection of ['question_votes','text_discussion_votes','text_discussion_posts','class_session_items'])
          await removeRows(collection,'classSessionId',session.$id);
        await db.deleteDocument(databaseId,'class_sessions',session.$id);
      });
      return res.json({ok:true});
    }

    if (body.action === 'setClassSessionStatus') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const session = await db.getDocument(databaseId, 'class_sessions', body.sessionId);
      const targetClass = await db.getDocument(databaseId, 'classes', session.classId);
      if (targetClass.teacherId !== userId) return res.json({ error: 'Not the class owner' }, 403);
      if (session.discussionType === 'notes' || session.discussionType === 'presentation') return res.json({ error: 'Use the dedicated finish action for this item' }, 400);
      if (!['active', 'published'].includes(body.status)) return res.json({ error: 'Invalid discussion status' }, 400);
      const now = new Date().toISOString();
      const updated = await db.updateDocument(databaseId, 'class_sessions', session.$id, { status: body.status, updatedAt: now, publishedAt: body.status === 'published' ? now : null });
      return res.json({ session: clean(updated) });
    }

    if (['readLivePresentation', 'controlLivePresentation', 'submitLiveAnswer'].includes(body.action)) {
      return await atomicDiscussion({body,db,databaseId},async({db,transactionId})=>{
      let session = await db.getDocument(databaseId, 'class_sessions', body.sessionId);
      if (session.discussionType !== 'presentation') return res.json({ error: 'Not a live presentation' }, 400);
      const targetClass = await db.getDocument(databaseId, 'classes', session.classId);
      const owns = profile.role === 'teacher' && targetClass.teacherId === userId;
      const enrolled = memberClassIds.has(session.classId);
      if (!owns && !enrolled) return res.json({ error: 'Not enrolled' }, 403);
      if(transactionId){await guardWorkspace(db,databaseId,writingWorkspace(body.sessionId));session=await db.getDocument(databaseId,'class_sessions',body.sessionId);}
      const questionResult = await db.listDocuments(databaseId, 'discussion_questions', [Query.equal('classSessionId', session.$id), Query.limit(500)]);
      const questions = questionResult.documents.sort((a, b) => a.voteCount - b.voteCount);
      if (body.action === 'controlLivePresentation') {
        if (!owns) return res.json({ error: 'Teacher role required' }, 403);
        let priorState = {}; try { priorState = JSON.parse(session.notesMarkdown || '{}'); } catch { /* invalid state */ }
        let index = questions.findIndex(q => q.$id === session.assignmentId || (!session.assignmentId && q.$id === priorState.lastQuestionId)), assignmentId = session.assignmentId || null, reveal = false, status = session.status, lastQuestionId = priorState.lastQuestionId || null;
        if (body.command === 'next') assignmentId = questions[Math.min(index + 1, questions.length - 1)]?.$id || null;
        if (body.command === 'previous') assignmentId = questions[Math.max(index - 1, 0)]?.$id || null;
        if (body.command === 'pause') { lastQuestionId = session.assignmentId || lastQuestionId; assignmentId = null; }
        if (body.command === 'reveal') reveal = true;
        if (body.command === 'hide') reveal = false;
        let publishedNotesMarkdown = session.publishedNotesMarkdown || '';
        if (body.command === 'end') {
          assignmentId = null; status = 'published';
          publishedNotesMarkdown=writingArchive(session);
        }
        if (assignmentId) lastQuestionId = assignmentId;
        await db.updateDocument(databaseId, 'class_sessions', session.$id, { assignmentId, status, notesMarkdown: JSON.stringify({ ...writingSettings(session), reveal, lastQuestionId, allowResubmission: Boolean(priorState.allowResubmission), promptSize: priorState.promptSize || 'large', exampleResponse: priorState.exampleResponse || '' }), publishedNotesMarkdown, updatedAt: new Date().toISOString(), publishedAt: status === 'published' ? new Date().toISOString() : null });
        return res.json({ ok: true });
      }
      const active = questions.find(q => q.$id === session.assignmentId) || (session.status==='published'?questions[0]:null);
      if (body.action === 'submitLiveAnswer') {
        if ((!owns && profile.role !== 'student') || !active || session.status !== 'active') return res.json({ error: 'No question is accepting answers' }, 403);
        let config = {}; try { config = JSON.parse(active.selectedPassage || '{}'); } catch { /* invalid configuration */ }
        const answer = String(body.answer ?? '').trim();
        if (!answer || answer.length > 10000) return res.json({ error: 'Enter a valid answer' }, 400);
        if (config.type === 'mc' && (!/^\d+$/.test(answer) || Number(answer) < 0 || Number(answer) >= config.options.length)) return res.json({ error: 'Choose a valid answer' }, 400);
        const promptState = (() => { try { return JSON.parse(session.notesMarkdown || '{}'); } catch { return {}; } })();
        const prior = owns ? { total: 0, documents: [] } : await db.listDocuments(databaseId, 'discussion_answers', [Query.equal('questionId', active.$id), Query.equal('authorId', userId), Query.limit(1)]), now = new Date().toISOString();
        if (prior.total && config.type !== 'paragraph' && !promptState.allowResubmission) return res.json({ error: 'This prompt accepts one response per student' }, 409);
        const data = { questionId: active.$id, authorId: userId, authorName: '', answerText: answer, createdAt: prior.documents[0]?.createdAt || now, updatedAt: now };
        if (prior.total) await db.updateDocument(databaseId, 'discussion_answers', prior.documents[0].$id, data); else await db.createDocument(databaseId, 'discussion_answers', ID.unique(), data);
        return res.json({ ok: true });
      }
      const answerResult = {documents:active?await listAll(db,databaseId,'discussion_answers',[Query.equal('questionId',active.$id),...(!owns?[Query.equal('authorId',userId)]:[])]):[]};
      const myAnswer = answerResult.documents.find(row => row.authorId === userId)?.answerText || null;
      let config = {}; try { config = active ? JSON.parse(active.selectedPassage || '{}') : {}; } catch { /* invalid configuration */ }
      const reveal = (() => { try { return Boolean(JSON.parse(session.notesMarkdown || '{}').reveal); } catch { return false; } })();
      const mcCounts = Array.isArray(config.options) ? config.options.map((_, i) => answerResult.documents.filter(row => Number(row.answerText) === i).length) : [];
      const roster = owns ? await db.listDocuments(databaseId, 'class_members', [Query.equal('classId', session.classId), Query.equal('role', 'student'), Query.limit(100)]) : { total: 0 };
      const projectQuestion = q => { let c = {}; try { c = JSON.parse(q.selectedPassage || '{}'); } catch { /* invalid */ } return { id: q.$id, text: q.questionText, sortOrder: q.voteCount, type: c.type || 'short', options: c.options || [], answer: owns || reveal ? c.answer || '' : '' }; };
      const promptState = (() => { try { return JSON.parse(session.notesMarkdown || '{}'); } catch { return {}; } })();
      const allowResubmission = config.type === 'paragraph' || Boolean(promptState.allowResubmission);
      const promptSize = ['standard', 'large', 'extra-large'].includes(promptState.promptSize) ? promptState.promptSize : 'large';
      const discussion=await readingDiscussionAction({body:{action:'readReadingDiscussion',writingSessionId:session.$id},profile,userId,memberClassIds,db,databaseId});
      return res.json({ discussion, session: clean({...session,publishedNotesMarkdown:session.status==='published'?writingArchive(session):''}), questions: owns ? questions.map(projectQuestion) : [], activeQuestion: active ? projectQuestion(active) : null, ownAnswer: myAnswer, answeredCount: answerResult.documents.filter(row=>row.authorId!==targetClass.teacherId).length, enrolledCount: roster.total, mcCounts: owns || myAnswer ? mcCounts : [], reveal, responses: discussion.posts.filter(p=>!p.parentId).map(p=>({id:p.id,answer:p.content,label:p.label})), isTeacher: owns, allowResubmission, promptSize, exampleResponse: String(promptState.exampleResponse || '') });
      });
    }

    if (body.action === 'deleteQuiz') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const quiz = await db.getDocument(databaseId, 'quizzes', body.quizId);
      if (quiz.createdBy !== userId) return res.json({ error: 'Not the quiz owner' }, 403);
      await deleteQuizCascade(db, databaseId, quiz.$id);
      return res.json({ deletedQuizId: quiz.$id });
    }

    if (body.action === 'updateFlashcardDeck') {
      const deck = await db.getDocument(databaseId, 'flashcard_decks', body.deckId);
      if (deck.creatorId !== userId) return res.json({ error: 'Only the deck creator can edit it' }, 403);
      if (profile.role !== 'teacher' && deck.type !== 'personal') return res.json({ error: 'Students can only edit personal decks' }, 403);
      const title = String(body.title || '').trim().slice(0, 255);
      const description = String(body.description || '').trim().slice(0, 10000);
      const requestedCards = Array.isArray(body.cards) ? body.cards : [];
      if (!title) return res.json({ error: 'Deck title is required' }, 400);
      if (!requestedCards.length || requestedCards.length > 2000) return res.json({ error: 'Use between 1 and 2,000 cards' }, 400);

      const normalizedCards = [];
      for (const [index, card] of requestedCards.entries()) {
        const front = String(card?.front || '').trim().slice(0, 10000);
        const back = String(card?.back || '').trim().slice(0, 10000);
        const hint = String(card?.hint || '').trim().slice(0, 255);
        const tags = Array.isArray(card?.tags)
          ? [...new Set(card.tags.map(tag => String(tag).trim().slice(0, 100)).filter(Boolean))].slice(0, 30)
          : [];
        if (!front || !back) return res.json({ error: `Card ${index + 1} needs both a front and a back` }, 400);
        if (card.languageMedia !== undefined && (typeof card.languageMedia !== 'string' || card.languageMedia.length > 16000)) return res.json({error:'Language fields exceed the card limit'},400);
        normalizedCards.push({ ...(card.languageMedia !== undefined ? {languageMedia:card.languageMedia} : {}), id: typeof card.id === 'string' ? card.id : '', front, back, hint, tags, sortOrder: index });
      }

      const existingResult = await db.listDocuments(databaseId, 'flashcard_cards', [Query.equal('deckId', deck.$id), Query.limit(5000)]);
      const existingById = new Map(existingResult.documents.map(card => [card.$id, card]));
      const generated = existingResult.documents.filter(card => card.$id.startsWith('g_'));
      const keptIds = new Set(generated.map(card => card.$id));
      const savedCards = [...generated];
      const now = new Date().toISOString();

      // Create and update first. Deletions happen only after every requested row
      // has saved successfully, reducing the chance of a partial edit losing cards.
      for (const card of normalizedCards) {
        if (keptIds.has(card.id)) continue;
        const existing = existingById.get(card.id);
        const data = {
          deckId: deck.$id,
          front: card.front,
          back: card.back,
          ...(card.languageMedia !== undefined ? {languageMedia:card.languageMedia} : {}),
          frontMarkdown: card.front,
          backMarkdown: card.back,
          hint: card.hint,
          tags: card.tags,
          sortOrder: card.sortOrder,
          createdAt: existing?.createdAt || now,
        };
        if (existing) {
          const updated = await db.updateDocument(databaseId, 'flashcard_cards', existing.$id, data);
          keptIds.add(existing.$id);
          savedCards.push(updated);
        } else {
          const created = await db.createDocument(databaseId, 'flashcard_cards', ID.unique(), data);
          keptIds.add(created.$id);
          savedCards.push(created);
        }
      }
      for (const existing of existingResult.documents) {
        if (!keptIds.has(existing.$id)) await db.deleteDocument(databaseId, 'flashcard_cards', existing.$id);
      }
      const updatedDeck = await db.updateDocument(databaseId, 'flashcard_decks', deck.$id, { title, description, updatedAt: now });
      return res.json({ deck: clean(updatedDeck), cards: savedCards.map(clean) });
    }

    if (body.action === 'deletePersonalFlashcardDeck') {
      const deck = await db.getDocument(databaseId, 'flashcard_decks', body.deckId);
      if (deck.creatorId !== userId || deck.type !== 'personal') return res.json({ error: 'Only the owner can delete this personal deck' }, 403);
      const cards = await db.listDocuments(databaseId, 'flashcard_cards', [Query.equal('deckId', deck.$id), Query.limit(5000)]);
      for (const card of cards.documents) await db.deleteDocument(databaseId, 'flashcard_cards', card.$id);
      await db.deleteDocument(databaseId, 'flashcard_decks', deck.$id);
      return res.json({ deletedDeckId: deck.$id });
    }

    if(body.action==='setFlashcardPreference'){const card=await db.getDocument(databaseId,'flashcard_cards',body.cardId);const deck=await db.getDocument(databaseId,'flashcard_decks',card.deckId),assignments=await db.listDocuments(databaseId,'deck_assignments',[Query.equal('deckId',deck.$id),Query.limit(500)]);if(deck.creatorId!==userId&&!assignments.documents.some(row=>memberClassIds.has(row.classId)))return res.json({error:'Card is not available to this user'},403);const prior=await db.listDocuments(databaseId,'student_deck_notes',[Query.equal('userId',userId),Query.equal('cardId',card.$id),Query.limit(1)]),data={userId,cardId:card.$id,personalNote:prior.documents[0]?.personalNote||'',personalExample:prior.documents[0]?.personalExample||'',buriedUntil:body.buriedUntil||null,suspended:Boolean(body.suspended)};const saved=prior.total?await db.updateDocument(databaseId,'student_deck_notes',prior.documents[0].$id,data):await db.createDocument(databaseId,'student_deck_notes',ID.unique(),data);return res.json({preference:clean(saved)});}
    if(body.action==='readFlashcardPreferences'){const result=await db.listDocuments(databaseId,'student_deck_notes',[Query.equal('userId',userId),Query.limit(5000)]);return res.json({preferences:result.documents.map(clean)});}

    if (body.action === 'reportFlashcard') {
      if (profile.role !== 'student') return res.json({ error:'Student role required' },403);
      const card=await db.getDocument(databaseId,'flashcard_cards',body.cardId),deck=await db.getDocument(databaseId,'flashcard_decks',card.deckId);
      const assignments=await db.listDocuments(databaseId,'deck_assignments',[Query.equal('deckId',deck.$id),Query.limit(500)]);
      const assignment=assignments.documents.find(row=>memberClassIds.has(row.classId));
      const reason=String(body.reason||'').trim().slice(0,2000);
      if(!assignment||reason.length<3)return res.json({error:'Enter a reason for a card assigned to your class'},400);
      await db.createDocument(databaseId,'flashcard_reports',ID.unique(),{cardId:card.$id,deckId:deck.$id,classId:assignment.classId,studentId:userId,reason,status:'open',createdAt:new Date().toISOString()});
      return res.json({ok:true});
    }

    if (body.action === 'listFlashcardReports') {
      const targetClass=await db.getDocument(databaseId,'classes',body.classId);
      if(profile.role!=='teacher'||targetClass.teacherId!==userId)return res.json({error:'Not the class owner'},403);
      const result=await db.listDocuments(databaseId,'flashcard_reports',[Query.equal('classId',body.classId),Query.equal('status','open'),Query.limit(500)]);
      const reports=[];for(const row of result.documents){const [card,deck,student]=await Promise.all([db.getDocument(databaseId,'flashcard_cards',row.cardId),db.getDocument(databaseId,'flashcard_decks',row.deckId),db.getDocument(databaseId,'users',row.studentId)]);reports.push({id:row.$id,cardId:row.cardId,deckTitle:deck.title,front:card.front,studentName:student.name,reason:row.reason,createdAt:row.createdAt});}
      return res.json({reports});
    }
    if(body.action==='resolveFlashcardReport'){const report=await db.getDocument(databaseId,'flashcard_reports',body.reportId),targetClass=await db.getDocument(databaseId,'classes',report.classId);if(profile.role!=='teacher'||targetClass.teacherId!==userId)return res.json({error:'Not the class owner'},403);await db.updateDocument(databaseId,'flashcard_reports',report.$id,{status:'resolved'});return res.json({ok:true});}

    if (body.action === 'startQuizAttempt') {
      if (profile.role !== 'student') return res.json({ error: 'Student role required' }, 403);
      const quiz = await db.getDocument(databaseId, 'quizzes', body.quizId);
      if (quiz.status !== 'published') return res.json({ error: 'This quiz is not published' }, 403);
      if (!await quizIsAssignedToMember(db, databaseId, quiz.$id, memberClassIds)) return res.json({ error: 'This quiz is not assigned to your class' }, 403);
      const attemptResult = await db.listDocuments(databaseId, 'quiz_attempts', [Query.equal('quizId', quiz.$id), Query.equal('userId', userId), Query.limit(100)]);
      const unfinished = attemptResult.documents.find(row => !row.completedAt);
      if (unfinished) return res.json({ attempt: clean(unfinished) });
      const completed = attemptResult.documents.filter(row => row.completedAt).length;
      if (completed >= quizAttemptLimit(quiz)) return res.json({ error: 'You have used all attempts for this quiz' }, 409);
      const attempt = await db.createDocument(databaseId, 'quiz_attempts', ID.unique(), {
        quizId: quiz.$id, userId, startedAt: new Date().toISOString(), completedAt: null,
        score: 0, totalQuestions: 0, answers: '[]',
      });
      return res.json({ attempt: clean(attempt) });
    }

    if (body.action === 'submitQuizAttempt') {
      if (profile.role !== 'student') return res.json({ error: 'Student role required' }, 403);
      const attempt = await db.getDocument(databaseId, 'quiz_attempts', body.attemptId);
      if (attempt.userId !== userId) return res.json({ error: 'This is not your quiz attempt' }, 403);
      if (attempt.completedAt) return res.json({ error: 'This attempt has already been submitted' }, 409);
      const quiz = await db.getDocument(databaseId, 'quizzes', attempt.quizId);
      if (quiz.status !== 'published' || !await quizIsAssignedToMember(db, databaseId, quiz.$id, memberClassIds)) return res.json({ error: 'This quiz is no longer available' }, 403);
      const supplied = Array.isArray(body.answers) ? body.answers : [];
      const meaningfulAnswers = supplied.filter(row => row && typeof row.questionId === 'string'
        && (typeof row.answer === 'number' || (typeof row.answer === 'string' && row.answer.trim().length > 0)));
      if (!meaningfulAnswers.length) {
        return res.json({ error: 'No answers were received. This attempt was not submitted or counted.' }, 400);
      }
      const questionResult = await db.listDocuments(databaseId, 'quiz_questions', [Query.equal('quizId', quiz.$id), Query.limit(5000)]);
      const questions = [...questionResult.documents].sort((a, b) => a.sortOrder - b.sortOrder);
      const questionIds = new Set(questions.map(question => question.$id));
      if (meaningfulAnswers.some(row => !questionIds.has(row.questionId))) {
        return res.json({ error: 'This quiz changed while it was open. Refresh it and try again; this attempt was not counted.' }, 409);
      }
      const suppliedById = new Map(meaningfulAnswers.map(row => [row.questionId, row.answer]));
      let score = 0;
      let total = 0;
      const results = questions.map(question => {
        const answer = suppliedById.get(question.$id);
        let correct = false;
        let earned = 0;
        const possible = Number(question.points) || 1;
        total += possible;
        if (question.type === 'mc') {
          correct = Number(answer) === Number(question.correctIndex);
          earned = correct ? possible : 0;
        } else if (question.type === 'matching') {
          let data = { pairs: [], pointsPerPair: 0.5 }, submitted = {};
          try { data = JSON.parse(question.matchingData || '{}'); } catch { /* invalid questions earn no credit */ }
          try { submitted = JSON.parse(typeof answer === 'string' ? answer : '{}'); } catch { /* invalid answer earns no credit */ }
          const pairs = Array.isArray(data.pairs) ? data.pairs : [];
          const correctCount = pairs.filter(pair => submitted[pair.id] === pair.term).length;
          earned = correctCount * (Number(data.pointsPerPair) || 0.5);
          correct = pairs.length > 0 && correctCount === pairs.length;
        } else {
          let variants = [];
          try { const parsed = JSON.parse(question.clozeVariants || '[]'); if (Array.isArray(parsed)) variants = parsed; } catch { /* use primary answer only */ }
          const accepted = [question.clozeAnswer, ...variants].map(normalizeQuizAnswer).filter(Boolean);
          correct = accepted.includes(normalizeQuizAnswer(answer));
          earned = correct ? possible : 0;
        }
        score += earned;
        return { correct, earned, possible, explanation: String(question.explanation || '') };
      });
      const completedAt = new Date().toISOString();
      const updated = await db.updateDocument(databaseId, 'quiz_attempts', attempt.$id, {
        completedAt, score: Math.floor(score), totalQuestions: total,
        scoreHalfPoints: Math.round(score * 2), totalHalfPoints: Math.round(total * 2),
        answers: JSON.stringify(meaningfulAnswers.map(row => ({ questionId: row.questionId, answer: row.answer }))),
      });
      const attemptResult = await db.listDocuments(databaseId, 'quiz_attempts', [Query.equal('quizId', quiz.$id), Query.equal('userId', userId), Query.limit(100)]);
      const attemptsRemaining = Math.max(0, quizAttemptLimit(quiz) - attemptResult.documents.filter(row => row.completedAt).length);
      const showAnswerFeedback = Boolean(quiz.showAnswerFeedback);
      return res.json({
        attempt: { ...clean(updated), score, totalQuestions: total }, score, total,
        results: showAnswerFeedback ? results : [], showAnswerFeedback, attemptsRemaining,
      });
    }

    if (body.action === 'readQuizResults') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const [quiz, targetClass] = await Promise.all([
        db.getDocument(databaseId, 'quizzes', body.quizId),
        db.getDocument(databaseId, 'classes', body.classId),
      ]);
      if (quiz.createdBy !== userId || targetClass.teacherId !== userId) return res.json({ error: 'Not the quiz or class owner' }, 403);
      const assignment = await db.listDocuments(databaseId, 'quiz_assignments', [Query.equal('quizId', quiz.$id), Query.equal('classId', targetClass.$id), Query.limit(1)]);
      if (!assignment.total) return res.json({ error: 'This quiz is not assigned to that class' }, 403);

      const roster = await db.listDocuments(databaseId, 'class_members', [Query.equal('classId', targetClass.$id), Query.equal('role', 'student'), Query.limit(500)]);
      const studentIds = [...new Set(roster.documents.map(row => row.userId))];
      const [profiles, attemptResult] = await Promise.all([
        studentIds.length ? db.listDocuments(databaseId, 'users', [Query.equal('$id', studentIds), Query.limit(500)]) : { documents: [] },
        db.listDocuments(databaseId, 'quiz_attempts', [Query.equal('quizId', quiz.$id), Query.limit(5000)]),
      ]);
      const profilesById = new Map(profiles.documents.map(row => [row.$id, row]));
      const rosterIds = new Set(studentIds);
      const attemptsByStudent = new Map();
      for (const attempt of attemptResult.documents) {
        if (!rosterIds.has(attempt.userId)) continue;
        const projected = {
          id: attempt.$id,
          startedAt: attempt.startedAt,
          completedAt: attempt.completedAt || null,
          score: attempt.scoreHalfPoints != null && Number.isFinite(Number(attempt.scoreHalfPoints)) ? Number(attempt.scoreHalfPoints) / 2 : Number(attempt.score) || 0,
          totalQuestions: attempt.totalHalfPoints != null && Number.isFinite(Number(attempt.totalHalfPoints)) ? Number(attempt.totalHalfPoints) / 2 : Number(attempt.totalQuestions) || quiz.questionCount || 0,
        };
        const current = attemptsByStudent.get(attempt.userId) || [];
        current.push(projected);
        attemptsByStudent.set(attempt.userId, current);
      }
      const students = studentIds.map(studentId => {
        const student = profilesById.get(studentId);
        const attempts = (attemptsByStudent.get(studentId) || []).sort((a, b) => String(a.startedAt).localeCompare(String(b.startedAt)));
        return { userId: studentId, username: student?.name || 'Student', email: student?.email || '', attempts };
      }).sort((a, b) => a.username.localeCompare(b.username));
      return res.json({ quiz: { id: quiz.$id, title: quiz.title, questionCount: quiz.questionCount, allowedAttempts: quizAttemptLimit(quiz) }, class: { id: targetClass.$id, name: targetClass.name, courseName: targetClass.courseName }, students });
    }

    if (body.action === 'readQuizzes') {
      const requested = [...new Set(Array.isArray(body.classIds) ? body.classIds.filter(Boolean) : [])];
      let allowedClassIds = requested.filter(classId => memberClassIds.has(classId));
      let ownedQuizzes = [], expiredQuizIds = [];
      if (profile.role === 'teacher') {
        const ownedClasses = await db.listDocuments(databaseId, 'classes', [Query.equal('teacherId', userId), Query.limit(500)]);
        const ownedClassIds = new Set(ownedClasses.documents.map(row => row.$id));
        allowedClassIds = requested.filter(classId => ownedClassIds.has(classId));
        const ownResult = await db.listDocuments(databaseId, 'quizzes', [Query.equal('createdBy', userId), Query.limit(5000)]);
        const cutoff = Date.now() - 24 * 60 * 60 * 1000;
        const expired = ownResult.documents.filter(row => row.status === 'draft' && Number.isFinite(Date.parse(row.createdAt)) && Date.parse(row.createdAt) <= cutoff);
        for (const quiz of expired) await deleteQuizCascade(db, databaseId, quiz.$id);
        expiredQuizIds = expired.map(row => row.$id);
        const expiredIds = new Set(expiredQuizIds);
        ownedQuizzes = ownResult.documents.filter(row => !expiredIds.has(row.$id));
      }
      if (!allowedClassIds.length && !ownedQuizzes.length) return res.json({ assignments: [], quizzes: [], questions: [], attempts: [], expiredQuizIds });
      const assignmentResult = allowedClassIds.length
        ? await db.listDocuments(databaseId, 'quiz_assignments', [Query.equal('classId', allowedClassIds), Query.limit(5000)])
        : { documents: [] };
      const assignedQuizIds = [...new Set(assignmentResult.documents.map(row => row.quizId))];
      let assignedQuizzes = [];
      if (assignedQuizIds.length) {
        const quizResult = await db.listDocuments(databaseId, 'quizzes', [Query.equal('$id', assignedQuizIds), Query.limit(5000)]);
        assignedQuizzes = quizResult.documents;
      }
      const quizzesById = new Map([...ownedQuizzes, ...assignedQuizzes].map(row => [row.$id, row]));
      let quizzes = [...quizzesById.values()].filter(row => profile.role === 'teacher' || row.status === 'published');
      if (body.quizId) quizzes = quizzes.filter(row => row.$id === body.quizId);
      const quizIds = quizzes.map(row => row.$id);
      if (!quizIds.length) return res.json({ assignments: assignmentResult.documents.map(clean), quizzes: [], questions: [], attempts: [], expiredQuizIds });
      if (!body.includeDetails) {
        let attempts = [];
        // A student's own attempt summaries are small and useful in the weekly
        // class view. Teachers still fetch class-wide results only on demand.
        if (profile.role === 'student') {
          const attemptResult = await db.listDocuments(databaseId, 'quiz_attempts', [Query.equal('quizId', quizIds), Query.equal('userId', userId), Query.limit(5000)]);
          attempts = attemptResult.documents;
        }
        return res.json({ assignments: assignmentResult.documents.filter(row => quizIds.includes(row.quizId)).map(clean), quizzes: quizzes.map(clean), questions: [], attempts: attempts.map(clean), expiredQuizIds });
      }
      const questionResult = await db.listDocuments(databaseId, 'quiz_questions', [Query.equal('quizId', quizIds), Query.limit(5000)]);
      let attempts = [];
      if (profile.role !== 'parent') {
        const attemptQueries = [Query.equal('quizId', quizIds), Query.limit(5000)];
        if (profile.role !== 'teacher') attemptQueries.unshift(Query.equal('userId', userId));
        const attemptResult = await db.listDocuments(databaseId, 'quiz_attempts', attemptQueries);
        attempts = attemptResult.documents;
      }
      const visibleIds = new Set(quizIds);
      return res.json({
        assignments: assignmentResult.documents.filter(row => visibleIds.has(row.quizId)).map(clean),
        quizzes: quizzes.map(clean),
        questions: questionResult.documents.map(row => {
          const projected = clean(row);
          if (profile.role !== 'teacher') {
            delete projected.correctIndex;
            delete projected.clozeAnswer;
            delete projected.clozeVariants;
            delete projected.explanation;
            if (projected.type === 'matching') {
              try {
                const data = JSON.parse(projected.matchingData || '{}');
                data.pairs = Array.isArray(data.pairs) ? data.pairs.map(({ term, ...pair }) => pair) : [];
                projected.matchingData = JSON.stringify(data);
              } catch { projected.matchingData = '{}'; }
            }
          }
          return projected;
        }),
        attempts: attempts.map(clean),
        expiredQuizIds,
      });
    }

    if (body.action === 'readWriting') {
      const requested = [...new Set(Array.isArray(body.classIds) ? body.classIds.filter(Boolean) : [])];
      let allowedClassIds = requested.filter(classId => memberClassIds.has(classId));
      let ownedPrompts = [];
      if (profile.role === 'teacher') {
        const ownedClasses = await db.listDocuments(databaseId, 'classes', [Query.equal('teacherId', userId), Query.limit(500)]);
        const ownedClassIds = new Set(ownedClasses.documents.map(row => row.$id));
        allowedClassIds = requested.filter(classId => ownedClassIds.has(classId));
        const ownResult = await db.listDocuments(databaseId, 'writing_prompts', [Query.equal('teacherId', userId), Query.limit(5000)]);
        ownedPrompts = ownResult.documents;
      }
      if (!allowedClassIds.length && !ownedPrompts.length) return res.json({ assignments: [], prompts: [] });
      const assignmentResult = allowedClassIds.length
        ? await db.listDocuments(databaseId, 'writing_prompt_assignments', [Query.equal('classId', allowedClassIds), Query.limit(5000)])
        : { documents: [] };
      const promptIds = [...new Set(assignmentResult.documents.map(row => row.promptId))];
      let assignedPrompts = [];
      if (promptIds.length) {
        const promptResult = await db.listDocuments(databaseId, 'writing_prompts', [Query.equal('$id', promptIds), Query.limit(5000)]);
        assignedPrompts = promptResult.documents;
      }
      const promptsById = new Map([...ownedPrompts, ...assignedPrompts].map(row => [row.$id, row]));
      const prompts = [...promptsById.values()].filter(row => profile.role === 'teacher' || row.status !== 'draft');
      const visibleIds = new Set(prompts.map(row => row.$id));
      return res.json({
        assignments: assignmentResult.documents.filter(row => visibleIds.has(row.promptId)).map(clean),
        prompts: prompts.map(clean),
      });
    }

    if (body.action === 'createPeerReviewActivity') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const targetClass = await db.getDocument(databaseId, 'classes', body.classId);
      if (targetClass.teacherId !== userId) return res.json({ error: 'Not the class owner' }, 403);
      const title = String(body.title || '').trim(), reviewsRequired = Number(body.reviewsRequired || 3), now = new Date().toISOString();
      if (!title || title.length > 200 || !Number.isInteger(reviewsRequired) || reviewsRequired < 1 || reviewsRequired > 20) return res.json({ error: 'Invalid activity settings' }, 400);
      if (body.workMode !== undefined && !['live','submitted'].includes(body.workMode)) return res.json({error:'Choose live presentation or submitted work.'},400);
      if (typeof (body.instructions ?? '') !== 'string' || (body.instructions || '').length > 5000) return res.json({error:'Instructions must be at most 5,000 characters.'},400);
      if (body.rubric !== undefined && !validatePeerRubric(body.rubric)) return res.json({ error: 'Add a rubric name, named rows and columns, and non-negative points with a positive maximum for every row.' }, 400);
      const activity = await db.createDocument(databaseId, 'peer_review_activities', ID.unique(), { classId: targetClass.$id, teacherId: userId, title, workMode:body.workMode||'live', instructions:body.instructions||'', ...(body.rubric ? {rubricJson:JSON.stringify(body.rubric)} : {}), assignmentType: 'presentation_pvlegs', reviewsRequired, status: 'active', createdAt: now, updatedAt: now });
      return res.json({ activity: clean(activity) });
    }

    if (body.action === 'listPeerReviewActivities') {
      const targetClass = await db.getDocument(databaseId, 'classes', body.classId);
      const owns = profile.role === 'teacher' && targetClass.teacherId === userId;
      if (!owns && !memberClassIds.has(targetClass.$id)) return res.json({ error: 'Not enrolled' }, 403);
      const result = await db.listDocuments(databaseId, 'peer_review_activities', [Query.equal('classId', targetClass.$id), Query.limit(500)]);
      const visible = result.documents.filter(row => owns || row.status === 'active' || row.status === 'closed').sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
      let flagCounts = new Map();
      if (owns && visible.length) {
        const flagged = await db.listDocuments(databaseId, 'presentation_peer_reviews', [Query.equal('activityId', visible.map(row=>row.$id)), Query.equal('flagged', true), Query.limit(5000)]);
        for (const review of flagged.documents) flagCounts.set(review.activityId,(flagCounts.get(review.activityId)||0)+1);
      }
      return res.json({ activities: visible.map(row=>({...clean(row),flaggedCount:flagCounts.get(row.$id)||0})) });
    }

    if (['readPeerReviewActivity','setPeerReviewActivityStatus','submitPresentationPeerReview','flagPresentationPeerReview','moderatePresentationPeerReview'].includes(body.action)) {
      let review = null, activityId = body.activityId;
      if (body.reviewId) { review = await db.getDocument(databaseId, 'presentation_peer_reviews', body.reviewId); activityId = review.activityId; }
      const activity = await db.getDocument(databaseId, 'peer_review_activities', activityId);
      const targetClass = await db.getDocument(databaseId, 'classes', activity.classId);
      const owns = profile.role === 'teacher' && targetClass.teacherId === userId;
      const enrolled = memberClassIds.has(activity.classId) && memberships.documents.some(row => row.classId === activity.classId && row.role === 'student');
      if (!owns && (!enrolled || profile.role !== 'student')) return res.json({ error: 'Not enrolled' }, 403);

      if (body.action === 'setPeerReviewActivityStatus') {
        if (!owns || !['active','closed'].includes(body.status)) return res.json({ error: 'Teacher role required' }, 403);
        await db.updateDocument(databaseId, 'peer_review_activities', activity.$id, { status: body.status, updatedAt: new Date().toISOString() });
        return res.json({ ok: true });
      }

      if (body.action === 'submitPresentationPeerReview') {
        if (!enrolled || profile.role !== 'student' || activity.status !== 'active') return res.json({ error: 'This activity is not accepting reviews' }, 403);
        if (body.presenterId === userId) return res.json({ error: 'You cannot review yourself' }, 400);
        const presenterMembership = await db.listDocuments(databaseId, 'class_members', [Query.equal('classId', activity.classId), Query.equal('userId', body.presenterId), Query.limit(10)]);
        if (!presenterMembership.documents.some(row => row.role === 'student')) return res.json({ error: 'Choose a student in this class' }, 400);
        if (activity.workMode === 'submitted') {
          try { await requirePeerWork(db,databaseId,activity,body.presenterId); } catch(cause) { return res.json({error:cause.message},cause.code||500); }
        }
        const prior = await db.listDocuments(databaseId, 'presentation_peer_reviews', [Query.equal('activityId', activity.$id), Query.equal('presenterId', body.presenterId), Query.equal('reviewerId', userId), Query.limit(1)]);
        if (prior.total) return res.json({ error: 'Choose a different presenter next' }, 409);
        const ratingData = peerRatingData(activity,body.ratings);
        if (!ratingData) return res.json({ error: 'Complete every rubric rating' }, 400);
        const strengthComment = String(body.strengthComment || '').trim(), nextStepComment = String(body.nextStepComment || '').trim();
        if (strengthComment.split(/\s+/).length < 3 || nextStepComment.split(/\s+/).length < 3 || strengthComment.length > 1000 || nextStepComment.length > 1000) return res.json({ error: 'Write at least three words for both comments' }, 400);
        const now = new Date().toISOString();
        await db.createDocument(databaseId, 'presentation_peer_reviews', ID.unique(), { activityId: activity.$id, classId: activity.classId, presenterId: body.presenterId, reviewerId: userId, ...ratingData, strengthComment, nextStepComment, moderationStatus: 'visible', flagged: false, flagReason: '', createdAt: now, updatedAt: now });
        return res.json({ ok: true });
      }

      if (body.action === 'flagPresentationPeerReview') {
        if (!enrolled || review.presenterId !== userId) return res.json({ error: 'Only the recipient can flag this feedback' }, 403);
        await db.updateDocument(databaseId, 'presentation_peer_reviews', review.$id, { flagged: true, flagReason: String(body.reason || 'Inappropriate feedback').trim().slice(0,500), updatedAt: new Date().toISOString() });
        return res.json({ ok: true });
      }

      if (body.action === 'moderatePresentationPeerReview') {
        if (!owns) return res.json({ error: 'Teacher role required' }, 403);
        if (body.command === 'delete') { await db.deleteDocument(databaseId, 'presentation_peer_reviews', review.$id); return res.json({ ok: true }); }
        if (body.command === 'hide' || body.command === 'show') { await db.updateDocument(databaseId, 'presentation_peer_reviews', review.$id, { moderationStatus: body.command === 'hide' ? 'hidden' : 'visible', flagged: false, flagReason: '', updatedAt: new Date().toISOString() }); return res.json({ ok: true }); }
        if (body.command === 'update') {
          const ratingData = peerRatingData(activity,body.ratings);
          if (!ratingData) return res.json({ error: 'Invalid ratings' }, 400);
          const strengthComment = String(body.strengthComment || '').trim(), nextStepComment = String(body.nextStepComment || '').trim();
          if (!strengthComment || !nextStepComment) return res.json({ error: 'Comments are required' }, 400);
          await db.updateDocument(databaseId, 'presentation_peer_reviews', review.$id, { ...ratingData, strengthComment: strengthComment.slice(0,1000), nextStepComment: nextStepComment.slice(0,1000), flagged: false, flagReason: '', updatedAt: new Date().toISOString() });
          return res.json({ ok: true });
        }
        return res.json({ error: 'Invalid moderation command' }, 400);
      }

      const submissions = await listPeerWork(db,databaseId,activity);
      const rosterResult = await db.listDocuments(databaseId, 'class_members', [Query.equal('classId', activity.classId), Query.equal('role', 'student'), Query.limit(100)]);
      const rosterIds = [...new Set(rosterResult.documents.filter(row=>row.role==='student').map(row=>row.userId))];
      const userResult = rosterIds.length ? await db.listDocuments(databaseId, 'users', [Query.equal('$id', rosterIds), Query.limit(100)]) : { documents: [] };
      const names = new Map(userResult.documents.map(row=>[row.$id,row.name || row.email || 'Student']));
      const roster = rosterIds.map(id=>({id,name:names.get(id)||'Student'})).sort((a,b)=>a.name.localeCompare(b.name));
      if (owns) {
        const reviewResult = await db.listDocuments(databaseId, 'presentation_peer_reviews', [Query.equal('activityId', activity.$id), Query.limit(500)]);
        return res.json({ activity: clean(activity), roster, submissions, reviews: reviewResult.documents.map(row=>({...clean(row),reviewerName:names.get(row.reviewerId)||'Student'})), writtenCount: 0, feedbackUnlocked: true, isTeacher: true });
      }
      const writtenResult = await db.listDocuments(databaseId, 'presentation_peer_reviews', [Query.equal('reviewerId', userId), Query.limit(500)]);
      const written = writtenResult.documents.filter(row=>row.activityId===activity.$id), feedbackUnlocked = written.length >= activity.reviewsRequired;
      const ownWritten = written.map(row=>clean(row));
      const receivedResult = feedbackUnlocked ? await db.listDocuments(databaseId, 'presentation_peer_reviews', [Query.equal('presenterId', userId), Query.limit(500)]) : { documents: [] };
      const received = receivedResult.documents.filter(row=>row.activityId===activity.$id&&row.moderationStatus==='visible').map(row=>{const projected=clean(row);delete projected.reviewerId;return projected;});
      return res.json({ activity: clean(activity), roster, submissions, reviews: [...ownWritten,...received], writtenCount: written.length, feedbackUnlocked, isTeacher: false });
    }

    if (body.action === 'readAnnotationReport') {
      if (profile.role !== 'teacher') return res.json({error:'Teacher role required'},403);
      const targetClass=await db.getDocument(databaseId,'classes',body.classId);
      if(targetClass.teacherId!==userId)return res.json({error:'Not the class owner'},403);
      const result=await db.listDocuments(databaseId,'text_annotations',[Query.equal('classId',body.classId),Query.limit(5000)]),week=new Date();
      week.setDate(week.getDate()-((week.getDay()+6)%7));week.setHours(0,0,0,0);
      const counts=new Map();
      for(const row of result.documents){if(row.moderationStatus!=='visible'||(row.visibility||'class')==='private')continue;const value=counts.get(row.authorId)||{userId:row.authorId,total:0,thisWeek:0};value.total++;if(new Date(row.createdAt)>=week)value.thisWeek++;counts.set(row.authorId,value)}
      return res.json({counts:[...counts.values()]});
    }

    if (body.action === 'flagTextAnnotation') {
      const annotation = await db.getDocument(databaseId, 'text_annotations', body.annotationId);
      if (!memberClassIds.has(annotation.classId) || annotation.authorId === userId || (annotation.visibility || 'class') === 'private') return res.json({ error: 'This annotation cannot be reported' }, 403);
      const reason = String(body.reason || '').trim().slice(0,500);
      if (reason.length < 3) return res.json({ error: 'Please briefly explain the concern' }, 400);
      await db.updateDocument(databaseId, 'text_annotations', annotation.$id, { flagged:true,flagReason:reason,updatedAt:new Date().toISOString() });
      return res.json({ ok:true });
    }

    if (body.action === 'moderateTextAnnotation') {
      if (profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
      const annotation = await db.getDocument(databaseId, 'text_annotations', body.annotationId);
      const targetClass = await db.getDocument(databaseId, 'classes', annotation.classId);
      if (targetClass.teacherId !== userId) return res.json({ error: 'Not the class owner' }, 403);
      if (body.command === 'delete') { const replies=await db.listDocuments(databaseId,'text_annotations',[Query.equal('parentId',annotation.$id),Query.limit(500)]);for(const reply of replies.documents)await db.deleteDocument(databaseId,'text_annotations',reply.$id);await db.deleteDocument(databaseId,'text_annotations',annotation.$id);return res.json({ok:true}); }
      if (!['hide','show','dismissFlag'].includes(body.command)) return res.json({ error:'Invalid moderation command' },400);
      const patch = body.command === 'hide' ? {moderationStatus:'hidden'} : body.command === 'show' ? {moderationStatus:'visible'} : {};
      await db.updateDocument(databaseId,'text_annotations',annotation.$id,{...patch,flagged:false,flagReason:'',updatedAt:new Date().toISOString()});
      return res.json({ok:true});
    }

    if (body.action === 'generateTextVersion') {
      if (profile.role === 'parent') return res.json({ error: 'Students or teachers can request reading support' }, 403);
      const level = String(body.level || '');
      if (!['supported','highly_supported'].includes(level)) return res.json({ error: 'Invalid support level' }, 400);
      const text = await db.getDocument(databaseId, 'texts', body.textId);
      if (text.contentMode === 'link') return res.json({ error: 'Reading support requires text uploaded into the app' }, 400);
      const owns = profile.role === 'teacher' && text.teacherId === userId;
      if (!owns) {
        const assignments = await db.listDocuments(databaseId, 'text_assignments', [Query.equal('textId', text.$id), Query.limit(500)]);
        if (!assignments.documents.some(row => memberClassIds.has(row.classId))) return res.json({ error: 'This text is not assigned to your class' }, 403);
      }
      const versionId = textVersionId(text.$id, level), now = new Date().toISOString();
      let version = null;
      try { version = await db.getDocument(databaseId, 'text_versions', versionId); } catch (cause) { if (cause?.code !== 404) throw cause; }
      const versionMatchesText = version && new Date(version.createdAt).getTime() >= new Date(text.updatedAt).getTime();
      const generationIsStale = version?.status === 'generating' && Date.now() - new Date(version.updatedAt).getTime() > 5 * 60 * 1000;
      if ((version?.status === 'ready' && versionMatchesText) || (version?.status === 'generating' && versionMatchesText && !generationIsStale)) {
        const rows = version.status === 'ready' ? await db.listDocuments(databaseId, 'text_version_paragraphs', [Query.equal('versionId', versionId), Query.limit(5000)]) : { documents: [] };
        return res.json({ version: clean(version), paragraphs: rows.documents.map(clean) });
      }
      const model = AI_MODEL;
      const versionData = { textId: text.$id, level, status: 'generating', requestedBy: userId, model, promptVersion: TEXT_SUPPORT_PROMPT_VERSION, error: '', createdAt: versionMatchesText ? version.createdAt : now, updatedAt: now };
      if (version) version = await db.updateDocument(databaseId, 'text_versions', versionId, versionData);
      else {
        try { version = await db.createDocument(databaseId, 'text_versions', versionId, versionData); }
        catch (cause) {
          if (cause?.code !== 409) throw cause;
          version = await db.getDocument(databaseId, 'text_versions', versionId);
          return res.json({ version: clean(version), paragraphs: [] });
        }
      }
      try {
        const staleRows = await db.listDocuments(databaseId, 'text_version_paragraphs', [Query.equal('versionId', versionId), Query.limit(5000)]);
        for (const row of staleRows.documents) await db.deleteDocument(databaseId, 'text_version_paragraphs', row.$id);
        const paragraphResult = await db.listDocuments(databaseId, 'text_paragraphs', [Query.equal('textId', text.$id), Query.orderAsc('sortOrder'), Query.limit(5000)]);
        if (!paragraphResult.total) throw new Error('This text has no paragraphs');
        const totalCharacters = paragraphResult.documents.reduce((sum, row) => sum + String(row.content || '').length, 0);
        if (totalCharacters > 100000) throw new Error('This text is too long to adapt in one request');
        const adapted = await adaptTextParagraphs(paragraphResult.documents, level, {db,databaseId,body,userId}, text.teacherId);
        for (const row of adapted) await db.createDocument(databaseId, 'text_version_paragraphs', textVersionParagraphId(versionId, row.originalParagraphId), { versionId, textId: text.$id, originalParagraphId: row.originalParagraphId, sortOrder: row.sortOrder, content: row.content });
        version = await db.updateDocument(databaseId, 'text_versions', versionId, { status: 'ready', error: '', updatedAt: new Date().toISOString() });
        const rows = await db.listDocuments(databaseId, 'text_version_paragraphs', [Query.equal('versionId', versionId), Query.orderAsc('sortOrder'), Query.limit(5000)]);
        return res.json({ version: clean(version), paragraphs: rows.documents.map(clean) });
      } catch (cause) {
        await db.updateDocument(databaseId, 'text_versions', versionId, { status: 'failed', error: String(cause.message || 'Could not create this version').slice(0, 1000), updatedAt: new Date().toISOString() });
        throw cause;
      }
    }

    if (body.action === 'readTqe' || body.action === 'saveTqe') return await handleTqe({ body, db, databaseId, Query, userId, profile, res });
    if (body.action === 'setAnnotationMode') {
      const text = await db.getDocument(databaseId, 'texts', body.textId);
      if (profile.role !== 'teacher' || text.teacherId !== userId) return res.json({ error: 'Only the text owner can change annotation mode' }, 403);
      if (!['tqe', 'regular'].includes(body.annotationMode)) return res.json({ error: 'Invalid mode' }, 400);
      if (body.tqeStage && !['thought','full'].includes(body.tqeStage)) return res.json({error:'Invalid TQE stage'},400);
      await db.updateDocument(databaseId, 'texts', text.$id, { annotationMode: body.annotationMode, tqeStage: body.tqeStage || 'full' });
      return res.json({ ok: true });
    }
    if (body.action === 'readTextForEditing') {
      const paragraphs = await readEditableParagraphs({db, databaseId, textId:body.textId, profile, userId});
      return res.json({paragraphs: paragraphs.map(clean)});
    }
    if (body.action === 'readTexts') {
      const requested = Array.isArray(body.classIds) ? body.classIds : [];
      let allowedClassIds = requested.filter(classId => memberClassIds.has(classId));
      if (profile.role === 'teacher') {
        const ownedClasses = await db.listDocuments(databaseId, 'classes', [Query.equal('teacherId', userId), Query.limit(100)]);
        const ownedClassIds = new Set(ownedClasses.documents.map(row => row.$id));
        allowedClassIds = requested.filter(classId => ownedClassIds.has(classId));
      }
      if (!allowedClassIds.length) return res.json({ assignments: [], texts: [], paragraphs: [], versions: [], versionParagraphs: [], annotations: [] });
      const assignmentQueries = [Query.equal('classId', allowedClassIds), Query.limit(500)];
      if (body.textId) assignmentQueries.unshift(Query.equal('textId', body.textId));
      const assignmentResult = await db.listDocuments(databaseId, 'text_assignments', assignmentQueries);
      const assignments = assignmentResult.documents.filter(row=>profile.role==='teacher'||textAssignmentAvailable(row)), textIds = [...new Set(assignments.map(row => row.textId))];
      if (!textIds.length) return res.json({ assignments: [], texts: [], paragraphs: [], versions: [], versionParagraphs: [], annotations: [] });
      const textResult = await db.listDocuments(databaseId, 'texts', [Query.equal('$id', textIds), Query.limit(500)]);
      if (!body.includeContent) return res.json({ assignments: assignments.map(clean), texts: textResult.documents.map(clean), paragraphs: [], versions: [], versionParagraphs: [], annotations: [] });
      const [paragraphResult, annotationResult, versionResult] = await Promise.all([
        db.listDocuments(databaseId, 'text_paragraphs', [Query.equal('textId', textIds), Query.limit(1000)]),
        (async () => {
          const documents = []; let cursor;
          do {
            const page = await db.listDocuments(databaseId, 'text_annotations', [Query.equal('textId', textIds), Query.equal('classId', allowedClassIds), Query.limit(100), ...(cursor ? [Query.cursorAfter(cursor)] : [])]);
            documents.push(...page.documents);
            cursor = page.documents.length === 100 ? page.documents.at(-1).$id : undefined;
          } while (cursor);
          return { documents };
        })(),
        db.listDocuments(databaseId, 'text_versions', [Query.equal('textId', textIds), Query.limit(1000)]),
      ]);
      const textUpdatedAt = new Map(textResult.documents.map(row => [row.$id, new Date(row.updatedAt).getTime()]));
      const currentVersions = versionResult.documents.filter(row => new Date(row.createdAt).getTime() >= (textUpdatedAt.get(row.textId) || 0));
      const readyVersionIds = currentVersions.filter(row => row.status === 'ready').map(row => row.$id);
      const versionParagraphResult = readyVersionIds.length ? await db.listDocuments(databaseId, 'text_version_paragraphs', [Query.equal('versionId', readyVersionIds), Query.limit(5000)]) : { documents: [] };
      const ownTypes = new Map();
      for (const row of annotationResult.documents) if (row.authorId === userId && (row.visibility || 'class') === 'class' && (row.kind || 'annotation') === 'annotation' && row.moderationStatus === 'visible' && row.content?.trim()) {
        const key = `${row.textId}:${row.classId}`;
        if (!ownTypes.has(key)) ownTypes.set(key, new Set());
        if (row.tqeType) ownTypes.get(key).add(row.tqeType);
      }
      const stages = new Map(textResult.documents.map(row => [row.$id, row.tqeStage || 'full']));
      const modes = new Map(textResult.documents.map(row => [row.$id, row.annotationMode || 'tqe']));
      const ownCounts = new Map();
      for (const row of annotationResult.documents) if (row.authorId === userId && (row.visibility || 'class') === 'class' && (row.kind || 'annotation') === 'annotation') ownCounts.set(`${row.textId}:${row.classId}`, (ownCounts.get(`${row.textId}:${row.classId}`) || 0) + 1);
      const annotations = annotationResult.documents.filter(row => {
        if (!assignments.some(a=>a.textId===row.textId && a.classId===row.classId)) return false;
        if ((row.visibility || 'class') === 'private') return row.authorId === userId;
        if (profile.role === 'teacher') return true;
        if (row.moderationStatus !== 'visible') return row.authorId === userId;
        return profile.role === 'parent' || row.authorId === userId || (modes.get(row.textId) === 'regular' ? (ownCounts.get(`${row.textId}:${row.classId}`) || 0) >= 3 : (stages.get(row.textId) === 'thought' ? ['thought'] : ['thought','question','epiphany']).every(type => ownTypes.get(`${row.textId}:${row.classId}`)?.has(type)));
      }).map(row => { const projected = clean(row); if (profile.role !== 'teacher' && row.authorId !== userId) { delete projected.authorId; delete projected.flagReason; } return projected; });
      return res.json({ assignments: assignments.map(clean), texts: textResult.documents.map(clean), paragraphs: paragraphResult.documents.map(clean), versions: currentVersions.map(clean), versionParagraphs: versionParagraphResult.documents.map(clean), annotations });
    }

    if (body.action === 'editDiscussionComment') {
      const post = await db.getDocument(databaseId, 'text_discussion_posts', body.postId);
      const cls = await db.getDocument(databaseId, 'classes', post.classId);
      const ownsClass = profile.role === 'teacher' && cls.teacherId === userId;
      if (post.authorId !== userId || (!ownsClass && (profile.role !== 'student' || !memberClassIds.has(post.classId)))) return res.json({error:'Only your own contributions can be edited'},403);
      const session = await db.getDocument(databaseId, 'class_sessions', post.classSessionId);
      if (session.status !== 'active') return res.json({error:'This discussion is finished'},403);
      let ancestor = post;
      const seen = new Set();
      while (ancestor) {
        if (seen.has(ancestor.$id) || ancestor.classId !== post.classId || ancestor.locked || ancestor.moderationStatus !== 'visible') return res.json({error:'This thread is hidden or locked'},403);
        seen.add(ancestor.$id);
        ancestor = ancestor.parentId ? await db.getDocument(databaseId,'text_discussion_posts',ancestor.parentId) : null;
      }
      const content = typeof body.content === 'string' ? body.content.trim() : '';
      if (!content || content.length > 10000) return res.json({error:'Write between 1 and 10,000 characters'},400);
      const updatedAt = new Date().toISOString();
      await db.updateDocument(databaseId,'text_discussion_posts',post.$id,{content,updatedAt});
      return res.json({content,updatedAt});
    }
    if (body.action === 'readDiscussion') {
      const session = await db.getDocument(databaseId, 'class_sessions', body.sessionId);
      if (!memberClassIds.has(session.classId)) return res.json({ error: 'Not enrolled' }, 403);
      const [postResult, voteResult] = await Promise.all([
        db.listDocuments(databaseId, 'text_discussion_posts', [Query.equal('classSessionId', body.sessionId), Query.limit(5000)]),
        db.listDocuments(databaseId, 'text_discussion_votes', [Query.equal('classSessionId', body.sessionId), Query.limit(5000)]),
      ]);
      const posts = postResult.documents.filter(row => profile.role === 'teacher' || row.moderationStatus === 'visible').map(row => { const projected = clean(row); if (profile.role !== 'teacher' && row.authorId !== userId) delete projected.authorId; return projected; });
      const votes = voteResult.documents.filter(row => profile.role === 'teacher' || row.userId === userId).map(row => { const projected = clean(row); if (profile.role !== 'teacher') delete projected.userId; return projected; });
      return res.json({ posts, votes });
    }

    if (body.action === 'readClassDiscussion') {
      const session = await db.getDocument(databaseId, 'class_sessions', body.sessionId);
      if(session.discussionType==='presentation')return res.json({error:'Use the writing prompt discussion'},403);
      const ownsClass = profile.role === 'teacher' && (await db.listDocuments(databaseId, 'classes', [Query.equal('$id', session.classId), Query.equal('teacherId', userId), Query.limit(1)])).total > 0;
      if ((!memberClassIds.has(session.classId) || session.status==='draft') && !ownsClass) return res.json({ error: 'Not enrolled or not published' }, 403);
      const questionResult = await db.listDocuments(databaseId, 'discussion_questions', [Query.equal('classSessionId', body.sessionId), Query.limit(5000)]);
      const questions = questionResult.documents.filter(row => ownsClass || row.moderationStatus === 'visible');
      const questionIds = questions.map(row => row.$id);
      if (!questionIds.length) return res.json({ questions: [], votes: [], answers: [] });
      const [voteResult, answerResult] = await Promise.all([
        db.listDocuments(databaseId, 'question_votes', [Query.equal('classSessionId', body.sessionId), Query.limit(5000)]),
        db.listDocuments(databaseId, 'discussion_answers', [Query.equal('questionId', questionIds), Query.limit(5000)]),
      ]);
      const totals = questionVoteTotals(voteResult.documents);
      const projectedQuestions = questions.map(row => ({ ...clean(row), voteCount: totals.get(row.$id) || 0 }));
      const visibleVotes = voteResult.documents.filter(row => ownsClass || row.userId === userId).map(clean);
      return res.json({ questions: projectedQuestions, votes: visibleVotes, answers: answerResult.documents.map(clean) });
    }

    if (body.action !== 'mutate') return res.json({ error: 'Unsupported action' }, 400);
    const { collection, operation, id } = body;
    if (!studentCollections.has(collection) && !teacherCollections.has(collection)) return res.json({ error: 'Unsupported collection' }, 400);
    if (teacherCollections.has(collection) && profile.role !== 'teacher') return res.json({ error: 'Teacher role required' }, 403);
    if (studentCollections.has(collection) && profile.role === 'parent') return res.json({ error: 'Parent accounts are read-only' }, 403);
    if (profile.role === 'substitute' && (operation !== 'create' || !substitutePostCollections.has(collection))) {
      return res.json({ error: 'Substitute access can post class content but cannot edit, delete, submit student work, or manage records' }, 403);
    }
    if (collection === 'quiz_attempts') return res.json({ error: 'Quiz attempts must use the secure quiz submission actions' }, 400);
    const data = { ...body.data }; delete data.$id; delete data.syncStatus;
    try { await authorizeContentMutation({collection,id,data,userId,profile,memberClassIds,db,databaseId});await authorizeTextMutation({ collection, id, data, userId, db, databaseId }); }
    catch (cause) { return res.json({ error: cause.message }, 403); }
    let existing = null; try { existing = await db.getDocument(databaseId, collection, id); } catch(cause) { if(cause.code!==404)throw cause; }
    for(const field of ['classId','classSessionId','questionId'])if(existing?.[field]&&data[field]&&existing[field]!==data[field])return res.json({error:'Cannot move an existing contribution'},403);
    if (collection === 'text_annotations' && existing && operation === 'create') {
      if (existing.authorId !== userId) return res.json({error:'Cannot replace another annotation'},403);
      return res.json({ok:true});
    }
    if (collection === 'classes') {
      if (!existing || existing.teacherId !== userId || operation === 'delete') return res.json({ error: 'Only the class owner can update class links' }, 403);
      let links;
      try { links = JSON.parse(data.linksJson || '[]'); } catch { return res.json({ error: 'Invalid class links' }, 400); }
      if (!Array.isArray(links) || links.length > 14 || links.some(link =>
        typeof link?.label !== 'string' || typeof link?.url !== 'string' || !/^https?:\/\//i.test(link.url)
      )) return res.json({ error: 'Invalid class links' }, 400);
      await db.updateDocument(databaseId, collection, id, { linksJson: JSON.stringify(links) });
      return res.json({ ok: true });
    }
    let classId = data.classId || existing?.classId;
    if (!classId && (data.classSessionId||existing?.classSessionId)) { const session = await db.getDocument(databaseId, 'class_sessions', data.classSessionId||existing.classSessionId); classId = session.classId; }
    if (!classId && collection === 'discussion_answers' && (data.questionId || existing?.questionId)) { const question = await db.getDocument(databaseId, 'discussion_questions', data.questionId || existing.questionId); const session = await db.getDocument(databaseId, 'class_sessions', question.classSessionId); classId = session.classId; }
    const isMember = classId ? memberClassIds.has(classId) : false;
    const ownedClass = classId ? await db.listDocuments(databaseId, 'classes', [Query.equal('$id', classId), Query.equal('teacherId', userId), Query.limit(1)]) : { total: 0 };
    const isTeacher = profile.role === 'teacher' && ownedClass.total > 0;
    if (studentCollections.has(collection) && classId && !isMember && !isTeacher) return res.json({ error: 'Not enrolled' }, 403);
    if(collection==='class_sessions'&&!classId)return res.json({error:'A class is required'},403);
    if (teacherCollections.has(collection) && classId && !isTeacher) return res.json({ error: 'Not the class owner' }, 403);
    if (collection==='class_sessions'&&(existing?.discussionType==='presentation'||data.discussionType==='presentation'))return res.json({error:'Use the writing prompt controls'},403);
    if (['discussion_questions', 'discussion_answers', 'question_votes', 'text_discussion_posts', 'text_discussion_votes'].includes(collection)) {
      let discussionSession = null;
      if (data.classSessionId || existing?.classSessionId) discussionSession = await db.getDocument(databaseId, 'class_sessions', data.classSessionId || existing.classSessionId);
      else if (collection === 'discussion_answers' || collection === 'question_votes') { const question = await db.getDocument(databaseId, 'discussion_questions', data.questionId || existing?.questionId); discussionSession = await db.getDocument(databaseId, 'class_sessions', question.classSessionId); }
      else if (collection === 'text_discussion_votes') { const post = await db.getDocument(databaseId, 'text_discussion_posts', data.postId || existing?.postId); discussionSession = await db.getDocument(databaseId, 'class_sessions', post.classSessionId); }
      if(discussionSession?.discussionType==='presentation')return res.json({error:'Use the writing prompt controls'},403);
      if (!isTeacher && discussionSession && discussionSession.status !== 'active') return res.json({ error: 'This discussion is finished and read-only' }, 403);
    }
    if (existing && !isTeacher) { const owner = existing.authorId || existing.userId || existing.reviewerId; if (owner && owner !== userId) return res.json({ error: 'Cannot change another student’s work' }, 403); }
    if (existing && isTeacher) { const owner = existing.authorId || existing.userId || existing.reviewerId; if (owner && owner !== userId) { if (collection === 'discussion_questions') { data.questionText = existing.questionText; data.selectedPassage = existing.selectedPassage; data.sourceTitle = existing.sourceTitle || ''; data.sourceUrl = existing.sourceUrl || ''; } if (collection === 'discussion_answers') { data.answerText = existing.answerText; data.sourceTitle = existing.sourceTitle || ''; data.sourceUrl = existing.sourceUrl || ''; } if (collection === 'text_discussion_posts') data.content = existing.content; } }
    if ('authorId' in data && !isTeacher) data.authorId = userId; if ('userId' in data) data.userId = userId; if ('reviewerId' in data) data.reviewerId = userId;
    if (collection === 'discussion_questions' || collection === 'discussion_answers') {
      try { Object.assign(data, normalizeSourceLink(data)); }
      catch (linkError) { return res.json({ error: linkError.message }, 400); }
    }
    if (collection === 'text_discussion_posts' && data.parentId) { const parent = await db.getDocument(databaseId, collection, data.parentId); if (parent.locked || parent.depth >= 3 || parent.classId !== data.classId) return res.json({ error: 'Invalid or locked reply target' }, 400); data.depth = parent.depth + 1; }
    if (collection === 'question_votes') {
      const questionId = data.questionId || existing?.questionId;
      if (!questionId) return res.json({ error: 'Question is required' }, 400);
      const question = await db.getDocument(databaseId, 'discussion_questions', questionId);
      const session = await db.getDocument(databaseId, 'class_sessions', question.classSessionId);
      const ownsSessionClass = profile.role === 'teacher' && (await db.listDocuments(databaseId, 'classes', [Query.equal('$id', session.classId), Query.equal('teacherId', userId), Query.limit(1)])).total > 0;
      if (!memberClassIds.has(session.classId) && !ownsSessionClass) return res.json({ error: 'Not enrolled' }, 403);
      if (question.authorId === userId && !ownsSessionClass) return res.json({ error: 'You cannot vote for your own question' }, 400);

      const ownVotes = await db.listDocuments(databaseId, collection, [Query.equal('classSessionId', session.$id), Query.equal('userId', userId), Query.limit(5000)]);
      const sameQuestion = ownVotes.documents.filter(vote => vote.questionId === questionId);
      if (operation === 'delete') {
        for (const vote of sameQuestion) await db.deleteDocument(databaseId, collection, vote.$id);
        const voteCount = await updateQuestionVoteTotal(db, databaseId, questionId);
        return res.json({ ok: true, voteCount });
      }

      const requestedWeight = Math.max(1, Math.floor(Number(data.weight) || 1));
      const weight = session.allowStackedVotes ? requestedWeight : 1;
      const voteBudget = Math.max(1, Number(session.votesPerStudent) || 4);
      const otherWeight = ownVotes.documents.filter(vote => vote.questionId !== questionId).reduce((sum, vote) => sum + questionVoteWeight(vote), 0);
      if (otherWeight + weight > voteBudget) return res.json({ error: 'Vote limit reached' }, 400);

      const now = new Date().toISOString();
      const voteData = {
        questionId,
        classSessionId: session.$id,
        userId,
        weight,
        createdAt: sameQuestion[0]?.createdAt || data.createdAt || now,
        updatedAt: now,
      };
      if (sameQuestion.length) {
        await db.updateDocument(databaseId, collection, sameQuestion[0].$id, voteData);
        for (const duplicate of sameQuestion.slice(1)) await db.deleteDocument(databaseId, collection, duplicate.$id);
      } else {
        await db.createDocument(databaseId, collection, id || ID.unique(), voteData);
      }
      const voteCount = await updateQuestionVoteTotal(db, databaseId, questionId);
      return res.json({ ok: true, voteCount });
    }
    if (collection === 'text_discussion_votes') {
      const post = await db.getDocument(databaseId, 'text_discussion_posts', data.postId || existing?.postId);
      if (!memberClassIds.has(post.classId) && !isTeacher) return res.json({ error: 'Not enrolled' }, 403);
      const prior = await db.listDocuments(databaseId, collection, [Query.equal('postId', post.$id), Query.equal('userId', userId), Query.limit(1)]), oldValue = prior.documents[0]?.value || 0;
      if (operation === 'delete') { if (prior.total) await db.deleteDocument(databaseId, collection, prior.documents[0].$id); await db.updateDocument(databaseId, 'text_discussion_posts', post.$id, { score: post.score - oldValue, updatedAt: new Date().toISOString() }); return res.json({ ok: true }); }
      if (![-1, 1].includes(data.value)) return res.json({ error: 'Vote must be -1 or 1' }, 400);
      data.userId = userId; if (prior.total) await db.updateDocument(databaseId, collection, prior.documents[0].$id, data); else await db.createDocument(databaseId, collection, id || ID.unique(), data);
      await db.updateDocument(databaseId, 'text_discussion_posts', post.$id, { score: post.score - oldValue + data.value, updatedAt: new Date().toISOString() }); return res.json({ ok: true });
    }
    if (collection === 'text_annotations') {
      if (existing && (data.textId && data.textId !== existing.textId || data.classId && data.classId !== existing.classId)) return res.json({error:'Cannot move an annotation to another reading or class'},403);
      if (existing && existing.authorId !== userId) return res.json({error:'Use moderation controls for another author’s annotation'},403);
      const textId = data.textId || existing?.textId, annotationClassId = data.classId || existing?.classId;
      const assignment = await db.listDocuments(databaseId,'text_assignments',[Query.equal('textId',textId),Query.equal('classId',annotationClassId),Query.limit(1)]);
      if (!assignment.documents.some(row=>profile.role==='teacher'||textAssignmentAvailable(row))) return res.json({error:'Text is not available to this class yet'},403);
      if (operation === 'delete') {
        const replies=await db.listDocuments(databaseId,collection,[Query.equal('parentId',id),Query.limit(5000)]);
        for(const reply of replies.documents)await db.deleteDocument(databaseId,collection,reply.$id);
        await db.deleteDocument(databaseId,collection,id);
        return res.json({ok:true});
      }
      if (operation === 'create') {
        data.authorId=userId;data.anonymousLabel=`Reader ${userId.slice(-4).toUpperCase()}`;data.createdAt=new Date().toISOString();data.moderationStatus='visible';data.flagged=false;data.flagReason='';
        if (!['annotation','highlight','page_note','reply'].includes(data.kind || 'annotation')) return res.json({error:'Invalid annotation kind'},400);
        if (!['class','private'].includes(data.visibility || 'class')) return res.json({error:'Invalid annotation visibility'},400);
        if (data.kind === 'highlight') data.visibility='private';
        if (data.parentId) { const parent=await db.getDocument(databaseId,'text_annotations',data.parentId);if(parent.textId!==textId||parent.classId!==annotationClassId||parent.parentId)return res.json({error:'Invalid reply target'},400);data.kind='reply';data.paragraphId=parent.paragraphId;data.selectedText=''; }
      } else if (existing && !isTeacher) {
        data.textId=existing.textId;data.classId=existing.classId;data.paragraphId=existing.paragraphId;data.authorId=existing.authorId;data.anonymousLabel=existing.anonymousLabel;data.kind=existing.kind;data.parentId=existing.parentId;data.visibility=existing.visibility;data.moderationStatus=existing.moderationStatus;data.flagged=existing.flagged;data.flagReason=existing.flagReason;data.createdAt=existing.createdAt;
      }
      if (operation !== 'delete') {
        const text = await db.getDocument(databaseId, 'texts', textId);
        if (data.tqeType && !['thought','question','epiphany'].includes(data.tqeType)) return res.json({error:'Choose Thought, Question, or Epiphany'},400);
        if ((text.annotationMode || 'tqe') === 'tqe' && (data.kind || 'annotation') === 'annotation' && !data.tqeType) return res.json({error:'Choose a TQE type'},400);
        if (data.tqeType) data.type = data.tqeType === 'question' ? 'question' : 'observation';
        if ((data.kind || 'annotation') === 'annotation') {
          const paragraph = await db.getDocument(databaseId, 'text_paragraphs', data.paragraphId || existing?.paragraphId);
          if (paragraph.textId !== textId) return res.json({error:'Paragraph does not belong to this reading'},400);
        }
        if (data.parentId && !isTeacher) {
          const parent = await db.getDocument(databaseId,'text_annotations',data.parentId);
          if (parent.moderationStatus !== 'visible' || (parent.visibility || 'class') !== 'class') return res.json({error:'Reply target is unavailable'},403);
          const own = await db.listDocuments(databaseId,'text_annotations',[Query.equal('textId',textId),Query.equal('classId',annotationClassId),Query.equal('authorId',userId),Query.limit(5000)]);
          const roots = own.documents.filter(a => (a.kind || 'annotation') === 'annotation' && (a.visibility || 'class') === 'class' && a.moderationStatus === 'visible' && a.content?.trim());
          const unlocked = text.annotationMode === 'regular' ? roots.length >= 3 : (text.tqeStage === 'thought' ? ['thought'] : ['thought','question','epiphany']).every(type => roots.some(a => a.tqeType === type));
          if (!unlocked) return res.json({error:'Complete your annotations before replying to classmates'},403);
        }
      }
      let tags=[];try{tags=JSON.parse(data.tagsJson||'[]')}catch{return res.json({error:'Invalid annotation tags'},400)}
      if(!Array.isArray(tags)||tags.length>8||tags.some(tag=>typeof tag!=='string'||tag.length>40))return res.json({error:'Use up to 8 short tags'},400);
      data.tagsJson=JSON.stringify([...new Set(tags.map(tag=>tag.trim().toLowerCase()).filter(Boolean))]);data.content=String(data.content||'').trim().slice(0,5000);data.selectedText=String(data.selectedText||'').trim().slice(0,2000);data.updatedAt=new Date().toISOString();
      if(!data.content)return res.json({error:'Annotation text is required'},400);
    }
    if (operation === 'delete') {
      if (collection === 'texts') {
        // Remove every assignment before the text so class lists cannot retain broken links.
        // Keep student contributions for records; the missing text revokes reading access.
        while (true) {
          const page = await db.listDocuments(databaseId, 'text_assignments', [Query.equal('textId', id), Query.limit(100)]);
          if (!page.documents.length) break;
          for (const assignment of page.documents) await db.deleteDocument(databaseId, 'text_assignments', assignment.$id);
        }
      }
      if(collection==='text_annotations'){const replies=await db.listDocuments(databaseId,collection,[Query.equal('parentId',id),Query.limit(500)]);for(const reply of replies.documents)await db.deleteDocument(databaseId,collection,reply.$id);}
      if (existing || collection !== 'texts') await db.deleteDocument(databaseId, collection, id);
      return res.json({ ok: true });
    }
    try { await db.createDocument(databaseId, collection, id, data); } catch { await db.updateDocument(databaseId, collection, id, data); }
    return res.json({ ok: true });
  } catch (err) { error(err.message); return res.json({ error: 'Request failed' }, 500); }
};
