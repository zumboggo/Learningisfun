# Reproducing the pencil exchange

The trial uses one Story 2 script, one camera and one clock for two casts. Its only prop is the pencil. All three HTML editions in `public/stories/shared/pencil-exchange-trial` open directly from disk and embed their dependencies. The comparison page also needs its adjacent `frames` directory. No experiment code loads in the classroom player.

## Build the readers

Run from the implementation root with the repository dependencies present. Calibration and browser review use Playwright with Chromium. Point `PLAYWRIGHT_MODULE` at an existing Playwright installation if it is outside the repository. The output and calibration directories below are disposable.

```sh
trial=experiments/pencil-exchange
out=/tmp/pencil-exchange-readers
art=/tmp/pencil-exchange-calibration
node "$trial/build.mjs" native "$out/native.html"
node "$trial/calibrate.mjs" "$out/native.html" "$art"
node "$trial/rive/prepare-runtime.mjs"
node "$trial/build.mjs" rive "$out/rive.html" "$art"
node "$trial/build.mjs" anime "$out/anime.html" "$art"
for cast in primary recast; do
  node "$trial/sample-cli.mjs" "$out/native.html" "$art/$cast.json" "$cast" "$art/$cast-samples.json"
done
```

The runtime preparation command checks the pinned archive digest. It also accepts a local package tarball as its only argument for an offline rebuild. The checked-in animeStudio core has its own source recovery script and notices. The production app's dependency manifest is independent of both engines.

## What an adapter receives

`fixture.mjs` compiles the seven beats with the production Story 2 compiler. `sample-rig.js` uses the shared contact-phase weights, each cast member's calibrated arm axes and the physical length between pencil sockets to calculate a target for each wrist. The reference solves its own scene through the unmodified production Stage. animeStudio solves the two-bone reach in its scene graph. The Rive Canvas page uses the shared host solution. The separate Rive authoring project supplies wrist targets to Rive's own IK constraints.

`calibrate.mjs` separates the approved set, occluding furniture, cropped heads and bodies from the native illustration. It samples four illustration poses per actor and beat. On turn or withdrawal the body plate includes the other sleeve in its current pose. The working arm, gripping fingers and single pencil are drawn live. These plate-based ports are specific to this camera angle. Their expression controls select and blend sampled art. The experiment does not provide independent editable brow, mouth and gaze rigs for every view.

`host.js` interprets an absolute playhead, pause, cast selection, reduced-motion preference and a bookmark containing the story seed and reader steps. Replay reconstructs the story state and resolves the visible pose on the restored step. All measurements refer to this particular take and adapter.

## Verify and compare

Run `node --test experiments/pencil-exchange/fixture-checks.mjs` to verify shuffled seeks, replay and socket geometry for both casts. Use the [browser review instructions](review/README.md) for the two viewport benchmarks, timed stills, independent geometry checks and recorded playback. Once all three capture sets exist, run the following from the implementation root.

```sh
node experiments/pencil-exchange/gallery.mjs "$evidence" public/stories/shared/pencil-exchange-trial
```

To assemble the local four-way gallery after recording the genuine Rive timeline, point the second argument of `gallery.mjs` at the offline delivery folder and append `--with-authoring`.

See the [experiment results](../../docs/episode-renderer-results.md), [animeStudio adapter notes](anime/README.md) and [Rive authoring notes](rive/README.md).
