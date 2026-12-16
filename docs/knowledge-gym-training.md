# Knowledge Gym: Train Now

Shipped direction, December 7, 2026. The new training loop is available to authenticated members of active AP Lang classes. The older weekly pilot and its enablement settings, activities, grades, and evidence are preserved separately under Earlier weekly workouts & evidence. No Canvas work is created.

## Student experience

One primary Train Now button starts a mixed workout. Students can optionally select one of seven areas for that visit. When both are available, each day starts with two new skills followed by a due review. New skills rotate across areas in mixed mode. An area filter never deletes or resets schedules in the other areas. Drafts are parked when switching focus and restored on returning. Practice stays fullscreen with one short prompt and answer area; My growth lives outside the question.

The seven areas are Understand a writer’s choices; Develop and test ideas; Use and explain evidence; Organize and revise writing; Write clear, correct sentences; Shape sentences for effect; Choose precise, purposeful language.

All 60 supplied writing focuses have stable numbered tracks and two original, distinct tasks each. The existing 12 vocabulary and 42 rhetorical-situation prompts retain their IDs and join the same seven-area navigation: 174 prompts / 81 tracks total. Two variants are a starter bank, not evidence of broad transfer. The other 18 thinking moves in the earlier planning document remain a content expansion plan; their overlaps have natural homes in this taxonomy, not duplicate achievements.

## Retention and evidence

Browser and backend share `gym-scheduling.js`, using ts-fsrs 5.4.1, 90% requested retention, one/five-minute learning and relearning steps, and the standard long maximum interval of 36,500 days. This upper bound is not a promised interval: actual next dates come from each review history. The question picker also waits until the next Shanghai calendar day before offering an answered skill again, including after a short learning step or a reload. It keeps the original FSRS card intact. Good and Easy remove that exact example from the default workout. A different example can still appear when the skill is due. Students can opt into solved examples on the training screen, which allows continued practice after exhausting a small bank.

**Skip** sets the skill aside for the rest of this workout. **Randomize** draws another eligible skill within the selected focus, favouring new work two to one when both groups are available. Neither action submits an answer, records a rating, changes the schedule, or earns bonus credit. Local drafts retain the original request ID and any recorded help. Students can resume them from the training screen.

The existing verified AI judgment, recorded help and practice history determine the suggested rating. An unsuccessful answer receives Again. Meeting the criteria with help defaults to Hard. Independent success defaults to Good, rising to Easy after a previous independent success on a different day. Students can accept with **Next question** or change the rating within the existing limits. Uncertain feedback goes to review and leaves the schedule unchanged. The suggestion adds no AI request and does not measure how hard recall felt.

Independent successful days and source diversity are reported separately from retention. Counts with a + are lower bounds from compact historical evidence, not exact lifetime totals. A three-day/two-example milestone is provisional practice evidence, not whole-standard mastery. Definition recall does not confer success on reading or composition tracks. Existing broad weekly evidence is not converted into individual writing achievements.

## Storage and access

Student completed reviews and FSRS cards are stored server-side under account/class-specific training records. The server computes ratings from stored feedback and applies the shared scheduler. A response is saved before paid feedback, retries are idempotent, and each completed response is archived separately. The main state keeps the most recent 200 responses plus compact historical milestone evidence and all schedules; the teacher report shows the latest 20 per learner. Unfinished drafts remain local to the device and account. Teacher preview histories remain isolated local records under their original keys.

Class membership/ownership checks apply to every operation. Students cannot use preview overrides or view other students’ reports. Recorded help persists server-side. Teacher Evidence & review includes training summaries and actual responses alongside older weekly evidence. AI judgments remain provisional; uncertain results are visible for teacher inspection, not grades. The existing $5 monthly teacher Gym cap is unchanged.

## Artwork

Built-in imagegen tool. Project asset: `public/images/knowledge-gym/brain-day.webp` (640px optimized derivative; original retained in Codex generated images). The slogan is accessible HTML text.

Final generation prompt:

> Use case: illustration-story. Asset type: Knowledge Gym educational app mascot. A funny friendly pink brain with little athletic arms and legs, wearing a sweatband, proudly struggling to lift a barbell with modest round weights. Charming editorial cartoon, clean confident ink lines, subtly textured colors, warm pink and deep teal. Entire character and barbell visible, compact square composition, pale warm cream background. No lettering: the app will typeset 'Don’t skip brain day' next to it. No watermark. Save the generated image for use as a website asset.

## Checks

Scheduler tests cover expanding intervals, return when due, independent histories, area rotation, supported failures, uncertainty, and historical milestones. UI tests cover the student training flow, server rating, teacher-only controls, draft recovery, and switching areas. Backend checks cover authorization, bank coverage, budget limits, pre-feedback persistence, retry protection, and teacher reports. Desktop and 390px phone layouts were visually inspected using an isolated local fixture (no real student submissions or paid feedback).

## World Literature access — December 7, 2026

The same seven-area deck is also available to members of active World Literature classes, including David’s Blue Sect. 2 and Red - Sect. 1. AP Lang access is preserved. Membership and teacher ownership remain mandatory, and schedules stay scoped to account plus class. The original AP weekly workouts, standards, and calibration screens remain AP-only. World Literature teachers receive the training preview and class training-evidence report. The monthly Gym budget is still shared per teacher, not multiplied by class.

## Feedback validation and recovery — December 7, 2026

Training and teacher preview use the same evidence validator. JSON fences, typographic quotes, whitespace, and harmless enum separators are normalized; accepted evidence is mapped back to an actual substring of the saved answer. Invented evidence, incomplete criteria, or malformed output produce an explicitly uncertain teacher-review result, with no FSRS advance. A negative or uncertain overall verdict is never upgraded by contradictory criteria.

Gym completions are retained in the private billing record before feedback validation/storage. Repeating the same request replays the retained completion without another paid call. A fingerprint binds replay to the model, learner, and exact inputs. Unknown network outcomes and older requests without a retained reply remain blocked from duplicate paid calls. Answers stay saved; editing into a new attempt is a deliberate new request. The model, output limit, provider price ceilings, rate limits, Gym cap, and shared allowance are unchanged.

Saved, unrated answers and recovered feedback appear for the student and in the teacher report. Recovery is teacher-only, class/membership scoped, and never rates an answer or changes schedules. Legacy answers without class metadata require exactly one eligible active class membership. When the original paid reply was not retained, an explicitly authorized reassessment uses a stable recovery request ID and the existing billing safeguards. `scripts/recover-gym-feedback.mjs` prepares a private manifest for the six December 7 failures by default; `--apply` verifies answer/schedule hashes and performs the bounded recovery. Repeating the apply operation reuses saved results.

## Gentler first question — December 8, 2026

A first mixed workout opens with the existing precise-verb task about an exhausted runner, before rhetorical terminology. An untouched, empty first-question draft adopts this warm-up on launch; written answers, hints, feedback, and prior practice are preserved. Explicit area choices still constrain selection, and returning learners keep their saved schedules.
