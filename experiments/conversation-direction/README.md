# Conversation direction evaluation

The Phase 6 director has two author-time entry points. The local bilingual pass receives the visible script and cast/set data. The interpretation pass also receives a short reading from Codex, produced using the same [general reading instruction](semantic-reading.md) for every scene. The compiled episode makes no model calls. A comparison with the unchanged Phase 5 v2 director uses identical dialogue and initial placement.

## Controls

[Candidate receipt](lock.json) freezes the compiler, tests, TypeScript contract, generic reading instruction, reproduction tool and Phase 5 comparator. The independent test writer holds the scene and scoring key apart. Save the first Codex reading before inspecting either the automatic scripts or the answer key. Score the exact visible line and the affected person separately. Credit a correct hold or an appropriately deferred response. A technically valid direction can still miss a dramatic turn. Keep any subsequent picture edit separate from the frozen results.

## Development examples

These two scenes were public before Phase 6 development and informed its design. They provide a regression check against the two specific shortcomings found in Phase 5.

| Source | Phase 5 v2 | Phase 6 local pass |
| --- | --- | --- |
| *First Line*, five-line speech rehearsal | No cues generated. | On “Then why are you shaking?” the previous speaker holds composure. “Because I wrote the first line for you” brings the affected listener into frame; her recognition waits 630 ms. The offer to begin receives a restrained response. Four instructions across three turns. |
| *给谁留的？*, identity reversal | The strongest automatic match occurred in the subsequent explanation. | The listener reacts on “是你啊。你昨天说，一个人看书没意思。” A listener cut plus delayed recognition carry that one turn. Branch-specific preceding information is discarded at the rejoin. |

A picture-only native Chromium review at 390 CSS pixels showed Mei in the listener close-up on the English disclosure. On her subsequent supportive offer the tentative pass held the close-up. Kevin received the authored response outside the frame, so the offer would benefit from a deliberately restored pair shot. The two initial frames of his earlier bodily contradiction were also difficult to distinguish at wide scale.

The old Mandarin pass also staged the book pickup and opening. Those remain in the separate physical director. The conversation pass relies on the source for blocking and object ownership. Free-text reasons, confidence and exact instructions remain inspectable per turn.

## Reproduction

```sh
node --test functions/learning-content/src/conversation-director-checks.mjs
node experiments/conversation-direction/inspect.mjs
node scripts/direct-episode.mjs PACKAGE.json --conversation --output new.story
```

The reproduction command retrieves the original inspector, director, engine and required asset definitions from the published Phase 6 Git revision `2b31d4753d0b90920f2d96f337436498fce09cf2`. A shallow checkout needs that revision available locally.

For a saved case, run `node experiments/conversation-direction/inspect.mjs CASE_DIRECTORY` to print all three scripts and their decisions. The directory contains the original `source.story`, a `brief.json` for the registered cast/set, and optionally `reading.json` containing the first-pass cards. Every source and output has a SHA-256 digest in the resulting record.

## Two sealed scenes

An independent author supplied an English classroom exchange (7 turns) and a Mandarin misunderstanding (5 turns) after the candidate was frozen and the flagship episode rendered in its native preview. Both scripts were already staged with two named, seated actors in one two-shot. No investigator moved them or added a physical exchange. The first pass used the same generic Codex reading instruction on both raw scripts. Two cards per scene were saved before running either local director or reading the key. The separate authorship provided four semantic annotations and no hand-written camera or performance instructions. Neither the compiler nor the cards changed after disclosure. [First-read receipts](first-readings.json) · [Independent key](answer-key.txt) · [Output and rendering receipts](results-receipt.json)

| Sealed case | Phase 5 script alone | Phase 6 script alone | Phase 6 with first Codex reading |
| --- | --- | --- | --- |
| English, editor credit | One early realization on Jordan's opening accusation. It misses the invitation. | Zero directions; the inherited two-shot stays usable. The warning flags the final question, missing the sixth-line reversal. | Recognizes **turn 6**, “I thought you might like to write it yourself.” Lin's apparent exclusion becomes an invitation to Jordan. A listener shot on Jordan and a recognition after 630 ms carry the reveal. The pen request restores a medium two-shot. No pen handoff is invented. [Source, reading and output](classroom/) |
| Mandarin, phone timer | Zero directions. | Zero directions. The warning flags the timing question but misses the contradiction in the reply. | Recognizes **turn 4**, “我刚看了眼手机上的时间。” Mei processes how Lin's answer defeats the claim. A held two-shot and a delayed appraisal support the joke. The final face-saving restart retains the pair and gives Lin a quiet response. No phone is introduced. [Source, reading and output](mandarin/) |

Against the independent descriptions, each script-only approach identified **0/2** pivotal lines. The author-time semantic pass identified **2/2** on the correct speaker's turn, selected **2/2** affected listeners, and interpreted both final responses. The compiler automatically emitted four English and two Mandarin instructions from the cards. No human edited a holdout and no human audience responded. This small staged sample supports doing the semantic reading during authorship. It leaves open performance on turn attribution in larger casts, unfamiliar languages and privately held intentions the source never supplies.

### Picture-only check

The native Learning is Fun stage rendered all three editions at 390 and 960 CSS pixels in local desktop Chromium. We inspected 216 stage samples across twelve turns, three cuts, two widths and elapsed times of 0, 750 and 1,450 ms. In all 144 per-actor SVG checks the renderer mounted the legacy seat stool, both articulated legs and a seated body lowered 105 rig units. The reading table hides the knees in most pictures, so a viewer has weak evidence of the physical seat itself. At desktop width Jordan's delayed eyebrow and mouth change reads more clearly in the closer view. The tight marks keep Lin inside the listener crop; this reads as a tighter pair favoring Jordan. Returning to the preceding scale makes the pen request legible as a shared change without illustrating an unpromised handoff. The Mandarin two-shot preserves the timing and the two people, but its delayed face is difficult to distinguish at phone scale. The joke's logical contradiction still needs the dialogue. The strips below use the 390px samples. The evaluator saw the variants while assessing camera coverage; the semiotic assessment is AI-assisted and open-label. These were browser viewports on a desktop machine.

![English reveal across matched reader times](frames/classroom-turn-6.webp)

![Mandarin reversal across matched reader times](frames/mandarin-turn-4.webp)
