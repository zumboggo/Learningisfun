import type { Encounters } from './encounters';
import { encounterDefaults } from './encounters';
import type { ChineseLine } from './ChineseReading';
import type { EpisodeEdition } from '@/services/episode-edition';
import type { ReaderAction } from '@/services/reader-preferences';
export const modes = [
  'Enjoy the Story',
  'Learn the Language',
  'Listening Immersion',
] as const;
export type Experience = (typeof modes)[number];
export const assistanceModes = [
  'full',
  'adaptive',
  'gentle',
  'independent',
] as const;
export type Assistance = (typeof assistanceModes)[number];
export function forExperience(mode: Experience): Encounters {
  const e = encounterDefaults();
  if (mode === 'Learn the Language') return e;
  return {
    ...e,
    count: 1,
    items: [
      {
        characters: mode !== 'Listening Immersion',
        pinyin: mode === 'Enjoy the Story',
        gloss: false,
        audio: true,
      },
      ...e.items.slice(1),
    ],
  };
}
export interface IndependentControls {
  edition: EpisodeEdition;
  mode: Experience;
  assistance: Assistance;
  encounters: Encounters;
  keys: Record<ReaderAction, string>;
  pauseKey: string;
  choiceKeys: string[];
  automaticallyRead: boolean;
  position?: number;
  onPosition: (n: number) => void;
  onEnter: () => void;
  onMode: (m: Experience) => void;
  onAssistance: (s: Assistance) => void;
  onEncounters: (v: Encounters) => void;
  onRead: (on: boolean) => void;
  support: (g: ChineseLine['interlinear'][number]) => {
    pinyin: boolean;
    gloss: boolean;
  };
  audio: (ref: string, signal: AbortSignal) => Promise<Blob>;
  poster?: string;
  video?: string;
  saveLine: (cursor: number) => void;
}
