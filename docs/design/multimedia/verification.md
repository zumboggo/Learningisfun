# Session 4 acceptance record

## Browser checks

All automated study ran with isolated browser storage. The signed-in classroom checks used synthetic students, a teacher and a controlled Appwrite transport. Actual React routes, IndexedDB transactions, FSRS, the service worker, MP3 decoder, Web Audio playback and keyboard handlers ran in Chrome.

| Check | Result |
| --- | --- |
| A · Mandarin controller session | 30 intentional net ratings in Flow, hidden buttons, Mandarin Balanced, two pronunciations and a five-second automatic reveal. One rating undone and replaced. The recorded run contained 15 standard, 12 audio and 3 reverse prompts. All 12 timers appeared 0.2–0.8 ms after the audio end event, and every automatic reveal left at least the full thinking interval within browser measurement precision. Two listening prompts were replayed. |
| B · Offline travel | Downloaded audio, disabled networking, reloaded, finished three scheduled listening cards, closed and reopened the page and retained FSRS state. Reconnection acknowledged all four fixture reviews across the classroom and listening decks, with four corresponding review events and one stored record per ID. When a connection closes before an acknowledgment, the transport can resend the same operation ID. The fixture checks identical retry contents and unique stored events. Installed desktop Chrome also reopened a downloaded public pack offline in standalone mode and played it. |
| C · Ordinary student | Dashboard **Study Core Vocabulary** opened an existing-format Anaphora card. Enter revealed and 4 rated it. The Mandarin deck had a separate audio-first override. |
| D · Hands-free | Ten complete Listen and Recall items offline, with actual word and translated-meaning recordings. Exercised pause, resume, previous, next and replay. The listening component has no scheduling or academic completion write path. |
| E · Teacher | Created a two-card deck from CSV, matched an MP3, previewed listening and reverse before publication, detected a missing file and an invalid row, and downloaded the attached private recording through a simulated signed URL. No classroom assignment or production learner record was created. |
| F · Visual | Eight browser viewport/theme combinations, including 375 × 667, 393 × 873, 412 × 915, tablet portrait/landscape and two desktop sizes. Tested 70–160% text, Chinese and reduced motion. No horizontal overflow in the eight inspections. Existing long Markdown and gesture checks also ran in the regression suite. |

Browser fault injection also verified quota rollback, pause and resume during a pack, retaining cards after media removal, an empty listening pool offline, a corrupt clip reverting to visual recall, and ignoring a held rating key. Controller setup rejected a conflicting key and saved a working custom mapping across reload. Clearing the mapping and restoring defaults also passed.

The full project test command passed, including 275 Vitest files and 1,452 cases, plus the project’s Node checks. The production build passed TypeScript, story validation, bundling and service-worker generation. The playback tests use controlled completions to cover dialog and tab interruptions, replay during a countdown, stale callbacks from another card, blocked sound, failed decoding, and manual reveal. Backend fixtures cover ownership, classroom membership and the card-to-file association.

Run a production preview on port 4194 with base path `/Learningisfun/`. Use `node scripts/check-multimedia-browser.mjs`, `node scripts/check-multimedia-classroom.mjs`, `node scripts/check-multimedia-installed.mjs`, `node scripts/check-pronunciation-traffic.mjs` and `node scripts/check-multimedia-recovery.mjs`. Optional environment variables are `CHROME_PATH`, `PLAYWRIGHT_MODULE`, `LIF_PREVIEW` and `LIF_CAPTURES`. Classroom fixtures and PWA installation require localhost. The installation check uses a fresh desktop Chrome profile and removes its temporary app registration.

## Screens and recording

![Visual, listening, productive recall and revealed answer](previews/presentations.jpg)

[Audio prompt](previews/audio.png) · [Full answer](previews/answer.png) · [Reverse prompt](previews/reverse.png) · [Standard prompt](previews/standard.png) · [Keyboard replay and automatic reveal video with browser audio](previews/controller-session.webm)

The 13-second recording captures actual browser audio, replay, the thinking interval, reveal and keyboard rating.

![Eight viewport and theme captures](previews/themes.jpg)

## Payload and network

Measurements compare production output with upstream `b6841ba` using the same dependencies. Raw values sum emitted assets. Gzip values compress each asset individually. Entry HTML referenced six JS/CSS resources in both builds. The app shell still precaches 23 manifest entries. New study features remain optional chunks.

| Measure | Upstream | Session 4 |
| --- | ---: | ---: |
| Entry JS/CSS, raw bytes | 670,054 | 670,998 |
| Entry JS/CSS, gzip bytes | 186,419 | 186,695 |
| All emitted JS/CSS, raw bytes | 4,137,875 | 4,200,150 |
| All emitted JS/CSS, gzip bytes | 1,304,028 | 1,327,616 |
| Service-worker shell | 667.06 KiB | 667.99 KiB |

Opening the public practice landing screen requested zero pronunciation files. Downloading every supported Mandarin track requested 72 MP3s. The subsequent 30-card mixed session requested zero. A separate 50-presentation audio-first pass over 24 distinct words made 24 recording requests with an injected 180 ms delay per request. Repeating the 50 presentations from cache made zero. These counts exclude the shell and normal study synchronization. The guide gives byte-based storage and classroom bandwidth estimates.

## Second-pass fixes and limits

The review pass uncovered a first-visit service-worker race and an offline mismatch between the request headers for preloaded code and browser module scripts. Download now prepares the study routes, and the worker can match identical content-hashed code across request variants. Other refinements included contextual recording priority for ambiguous pronunciations, local voice selection, controller-only session start, explicit silent-prompt fallback, filtering listening eligibility before scheduled caps, stronger interruption tests and the shortcut from David’s Chinese workspace.

Physical Samsung S23 Ultra, mobile Safari/PWA, Bluetooth button delivery, headphones, screen lock, telephony interruptions and OS-level storage eviction remain unverified. Mobile dimensions are simulated. Offline checks use browser network controls. Server sync was checked against idempotent fixture acknowledgments. Production checks use public demonstration data. The browser can suspend Web Audio and speech in the background, and the shipped experience pauses when hidden. Spoken accuracy and naturalness have not received a native-speaker listening audit. A browser key map applies to all keyboards on that device. Native gamepad polling, automatic import from Chunky, ZIP import and separate skill mastery are outside this release.
