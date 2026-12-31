import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { db, selectAccountDatabase, SIGN_OUT_LOCK } from '@/db/schema';
import { NOTES_OWNER_ID } from '@/features/notes/model';
import { NotesStore } from '@/features/notes/store';
import { useNotes } from '@/features/notes/use-notes';
import { getCachedUser, getCurrentUser } from '@/services/auth.service';
import { landingPage } from '@/utils/last-page';

const api = vi.hoisted(() => ({
  identity: vi.fn(), profile: vi.fn(), access: vi.fn(), list: vi.fn(), listeners: vi.fn(),
  workshop: vi.fn(), classes: vi.fn(),
}));
vi.mock('@/lib/appwrite', () => ({
  account: { get: api.identity }, client: {}, DATABASE_ID: '', COLLECTIONS: {},
  FUNCTION_IDS: { learningContent: 'learning-content' },
  functions: { createExecution: async (id: string, json: string) => {
    const { action } = JSON.parse(json);
    if (id === 'learning-content' && action === 'selfProfile') return api.profile();
    if (id === 'private-notes' && action === 'access') return api.access();
    if (id === 'private-notes' && action === 'list') return api.list();
    if (action === 'readWorkshopAccess') return api.workshop();
    throw Error('Unexpected request ' + action);
  } },
}));
vi.mock('@/services/sync.service', () => ({ setupSyncListeners: api.listeners }));
vi.mock('@/services/class.service', () => ({ syncClassesFromServer: api.classes }));
vi.mock('@/services/class-material-refresh.service', () => ({ syncClassMaterials: vi.fn() }));
vi.mock('@/services/flashcard-cache', () => ({ invalidateDeckCards: vi.fn(), refreshDueDeckCards: vi.fn() }));
vi.mock('@/services/private-episode-content', () => ({ clearPrivateEpisodeMemory: vi.fn() }));

const owner = { $id: NOTES_OWNER_ID, role: 'teacher' as const, email: 'teacher@example.invalid',
  name: 'Teacher', createdAt: '', deviceId: 'test', lastSyncAt: '' };
const response = (body: unknown) => ({ responseBody: JSON.stringify(body), responseStatusCode: 200 });
function gate() {
  let finish!: () => void;
  const ready = new Promise<void>(resolve => { finish = resolve; });
  return { ready, finish };
}
function Editor() {
  const { store, error } = useNotes();
  return <p>{error || (store ? 'Open' : 'Checking Notes')}</p>;
}
function Launch() {
  const { loading, user } = useAuth();
  if (loading || !user) return <p>{loading ? 'Checking account' : 'Signed out'}</p>;
  return <Routes>
    <Route path="/" element={<Navigate to={landingPage(user)} replace />} />
    <Route path="/notes" element={<Editor />} />
    <Route path="*" element={<p>Other view</p>} />
  </Routes>;
}
const preload = vi.fn();
function start() {
  return render(<HashRouter><AuthProvider preload={preload}><Launch /></AuthProvider></HashRouter>);
}

beforeEach(async () => {
  window.history.replaceState(null, '', '/Learningisfun/');
  localStorage.removeItem(SIGN_OUT_LOCK);
  await selectAccountDatabase(owner.$id);
  await db.users.put(owner);
  await db.app_metadata.put({ key: 'currentUserId', value: owner.$id });
  await db.app_metadata.bulkDelete(['sync:account:' + owner.$id, 'sync-attempt:account:' + owner.$id]);
  vi.clearAllMocks();
  api.workshop.mockResolvedValue(response({ owner: true }));
  api.identity.mockResolvedValue(owner);
  api.profile.mockResolvedValue(response({ profile: owner }));
  api.access.mockResolvedValue(response({ allowed: true }));
  api.list.mockResolvedValue(response({ operations: [], cursor: '', more: false }));
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); localStorage.removeItem(SIGN_OUT_LOCK); });

