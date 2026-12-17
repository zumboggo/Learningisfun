import { useState } from 'react';
import {
  actionLabels,
  readingKeys,
  normalizedKey,
  validKey,
  themes,
  type ReaderAction,
  type ReaderPreferences,
} from '@/services/reader-preferences';
import { speeds } from '@/services/card-media';
import type { FlashcardDeck } from '@/types';
import type { Book } from '@/services/sentence-book';
export function ReaderSettings({
  book,
  p,
  set,
  keys,
  bind,
  reset,
  destinations,
  download,
  remove,
  stop,
  progress,
  busy,
  scoped,
  scope,
  canSave,
}: {
  book: Book;
  p: ReaderPreferences;
  set: (v: Partial<ReaderPreferences>) => void;
  keys: typeof readingKeys;
  bind: (v: typeof readingKeys) => void;
  reset: () => void;
  destinations: FlashcardDeck[];
  download: (audio: boolean, chapterId?: string) => void;
  remove: () => void;
  stop: () => void;
  progress: string;
  busy: boolean;
  scoped: boolean;
  scope: () => void;
  canSave: boolean;
}) {
  const [audio, include] = useState(true),
    [chapter, chooseChapter] = useState(''),
    [capture, pick] = useState<ReaderAction | null>(null),
    [error, notify] = useState('');
  const chinese = book.language.startsWith('zh'),
    annotated = book.chapters.some((c) =>
      c.sentences.some((s) => s.groups.some((g) => g.gloss)),
    );
  function check(k: keyof ReaderPreferences, label: string) {
    return (
      <label>
        <input
          type="checkbox"
          checked={Boolean(p[k])}
          onChange={(e) => set({ [k]: e.target.checked })}
        />
        {label}
      </label>
    );
  }
  function range(
    k: keyof ReaderPreferences,
    label: string,
    min: number,
    max: number,
    step = 1,
  ) {
    return (
      <label>
        {label}
        <input
          aria-label={label}
          type="range"
          min={min}
          max={max}
          step={step}
          value={Number(p[k])}
          onChange={(e) => set({ [k]: Number(e.target.value) })}
        />
        <output>{p[k]}</output>
      </label>
    );
  }
  return (
    <div className="sr-prefs">
      <label>
        Preferences apply to{' '}
        <select value={scoped ? 'book' : 'all'} onChange={scope}>
          <option value="all">All readings</option>
          <option value="book">This reading</option>
        </select>
      </label>
      <fieldset>
        <legend>Reading assistance</legend>
        <label>
          Word-level assistance{' '}
          <select
            value={p.assistance}
            onChange={(e) => set({ assistance: e.target.value, text: true })}
          >
            <option value="manual">Manual controls</option>
            <option value="adaptive">Adaptive Support</option>
            <option value="gentle">Gentle Immersion</option>
            <option value="independent">Independent Reading</option>
          </select>
        </label>
        <div className="sr-choices">
          {[
            ['Immersion', false, false, false],
            ...(chinese ? [['Pronunciation support', true, false, false]] : []),
            ...(annotated ? [['Meaning support', false, true, false]] : []),
            ['Full support', chinese, annotated, true],
          ].map(([label, pinyin, gloss, translation]) => (
            <button
              key={String(label)}
              onClick={() =>
                set({
                  text: true,
                  assistance: 'manual',
                  pinyin: !!pinyin,
                  gloss: !!gloss,
                  translation: !!translation,
                })
              }
            >
              {label}
            </button>
          ))}
        </div>
        {check('text', 'Source text')}
        {chinese && check('pinyin', 'Pinyin')}
        {annotated && check('gloss', 'Word meanings')}
        {check('translation', 'Sentence translation')}
        {canSave && check('familiar', 'Mark vocabulary in my decks')}
      </fieldset>
      <details>
        <summary>Appearance</summary>
        <p className="sr-preview" lang={book.language}>
          {book.chapters[0]?.sentences[0]?.text}
        </p>
        <label>
          Theme{' '}
          <select
            aria-label="Theme"
            value={p.theme}
            onChange={(e) => set({ theme: e.target.value })}
          >
            {Object.entries(themes).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Font{' '}
          <select
            value={p.font}
            onChange={(e) => set({ font: e.target.value })}
          >
            <option value="literary">Literary serif</option>
            <option value="modern">Modern sans</option>
          </select>
        </label>
        {range('size', 'Source text size', 20, 64)}
        {range('ruby', 'Pinyin size', 10, 24)}
        {range('translationSize', 'Translation size', 14, 32)}
        {range('line', 'Line height', 1.2, 2.2, 0.1)}
        {range('spacing', 'Phrase spacing', 0, 20)}
        {check('flow', 'Flow mode')}
        {check('progress', 'Show progress')}
        {check('swipe', 'Swipe navigation')}
        {check('reduce', 'Reduce motion')}
      </details>
      <details>
        <summary>Listening</summary>
        <div className="sr-choices">
          <button
            onClick={() =>
              set({ continuous: false, auto: false, text: true, repeats: 1 })
            }
          >
            Read and listen
          </button>
          <button
            onClick={() =>
              set({ continuous: false, auto: true, text: true, repeats: 2 })
            }
          >
            Shadowing
          </button>
          <button
            onClick={() =>
              set({ continuous: true, auto: true, text: true, repeats: 1 })
            }
          >
            Continuous story
          </button>
          <button
            onClick={() =>
              set({
                continuous: false,
                auto: true,
                text: false,
                pinyin: false,
                gloss: false,
                translation: false,
              })
            }
          >
            Listening first
          </button>
        </div>
        {check('auto', 'Play on arrival')}
        {check('continuous', 'Advance after playback')}
        <label>
          Speed{' '}
          <select
            value={p.speed}
            onChange={(e) => set({ speed: +e.target.value })}
          >
            {speeds.map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </select>
        </label>
        {range('repeats', 'Repetitions', 1, 3)}
        {range('pause', 'Pause after sentence (ms)', 0, 5000, 250)}
      </details>
      <details>
        <summary>Reading goals and vocabulary</summary>
        <label>
          Session goal{' '}
          <select
            value={p.goal}
            onChange={(e) => set({ goal: +e.target.value })}
          >
            <option value={0}>Read freely</option>
            <option value={5}>Five sentences</option>
            <option value={10}>Ten sentences</option>
          </select>
        </label>
        {canSave && (
          <label>
            Save new words to{' '}
            <select
              value={p.destination}
              onChange={(e) => set({ destination: e.target.value })}
            >
              <option value="">Words from Reading</option>
              {destinations.map((d) => (
                <option value={d.$id} key={d.$id}>
                  {d.title}
                </option>
              ))}
            </select>
          </label>
        )}
      </details>
      <details>
        <summary>Keyboard and controller</summary>
        {(Object.keys(keys) as ReaderAction[]).map((k) => (
          <button
            key={k}
            onClick={() => {
              pick(k);
              notify('');
            }}
            onKeyDown={(e) => {
              if (capture !== k || e.repeat) return;
              e.preventDefault();
              e.stopPropagation();
              const v = normalizedKey(e.key);
              if (!['Escape', 'Backspace'].includes(v) && !validKey(v)) {
                notify('Choose a letter, number, arrow, Space or Enter.');
                return;
              }
              if (
                v !== 'Backspace' &&
                Object.entries(keys).some(([a, key]) => a !== k && v === key)
              ) {
                notify('That key already has an action. Clear it first.');
                return;
              }
              bind({ ...keys, [k]: v === 'Backspace' ? '' : v });
              pick(null);
            }}
          >
            {actionLabels[k]}{' '}
            <kbd>{capture === k ? 'Press a key' : keys[k] || 'Unmapped'}</kbd>
          </button>
        ))}
        <button
          onClick={() => {
            reset();
            pick(null);
          }}
        >
          Restore shortcuts
        </button>
        <output>{error}</output>
      </details>
      <details>
        <summary>Offline reading</summary>
        <p>
          Save the text, prepared support and reader controls on this device.
        </p>
        <label>
          <input
            type="checkbox"
            checked={audio}
            onChange={(e) => include(e.target.checked)}
          />{' '}
          Include available recordings
        </label>
        {book.chapters.length > 1 && (
          <label>
            Recordings{' '}
            <select
              value={chapter}
              onChange={(e) => chooseChapter(e.target.value)}
            >
              <option value="">Whole story</option>
              {book.chapters.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          onClick={() => download(audio, chapter || undefined)}
          disabled={busy}
        >
          Download for offline reading
        </button>
        {busy ? (
          <button onClick={stop}>Cancel download</button>
        ) : (
          <button onClick={remove}>Remove download</button>
        )}
        <output aria-live="polite">{progress}</output>
      </details>
    </div>
  );
}
