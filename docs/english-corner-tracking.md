# English Corner tracking

**Track English Corner** shows every tracked student for the episode in one plain-text list. Adding a new group never hides earlier groups. Each entry shows the student's own deadline, latest submitted answer, and period count against their assigned target. Earlier answers remain available. Review actions use the entry's exact session key and revision, so reviewing an older group does not change the newest group.

New targets default to four sentences; two is available per student. Existing five-sentence targets remain unchanged. The app counts literal `.` characters, including abbreviations and repeated dots. It does not claim this count proves the sentences or answer are good. Meeting the count means **Ready for review**, never automatic quality approval. Teachers choose **Accept completion**, **Needs work**, or **Excuse**, optionally with a note; **Clear override** restores the calculated status. Teacher decisions stay until changed or cleared, including after a resubmission.

Students can submit shorter answers for teacher judgment. Episode completion still requires finishing the story, passing a quiz if present, and submitting a final answer. On-time submissions meeting the period target await review without triggering another English Corner. Missing, short or late work is flagged after its deadline; the teacher can accept or excuse it. A previous on-time answer meeting the target remains evidence if a later answer is shorter. The displayed count belongs to the latest answer; the status explanation identifies the earlier qualifying count where applicable.

No English Corner answer calls paid AI, reads cached AI judgments, or writes new AI assessments. Existing assessment records are left untouched. The existing scheduled backend task is now only a delivery heartbeat; its cadence is unchanged. Teacher overrides, attempts, assignments, and deadlines are not migrated or reset.

## Assigning

**Assign starters · 24h** previews students with authoritative saved starts for this exact assignment/version and current class membership. Even the initial zero-step saved start counts, matching Teacher Data. Duplicate attempts count once. Offline starts must sync first. Students already tracked are excluded and retain their original deadlines. Confirmation assigns the displayed new students one shared cutoff exactly 24 hours from server save time, shown in China time. A stale preview is rejected, and retrying the same confirmation cannot reset its cutoff.

The optional **Choose students manually / Wednesday deadline** section preserves the Wednesday workflow and editing of eligible saved groups. Its saved-group selector affects only the manual editor, never the all-student review list. Existing rolling assignments cannot be silently moved into a Wednesday group. All original ownership and membership checks remain.

## Loading

Opening or refreshing tracking no longer downloads the episode package or reads an AI assessment for each answer. Roster, sessions and delivery state load concurrently; compatible evidence scans are shared within the request. No live latency claim is made: these savings are covered by synthetic read-count tests, not production timing measurements.

## Weekly report and Dot handoff

Thursday 06:30 Asia/Shanghai remains the report time, targeting delivery by 07:00. Each cutoff belongs to the first Thursday report strictly after it. Windows are `[previous Thursday 06:30, current Thursday 06:30)`, preserving legacy Wednesday deadlines and preventing overlapping selection. The top-level `dueDate` remains the Wednesday receipt/deduplication identity. Schema version 2 now also includes `periodCount` for each student. Raw answers are not exported.

**The Dot cloud gateway runs a separately pinned source copy.** App/backend deployment does not update it. Its copies of `functions/learning-content/src/english-corner.js` and `english-corner-model.js` must be updated together for the new period counts, teacher-only quality decisions and `revise` override. Until then its report may still reflect the old AI-check logic. No gateway runtime, schedule, encryption key, receipt or notification is changed by this app patch. The cloud owner's remaining step is to repin these source files, run its synthetic report/receipt tests, and keep its existing cadence and deduplication. Do not run a real report or send a test email as part of the app deployment.

## Verification

Synthetic tests cover four previously tracked students plus seven added starters remaining visible before and after confirmation, review routed to the older group, unchanged deadlines, count-only status, explicit human decisions, no AI calls or assessment writes, no episode download when opening tracking, shorter-answer submission, privacy, idempotent confirmation and report boundaries. All tests use synthetic records; no students are assigned or reviewed by the implementation work. Deploy the backend before publishing the frontend so the new review action is available.
