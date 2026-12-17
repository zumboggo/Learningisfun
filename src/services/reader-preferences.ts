import {
  themes,
  defaultKeys,
  normalizedKey,
  validKey,
} from './study-preferences';
export { themes, normalizedKey, validKey };
export const readingKeys = {
  next: defaultKeys.next,
  previous: defaultKeys.previous,
  play: 'Space',
  replay: defaultKeys.replay,
  pinyin: 'i',
  gloss: 'm',
  translation: 't',
  continuous: 'l',
  flow: defaultKeys.flow,
  preferences: 's',
  close: 'Escape',
  exit: defaultKeys.exit,
  words: 'w',
  auto: 'a',
};
export type ReaderAction = keyof typeof readingKeys;
export const actionLabels: Record<ReaderAction, string> = {
  next: 'Next sentence',
  previous: 'Previous sentence',
  play: 'Play or stop',
  replay: 'Replay',
  pinyin: 'Reveal pronunciation',
  gloss: 'Show word meanings',
  translation: 'Show translation',
  continuous: 'Continuous listening',
  flow: 'Flow mode',
  preferences: 'Reading preferences',
  close: 'Close dialog',
  exit: 'Exit reader',
  words: 'Select a word',
  auto: 'Automatic audio',
};
export const readerDefaults = {
  text: true,
  pinyin: false,
  gloss: false,
  translation: false,
  familiar: false,
  assistance: 'manual',
  auto: false,
  continuous: false,
  flow: false,
  progress: true,
  swipe: true,
  reduce: false,
  theme: 'book',
  size: 36,
  line: 1.65,
  spacing: 8,
  ruby: 14,
  translationSize: 20,
  font: 'literary',
  speed: 1,
  repeats: 1,
  pause: 700,
  goal: 0,
  destination: '',
};
export type ReaderPreferences = typeof readerDefaults;
export function stored<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
  } catch {
    return fallback;
  }
}
export function remember(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Storage is optional for display. */
  }
}
export function readerKeys(owner: string, base: typeof defaultKeys) {
  const keys = {
    ...readingKeys,
    next: base.next,
    previous: base.previous,
    replay: base.replay,
    flow: base.flow,
    exit: base.exit,
  };
  const used = new Set<string>();
  const saved = stored<Partial<typeof keys>>('reader:keys:' + owner, {});
  for (const action of Object.keys(keys) as ReaderAction[]) {
    const custom = saved[action] ?? keys[action];
    keys[action] =
      (!custom || custom === 'Escape' || validKey(custom)) && !used.has(custom)
        ? custom
        : '';
    if (keys[action]) used.add(keys[action]);
  }
  return keys;
}
