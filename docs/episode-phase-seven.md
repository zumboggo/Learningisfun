# Phase 7 · Character acting, physical comedy and mobile playback

[Read Super Supportive 32](https://zumboggo.github.io/ChunkyChinese/?episode=supportive-32-v1) · [Play the uninterrupted rehearsal](https://zumboggo.github.io/ChunkyChinese/?episode=supportive-32-v1&rehearsal=1) · [Watch with dialogue hidden](https://zumboggo.github.io/ChunkyChinese/?episode=supportive-32-v1&screening=1) · [Run the phone test](https://zumboggo.github.io/ChunkyChinese/?episode=supportive-32-v1&benchmark=1) · [Visual showcase](https://zumboggo.github.io/Learningisfun/stories/shared/phase-seven/)

Alden expects an important next step. Gorgon sends him home to sleep. The scene turns into an invitation, an adolescent joke, a fight with a cat carrier and a farewell that stops halfway through the door. The learner reads each intertitle before revealing its performance. The full rehearsal and diagnostic use the same story state and native SVG stage as the reader.

## Source, reader and continuity

The production catalogue ended with Episode 31. The registered EPUB matched SHA-256 `846e32b5e0a0df9e8a162feec7a46af456089b1fc7a399baeff0b3d10d24fb63`. The verified passage contained 1,169 normalized characters. Both inclusive start and exclusive end occurred uniquely in Chapter 9. The private storyboard and source record preceded production. Alden’s anatomical right hand stays taped, Gorgon stays restrained, and the open salsa jar and detached lid carry over. The last line cuts off when Gorgon begins speaking. Nothing establishes Hannah’s fate.

The Mandarin adaptation has 42 reviewed and voiced entries, 21 directed reveals and two reconverging two-way choices. The four routes measured 95.30–95.38% familiar vocabulary. The reader offers simplified Chinese, reviewed pinyin, English, cached Mandarin speech, reading position, bookmarks and a downloadable offline edition. The final framing edits reused all 42 annotations and audio files byte for byte. The remaining registered Chapter 9 excerpt is 274 normalized characters. The continuation workflow supports that actual chapter end. The EPUB, vocabulary data, speech cache and private source remain outside the repositories.

## What changed on screen

| Beat | Direction and visible action |
| --- | --- |
| The answer | Hold the two characters at first. Alden leans into his question and begins a gesture. On the ordinary answer his shoulders lose height while his brows stay up. |
| Gorgon considers | The lips briefly move, the horn silhouette tips on uneven arcs, then the head settles. A medium composition keeps the downward look and the open jar together. The invitation comes back to Alden. |
| Alden finds his joke | His eyes drop. His untaped hand travels out, then behind the hairline. His attention comes back before the arm settles. In the first render his sleeve obscured his mouth. Moving the elbow out and putting the hand behind the head preserved his emerging smile. |
| Gorgon replies | A fixed close composition leaves room for the pause, a lid closure and an asymmetric mouth. Alden’s inhalation breaks into a single snort and a shoulder recovery. |
| The carrier | The viewer gets a close look at Victor noticing the carrier before seeing both bodies. The hind feet initially stay planted. Hands support different parts of the cat. The paw approaches the taped hand before Alden pulls it back. A closer lip, recessed shadow and gate place the tabby inside. |
| The door | The empty tuna tin drops into the bin. A wide shot restores the distance between the two speakers. The lever insert gives the hand a destination. The held final composition keeps the grip and the occupied other hand visible as Alden looks back toward Gorgon. |

## Performers and contact

`quick-thinking` gives Alden a hands-first delivery. `deliberate` gives Gorgon a gaze-first delivery. These profiles bundle tempo, amplitude, restraint and the order in which movement reaches the body. For private amusement the profiles have different pose sequences and a common ending clock. Existing actors retain their saved rig profile. A classroom author can apply either profile to a new rig and use the same intention on both participants. [Compare Alden and Gorgon](https://zumboggo.github.io/ChunkyChinese/?episode=supportive-32-v1&rehearsal=1&profiles=1) · [Character performance catalogue](../functions/learning-content/src/facial-performance.js)

Eight finite intentions cover an expectation falling, weighing an answer, receiving kindness, a scratch turning into a tease, restrained amusement, a laugh breaking through, recovering dignity and being stopped mid-action. Each includes preparation, change and recovery. Authored delays and intensity remain available. The rehearsal’s **Phone framing → Measure this frame** reports projected landmark dimensions and the proportion inside the viewport. Clipping can be measured geometrically. Painted overlap and competing movement still need inspection in the picture.

Victor’s coat, cream bib and muzzle, ringed tail and dark carrier draw on his approved appearances in Episodes 26, 27 and 29. A reusable cat rig articulates ears, head, torso, four paws and tail. The carrier station shares one sampled clock between the cat, the handler’s two fixed-length arms, the shell and gate, the tin and the final lever. Save/replay stores named endpoint states. The paw–finger separation at the closest sampled swat was 11.92 native drawing units at 977 ms. It exceeded 125 units by 1.40 seconds. Across 20 sampled browser poses the rendered wrists matched the solver within 0.001 native units. These establish separation and registration. They cannot establish that a viewer recognized danger. [Native motion](../functions/learning-content/src/animal-motion.js) · [Rig](../public/stories/animated/rigs/victor-tabby.json) · [Set](../public/stories/animated/sets/consulate-departure/set.json)

## Measured playback

Before implementation, rerunning the old ordinary Episode 31 test reproduced a slow WebKit sip (48 ms p95, compared with 73 ms in the previous phase’s run). The original drawing repainted a full artwork mask while sleeves and the glass moved. The revised renderer prepares three lossless static layers at the approved image resolution and reuses them. The same SVG joints, eyes, reflection, hands, jar and lid still animate. The original path is available during preparation or if preparation fails.

| Desktop WebKit at 390 × 844 | Earlier p95 | Revised p95 |
| --- | ---: | ---: |
| Ordinary sip | 49 ms | 18 ms |
| Rehearsal sip | 50 ms | 18 ms |
| Second ordinary sip | 50 ms | 18 ms |
| Back/Next around the sip, ordinary | 48 ms | 18 ms |
| Open lid, ordinary | 20 ms | 18 ms |
| Reflection, ordinary | 18 ms | 18 ms |

Across the matched ordinary sequence, WebKit median/p95/p99 went from 17/48/50 to 17/18/19 ms. Gaps above 33.4/50/100 ms went from 131/8/0 to 0/0/0. Rehearsal went from 17/49/51 to 17/18/18 ms, with counts 119/15/0 and 1/0/0. Chromium’s pooled p95 stayed near 17.7 ms. Three-trial median first-stage time went from 293 to 234 ms in ordinary WebKit and 94 to 89 ms in Chromium. Chromium’s measured ordinary startup JS heap grew from 9.0 to 13.7 MiB. Eight matched frames had at most 13 pixels differing by more than 16 channel levels. These are animation-frame scheduling measurements on a desktop host. They do not measure a panel’s refresh or GPU memory. The exact Episode 31 JSON used for both builds was 3,837,999 bytes. [Full timing distributions, heap, pixels and reproduction](../experiments/mobile-playback/README.md)

The opt-in phone test mounts the actual production stage and uses the reported viewport, pixel ratio, user agent and motion preference. Run each playback mode with the tab visible. It reports ordinary frame intervals, upper percentiles, long frames, first-frame time, package-ready time and JS heap where exposed. Copying the report is local. The test has no account or progress writer and sends no measurements. No physical S23 Ultra, lower-powered Android or iPhone was accessible in this run. A 390-pixel desktop viewport is recorded separately from physical hardware.

## Direction on unseen dialogue

An independent author sealed two seated scenes and an answer key before the generic compiler and Codex first-reading instructions were frozen. The semantic pass received only the raw scripts. It identified the English reversal on turn four and the Mandarin reversal on turn six, including the affected listener. Both script-only versions produced zero cues on these inputs. In English, changing the shot name produced essentially the same face size on a seated actor. In Mandarin the interpreted director made the clue clearer but framed it more tightly than the eventual joke. The manual cut held the clue and spent its close shot on the payoff. The experiment rendered 336 frames and checked 672 seated actor poses across phone and desktop compositions. No model runs during playback. [Sealed experiments, frame comparisons and complete results](../experiments/character-direction/holdout/README.md)

## Silent viewing and release

The two silent screenings and their independent first readings are recorded in the [screening ledger](../experiments/episode-32-screening/README.md). Geometry checks, blind AI observations and human viewing are separate forms of evidence. No human screening result is claimed.

The canonical runtime is pinned at `7a92c1f77948884bd52a54194701aeccd7e378cf`. The Learning is Fun production learning-content function activated deployment `6b20fa76765de0fd2c33`. The matching classroom performance studio, screening room, authoring skills and playback diagnostic draw on that production runtime.

On Episode 32, 24 warm browser/mode/scenario conditions covered 3,804 callbacks. The 95th percentiles ranged from 17.6 to 18 ms. Three WebKit rehearsal intervals exceeded 33.4 ms, with none over 50 or 100 ms. The tested assembled package measured 3,961,148 bytes or 2,750,344 gzip bytes. [Episode 32 scenarios, samples and provenance](../experiments/mobile-playback/episode-32/README.md)

The second viewer saw the head rub as sheepish, called Victor’s look the comic payoff and followed the cat into the carrier and the carrier to the door. The near miss looked like an odd arm movement. Gorgon’s private amusement and the emerging joke were unclear. The observer saw Alden look back but read it as a goodbye. An alternate two-person ending made the speaker visible while shrinking Alden and his grip. The door composition remains in the release. [Eleven intended beats against the unaided reading](../experiments/episode-32-screening/README.md)

## Release checks

The canonical production build and episode suites passed. The full Vitest run reported 1,396 passing tests. A separate release-candidate run of the final animal station, profile delivery, illustration contact and rehearsal tests reported 15/15. The held-out runner reproduced both automatic cuts and the manual variants, and the historical Phase 6 inspector reproduced the prior locked experiment. The final Chunky package passed all eight desktop/phone choice paths and both intro checks before staging. Its hosted JSON is 3,961,147 bytes, with a decoded package budget of 2,977,816 bytes. The one-byte difference from the benchmark packet is serialization. The release's series record carries the live reader, hosted asset and guard for the following passage. [Public series record](https://github.com/zumboggo/ChunkyChinese/blob/main/stories/authoring/series/super-supportive.json) · [Learning is Fun deployment history](https://github.com/zumboggo/Learningisfun/actions/workflows/deploy.yml)

## Verified publication · December 15

Chunky Chinese published `ef2905c245aed0763a0ed6fc6f14378063f97704`. The publisher verified all 16 selected live files before recording Episode 33’s continuation in `812f8c5616cdad8f13b515189641ff25c812124b`. The exact release passed 21 desktop/mobile browser cases and 60 legacy cases. Four further cases used the public production URL, including cold offline playback with Mandarin speech, both directing versions, restored contact state, the final reveal, silent screening and the diagnostic. Learning is Fun served the showcase from `11b1fe744e456155a26e6438e882bf94af9116c8`. The public reader, 21-shot film, three-view profile demonstration, silent cut and diagnostic opened at 390 CSS pixels. All three gallery videos played from the public site. [Chunky Chinese deployment](https://github.com/zumboggo/ChunkyChinese/actions/runs/49499759349) · [Learning is Fun deployment](https://github.com/zumboggo/Learningisfun/actions/runs/49499046121) · [Recorded continuation](https://github.com/zumboggo/ChunkyChinese/commit/812f8c5616cdad8f13b515189641ff25c812124b)

The published diagnostic also ran both modes at 412 × 915 CSS pixels, DPR 3.5, on desktop Chromium emulating Android. Across eight shots per mode the per-shot p95 ranged from 17.9–18.5 ms in the reader and 18.2–18.6 ms in rehearsal. The maximum p99 was 18.7 ms in each mode. There were zero gaps over 100 ms. The two packages were ready in 1,503 ms. Start to first frame was 59 ms and 12 ms respectively. Chromium reported 78 MiB of JS heap before and after. This run used the host machine's CPU/GPU. [Per-shot public diagnostic report](../experiments/mobile-playback/episode-32/published-diagnostic.json)

## Phase 8 recommendation

Start with a short response that **changes an action already underway**. Show the reaching hand, let the other character visibly initiate the interruption, then return to the same unfinished movement. Compare that cut with the same two actors held in one composition. Screen both at normal speed on the S23 Ultra with fresh human viewers before adding new expressions. For Victor, isolate the instant that causes the recoil and test whether a viewer can point to the paw and threatened finger in real time. The current measurements leave room for that staging work. Repeat the phone benchmark on a lower-powered Android and iPhone Safari as devices become available.
