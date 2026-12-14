# Direct a Story 2 episode

Use this process for new stories and substantial revisions across Learning is Fun, standalone experiences and Chunky Chinese. Keep destination-specific source, cast, reading, travel, audio, assessment and release rules. Assignments and publishing follow the original request. Keep old packages and saved attempts intact.

## Plan once, direct in four passes

Keep one compact scene table in the existing outline. Give each scene a stable label, a concrete task, what interrupts it, the line that changes the relationship, who feels it, the resulting shot and the state at the next join. For a solo scene use the discovery and its visible consequence. Carry this same plan through writing, direction and rehearsal.

1. **Write.** Map what each person wants and the cost of each choice. Give the alternatives distinct replies, then a concrete payoff. On a directing-only revision, preserve text, IDs, callbacks and choices.
2. **Block.** Stage the actual cast. Read the current catalogue before choosing actions. For physical narration, select a supported action, show an effect on the listener, or consciously leave it to narration. A named object in prose does not place it on screen. Keep props, reach, position and sightlines plausible. Use stillness when it helps.
3. **Act.** Give each recurring character a recognizable habit and vary it under pressure. Use an expression or gaze for a held change, a reaction on the next readable line for a brief response, and an activity only for work that continues. Release held states deliberately. Check that pose, activity and prop do not suppress a desired angle. Keep large gestures out of face shots.
4. **Frame.** Establish the pair, hold through ordinary conversation and cut at a change of attention. Show the person affected, give the reader control of the aftermath, then restore shared framing. For a physical action, frame the body and its target. The catalogue includes short sequences for a failed joke, an admission and an interruption. Apply each group before its existing readable line, replacing A and B with staged actor IDs. Avoid camera and gesture quotas.

For example, on a path where Nia has been curious, a narrator saying she smiles would leave the earlier expression in place. Set the expression on the line where the smile matters.

```story
camera two Kevin Nia cut
Kevin [proud]: It was the warmest welcome I ever received!
camera listener Nia cut
express Nia happy
I: Nia smiles. She does not laugh.
Nia [curious]: Warm because it was a coat?
camera close Kevin cut
look Kevin down
Kevin [embarrassed, hesitant]: Yes. That's the joke.
look Kevin auto
camera two Kevin Nia cut
Nia [neutral]: Ah. Sorry. What was the diagram about?
```

## Direct everyday gestures and four-line sequences

In **Edit** or **Review & preview**, expand **Storyboard & continuity** and choose **Direct this line** on a spoken line or narration. Select a gesture or a four-line sequence. Choose the lead and, for a sequence, the partner. **Preview staging** shows the resulting shots. **Rehearse** plays an individual performance. **Apply to draft** adds directions to the script, and **Undo staging** restores the immediately preceding script while it is still unchanged. Save through the regular draft controls.

A sequence requires four uninterrupted lines with both actors already staged. Choose free cartoon actors. Existing scene changes, choices or other cues between the four lines require manual staging. Review downstream camera, gaze and expression changes through the next join. A spoken emotion can override an expression on that same speaker. Prefer directing the listener.

For inline scripts, take each key and its exact fallback from the destination catalogue's `everyday` object. The optional marker must immediately precede the regular reaction. The marker adds no step. Older readers play the ordinary reaction. Use it only on compatible actors outside conflicting activities, props and recumbent poses.

```story
camera medium Kevin cut
# gesture take-notes
react Kevin point
I: I add a question mark. Then another.
camera two Kevin Mei cut
# gesture raise-hand
react Mei wave
Mei [curious]: Are you writing the answers or interviewing the paper?
```

Use a medium or wider shot for hand gestures, especially the book and notebook. The illustrated objects accompany their gesture only. Do not describe a persistent handoff. For a new draft run the catalogue again when changing hosts. A pinned host may offer fewer performances.

## Rehearse the actual draft

From the Learning is Fun checkout with Node 24 and dependencies installed, run the director against the assembled package. For a draft, add `--script path/to/draft.story` to use the package's cast and scenery without editing it. Choose a new private HTML filename each time.

```sh
npm run episode:direct -- --catalogue
npm run episode:direct -- path/to/episode.json --board /tmp/storyboard.html
```

For standalone work, run this before wrapping the shared package in the host. For Chunky Chinese, pass the trusted app checkout to **both** commands so the review loads its pinned engine, acting catalogue, artwork and stage. From the Chunky Chinese app, set `LIF` to the checkout resolved by its animation dependency helper.

```sh
LIF="$(node --input-type=module -e "import {animationSource} from './scripts/lib/episode-dependencies.mjs'; console.log(animationSource(process.cwd()))")"
node "$LIF/scripts/direct-episode.mjs" --chunky "$PWD" --catalogue
node "$LIF/scripts/direct-episode.mjs" --chunky "$PWD" stories/animated/EPISODE.json --board /tmp/mandarin-storyboard.html
```

Use `--json` for a compact report of lines, labels, choices, seeds and stage states. The teacher studio also offers **Storyboard & continuity** under **Edit** and **Review & preview**. Select a line number to edit it. The sheet groups visually identical paths and shows example routes. Notes are prompts for judgment. Differences at a join may be deliberate. Text checks cover a few literal English and Chinese phrases. A clean report cannot guarantee every action is visible. A partial or chance-sampled review requires separate coverage. Keep private boards outside published folders. They include the script and cast, and block external media.

Inspect the board in phone and wide framing. Rehearse the decisive moments, then check the actual player with real text, reduced motion, quick and slow advances, resume, audio when applicable, and contrasting branches. Check framing, hands, readable expressions, competing movement and unintended differences at rejoins. Repair the draft and rerun. Record the turn, example routes, findings, conscious exceptions and verification limits in the existing QA notes. Never mark an unviewed board as visually verified.

For Chinese phone stories keep text-first reveals, interlinear alignment, cached speech and bookmarks. For requested watch adaptations retain the same story labels and use the watch's own supported scene recipes and emulator checks. The board previews the Story 2 stage only. Always retain destination validation and the full release checks.
