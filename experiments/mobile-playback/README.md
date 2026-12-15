# Episode 31 at phone width

On this desktop WebKit run, the ordinary sip's p95 frame interval went from **49 ms to 18 ms**, with 58 and 0 intervals over 33.4 ms. The two versions used the same published Mandarin script, approved cast, room, container commands and source images.

Episode 32 has its own current-build test of the head scratch, cat notice, near miss and interrupted departure. [Episode 32 warm playback controls](episode-32/README.md)

## Scope and provenance

Both players loaded the unchanged 3,837,999-byte public story from Chunky Chinese revision `c409071c67`. The SHA-256 is `d4a132ba7b2293aaf5d88a7313c21b04475e3c9856520c1515e895bfcd6512cd`. The comparison uses Learning is Fun revision `2b31d4753d` and the canonical Phase 7 working tree captured at source hash `e4db6a65dad448cee9690fdfdee2fb7ef3c71bb027b0f29a911551fff61558bb`. The receipt includes every imported production source digest, the browser versions, and the host Apple M4. [Provenance](provenance.json)

The ordinary harness mounts the actual StoryStage, advances native Story 2 states on the first route and lets its ordinary clocks run. The rehearsal uses the real ConversationRehearsal component, its normal play button, camera, and previous/next controls. The page viewport is 390 × 844 CSS pixels at device scale 1. Installed desktop Chromium and WebKit ran the local, audio-off benchmark. Mandarin audio, the full reading interface, remote delivery and physical-device behavior require separate host checks.

## Frame observations

| Engine | Mode | Version | Intervals | Median ms | p95 ms | p99 ms | >33.4 ms | >50 ms | >100 ms |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Chromium | Ordinary | Phase 6 | 1071 | 16.7 | 17.7 | 17.8 | 0 | 0 | 0 |
| Chromium | Ordinary | Phase 7 | 1073 | 16.7 | 17.7 | 17.8 | 0 | 0 | 0 |
| Chromium | Rehearsal | Phase 6 | 1066 | 16.7 | 17.7 | 17.8 | 1 | 0 | 0 |
| Chromium | Rehearsal | Phase 7 | 1066 | 16.7 | 17.7 | 17.8 | 0 | 0 | 0 |
| WebKit | Ordinary | Phase 6 | 937 | 17 | 48 | 50 | 131 | 8 | 0 |
| WebKit | Ordinary | Phase 7 | 1071 | 17 | 18 | 19 | 0 | 0 | 0 |
| WebKit | Rehearsal | Phase 6 | 905 | 17 | 49 | 51 | 119 | 15 | 0 |
| WebKit | Rehearsal | Phase 7 | 1067 | 17 | 18 | 18 | 1 | 0 | 0 |

Each row pools the conversation, reflection, lid, sip, three rapid back/next pairs around the sip, and a second full sip. Each case uses a 2.2–3.66 s window. Intervals are wall time between successive animation-frame callbacks. A callback measures a scheduling opportunity and may occur sooner than one display refresh. No compositor trace or physical panel refresh counter was available. The test alternated version order between browser engines and ran each timed condition once. Exact counts and per-case percentiles are archived. [Case results](outcomes.json) · [Compressed raw frame intervals](intervals.json.gz)

| WebKit p95 (ms) | Ordinary Phase 6 | Ordinary Phase 7 | Rehearsal Phase 6 | Rehearsal Phase 7 |
| --- | ---: | ---: | ---: | ---: |
| Almost-spoken question | 18 | 17 | 18 | 18 |
| Eye/reflection | 18 | 18 | 18 | 17 |
| Open lid | 20 | 18 | 22 | 18 |
| Sip | 49 | 18 | 50 | 18 |
| Back/next ×3 | 48 | 18 | 48 | 18 |
| Second full sip | 50 | 18 | 51 | 18 |

## Startup, heap and package size

| Browser | Mode | First stage, old → new ms | New plates ready, ms | Chromium JS heap, old → new MiB |
| --- | --- | ---: | ---: | ---: |
| Chromium | Ordinary | 94 → 89 | 153 | 9.0 → 13.7 |
| Chromium | Rehearsal | 117 → 98 | 158 | 8.6 → 13.0 |
| WebKit | Ordinary | 293 → 234 | 309 | Unavailable |
| WebKit | Rehearsal | 297 → 248 | 323 | Unavailable |

Startup is the median of three separate local navigations per cell in counterbalanced order, measured to the second scheduled frame after mounting the stage. The plate time records the first rendered `data-prepared` marker. Chromium heap comes from Runtime.getHeapUsage after startup. Decoded image buffers and GPU memory are outside that JS heap measure. Coarse pre/post-playback heap readings, individual startup trials and supported Chromium heap counters remain available. [Startup observations](startup.json)

The public Episode 31 JSON was 2,663,737 bytes gzipped in both builds. The combined ordinary/rehearsal benchmark JS was 160,430 → 172,466 bytes gzipped, with 30,821 → 31,725 raw CSS bytes. These bundle numbers include the benchmark entry and both native modes. The separate host site, audio requests and video are outside the bundle.

## Matched pixels

Each engine captured the almost-spoken question at 1,250 ms, the eye at 1,400 ms, the open lid at 1,900 ms and the sip at 1,900 ms through the real paused rehearsal slider. Screenshots used identical per-engine geometry. The highest mean absolute channel difference among eight comparisons was 0.02208 on a 0–255 scale. At most 13 pixels in one image changed by over 16 levels in any channel. The difference column multiplies the largest channel error by six. [Pixel counts and screenshot digests](pixels.json)

![Matched WebKit frames and amplified differences](webkit-matched.webp)

![Matched Chromium frames and amplified differences](chromium-matched.webp)

## Reproduce

From the implementation root, use a fresh build directory, the published Episode 31 JSON and an installed Playwright with Chromium and WebKit. If Playwright resides in the same project, omit its absolute module path. The Git checkout needs the recorded Phase 6 revision. The new build uses the working tree, so compare its source digests with the receipt before drawing conclusions.

```sh
node experiments/mobile-playback/build.mjs RUN_DIR /path/to/ChunkyChinese/public/stories/animated/supportive-31.json
node experiments/mobile-playback/measure.mjs RUN_DIR /path/to/playwright/index.mjs
node experiments/mobile-playback/startup.mjs RUN_DIR /path/to/playwright/index.mjs
node experiments/mobile-playback/archive.mjs RUN_DIR REPORT_DIR
python3 experiments/mobile-playback/pixels.py RUN_DIR REPORT_DIR
```
