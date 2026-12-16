import { useMemo, useSyncExternalStore, type CSSProperties } from 'react';

import {cleanAudio, defaultAudio, type AudioSettings} from './card-media';

export const themes = {
  app: 'Follow app theme',
  book: 'Living Book',
  midnight: 'Midnight',
  oled: 'OLED Black',
  sepia: 'Sepia',
  minimal: 'Minimal',
  lake: 'Mountain Lake',
  forest: 'Forest',
};
export const fonts = {
  literary: 'Literary serif',
  modern: 'Modern sans',
  system: 'System',
  chinese: 'Chinese & pinyin',
};
export const presets = ['Minimalist', 'Balanced', 'Playful'] as const;
export type Preset = (typeof presets)[number];
export const defaultKeys = {
  reveal: 'Space',
  again: '1',
  hard: '2',
  good: '3',
  easy: '4',
  undo: 'z',
  pause: 'p',
  exit: 'x',
  replay:'6', example:'e', meaning:'m', previous:'ArrowLeft', next:'ArrowRight', flow:'5', listening:'l',
};
export type Action = keyof typeof defaultKeys;
export type Preferences = {
  audio:AudioSettings;
  preset: Preset;
  theme: keyof typeof themes;
  font: keyof typeof fonts;
  size: number;
  answerSize: number;
  spacing: number;
  leading: number;
  opacity: number;
  animation: 'quiet' | 'normal' | 'expressive' | 'none';
  counters: boolean;
  mastery: boolean;
  buttons: boolean;
  guide: boolean;
  celebration: 'off' | 'subtle' | 'expressive';
  streaks: boolean;
  consistency: boolean;
  focus: boolean;
  seconds: number;
  timer: 'line' | 'circle' | 'number' | 'hidden';
  expiry: 'pulse' | 'reveal' | 'haptic';
  flow: boolean;
  sensitivity: 'light' | 'standard' | 'firm';
  haptics: boolean;
  leftHand: boolean;
  reduce: boolean;
  keys: typeof defaultKeys;
};
export const recommended: Preferences = {
  audio:defaultAudio,
  preset: 'Balanced',
  theme: 'app',
  font: 'literary',
  size: 100,
  answerSize: 100,
  spacing: 100,
  leading: 1.3,
  opacity: 98,
  animation: 'normal',
  counters: true,
  mastery: true,
  buttons: true,
  guide: true,
  celebration: 'subtle',
  streaks: true,
  consistency: true,
  focus: false,
  seconds: 8,
  timer: 'line',
  expiry: 'pulse',
  flow: false,
  sensitivity: 'standard',
  haptics: true,
  leftHand: false,
  reduce: false,
  keys: defaultKeys,
};
export const sections = {
  'Audio and recall':['audio'],
  Appearance: ['theme', 'font', 'size', 'answerSize', 'spacing', 'leading', 'opacity', 'animation'],
  'Focus and timing': ['focus', 'seconds', 'timer', 'expiry', 'flow'],
  'Flashcard controls': ['buttons', 'guide', 'leftHand', 'sensitivity', 'haptics', 'keys', 'reduce'],
  'Progress and motivation': ['counters', 'mastery', 'celebration', 'streaks', 'consistency'],
} as const;
const deviceFields = new Set<keyof Preferences>([
  'sensitivity',
  'haptics',
  'leftHand',
  'keys',
  'reduce',
]);
export function applyPreset(p: Preferences, preset: Preset): Preferences {
  const minimal = preset === 'Minimalist',
    playful = preset === 'Playful';
  return {
    ...p,
    preset,
    theme: minimal ? 'minimal' : 'book',
    animation: minimal ? 'quiet' : playful ? 'expressive' : 'normal',
    buttons: !minimal,
    guide: !minimal,
    counters: !minimal,
    mastery: !minimal,
    celebration: minimal ? 'off' : playful ? 'expressive' : 'subtle',
  };
}
const choices: Partial<Record<keyof Preferences, readonly string[]>> = {
  preset: presets,
  theme: Object.keys(themes),
  font: Object.keys(fonts),
  animation: ['quiet', 'normal', 'expressive', 'none'],
  celebration: ['off', 'subtle', 'expressive'],
  timer: ['line', 'circle', 'number', 'hidden'],
  expiry: ['pulse', 'reveal', 'haptic'],
  sensitivity: ['light', 'standard', 'firm'],
};
const ranges: Partial<Record<keyof Preferences, [number, number]>> = {
  size: [70, 160],
  answerSize: [70, 170],
  spacing: [70, 140],
  leading: [1.1, 2],
  opacity: [85, 100],
  seconds: [1, 600],
};
export function validKey(key: string) {
  return (
    key === 'Space' ||
    key === 'Enter' ||
    /^[a-z0-9]$/.test(key) ||
    /^Arrow(Up|Down|Left|Right)$/.test(key)
  );
}
export function normalizedKey(key: string) {
  return key === ' ' ? 'Space' : key.length === 1 ? key.toLowerCase() : key;
}
export function readPreferences(
  raw: string,
  device: string,
  legacyButtons = true,
  legacyGuide = true,
): Preferences {
  const out = { ...recommended, buttons: legacyButtons, guide: legacyGuide };
  for (const [index, source] of [raw, device].entries()) {
    try {
      const v = JSON.parse(source);
      if (v?.version !== 1) continue;
      for (const k of Object.keys(recommended) as (keyof Preferences)[]) {
        if (deviceFields.has(k) !== Boolean(index)) continue;
        const item = v[k],
          range = ranges[k];
        if (k === 'keys') {
          const values = Object.entries(defaultKeys).map(([a,def]) => item?.[a] ?? (Object.values(item||{}).includes(def)?'':def));
          if (
            values.every((s) => typeof s === 'string' && (!s || validKey(s))) &&
            new Set(values.filter(Boolean)).size === values.filter(Boolean).length &&
            !values.slice(1).includes('Enter')
          )
            out.keys = Object.fromEntries(
              Object.keys(defaultKeys).map((a, i) => [a, values[i]]),
            ) as typeof defaultKeys;
        } else if (k==='audio' && item && typeof item==='object') out.audio=cleanAudio(item);
        else if (
          range
            ? Number.isFinite(item) && item >= range[0] && item <= range[1]
            : choices[k]
              ? choices[k]!.includes(item)
              : typeof item === 'boolean'
        )
          Object.assign(out, { [k]: item });
      }
    } catch {
      /* Unavailable storage or an old format uses the recommended values. */
    }
  }
  return out;
}
const change = 'lif-study-settings-changed';
function listen(fn: () => void) {
  window.addEventListener(change, fn);
  window.addEventListener('storage', fn);
  return () => {
    window.removeEventListener(change, fn);
    window.removeEventListener('storage', fn);
  };
}
function get(key: string) {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}
const keyFor = (owner: string) => 'lif:study:v1:' + owner;
export function savePreferences(owner: string, p: Preferences) {
  if (!owner) return;
  for (const device of [false, true]) {
    const fields = Object.entries(p).filter(
      ([k]) => deviceFields.has(k as keyof Preferences) === device,
    );
    localStorage.setItem(
      keyFor(owner) + (device ? ':device' : ''),
      JSON.stringify({ version: 1, ...Object.fromEntries(fields) }),
    );
  }
  window.dispatchEvent(new Event(change));
}
export function useStudyPreferences(owner = '') {
  const key = keyFor(owner);
  const raw = useSyncExternalStore(listen, () => get(key));
  const device = useSyncExternalStore(listen, () => get(key + ':device'));
  return useMemo(
    () =>
      readPreferences(
        raw,
        device,
        get('lif:review:buttons') !== 'hidden',
        !get('lif:review:swipe-guide'),
      ),
    [raw, device],
  );
}
export function studyStyle(p: Preferences): CSSProperties {
  return {
    '--prompt-scale': p.size / 100,
    '--answer-scale': p.answerSize / 100,
    '--study-spacing': p.spacing / 100,
    '--study-leading': p.leading,
    '--study-opacity': p.opacity + '%',
  } as CSSProperties;
}
export function deckFocus(owner: string, deck: string) {
  const v = get(keyFor(owner) + ':focus:' + deck);
  return v === 'on' ? true : v === 'off' ? false : undefined;
}
export function setDeckFocus(owner: string, deck: string, v: string) {
  const k = keyFor(owner) + ':focus:' + deck;
  if (v === 'inherit') localStorage.removeItem(k);
  else localStorage.setItem(k, v);
  window.dispatchEvent(new Event(change));
}
export function useDeckFocus(owner: string, deck: string) {
  return useSyncExternalStore(listen, () => deckFocus(owner, deck));
}

export function setDeckAudio(owner:string,deck:string,audio?:AudioSettings){
  const key=keyFor(owner)+':audio:'+deck;
  if(audio)localStorage.setItem(key,JSON.stringify(audio));else localStorage.removeItem(key);
  window.dispatchEvent(new Event(change));
}
export function useDeckAudio(owner:string,deck:string){
  const raw=useSyncExternalStore(listen,()=>get(keyFor(owner)+':audio:'+deck));
  return useMemo(()=>{try{return raw?cleanAudio(JSON.parse(raw)):undefined;}catch{return undefined;}},[raw]);
}
