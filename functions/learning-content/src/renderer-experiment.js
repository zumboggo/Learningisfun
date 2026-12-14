import {CONTACT_MS, activeContactCue, contactPhase} from './contact-motion.js';
import {everydayAt} from './acting-library.js';
import {actingAt} from './facial-performance.js';

// Capture once when the reader enters a beat. Renderers can retain the result or
// send it across a worker boundary. Artwork remains in the host asset catalogue.
export function captureRenderBeat(story, state, scriptLines = []) {
  const location = state.stage.background;
  const set = story.sets?.[location];
  const node = story.nodes[state.cursor];
  const geometry = set && {
    marks: set.marks,
    objects: set.objects ?? {},
    layers: (set.layers ?? []).map(({src, ...layer}) => layer),
  };
  return structuredClone({
    version: 1,
    navigation: {step: state.history.length, cursor: state.cursor, ended: state.ended, node},
    stage: state.stage,
    geometry,
    cues: (state.cues ?? []).map(cue => {
      const gesture = everydayAt(scriptLines, cue);
      return gesture ? {...cue, gesture} : cue;
    }),
    acting: actingAt(scriptLines, node),
  });
}

// elapsedMs is the reader's playhead inside this beat. A held or paused frame
// is sampled at the same time. A fresh bookmark opens on the resolved pose.
export function sampleRenderBeat(beat, {elapsedMs, settled = false}) {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) throw new RangeError('elapsedMs must be finite and nonnegative');
  const objects = structuredClone(beat.stage.objects ?? {});
  const cue = activeContactCue(beat.cues, objects);
  if (!cue || !objects[cue.object]) return {elapsedMs, settled, objects, contact: null};
  const t = settled ? CONTACT_MS[cue.action] : elapsedMs;
  const contact = contactPhase(cue.action, t, cue.extended);
  const item = objects[cue.object];
  if (['pickup','place','return','tuck','catch'].includes(cue.action)) {
    if (contact.attached) {item.holder=cue.actor;item.hand=cue.hand;delete item.container;}
    else {delete item.holder;delete item.hand;}
  }
  if (contact.owner && cue.from && cue.to) {
    const receiving = contact.owner === 'receiver';
    item.holder = receiving ? cue.to : cue.from;
    item.hand = receiving ? cue.receiverHand : cue.giverHand;
  }
  return {elapsedMs, settled, objects, contact: {...contact, object: cue.object, action: cue.action}};
}
