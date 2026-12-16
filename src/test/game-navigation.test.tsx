import {afterEach,it,expect,vi} from 'vitest';
import {render,screen,cleanup,within,fireEvent} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
const auth=vi.hoisted(()=>({user:{$id:'u',role:'student',name:'User'},isTeacher:false,isParent:false,viewAsStudent:false,logout:vi.fn(),setViewAsStudent:vi.fn()}));
vi.mock('@/contexts/AuthContext',()=>({useAuth:()=>auth}));
vi.mock('@/hooks/useSyncStatus',()=>({useSyncStatus:()=>({})}));
vi.mock('@/hooks/useOnlineStatus',()=>({useOnlineStatus:()=>true}));
vi.mock('@/components/layout/SyncIndicator',()=>({SyncIndicator:()=>null}));
import {AppLayout} from '@/components/layout/AppLayout';
afterEach(cleanup);
it('puts Episodes in student floating navigation and marks it active',()=>{auth.isTeacher=false;auth.isParent=false;render(<MemoryRouter initialEntries={['/game']}><AppLayout>Library</AppLayout></MemoryRouter>);const link=screen.getByRole('link',{name:'Episodes'});expect(link).toHaveAttribute('href','/game');expect(link).toHaveClass('student-floating-nav-item-active');expect(link.closest('nav')).toHaveClass('student-floating-nav');});
it('opens Episodes in Library and gives teachers five primary destinations',()=>{
  auth.isTeacher=true;auth.isParent=false;
  render(<MemoryRouter initialEntries={['/game']}><AppLayout>Library</AppLayout></MemoryRouter>);
  const dock = within(screen.getByRole('navigation',{name:'Teaching navigation'}));
  expect(dock.getAllByRole('link')).toHaveLength(5);
  expect(dock.getByRole('link',{name:'Library'})).toHaveAttribute('aria-current','page');
  expect(screen.getByRole('link',{name:'Episodes'})).toHaveAttribute('aria-current','page');
});
it('does not add game access to parent navigation',()=>{auth.isTeacher=false;auth.isParent=true;render(<MemoryRouter><AppLayout>Library</AppLayout></MemoryRouter>);expect(screen.queryByRole('link',{name:'Episodes'})).not.toBeInTheDocument();});
it('puts Planner last in student navigation and marks it active',()=>{auth.isTeacher=false;auth.isParent=false;render(<MemoryRouter initialEntries={['/brainstorming']}><AppLayout>Planner</AppLayout></MemoryRouter>);const link=screen.getByRole('link',{name:'Planner'});expect(link).toHaveAttribute('href','/brainstorming');expect(link).toHaveAttribute('aria-current','page');expect(link.closest('nav')?.lastElementChild).toBe(link);});
it('keeps Planner out of parent navigation',()=>{auth.isTeacher=false;auth.isParent=true;render(<MemoryRouter><AppLayout>Home</AppLayout></MemoryRouter>);expect(screen.queryByRole('link',{name:'Planner'})).not.toBeInTheDocument();});
it.each([
  ['/planning', 'Plan', 'Weekly plans', 'Boards'],
  ['/teacher-access', 'Settings', 'Settings', 'Data'],
])('groups %s and switches views', (path, section, current, other) => {
  auth.isTeacher = true;
  auth.isParent = false;
  render(<MemoryRouter initialEntries={[path]}><AppLayout>Content</AppLayout></MemoryRouter>);
  const views = within(screen.getByRole('navigation', {name: section + ' views'}));
  expect(views.getByRole('link', {name: current})).toHaveAttribute('aria-current', 'page');
  fireEvent.click(views.getByRole('link', {name: other}));
  expect(views.getByRole('link', {name: other})).toHaveAttribute('aria-current', 'page');
});

it('shows Chinese only for the personal workspace owner in teacher mode', async () => {
  const { PERSONAL_WORKSPACE_OWNER_ID } = await import('@/services/personal-workspace');
  const original = { ...auth.user };
  try {
    auth.user.role = 'teacher';
    auth.isTeacher = true;
    const workspace = () => <MemoryRouter initialEntries={['/brainstorming']}><AppLayout>Board</AppLayout></MemoryRouter>;
    const { rerender } = render(workspace());
    expect(screen.queryByRole('link', { name: 'Chinese' })).toBeNull();
    auth.user.$id = PERSONAL_WORKSPACE_OWNER_ID;
    rerender(workspace());
    expect(screen.getByRole('link', { name: 'Chinese' })).toHaveAttribute('href', '/chinese');
    auth.isTeacher = false;
    rerender(workspace());
    expect(screen.queryByRole('link', { name: 'Chinese' })).toBeNull();
  } finally {
    Object.assign(auth.user, original);
    auth.isTeacher = false;
  }
});
