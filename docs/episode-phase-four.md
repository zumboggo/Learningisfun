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

## Where the system still needs work

The navigation graph uses authored lanes and a soft penalty for people. Continuous actor-to-actor collision, arbitrary moving furniture and the full mechanics of rising from a pulled chair remain open. Door operation follows the handle during the swing; the open leaf can stay in place after release. Loose objects use authored timelines. Cloth, independent finger articulation, full interactive drawers and bags, and arbitrary free-form physics need separate work. The writing on small objects is easiest to read in an insert. Source-specific Mandarin and historical rigs need their own approved rear artwork.

The planner recognizes a limited set of dramatic phrases and explicit event hints, and samples bounded paths through branching scripts. It does not interpret an unrestricted premise by itself. An author still supplies the actual dialogue, dramaturgy, consequential choices and any interaction the engine cannot infer. The small demonstration does not establish professional animation parity or a speedup across a season.

## Phase 5

1. Film a continuous sit, pull, lean and stand at one desk. Add seat, pelvis, foot and hand targets to a reusable chair. Test from both sides and at a narrow phone aspect ratio.
2. Run the same downloadable benchmarks on a lower-powered Android phone and an iPhone. Check cold offline launch, dropped frames during a close catch, heat during a long read, and touch targets at the reader's preferred text size.
3. Blind-review three new scene plans with different casts, including a Mandarin scene. Count author minutes, corrected beats and failures of physical storytelling. Give the director an explicit rule for restoring both faces after a reveal only if it improves those scenes.
