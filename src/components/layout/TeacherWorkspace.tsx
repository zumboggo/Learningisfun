import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LivingBook } from '@/components/common/LivingBook';
import { useAuth } from '@/contexts/AuthContext';
import { canUseNotes } from '@/features/notes/model';
import { hasChineseWorkspace } from '@/services/personal-workspace';
import { useQuickSearch } from '@/features/notes/use-quick-search';
import './teacher-navigation.css';

const WorkspaceSearch=lazy(()=>import('@/features/notes/QuickSearch'));

type View = { label: string; to: string; aliases?: string[] };
const plan: View[] = [
  { label: 'Boards', to: '/brainstorming' },
  { label: 'Weekly plans', to: '/planner', aliases: ['/planning'] },
  { label: 'Notes', to: '/notes' },
];
const library: View[] = [
  { label: 'Texts', to: '/texts' }, { label: 'Discussions', to: '/discussions' },
  { label: 'Lessons', to: '/lessons' }, { label: 'Writing', to: '/writing', aliases: ['/peer-reviews'] },
  { label: 'Episodes', to: '/game' },
];
const study: View[] = [
  { label: 'Decks', to: '/decks' }, { label: 'Knowledge Gym', to: '/knowledge-gym', aliases: ['/quizzes'] },
];
const settings: View[] = [
  { label: 'Settings', to: '/settings', aliases: ['/teacher-access'] }, { label: 'Data', to: '/data' },
];
const sections = [
  { label: 'Plan', to: '/brainstorming', views: plan, icon: 'M3 7h18v14H3z M7 3v6m10-6v6M3 12h18' },
  { label: 'Classes', to: '/classes', views: [], icon: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M21 21v-2a4 4 0 0 0-3-3.9 M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 3.3a4 4 0 0 1 0 7.4' },
  { label: 'Library', to: '/texts', views: library, icon: 'M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15' },
  { label: 'Study', to: '/decks', views: study, icon: 'm2 8 10-5 10 5-10 5z M6 10v6q6 5 12 0v-6 M22 8v8' },
  { label: 'Create', to: '/create', views: [], icon: 'm4 16 12-12a2 2 0 0 1 4 4L8 20l-5 1z M14 6l4 4' },
];

function matches(path: string, view: View) {
  return [view.to, ...(view.aliases || [])].some(to => path === to || path.startsWith(to + '/'));
}

export function TeacherWorkspace({ children, accountStatus, quiet }: { children: ReactNode; accountStatus: ReactNode; quiet: boolean }) {
  const { user, setViewAsStudent, logout } = useAuth();
  const { pathname } = useLocation();
  const quick=useQuickSearch(canUseNotes(user)&&!/^\/(notes|brainstorming)\/?$/.test(pathname));
  const personal = hasChineseWorkspace(user);
  const chinese = personal && matches(pathname, { to: '/chinese', label: 'Chinese' });
  const path = /^\/classes\/[^/]+\/(episodes|game|teaching-stone)(\/|$)/.test(pathname) ? '/game' : pathname;
  const section = sections.find(item => matches(path, item) || item.views.some(view => matches(path, view)));
  const inSettings = settings.some(view => matches(path, view));
  const views = (inSettings ? settings : section?.views || []).filter(view => view.to !== '/notes' || canUseNotes(user));

  const [sidebarOpen, setSidebarOpen] = useState(() => {
    try { return localStorage.getItem('teacher-sidebar-collapsed') !== 'true'; }
    catch { return true; }
  });
  function toggleSidebar() {
    setSidebarOpen(!sidebarOpen);
    try { localStorage.setItem('teacher-sidebar-collapsed', String(sidebarOpen)); }
    catch { /* The control also works without device storage. */ }
  }

  return <div className={'teacher-shell workbench' + (chinese ? ' chinese-workspace' : '') + (sidebarOpen ? '' : ' sidebar-closed')}>
    {quick.open&&<Suspense fallback={null}><WorkspaceSearch close={()=>quick.setOpen(false)}/></Suspense>}
    <header className="workbench-head" data-app-chrome>
      <div className="workbench-bar">
        <div className="workbench-home">
          {!chinese && <button className="rail-trigger" aria-expanded={sidebarOpen} aria-controls="teaching-navigation"
            aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'} onClick={toggleSidebar}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg>
          </button>}
          <Link className="workbench-brand" to="/brainstorming" aria-label="Learning is Fun home"><LivingBook /><span>Learning is Fun</span></Link>
        </div>
        {personal && <nav className="workspace-switch" aria-label="Workspace">
          <Link to="/brainstorming" aria-current={!chinese ? 'page' : undefined}>Teaching</Link>
          <Link to="/chinese" aria-current={chinese ? 'page' : undefined}>Chinese</Link>
        </nav>}
        {!personal && <span className="workbench-title">Teaching</span>}
        <button className="account-trigger" aria-label="Account options" popoverTarget="teacher-account">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="9" r="3"/><path d="M5 19c1-6 13-6 14 0"/></svg>
        </button>
        <div key={pathname} className="teacher-account" id="teacher-account" popover="auto">
          <strong>{user?.name}</strong>
          <Link to="/settings">Settings</Link><Link to="/data">Data</Link>
          <button onClick={() => setViewAsStudent(true)}>View as student</button>
          {accountStatus}
          <button onClick={() => void logout()}>Sign out</button>
        </div>
      </div>
      {views.length > 0 && <nav key={section?.label || 'settings'} aria-label={(section?.label || 'Settings') + ' views'} className="workbench-views">
        {views.map(view => <Link key={view.to} to={view.to} aria-current={matches(path, view) ? 'page' : undefined}>{view.label}</Link>)}
      </nav>}
      {chinese && pathname !== '/chinese' && <nav className="workbench-views" aria-label="Chinese views"><Link to="/chinese">{pathname === '/chinese/downloads' ? '← Chinese workspace' : '← Mandarin episodes'}</Link></nav>}
    </header>
    <main className={quiet ? 'workbench-content' : 'workbench-content teacher-workspace'}>{children}</main>
    {!chinese && <nav id="teaching-navigation" className="workbench-dock" aria-label="Teaching navigation" data-app-chrome>
      {sections.map(item => <Link key={item.to} to={item.to} aria-current={item === section ? 'page' : undefined}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={item.icon}/></svg><span>{item.label}</span>
      </Link>)}
    </nav>}
  </div>;
}
