# Directing surface contact in Story 2

In a layered set, a portable object's `mark` names its home stance. The object's `x` and `y` locate its centre in percentages of the entire set. `depth` places it above the desk surface or behind the appropriate furniture. Adding `surface` opts the asset into a shared drawing for the table, shelf, airborne and hand poses. Its optional `angle` is in degrees on the stage, and `scale` multiplies the mark's perspective scale. The reading-room pencil and book have registered surfaces. Objects without this information retain the established staging path.

```json
{"kind":"pencil","mark":"reader","x":68,"y":65,"depth":66,"surface":{"angle":-8}}
```

Place each physical direction immediately before a readable beat. The compiler commits the final owner and position. The player temporarily displays the preceding attachment while the reaching hand is still moving. Resume, a skipped beat and reduced motion use the committed endpoint. A manual rehearsal clock can sample the transfer in either direction. A second contact direction before the same readable line supersedes the previous performance.

```text
story 2
scene room
show Kevin neutral at reader
rest Kevin seated
camera medium Kevin
I: A pencil lay across the page.
object pencil pickup Kevin right
Kevin: Somebody sharpened just one side.
object pencil examine
I: I turned it toward the window.
object pencil return
I: It settled into the same groove.
end
```

| Instruction | Result |
|---|---|
| `object pencil pickup Kevin [left\|right]` | Reach to the registered grip, pinch, lift and settle into a carry. The director can state the preferred hand. An occupied hand yields to the other hand. |
| `object pencil examine` | Raise the held object, rotate it toward the face, hold for a look and lower it. |
| `object pencil return` | Reach back to the surface where it was picked up, release and withdraw the empty hand. |
| `object book place shelf` | Put the held book on another named mark, retaining its registered positional offset at that mark's scale. The same pickup works from this shelf. |
| `object book slide Mei to other_end` | Contact an object resting on a surface and push it to another mark. The hand follows the moving contact point. A chair uses its back as the grip. |
| `object door operate Mei open [left\|right]` | Reach, keep contact with the changing latch position, swing the hinged leaf, release. Use `closed` for the return movement. The existing scenery hinge accepts the same layer and object state as earlier doors. |
| `object atlas catch Mei` | Slip the held volume toward the receiving actor, draw one independent airborne book, then attach it to the catching hand. Use nearby marks for a readable catch. |
| `object note open` / `object note closed` | Unfold or fold a held paper. The optional set-object `inscription` appears as the fold opens. |
| `object note tuck notebook` | Lower the held note into an open surface notebook and leave a folded corner protruding. Subsequent beats carry the container relationship in the replayable state. |

A `book-stack` has two support positions. Holding an additional book with `on:"stack"` attaches the volume above the pile. The two objects share the loaded hand so the other hand can operate a latch. A catch changes ownership of the top volume alone. A `chair` has a separate grip at the chair back and can slide between marks. Cast IDs remain parameters throughout.

The solver reads the displayed arm axes, including scale, facing and the seated pose. Low reaches shift the upper body toward the target before solving the two arm bones. A far pickup or placement can resolve to the registered working stance. Stage explicit walks when the character must go around a desk or pass another actor. For a slide the actor tracks the prop from start to end. Rehearse occupied marks, elbows, screen direction and the exact shot. An impossible wrist target raises `out-of-reach` in the Studio.

The wrist inspector reads the actual wrist and held-object transforms. During contact with a fixture it compares the wrist with a registered point on the hinged layer as the leaf swings in perspective. During a desk contact it compares the wrist with the independent surface target. Distances are screen CSS pixels. A stored note reports its container attachment; its visible folded corner belongs to the notebook.

The chair motion uses a timed step with a sliding prop. Fully articulated feet, a general furniture physics solver, unconstrained two-handed load balancing and arbitrary nested containers remain future work. A quick tap cancels transient motion and resolves the next readable beat immediately.

Run `npx vitest run src/test/physical-contact.test.tsx src/test/cinematic-stage.test.tsx` for reach limits, legal states, seeded replay, note storage, stack ownership and hinge validation.

## Measured rehearsal

A desktop 960×540 stage and a phone-sized 390×440 stage were rehearsed in Chromium with fixed time, the actual SVG rigs, the seated desk pose and both sides of the door. Each of the three scripted sequences sampled 17 instants on every readable beat, including adjacent milliseconds on either side of attachment. At 879 and 880 ms the pencil centre remained at (68.00%, 65.00%) as it passed from table to hand. At 1299 and 1300 ms during the return it remained at those same coordinates as it passed back to the table. Exactly one pencil painted in both ownership states.

| Rehearsal | Largest desktop wrist error | Largest phone-width wrist error |
|---|---:|---:|
| Pickup, examine, return | 0.014 CSS px | 0.005 CSS px |
| Note pickup, unfold, tuck and chair slide | 0.017 CSS px | 0.017 CSS px |
| Open the door carrying books, catch the falling volume, close the door | 0.041 CSS px | 0.034 CSS px |

The surface socket and door measurements use browser-transformed points. While a held prop is already parented to a wrist, agreement there confirms attachment to the same transform. It does not by itself establish a convincing hand silhouette. The visual pass corrected a low reach, an elbow folded too tightly at the face, a missing volume during flight and an unreadable tucked-note endpoint. These viewport measurements were taken on a Mac.
