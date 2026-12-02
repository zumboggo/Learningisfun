# English Corner tracking

Open **Track English Corner** on an English Corner episode. New requirements default to **four sentences**, with **two sentences** available per student. Existing five-sentence assignments retain their requirement and cached assessments; the teacher may explicitly lower an editable Wednesday requirement.

The manual workflow remains: choose a Wednesday, select students, adjust requirements and save before Wednesday midnight. The exclusive cutoff is Thursday 00:00 Asia/Shanghai. Alternatively, choose the compact **Assign starters · 24h** control inside the dialog. It previews the server-confirmed eligible count and names, lets the teacher change individual requirements, and requires explicit confirmation. Confirmation creates one shared cutoff exactly 24 hours after the server saves it, displayed in China time. The preview time is only an estimate. A changed population requires a fresh preview. Retrying the same confirmation preserves the original cutoff.

“Started” follows Teacher Data: any authoritative saved, non-preview attempt for this exact assignment/version, including the initial zero-step attempt saved on opening. Quiz score is not start evidence. Current class membership is required; duplicate attempts count once. Offline activity cannot count until synced. Legacy attempts without version fields remain usable because assignments cannot replace their version after an attempt exists; new attempts pin their version and file. Every student already tracked for this assignment is excluded, regardless of nickname or old deadline. The manual flow also prevents adding rolling students to another deadline. No existing tracking is reset or silently replaced.

Completion requires the episode completion rules (story finished, quiz passed if present, writing submitted), the assigned sentence minimum, and a meaningful response to the chosen final writing prompt. Simple English and grammar mistakes are accepted when meaning is clear. Uncertain checks require teacher review before follow-up; confirmed inadequate or late work remains eligible for follow-up after the cutoff. Teachers can accept completion, excuse a student, or clear an override with a note. Rolling sessions are reviewed by their unique session key, including multiple sessions on the same day.

Server-created attempt timestamps are authoritative: offline work must synchronize before the deadline. Earlier valid submissions remain evidence even after editing or replaying, including work finished before tracking was assigned. New tracking does not regrade or invoke paid AI. The existing submission checker and five-minute historical assessment schedule remain unchanged. Cached checks and deterministic billing request IDs prevent repeat charges; uncertainty stays reviewable. Student views show the actual cutoff, including rolling deadlines.

Tracking remains in private `teacher_workspace` records owned by the English Corner teacher. Authenticated handlers check ownership of the fixed English Corner class. Students receive only their own requirement/status. There are no new collections, indexes, credentials, or permissions.

## Weekly report and cloud integration

The notification cadence remains Thursday **06:30 Asia/Shanghai**, targeting notification by 07:00. Dot owns the separate cloud schedule and gateway. The old local automation is paused for rollback; this feature does not modify either schedule, send a notification, or change gateway runtime or encryption keys.

A deadline belongs to the first Thursday 06:30 strictly after that cutoff. Each report covers the full interval **[previous Thursday 06:30, current Thursday 06:30)**. A cutoff exactly at 06:30 belongs to the following week's report. Friday and other rolling deadlines are therefore included the following Thursday without premature follow-up or omission. Adjacent windows do not overlap. Legacy Wednesday-midnight sessions continue to appear in their usual Thursday report.

The report's top-level `dueDate` remains the preceding Wednesday date: this is the existing receipt/deduplication identity, not every student's deadline. Schema version 2 adds `reportAt`, `windowStart`, `windowEnd`; each session includes `trackingKey`, actual `deadline`, and mode. Reports include every tracked student in the window, completed/late/review statuses, and an explicit empty-window success. Raw writing is omitted. Read failures must remain system failures, never student failures or an all-clear. Delivery receipts and retries must continue using the same report ID to avoid duplicate notifications.

**Required integration before enabling this feature in production:** the Dot gateway runs a separately pinned copy of the report source. Updating this app alone does not update that copy. Repin its `functions/learning-content/src/english-corner.js` and `english-corner-model.js` together (and retain their existing dependencies). If the gateway duplicates the default-date helper, use `latestReportDate` so the new window becomes available at 06:30, not midnight. The local CLI keeps `latestDeadlineDate` as a compatibility alias. Verify gateway handling of schema version 2, actual session deadlines, empty windows, legacy receipt IDs, early execution rejection, boundary windows, and notification deduplication. Do not derive report selection from each session's `dueDate`, which may now be any day.

Deployment order, after review:

1. Update and verify the cloud gateway's pinned report source first; the new reader supports existing Wednesday sessions. Keep runtime configuration, encryption keys, cadence and notification route unchanged.
2. Deploy the `learning-content` backend with the existing deployment script, preserving its current assessment schedule. No schedule reconfiguration is necessary.
3. Publish the frontend exposing the preview and confirmation controls.

The local CLI remains a read-only report path unless an explicit receipt/registration/error option is passed. No live report or receipt commands are needed for tests. Synthetic tests use an in-memory database and mock paid AI; they cover the UI entry point, server eligibility, confirmation, retries, review, student cutoff display and weekly boundaries. The gateway itself is outside this worktree and has not been changed or verified by these tests.

## Local review record

Branch: `codex/english-corner-24-hour`, based on `b400e619153c32678a2f52ff7e999a3217e9a94c`. This feature is prepared locally; no production assignments, regrading, paid AI requests, deployment, push, notification, or cloud runtime changes were performed.

Validation: production build (story checks, TypeScript and Vite) passed; targeted tracking lint and `git diff --check` passed. The regression run passed 1,266 Vitest tests across 247 suites. One unrelated PDF suite initially could not load its worker through this worktree's linked dependencies; rerunning that suite with a temporary filesystem allow-list passed its three tests. The temporary config was removed. All 147 backend tests in the remaining `npm test` stages passed. Build output retains the existing bundle-size and Browserslist-age warnings. UI tests render the real Track English Corner entry point and dispatch into real backend handlers against an in-memory database; paid AI is mocked and asserted unused. No live browser/server or cloud gateway was exercised.

Reviewed files (relative to the implementation root):

- `functions/learning-content/src/animated-episodes.js`: pin saved attempt version evidence.
- `functions/learning-content/src/english-corner.js`: eligibility, transactional confirmation, review, preserved evidence, report selection.
- `functions/learning-content/src/english-corner-model.js` and `.d.ts`: China-time deadlines, weekly windows, version matching.
- `functions/learning-content/src/english-corner.d.ts`: rolling student-status mode.
- `scripts/english-corner-report.mjs`: compatible default report-date helper.
- `src/components/EnglishCornerTracking.tsx`: compact preview, confirmation, four/two choices and rolling review.
- `src/components/animated/StoryPlayer.tsx` and `src/pages/AnimatedEpisodePage.tsx`: actual student cutoff display.
- `functions/learning-content/src/english-corner-checks.mjs` and `english-corner-fixture.mjs`: synthetic backend regression and shared fixture.
- `src/test/english-corner-started.test.jsx`, `english-corner-tracking.test.tsx`, `english-corner-writing.test.tsx`: UI confirmation, defaults, review, and student behavior.
- `docs/english-corner-tracking.md`: behavior, validation and cloud handoff.
