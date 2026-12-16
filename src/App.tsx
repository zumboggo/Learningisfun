import { ChineseWorkspace } from '@/pages/ChineseWorkspace';
import { OpeningBook } from '@/components/common/LivingBook';
import { ClassPollPage } from '@/pages/ClassPollPage';
import {KnowledgeGymPage} from '@/pages/KnowledgeGymPage';
import CreatePage, {LegacyEpisodeCreate} from './pages/CreatePage';
import WorkshopPage from './pages/WorkshopPage';
import PrivateEpisodeGate from './components/teachers/PrivateEpisodeGate';
import PlannerAccess from './components/teachers/PlannerAccess';
import TeacherAccessPage from './pages/TeacherAccessPage';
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
import { lazy, Suspense } from 'react';
const TeachingStonePage = lazy(() => import('@/pages/TeachingStonePage'));
import { sharedReadingDestination } from '@/utils/text-share';
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { JoinClassPage } from '@/pages/JoinClassPage';
import { DashboardPage } from '@/pages/DashboardPage';

import { FlashcardReviewPage } from '@/pages/FlashcardReviewPage';
const DecksListPage=lazy(()=>import('@/pages/DecksListPage').then(m=>({default:m.DecksListPage})));
import { DiscussionsListPage } from '@/pages/DiscussionsListPage';
import { DiscussionPage } from '@/pages/DiscussionPage';
import { QuizzesPage } from '@/pages/QuizzesPage';
import { QuizTakingPage } from '@/pages/QuizTakingPage';
import { LessonsPage } from '@/pages/LessonsPage';
import { NotesPage } from '@/pages/NotesPage';
import { WritingPage } from '@/pages/WritingPage';
import { LivePresentationPage } from '@/pages/LivePresentationPage';
import { TextsPage } from '@/pages/TextsPage';
import { TextReaderPage, TextPublicReaderPage } from '@/pages/TextReaderPage';
import { ReadingDiscussionPage } from '@/pages/ReadingDiscussionPage';
import { PeerReviewPage } from '@/pages/PeerReviewPage';
import { StudentProgressPage } from '@/pages/StudentProgressPage';
import { ClassesListPage } from '@/pages/ClassesListPage';
import { ClassDetailPage } from '@/pages/ClassDetailPage';
import { ClassSessionPage } from '@/pages/ClassSessionPage';
import { TodayNotesPage } from '@/pages/TodayNotesPage';
import { TextPresentPage } from '@/pages/teacher/TextPresentPage';
import { ClassTimerPage } from '@/pages/teacher/ClassTimerPage';

import { ParticipationReportPage } from '@/pages/ParticipationReportPage';
import { FlashcardAnalyticsPage } from '@/pages/FlashcardAnalyticsPage';
import { ImportDeckPage } from '@/pages/ImportDeckPage';
import { CreateClassPage } from '@/pages/teacher/CreateClassPage';
import { AddClassCardsPage } from '@/pages/teacher/AddClassCardsPage';

import { CreateDeckPage } from '@/pages/teacher/CreateDeckPage';
import { DeckPresentPage } from '@/pages/teacher/DeckPresentPage';
import { TeacherSettingsPage } from '@/pages/TeacherSettingsPage';
import { PlannerPage } from '@/pages/PlannerPage';
import { PlanningPage } from '@/pages/teacher/PlanningPage';
import { PlanningUnitsPage } from '@/pages/PlanningUnitsPage';
import { PlannerLessonPage } from '@/pages/PlannerLessonPage';
import { PlannerPrintPage } from '@/pages/PlannerPrintPage';

import type { ReactNode } from 'react';
import { landingPage } from '@/utils/last-page';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const location=useLocation();
  const { user, loading } = useAuth();

  if (loading) return <OpeningBook />;

  if (!user) {
    return <Navigate to="/login" state={{from:location.pathname}} replace />;
  }

  return <AppLayout>{children}</AppLayout>;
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
  if (loading) return <OpeningBook />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={landingPage(user)} replace />;
}

export default function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <Routes>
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

          <Route path="/decks" element={<ProtectedRoute><Suspense fallback={<p role="status" className="p-4">Opening flashcards…</p>}><DecksListPage /></Suspense></ProtectedRoute>} />
          <Route path="/decks/:deckId/review" element={<ProtectedRoute><FlashcardReviewPage /></ProtectedRoute>} />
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
          <Route path="/chinese" element={<ProtectedRoute><ChineseWorkspace /></ProtectedRoute>} />
          <Route path="/chinese/episodes/:slug" element={<ProtectedRoute><ChineseWorkspace><Suspense fallback={<p>Opening Mandarin story…</p>}><ChineseDemoPage/></Suspense></ChineseWorkspace></ProtectedRoute>} />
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
      </AuthProvider>
    </HashRouter>
  );
}
