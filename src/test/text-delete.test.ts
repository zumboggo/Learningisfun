import { beforeEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({
  request: vi.fn(), removeText: vi.fn(), removeAssignments: vi.fn(), removeQueue: vi.fn(),
}));
vi.mock('@/services/learning-content.service', () => ({executeLearningContent: state.request}));
vi.mock('@/db/schema', () => ({db: {
  texts: {get: async () => ({$id:'reading',teacherId:'teacher'}), delete: state.removeText},
  text_assignments: {where: () => ({equals: () => ({delete: state.removeAssignments})})},
  sync_queue: {filter: () => ({delete: state.removeQueue})},
  transaction: async (...args: unknown[]) => (args.at(-1) as () => Promise<void>)(),
}}));
import { deleteText } from '@/services/text.service';
beforeEach(() => {vi.resetAllMocks();});
it('rejects deletion by someone other than the owner', async () => {
  await expect(deleteText('reading','student')).rejects.toThrow('Only the text creator');
  expect(state.request).not.toHaveBeenCalled();
});
it('keeps the local reading and assignments when the server rejects deletion', async () => {
  state.request.mockRejectedValue(new Error('Connection unavailable'));
  await expect(deleteText('reading','teacher')).rejects.toThrow('Connection unavailable');
  expect(state.removeText).not.toHaveBeenCalled();
  expect(state.removeAssignments).not.toHaveBeenCalled();
});
it('removes local access and pending edits after confirmed server deletion', async () => {
  state.request.mockResolvedValue({ok:true});
  await deleteText('reading','teacher');
  expect(state.request).toHaveBeenCalledWith({action:'mutate',collection:'texts',operation:'delete',id:'reading',data:{}});
  expect(state.removeText).toHaveBeenCalledWith('reading');
  expect(state.removeAssignments).toHaveBeenCalledOnce();
  expect(state.removeQueue).toHaveBeenCalledOnce();
});
