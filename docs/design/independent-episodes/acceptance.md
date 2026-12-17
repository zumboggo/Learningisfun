# Session 7 release checks

Tests used the production frontend, the released Mandarin packages, their real recordings and disposable learner accounts. The revised edition was served on a separate local origin. Production class verification used authenticated, read-only Appwrite calls. All deliberate test writes went to fixture data. [Study guide](README.md) · [Session 8 readiness](readiness.md)

| Experience | Observed result |
| --- | --- |
| Independent viewing | The learner opened Chinese, listened to Mandarin, followed 22 presentations, chose two branches, changed support, saved three expressions and a line, closed the page, and resumed at exactly the same position. |
| Original and revised editions | Saved 今天 before the update. Inserted a line, moved a line, repeated identical dialogue, corrected punctuation, pronunciation and translation, changed a choice and branch, and deleted and replaced expressions in a controlled fixture. The old route remained available against its original digest. An explicitly started new edition offered the corrected 今天 only after the learner reached it. The unvisited branch offered no updated scene. Edition and route tests also cover explicitly renamed IDs. |
| Contextual replay | Replayed the highlighted original and compatible revised line and returned to the ongoing route. The bookmark matched its original value. The revealed practice card opened the private replay, ignored a rating input during the overlay and returned to the same revealed card. The original FSRS state and review-event arrays compared equal before and after the entire run. |
| Assistance and controls | Tested full support with multiple encounters, adaptive support with one encounter, hidden dialogue, temporary translation, word lookup, slower audio and replay. A blocked playback promise offered a visible “Show line” recovery. Held keydown left the bookmark unchanged. Numeric responses selected authorized choices. |
| Travel and privacy | Installed desktop Chrome PWA relaunched in a standalone window while offline. Both prepared stories, audio replay, word inspection, saving and context return worked offline. Removing one episode’s download preserved its bookmark. Four deliberately saved examples became four server records with the isolated production handler. Its first successful acknowledgement was dropped and retried. A separate account could not open the personal workspace. |
| School separation | Independent viewing produced zero academic attempt writes. The existing Session 6 assigned-episode test again verified that vocabulary inspection and source saves preserved academic progress. The complete regression suite also exercised grades, assessment scoring, notebook responses, reading and flashcard scheduling. No school permission or backend schema changed. |
| Mobile layout | Checked widths of 320, 390, 412, 768, 1024 and 1440 pixels with reduced motion. Phone inspection found that phrases were stacking one per row and that two headers occupied valuable space. The revised player lays phrases across the dialogue and keeps navigation and replay within reach. These were desktop Chrome viewport simulations. |

## Gallery

| Independent home | Enjoy the Story | Contextual replay |
| --- | --- | --- |
| ![Independent homepage](home.png) | ![Adaptive Mandarin dialogue](adaptive.png) | ![A saved expression highlighted in its conversation](context.png) |

[Continue Story](continue.png) · [Library on tablet](library-tablet.png) · [Preparation](preparation.png) · [Full support](full.png) · [Listening immersion](immersion.png) · [Word popover](word.png) · [Saved line](saved-line.png) · [Offline download](download.png) · [Completion](completion.png) · [Short phone-sized walkthrough with recorded Mandarin](conversation.webm)

## Performance and storage

| Measurement | Observation on this Mac |
| --- | --- |
| Fresh personal library | 806 ms in the final installed-browser run. Zero story package and MP3 requests. Only the selected episode opens its package. |
| First episode | 877 ms from selecting the story to the notice, 977 ms through accepting and skipping the optional teaser to the first meaningful scene. |
| Resume and prepared playback | 861 ms to reopen an existing route online. Offline scene launch took 791 ms after relaunching the installed PWA. A separate ordinary browser run took 349 ms. The two-story offline playback and vocabulary sequence made zero same-origin requests. |
| Dialogue and vocabulary | Median controller action through the next beat was 59 ms, including an intentional 55 ms input-settling delay. Replaying a recording to Chrome’s playing event took 58 ms. Word lookup, deliberate save and closing the popover together took 183 ms. |
| Memory | Sampled JavaScript heap was 18.6 MB after two lines and 24.5 MB after 22. A later page near completion measured 24.3 MB. These samples include app and test code and exclude GPU/decoder memory. They do not establish a mobile peak or a long-term leak bound. |
| Downloads | *Today, You’re the Teacher* uses 71 distinct recordings totalling 1,502,928 bytes. Package, recordings, cover, poster and teaser total 5,934,925 bytes. *A Message from Tomorrow* uses 81 recordings totalling 1,587,312 bytes and 5,143,580 bytes overall. The two original packs have no overlapping recording filenames. The revised rehearsal reuses the original recording references. |
| Classroom bandwidth | One fresh preparation of both originals is about 11.08 MB per device before code, vocabulary sync and HTTP overhead. Preparing on 30 devices would transfer roughly 332 MB of static media and package data. A prepared replay needs no additional media requests. Personal examples use existing Appwrite writes. Costs depend on existing quotas and actual deliberate saves. No new provider or subscription was added. |

The main bundle at gzip level 9 grew from **127,561 bytes** for Session 6 to approximately **127.8 kB**. The independent episode page adds about **6.2 kB** compressed plus its lazy shared dependencies. Both released package files retained their original SHA-256. GitHub Pages contains no rehearsal edition.

## Reproduce

1. Run `npm run build` and `node scripts/independent-episodes/rehearse.mjs` in the task checkout.
2. Set `LIF_PREVIEW=http://127.0.0.1:4198/Learningisfun/`, `PLAYWRIGHT_MODULE` and `CHROME_PATH` to the local Playwright module and Chrome binary.
3. Run `node scripts/check-sentence-reader.mjs --episodes`. Add `--installed` for the standalone offline relaunch. The browser harness intercepts external writes and uses its own isolated records. Use `LIF_EPISODE_CAPTURES` for a temporary image directory and `LIF_RECORD_EPISODE=1` to record the short walkthrough.
4. Run `node scripts/check-sentence-reader.mjs --vocabulary` for the Session 6 regression. Run the full `npm test` and production build for release. The local full suite used two Vitest workers and passed 1,527 Vitest tests in 284 files plus 211 Node tests.
5. The separate `scripts/sentence-reader/verify-browser.mjs --vocabulary --episodes` check reads David’s authorized production class and catalog, opens both independent episodes, reloads a local bookmark and switches to immersion. Its browser profile is disposable.

Physical Android, headphones, 8BitDo Micro input, headset buttons, mobile background and lock-screen behaviour still need hardware checks. A native-speaker pronunciation assessment remains open. Exact scene return across two physical devices remains unverified and depends on local visit history. See the [hardware checklist](README.md#controller-and-physical-acceptance).
