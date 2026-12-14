# Phase 4 · The living world and the episode director

## Play and inspect

| Demonstration | What to look for |
| --- | --- |
| [After You](https://zumboggo.github.io/Learningisfun/#/game/after-you) | Watch the latch while Mei and Kevin try to yield the same doorway. Two decisions make four playable routes. Mei keeps the atlas after the catch. Mr. Hepting is the only person who gets inside. |
| [The Empty Chair](https://zumboggo.github.io/Learningisfun/#/game/the-empty-chair) | Yesterday's disagreement gives meaning to a change of mind the next morning. Follow the note out of Kevin's hand and into the notebook, then watch which chair moves. |
| [The Spare Page](https://zumboggo.github.io/Learningisfun/#/game/directing-comparison) | Switch editions on the same line, or choose all three. Try Kevin's admission with the dialogue hidden. |
| [Performance Studio](https://zumboggo.github.io/Learningisfun/#/game/performance-studio) | Begin with the reading-room pencil. Scrub the pickup, examine and return beats. Open the motion strip to measure the grip. Keep a pose, recast the actor and compare the same moment. |
| [Rehearsal images and half-speed motion](https://zumboggo.github.io/Learningisfun/stories/shared/phase-four/visuals/) | Matched directing frames, the library passage, four physical actions and four lighting studies. Opening a slow-motion sample is optional. |

The two premieres are unassigned. Each saves progress independently and offers a self-contained file under **Episode menu → Save offline edition**. Picture-only mode hides dialogue and narration and leaves the reader in control of decisions. Standalone files embed a repeated set illustration once even when a story visits it with different props.

## What future episodes inherit

- A registered tabletop or shelf supplies the same object geometry on the surface, in the hand and at release. Authors can direct pickup, examine, return, place, slide, a door handle, a slipping volume or a note tucked into an open notebook. The stage resolves which wrist to use and bends or steps within its supported reach. The save stores stable ownership and destination. Unreachable interactions remain visible to rehearsal. [Commands, recovery and tested limits](episode-surface-contact.md)
- A set can define walk lanes, obstacles, door gates, perspective marks, layers and a window-light pool. A walk to a named mark uses those lanes, scales with depth and turns along the path. A closed gate prevents travel through it. An occupied lane incurs a cost. Kevin and Mei have drawn rear silhouettes with costume and hair details; the classroom identity library shares this drawing system. Unsupported rigs retain their available view. [Set authoring and orientation](episode-locations.md)
- Ten optional lighting presets, one moving window-light pool per set, three environmental effects and up to two small background performers can be reused. Narrow layouts show one extra. The stage suspends secondary movement during pause, hidden playback and reduced motion. A story can leave the scene empty. Approved classroom and fiction rigs, scenery and artwork load from the destination's existing library.
- The author-time director can start with minimally staged dialogue or choose a compatible room and starting marks from a supplied cast and beat list. Twelve added intentions extend the existing acting and direction libraries. An editor can preview decisions, change ordinary source, test branches and undo a draft edit. Reader-facing playback uses deterministic commands. The storyboard checks reach, travel, overlaps, conflicting simultaneous directions and continuity; live wrist inspection and visual criticism remain complementary. [Authoring workflow](episode-direction.md)
- Search with `npm run episode:direct -- --find "desk pencil" --limit 6`. The destination-filtered result gives the source, size, usage, requirements and fallback. Pass `--chunky APP_ROOT` for the installed Chinese inventory. Byte counts on a room include its unique files. Shared runtime directions report zero **additional asset bytes**. Chunky retains its own language, audio, reading and bookmark controls. Pebble uses its existing native watch recipes.

## What automatic direction bought

*The Spare Page* has 13 source beats and a choice with two different replies. Four supplied event hints and the existing dialogue produced 19 ordinary instructions. The director independently selected “I wrote it six times. I still can't go over there.” as the turning point. It keeps the notebook attached through the concealment, directs Mei's gaze at it and lets the listener react. It generated the same story text, choices and outcomes across both routes. Human review changed two beats. Mei's look of sudden realization became polite disbelief; at the admission, a two-shot restores Kevin's expression and Mei's response together. The automatic cut still needs that second pair of eyes. This is one scene; cue counts establish how much instruction was generated, while a production-time saving across genres remains unmeasured. [Plan and script](../stories/animated/living-world/) · [Instruction-by-instruction report](../public/stories/shared/phase-four/directing-report.json)

## What the independent review changed

The reviewer played both stories at desktop, tablet and phone sizes, replayed the atlas catch from a bookmark and watched the gesture strips. On the phone, crossing Kevin's arms made his white sleeves appear disconnected from the books. The revised elbows stay outside his ribs and his palms support the bottom book. The loose atlas turns its teal cover toward the audience. At 36 catch samples, the largest wrist-to-socket error was 0.026 CSS pixel. One atlas and one stack remained visible.

In the first Studio staging, the partner stood between the audience and the pickup. Moving the partner exposed a second defect. A standing actor missed the low pencil by 14.4 CSS pixels at the grip and release on the default Studio stage. The actor now bends at the knees and keeps both soles planted. The corresponding samples measured 0.01 CSS pixel. The picture-only setting now survives reloading the story and hides the echoed line on choices.

## Offline playback measurements

Three fresh Chromium processes per edition and viewport ran with networking disabled. The viewports were 1280 × 720, 1024 × 768 and 390 × 844, in desktop / tablet / phone order. The reader was accepted automatically; readiness was measured at the second animation frame after the stage appeared. The tester restored a real bookmark, advanced through the reader, then sampled animation frames for 2.2 seconds and collected garbage before measuring JavaScript heap. Each desktop scene was held for another ten seconds to check the line, actor marks and object ownership. This measures a local cold file launch, not internet delivery time or total device memory. All 45 runs requested zero network resources. No physical iPhone or Android handset was available.

| Offline reader | File bytes | Median first frame, ms | Median run p95 interval, ms | Median retained JS heap, MiB | Intervals over 50 ms, all nine runs |
| --- | ---: | --- | --- | --- | ---: |
| The Emergency · Phase 3 | 1,362,942 | 76 / 76 / 76 | 17.1 / 17.3 / 18.0 | 5.74 / 5.74 / 5.73 | 1 |
| The Emergency · Phase 4 | 1,407,456 | 92 / 76 / 84 | 17.0 / 17.1 / 17.6 | 5.88 / 5.88 / 5.88 | 0 |
| After You · window moving | 1,014,691 | 76 / 79 / 90 | 17.3 / 17.3 / 17.5 | 5.63 / 5.64 / 5.64 | 0 |
| After You · window still | 1,014,630 | 67 / 68 / 69 | 17.5 / 17.4 / 17.5 | 5.63 / 5.64 / 5.64 | 0 |
| The Empty Chair | 1,141,704 | 85 / 75 / 74 | 17.3 / 17.2 / 17.1 | 5.54 / 5.54 / 5.54 | 0 |

The Phase 3 row uses the actual previously deployed Emergency HTML downloaded before this release. The two After You rows use the same three-actor beat and differ only in the window animation. File sizes are uncompressed standalone HTML; the hosted reader caches separate scenery files, and the motion studies load only when opened. The earlier Phase 3 native pencil trial measured 73 / 71 ms to readiness and 17.4 / 17.5 ms p95 on desktop / phone, using a different fixture. Use the paired Emergency rows for the closer comparison. Each raw run records sample count, worst interval, JavaScript heap, backing storage and the measured file’s SHA-256. [Raw measurements](../experiments/living-world/browser-results.json) · [Reproduction harness](../experiments/living-world/measure.mjs) · [Phase 3 renderer measurements](episode-renderer-results.md)

To repeat, export the three releases with `node scripts/export-perfect-excuse.mjs --edition ID DIRECTORY/ID.html` for `the-emergency`, `after-you` and `empty-chair`. Run `node experiments/living-world/measure.mjs DIRECTORY results.json`. Set `PLAYWRIGHT_MODULE` to an existing Playwright installation and optionally `PHASE3_READER` to a saved copy of the earlier Emergency release.

## Destination checks

The canonical front-end suite passed all 1,366 tests with two workers. The story checks replayed all four routes in the comedy, the quiet scene and both choices in all three directing editions. At the independent review's three stage sizes, all 54 sampled pencil frames cleared inspection. At desktop and phone sizes the Studio retained its scrub position, pinned pose and quarter-speed setting across a recast, including with reduced motion enabled.

Chunky Chinese synchronized 53 shared files and 16 scenery entries from the canonical runtime. Its 554 unit tests and 26 desktop/mobile browser cases covered imported surface directions, earlier episodes, Mandarin audio timing, interlinear reveals, interrupted downloads, offline resume and existing bookmarks. The Learning Content function accepted the new compiler release. [Canonical runtime](https://github.com/zumboggo/Learningisfun/commit/3ee002b81d1903b0e4140574658e042a9455c9f2) · [Chunky Chinese adapter](https://github.com/zumboggo/ChunkyChinese/commit/bcd938f7e450e8de82ee0d7dfc0c5e6f94a04500)

## Where the system still needs work

The navigation graph uses authored lanes and a soft penalty for people. Continuous actor-to-actor collision, arbitrary moving furniture and the full mechanics of rising from a pulled chair remain open. Door operation follows the handle during the swing; the open leaf can stay in place after release. Loose objects use authored timelines. Cloth, independent finger articulation, full interactive drawers and bags, and arbitrary free-form physics need separate work. The writing on small objects is easiest to read in an insert. Source-specific Mandarin and historical rigs need their own approved rear artwork.

The planner recognizes a limited set of dramatic phrases and explicit event hints, and samples bounded paths through branching scripts. It does not interpret an unrestricted premise by itself. An author still supplies the actual dialogue, dramaturgy, consequential choices and any interaction the engine cannot infer. The small demonstration does not establish professional animation parity or a speedup across a season.

## Phase 5

1. Film a continuous sit, pull, lean and stand at one desk. Add seat, pelvis, foot and hand targets to a reusable chair. Test from both sides and at a narrow phone aspect ratio.
2. Run the same downloadable benchmarks on a lower-powered Android phone and an iPhone. Check cold offline launch, dropped frames during a close catch, heat during a long read, and touch targets at the reader's preferred text size.
3. Blind-review three new scene plans with different casts, including a Mandarin scene. Count author minutes, corrected beats and failures of physical storytelling. Give the director an explicit rule for restoring both faces after a reveal only if it improves those scenes.
