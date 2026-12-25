# Learning is Fun startup audit

December 25, 2026 · Based on [revision e8ea9dd](https://github.com/zumboggo/learningisfun/commit/e8ea9dd4fa9334b2d6aad5ced3f1fd0ec56a0ca5)

**Opening [today’s Daily Note](https://zumboggo.github.io/Learningisfun/#/notes) directly skips Boards and defers the full search index.** Two remaining sources of delay are the online identity and permission checks, and rebuilding the local notebook after sync.

## What changed

For the notebook owner, a normal launch or sign-in opens the private Daily Note for the current Shanghai date. Returning from an older note won’t pin the next launch to that date. Deliberately opening a specific link while signed in still works. Other teachers and students keep their existing start pages.

The app can fetch the Notes interface while checking your session. It waits for authorization before opening your notebook. It also delays indexing Pages and hashtags until a feature needs them. Opening the calendar uses one set of dates instead of scanning the notebook for each day.

## Where the time goes

**The extra screen.** In the [baseline build](https://github.com/zumboggo/learningisfun/commit/e8ea9dd4fa9334b2d6aad5ced3f1fd0ec56a0ca5), the app plus Notes required 239,151 compressed bytes of JavaScript and CSS. Opening Boards first and then Notes required 277,827. The direct path avoids the board editor, its embedded frame and 38,676 compressed bytes on a cold visit. A device that has cached those files may save little download time.

**Three online waits.** The [sign-in code](https://github.com/zumboggo/learningisfun/blob/e8ea9dd4fa9334b2d6aad5ced3f1fd0ec56a0ca5/src/services/auth.service.ts) checks the account identity and then retrieves the matching profile. The [Notes hook](https://github.com/zumboggo/learningisfun/blob/e8ea9dd4fa9334b2d6aad5ced3f1fd0ec56a0ca5/src/features/notes/use-notes.ts) waits for a separate permission check before reading the local journal. At 300 ms per request, those waits alone would take 900 ms. That example illustrates the cost of sequential requests. Actual phone and network timings remain unmeasured.

**Repeated local work.** The [Notes store](https://github.com/zumboggo/learningisfun/blob/e8ea9dd4fa9334b2d6aad5ced3f1fd0ec56a0ca5/src/features/notes/store.ts) can rebuild the journal three times by the end of the initial online sync, even with no changes. The first pass blocks opening. The two background passes can interrupt typing. Sync runs again every ten seconds while the tab is visible.

## What the timing tests showed

Median processing time in milliseconds for synthetic notebooks. The last two columns compare the same part of opening the Day view. The rebuild is a separate cost that remains in both versions.

| Records | Journal rebuild | Original view preparation | New view preparation |
| ---: | ---: | ---: | ---: |
| 1,000 | 6 | 3 | <1 |
| 10,000 | 61 | 24 | 1 |
| 25,000 | 154 | 64 | 3 |

At 25,000 records, the new code saved about **61 ms per initial view preparation**. The journal still took 154 ms to rebuild. Those numbers make repeated rebuilds the next local issue to investigate.

The test ran the app’s data functions in V8 with TypeScript annotations removed. Each size used two warmups and seven measured runs. Each group of ten shuffled records contained five dated paragraphs, one Page header and four Page paragraphs. The calendar checked 31 dates. Tests used synthetic writing only. These figures exclude storage reads, network delays and browser rendering. The build sizes count static dependencies from Vite’s production manifest, compressed separately with gzip level 9.

## Recommended order of work

### 1. Trace a real launch and reduce the online waits

On the phone and laptop, time ten cold starts and ten repeat starts. Mark when the session is verified, Notes access is granted, local writing appears, typing works and cloud text arrives. Capture elapsed times only. Include a slow connection, a prepared offline device and a fresh device. Confirm a typed line survives reopening.

If the account and profile requests dominate, run them together for returning users. Require matching IDs and honor explicit denials before opening data. Keep the server’s private Notes check. Test a changed account, an expired login, interrupted sign-out and offline recovery.

### 2. Rebuild only when the journal changes

Target one rebuild on launch and zero full replays during an unchanged sync. Detect promoted drafts, incoming records and changes from another tab. Test two tabs, unsent edits, attachments, conflicts and crash recovery. If replay is still expensive, prototype a disposable snapshot that can always be rebuilt from the intact journal.

### 3. Move unrelated requests out of the way

Delay class and workshop refresh work until the editor is usable on the private Day route. Measure whether loading Planning data just to get board names is costly. Keep explicit classroom links and queued writes working. Retest offline reopening after a service-worker update.

**Proposed success criteria** are a 50% reduction in median repeat launch time, an editable note within one second on a repeat visit and within 2.5 seconds on a cold visit. Check the slowest runs as well. A fast blank editor is insufficient if existing writing still hasn’t arrived.
