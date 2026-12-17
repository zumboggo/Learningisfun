# Session 5 acceptance evidence

The first working passage was tested before extending the reader to other books and the class library. Verification used the Mac, desktop Chrome, the production frontend build, real local recordings and a disposable browser profile. Simulated viewports and key events do not establish physical-device or Bluetooth behavior.

## What passed

| Check | Observed result |
| --- | --- |
| Mandarin reading | Opened the 24-sentence Chengdu story, controlled pinyin, glosses and translation separately, played an actual sentence, opened a phrase, saved three new expressions and linked an existing 朋友 entry. |
| Offline restart | Downloaded all 115 recordings, closed the page, disabled networking, reopened at the saved sentence, looked up words, saved again, bookmarked, restarted offline a second time and navigated the full passage. The saved personal deck opened through its normal scheduled-study entry with zero ratings. |
| Duplicate and retry | The isolated account retained one card per new expression and four distinct source contexts. The existing synthetic study state was byte-for-byte equal before and after. A deliberately lost backend acknowledgement triggered an automatic retry. Every context became synced, with four stored rows. Real LIF context and scoped mutation handlers ran against isolated test records. Production student records were excluded from write tests. |
| Classroom | Verified the live Chinese class and its exact teacher, 409 source vocabulary cards and one existing 朋友 card. Read back all 23 published story paragraphs through the teacher-authorized API. Each story has one optional class association with no deadline or academic requirement. A disposable teacher browser profile followed the real workspace links, opened each annotated story, returned to its paragraph and opened its authored parallel translation. |
| English language learner | A synthetic English assignment used the existing translation interface, selective sentence reveals, vocabulary investigation, paragraph return and a question carrying the original quote and paragraph number. Its source text remained intact. Two paragraph translations were prepared. Re-reading the sentences requested zero additional translations. Original, supported and highly supported editions are covered by regressions. |
| Controls and extended reading | Simulated mapped keyboard input exercised replay, Flow, continuous listening, forward and backward navigation. An initial fast-input run missed a discrete arrow. The corrective regression dispatches multiple steps before React renders. The final browser stress run preserved the expected position after 107 transitions. |
| Visual and playback | Inspected seven layouts with reduced motion and the listed themes. The narrowest phone used 64 px source text and a vertically scrollable passage with reachable footer controls. The walkthrough uses actual browser frames and a copy of the reader’s own Web Audio output. Chrome decoded its 412 × 915 video to the end, with a non-silent audio track, in 10.75 seconds. |

## Screens and recording

[Immersion](immersion.png) · [Pinyin](pronunciation.png) · [Meanings](meanings.png) · [Full support](full-support.png) · [Saving a word](saved-word.png) · [Walkthrough with Mandarin audio](walkthrough.webm)

[320 × 568, Living Book](view-320.png) · [390 × 844, Minimal](view-390.png) · [412 × 915, Sepia](view-412.png) · [768 × 1024, Midnight](view-768.png) · [1024 × 768, OLED](view-1024.png) · [1366 × 768, Living Book](view-1366.png) · [1440 × 900, Living Book](view-1440.png)

## Performance on this Mac

| Measurement | Result |
| --- | ---: |
| Fresh local release profile through first readable Chengdu sentence | 920 ms, 55 same-origin requests including app and worker setup, zero pronunciation requests |
| First open of the 65-sentence book inside the warm browser | 32 ms |
| Closed-page offline reopen, including application initialization | 907 ms |
| Click to visible local word sheet | 32 ms |
| 107 synthetic controller transitions | 65 ms total, zero same-origin network requests |
| JS heap immediately before and after those transitions | 17,475,380 B → 19,308,901 B, without forcing garbage collection |
| Fully prepared Chengdu playback and navigation offline | Zero attempted pronunciation downloads |
| Local build of a 5,000-card lookup index | 4 ms |
| Segment, index and restore 25 / 100 / 1,000 / 10,000 synthetic sentences | Under 1 / under 1 / 2 / 16 ms, warmed unit process |
| Main entry versus the previous release | 440,927 B versus 439,676 B. Local gzip 127,318 B versus 126,888 B |
| Total built assets directory versus the previous release | 11,899,306 B versus 11,852,270 B. Reader code loads on demand |

These are individual development-machine measurements. The 65 ms run measures automated input delivery and position changes. It does not measure a phone display’s frame latency. The sample packs, classroom bandwidth estimate and offline preparation instructions are in the [reader guide](README.md).

## Reproducing the checks

- Run `npm test` and `npm run build`. The local full Vitest run used three workers after an unrestricted run timed out starting several workers. Regression coverage includes the earlier Sessions 1–4.5 and the reader. The project’s Node suites run through the same test command.
- Serve the production build at `http://127.0.0.1:4195/Learningisfun/`. Run `node scripts/check-sentence-reader.mjs` with the local Playwright module and Chrome executable as needed. Set `LIF_RECORD_READER=1` to capture the walkthrough.
- `node scripts/sentence-reader/publish.mjs verify` checks the native optional materials. `node scripts/sentence-reader/verify-browser.mjs` opens the live frontend in a disposable profile and forwards only the three authorized class reads. It requires the existing private project credentials. Credentials never enter the repository.
- Learner-specific production saves were deliberately exercised against isolated data. The production schema and authenticated class reads were verified separately. The acceptance runs do not establish iOS Safari, Android PWA eviction policy, physical 8BitDo mapping, background audio or headset behavior. A native speaker has not independently reviewed the stories or synthetic pronunciation.
