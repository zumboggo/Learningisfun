import Dexie, { type EntityTable } from 'dexie';
import type { JournalWriting } from '../../functions/learning-content/src/journal-engine.js';
import type { WritingAssessment } from '../../functions/learning-content/src/young-scoring.js';
export interface EpisodeAttempt {
  score?: number;
  attemptId: string;
  userId: string;
  classId: string;
  episode: string;
  version: number;
  assignmentId: string;
  choices: string[];
  journal?: JournalWriting;
  journalDraft?: JournalWriting;
  driverAttempts?: number[][];
  revision: number;
  status: 'active' | 'complete';
  preview: boolean;
  pending: boolean;
  createdAt: string;
  updatedAt: string;
}
export interface EpisodeWriting {
  id: string;
  userId: string;
  attemptId: string;
  mode: 'question' | 'feedback';
  text: string;
  answer?: string;
  assessment?: WritingAssessment;
  state: string;
  createdAt: string;
}
export interface JournalReflection {
  id: string;
  userId: string;
  classId: string;
  attemptId: string;
  episode: string;
  version: number;
  assignmentId: string;
  text: string;
  revision: number;
  editRevision: number;
  pending: boolean;
  updatedAt: string;
}
export const episodeDb = new Dexie('LearningIsFunEpisodes') as Dexie & {
  attempts: EntityTable<EpisodeAttempt, 'attemptId'>;
  writing: EntityTable<EpisodeWriting, 'id'>;
  reflections: EntityTable<JournalReflection, 'id'>;
};
episodeDb
  .version(1)
  .stores({
    attempts: 'attemptId,[userId+classId],userId,updatedAt',
    writing: 'id,[userId+attemptId],userId',
  });
episodeDb.version(2).stores({ reflections: 'id,[userId+classId],[userId+attemptId],userId' });