it('starts all three checks together, then requires the verified account and permission even on focus', async () => {
  const identity = gate(), profile = gate(), access = gate();
  api.identity.mockReturnValueOnce(identity.ready.then(() => owner));
  api.profile.mockReturnValueOnce(profile.ready.then(() => response({ profile: owner })));
  api.access.mockReturnValueOnce(access.ready.then(() => response({ allowed: true })));
  const open = vi.spyOn(NotesStore.prototype, 'init');
  start();
  await waitFor(() => expect(api.access).toHaveBeenCalledTimes(1));
  expect(api.identity).toHaveBeenCalledTimes(1);
  expect(api.profile).toHaveBeenCalledTimes(1);
  expect(preload).toHaveBeenCalledWith('/notes');
  expect(api.listeners).not.toHaveBeenCalled();
  expect(screen.getByText('Checking account')).toBeInTheDocument();
  identity.finish();
  profile.finish();
  await screen.findByText('Checking Notes');
  expect(api.listeners).toHaveBeenCalledTimes(1);
  expect(api.workshop).not.toHaveBeenCalled();
  expect(api.classes).not.toHaveBeenCalled();
  fireEvent.focus(window);
  fireEvent(window, new Event('online'));
  expect(open).not.toHaveBeenCalled();
  expect(api.list).not.toHaveBeenCalled();
  access.finish();
  await screen.findByText('Open');
  expect(api.workshop).not.toHaveBeenCalled();
  expect(api.classes).not.toHaveBeenCalled();
  await waitFor(() => expect(api.list).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(api.classes).toHaveBeenCalledTimes(1), { timeout: 2500 });
  expect(api.workshop).toHaveBeenCalledTimes(1);
  expect(open).toHaveBeenCalledTimes(1);
  expect(api.access).toHaveBeenCalledTimes(1);
  window.location.hash = '#/other';
  await screen.findByText('Other view');
  api.access.mockResolvedValueOnce(response({ allowed: false }));
  window.location.hash = '#/notes';
  await screen.findByText('Notes access was not confirmed.');
  expect(api.access).toHaveBeenCalledTimes(2);
  expect(open).toHaveBeenCalledTimes(1);
});
it('releases classroom work on navigation even if permission has not returned', async () => {
  const access = gate();
  api.access.mockReturnValueOnce(access.ready.then(() => response({ allowed: true })));
  start();
  await screen.findByText('Checking Notes');
  expect(api.classes).not.toHaveBeenCalled();
  window.location.hash = '#/classes';
  await screen.findByText('Other view');
  await waitFor(() => expect(api.classes).toHaveBeenCalledTimes(1));
  expect(api.workshop).toHaveBeenCalledTimes(1);
  access.finish();
  expect(api.list).not.toHaveBeenCalled();
});
it('refreshes a direct classroom link without a Notes request', async () => {
  window.history.replaceState(null, '', '/Learningisfun/#/classes');
  start();
  await screen.findByText('Other view');
  await waitFor(() => expect(api.classes).toHaveBeenCalledTimes(1));
  expect(api.workshop).toHaveBeenCalledTimes(1);
  expect(api.access).not.toHaveBeenCalled();
});
it('discards early permission if the verified account changed', async () => {
  const other = { ...owner, $id: 'other-teacher' };
  api.identity.mockResolvedValueOnce(other);
  api.profile.mockResolvedValueOnce(response({ profile: other }));
  start();
  await screen.findByText('Other view');
  expect(api.access).toHaveBeenCalledTimes(1);
  expect(api.list).not.toHaveBeenCalled();
  expect(await getCachedUser()).toEqual(other);
});
it('honors a profile denial even with an unavailable identity server and a non-JSON reply', async () => {
  api.identity.mockRejectedValueOnce(Error('offline'));
  api.profile.mockResolvedValueOnce({ responseStatusCode: 403, responseBody: 'Forbidden' });
  start();
  await screen.findByText('Signed out');
  expect(await getCachedUser()).toBeNull();
  expect(api.list).not.toHaveBeenCalled();
});
it('honors an identity denial without waiting for a pending profile', async () => {
  const profile = gate();
  api.profile.mockReturnValueOnce(profile.ready.then(() => response({ profile: owner })));
  api.identity.mockRejectedValueOnce(Object.assign(Error('expired'), { code: 401 }));
  expect(await getCurrentUser()).toBeNull();
  profile.finish();
  expect(await getCachedUser()).toBeNull();
});
it('rejects mismatched server IDs instead of restoring the last account', async () => {
  api.identity.mockResolvedValueOnce({ $id: 'different-account' });
  expect(await getCurrentUser()).toBeNull();
  expect(await getCachedUser()).toBeNull();
});
it('does not open a notebook after sign-out while permission is pending', async () => {
  const access = gate();
  api.access.mockReturnValueOnce(access.ready.then(() => response({ allowed: true })));
  const open = vi.spyOn(NotesStore.prototype, 'init');
  start();
  await screen.findByText('Checking Notes');
  localStorage.setItem(SIGN_OUT_LOCK, 'signed-out');
  access.finish();
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(open).not.toHaveBeenCalled();
});
it('keeps prepared offline Notes usable without a network request', async () => {
  vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
  start();
  await screen.findByText('Open');
  expect(api.identity).not.toHaveBeenCalled();
  expect(api.profile).not.toHaveBeenCalled();
  expect(api.access).not.toHaveBeenCalled();
  expect(api.list).not.toHaveBeenCalled();
});
it('skips speculative checks when signed out', async () => {
  await db.app_metadata.delete('currentUserId');
  api.identity.mockRejectedValueOnce(Object.assign(Error('expired'), { code: 401 }));
  start();
  await screen.findByText('Signed out');
  expect(api.profile).not.toHaveBeenCalled();
  expect(api.access).not.toHaveBeenCalled();
});
