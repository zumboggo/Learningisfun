# Session 8 acceptance

The full integrated regression suite passed 1,776 tests (1,555 Vitest and 221 Node checks). The production build also validated the released story packages. Browser journeys are additional checks.

All writes in these rehearsals went to disposable fixtures. The deployed class was checked through the read-only teacher transport. The migration adapter used a marked loopback browser database and never opened Chunky's personal database. The physical phone trial is still open.

## Reliability evidence

| Check | Observation |
| --- | --- |
| Production preservation | The ordinary class, My Vocabulary and individual episode routes returned the three assigned readings, the 409-card deck, three visual decks, the two originals and all eleven requested Super Supportive releases. The class packages matched their pre-existing SHA-256 digests. Twenty small HTTP range reads verified a real MP4 header and JPEG header for the ten optional film/poster pairs. The class teacher previews played episodes 22 and 32. Episode 22 reopened with its comic panel and recording offline. |
| Reversible trial | Two interrupted runs and retries produced one private trial deck, ten cards and eight prior FSRS states. The two unintroduced cards remained eligible under the ordinary new-card allowance. The normal review page reopened offline and revealed a card. Clean rollback returned the unrelated state table to its original contents. After reapply, a new note on one card and a new review on another protected both cards and the containing deck. An ID collision also aborted a partially written group. Source inputs retained the same digest. |
| Offline update and eviction | The previous Super Supportive Pages build and current build ran on the same isolated origin. Installing the updated service worker preserved sentence 3. Repreparing that reading produced zero new MP3 responses. An offline reload resumed at 3 and advanced to 4. Separately, evicting the hashed episode screen changed its status to partial. Preparing again repaired it. Required dialogue remained available after removing both optional opening assets and simulating a failure on attempts to download them again. |
| Scheduled and optional practice | The ordinary classroom and three Mandarin audio-first ratings survived offline reload with four unique reviews and four corresponding events. Dropping a committed rating acknowledgement and restarting the client retried the same ID and preserved one resulting state per card. The 30-presentation controller simulation used 14 standard, 14 audio-first and two reverse prompts. The timer appeared after the complete audio sequence on all 14 audio-first cards. Ten hands-free items gave no recall credit. |
| Private vocabulary and stories | Ten offline saves synchronized in ten function writes. Separate lost-acknowledgement checks retained one revision. The desktop installed PWA reopened two authorized stories offline. Four private contexts synchronized, including a retried acknowledgement. Revisit and the revised-edition fixture preserved the main branch and FSRS state. Independent playback made zero classroom writes. A second account could not open the private independent route. |
| Phone-sized interface and reading | Six simulated viewports covered 360×740, 412×915, 390×844, 768×1024, 1024×768 and 1366×768. The refinement puts prepared items first, folds the unprepared list and uses one return link. Across two prepared readings, 100 distinct sentences advanced with zero same-origin requests. The installed desktop PWA retained two different synthetic learners' private notes across an offline restart. |
| Longer gaps | Controlled dates covered scheduled weekdays, one allowed new card, a two-week absence, unlimited practice, a repeated command after interruption and exactly two intentional ratings. The browser journeys also covered reading, private saves and episode completion. The seven-day field guide remains a prospective learner trial. |
| Failure recovery | Quota failure rolled back binary writes. Partial packs resumed, unsupported or corrupt media produced a usable fallback, and removing recordings retained the cards. A held controller key generated no second rating. The device queue supports a scoped retry and never declares the server has backed up all device state. |
| Privacy and classroom | The full suite included the existing teacher, student, permission, assignment and unrelated Notes coverage. The new schedule export selected only the signed-in owner and named deck, with numeric/date fields explicitly allowed. Its empty state and real browser download were exercised with synthetic records. |

