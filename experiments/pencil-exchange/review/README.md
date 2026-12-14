# Reproduce the independent playback review

Open the same standalone HTML edition in Chromium with network access disabled. The harness opens a 1280 × 720 desktop viewport and a 390 × 844 phone viewport at device scale factor 1. It tests Mei and Kevin, then Mr. Hepting and Lin. The phone keeps the same two-shot. The screenshots crop to `#exchange-stage`, so a 390 px viewport produces a 366 px-wide stage with the current page margins.

From the Learning is Fun implementation root, use an available local Playwright installation. `PLAYWRIGHT_MODULE` can point to an absolute Playwright module path when it lives outside the experiment.

```sh
node experiments/pencil-exchange/review/playback.mjs \
  --file public/stories/shared/pencil-exchange-trial/native.html \
  --renderer native --output '/path/to/trial/Evidence'
```

Repeat with `anime` and `rive` as filenames and renderer IDs. `--mode performance` runs three fresh Chromium processes, each with a new profile, per cast and viewport. `--mode playback` captures the stills, plays the twenty-second take, records a WebM, and exercises the reader controls. `--mode smoke --viewport tablet` checks real Chromium navigation and the eight sample frames at 1024 × 768. `--cast primary|recast` and `--viewport desktop|phone` select individual cases.

Capture times are 3600, 5200, 6400, 15300, 16300, 16310, 16700 and 19000 milliseconds. The two adjacent samples cover the requested 16.3-second instant and the centre of the shared-grip interval. At handoff the live run samples every animation-frame callback. Elsewhere it samples at approximately 160 ms intervals. The separate frame-pacing run avoids inspection during the measured 2.2 seconds. A new browser process gives a cold application load. Filesystem and driver caches may already be warm. The heap measurement uses Chromium's `Runtime.getHeapUsage` after garbage collection at 19 seconds.

For native SVG, the review code reads the rendered pencil outline, socket circles and wrist transforms. For animeStudio SVG, it also reads the two rendered pencil endpoints and wrist matrices. The Rive browser bridge exposes submitted paths. The report distinguishes those coordinates from renderer readback, and checks the canvas screenshot for visible yellow paint along the shaft. Every raw sample records the source of its reported geometry. CLI-authored Rive constraint measurements belong to the separate authoring experiment.

Use Python and Pillow to build the offline comparison page, contact sheet and summary after the captures finish.

```sh
python3 experiments/pencil-exchange/review/report.py '/path/to/trial'
```

The HTML viewer reads stills and clips from the sibling `Evidence` directory. Keep these files together. The summary records byte sizes, SHA-256 checksums, browser version in the raw files, readiness, frame intervals, retained JavaScript heap, backing-store memory, grip measurements, screenshot checks and navigation failures.
