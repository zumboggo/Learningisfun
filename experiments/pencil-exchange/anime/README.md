# animeStudio pencil exchange

This test renders the same twenty-second exchange as the native Story 2 trial. It uses animeStudio core 0.6.2 at Git revision `a0548fec54d554c952b9f416a4563aba92d525e0`. The production player has a separate entry point and imports none of this code. [Pinned upstream source](https://github.com/denerFernandes/animeStudio/tree/a0548fec54d554c952b9f416a4563aba92d525e0/packages/core)

## Playback

From the Learning is Fun implementation directory, build the independently playable HTML with the cast plates exported by the shared calibration script.

```sh
node experiments/pencil-exchange/build.mjs anime /tmp/pencil-anime.html /tmp/pencil-art
```

`mount(container, assets)` decodes both actors' painted plates once. Each `draw(sample)` builds small Toon character documents and a scene document. The first sample passes the pinned engine's Toon and Scene schemas. The adapter compiles each sample with `compileScene`, evaluates its timestamp with `evaluateScene`, then serializes the result with `frameToSVG`. The stage includes a single pencil prop. The room, foreground, cropped bodies and facial drawings are referenced through an SVG image atlas so re-rendering an arm does not copy its actor's PNG bytes.

The shoulder and two segment lengths come from the reference geometry. animeStudio solves each elbow from the wrist target and bend direction using its two-bone IK chain. The second rig per actor draws the thumb or reaching finger over the pencil, using the same constraints as the palm. Faces blend between calibrated drawings. The reader still owns logical ownership, reading holds, pace, saved progress and navigation. It can seek directly to any time.

`inspect()` counts the rendered pencil elements and measures rendered endpoints and wrist origins by transforming SVG coordinates back into the 960 × 540 stage. Its grip distance uses the pencil's rendered axis and the semantic socket fraction. This also returns the per-wrist error against the target. Ownership and phase come from the shared reader state. A stroke's width and the apparent fingertips remain a visual judgement.

## Rebuilding the browser runtime

The prebuilt MIT-licensed ES module in `vendor/core.js` is ready for an offline trial. Rebuilding is optional. Use an existing installation of this repository's development dependencies. The two pinned upstream dependencies may be fetched into a temporary directory. The browser module includes their MIT notices in the exported SVG metadata.

```sh
git clone https://github.com/denerFernandes/animeStudio.git /tmp/pencil-animestudio-source
git -C /tmp/pencil-animestudio-source checkout --detach a0548fec54d554c952b9f416a4563aba92d525e0
npm install --prefix /tmp/pencil-anime-dependencies --no-audit --no-fund --ignore-scripts --save-exact svg-pathdata@9.0.0 zod@4.6.7
node experiments/pencil-exchange/anime/rebuild-core.mjs /tmp/pencil-animestudio-source /tmp/pencil-anime-dependencies/node_modules
```

The bundle with schema validation and license texts occupies 565,150 bytes, or 162,165 bytes with gzip. The shared HTML builder includes a single selected renderer and embeds its media. This trial exercises the native audio-free SVG scene, prop, layered artwork and skeletal APIs. Continuous live vector facial controls, native animeStudio prop reparenting and full character reconstruction remain separate experiments.

## Inspectable Toon and Scene files

This command extracts one evaluated frame from the independently playable HTML. It writes the room and single pencil in `exchange.scene.json`, a Toon file for each named actor with its painted body, head, arm segments and IK controls, plus its foreground finger Toon. PNG/WebP plates are embedded in the documents. The exported files do not depend on a browser atlas. Both casts were exported and validated using the official schemas and scene compiler.

```sh
node experiments/pencil-exchange/anime/export-frame.mjs public/stories/shared/pencil-exchange-trial/anime.html primary 16310 /tmp/anime-exchange-frame
```

## Measured trial

In one offline desktop Chromium pass, seeking every 100 ms from 0 to 20,000 ms produced 201 samples per cast. Every sample drew one pencil. Against the rendered pencil sockets, the largest grip errors were 0.0013 px for Mei and Kevin and 0.0016 px for Mr. Hepting and Lin. The renderer's SVG matrix rounding accounts for the small difference from exact floating-point targets. Pencil length stayed within 0.0023 px of its initial 61.45 px. The cast changes needed no additional adapter code or visual edits.

| Rendering work | Mei and Kevin | Mr. Hepting and Lin |
| --- | ---: | ---: |
| Cast replacement and first displayed drawing, warm local session | 29.7 ms | 26.2 ms |
| Median synchronous seek, draw and SVG geometry inspection | 0.5 ms | 0.4 ms |
| 95th percentile synchronous seek, draw and inspection | 0.8 ms | 0.5 ms |
| Reused full-body poses | 14 | 15 |
| Reused face drawings | 28 | 29 |

The timings include rebuilding two body rigs and two finger overlays per sampled pose. They exclude the browser's later paint and display refresh. The final standalone HTML occupied 2,642,615 bytes with both casts and the room embedded. Wall time from the first upstream source check to the first functional two-wrist smoke was about six minutes. It was about fifteen minutes to the reviewed two-cast HTML, including plate integration, sleeve and hand revisions and geometry testing. Shared plate preparation ran concurrently.

The visual checks compared the initial pose, offer, withdrawal and transfer with native snapshots. Corrective work restored the far arm on turns and matched the native hand outlines, sleeve contour and cuff. An isolated additive dissolve keeps face interiors opaque. A browser pixel test blending opaque red and green portraits halfway over blue produced RGB (128, 128, 0). The drawn intermediate eyes and body poses still depend on the number and timing of the captured plates.
