import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openEdition } from '@/services/episode-download';
import { editionFor } from '@/services/episode-edition';
import { executeLearningContent } from '@/services/learning-content.service';
import { readAnimatedLibrary } from '@/services/use-animated-library';

vi.mock('@/services/learning-content.service', () => ({
  executeLearningContent: vi.fn(),
}));
vi.mock('@/services/use-animated-library', () => ({
  readAnimatedLibrary: vi.fn(),
}));

describe('private class episodes', () => {
  const cachesByName = new Map<string, Response>();
  const open = vi.fn(async (name: string) => ({
    match: async () => cachesByName.get(name),
  }));
  beforeEach(() => {
    vi.stubGlobal('caches', { open });
    vi.stubGlobal('fetch', vi.fn());
    cachesByName.clear();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('checks current class access before returning a prepared package online', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    vi.mocked(readAnimatedLibrary).mockResolvedValue({
      assignments: [],
      drafts: [],
    });
    cachesByName.set(
      'independent-episode:learner:supportive-22:first',
      new Response('{}'),
    );
    await expect(
      openEdition('learner', await editionFor('supportive-22', 'first')),
    ).rejects.toThrow('unavailable to this class');
    expect(readAnimatedLibrary).toHaveBeenCalledWith('learner');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('cannot open a different account’s prepared package offline', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    cachesByName.set(
      'independent-episode:learner:supportive-22:first',
      new Response('{}'),
    );
    await expect(
      openEdition(
        'another-learner',
        await editionFor('supportive-22', 'first'),
      ),
    ).rejects.toThrow('Prepare this class episode');
    expect(executeLearningContent).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects a class mismatch before the private package is rendered', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    vi.mocked(executeLearningContent).mockResolvedValue({
      assignment: { id: 'supportive-22', classId: 'other' },
    });
    await expect(
      openEdition('learner', await editionFor('supportive-22', 'first')),
    ).rejects.toThrow('Unexpected class episode');
    expect(fetch).not.toHaveBeenCalled();
  });
});
