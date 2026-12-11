# Incremental Episode and Text checks

Implemented December 10, 2026. Use this workflow for eligible Episode answers and Text annotations in the requested grading batch. Checking is read-only; it never posts grades or marks an assessment complete.

## Persistent scope and commands

Use the verified Learning Is Fun checkout's `scripts/check-grading-changes.mjs`. Keep a persistent private `grading-checkpoints` folder in the class workspace, outside the app repository and skill. Reuse this folder across grading sessions. Session drafts remain in their own session folders. Do not create a new checkpoint folder on each run.

First resolve Canvas instructions, applicable due dates/overrides, eligibility, and identity mappings under SKILL.md. Write a private scope JSON for each Canvas assignment/app target/source, with:

```json
{
  "teacherId": "verified-app-teacher-id",
  "courseId": "Canvas-course-id",
  "assignmentId": "Canvas-assignment-id",
  "classId": "app-class-id",
  "source": "episode-answers",
  "targetId": "app-animated-assignment-id",
  "eligibleUserIds": ["verified-app-student-id"],
  "eligibilityVerified": true,
  "eligibilityEvidence": "Session index path: Canvas due dates and overrides checked, identities matched"
}
```

Use strings for IDs. `eligibleUserIds` must contain only students whose applicable assignment is eligible; split classes larger than 100 into stable groups. A roster/scope change creates a fresh baseline, preserving the old checkpoint. Never infer eligibility from an app timestamp. A new scope must be a full baseline, even if David asks for work since a later date; apply that requested date when selecting assessment candidates, not by discarding the baseline.

Supported sources:

- `episode-answers`: Ethics Episode Answers notebook snapshots in `ethics_portfolio`; target is the animated assignment ID.
- `animated-writing`: inline written answers in animated attempt snapshots; target is the animated assignment ID. Fetch the assigned immutable package for exact prompts.
- `text-annotations`: paragraph annotations/TQEs/replies in `text_annotations`; target is the text ID.
- `reading-posts`: current Text reading-discussion questions/observations/replies; target is the text ID. Use this in addition to annotations when the assignment requires discussion work.

Classic/Stone notebooks without an animated assignment ID and legacy episode response formats still use the full scoped reads in learning-is-fun.md. Do not pretend they have an incremental checkpoint or ignore those answers when the assignment requires them.

From the checkout:

```sh
node scripts/check-grading-changes.mjs check /absolute/scope.json /absolute/class/grading-checkpoints
```

The helper loads the existing private Appwrite environment without printing secrets and uses authorized read-only SDK access. It verifies teacher ownership and restricts student reads to the supplied eligible IDs. It does not execute a teacher function using an API-key identity. Prefer the authenticated `gradingChanges` action when a supported teacher-authenticated function call is available; pass the same scope fields and `since` and use the shared checkpoint merge module to save its response.

First use makes a baseline; later checks query server timestamps since `lastChecked`, replaying one minute and deduplicating versions. All pages must succeed. The helper saves exact evidence plus a `*.batch.json` with changed IDs, pending evidence, and version hashes, then atomically advances the checkpoint. It holds a per-scope lock. If interrupted, inspect the saved checkpoint and batch; only remove a stale lock after confirming no check is running. Errors and missing collections are failures, never empty submission sets.

On the first baseline, reconcile existing Canvas grades with saved review/submission provenance before assessing. Pending means not yet reconciled in this checkpoint, not necessarily never graded in Canvas. Leave already-graded unchanged work alone; do not invent a prior evidence hash from a grade timestamp.

Use the batch's **pending** array, not just changed IDs: a second check with no new records still includes earlier ungraded work. Group immutable snapshots by student, assignment and entry/play; select the relevant latest revision while retaining earlier submitted evidence when the latest is a draft. Multiple snapshots are not multiple assignments. Preserve exact prompts, source IDs and submission status. Changed timestamps are discovery metadata, not proof of submission/completion, writing improvement or historical cutoff status. Ignore irrelevant activity changes after comparing actual work. Private annotations return an unavailable marker with no content; removed, hidden or withdrawn evidence must be held/reconciled, not silently assessed as active work. Resolve reply ancestors and assignment requirements when assessing completion.

## Last checked versus last graded

- `lastChecked`: successful, fully saved retrieval watermark; changes on checks, including checks with no new work.
- `lastGraded`: timestamp of a separately verified Canvas posting receipt; never changed by checking, drafting, assessment, or approval alone.
- `gradedVersions`: exact evidence and assignment-metadata hashes covered by verified posting. A changed answer or assignment version becomes pending again. A timestamp alone never marks all students graded.

Before posting approved work, run `full` instead of `check` and compare exact versions against the approved review. Hold any changed row. Full checks also run automatically at least every seven days to detect hard deletions; run them before missing-work decisions or whenever records may have been removed. Current snapshots do not establish historical evidence at a cutoff. The pending list alone never establishes non-submission.

After the exact approved Canvas writes have been verified, save a separate private receipt:

```json
{
  "verifiedPostedAt": "2026-12-10T10:00:00.000Z",
  "approvedDraftVersion": "review-version-identifier",
  "canvasVerification": "Session posting log path with verified score/comment/attempt",
  "versions": [{"id": "record-id-from-batch", "version": "exact-version-from-batch"}]
}
```

Include only evidence versions actually covered by those verified student rows, including the earlier snapshots used in the assessment. Do not stamp unrelated students, unassessed drafts, held rows or removed evidence. Then:

```sh
node scripts/check-grading-changes.mjs graded /absolute/scope.json /absolute/class/grading-checkpoints /absolute/receipt.json
```

This command records local bookkeeping only; it cannot authorize or perform Canvas writes. It rejects versions that no longer match the checkpoint. Report new/changed counts, still-pending work, held evidence and both timestamps separately. Keep all student evidence and receipts private and out of Git.

## AP Lang Knowledge Gym final-grade bonus

Run `node scripts/check-ap-lang-gym-bonus.mjs` from the app checkout when David requests a fresh check. Read the private JSON file at the path printed by the command. To reopen the last results, read that file directly. The first check is a baseline. Later checks list each current student's distinct completed Train Now prompt IDs added or removed since the preceding successful check, total completions, and earned final-grade percentage points (0.1 each, capped at 3). Earlier work counts. Recording the retrieval rating completes a prompt, including supported practice and uncertain feedback. The report includes zero-progress students and does not write grades.
