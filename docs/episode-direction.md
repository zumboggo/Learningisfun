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

Use a medium or wider shot for hand gestures, especially the book and notebook. On a flat background the illustrated objects accompany their gesture only. For a persistent study item or transfer, use a layered set and its object commands below. For a new draft run the catalogue again when changing hosts. A pinned host may offer fewer performances.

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

## Direct on a layered set

Choose a layered location in the studio's illustrated background library, or load its descriptor from `public/stories/animated/sets/<id>/set.json`. Use `episode:direct -- --catalogue` to discover the current destination's marks, objects, layers and shots. A package can give a set its own background ID. For a portable package, embed the selected backdrop and layer images. Keep the source set reusable for the next production.

The [location pack guide](episode-locations.md) lists the classroom, reading room and village market marks, recommended compositions, source artwork and standalone export command.

A mark has a horizontal position and foot baseline in percentages, an actor height relative to the stage, and a draw depth. The same depth order applies to actors, scenery and objects. Put a desk front just ahead of its seated mark. Layer rectangles use top-left coordinates. A conditional layer can draw the door leaf when the door is closed. Use the existing pack descriptors as examples. Validate every route through a mark or prop interaction.

```story
scene classroom
object door open
show Kevin proud at doorway
camera wide cut
I: The chairs are the ideal audience. They never ask a follow-up question.
walk Kevin to student_desk_left
camera track Kevin over 1.4
I: I have brought supporting documentation.
rest Kevin seated
object notebook hold Kevin
object notebook open
camera insert notebook cut
# gesture take-notes
react Kevin point
I: Under “pause naturally,” I write “two and a half seconds.”
```

Use `place A at MARK` for a cut, `walk A to MARK` for the crossing and `look A at MARK` for an eyeline. A named set object also works as the gaze target. The traditional `show A neutral left` still works. Use `rest A relaxed` to stand. The object table tracks the current holder, placement and open/closed state for the life of the scene. Use `object notebook give Mei` after staging Mei within reach, or `object notebook put student_desk_left` when leaving it. Open and closed use those exact words. For close study work use a supported cartoon rig and the writing or reading gesture on the line that needs it. A scene change initializes the next set.

| Composition | Command |
| --- | --- |
| Establishing or fitted two-shot | `camera wide cut` or `camera two Kevin Mei cut` |
| Conversation from behind Mei | `camera shoulder Mei Kevin cut` (swap actors for the reverse angle) |
| Listener reaction or extreme close-up | `camera listener Mei cut` or `camera extreme Kevin cut` |
| Dramatic push or pull-back | `camera push Kevin over 2` or `camera pullback over 2` |
| Follow a crossing or reveal a subject | `camera track Kevin over 1.5` or `camera reveal Mei over 2` |
| Object insert | `camera insert notebook cut` |

Place the camera cue immediately before a readable beat. Continue remains available during movement. Inspect the approach and recovery, the owner's wrist, object visibility, and the next route join with the actual cast. Door state, a transfer of ownership, and an actor's gesture are distinct instructions. Select the shot and timing that make the action visible. Use hand-authored marks within reach for contact. Furniture and props do not supply a general collision or physics solver.

