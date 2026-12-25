import { RouteLoadBoundary } from './components/common/RouteLoadBoundary';
import { OpeningBook } from '@/components/common/LivingBook';
import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { sharedReadingDestination } from '@/utils/text-share';
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { AppLayout } from '@/components/layout/AppLayout';
import type { ReactNode } from 'react';
import { landingPage } from '@/utils/last-page';

// Start only the requested landing screen while the account check is in flight.
function landingScreen(load: () => Promise<{ default: ComponentType }>) {
  let ready: ComponentType | undefined;
  let pending: ReturnType<typeof load> | undefined;
  const preload = () => pending ??= load().then(module => {
    ready = module.default;
    return module;
  });
  const Deferred = lazy(preload);
  return Object.assign(function LandingScreen() {
    const Screen = ready ?? Deferred;
    return <Screen />;
  }, { preload });
}

const PlannerAccess = lazy(() => import('./components/teachers/PlannerAccess'));
const PrivateEpisodeGate = lazy(() => import('./components/teachers/PrivateEpisodeGate'));
const StoryReaderPage = lazy(() => import('@/pages/StoryReaderPage'));
const OfflineStudy = lazy(() => import('@/pages/OfflineStudy'));
const ChineseWorkspace = lazy(() => import('@/pages/ChineseWorkspace').then(module => ({ default: module.ChineseWorkspace })));
const ClassPollPage = lazy(() => import('@/pages/ClassPollPage').then(module => ({ default: module.ClassPollPage })));
const KnowledgeGymPage = lazy(() => import('@/pages/KnowledgeGymPage').then(module => ({ default: module.KnowledgeGymPage })));
const CreatePage = lazy(() => import('./pages/CreatePage'));
const LegacyEpisodeCreate = lazy(() => import('./pages/CreatePage').then(module => ({ default: module.LegacyEpisodeCreate })));
const WorkshopPage = lazy(() => import('./pages/WorkshopPage'));
const TeacherAccessPage = lazy(() => import('./pages/TeacherAccessPage'));
const IndependentEpisodePage = lazy(() => import('./pages/IndependentEpisodePage'));
const ChineseDemoPage = lazy(() => import('./pages/ChineseDemoPage'));
const EpisodeExamplePage = lazy(() => import('@/pages/EpisodeExamplePage'));
const PublicEpisodePage = lazy(() => import('@/pages/PublicEpisodePage'));
const PublicQuixotePage = lazy(() => import('@/pages/PublicQuixotePage'));
const PublicEthicsPage = lazy(() => import('@/pages/PublicEthicsPage'));
const StoryPreviewPage = lazy(() => import('@/pages/StoryPreviewPage'));
const SceneBeatsPage = lazy(() => import('@/pages/SceneBeatsPage'));
const CastGalleryPage = lazy(() => import('@/pages/CastGalleryPage'));
const ActingAnglesPage=lazy(()=>import('./pages/ActingAnglesPage'));
const ConversationRehearsalPage = lazy(() => import("@/pages/ConversationRehearsalPage"));
const PerformanceStudioPage = lazy(() => import('@/pages/PerformanceStudioPage'));
const FreshSceneComparisonPage = lazy(() => import('@/pages/FreshSceneComparisonPage'));
const FurnitureStudioPage = lazy(() => import('@/pages/FurnitureStudioPage'));
const DirectingComparisonPage = lazy(() => import('@/pages/DirectingComparisonPage'));
const CompareDocumentsPage = lazy(() => import('@/pages/CompareDocumentsPage'));
const AnimationLabPage = lazy(() => import('@/pages/AnimationLabPage'));
const PerfectExcusePage = lazy(() => import('./pages/PerfectExcusePage'));
const ActingDemoPage = lazy(() => import('@/pages/ActingDemoPage'));
const TeacherDataPage = lazy(() => import('@/pages/TeacherDataPage'));
const AnimatedEpisodePage = lazy(() => import('@/pages/AnimatedEpisodePage'));
const GamePage = lazy(() => import('@/pages/GamePage'));
const PrinciplesPortfolioPage = lazy(() => import('@/pages/PrinciplesPortfolioPage'));
const EpisodePage = lazy(() => import('@/pages/EpisodePage'));
const ClassGamePage = lazy(() => import('@/pages/ClassGamePage'));
const TeachingStonePage = lazy(() => import('@/pages/TeachingStonePage'));
const LoginPage = lazy(() => import('@/pages/LoginPage').then(module => ({ default: module.LoginPage })));
const RegisterPage = lazy(() => import('@/pages/RegisterPage').then(module => ({ default: module.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('@/pages/ForgotPasswordPage').then(module => ({ default: module.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('@/pages/ResetPasswordPage').then(module => ({ default: module.ResetPasswordPage })));
const JoinClassPage = lazy(() => import('@/pages/JoinClassPage').then(module => ({ default: module.JoinClassPage })));
const DashboardPage = landingScreen(() => import('@/pages/DashboardPage').then(module => ({ default: module.DashboardPage })));

const MyVocabularyPage = lazy(() => import('@/pages/MyVocabularyPage'));
const FlashcardReviewPage = lazy(() => import('@/pages/FlashcardReviewPage').then(module => ({ default: module.FlashcardReviewPage })));
const PronunciationDemo=lazy(()=>import('@/pages/PronunciationDemo'));
const AtlasPreviewPage=lazy(()=>import('@/pages/AtlasPreviewPage'));
const SourceDeskPage=lazy(()=>import('@/pages/SourceDeskPage'));
const DecksListPage=lazy(()=>import('@/pages/DecksListPage').then(m=>({default:m.DecksListPage})));
const DiscussionsListPage = lazy(() => import('@/pages/DiscussionsListPage').then(module => ({ default: module.DiscussionsListPage })));
const DiscussionPage = lazy(() => import('@/pages/DiscussionPage').then(module => ({ default: module.DiscussionPage })));
const QuizzesPage = lazy(() => import('@/pages/QuizzesPage').then(module => ({ default: module.QuizzesPage })));
const QuizTakingPage = lazy(() => import('@/pages/QuizTakingPage').then(module => ({ default: module.QuizTakingPage })));
const LessonsPage = lazy(() => import('@/pages/LessonsPage').then(module => ({ default: module.LessonsPage })));
const NotesPage = landingScreen(() => import('@/pages/NotesPage').then(module => ({ default: module.NotesPage })));
const WritingPage = lazy(() => import('@/pages/WritingPage').then(module => ({ default: module.WritingPage })));
const LivePresentationPage = lazy(() => import('@/pages/LivePresentationPage').then(module => ({ default: module.LivePresentationPage })));
const TextsPage = lazy(() => import('@/pages/TextsPage').then(module => ({ default: module.TextsPage })));
const TextReaderPage = lazy(() => import('@/pages/TextReaderPage').then(module => ({ default: module.TextReaderPage })));
const TextPublicReaderPage = lazy(() => import('@/pages/TextReaderPage').then(module => ({ default: module.TextPublicReaderPage })));
const ReadingDiscussionPage = lazy(() => import('@/pages/ReadingDiscussionPage').then(module => ({ default: module.ReadingDiscussionPage })));
const PeerReviewPage = lazy(() => import('@/pages/PeerReviewPage').then(module => ({ default: module.PeerReviewPage })));
const StudentProgressPage = lazy(() => import('@/pages/StudentProgressPage').then(module => ({ default: module.StudentProgressPage })));
const ClassesListPage = lazy(() => import('@/pages/ClassesListPage').then(module => ({ default: module.ClassesListPage })));
const ClassDetailPage = lazy(() => import('@/pages/ClassDetailPage').then(module => ({ default: module.ClassDetailPage })));
const ClassSessionPage = lazy(() => import('@/pages/ClassSessionPage').then(module => ({ default: module.ClassSessionPage })));
const TodayNotesPage = lazy(() => import('@/pages/TodayNotesPage').then(module => ({ default: module.TodayNotesPage })));
const TextPresentPage = lazy(() => import('@/pages/teacher/TextPresentPage').then(module => ({ default: module.TextPresentPage })));
const ClassTimerPage = lazy(() => import('@/pages/teacher/ClassTimerPage').then(module => ({ default: module.ClassTimerPage })));

const ParticipationReportPage = lazy(() => import('@/pages/ParticipationReportPage').then(module => ({ default: module.ParticipationReportPage })));
const FlashcardAnalyticsPage = lazy(() => import('@/pages/FlashcardAnalyticsPage').then(module => ({ default: module.FlashcardAnalyticsPage })));
const ImportDeckPage = lazy(() => import('@/pages/ImportDeckPage').then(module => ({ default: module.ImportDeckPage })));
const CreateClassPage = lazy(() => import('@/pages/teacher/CreateClassPage').then(module => ({ default: module.CreateClassPage })));
const AddClassCardsPage = lazy(() => import('@/pages/teacher/AddClassCardsPage').then(module => ({ default: module.AddClassCardsPage })));

const CreateDeckPage = lazy(() => import('@/pages/teacher/CreateDeckPage').then(module => ({ default: module.CreateDeckPage })));
const DeckPresentPage = lazy(() => import('@/pages/teacher/DeckPresentPage').then(module => ({ default: module.DeckPresentPage })));
const TeacherSettingsPage = lazy(() => import('@/pages/TeacherSettingsPage').then(module => ({ default: module.TeacherSettingsPage })));
const PlannerPage = lazy(() => import('@/pages/PlannerPage').then(module => ({ default: module.PlannerPage })));
const PlanningPage = landingScreen(() => import('@/pages/teacher/PlanningPage').then(module => ({ default: module.PlanningPage })));
const PlanningUnitsPage = lazy(() => import('@/pages/PlanningUnitsPage').then(module => ({ default: module.PlanningUnitsPage })));
const PlannerLessonPage = lazy(() => import('@/pages/PlannerLessonPage').then(module => ({ default: module.PlannerLessonPage })));
const PlannerPrintPage = lazy(() => import('@/pages/PlannerPrintPage').then(module => ({ default: module.PlannerPrintPage })));


function preloadLandingPage(path: string) {
  // Only fetch public code here. ProtectedRoute and useNotes still gate the notebook.
  const route = path.split('?')[0];
  if (route === '/notes') void NotesPage.preload().catch(() => {});
  if (route === '/brainstorming') void PlanningPage.preload().catch(() => {});
  if (route === '/dashboard') void DashboardPage.preload().catch(() => {});
}
preloadLandingPage(window.location.hash.slice(1));

function ProtectedRoute({ children }: { children: ReactNode }) {
  const location=useLocation();
  const { user, loading } = useAuth();

  if (loading) return <OpeningBook />;

  if (!user) {
    return <Navigate to="/login" state={{from:location.pathname}} replace />;
  }

  return <AppLayout><Suspense fallback={<OpeningBook />}>{children}</Suspense></AppLayout>;
}

function ReadingRoute() {
  const {user,loading}=useAuth();
  if(loading)return <p className="p-6">Loading…</p>;
  return user?<AppLayout><TextReaderPage/></AppLayout>:<TextPublicReaderPage/>;
}

function TeacherRoute({ children }: { children: ReactNode }) {
  const { user, isTeacher } = useAuth();
  if (!user || !isTeacher) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

/** Signed-in teacher route rendered without the app chrome (slideshow, projector views). */
function FullscreenTeacherRoute({ children }: { children: ReactNode }) {
  const { user, isTeacher, loading } = useAuth();
  if (loading) return <OpeningBook />;
  if (!user) return <Navigate to="/login" replace />;
  if (!isTeacher) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: ReactNode }) {
  const location=useLocation();
  const { user, loading } = useAuth();
  if (loading) return <OpeningBook />;
  if (user) return <Navigate to={sharedReadingDestination(location.state)||landingPage(user)} replace />;
  return <>{children}</>;
}

function HomeRoute() {
  const { user, loading } = useAuth();
  const destination = user && landingPage(user);
  useEffect(() => {
    if (destination) preloadLandingPage(destination);
  }, [destination]);
  if (loading) return <OpeningBook />;
  if (!destination) return <Navigate to="/login" replace />;
  return <Navigate to={destination} replace />;
}

export default function App() {
  return (
    <HashRouter>
      <AuthProvider preload={preloadLandingPage}>
        <RouteLoadBoundary>
        <Suspense fallback={<OpeningBook />}>
        <Routes>
          <Route path="/practice/atlas/:slug" element={<Suspense fallback={<p>Opening atlas…</p>}><AtlasPreviewPage/></Suspense>}/>
          <Route path="/decks/:deckId/explore" element={<ProtectedRoute><Suspense fallback={<p>Opening sources…</p>}><AtlasPreviewPage/></Suspense></ProtectedRoute>}/>
          <Route path="/practice/pronunciation/:locale" element={<Suspense fallback={<p>Opening practice deck…</p>}><PronunciationDemo/></Suspense>}/>
          <Route path="/quixote" element={<Suspense fallback={<p>Opening the book…</p>}><PublicQuixotePage/></Suspense>} />
          <Route path="/quixote/:slug" element={<Suspense fallback={<p>Opening the book…</p>}><PublicQuixotePage/></Suspense>} />
          <Route path="/ethics" element={<Suspense fallback={<p>Loading adventures…</p>}><PublicEthicsPage/></Suspense>} />
          <Route path="/ethics/:slug" element={<Suspense fallback={<p>Loading adventure…</p>}><PublicEthicsPage/></Suspense>} />
          <Route path="/game/public/:shareId" element={<Suspense fallback={<p>Loading episode…</p>}><PublicEpisodePage/></Suspense>} />
          <Route path="/game/story-preview/:slug" element={<Suspense fallback={<p>Loading episode…</p>}><StoryPreviewPage/></Suspense>} />
          <Route path="/game/scene-beats" element={<Suspense fallback={<p>Loading scene beats…</p>}><SceneBeatsPage/></Suspense>} />
          <Route path="/game/cast" element={<Suspense fallback={<p>Loading the cast…</p>}><CastGalleryPage/></Suspense>} />
          <Route path="/game/acting-angles" element={<Suspense fallback={<p>Loading rehearsal…</p>}><ActingAnglesPage/></Suspense>} />
          <Route path="/game/animation-lab" element={<Suspense fallback={<p>Loading animation comparison…</p>}><AnimationLabPage/></Suspense>} />
          <Route path="/game/conversation-rehearsal" element={<Suspense fallback={<p>Opening screening room…</p>}><ConversationRehearsalPage/></Suspense>} />
          <Route path="/game/performance-studio" element={<Suspense fallback={<p>Opening rehearsal…</p>}><PerformanceStudioPage/></Suspense>} />
          <Route path="/game/supporting-documents-comparison" element={<Suspense fallback={<p>Opening comparison…</p>}><CompareDocumentsPage/></Suspense>} />
          <Route path="/game/the-interview" element={<Suspense fallback={<p>Opening The Interview…</p>}><PerfectExcusePage key="the-interview" edition="the-interview"/></Suspense>} />
          <Route path="/game/chair-rehearsal" element={<Suspense fallback={<p>Opening chair rehearsal…</p>}><FurnitureStudioPage/></Suspense>} />
          <Route path="/game/fresh-scene-comparison" element={<Suspense fallback={<p>Opening the screening room…</p>}><FreshSceneComparisonPage/></Suspense>} />
          <Route path="/game/after-you" element={<Suspense fallback={<p>Opening After You…</p>}><PerfectExcusePage key="after-you" edition="after-you"/></Suspense>} />
          <Route path="/game/the-empty-chair" element={<Suspense fallback={<p>Opening The Empty Chair…</p>}><PerfectExcusePage key="empty-chair" edition="empty-chair"/></Suspense>} />
          <Route path="/game/directing-comparison" element={<Suspense fallback={<p>Opening the directing comparison…</p>}><DirectingComparisonPage/></Suspense>} />
          <Route path="/game/the-emergency" element={<Suspense fallback={<p>Opening The Emergency…</p>}><PerfectExcusePage key="emergency" edition="the-emergency"/></Suspense>} />
          <Route path="/game/perfect-excuse" element={<Suspense fallback={<p>Opening Supporting Documents…</p>}><PerfectExcusePage/></Suspense>} />
          <Route path="/game/acting-demo" element={<Suspense fallback={<p>Loading Kevin…</p>}><ActingDemoPage/></Suspense>} />
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
          <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Public: works signed out (sign up + enrol) and signed in (enrol only) */}
          <Route path="/join" element={<JoinClassPage />} />
          <Route path="/join/:code" element={<JoinClassPage />} />

          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />

          <Route path="/discussions" element={<ProtectedRoute><DiscussionsListPage /></ProtectedRoute>} />
          <Route path="/discussions/texts/:textId/:classId" element={<ProtectedRoute><ReadingDiscussionPage /></ProtectedRoute>} />
          <Route path="/discussions/:sessionId" element={<ProtectedRoute><DiscussionPage /></ProtectedRoute>} />

          <Route path="/quizzes" element={<ProtectedRoute><QuizzesPage /></ProtectedRoute>} />
          <Route path="/quizzes/:quizId/take" element={<ProtectedRoute><QuizTakingPage /></ProtectedRoute>} />

          <Route path="/knowledge-gym" element={<ProtectedRoute><KnowledgeGymPage /></ProtectedRoute>} />
          <Route path="/lessons" element={<ProtectedRoute><LessonsPage /></ProtectedRoute>} />
          <Route path="/lessons/:classId/:lessonId" element={<ProtectedRoute><LessonsPage /></ProtectedRoute>} />
          <Route path="/notes" element={<ProtectedRoute><NotesPage /></ProtectedRoute>} />
          <Route path="/writing" element={<ProtectedRoute><WritingPage /></ProtectedRoute>} />
          <Route path="/presentations/:sessionId/live" element={<ProtectedRoute><LivePresentationPage /></ProtectedRoute>} />
          <Route path="/texts" element={<ProtectedRoute><TextsPage /></ProtectedRoute>} />
          <Route path="/texts/:textId" element={<ReadingRoute />} />
          <Route path="/texts/:textId/present" element={<FullscreenTeacherRoute><TextPresentPage /></FullscreenTeacherRoute>} />
          <Route path="/peer-reviews/:activityId" element={<ProtectedRoute><PeerReviewPage /></ProtectedRoute>} />

          <Route path="/vocabulary/:cardId?" element={<ProtectedRoute><Suspense fallback={<p>Opening My Vocabulary…</p>}><MyVocabularyPage/></Suspense></ProtectedRoute>}/>
          <Route path="/decks" element={<ProtectedRoute><Suspense fallback={<p role="status" className="p-4">Opening flashcards…</p>}><DecksListPage /></Suspense></ProtectedRoute>} />
          <Route path="/decks/:deckId/review" element={<ProtectedRoute><FlashcardReviewPage /></ProtectedRoute>} />
          <Route path="/decks/:deckId/sources" element={<ProtectedRoute><Suspense fallback={<p>Opening authoring desk…</p>}><SourceDeskPage/></Suspense></ProtectedRoute>} />
          <Route path="/decks/:deckId/present" element={<FullscreenTeacherRoute><DeckPresentPage /></FullscreenTeacherRoute>} />
          <Route path="/decks/import" element={<ProtectedRoute><ImportDeckPage /></ProtectedRoute>} />
          <Route path="/decks/new" element={<ProtectedRoute><CreateDeckPage /></ProtectedRoute>} />

          <Route path="/workshop" element={<ProtectedRoute><WorkshopPage/></ProtectedRoute>} />
          <Route path="/classes" element={<ProtectedRoute><ClassesListPage /></ProtectedRoute>} />
          <Route path="/classes/:classId/episodes/:episodeId" element={<ProtectedRoute><Suspense fallback={<p className="p-6">Opening episode…</p>}><PrivateEpisodeGate><EpisodePage /></PrivateEpisodeGate></Suspense></ProtectedRoute>} />
          <Route path="/create" element={<ProtectedRoute><TeacherRoute><CreatePage /></TeacherRoute></ProtectedRoute>} />
          <Route path="/create/:type" element={<ProtectedRoute><TeacherRoute><CreatePage /></TeacherRoute></ProtectedRoute>} />
          <Route path="/game/create" element={<ProtectedRoute><TeacherRoute><Suspense fallback={<p>Opening studio…</p>}><LegacyEpisodeCreate /></Suspense></TeacherRoute></ProtectedRoute>} />
          <Route path="/game/play/:assignmentId" element={<ProtectedRoute><Suspense fallback={<p>Opening episode…</p>}><AnimatedEpisodePage /></Suspense></ProtectedRoute>} />
          <Route path="/game/examples/:slug" element={<ProtectedRoute><TeacherRoute><Suspense fallback={<p>Opening episode…</p>}><EpisodeExamplePage/></Suspense></TeacherRoute></ProtectedRoute>} />
          <Route path="/read/:slug" element={<Suspense fallback={<p>Opening reading…</p>}><StoryReaderPage/></Suspense>} />
          <Route path="/chinese/downloads" element={<ProtectedRoute><ChineseWorkspace><Suspense fallback={<p>Checking this device…</p>}><OfflineStudy/></Suspense></ChineseWorkspace></ProtectedRoute>} />
          <Route path="/chinese" element={<ProtectedRoute><ChineseWorkspace /></ProtectedRoute>} />
          <Route path="/chinese/episodes/:slug" element={<ProtectedRoute><ChineseWorkspace><Suspense fallback={<p>Opening Mandarin story…</p>}><IndependentEpisodePage/></Suspense></ChineseWorkspace></ProtectedRoute>} />
          <Route path="/game/chinese/:slug" element={<ProtectedRoute><TeacherRoute><Suspense fallback={<p>Opening Mandarin story…</p>}><ChineseDemoPage/></Suspense></TeacherRoute></ProtectedRoute>} />
          <Route path="/game" element={<ProtectedRoute><Suspense fallback={<p className="p-6">Opening Episodes…</p>}><GamePage /></Suspense></ProtectedRoute>} />
          <Route path="/classes/:classId/principles" element={<ProtectedRoute><Suspense fallback={<p className="p-6">Opening portfolio…</p>}><PrinciplesPortfolioPage /></Suspense></ProtectedRoute>} />
          <Route path="/classes/:classId/game" element={<ProtectedRoute><Suspense fallback={<p className="p-6">Opening Episodes…</p>}><ClassGamePage /></Suspense></ProtectedRoute>} />
          <Route path="/classes/:classId/game/preview/teaching-stone" element={<ProtectedRoute><TeacherRoute><Suspense fallback={<p className="p-6">Opening teacher preview…</p>}><PrivateEpisodeGate stone><TeachingStonePage teacherPreview /></PrivateEpisodeGate></Suspense></TeacherRoute></ProtectedRoute>} />
          <Route path="/classes/:classId/teaching-stone" element={<ProtectedRoute><Suspense fallback={<p className="p-6">Opening the Teaching Stone…</p>}><PrivateEpisodeGate stone><TeachingStonePage /></PrivateEpisodeGate></Suspense></ProtectedRoute>} />
          <Route path="/classes/:classId" element={<ProtectedRoute><ClassDetailPage /></ProtectedRoute>} />
          <Route path="/classes/:classId/cards/new" element={<ProtectedRoute><TeacherRoute><AddClassCardsPage /></TeacherRoute></ProtectedRoute>} />
          <Route path="/classes/:classId/reports" element={<ProtectedRoute><TeacherRoute><ParticipationReportPage /></TeacherRoute></ProtectedRoute>} />
          <Route path="/classes/:classId/decks/:deckId/progress" element={<ProtectedRoute><TeacherRoute><FlashcardAnalyticsPage /></TeacherRoute></ProtectedRoute>} />
          <Route path="/classes/:classId/students/:studentId/progress" element={<ProtectedRoute><TeacherRoute><StudentProgressPage /></TeacherRoute></ProtectedRoute>} />
          <Route path="/classes/:classId/notes/today" element={<FullscreenTeacherRoute><TodayNotesPage /></FullscreenTeacherRoute>} />
          <Route path="/classes/:classId/notes/:sessionId/edit" element={<FullscreenTeacherRoute><TodayNotesPage /></FullscreenTeacherRoute>} />
          <Route path="/classes/:classId/poll" element={<ProtectedRoute><ClassPollPage /></ProtectedRoute>} />
          <Route path="/classes/:classId/timer" element={<FullscreenTeacherRoute><ClassTimerPage /></FullscreenTeacherRoute>} />

          <Route path="/teacher-access" element={<ProtectedRoute><TeacherAccessPage /></ProtectedRoute>} />
          <Route path="/data" element={<ProtectedRoute><TeacherRoute><Suspense fallback={<p>Loading data…</p>}><TeacherDataPage /></Suspense></TeacherRoute></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><TeacherRoute><TeacherSettingsPage /></TeacherRoute></ProtectedRoute>} />
          <Route path="/planner" element={<ProtectedRoute><TeacherRoute><PlannerAccess entry><PlannerPage /></PlannerAccess></TeacherRoute></ProtectedRoute>} />
          <Route path="/brainstorming" element={<ProtectedRoute><PlanningPage /></ProtectedRoute>} />
          <Route path="/planning" element={<ProtectedRoute><TeacherRoute><PlannerAccess><PlanningUnitsPage /></PlannerAccess></TeacherRoute></ProtectedRoute>} />
          <Route path="/planner/:planId/lessons/:lessonId" element={<ProtectedRoute><TeacherRoute><PlannerAccess><PlannerLessonPage /></PlannerAccess></TeacherRoute></ProtectedRoute>} />
          <Route path="/planner/:planId/print" element={<FullscreenTeacherRoute><PlannerAccess><PlannerPrintPage /></PlannerAccess></FullscreenTeacherRoute>} />

          <Route path="/sessions/:sessionId" element={<ProtectedRoute><ClassSessionPage /></ProtectedRoute>} />

          <Route path="/classes/new" element={<ProtectedRoute><TeacherRoute><CreateClassPage /></TeacherRoute></ProtectedRoute>} />

          <Route path="/" element={<HomeRoute />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
        </Suspense>
        </RouteLoadBoundary>
      </AuthProvider>
    </HashRouter>
  );
}
