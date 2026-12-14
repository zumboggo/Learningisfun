import assert from 'node:assert/strict';
import test from 'node:test';
import {compileStory, initialStoryState, settleStory, advanceStory, replayStory} from './story-engine.js';
import {CONTACT_MS} from './contact-motion.js';
import {captureRenderBeat, sampleRenderBeat} from './renderer-experiment.js';

const script = `story 2
scene library
show Mei neutral at leftSeat
show Kevin neutral at rightSeat
object pencil hold Mei
I: Mei has the pencil.
object pencil offer Kevin
I: He reaches for it.
object pencil withdraw
I: She withdraws it.
object pencil give Kevin
# acting Mei reluctant-agreement
Mei: Take it.
end`;
const marks = {leftSeat: {x: 43, y: 88, scale: .8, depth: 4}, rightSeat: {x: 56, y: 88, scale: .8, depth: 5}};
const stage = {marks, objects: {pencil: {kind: 'pencil', mark: 'leftSeat', x: 43, y: 70, depth: 5}}};
const actors = Object.fromEntries(['Mei', 'Kevin'].map(id => [id, {name: id, rig: {preset: 'cartoon-v1'}, expressions: {neutral: {}}}]));

test('direct seeking and live advancement agree before contact, at release and after a resumed handoff', () => {
  const {story, errors} = compileStory(script, {characters: actors, backgrounds: {library: {stage}}});
  assert.deepEqual(errors, []);
  let live = settleStory(story, initialStoryState(story, 3));
  for (const option of [null, null, null]) live = advanceStory(story, live, option);
  const seek = replayStory(story, [null, null, null], 3);
  const records = [live, seek].map(state => captureRenderBeat(story, state, script.split('\n')));
  assert.deepEqual(records[0], records[1]);
  assert.equal(records[0].acting.Mei.intention, 'reluctant-agreement');
  for (const [elapsedMs, owner] of [[CONTACT_MS.give, 'Kevin'], [0, 'Mei'], [CONTACT_MS.give * .6, 'Mei'], [CONTACT_MS.give * .7, 'Kevin']]) {
    const samples = records.map(record => sampleRenderBeat(record, {elapsedMs}));
    assert.deepEqual(samples[0], samples[1]);
    assert.deepEqual(Object.keys(samples[0].objects), ['pencil']);
    assert.equal(samples[0].objects.pencil.holder, owner);
    assert.equal(live.stage.objects.pencil.holder, 'Kevin');
  }
  assert.equal(sampleRenderBeat(records[1], {elapsedMs: 0, settled: true}).objects.pencil.holder, 'Kevin');
  records[0].geometry.marks.leftSeat.x = 0;
  assert.equal(marks.leftSeat.x, 43);
});
