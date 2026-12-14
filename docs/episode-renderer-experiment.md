# One pencil exchange in three renderers

Can the hand that receives a pencil look equally convincing after a pause, a fast tap and a saved-game reload? Use the reading-room set, Kevin, Mei and the single pencil from *The Emergency*. Keep the native Story 2 player as the reference. This document records the original experiment design. The completed trial includes three browser readers, an authored Rive CLI project, a second cast and measured results. [Open the comparison](https://zumboggo.github.io/Learningisfun/stories/shared/pencil-exchange-trial/) · [Read the findings](episode-renderer-results.md)

## What the host supplies

`captureRenderBeat(story, state, scriptLines)` produces a detached, structured-cloneable version 1 record when a readable beat begins. Use the compiled story, the current `StoryState` and `pack.script.split('\n')`. An adapter can read the current node, story cursor, reader step, cast poses and gaze, logical objects, camera, named marks, depth-ordered layer definitions, queued cues, gesture annotations and authored facial intentions. Look up artwork from the host package by location, character, object and layer ID. The record contains no image bytes. Mark x/y coordinates are percentages of the stage and scale is relative to stage height. [Contract implementation](../functions/learning-content/src/renderer-experiment.js)

`sampleRenderBeat(record, {elapsedMs, settled})` projects the visible object ownership at a particular instant, including the temporary giver grip after the story has already committed the receiving actor. Draw one object per returned object ID. The returned contact includes normalized reach weights and the current contact phase. A continuing offer can be recovered from the object's `offeredTo` field on subsequent beats. Resolve the contact endpoints from the two rigs' world-space hand sockets. Each renderer supplies its own artwork transforms, wrist placement and occlusion. On unreachable targets, report the gap and show the settled item. [Shared contact sampler](../functions/learning-content/src/contact-motion.js) · [Native grip placement](../src/components/animated/physical-contact.tsx)

The reader owns branch choices, the seed and saved steps. On Next, discard the previous beat's outstanding animations. For pause, pass the same elapsed time on every draw. For a resumed save, call `replayStory` with the saved seed and steps, capture its current beat and sample with `settled: true`. Reduced motion uses the resolved pose and preserves the decision point. To scrub within a beat, capture it once and sample absolute times in any order. The regression test compares replay with forward traversal before transfer, during contact and after release. Run `node --test functions/learning-content/src/renderer-experiment-checks.mjs` from the implementation root. [Ownership regression](../functions/learning-content/src/renderer-experiment-checks.mjs)

## The 20-second test take

Use one fixture derived from the library exchange, the same approved art and a locked two-shot for the whole take. These timecodes are a fixed rehearsal schedule. Interactive readers still control advancement in the episode. Capture the native reference first at 1280×720 and 390×844, then use identical marks, viewport, dialogue, expression intensity and cue times in both experiments. Start with Mei holding the pencil and Kevin's hands empty.

| Time in take | Story action | What must read with captions hidden |
|---|---|---|
| 0.0–3.0 s | Mei looks up. Kevin looks at the pencil. | His attention leaves her face before his hand moves. |
| 3.0–6.0 s | Enter the offer beat. Hold the final pose. | Mei extends the pencil. Kevin reaches, leaving a gap. |
| 6.0–9.0 s | Enter the withdraw beat. “What kind of emergency?” | Her hand moves first. His hand finishes in the empty space. |
| 9.0–12.0 s | Kevin considers his answer. Hold the two-shot. | Mei waits while his confidence fades. |
| 12.0–15.0 s | Deliver the same shortened reply on all three takes. | His gaze returns to Mei and his empty hand settles. |
| 15.0–18.0 s | Enter the give beat. Use the shared clock for release. | Both hands meet the same pencil. Kevin withdraws it once. |
| 18.0–20.0 s | Hold on Mei's empty hand and Kevin's pencil. | The result survives an extended hold. |

Export comparison stills at 3.6, 5.2, 6.4, 15.3, 16.3, 16.7 and 19.0 seconds. Repeat from the bookmark immediately after entering the give beat. Then step backward and replay, jump ahead mid-offer, pause in shared contact and repeat in reduced motion. Compare object ID and owner exactly, record the visible grip error as a fraction of pencil length and inspect both hand silhouettes. Capture package bytes, cold first-scene time, p95 animation-frame interval and memory in the same browser. Record minutes spent adapting this first pair of characters and the time required to reuse the result for another pair.

## Rive experiment

Rive's Web runtime uses JavaScript and WebAssembly. Its low-level interface can instantiate multiple artboards, apply animations and control their time in a caller-owned render loop. The editor provides bone-chain IK targets, bend direction and constraint strength. View models expose authored properties to runtime data. These facilities support a shared contact target, independent facial controls and a single draw surface. [Web runtime](https://rive.app/docs/runtimes/web/web-js) · [Low-level clock](https://rive.app/docs/runtimes/web/low-level-api-usage) · [IK targets](https://rive.app/docs/editor/constraints/ik-constraint) · [View models](https://rive.app/blog/getting-started-with-data-binding)

For the first trial, author one `.riv` file with the two recognizable busts, two arm chains, the pencil and a project-owned reading-room backdrop. Bind the grip target, hand opening, gaze, brows and mouth to the host values. Map input to the fixed take above. A backward seek should restore the initial artboard and reapply the fixture clock deterministically if an authored state machine carries history. Count setup and restart costs. Package the pinned Web runtime, matching WASM and `.riv` locally. Verify the offline standalone in its own prototype because its content security policy currently admits inline native code and image data. [Rive runtime initialization](https://rive.app/docs/runtimes/web/low-level-api-usage)

## animeStudio experiment

The referenced project is `denerFernandes/animeStudio`. Its core compiles scene documents, evaluates a scene at a supplied time and renders SVG. Its rigs support bone chains, IK, look-at controls and clips. The engine can run independently of its desktop editor or video pipeline. [Project and core example](https://github.com/denerFernandes/animeStudio#using-the-core-directly) · [Author documentation](https://denerfernandes.github.io/animeStudio/)

For the first trial, bind the same two character drawings to two small `toon.json` rigs, with one named socket on each participating hand. Translate the captured marks and cue times into one `scene.json`. Evaluate only the current beat and its absolute time with the core's `compileScene`, `evaluateScene` and `frameToSVG` path. Supply the pencil transform from the sampled owner and grip targets. Benchmark live SVG updates at both viewport sizes. Rasterized or video output may be useful for inspecting fixed frames, but reader controls, branch recovery and grip correctness require the live prototype. [Core evaluation example](https://github.com/denerFernandes/animeStudio#using-the-core-directly)

Keep all three results beside the native take. Recommend a second experiment only if the replacement preserves character identity, makes the offer and withdrawal readable without text, keeps every tested grip attached and offers a measurable authoring or rendering advantage. The browser editions and CLI authoring tools are isolated from the production episode runtime. [Reproduction guide](../experiments/pencil-exchange/README.md)