Play the [Kevin and Mei comparison](https://zumboggo.github.io/Learningisfun/#/game/perfect-excuse). The shared renderer boundary, adapter design and references for the next phase are in [the architecture notes](episode-animation-architecture.md).

## Direct a thought or a physical exchange

In the [performance studio](https://zumboggo.github.io/Learningisfun/#/game/performance-studio), choose the cast, set and performance. Scrub through the moment before contact, shared grip and release. Switch to another character and inspect the six-frame strip. On the teacher storyboard choose **Direct this line** to preview a dramatic intention, facial performance or compatible object cue against the actual draft. From the line editor, **Choose in performance studio** opens a linked rehearsal. **Use this beat in draft** sends only the selected cue and intensity back to the open editor. Review the preview with the draft’s own cast, then apply it. Applying the preview preserves the readable line. The editor evaluates all reachable versions of that line and checks the resulting script. Restore the gaze or camera explicitly on the beat where attention shifts.

A facial marker immediately precedes the line it animates. Adjacent markers can give the speaker and listener different thoughts. The optional intensity is `subtle`, `normal` or `strong`. Each performance resolves to timed brow, lid, pupil, mouth, cheek and head targets on the existing rig. The catalogue includes the artists' thought labels and times. Kevin, Mei and Mr. Hepting have performance profiles separate from their drawings. Use the neutral profile and explicit, source-faithful direction for other casts.

```story
look Kevin Mei
# acting Kevin nervous-smile
# acting Mei polite-disbelief subtle
Kevin: I had exactly the right answer a moment ago.
```

Object continuity belongs to the scene state. A pencil can share an actor's hands with one book or notebook. An offer leaves the giver holding the object until a give. Withdrawing cancels the offer. Keep a readable line after each change that must be visible. Place both actors at reachable marks on the same side of obstructing furniture. For a writing reveal, seat the writer with a pencil and open notebook. The text in the following cue is the actual text drawn on the page.

```story
object pencil hold Mei
I: Her thumb rests on the pencil.
object pencil offer Kevin
I: His hand opens.
object pencil withdraw
Mei: What kind of emergency?
object pencil give Kevin
I: This time she lets go.
object notebook hold Kevin
object notebook open
object notebook poised
I: The point touches the page.
object notebook write "Buy a pencil."
I: He has written himself a reminder.
```

In the studio, expand **Motion strip** during a transfer and choose **Inspect sampled grips**. Each row reports the visual holder, visible object count and any shared-contact gap in CSS pixels. Use the inscription field when directing a writing beat. The script reviewer flags unreachable contact estimates, missing rigs, repeated cuts, consecutive identical reactions and divergent staging at branch joins. A wide estimate alone cannot establish actual contact. Inspect the wrist against the object, near and far hands, seat or desk occlusion and the end of the stroke on the real destination. Play once with captions hidden. Compare representative frames at the same timestamp and replay after a revision. Leave reading time, bookmarks and accessibility controls with the host.

The [paired editions of Supporting Documents](https://zumboggo.github.io/Learningisfun/#/game/supporting-documents-comparison) preserve the archive's exact lines and choices. [The Emergency](https://zumboggo.github.io/Learningisfun/#/game/the-emergency) is the library contact and listening benchmark.

Named-mark walks ease into and out of travel. The actor's feet and the tracking shot read the same travel progress, including a paused crossing. Use a steady two-shot or a named track when the movement changes the relationship. A desk or chair can hide the foot plant, so also rehearse the approach in a wide shot.

## Directing a scene from intentions

In the teacher storyboard, open **Direct the dialogue**, choose the lead and the scene purpose, and preview the proposed directions beside their reasons. Apply the proposal to the draft and use the existing staging undo if the performance needs a different approach. The public Performance Studio opens without a draft. Opening it from a draft also enables insertion of a compatible rehearsed beat.

For a script with branches, supply its normal package and a small JSON plan. The event's exact dialogue or source line selects the beat. A named role identifies the performer. An object and an action can request a physical operation on the current set. Without event hints the director recognizes a limited vocabulary of English and Mandarin turns, including admissions and apologies. An explicit event resolves an ambiguous line. The output includes the basic, automatic and reviewed scripts, a count of proposed directions, the turning point, individual reasons and warnings. A spoken line, branch or object state that cannot support a proposed direction is grounds to revisit the plan.

```sh
npm run episode:direct -- --find 'desk pencil' --limit 6
npm run episode:direct -- public/stories/shared/phase-four/directing-basic.json --plan stories/animated/living-world/spare-page.plan.json --output spare-page.story
```

The basic demonstration uses compact cast references. For production direction requiring the full rig inventory, use the normal editable episode package with its character assets. To create a fresh linear scene, supply a plan with a cast in `roles` and an ordered `beats` array of `{actor,text}` entries. The director can select a compatible set from the supplied package and choose separate starting marks. Supply `location`, `positions` and `events` when the scene requires precise blocking. The learner receives ordinary compiled Story 2 instructions. [Editable comparison plan](../stories/animated/living-world/spare-page.plan.json) · [Phase 4 evidence and continuation](episode-phase-four.md)

## Producing from an ordinary premise

Run `npm run episode:produce -- init NEW_DIRECTORY --premise "A school library charges a late fee of one true sentence."` in an authoring session. The workspace holds the premise, local asset shortlist, purpose, character wants, editable scenes and per-scene intentions. Codex develops the story and language there. Run `npm run episode:produce -- build DIRECTORY --scene ID --board /tmp/rehearsal.html` for a single scene. Review the actual stage and adjust the selected beats. Run `npm run episode:produce -- package DIRECTORY` to validate branches and combine the reviewed work. Packaging requires fresh results for each scene. The final script plays locally, including on devices without a model connection. [Complete worked production](../stories/animated/friday-fee/) · [Experiment and reproduction commands](../experiments/fresh-direction/README.md)

A version 2 scene plan can suggest a shared shot on the supportive reply immediately after a recognized reveal. Let the private reaction play first if it carries the scene. Check both faces and conversational space at phone width. Use explicit role, intention or object information for ambiguous prose, especially a subject omitted in Mandarin. Keep the actual spoken line, interlinear readings and branch result. One locked five-line test passed through the director with no recognized turn or proposed cues. [Candidate results](../experiments/fresh-direction/candidate-results.json)

## Two-person conversations

Try the bilingual script-only pass on a new conversation. Add an author-time reading when the intent depends on unspoken knowledge, a reaction that belongs to the listener, or an object that changes meaning. Stage ordinary exchanges in a held composition and rehearse the reveal at the learner’s pace. [Beat cards, timing and seven reusable sequences](episode-conversation-direction.md)

## Directing an individualized performance

Give each regular an identifiable route through a thought. Set `rig.performanceProfile` to a registered profile. `quick-thinking` lets a hand reveal the thought early. `deliberate` can acknowledge the same joke with a gaze, a pause and one head movement. Try `# acting ACTOR dry-amusement normal` on two actors on the same beat. Change intensity separately. Use `scratch-and-tease`, `weigh-an-answer` or `caught-mid-motion` when the text earns that action. Repeating a signature gesture on every line weakens it.

In the author-time beat card, identify whose expectation changes, the first line that licenses the change and its visible signal (eyes, mouth, hand, posture, pair, object or stillness). Compare the cost of cutting on a clue with saving the close shot for the payoff. Measure the actual phone frame in rehearsal, then inspect face/hand overlap, contrast and the joint travel yourself. For comic business, let the animal notice first. Keep support and resisting feet visible together, show release, and check the carried or settled state on Back, reload and an ordinary silent hold.

Screen the actual native film with dialogue and identifying labels hidden. Give a fresh viewer open questions before showing the intended beats. Record literal descriptions separately from specific emotions inferred. Revise a missed beat, then repeat with different neutral labels. Run the opt-in phone benchmark in ordinary and rehearsal modes and record the browser, viewport, median, upper percentiles and stalls. Distinguish a physical phone from a phone-sized desktop viewport. See `docs/episode-phase-seven.md` and `experiments/character-direction/first-reading.md`.
