# Session 6 release checks

The browser tests used the production frontend build, desktop Chrome, actual MP3 playback and disposable learner profiles. The tests performed deliberate writes only in fixtures. The read-only Chinese-class check used the actual authenticated production function with a short-lived teacher credential. It confirmed 409 Super Supportive cards, one matching 朋友 entry, Discover Chengdu, Discover China, Chinese in Context and all three optional stories.

## The learning journey

[Watch the 7.26-second journey with Mandarin audio](journey.webm). The recording opens 刚到 in a reading, links the sentence, opens My Vocabulary, starts isolated unlimited practice and plays the example. The captured picture measured 412 × 915 pixels. Chrome decoded the audio with a nonzero peak of 0.222.

| Vocabulary browser | Individual word |
| --- | --- |
| ![My Vocabulary on a simulated phone](browser.png) | ![朋友 with its source deck and two private examples](entry.png) |

[Adaptive Mandarin](adaptive.png) · [Episode word entry](episode.png) · [Revealed review example](review.png) · [Dark tablet layout](vocabulary-1024.png) · [Desktop browser](vocabulary-1440.png)

| Check | Observed result |
| --- | --- |
| A · History and sense correction | An isolated learner opened 朋友, played the downloaded pronunciation, inspected its existing review and linked a Chengdu sentence twice. One copy appeared. A personal sentence provided a second source. A correction moved only the chosen example. Reopening offline showed the corrected entry. Both the entire stored FSRS state and review-event arrays matched their originals. Dropping the first successful server acknowledgement produced a retry and exactly one stored correction. Separate tests covered 行, háng and xíng. |
| B and C · Connected sources | The test linked 今天 from *Lost in Chengdu* and the currently displayed line of *Today, You’re the Teacher* to the same card. The episode ran through the normal assigned-player route with the original Mandarin package and a synthetic saved step. Inspecting, pronouncing and saving left the dialogue and attempt writes unchanged. The entry displayed both examples and the practice card displayed them after reveal. |
| D · Adaptive reading | In one seven-group sentence with six annotated expressions, Full Support displayed six pronunciations and six glosses. Adaptive displayed five and five, Gentle five and zero, Independent zero and zero. A temporary reveal showed an established word’s pinyin. A layout assertion verified the character baselines. No review was submitted. |
| E · English classroom reading | The synthetic learner selected Chinese, opened *The Open Gate*, inspected **warrior**, deliberately entered 战士 and returned through the entry and original article. Existing classroom tests verified paragraph 1 quotations and reuse of two prepared paragraph translations. English word-level definitions depend on available annotations, a saved sense or the learner’s input. |
| F · Offline travel | A desktop Chrome PWA was installed in a temporary profile and launched in a standalone window while offline. The stored note survived. The test traversed 100 **distinct** sentences across two prepared books with zero same-origin requests. A separate test edited associations offline, closed the page, opened a new one, reconnected and retried. |
| G · Shared-device privacy | In the same installed browser profile, two isolated account databases stored different notes on the same card. Switching back restored the first account’s note. The actual backend handler, tested against isolated records, denied foreign source edits, returned only the caller’s records and denied parent access. Production collection settings grant no direct client permissions. No teacher report requests vocabulary notes. |
| H · Visuals | Six vocabulary layouts covered widths 320, 390, 412, 768, 1024 and 1440 pixels, including reduced motion and light and dark themes. Earlier reader checks also exercised seven layouts, large type, Flow Mode and paragraph return. These are viewport simulations. |

## Measurements

| Cards / saved contexts | Cold offline browser open | Search through displayed result | Open entry with both contexts |
| --- | ---: | ---: | ---: |
| 500 / 1,000 | 823 ms | 24 ms | 97 ms |
| 5,000 / 10,000 | 817 ms | 25 ms | 49 ms |
| 20,000 / 40,000 | 1,853 ms | 29 ms | 51 ms |

Each row used an actual page reload, half personal and half assigned synthetic cards, two short contexts per card and one additional fixture word. The route and shell were already cached. Timings include Chromium automation overhead and represent one measured run on this Mac. Rendering is incremental. A cold open still builds the local collection index, so slower phones may take longer.

- Across 100 prepared adaptive transitions, the test measured 73 ms. Ten complete word-sheet open/close interactions took 673 ms. Both measurements recorded zero same-origin requests.
- A 50-card prepared practice session played every word with **zero new pronunciation downloads and zero same-origin requests**. One run had 49 distinct written forms because two cards represented different senses of 朋友. Existing review synchronization is separate from media requests.
- Ten new offline examples caused zero writes while disconnected and ten successful function writes on reconnection. Their JSON request bodies totalled 5,140 bytes. If 1,000 learners added ten similarly sized examples in a day, this would be about 10,000 writes and 5.14 MB of request bodies. Authentication, HTTP overhead, database operations, retries and subsequent reads are additional.
- The two serialized context rows added 529 to 552 bytes per synthetic card, approximately 11 MB for 40,000 short contexts. Real sentence lengths, edit revisions and browser indexes affect physical storage. Shared audio remains in the existing scoped cache. No new generated recordings or billable provider integration were required.
- At gzip level 9, the main JavaScript entry grew from 127,318 to 127,561 bytes, an increase of 243 bytes. The lazy browser route is 2,320 compressed bytes plus shared chunks. The entire built assets directory grew from 11,899,306 to 11,943,875 bytes, an increase of 44,569 bytes. Opening the public story made zero pronunciation requests.
- The full regression command passed 1,521 Vitest tests in 283 files and 211 Node tests. The local run bounded Vitest to three workers. The production build also validates existing published story packages and generates the PWA service worker.
- The active learning-content deployment is `6b2344c23bcfc69e8542`. The Session 5 collection was reused with its existing permissions and schema. Write verification used isolated records, a synthetic transport and the production handler. Live class verification was read-only.

## Reproduce

Serve the production build with Vite preview and set `LIF_PREVIEW` to its local base URL. Point `PLAYWRIGHT_MODULE` and `CHROME_PATH` at the installed driver and browser.

- `node scripts/check-sentence-reader.mjs --vocabulary` checks the full connected workflow. Set `LIF_RECORD_VOCABULARY=1` for the walkthrough or `LIF_VOCAB_CAPTURES` for a temporary screenshot directory.
- `node scripts/check-sentence-reader.mjs --travel` checks 100 distinct sentences, a temporary desktop PWA installation and shared-device separation.
- `node scripts/check-sentence-reader.mjs --benchmark` seeds the three isolated collections and measures actual browser timings.
- `node scripts/check-sentence-reader.mjs` runs the earlier reader, offline, academic quotation, audio and layout regression checks.
- `node scripts/sentence-reader/verify-browser.mjs --vocabulary` permits read operations against David’s existing class for a release check.

Physical Samsung S23 Ultra, 8BitDo Micro and headphones, installed mobile PWA suspension, native-speaker audio review and cross-device synchronization on two physical devices remain unverified. Bookmarks and reading preferences remain local. A missing, changed or unauthorized source can prevent a return to the exact original material. Episode links return to current authorized progress. Browser eviction can remove cached media. Privacy tests used isolated learners and did not write to a real learner’s history.
