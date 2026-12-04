# Knowledge Gym: atomized practice — planning only

December 4, 2026. No new Gym scheduler, assessment model, grading, or progress interface is implemented by this plan.

## Agreed direction

- Lessons teach connected processes. Shopping Cart and The Camera Was Also Feeling Generous belong in AP Lang Lessons with their existing player, wording, sequence, and local drafts preserved. Add instructional images without converting the exercises to the standard lesson format.
- Gym is a fullscreen, large-text, quiet experience: one small prompt, usually a short answer, brief feedback, next. About ten minutes. No completion quota or leaderboard.
- Pilot in class first; optional home practice. Track participation without a mark initially.
- Within a Knowledge area, offer Flashcards and Gym as parallel modes. Preserve flashcards; do not replace or retire them. Keep Flashcards as the current default, then make Gym the default when the new experience is ready. Combine vocabulary, concepts, rhetorical devices, standards-aligned subskills, and eventually ethical principles. Retain the ability to challenge a principle rather than rewarding agreement with it.
- Students should see their own growth, secure and shaky knowledge, and standards progress. Include occasional successful retrieval of previously difficult material so improvement is felt during practice, not just displayed afterward.

## Proposed learning model

Use a small, teacher-reviewable hierarchy: course → standard → observable subskill → difficulty level → prompt variants. Shared vocabulary/concepts may serve more than one course; retain separate evidence when the required application differs. Avoid dividing a skill into fragments too small to carry meaning.

Example: rhetorical situation → distinguish exigence from purpose → identify the triggering event in a short authentic source → explain how that event shapes what the writer asks this audience to do. Two or three sentences should suffice for each prompt, with source and necessary context visible. Whole-standard judgments still need evidence from sustained work outside Gym.

Keep facts, discrimination, explanation, application, and transfer distinct. Knowing a device's definition is not evidence that a learner can explain its effect. Correctly recalling a moral principle is separate from endorsing it; alternative ethical conclusions may demonstrate strong reasoning.

## Proposed session policy

Starting hypothesis: about 60% due/shaky work, 25% consolidation (including occasional formerly difficult successes), and 15% new challenge. Flexible by time, prerequisites, and available material; not a student quota or validated optimum. Avoid repeatedly drilling only weaknesses. Cap new material when review load grows. After repeated difficulty, supply a short explanation or route to a Lesson, then return later with a fresh example.

Use the existing FSRS implementation and preserve flashcard histories. FSRS estimates recall and due dates; it does not measure broad standards mastery. Schedule vocabulary cards directly. Pilot scheduling skill practice at the subskill-and-difficulty level using equivalent reviewed variants, acknowledging that this extends FSRS beyond fixed-card recall and needs validation. Do not treat every new wording as unrelated knowledge or transfer success automatically across difficulty levels.

Retain raw response, source/prompt version, help shown, assessment/rubric version, selected level, and timing. Prevent same-session sibling prompts or revisions from inflating independent demonstrations.

## Evidence and assessment

Proposed provisional milestone: 3–4 independent demonstrations on different examples, across multiple days, including a delayed check and an unfamiliar application. Teacher calibration should determine thresholds. Revisions and supported answers remain valuable learning evidence but do not count as fresh independent demonstrations.

A milestone does not automatically set a one-month interval. Let recall evidence support longer intervals; a month, two months, or longer may follow when warranted. Increased difficulty starts a distinct evidence trail. Keep an achieved milestone historically while flagging current retention as ready for review.

Use deterministic checking for constrained facts with acceptable variants. Open prose needs a short criterion-based rubric, not keywords or exact-match grading. Accept defensible alternative interpretations; assess language only where it is the target. AI judgment is provisional, with uncertain results held for review and learner challenge/teacher correction available. Calibrate against teacher judgments before using automated evidence for strong mastery claims. Preserve the existing budget cap; estimate and measure cost per session before expanding. No paid requests or model changes are authorized by this plan alone.

## Progress that motivates without misleading

Between sessions, offer a My Growth view (not a permanent distraction inside each prompt):

- Words/concepts: learning, strengthening, secure, ready to revisit.
- Skills: first independent success, repeated demonstrations, delayed retention, transfer.
- Standards: show practiced coverage separately from demonstrated understanding; include evidence sample sizes and unassessed parts rather than a fabricated percent mastered.
- Timeline: show personal milestones and compare an early response with a recent response on an equivalent task. Never claim improvement without evidence.
- Keep historical achievement separate from current confidence/retention. No public ranking, comparative streak punishment, or requirement that a graph always rise.

Teacher view: who practised, recent attempts/revisions, supported vs independent performance, which subskills are difficult, which items may be confusing, and which judgments need review. Drill down to actual responses. Distinguish no evidence from incorrect responses; neither is proof of disengagement.

## Participation

No marks in the pilot. Report observable participation, not a supposed attention score: sessions, substantive attempts, revisions, requests for help, and returns to practice. Time is supporting context only. A quiet student may be thinking; speed is not mastery. Pause accounting when hidden and allow breaks/accessibility needs. Do not infer cheating or laziness from inactivity, paste events, or response speed. Do not add surveillance.

