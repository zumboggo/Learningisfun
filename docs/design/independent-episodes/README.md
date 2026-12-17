# Independent Mandarin stories

Open the Chinese workspace, choose **Begin episode** or **Continue episode**, then **Accept → Continue to story**. The latest unfinished story or recent reading appears first. The shelf groups the two original Mandarin stories and the Super Supportive series in episode order. Each has its own bookmark. The progress summary counts completed stories and deliberately saved lines and can be hidden. [Open Chinese](https://zumboggo.github.io/Learningisfun/#/chinese) · [Today, You’re the Teacher](https://zumboggo.github.io/Learningisfun/#/chinese/episodes/today-youre-the-teacher) · [A Message from Tomorrow](https://zumboggo.github.io/Learningisfun/#/chinese/episodes/a-message-from-tomorrow)

## Super Supportive in Mr. Hepting’s Chinese class

Episodes 22–32 open from the Super Supportive shelf with the same private bookmark, assistance, controller and offline controls. The class edition keeps the recorded Mandarin, annotated dialogue and branching script. Episodes 22–30 use their original comic panels. Episodes 31–32 use the animated stage. The ten optional opening films stream from their original published locations and are included when the episode is prepared for offline viewing.

Class members can also open the published episodes through the normal class episode library. These editions have no quiz. The class packages live in LIF’s existing private animated-episode storage. The independent workspace reads them with the signed-in account’s class access and keeps downloads in that account’s cache. [Start Episode 22](https://zumboggo.github.io/Learningisfun/#/chinese/episodes/supportive-22)

## Watch, learn and listen

| Experience | Starting behaviour |
| --- | --- |
| Enjoy the Story | One encounter, recorded Mandarin and characters. Adaptive pronunciation follows the learner’s existing vocabulary evidence. Glosses and translation are available on demand. |
| Learn the Language | Three editable encounters start with annotated reading, then characters and sound, then listening. Choose one, two or three in Viewing options. |
| Listening Immersion | One audio-first encounter with the dialogue hidden. Reveal characters, translation or a particular aid for the current line. Choices remain readable. |

For daily study, begin with **Enjoy the Story**, **Adaptive support**, **Play each line on arrival** and natural speed. Turn on **Automatic playback** for continuous dialogue. Choices wait for a deliberate selection. Use **Line help** for slower playback, pronunciation, word meanings, translation, the previous line or saving a line. Temporary help resets on the next line. A blocked recording offers a visible replay or text recovery. Hiding the app stops narration. Background and lock-screen playback are unverified.

**Prepare & download** offers five expressions from the opening before its first decision. Select one to inspect or save it. The preview reuses Session 6 familiarity and frequency rules. Word-level support can be full, adaptive, gentle or independent. Written review evidence guides visual help. Listening mastery and a percentage estimate of story comprehension are unavailable.

Tap an annotated phrase to choose its sense or save a new one. **My Vocabulary → Example actions → Revisit conversation** shows its speaker, the original line, highlighted expression and recording. Pinyin and English are optional. A revealed flashcard with a selected personal episode example can open the same conversation and return to the card. Completed-route listening follows the decisions actually made. Saved-line listening follows the lines deliberately kept in this edition. These activities generate no rating or assignment completion.

## Profiles, editions and access

The independent route uses the existing authorized Chinese workspace and signed-in identity. Other teachers’ demos and assigned episodes continue through their existing routes. The personal host never calls the classroom attempt, submission, notebook or grading APIs. The published demos use LIF’s canonical Story 2 compiler, reducer, renderer and recordings. A separate runtime or account is unnecessary.

The catalog contains bilingual titles, a series, order, cover and a short description. Opening the shelf loads metadata and covers. Opening a story validates the package’s SHA-256 and the line manifest. The two original package files and release identities are preserved.

- Each episode has a permanent slug. Each release has a permanent edition. The manifest binds an authored line ID to one occurrence in that exact package. It records scene, branch, speaker and ordered expression IDs. The compiled cursor and interlinear slot locate a line **within the sealed edition**. They are never a cross-edition identity.
- An example stores the episode and an edition/line/expression reference in the existing private context record. Correcting a sense uses Session 6’s owner-scoped edit history. Legacy cursor/fingerprint examples require a matching original text and an actually visited occurrence. The previously saved excerpt can still be shown when exact replay is unavailable.
- An attempt includes its edition, package digest, seed, choices, progress and viewing position. Earlier demo steps are interpreted only against the original validated edition. **Check for a newer edition** lets the learner retain the old route and start a new edition. Incompatible bookmarks get an explicit recovery choice. Old steps never run against a changed digest.
- Revisit reconstructs the visited cursors from an authorized personal route and has no progress writer. A corrected edition can offer **View line in my current edition** when the learner visited both occurrences and the stable IDs or explicitly authored equivalence agree on speaker, scene and branch. Deleted expressions or changed branches fall back to the original visited edition or the private excerpt. A URL alone cannot unlock a branch.
- Bookmarks, viewing preferences, completed routes and saved-line lists are private to the account on this device. Deliberate vocabulary examples use the existing authenticated, idempotent sync queue. Another device may receive a sentence without having the visited route necessary for exact scene return. Public demo media contains no learner records.

## Offline preparation and storage

Select **Prepare & download → Prepare offline** while connected. Wait for **Ready for offline viewing**. Preparation stores the code needed to open the episode and practice screens, the selected edition, cover, opening media, pronunciation recordings and vocabulary matching data. The library checks actual stored recordings and required files to display **Downloaded**. Repeating preparation reuses existing audio. Pause and retry retain completed files. Removing an episode download keeps its bookmark, vocabulary and saved lines. Removing the last membership for a recording releases the cached audio. Browser eviction can still remove local files.

Saved words use the existing account-scoped pronunciation store and Appwrite function. Story navigation and text assistance run locally. Playback has one active line recording, an abortable load and a generation check. Transitions invalidate obsolete audio and dispose of temporary URLs. The Mac’s existing recordings are reused. This release creates no generation charges or database migration. [Measurements and screenshots](acceptance.md)

## Controller and physical acceptance

Pair the 8BitDo Micro in keyboard mode. Use **Study Preferences → Controls** to test what the buttons send and bind the shared review actions. Reader-specific mappings follow the existing Sentence Reader preferences. A controller’s printed button letters do not identify its configured key codes.

| Default input | Episode action |
| --- | --- |
| Right / Left | Next / previous authorized beat |
| 1–4 | Choose the corresponding response at a decision |
| Up / Down, then Enter | Focus and select an available choice |
| 6 or Space | Replay the spoken line |
| P / L | Pause or resume narration / toggle continuous playback |
| I / M / T | Show pronunciation / meanings / translation |
| 5 / W / B | Hide dialogue / inspect an available phrase / save the line |
| S / Escape / X | Viewing options / close an open panel / return to the library |

On the S23 Ultra, download the first episode, put on headphones, and use the controller to advance to **今天** on the second line. Save it, make a choice and save a branch expression. Close the installed app. In airplane mode, reopen it, play both examples from My Vocabulary and return to the ongoing story. Hold a mapped button at a decision and confirm one selection. Rotate the phone, lock and unlock it, reconnect the headphones and check that narration recovers without advancing unexpectedly.

The release ships the original editions. A local rehearsal exposes a controlled second edition through the normal update and replay interface. Run `npm run build` then `node scripts/independent-episodes/rehearse.mjs`. The server binds to loopback on port 4198. For a USB-connected Android phone with Android debugging already configured, `adb reverse tcp:4198 tcp:4198` makes the same local origin available on the phone. The automated rehearsal uses isolated records. A manually signed-in account uses its normal vocabulary synchronization. To test the revision manually, open the rehearsal, visit and save the two expressions, select **Check for a newer edition**, keep the old route, and reach 今天 again. From its saved example, compare the original and current editions. The unvisited branch should offer only its original context. Physical hardware acceptance remains outstanding.

## Adding a future release

Register only independently authorized material in the catalog. Keep classroom packages behind the assigned-content route. Preserve the original package and identity manifest forever while compatible attempts exist. For a later release, place the package and identity manifest under the episode’s `editions/<edition>/` directory and list its edition in `editions.json`. Use new content-addressed filenames for changed recordings. Preserve existing line and expression IDs for genuine corrections. Give a replacement a new ID. A stable ID rename can be recorded in the destination manifest’s optional `equivalents` object, keyed by its full source reference with destination `line` and `expression` values. Validate every manifest against the compiled package and rehearse branches, older attempts and offline return before publication. [Session 8 readiness](readiness.md)
