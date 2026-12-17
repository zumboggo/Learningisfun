// Import released packages only. No story, picture or recording is written into public/.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { Client, Databases, Functions, Users } from 'node-appwrite';
import { packageAssetEntries } from '../functions/learning-content/src/acting-library.js';
import { packageBytes } from '../functions/learning-content/src/animated-episodes.js';
import {
  validatePackage,
  replayStory,
  advanceStory,
} from '../functions/learning-content/src/story-engine.js';

const source =
  process.env.CHUNKY_CHECKOUT ||
  join(homedir(), 'Documents/ChatGPT/ChunkyChinese/app');
const ref = 'e495081d49f625ea77e07842fa761b9d3da406cb';
const classId = '4c220cf5-914a-4267-a2bf-495239497ba7';
const teacher = '6a7bc5ea003e7aecc810';
const date = '2026-12-17';
const hash = (value) => createHash('sha256').update(value).digest('hex');
const read = (path) =>
  JSON.parse(
    execFileSync('git', ['-C', source, 'show', ref + ':' + path], {
      maxBuffer: 64000000,
    }),
  );
const base = 'https://zumboggo.github.io/ChunkyChinese/';
const catalogue = read('public/stories/animated/catalog.json').filter(
  (e) => e.category === 'super-supportive' && e.episode >= 22,
);
assert.deepEqual(
  catalogue.map((e) => e.episode),
  Array.from({ length: 11 }, (_, i) => i + 22),
);
const sheets = read('src/game/animation/comic/sheets.json');
const converted = new Map();
async function webp(src) {
  if (!/^data:image\/(png|jpeg|webp);base64,/.test(src))
    throw Error('Unexpected source image');
  const key = hash(src);
  if (!converted.has(key)) {
    const bytes = await sharp(Buffer.from(src.split(',')[1], 'base64'))
      .resize({ width: 1100, withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer();
    converted.set(key, 'data:image/webp;base64,' + bytes.toString('base64'));
  }
  return converted.get(key);
}
async function importPackage(entry) {
  const pack = read('public/stories/animated/' + entry.path);
  assert.equal(pack.title, entry.summary.title);
  pack.assessmentMode = 'none';
  for (const a of packageAssetEntries(pack))
    if (a.src.startsWith('data:image/')) a.src = await webp(a.src);
  const { story, errors } = validatePackage(pack);
  assert.deepEqual(errors, []);
  if (entry.episode <= 30) {
    const direction = read(
      'src/game/animation/pixel/supportive-' + entry.episode + '.json',
    );
    let fingerprint = 2166136261;
    for (let i = 0; i < pack.script.length; i++)
      fingerprint = Math.imul(
        fingerprint ^ pack.script.charCodeAt(i),
        16777619,
      );
    assert.equal(
      (fingerprint >>> 0).toString(16).padStart(8, '0'),
      direction.scriptFingerprint,
    );
    pack.comicPanels = {};
    for (const shot of direction.shots) {
      if (!shot.comic) continue;
      const { sheet, panel, columns = 2, alt } = shot.comic;
      const id = sheet + '-panel-' + panel;
      if (!pack.assets.backgrounds[id]) {
        const image = sharp(Buffer.from(sheets[sheet].split(',')[1], 'base64')),
          { width, height } = await image.metadata(),
          rows = 6 / columns;
        const left = Math.round(((panel % columns) * width) / columns),
          top = Math.round((Math.floor(panel / columns) * height) / rows);
        const bytes = await image
          .extract({
            left,
            top,
            width:
              Math.round((((panel % columns) + 1) * width) / columns) - left,
            height:
              Math.round(((Math.floor(panel / columns) + 1) * height) / rows) -
              top,
          })
          .resize({ width: 800, withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer();
        pack.assets.backgrounds[id] = {
          name: alt,
          src: 'data:image/webp;base64,' + bytes.toString('base64'),
        };
      }
      let i = story.labels[shot.anchor] + 1,
        offset = 0;
      for (; i < story.nodes.length && story.nodes[i].type !== 'label'; i++) {
        if (
          ['say', 'act'].includes(story.nodes[i].type) &&
          offset++ === shot.offset
        )
          break;
      }
      assert.ok(['say', 'act'].includes(story.nodes[i]?.type));
      assert.equal(pack.comicPanels[i], undefined);
      pack.comicPanels[i] = id;
    }
  }
  const audio = {};
  for (const n of story.nodes) {
    const speech = ['say', 'act'].includes(n.type)
      ? [[n.actor || 'I', n.text]]
      : n.type === 'choice'
        ? n.options.map((o) => ['I', o.text])
        : [];
    for (const [actor, text] of speech) {
      const recorded = pack.chinese.lines[text].audio;
      assert.match(recorded, /^data:audio\/mpeg;base64,/);
      audio[actor + '|' + text] = recorded;
    }
  }
  for (const line of Object.values(pack.chinese.lines)) delete line.audio;
  pack.chinese.audio = audio;
  if (entry.intro) {
    const first = story.nodes.find((n) => n.type === 'say');
    pack.chinese.intro = {
      video: base + entry.intro.src,
      poster: base + entry.intro.poster,
      line: first.text,
      actor: first.actor,
    };
  }
  assert.deepEqual(validatePackage(pack).errors, []);
  // Walk every choice to an ending with the destination engine, preserving the released script.
  let endings = 0;
  function visit(state) {
    while (!state.ended) {
      const n = story.nodes[state.cursor];
      if (n.type === 'choice') {
        for (const o of n.options) visit(advanceStory(story, state, o.id));
        return;
      }
      state = advanceStory(story, state, null);
    }
    endings++;
  }
  visit(replayStory(story, [], 1));
  const bytes = packageBytes(pack);
  assert.ok(
    bytes <= 5000000,
    pack.title + ' exceeds private package limit: ' + bytes,
  );
  return { entry, pack, bytes, endings };
}
const releases = [];
for (const entry of catalogue) {
  const result = await importPackage(entry);
  releases.push(result);
  console.log(
    entry.id,
    result.bytes + ' bytes',
    Object.keys(result.pack.chinese.audio).length + ' recordings',
    Object.keys(result.pack.comicPanels || {}).length + ' illustrated beats',
    result.endings + ' routes',
  );
}
const englishTitles = [
  'A Little Good Luck',
  'Flattened Bread',
  'Where’s the Cat Food?',
  'The Decision Is Made',
  'That’s Not for You',
  'Are You Laughing at Me?',
  'Why Aren’t You Saying Anything?',
  'Are You a God?',
  'Aren’t We Friends?',
  'Just a Few Drops',
  'That’s It?',
];
const meta = releases.map(({ entry, pack }) => {
  const slug = 'supportive-' + entry.episode,
    version = hash('studio-' + teacher + slug + ':published:1').slice(0, 32);
  return {
    slug,
    order: entry.episode,
    title: englishTitles[entry.episode - 22],
    chinese: pack.title.split(' · ').at(-1),
    description: entry.summary.description,
    cover: entry.intro ? base + entry.intro.poster : '',
    assignment: hash(classId + version + date).slice(0, 32),
    sha256: hash(JSON.stringify(pack)),
  };
});
if (process.argv.includes('--catalog'))
  await writeFile(
    'src/data/supportive-class-releases.json',
    JSON.stringify(meta, null, 2) + '\n',
  );
if (!process.argv.includes('--publish')) process.exit(0);
process.loadEnvFile(join(homedir(), '.config/learningisfun/appwrite.env'));
const client = new Client()
  .setEndpoint(process.env.APPWRITE_ENDPOINT)
  .setProject(process.env.APPWRITE_PROJECT_ID);
const admin = new Client()
  .setEndpoint(process.env.APPWRITE_ENDPOINT)
  .setProject(process.env.APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY);
const db = new Databases(admin),
  users = new Users(admin);
const cls = await db.getDocument({
  databaseId: process.env.APPWRITE_DATABASE_ID || 'main',
  collectionId: 'classes',
  documentId: classId,
});
assert.equal(cls.courseName, "Mr. Hepting's Chinese");
assert.equal(cls.teacherId, teacher);
assert.equal(cls.status, 'active');
const { jwt } = await users.createJWT({ userId: teacher, duration: 1800 });
const api = new Functions(client.setJWT(jwt));
async function call(body) {
  const r = await api.createExecution({
    functionId: 'learning-content',
    body: JSON.stringify(body),
    async: false,
  });
  const d = JSON.parse(r.responseBody || '{}');
  if (r.responseStatusCode !== 200 || d.error)
    throw Error(body.action + ': ' + (d.error || r.responseStatusCode));
  return d;
}
const before = await call({ action: 'animatedLibrary' });
for (const [i, { pack }] of releases.entries()) {
  const { slug: id, assignment: assignmentId, sha256 } = meta[i];
  const prior = before.assignments.filter((a) => a.id === id);
  if (
    prior.some((a) => a.assignmentId !== assignmentId || a.classId !== classId)
  )
    throw Error('Preserve existing assignment for ' + id);
  let d = before.drafts.find((d) => d.id === id);
  if (d) {
    const original = await call({ action: 'animatedReadDraft', id });
    assert.equal(hash(JSON.stringify(original.pack)), sha256);
    assert.equal(d.revision, 1);
  } else d = await call({ action: 'animatedSaveDraft', id, revision: 0, pack });
  const v = await call({ action: 'animatedPublish', id, revision: d.revision });
  if (!prior.length) {
    const a = await call({
      action: 'animatedAssign',
      classId,
      versionId: v.versionId,
      date,
      releaseAt: '2026-12-16T16:00:00.000Z',
    });
    assert.equal(a.assignmentId, assignmentId);
  }
  const result = await call({ action: 'animatedRead', assignmentId });
  assert.ok(result.preview);
  assert.equal(result.assignment.classId, classId);
  assert.equal(result.pack.assessmentMode, 'none');
  assert.equal(hash(JSON.stringify(result.pack)), sha256);
  console.log(id + ' verified in class ' + assignmentId);
}
const after = await call({ action: 'animatedLibrary' });
for (const old of before.assignments)
  assert.deepEqual(
    after.assignments.find((a) => a.assignmentId === old.assignmentId),
    old,
  );
assert.equal(
  after.assignments.filter(
    (a) =>
      a.classId === classId &&
      meta.some((e) => e.assignment === a.assignmentId),
  ).length,
  11,
);
