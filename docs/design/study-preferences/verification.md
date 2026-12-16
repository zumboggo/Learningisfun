# Session 3.5 verification

## Design review and refinements

| Perspective | Friction identified | Refinement |
| --- | --- | --- |
| Reluctant student | Extra calendars and collections competed with the course deck. | Kept Study Now on the dashboard and grouped optional tools under Knowledge → Study tools. Analytics load when opened. |
| Enthusiastic language learner | The preview explanation's font rule also shrank the sample text. A range control's value initially received its accessible label. | Scoped the explanatory type to the form, labeled the sliders directly and tested maximum-size Chinese answers with a remapped controller key. |
| Easily distracted student | A timer could be confusing after a modal or tab interruption. Bright dialog surfaces broke evening study. | Countdown preserves foreground recall time. Pause opens Controls. Dialogs use the active review palette. Expiry can pulse, vibrate or reveal. |
| Minimalist | Visible rating targets competed with the word. Removing them entirely would also remove keyboard access. | Flow shows the material, Reveal and Controls. Rating targets reappear on keyboard focus. A 30-card swipe pass exercised this layout. |

The monthly calendar uses familiar weekday columns and larger date buttons. Longer ranges use a horizontally scrollable week grid that opens at the recent end. Dates expose numerical summaries for readers who cannot distinguish the activity colours.

## Functional checks

- Browser fixtures exercised an existing learner, the recommended defaults, three presets, seven themes plus system dark mode, preference preview/apply and reopening. The fixture included Han characters, pinyin and a long scrollable answer.
- Browser checks covered a 3-second automatic reveal, a preferences/menu pause longer than the timer, an intentional rating, Undo, fifty cached ratings and thirty Flow swipes. Additional timer tests cover document visibility, early reveal, unmount, rapid card replacement and expiry without a rating.
- Forecast tests cover selected cards, planned weekdays, overdue work, suspended cards and a buried card's release. Consistency tests span a weekend and a changed schedule. Date-range tests cross January 1.
- A repeated miss on one date does not create a challenge. Tests cover misses on distinct dates and two successful dates removing an automatic challenge. The browser saved a private memory aid, opened the collection in unlimited practice and compared all FSRS states before and after a rating.
- A service-worker-controlled Chromium profile loaded the scenic theme online, reopened the app offline, restored the saved theme, graded with a remapped key and scrolled a large Chinese answer at 320 px. The installed-app check exercises the real manifest scope, production bundle, cache and offline reload path.
- Viewports were 320 × 568, 390 × 844, 412 × 915, 768 × 1024, 1024 × 768 and 1440 × 900. Screenshots use synthetic learning data. Physical hardware, vibration strength, mobile OS installation prompts, assistive speech output and an actual Bluetooth controller were outside the browser simulation.

## Measurement method

Compare the production assets in the build immediately before Session 3.5 with the final build using byte counts and gzip on each JS asset. Localhost launch times include browser scheduling and vary with other work on the machine. Review timing includes the automation commands. The fifty-card test uses reduced motion and takes heap samples after explicit garbage collection at both ends.

| Measurement | Before | Session 3.5 |
| --- | ---: | ---: |
| All emitted JS, raw | 3,729,200 B | 3,761,187 B |
| All emitted JS, gzip | 1,127,338 B | 1,144,572 B |
| Entry JS, raw | 1,587,198 B | 1,574,193 B |
| All emitted CSS, raw | 293,157 B | 305,640 B |
| Requests through first sign-in screen | 16 | 22 |
| Median first sign-in screen, three cold Chromium runs | 198 ms | 192 ms |
| Median first cached fixture card after navigation, three runs | 67 ms | 100 ms |

The additional startup requests are static bundle requests. Keeping the review page in the entry path reduced its measured first-card delay compared with loading that page through Suspense. The preferences editor, personal calendar and challenge collection remain separately loaded.

- Fifty cached ratings made **zero network requests** during the measured interaction window. Thirty were pointer swipes. The remaining twenty used the keyboard. Mean interaction time was 81 ms. After garbage collection, the JS heap went from 12,645,809 to 13,264,110 bytes across this pass. This single session does not establish long-run heap growth.
- The account and device preference keys plus values occupied **583 UTF-8 bytes** with the fixture ID and chosen settings. Deck overrides add one small record per configured deck. Previewing edits writes neither record.
- Mountain Lake reuses the existing Chunky scenic artwork, resized to a **7,516-byte WebP**. Every other theme uses CSS and local fonts.
- With 120,000 synthetic review events across 5,000 cards, median calculation time across five runs was **30 ms** for daily activity and **21 ms** for challenge identification. These are in-memory Node measurements. IndexedDB reads and UI rendering add device-dependent time. Historical analytics run when opened. Active review only requests its backlog forecast at setup or completion.
- Calculated contrast for primary card text, secondary card text and the reveal label against their surface tokens was at least **5.77:1** across the palettes, including system dark. Rating controls have both text and direction arrows. The monthly calendar provides numeric day summaries and keyboard selection.

## Boundaries of the evidence

The fixtures used local accounts and synthetic review data. Historical detail covers locally available records. A reading annotation and a recorded completed episode are meaningful dated activities. Earlier reading visits and unrecorded episode completions cannot be reconstructed. Private memory aids and personalization remain local to the browser profile. Platform vibration and display power consumption require physical-device testing.

For Session 4, connect cached pronunciation playback to the point at which a prompt is ready for recall, then test end-of-audio, unavailable audio, interruption and replay with the same timer cancellation and intentional-rating guarantees.
