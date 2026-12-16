import {AudioPreferences,OfflinePack} from './AudioPreferences';
import {setDeckAudio,useDeckAudio} from '@/services/study-preferences';
import { useState } from 'react';
import { Modal } from '../common/Modal';
import { PersonalReviewSchedule } from '../ReviewDaysPicker';
import { StudyCard } from './StudyCard';
import {
  applyPreset,
  defaultKeys,
  fonts,
  normalizedKey,
  presets,
  recommended,
  savePreferences,
  sections,
  setDeckFocus,
  studyStyle,
  themes,
  useDeckFocus,
  useStudyPreferences,
  validKey,
  type Action,
  type Preferences,
  type Preset,
} from '@/services/study-preferences';
import type { FlashcardCard } from '@/types';
import './preferences.css';

const sample: FlashcardCard = {
  $id: 'sample',
  deckId: 'sample',
  front: '生根 · Take root',
  back: 'shēng gēn · to take root\n\n一粒种子在土里生根。\nA seed takes root in the soil.',
  frontMarkdown: '',
  backMarkdown: '',
  hint: '',
  sortOrder: 0,
  createdAt: '',
  tags: [],
};
const descriptions = {
  Minimalist: 'A quiet page with swipe-first controls.',
  Balanced: 'Warm paper, visible ratings and gentle feedback.',
  Playful: 'Expressive page turns and brighter botanical rewards.',
};
export default function StudyPreferences({
  owner,
  student,
  deck,
  onClose, previewCards,
}: {
  owner: string;
  student: boolean;
  previewCards?:FlashcardCard[];
  deck?: string;
  onClose: () => void;
}) {
  const saved = useStudyPreferences(owner);
  const savedDeckAudio=useDeckAudio(owner,deck||'');
  const [useOverride,setUseOverride]=useState(Boolean(savedDeckAudio));
  const [deckAudio,setAudio]=useState(savedDeckAudio||saved.audio);
  const [packOpen,openPack]=useState(false);
  const [draft, set] = useState(saved);
  const [back, setBack] = useState(false);
  const [tested, setTested] = useState('');
  const [error, setError] = useState('');
  const deckSaved = useDeckFocus(owner, deck || '');
  const [override, setOverride] = useState(
    deckSaved === undefined ? 'inherit' : deckSaved ? 'on' : 'off',
  );
  const [selected, setSelected] = useState<Preset | null>(null);
  const p = selected ? applyPreset(draft, selected) : draft;
  function change<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    set({ ...p, [key]: value });
    setSelected(null);
  }
  function toggle(key: keyof Preferences, label: string) {
    return (
      <label className="pref-toggle">
        <input
          type="checkbox"
          checked={Boolean(p[key])}
          onChange={(e) => change(key, e.target.checked)}
        />
        {label}
      </label>
    );
  }
  function choose<K extends keyof Preferences>(key: K, label: string, options: Record<string, string>) {
    return (
      <label className="pref-field">
        {label}
        <select value={String(p[key])} onChange={(e) => change(key, e.target.value as Preferences[K])}>
          {Object.entries(options).map(([v, n]) => (
            <option key={v} value={v}>
              {n}
            </option>
          ))}
        </select>
      </label>
    );
  }
  function slider(
    key: 'size' | 'answerSize' | 'spacing' | 'leading' | 'opacity',
    label: string,
    min: number,
    max: number,
    step: number,
    suffix = '%',
  ) {
    return (
      <label className="pref-field">
        {label}{' '}
        <span aria-hidden="true">
          {p[key]}
          {suffix}
        </span>
        <input
          aria-label={label}
          aria-valuetext={String(p[key])+suffix}
          type="range"
          min={min}
          max={max}
          step={step}
          value={p[key]}
          onChange={(e) => change(key, Number(e.target.value))}
        />
      </label>
    );
  }
  function reset(section: keyof typeof sections) {
    if(section==='Audio and recall'&&useOverride){setAudio(recommended.audio);return;}
    const next = { ...p };
    for (const k of sections[section]) Object.assign(next, { [k]: recommended[k] });
    set(next);
    setSelected(null);
    if (section === 'Focus and timing') {
      setOverride('inherit');
      setCustomTime(false);
    }
  }
  const [customTime, setCustomTime] = useState(![3, 5, 8, 10, 15, 20].includes(saved.seconds));
  const matching = applyPreset(recommended, p.preset);
  if (p.preset === 'Balanced' && p.theme === 'app') matching.theme = 'app';
  const customized = Object.keys(recommended).some(
    (k) =>
      JSON.stringify(p[k as keyof Preferences]) !== JSON.stringify(matching[k as keyof Preferences]),
  );
  const panels = {
    'Audio and recall': <>{deck&&<label className="pref-toggle"><input type="checkbox" checked={useOverride} onChange={e=>setUseOverride(e.target.checked)}/> Customize audio for this deck</label>}<AudioPreferences value={useOverride?deckAudio:p.audio} onChange={v=>useOverride?setAudio(v):change('audio',v)}/>{deck&&<details onToggle={e=>openPack(e.currentTarget.open)}><summary>Offline audio</summary>{packOpen&&<OfflinePack owner={owner} deck={deck} cards={previewCards}/>}</details>}</>,
    Appearance: (
      <>
        {choose('theme', 'Study theme', themes)}
        {choose('font', 'Study font', fonts)}
        {slider('size', 'Prompt size', 70, 160, 5)}
        {slider('answerSize', 'Answer size', 70, 170, 5)}
        <details>
          <summary>Page details</summary>
          {slider('spacing', 'Card spacing', 70, 140, 5)}
          {slider('leading', 'Line spacing', 1.1, 2, 0.1, '×')}
          {p.theme === 'lake' && slider('opacity', 'Paper opacity', 85, 100, 1)}
          {choose('animation', 'Card movement', {
            quiet: 'Subtle',
            normal: 'Balanced',
            expressive: 'Expressive',
            none: 'Still',
          })}
        </details>
      </>
    ),
    'Focus and timing': (
      <>
        {toggle('focus', 'Speed Focus')}
        {toggle('flow', 'Flow Mode')}
        <p>Flow keeps the card and a small Controls button in view. You can leave Flow at any time.</p>
        {deck && (
          <label className="pref-field">
            Speed Focus for this deck
            <select value={override} onChange={(e) => setOverride(e.target.value)}>
              <option value="inherit">Use my default</option>
              <option value="on">On</option>
              <option value="off">Off</option>
            </select>
          </label>
        )}
        <label className="pref-field">
          Recall interval
          <select
            value={customTime ? 'custom' : p.seconds}
            onChange={(e) => {
              setCustomTime(e.target.value === 'custom');
              change('seconds', e.target.value === 'custom' ? 12 : Number(e.target.value));
            }}
          >
            {[3, 5, 8, 10, 15, 20].map((n) => (
              <option key={n} value={n}>
                {n} seconds
              </option>
            ))}
            <option value="custom">Custom</option>
          </select>
        </label>
        {customTime && (
          <label className="pref-field">
            Seconds
            <input
              type="number"
              min="1"
              max="600"
              value={p.seconds}
              onChange={(e) =>
                change('seconds', Math.max(1, Math.min(600, Number(e.target.value) || 1)))
              }
            />
          </label>
        )}
        {choose('timer', 'Timer appearance', {
          line: 'Fine line',
          circle: 'Circular indicator',
          number: 'Countdown',
          hidden: 'Hidden',
        })}
        {choose('expiry', 'When time is up', {
          pulse: 'Gently pulse the card',
          reveal: 'Reveal the answer',
          ...(typeof navigator.vibrate === 'function' ? { haptic: 'Haptic reminder' } : {}),
        } as Record<string, string>)}
        <p>Only your rating changes the next review.</p>
      </>
    ),
    'Flashcard controls': (
      <>
        {toggle('buttons', 'Show rating buttons')}
        {toggle('guide', 'Show swipe directions')}
        {choose('sensitivity', 'Swipe distance', { light: 'Light', standard: 'Standard', firm: 'Firm' })}
        {toggle('leftHand', 'Controls on the left')}
        {typeof navigator.vibrate === 'function' && toggle('haptics', 'Haptic rating feedback')}
        {toggle('reduce', 'Reduce motion on this device')}
        <details>
          <summary>Keyboard &amp; controller</summary>
          <p>Choose a field and press a key. Enter also reveals. Backspace clears a mapping. Apply to save on this device.</p>
          {(Object.keys(defaultKeys) as Action[]).map((action) => (
            <label className="pref-field" key={action}>
              {action}
              <input
                aria-label={'Shortcut for ' + action}
                readOnly
                value={p.keys[action]}
                onKeyDown={(e) => {
                  if (e.key === 'Tab' || e.key === 'Escape') return;
                  e.preventDefault();
                  e.stopPropagation();
                  const key = normalizedKey(e.key);
                  if(e.repeat)return;
                  if(key==='Backspace'||key==='Delete'){change('keys',{...p.keys,[action]:''});setTested(action+' cleared');return;}
                  if (
                    !validKey(key) ||
                    e.ctrlKey ||
                    e.metaKey ||
                    e.altKey ||
                    (key === 'Enter' && action !== 'reveal') ||
                    Object.entries(p.keys).some(([a, k]) => a !== action && k === key)
                  ) {
                    setTested('Choose an unused letter, number, arrow, Space or Enter.');
                    return;
                  }
                  change('keys', { ...p.keys, [action]: key });
                  setTested(key+' → '+action);
                }}
              />
            </label>
          ))}
          <button
            className="pref-test"
            onKeyDown={(e) => {
              if (['Tab', 'Escape'].includes(e.key)) return;
              e.preventDefault();
              e.stopPropagation();
              const key = normalizedKey(e.key);
              const action=Object.entries(p.keys).find(([,v])=>v===key)?.[0]||(key==='Enter'?'reveal':'unassigned');
              if(action==='reveal')setBack(true);else if(['again','hard','good','easy'].includes(action))setBack(false);
              setTested(
                key +
                  ' → ' +
                  (Object.entries(p.keys).find(([, v]) => v === key)?.[0] ||
                    (key === 'Enter' ? 'reveal' : 'unassigned')),
              );
            }}
          >
            Test a shortcut here
          </button>
          <p>8BitDo Micro · Select K mode, pair over Bluetooth, then press a button in a shortcut field. Choice F defaults to 6 for replay.</p>
          <button onClick={()=>change('keys',{...defaultKeys})}>Restore default shortcuts</button>
          <output aria-live="polite">{tested}</output>
        </details>
      </>
    ),
    'Progress and motivation': (
      <>
        {toggle('counters', 'Session counters')}
        {toggle('mastery', 'Card mastery')}
        {toggle('streaks', 'Show streaks')}
        {toggle('consistency', 'Show scheduled consistency')}
        {choose('celebration', 'Celebrations', {
          off: 'Off',
          subtle: 'Subtle',
          expressive: 'Expressive',
        })}
      </>
    ),
  };
  return (
    <Modal open title="Study preferences" onClose={onClose} panelClassName="sm:max-w-2xl pref-modal">
      <div className="pref-content">
        <div className="pref-presets" aria-label="Preview a study preset">
          {presets.map((name) => (
            <button key={name} aria-pressed={p.preset === name} onClick={() => setSelected(name)}>
              {name}
            </button>
          ))}
        </div>
        <p>
          <strong>
            {p.preset}
            {customized ? ' · Customized' : ''}
          </strong>{' '}
          {descriptions[p.preset]}
        </p>
        <div
          className="study-preview"
          data-preset={p.preset}
          data-theme={p.theme}
          data-font={p.font}
          data-motion={p.reduce ? 'none' : p.animation}
          style={studyStyle(p)}
        >
          <StudyCard
            card={sample}
            title="Preview"
            position="中文 / English"
            mastery={p.mastery ? 'Familiar' : ''}
            revealed={back}
            leaving={null}
            disabled={false}
            browse
            onBrowse={() => setBack(false)}
            onRate={() => {}}
            onReveal={() => setBack(true)}
          />
        </div>
        {(Object.keys(panels) as (keyof typeof panels)[]).map((name) => (
          <details key={name} className="pref-section">
            <summary>{name}</summary>
            <div>
              {panels[name]}
              <button className="pref-reset" onClick={() => reset(name)}>
                Reset this section
              </button>
            </div>
          </details>
        ))}
        {student && <PersonalReviewSchedule userId={owner} />}
        <div className="pref-footer">
          <button
            onClick={() => {
              set({ ...recommended });setUseOverride(false);setAudio(recommended.audio);
              setOverride('inherit');
              setCustomTime(false);
              setSelected(null);
            }}
          >
            Restore defaults
          </button>
          <button
            className="pref-save"
            onClick={() => {
              try {
                savePreferences(owner, p);
                if(deck)setDeckAudio(owner,deck,useOverride?deckAudio:undefined);
                if (deck) setDeckFocus(owner, deck, override);
                onClose();
              } catch {
                setError('This device could not save your preferences.');
              }
            }}
          >
            Apply preferences
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
      </div>
    </Modal>
  );
}
