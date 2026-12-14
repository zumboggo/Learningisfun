# The pencil exchange — renderer trial

**Keep native Story 2 as the episode renderer.** All three browser editions can play the 20-second exchange offline, and the authored Rive rig can bring both hands onto one pencil. For this exchange, the portable rigs added illustration preparation and produced larger readers. Neither demonstrated a performance or authoring improvement that would justify moving an episode.

[Compare the same frames and play each edition](https://zumboggo.github.io/Learningisfun/stories/shared/pencil-exchange-trial/) · [Experimental design](episode-renderer-experiment.md) · [Build and review instructions](../experiments/pencil-exchange/README.md)

## What the three readers actually render

| Edition | Rendering and control |
|---|---|
| Native Story 2 | The production React stage draws the approved vector characters, props and scenery. The trial supplies the seven scripted beats and an absolute rehearsal clock. |
| animeStudio 0.6.2 | The pinned upstream core compiles scene documents, evaluates two-bone IK and renders live SVG. The adapter builds the current scene for every draw. The body and expression layers reuse art captured from the native rig. A separate command exports editable Toon and Scene JSON for any instant. |
| Rive Canvas bridge 2.60.0 | The WebAssembly-backed low-level runtime draws a single pencil, working arms and fingers over the approved scene. Its browser geometry comes from the host solver. The benchmark measures this bridge. |
| Authored Rive project, CLI 1.14.1 | A separate 30 fps RML timeline contains bone chains, real IK constraints, wrist targets, facial and body layers, and pencil sockets. We measured the positions returned by Rive after solving both arms. Exporting a signed browser-loadable `.riv` requires an authenticated Rive session. |

All three readers compile the same Story 2 dialogue and use the same camera, cue times, ownership rules and two casts. The second uses Mr. Hepting and Lin. The portable art includes four facial and body samples per actor per beat. That preserves the approved designs in this camera angle while limiting how finely the face can change between poses. No new classroom assets or student data were needed. [animeStudio source pin and editable exports](../experiments/pencil-exchange/anime/README.md) · [Rive authoring, readback and runtime provenance](../experiments/pencil-exchange/rive/README.md)

## What the hands and faces show

At 5.20 s, Mei still holds the offered pencil and Kevin's hand stops short. At 6.40 s, the pencil returns toward her as the empty hand lingers. At 16.31 s both wrists meet opposite sockets and Mei still owns the pencil. At 16.70 s Kevin holds it, and the final hold keeps the pencil with him. Repeating the exchange with the second cast exercises the illustration and arm calibration independently.

The first visual review caught Kevin's resting sleeve disappearing as he turned. It also caught the library showing through a fading face, even though the wrist tests passed. The reviewed versions select a new body plate as the actor turns and keep the head opaque through transitions. The receiving fingers read most clearly in a close-up. At phone width the front-facing eyes and the small gap during the offer give a weaker signal than the full arm motion. The native face keeps sharper linework between expression poses. The final close-ups also show clearer fingertip and cuff details in native, an extra diagonal line at the animeStudio elbow, and fewer finger creases in the Rive Canvas bridge.

The primary and recast Rive projects compiled with zero errors or warnings. The offline review package contains both editable projects and two 20.00-second videos rendered by the official CLI, each with 600 frames at 960×540. In the official CLI's 16.30 s frame, the largest separation between a solved wrist and its corresponding pencil socket was 0.00199 stage px for Mei and Kevin and 0.00189 px for Mr. Hepting and Lin. Both are about 0.00003 of the pencil's 61.45 px length. The CLI reports coordinates after its constraint solver runs. The browser bridge's submitted wrist coordinates and a screenshot of its visible pencil provide different evidence.

## Browser measurements

Median of three fresh Chromium processes for each cast and viewport. Cold times run from local-file navigation to the first ready scene after browser animation frames. The machine and filesystem cache were warm. The p95 column is the median of the three runs' 95th-percentile frame intervals during the give beat. Package sizes include both casts and all dependencies. Values in paired columns are **desktop / phone-sized viewport**.

| Reader | Cast | Standalone size | Cold first scene (ms) | p95 frame interval (ms) | Retained JS heap (MiB) | Backing storage (MiB) |
|---|---|---:|---:|---:|---:|---:|
| Native | Mei and Kevin | 1,572,966 B | 73 / 71 | 17.4 / 17.5 | 5.71 / 5.71 | 0.38 / 0.38 |
| Native | Mr. Hepting and Lin | 1,572,966 B | 68 / 73 | 17.6 / 17.6 | 5.71 / 5.71 | 0.38 / 0.38 |
| animeStudio | Mei and Kevin | 2,642,615 B | 102 / 106 | 17.6 / 17.6 | 7.09 / 7.09 | 0.95 / 0.95 |
| animeStudio | Mr. Hepting and Lin | 2,642,615 B | 107 / 104 | 17.6 / 17.6 | 7.09 / 7.09 | 0.95 / 0.95 |
| Rive Canvas bridge | Mei and Kevin | 5,645,771 B | 246 / 239 | 17.6 / 17.6 | 6.73 / 6.72 | 10.02 / 10.02 |
| Rive Canvas bridge | Mr. Hepting and Lin | 5,645,771 B | 248 / 246 | 17.6 / 17.6 | 6.73 / 6.71 | 10.03 / 10.03 |

The desktop viewport was 1280×720 and the phone viewport was 390×844 on the same Mac running headless Chromium 148. Frame intervals include the browser refresh cadence. These results cannot distinguish two renderers that both finish inside the same refresh window. Heap was read after forced garbage collection. The backing-storage column captures additional browser-reported allocations, including typed buffers. Neither column measures total browser, GPU or device memory. Across 36 runs there were no measured frame intervals above 50 ms. [Per-run measurements and edition hashes](../experiments/pencil-exchange/review/benchmark-results.json)

Across the two casts, three editions and desktop/phone viewports, all 384 playback checks passed with networking disabled. The tests included a full 20-second run, pausing in contact, backward seeking, rapid advancement, changing casts, saving and reloading, and system-requested reduced motion. A 1024×768 tablet viewport also loaded and displayed all eight stills for each cast and edition. An additional overlapping-cast-load check ended with one active stage and pencil in each player.

Independent rendered-SVG wrist measurements found a worst error of 0.00000031 pencil lengths in native and 0.0000179 in animeStudio at the 16.310 s shared grip across both casts and viewport sizes. The animeStudio sweep checked 402 cast/timestamp combinations, found one rendered pencil throughout and measured a worst wrist-to-socket gap of 0.0016 stage px. The Rive Canvas bridge reported the submitted wrists. The independent screenshot check found the exposed yellow shaft at 18–19 of 21 positions sampled along its centre. The separate authored project supplies the numerical Rive IK result above.

## Authoring and Phase 4

The native reference reused the existing Story 2 rigs. It took approximately four minutes from starting the trial to the first runnable native reader, including the shared script and host. The same reader already supported the second cast. Preparing the common adapter also required a portable-art extractor, mark calibration and the shared live target sampler. Once built, the extractor took 4.0 seconds to sample Mei and Kevin and 3.9 seconds to sample Mr. Hepting and Lin on the recorded pass. Those are tool run times. They exclude development and review.

The animeStudio adapter took about 15 minutes of elapsed agent work through the reviewed reader, including integration and two visual corrections. Recasting required no cast-specific code edits. The Rive work took about 15 minutes through its reviewed authoring and bridge passes, and generating, checking and rendering the eight reference frames of the second authored cast took about three seconds after calibration. Workstreams ran concurrently. These estimates cannot establish a human animator's authoring speed or the cost of creating a reusable rig from scratch.

For Phase 4, put the next production pass into the anticipation of the withdrawal and the receiver's gaze change, particularly at phone size. Keep the timecoded exchange as a regression fixture for future handoffs. Before reconsidering an engine change, the missing comparison is hands-on authoring time on a second action with a different camera angle and editable facial controls. This trial measured a single camera, two character pairs and a linear cue sequence. The bookmark test covered replay on that sequence. Native-independent object ownership, a branching episode, physical mobile hardware and a signed Rive web runtime take remain outside these measurements.