[Simulated phone screenshot](offline-study-phone.png) · [Physical-device checklist](https://zumboggo.github.io/Learningisfun/mandarin-field-guide.html) · [Seven-day trial](https://zumboggo.github.io/Learningisfun/mandarin-field-guide.html#week)

## Measurements

These observations came from local production builds in Chrome on the development Mac. They are sensitive to browser caches, other work and machine load.

| Workload | Measured result |
| --- | --- |
| Compressed application code | The production main entry immediately before integration was 103,998 bytes at gzip level 9. The integrated local build was 103,749 bytes. The on-demand Downloads chunk was 2,955 bytes plus shared dependencies. Hashes can change with unrelated releases. |
| Shelf, cold launch, resume | Shelf opened in 322 ms with zero package or MP3 requests. The selected episode opened in 860 ms and reached the first meaningful scene in 970 ms including the opening interactions. Online resume took 845 ms. Prepared standalone offline launch took 798 ms. |
| Interaction | Recorded replay to the playing event took 59 ms in this run. A concurrent test run observed 1,442 ms. Physical audio startup remains a field check. A lookup, deliberate save and closing its popover took 166 ms. The median of 22 controller advances was 59 ms including the harness's 55 ms settling interval. |
| Working set | Chrome's JS heap measured 20.9 MB after two lines and 20.5 MB after 22. GPU, native audio and device-wide memory were outside this measurement. |
| Vocabulary | With 20,000 synthetic cards and 40,000 example rows, opening took 1,834 ms, search 17 ms and opening one entry 52 ms. The corresponding 500-card times were 852, 24 and 101 ms. |
| Cached study | A 50-card prepared **practice** session made zero new pronunciation downloads and zero same-origin requests. Four scheduled ratings were verified separately. One hundred prepared reader transitions took 87 ms in the harness with zero same-origin requests. Ten word-sheet interactions took 663 ms. Two prepared episode routes with saved examples produced zero same-origin requests. |
| Requests and storage | Ten offline examples needed 5,140 outgoing JSON bytes for ten writes, before protocol overhead and retries. Short synthetic contexts occupied 529–552 serialized bytes per pair. A cold pronunciation-demo landing requested zero audio. Including every word, meaning and example in that demo pack took 72 media requests. |
| Package sizes | The eleven class package bodies totalled 36.93 MB before transport compression, including embedded dialogue. Episode 22 was 2.90 MB and episode 32 was 1.66 MB. All ten optional films totalled 21.03 MB and their posters 1.40 MB, measured via declared resource lengths. The two complete original demonstration packs total about 11.08 MB. |

### Illustrative transfer volume

Assume one fresh device per learner, one preparation per selected pack, no eviction, ten short personal saves per learner and no repeat downloads. Decimal MB and GB are used. Columns are independent scenarios. Private package reads use the existing authorized function. Public demo assets and optional films use static hosting. Device caches are scoped per learner. These are workload estimates, not invoices.

| Learners | Both original demos | All 11 class packages | Optional series films and posters | Ten saves each |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 11.08 MB | 36.93 MB | 22.43 MB | 10 writes, 5.14 kB |
| 25 | 277 MB | 923 MB | 561 MB | 250 writes, 129 kB |
| 250 | 2.77 GB | 9.23 GB | 5.61 GB | 2,500 writes, 1.29 MB |
| 1,000 | 11.08 GB | 36.93 GB | 22.43 GB | 10,000 writes, 5.14 MB |

Billing depends on existing provider allowances, actual storage, reads, egress and retries. The release introduces no paid service, new backend collection, recurring job or entitlement. The readiness dashboard uses local checks. Updating code can fetch hashed modules while prepared recordings stay reusable. Browsing the shelf does not automatically incur the all-pack workload.

## Reproducing the checks

Run `npm test` and `npm run build`. Serve the production build on localhost. The scripts accept `LIF_PREVIEW`, `PLAYWRIGHT_MODULE` and `CHROME_PATH` for the established browser environment.

- Run `node scripts/selective-migration/preview.mjs --fixture`, `node --test scripts/selective-migration/checks.mjs`, then `node scripts/check-sentence-reader.mjs --migration-trial` for the isolated round trip.
- Run `node scripts/check-sentence-reader.mjs --travel`, `--vocabulary` and `--benchmark` separately. Use `LIF_VOCAB_CAPTURES` to keep new screenshots outside older release records.
- Run `node scripts/independent-episodes/rehearse.mjs` on its dedicated port and run `check-sentence-reader.mjs --episodes --installed` against that preview. Use `LIF_EPISODE_CAPTURES` for the output directory.
- Run `node scripts/selective-migration/update-browser.mjs /path/to/earlier/dist`. Two distinct compatible builds are required.
- Run the three local browser scripts `check-multimedia-classroom.mjs`, `check-multimedia-browser.mjs` and `check-multimedia-recovery.mjs` from `scripts/`. The classroom harness simulates remote commitment and a lost acknowledgement with in-memory records.
- The existing read-only class verifier accepts `--vocabulary --episodes --supportive --daily-learning` and can check a deployed Pages build. Only the authorized operator should run authenticated inventory commands.

## Still unverified

There has been no physical Samsung, 8BitDo, headphone, screen-lock, mobile storage-eviction or week-long field test. A browser update rehearsal covered a public reading across two compatible builds. Edition-pinned story continuation, private vocabulary and schedule isolation were checked in separate workflows. This does not establish a complete device-loss recovery or a cross-device merge. Deep legacy history and unknown source exports still need a specific owner, edition/sense match and migration decision. The field guide records foreground interruption, background audio and retained position separately.
