---
name: create-episode
description: Create, revise, package, publish and assign animated classroom story episodes in Learning is Fun for Ethics, AP Language or World Literature, and reusable character packs. Use the shared Story 2 format; maintain Twine only for already released episodes.
---

# Create Episode

Use the [project create-episode workflow](../../.agents/skills/create-episode/SKILL.md) to coordinate all destinations. For everyday animation, use **Direct this line**, preview the gesture or four-line sequence on the actual actors, then check the next rejoin.

For all Story 2 destinations, use [shared direction and rehearsal](../episode-direction.md) before drafting and again on the assembled package. Run the director with the destination's actual cast and runtime. The classroom guidance below applies to Learning is Fun. For standalone and Mandarin episodes, retain the host's own source, presentation, audio, assessment and publication rules.

Use Learning is Fun's native animated player and teacher studio. Follow scope: ideas/drafts do not authorize publication or assignment. Inspect the current checkout and AGENTS.md first.

Read [narrative craft](references/narrative-craft.md), [curriculum sources](references/curriculum-sources.md), the relevant class reference, [integration](references/app-integration.md), and [Story 2 format](references/story-format.md). Read the assigned texts and weekly vocabulary. Discover class/section, date/year and reading boundary from current material; ask only for materially missing information. Keep Canvas course IDs separate from app class IDs.

Use Dan Harmon's Story Circle as the dramatic spine and Lisa Cron's motivation and cause-effect principles. Write a warm, humorous, short-beat first-person adventure with a concrete student role. Learning works through the story's evidence and actions. Aim for 8–12 minutes plus the quiz, usually five to seven meaningful choices. In decision-led adventures, two or three may be major commitments. In literary adaptations, prefer brief local choices that affect replies, humour, attention or the next beat while reconverging before fixed source events. No fixed class-specific decision quota. Integrate weekly vocabulary naturally; otherwise call items episode concepts.

Every new episode ends with four knowledge MCQs, 25 points each, three correct required with review/retry. Narrative variables and fortune earn no learning points. Writing is optional or separate for all classes. Preserve independent Ethics portfolio work. The student survives, consequences remain within the episode, and other characters may face serious context-appropriate outcomes without graphic spectacle. Preserve canonical events and actual source quotations.

## Format and assets

Use one .story script/package for both Codex and Game → Create episode. Support up to four bounded numerical variables or yes/no toggles, individually visible or hidden. Reconnect branches, preserve stable IDs, and validate using the shared parser. Published versions and old attempts remain immutable.

