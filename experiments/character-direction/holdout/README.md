# Two unseen seated conversations

The first-pass Codex reading identified the two exact reveal lines and the two people whose understanding changed. The independent English and Mandarin script-only trials each produced zero direction cues in both Phase 6 and Phase 7. The improvement in phone coverage depended on the scene. The new director made a Mandarin clue easier to see but gave it stronger framing than the punchline. In English, two differently named native shots produced the same-sized face.

## How the test was sealed

The independent test designer wrote both original scripts and the answer key before seeing the Phase 7 implementation. Both scenes start in the same reading room and remain seated. A separate author received only the raw scripts after freezing the candidate and its generic first-reading instruction. They returned two English and three Mandarin cards before seeing the key, any machine output, or frames. The cards contain an interpretation and a visible signal. The compiler chose the actual camera, performance and delay. The independent designer also froze a manual first cut before candidate disclosure and revised a separate copy after native phone screenings. The designer knew the story and the cut identities during picture evaluation. The semantic answer key was independent, the picture assessment was open-label, and no human viewers supplied ratings. [Seal](seal.json) · [Answer key](key.json) · [Reading instruction](../first-reading.md) · [Frozen output digests](automatic-receipt.json)

| Scene | Keyed reversal | Script-only | Frozen Codex reading | Final authored picture |
| --- | --- | --- | --- | --- |
| English, missing applause | Turn 4. Lin's memory of one clap stopping a previous reading lets Jordan understand the withheld applause. Jordan acknowledges reaching the last line on turn 5. | Phase 6 and Phase 7 retain the opening two-shot. Neither attributes the change to Jordan. | Exact line and listener. Both compilers delay Jordan's realization by 630 ms and restore a medium pair on the final invitation. | The first manual listener framing still gave the speaker equal visual weight. A face detail made Jordan clearer but sliced through Lin's face. The final seated shoulder composition gives Jordan a stronger expression after 560 ms while retaining Lin's location and the edge of the table. It restores the pair for Lin's confirmation on turn 6. [English scripts and decisions](english/) |
| Mandarin, the sign | Turn 4 is a clue. On turn 6, “洗手间。” supplies the mundane reason everyone turns left. Mei understands her calligraphy was serving as a sign. | Phase 6 and Phase 7 retain the opening two-shot. Neither identifies the clue or punchline. | Correctly distinguishes the possible clue from the payoff and selects Mei for both. It also notes the face-saving response on turn 7. Phase 7 makes three camera changes over the last four turns. | Hold the setup through the clue. On “洗手间。” tighten to Mei for one delayed, suppressed laugh. Hold that framing through her defense of the arrow, leaving Lin in the composition. The original paper and sign remain offscreen. [Mandarin scripts and decisions](mandarin/) |

The Phase 6 comparison takes **the identical semantic cards** as Phase 7. That isolates changes in the materialization of an interpretation; it does not measure how the Phase 6 prompt would have interpreted these new scripts. The separate zero-card outputs are identical between versions and each retains the original source byte-for-byte. The manual cut knows the key and has had the benefit of looking at the screen. Credit both automatic card-driven cuts for the two correct turns and recipients. Neither script-only cut earns that credit. The precise missing applause and the destination of the sign remain dependent on reading the words.

## What the pictures showed

At 390 CSS pixels the registered width of Jordan’s face on English turn 4 was 64 px with zero cards and 120 px with either compiler's semantic cut. Both faces still fit the frame. The final manual shoulder shot gives Jordan 102 px and replaces the side-by-side competition with a nearer silhouette. In Mandarin the candidate gives Mei 115 px on the clue and only 67 px on the actual payoff, then returns to 113 px on her recovery. The manual cut gives her 64 px on the clue and 117 px on the payoff. No seated actor changes sides. The foreground table hides much of the lower body. Neither the original seating nor the evidence warrants inventing a present-tense clap, a trip to the doorway or a signing gesture.

The figures below use the native StoryStage with dialogue hidden at 1,450 ms after each reveal. The matched check also sampled 0 and 750 ms on all 14 turns, four editions and two stage sizes. The native rehearsal's phone ratio was 4:3 and its desktop ratio 16:10. The face widths refer to the SVG landmark at the native phone size before figure resizing. A desktop Chromium process performed the checks. [Reproduction and geometry receipt](visual-receipt.json)

![English reveal, acknowledgment and restored pair across four editions](frames/english.webp)

![Mandarin clue, payoff and face-saving finale across four editions](frames/mandarin.webp)

The next directing change worth testing is the choice between holding a clue and emphasizing its eventual payoff. A declared `eyes` or `posture` signal helps identify where to look. On its own, it cannot determine whether that beat should receive the scene's closest frame. Sampling the resulting native crop would also let the planner notice two commands that frame a seated pair almost identically.

## Reproduce

Run from the Learning is Fun implementation root. The Git repository must contain Phase 6 revision `2b31d4753d0b90920f2d96f337436498fce09cf2`. The check verifies the sealed input, candidate implementation, generic prompt, two independent readings, original manual cuts and automatic output hashes. It also replays each cut and compares the complete spoken route, seating and object state against the original.

```sh
node experiments/character-direction/holdout/reproduce.mjs
```

The visual runner accepts a new output directory. If Playwright is installed in a different checkout, supply its absolute `index.mjs` path as the second argument. It uses the installed Chromium executable and writes all 336 dialogue-hidden images, a local rehearsal HTML and per-frame SVG measurements. It creates no public deployment and makes no model call.

```sh
node experiments/character-direction/holdout/capture.mjs /tmp/episode-holdout-frames
```
