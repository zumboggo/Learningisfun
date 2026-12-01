import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { MyResponses } from '@/components/classes/MyResponses';
import { currentReadingWeek } from '@/services/reading-discussion.service';
import { STONE_CLASS_ID } from '@/services/stone.service';

const mocks = vi.hoisted(() => ({ entries: [] as unknown[], readings: vi.fn(), library: vi.fn(), invalidate: vi.fn() }));
vi.mock('dexie-react-hooks', () => ({ useLiveQuery: () => mocks.entries }));
vi.mock('@/services/learning-content.service', () => ({ executeLearningContent: mocks.readings }));
vi.mock('@/services/use-animated-library', () => ({ readAnimatedLibrary: mocks.library, invalidateAnimatedLibrary: mocks.invalidate }));
vi.mock('@/services/ethics-portfolio.service', () => ({ localEntries: vi.fn(), readPortfolio: vi.fn() }));
vi.mock('@/components/GameLaunchLink', async () => ({ GameLaunchLink: (await import('react-router-dom')).Link }));
vi.mock('@/components/WorkshopLink', async () => ({ WorkshopLink: (await import('react-router-dom')).Link }));

afterEach(cleanup);

it('includes completed notebooks in All and keeps only unfinished notebooks in Unfinished', async () => {
 mocks.entries = [{ submitted: true, answers: ['one','two','three'], source: { kind: 'episode-notes', format: 'animated', episode: 'done' } }];
 mocks.entries.push({ submitted: true, answers: ['first', ' ', 'third'], source: { kind: 'episode-notes', format: 'animated', episode: 'active' } });
 mocks.readings.mockImplementation(async body => body.action === 'listMyReadingResponses' ? {responses: []} : { readings: [
  { id: 'reading', textId: 'text', classId: STONE_CLASS_ID, title: 'A reading', date: currentReadingWeek(), questions: 0, replies: 1, quoteRequired: true, assignedReplies: 0 },
 ] });
 mocks.library.mockResolvedValue({ assignments: [
  { id: 'active', assignmentId: 'active-assignment', classId: STONE_CLASS_ID, title: 'Assigned notebook', releaseAt: currentReadingWeek(), notebookAssigned: true },
  { id: 'resource', assignmentId: 'resource-assignment', classId: STONE_CLASS_ID, title: 'Optional episode' },
  { id: 'done', assignmentId: 'new-edition', classId: STONE_CLASS_ID, title: 'Already submitted', releaseAt: currentReadingWeek(), notebookAssigned: true },
 ] });
 render(<MemoryRouter><MyResponses classId={STONE_CLASS_ID} userId="student" /></MemoryRouter>);
 const toggle = screen.getByRole('button', { name: /My Responses/ });
 expect(toggle).toHaveAttribute('aria-expanded', 'false');
 expect(screen.queryByRole('link')).toBeNull();
 fireEvent.click(toggle);
 const panel = within(screen.getByRole('region', { name: /My responses/ }));
 expect(await panel.findByRole('link', { name: 'Write' })).toHaveAttribute('href', `/discussions/texts/text/${STONE_CLASS_ID}`);
 expect(panel.getByText(/1 reply with a quote left/)).toBeVisible();
 expect(panel.getAllByRole('link', { name: 'Edit notebook' })[0]).toHaveAttribute('href', '/game/play/active-assignment?notebook=1');
 expect(panel.getByText('Unfinished notebook')).toBeVisible();
 expect(panel.queryByText('Optional episode')).toBeNull();
 expect(panel.getByText('Already submitted')).toBeVisible();
 fireEvent.click(panel.getByRole('button', {name: 'Unfinished'}));
 expect(panel.queryByText('Already submitted')).toBeNull();
 fireEvent.click(toggle);
 expect(toggle).toHaveAttribute('aria-expanded', 'false');
 expect(panel.queryByRole('link')).toBeNull();
 fireEvent.click(toggle);
 expect(panel.getAllByRole('link')).toHaveLength(2);
 mocks.readings.mockImplementation(async body => body.action === 'listMyReadingResponses' ? {responses: []} : { readings: [] });
 mocks.library.mockResolvedValue({ assignments: [] });
 fireEvent(window, new CustomEvent('class-materials-refreshed', { detail: STONE_CLASS_ID }));
 expect(await panel.findByText('No unfinished work this week.')).toBeVisible();
});
