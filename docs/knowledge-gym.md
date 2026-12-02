# Knowledge Gym: AP Lang pilot

The `/knowledge-gym` route is an additive, teacher-enabled pilot. It does not remove or alter Lessons, vocabulary schedules, prior work, or official grades. The existing AP English class is recognized by the same course matcher as rhetorical-situation practice.

## Teacher launch

1. Open Knowledge Gym → Calibration & evaluation. Compare the three proposed 4.A judgments, including the EAL example, with your expectations.
2. Review Activities & approval. The 40 initial activities are original fictional examples (10 contexts × 4 targets), not quotations or real survey findings. Each has three criteria, teaching guidance, and an assessment anchor. Use **Edit activity → Choose an assigned class reading** to replace a source with an excerpt from existing class materials. Check excerpt boundaries, contextual information, the task, and anchor. Editing creates a new version and withdraws approval. Create a new variant when a learner needs a fresh activity; variants start unapproved and should receive a different passage or task before publication. The pilot supports up to 80 additional variants.
3. Approve at least three activities for each enabled target. More approved examples are needed for the complete six-week pilot. Standards lets you select and order targets. A practical initial sequence is 1.A, 4.A, 4.B, then paragraph-level 6.A.
4. Enable the pilot. Students see the homework entry on the dashboard and class materials screen. Stop assigning ordinary Lessons homework for this pilot manually; existing assignments are deliberately preserved.
5. Spend approximately 20 minutes weekly calibrating assessments, 20 on pending/uncertain/appealed work, and 20 on content and priorities. A deterministic 10% response sample is marked for calibration. Review older response pages as needed; unreviewed AI work is provisional.

Disabling the pilot prevents new learner operations; it does not delete evidence. Teacher review and the student's historical evidence remain available. Withdrawn active items can be replaced with a fresh approved example of the same target.

## Learning behavior

Three sessions open Monday, Wednesday, Friday in Asia/Shanghai. Sessions contain up to two activities selected by overdue review, recent repeated difficulty, distinct independent demonstration count, then teacher priority. Catch-up is allowed within the current week; unused sessions do not become an overdue backlog. The original plan's 8–10-minute duration is a workload intention, not a timer or claim validated against students yet.

The server stores a versioned activity snapshot with every attempt. Hints, teaching-first activities, and deterministic contrast checks mark the attempt as supported. No answer anchor or hidden teaching is sent before support is recorded. Server-side task identities make submissions idempotent even across retries with a new client request ID. No automatic paid retry occurs after an uncertain network outcome.

Evidence is classified conservatively. “Demonstrated across contexts and time” requires three distinct task fingerprints (passage and prompt), multiple dates and genres, and a success at least seven days after the earliest retained distinct success. New mistakes do not erase historical success; recent repeated difficulty is shown separately. This threshold is an experimental product rule. Paragraph commentary remains partial evidence toward 6.A. Home practice cannot verify the absence of external help.

Only assessed attempts update the persistent summary. AI outputs must contain the correct number of criterion results and exact supporting quotations; ungrounded or contradictory judgments become uncertain. Teacher corrections append a new assessment and supersede the current assessment, then rebuild the summary. Previous assessments remain in the audit history. Misconception tags are content-authoring hints; the product does not diagnose a learner from one incorrect response.

## Storage and API

`gym_attempts`, `gym_assessments`, and `gym_progress` are private Appwrite collections with class/user/time indexes. Client grants are empty. All access is mediated by authenticated class membership or class ownership. Class config and per-user weekly session snapshots use the existing transactional workspace. Growing response history is stored separately from configuration.

`gymLibrary`, `gymRead`, `gymStart`, `gymHelp`, `gymCheck`, `gymReplace`, `gymSubmit`, `gymHistory`, `gymAppeal` provide learner operations. `gymConfigure`, `gymApprove`, `gymEditActivity`, `gymDuplicateActivity`, `gymSources`, `gymSourceRead`, `gymReport`, `gymReview`, and `gymWeeklySummary` are teacher-only. Existing generic data APIs do not allow these collections.

Drafts use account-scoped Dexie metadata. Submission requires connectivity; failed submissions retain the local draft. Reopen and resubmit when connected. Assessment outages or exhausted budgets leave submitted work pending teacher assessment and permit the rest of the session. Offline automatic submission and full offline question-bank delivery are not part of this pilot.

Progress reads use one materialized summary per student. Teacher reports page 50 attempts at a time. Rebuilding a learner summary reads that learner's history, which is small for this pilot; before multi-year scaling, add incremental aggregation/checkpointing and an explicit retention policy. Source selection fetches assigned texts only on teacher request. The weekly narrative is generated once per class/week from aggregate counts, with no names or student responses. At least three learners must show repeated difficulty for a recommendation to appear.

## Budget

All `purpose: gym` requests share the teacher's hard $5 monthly Knowledge Gym cap, including settled and reserved usage, for both personal and shared provider connections. Shared calls also respect the pre-existing account allowance; the pilot does not raise it. The new profile uses the existing GPT-4o-mini provider price ceilings and a 1,200-token output maximum. Paid request identities prevent duplicate submission. Invalid or uncertain network results retain reservations. Definite provider rejections release them through the existing billing machinery.

The initial content bank and calibration packet are local authored assets and made no paid generation calls. Weekly summaries and response assessments use the gym category. Any future paid bank-generation feature must use this same purpose/category. Database plan costs remain governed by the existing Appwrite project; no subscription or spending limit was changed.

## Evaluation

Keep the three teacher-only held-out tasks separate from practice: baseline, after six weeks, and two weeks later. Use a separate authentic classroom paragraph and blind scoring where feasible. Record these in the normal classroom assessment workflow. There is no automated causal claim, official grading, or automatic assignment of held-out assessments. Compare equal-time fixed practice if classroom logistics permit. Monitor false-positive AI assessments, uncertainty, teacher workload, spending, and delayed independent performance before expanding.

The next rollout phases remain classroom work: teacher calibration and content approval, six weeks of student use, the delayed check, then deciding whether to extend to more standards/classes. These cannot be completed by deployment alone.

## Deployment and checks

Run `node scripts/setup-knowledge-gym.mjs` with the existing authorized environment, then `node scripts/deploy-episode-backend.mjs learning-content`. The additive setup validates private permissions and waits for attributes and indexes. Deploy the frontend through `master` only after backend verification. `scripts/verify-knowledge-gym.mjs` performs authenticated read-only teacher/learner checks and makes no paid AI request or student submission.

Tests cover scheduling/year boundaries, evidence diversity, support exclusion, class access, approvals, grounded scoring, idempotency, outages, malformed outputs, caps on both billing routes, stale teacher corrections, appeals, withdrawn activities, and local draft recovery. Full application tests and the production build remain required.