## Proposed rollout and next planning artifact

1. Define one AP Lang standards map with roughly 15–20 useful subskills. Review a small representative set of prompts and scoring anchors before writing a full bank.
2. Create a teacher-reviewed variant bank (initial hypothesis: 4–6 varied examples per subskill), plus existing vocabulary. Check prerequisite order, ambiguity, reading load, equivalent difficulty, and school appropriateness. Avoid live unreviewed social feeds.
3. Plan a two-week classroom pilot: compare teacher and automated judgments, count uncertain/contested results, inspect whether repeated successes transfer, and estimate workload/cost. Include a brief student question about whether practice feels useful and progress feels visible.
4. Only then implement the approved fullscreen loop and growth view. Add the Flashcards / Gym toggle inside Knowledge. Preserve both modes, existing IDs, histories, and rollback; make Gym the default only after it is ready. Expand to World Literature and Ethics after the evidence and content workflow are trustworthy.

Research reference: FSRS maintainers' explanation of per-card memory state and desired retention: https://github.com/open-spaced-repetition/awesome-fsrs/wiki/ABC-of-FSRS . The session proportions, skill scheduling extension, mastery milestones, and rollout above are proposed product decisions, not claims validated by FSRS.

## Visual constraints confirmed by David

The practice screen must be beautiful and minimal: a carefully chosen highly readable typeface, large centered text, and one composition centered in the screen with ample empty space. At most one paragraph of source/context per question; material needing more belongs in Lessons. Use one clear question and one answer area. Keep graphs, skill trees, rankings, and dashboards out of the practice screen; offer My Growth before/after sessions. Feedback should replace or gently follow the prompt instead of accumulating panels. Respect text enlargement, small screens, keyboard focus, and reduced-motion preferences; screen-centered must not mean clipped content when the keyboard opens. The next visual planning artifact is one representative screen for David to review before implementation.

The user explicitly welcomed occasional practice of fairly secure material so students feel their progress. The 60/25/15 mix remains a flexible pilot hypothesis, not an inflexible allocation or validated research result.

## Working teacher pilot — 2026-12-04

The new Gym preview now runs an isolated AP Lang pilot: 12 vocabulary concepts and 18 rhetorical tasks across the two attributed Reddit excerpts. A question has one short excerpt, supplied context, and a short-answer box. Distinction tasks unlock after successful practice with their component concepts; audience-values work follows audience identification. This is a starter bank, not an import or replacement of existing flashcard decks.

Teacher-only backend operations validate class ownership, use the server-owned bank and criteria, validate quoted response evidence, and cache completed feedback requests. The existing Gym $5 monthly ceiling, teacher allowance, provider routing, and retry protection apply. Students cannot call these operations; no learner evidence or class enablement settings are changed.

Answers, drafts, attempts, and actual ts-fsrs card states are stored in IndexedDB under an account-and-class-specific `gym-pilot:v1` key. They survive refresh on this device but are not synchronized between devices. Feedback is provisional. Teacher self-review/override is labeled and excluded from independent progress. Viewing a hint or answer guidance marks the draft supported; revisions remain supported. Uncertain feedback records an unresolved attempt without changing the retention schedule. Supported retrieval is capped at Hard; an unsuccessful answer schedules Again regardless of the chosen ease rating.

Selection favors due concepts, rotates the two rhetorical examples, alternates new vocabulary and rhetorical work, and sometimes retrieves previously successful material. It avoids the last two session concepts. It does not force practice when nothing is ready. FSRS uses 90% requested retention, one/five-minute learning steps, and a 365-day maximum; these are pilot defaults, not personalized trained parameters.

Progress shows concepts explored, per-concept successful days, current review status and next due time, plus the actual answer/feedback trail. Three distinct days of independent AI-supported success earn a provisional milestone (rhetoric additionally requires both source examples). Historical milestones remain visible, while current needs can change. This is not evidence of whole-standard mastery, a validated measure of retention, or a participation grade. More source diversity and assessment calibration are required before a student rollout.

## Source variety and next-stage plan — 2026-12-04

The teacher-only pilot has expanded to eight curated sources and 42 rhetorical prompts (plus the unchanged 12 vocabulary prompts). New sources include NPS social humor, Duolingo's clearly labeled fictional mascot campaign, NOAA dolphin guidance, a Reddit food argument, IKEA Singapore's catalogue post, and a Duolingo product-design blog. Tasks are authored only where the particular excerpt supports the target. Every rhetorical track has four to six source examples.

Source selection now considers source history across all rhetorical tracks as well as within a track, avoiding immediate repeats and favoring under-practiced sources. Existing IDs, drafts, FSRS records, flashcards, and milestone requirements are preserved. The source collection is inspectable in teacher preview; nothing was enabled for students.

The [thinking and writing moves plan](knowledge-gym-thinking-moves.md) maps all 18 requested moves into atomic demonstrations, with proposed partial AP alignments, feedback criteria, separate reading/composition evidence, and a staged rollout. These new moves are planned, not activated in the scheduler.
