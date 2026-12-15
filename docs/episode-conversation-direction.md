# Directing a conversation on Story 2

Start with the spoken scene. On which line can the audience first understand that one person has mistaken the other's intention? Whose face gives that change away? Read the scene in its original language. Keep a stable two-shot through ordinary exchanges. When a body contradicts a reassuring line, the speaker may carry the beat. The listener often carries a correction or a joke.

## Try a script without scene notes

From the Learning is Fun implementation root, provide a normal, validated Story 2 package. An existing source camera or face comment has priority. The report lists the previous readable line common to every path, evidence, confidence, responding cast member, onset and instructions for each turn. An uncertain beat holds its composition.

```sh
node scripts/direct-episode.mjs PACKAGE.json --conversation --output auto.story
node scripts/direct-episode.mjs --find "withheld question" --kind "conversation sequence"
node scripts/direct-episode.mjs --catalogue
```

Use `--chunky APP_ROOT` to resolve the animation engine and catalogue pinned by Chunky Chinese. Give every output a new filename. Run the usual destination preflight and rehearse the resulting source in the actual player. On the production desk, put `{"conversation":{"beats":[]}}` in `scenes/ID.plan.json` to select this mode. Older plans retain their existing director.

## Add an author-time reading

Codex can interpret a new scene during the writing session using the [first-pass reading prompt](../experiments/conversation-direction/semantic-reading.md). The local compiler also works on scripts alone. Its conservative bilingual rules connect adjacent lines, including identity answers, corrections of stated expectations, physical contradictions, redirected thoughts, explicit anticlimaxes, technical replies and offers. The two approaches produce separate audits. A model-authored beat card counts as author-time interpretation even when a person supplied no directions.

For a two-person setup with the cast IDs `A` and `B`, the following card directs the receiver on the line where the speaker admits why they came back. The compiler picks a finite expression and waits within the current reading beat. The reader sees the disclosed text before the face reacts. Mandarin audio may still be speaking; use the next reveal when the critical phrase occurs late.

```json
{
  "conversation": {
    "beats": [{
      "at": "I came back for you.",
      "actor": "A",
      "listener": "B",
      "relation": "disclosure",
      "wants": "A wants B to hear why they stayed.",
      "expects": "B thought they were waiting for someone else.",
      "outcome": "B realizes the wait was personal.",
      "unspoken": "Neither person asks what that changes.",
      "timing": "after",
      "duration": 1.6
    }]
  }
}
```

```sh
node scripts/direct-episode.mjs PACKAGE.json --plan conversation.json --output reviewed.story
node scripts/direct-episode.mjs PACKAGE.json --script reviewed.story --board rehearsal.html
```

In branchy scenes use the exact visible text or its 1-based source line for repeated lines. The director follows both arms of every choice, condition and chance. It retains only agreed cast, speaker history, set and composition at a merge. A narration line needs `actor` or `roles.lead` for attribution. A scene with more than one possible listener needs an explicit listener. A `confidence` of `uncertain` leaves the camera and actors alone.

Cards can carry a `spoken` claim, internal `thought`, visible `behavior`, `wants`, `knows`, `expects`, actual `outcome`, emotional `shift` and `unspoken` intention. These notes remain in the authoring audit. The controlled relation, focus, timing and optional overrides determine the render. A private thought needs an observable response to be readable in a silent screening.

## Seven sequences

| Sequence | Default performance and composition |
| --- | --- |
| `suppressed-reaction` | Stay on the current setup. The speaker recovers composure while the words continue. Override the performance for a concealed smile or fear. |
| `delayed-realization` | On the corrective or revealing line, frame the listener and delay recognition. |
| `significant-object` | Cut to an explicitly registered object. The listener appraises it; no ownership or grip changes. |
| `almost-spoken` | Begin a question and reconsider within the held composition. |
| `anticipation-release` | Restore the earlier wide or two-shot and let the listener release a breath. If the earlier composition differs between routes, hold. |
| `deadpan` | Stay in the existing setup while the reply lands. A delayed appraisal gives the listener a private response. |
| `connection` | A supportive response can gather the two people into a medium two-shot. A tentative script-only offer holds the current shot. |

Choose `sequence` or leave the choice to `relation`. Override `performance` with a registered acting intention, `focus` with `actor` or `listener`, and `intensity` with `subtle`, `normal` or `strong`. Use `framing` of `hold`, `listener`, `two`, `insert` or `return`. An insert needs its visible set `object`. Compatible seats, rest poses, hand contact and character profiles carry through all seven sequences. Changes of height, posture and object ownership still require existing native commands and inspected destinations.

The `duration` in seconds (0.4 to 6) sets the reference window for reaction onset. `anticipate` starts at 0 ms on the current reveal, `during` at 14% of the window with a 300 ms ceiling, and `after` at 42% within 350–900 ms. These times begin when the readable line appears. A reader can advance at any time, including before the response finishes. The finite face performance has its own authored duration; the established camera simply holds until changed. For the first view of a new line, its `# acting` comments must immediately precede that line. A preceding camera instruction belongs above those comments. Rehearse the first, held, interrupted and revisited frame. Delay an entire sentence's payoff to a later reveal when the chunked/audio delivery needs that additional separation.

## Choosing the visible signal

The optional `signal` on a beat card names the evidence an observer should see. Use `eyes`, `mouth`, `hand`, `posture`, `pair`, `object` or `stillness`. The director considers the recipient and current coverage, then chooses a supported shot. An explicit framing decision takes precedence. Inspect the resulting crop at phone size. A listener command and a close shot can produce almost identical portraits of a seated actor.

Run the frozen first-reading exercise before looking up the expected answer. The two new English and Mandarin conversations include matched script-only, interpreted and manually refined takes, plus native frame measurements. [First-reading instructions](../experiments/character-direction/first-reading.md) · [Held-out trials](../experiments/character-direction/holdout/README.md)