**Main classroom student outside Ethics: Kevin (he/him).** Ethics uses the learner’s own first-person, solo journey; see [Ethics guidance](references/ethics-and-leadership.md#first-person-student-journey). For other new Learning is Fun classroom episodes, use `Kevin` and `public/stories/animated/rigs/kevin-cartoon.json` as the main student, replacing Lin in that role going forward. Reuse his approved graphic-novel design C with its narrowed neck and lowered head, tousled black hair, warm smile, white polo and dark trousers. The approved vector reference is `public/stories/animated/characters/kevin/approved-design.svg`; his recipe is first in `stories/characters/cast.json`. Use the supported `face: "kevin"`, `hair: "tousled"`, `finish: "polished"` recipe through the shared animation system. David approved the design and reported Kevin’s enthusiastic permission on 2026-10-26. Keep the source photograph private. This permission/provenance belongs in authoring records, not story dialogue. Existing released packages and saved attempts retain their cast; do not rewrite them automatically. Chinese and source-based standalone protagonists retain their established identities.

Use the other reusable hybrid graphic-novel cast: adult Mr. Hepting and Grade 11 classmates Mei, Lin, Yeyul and Jordan. David’s standing art preference is hybrid for the recurring cast and polished SVG for all newly created characters unless he requests otherwise. Reuse existing illustrated heads; do not generate new head artwork for each episode or emotion. New characters use the shared builder’s polished SVG default, without an image-generation step. Kevin wears his approved white polo and dark trousers. Other CDIS students wear red polos with white piping and navy trousers. The mascot is a panda. Kevin is the authorized real-student likeness described above; other student illustrations are original designs. Keep a common displayed height and baseline, generally one clear speaker at a time. Stage two characters together when their exchange or physical action is the point; do not reduce a confrontation to a narrated report. See [character prompt](references/create-character.md) and [shared character standard](references/character-standard.md) for new figures. Use validated appearance presets for vector characters; use imagegen for new bitmap artwork, verify alpha/alignment and compress WebP. Record provenance.

New packages must stay below 5 MB including all referenced images/audio, excluding shared runtime. Optional music starts off. Reuse the approved shared magical-taxi arrival/departure clips by default for taxi episodes; follow [the magical-taxi workflow](references/magical-didi.md). Other generated video remains opt-in. No TTS or live AI dialogue. Keep the Teaching Stone for Ethics, generic magical taxi for AP, and one-question journal for World Literature. Use one fiction disclaimer and Accept button; no recurring fourth-wall labels.

## Acting and framing

Read [the curated acting library](references/acting-library.md) before writing, then check the current app’s `functions/learning-content/src/acting-library.js` and generated `docs/episode-acting-library.md`. The live exports (`EMOTIONS`, `AUTO_ACTING`, `TALKS`, `RESPONSES`, `ACTIONS`) are authoritative if the bundled reference is older. Use only its supported emotions, resting poses, talking gestures, responses, moves, coordinated `act` action beats and camera settings. Do not invent animations or imply that static artwork has articulated joints. Lin, Mr. Hepting, Mei, Yeyul and Jordan have reusable manga-inspired `cartoon-v1` packs. Create characters through the shared JSON recipe or studio builder; export/import recipes between classes. Keep each identity distinct using shared face shapes and appearance options, including tunic/robe costume bases for historical settings; follow the character standard. Read [background style](references/background-style.md) when adding scenery. Use the polished SVG finish of the shared vector rig for new articulated characters; preserve raster `teen-v1` for old packages. Keep one consistent face/body style, continuous limbs, grounded idle movement and finite coordinated gestures. Reuse the same acting vocabulary for future characters. Let emotion choose automatic acting; add sparse intentional gestures and wide/medium/close shots for story emphasis. Use `story 2` / package format `2`. Keep already published Story 1 and Twine attempts unchanged.

### Choose acting that tells the story

Plan a few visible emotional turns and physical interactions while outlining each scene. Draw from the full available library instead of defaulting to neutral dialogue or narrating every reaction. Match intensity to the moment: shocked hands at the cheeks, angry clenched-fist emphasis, belly-holding laughter, excited raised hands, a scared recoil, frustrated facepalm, proud posture, pleading hands or disappointed slump. Let quieter listening separate emphases; do not fire every animation on every line or impose a gesture quota.

Emotion names and gesture names differ: use `shocked` → `shock`, `angry` → `rage`, `laughing` → `laugh`, `frustrated` → `facepalm`, and `pleading` → `plead`. Prefer automatic emotion acting; use an explicit `react` for a deliberate silent beat or override. For example, `Lin [shocked]: That was our taxi!` selects the coordinated expression, whereas `react Lin shock` requests the gesture. Use `act` only with the exported action names: `laugh` and `shock` are gestures, not `act` actions.

Use coordinated actions when bodies interacting matter: `give` for a mimed handoff, `challenge` for a confrontation, `bow` or `cheer` for a social beat, and the supported attack/block/dodge outcomes only when the source event calls for them. Stage both actors before paired actions and keep canonical outcomes fixed. Frame hand/arm acting wide or medium so wrists, belly holds and raised hands remain visible; reserve close-ups for facial emphasis. Preview the chosen character and cue at the actual framing, including reduced motion, and validate through the shared parser. A written stage direction alone is not a rendered animation.


### Folded arms and lances

Use `act Actor cross-arms "Caption"` for the transition, then `rest Actor arms-crossed` to keep both arms folded through dialogue and choices. Pair with `[angry]` for a sustained stern expression; the held pose suppresses automatic arm swinging. An explicit talking gesture or reaction may temporarily override it. Return to `rest Actor relaxed` to release. The action clears a held prop; put props away before using the held rest directly.

`prop Actor lance` attaches a long lance to the hand. `act Actor lance-threat Other "Caption"` levels it while the other character draws back, without a hit, and leaves it equipped. Stage both actors and use wide framing. For the separate `mounted-charge`, `wince` and `steady` cues, see acting-library.md (v6). Falls from horseback and broken-lance fragments still require honest narrative staging. Clear the prop when it is dropped or destroyed. Existing published episodes remain unchanged.

### Kneeling and defensive movement

Use `act Actor kneel "Caption"`, `crouch`, `duck` or `cover-head` for finite low movements. `attack-ducked` takes a second staged actor and fixes the outcome as a miss. These lower the cartoon-v1 body with bent, connected legs; they are not just torso tilts. For a ceremony or sustained shelter, use `rest Actor kneeling`, `crouched` or `sheltered`; return to `rest Actor relaxed` to stand. Keep full-body framing wide. Held poses persist across dialogue/resume, while action gestures finish and return to the resting pose. Legacy raster rigs retain their limited fallback; do not claim articulated kneeling for them. Rocks are still described in captions, not rendered projectiles. Preserve published episode snapshots; new library support alone does not rewrite an old Quixote script.

## Reusable scene beats

Use [scene beats](references/scene-beats.md) for emotional turns and quick staging. Read the current `scene-beats.js` definitions; use `beat preset Lead Listener "Caption"` only in Learning is Fun Story 2. Each beat stages exactly two characters and holds a caption for Continue, with expressions, listener reactions and framing. Lin is a girl; Yeyul is a boy. Preview the chosen pair in the studio, including reduced motion. Keep quiet dialogue between beats. Plan a concrete want, a relationship under pressure, a costly choice and one meaningful change; use existing variables for a later callback. Reuse an earlier detail with changed meaning. The preset supplies direction, not a generated story or automatic consequences.

Use the studio’s Choices and callbacks workshop to generate short reconnecting branches and optional later acknowledgments. Compare option outcomes from a real reachable state, then inspect relevant alternative histories. Scene beats offer Wide or Conversation framing (pair → speaker → listener); preview every shot and use wide for large gestures. See the scene-beats reference for insertion, variable limits and temporary preview behavior.

## Three writing passes

Apply the [opening check, choice–response–callback plan, and scene-trimming pass](references/narrative-craft.md#three-writing-passes) on every new episode or substantial story revision. Introduce the promised problem early, make each choice produce a distinct response, and remove beats that neither change the situation nor earn an emotional pause. Use a compact authoring plan and the existing Story 2 commands; these checks do not require new assets or runtime features. Preserve source events, reading clarity, student agency and separate knowledge scoring.

## Verify and deliver

Follow [efficient authoring](references/efficient-authoring.md). Validate script and quiz, preview contrasting routes, source fidelity, mobile/desktop access, resume and quiz retries. Use authenticated publishing and exact class/date assignments only as authorized. Follow repository checks/master publishing instructions and report actual verification limits. Do not create Canvas assignments or post grades without separate authorization.

Deliver playable link or unassigned package, class/date if assigned, size and validation. Updating this skill does not itself authorize assigning a new episode.

## Legacy maintenance

Released Twine episodes retain their original saves, scoring and writing. Read references/legacy only when maintaining those versions; the archived requirements never override the new Story 2 workflow. Do not migrate the back catalogue during routine authoring.

## Shared video model

For every generated episode clip, use the same Replicate model as Chinese episodes: `prunaai/p-video-2-pro`, normally 480p, six seconds, `mode="cost"`, `prompt_upsampler="off"`. Do not substitute another model unless David explicitly requests it. Verify the live input schema and billing configuration in a separate read-only check before submission; record the maximum charge and enforce the $0.15 total per requested clip including retries. Unknown or over-cap pricing blocks submission. With authentic archival audio, request silent mouth movement, replace the generated soundtrack offline, and label the visuals as a reconstruction.

## Ethics perspective

Every new Ethics episode uses the learner’s own first-person, solo journey and consequential decisions. Kevin may foreshadow the dilemma before departure but stays behind. Apply the [Ethics perspective and agency rules](references/ethics-and-leadership.md#first-person-student-journey) before outlining.

## Ethics reflection questions

For Ethics classroom episodes only, follow [the Ethics reflection guidance](references/ethics-and-leadership.md): two fixed questions and three episode-specific dropdown options for the third. Author and register the options for every new Ethics episode; preserve question sets attached to existing answers. Other classes keep their own formats.

## Rehearse expressive acting and contact

For significant emotional turns and object exchanges, consult the destination's current cue catalogue and the Phase 3 section in `docs/episode-direction.md`. Use character-specific thoughts and restrained listeners. Rehearse real contact across approach, shared grip, release and settled ownership. Use the performance studio and motion strip, then inspect the actual draft with the intended cast, camera and furniture on phone and wide screens. Recheck after revision. Preserve existing reader steps, canonical cast artwork, accessibility and saved choices. Record any destination fallback in the episode's review.

## Direct a living-world scene

Start from the current Learning is Fun production catalogue. Search by use and location, for example `npm run episode:direct -- --find "desk pencil pickup" --limit 6`. Choose a set with the required surface or handle, an approved cast and a traversable route. A portable object retains one identity from surface to hand and back. Put each pickup, examination, handoff, return or latch operation immediately before a readable line. Check the free hand, furniture depth, stance and final owner. For doors, open the leaf before routing another actor through its gated lane.

For a lightly staged draft, run `npm run episode:direct -- PACKAGE.json --plan scene.plan.json --output directed.story`. Review the generated text, choices and outcomes against the original. Check the turning point, each actor's objective and whose reaction the camera should show. The storyboard's **Direct the dialogue** preview can apply a reviewed pass to a draft. Compare a text-hidden performance at phone size before releasing it. Keep an expanded view of both actors when a close-up cuts off the reaction that makes a choice meaningful.

Use Performance Studio to scrub the approach, grip, lift and release, switch cast, adjust light and inspect the surface or wrist gap. Rehearse the final scene on its actual named marks and verify bookmarks, rapid advancement, reduced motion and offline playback. The native stage owns finite physical animation. The host owns reading pace and saved choices. See `docs/episode-surface-contact.md` and `docs/episode-phase-four.md` in the canonical implementation for the supported commands, scene plans and destination limits.

## From premise to a rehearsed physical scene

For an original English or Mandarin story, keep the ordinary-language premise, each character's objective, the consequential choice and the turning point in the production folder. In the canonical Learning is Fun implementation, run `node scripts/episode-production.mjs init NEW_DIRECTORY --premise "…"`. Codex writes the creative brief and dialogue, using the destination's current asset search and language requirements. Keep each scene's source, plan, directed draft and review editable. Recompile a revised scene independently. Review the held-out results and instructions in `docs/episode-phase-five.md` before treating an inferred action or camera change as reliable.

For a chair performance, choose a layered set with a registered chair station and a compatible cartoon actor with both hands available. In the interview alcove use `chair Kevin visitor_chair sit relaxed from left` immediately before a readable beat. The supported actions are `cycle`, `sit`, `hesitate`, `lean` and `stand`. A seated conversation keeps its pose across reader lines. Use a wide shot for the rail, seat, shoes and listener. Open **Performance studio → Full-body chair rehearsal**, rehearse both sides at quarter speed, compare the intended cast and scrub to grip, descent, seat and stand. Inspect the rendered artwork with overlays hidden as well as the target geometry. Preview the actual phone reader, reload mid-scene, then check the self-contained offline edition. A physical-device claim requires a run on that device.

## Directing a conversation

Use the shared native Story 2 stage for animated episodes. Before choosing shots, read the scene as each participant. Mark the expectation, the exact line that changes it, the person receiving that line and the first moment the audience may know it. Run the production desk with `--conversation`. When its local pass abstains, write the small author-time beat cards described in `docs/episode-conversation-direction.md`. Inspect the generated cues and branch rejoins. Spend a cut on a hand, an object or a listener when it changes what the audience can see. Reuse a still composition for an ordinary aftermath.

Rehearse both cast members on their actual floor marks. Use `camera medium-two A B cut`, `camera detail A eye over 1.1`, `camera negative A right cut` and finite `# acting A reconsider-question normal` where the story warrants them. The seated illustration rig supplies landmark framing, independent hands, a registered desk, lid and container. Use the near hand and the camera together so an interrupted gesture stays in frame. Check the actual silent take at phone width, then test it between the reader's intertitles, after Back and after a reload. The classroom conversation rehearsal and Episode 31's complete shot reel are linked in `docs/episode-phase-six.md`.

## Directing an individualized performance

Give each regular an identifiable route through a thought. Set `rig.performanceProfile` to a registered profile. `quick-thinking` lets a hand reveal the thought early. `deliberate` can acknowledge the same joke with a gaze, a pause and one head movement. Try `# acting ACTOR dry-amusement normal` on two actors on the same beat. Change intensity separately. Use `scratch-and-tease`, `weigh-an-answer` or `caught-mid-motion` when the text earns that action. Repeating a signature gesture on every line weakens it.

In the author-time beat card, identify whose expectation changes, the first line that licenses the change and its visible signal (eyes, mouth, hand, posture, pair, object or stillness). Compare the cost of cutting on a clue with saving the close shot for the payoff. Measure the actual phone frame in rehearsal, then inspect face/hand overlap, contrast and the joint travel yourself. For comic business, let the animal notice first. Keep support and resisting feet visible together, show release, and check the carried or settled state on Back, reload and an ordinary silent hold.

Screen the actual native film with dialogue and identifying labels hidden. Give a fresh viewer open questions before showing the intended beats. Record literal descriptions separately from specific emotions inferred. Revise a missed beat, then repeat with different neutral labels. Run the opt-in phone benchmark in ordinary and rehearsal modes and record the browser, viewport, median, upper percentiles and stalls. Distinguish a physical phone from a phone-sized desktop viewport. See `docs/episode-phase-seven.md` and `experiments/character-direction/first-reading.md`.
