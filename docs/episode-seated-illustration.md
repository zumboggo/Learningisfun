# Acting with a seated illustration

A `seated-illustration-v1` character uses its existing neutral illustration, registered local drawing regions and two articulated arms. The first performer is Gorgon in *Super Supportive* episode 31. His original face, four nostrils, swept horns, seat, legs and ankle restraints remain visible. The moving sleeves, hands, container and tabletop use native SVG. His eye-detail shot can show the other live puppet reflected inside the black eye.

## Register the performer and station

The Gorgon example is `stories/characters/super-supportive/gorgon-seated-v2.json` in Chunky Chinese. Copy its `rig` field into the episode's cast definition and keep its approved neutral expression as the source image. Earlier installments continue to use their published cast definitions. The new descriptor shares the same artwork bytes already present in that cast.

- `drawing.width`, `height` and `expression` identify the local coordinate space and source. `head`, `torso`, arm regions and small repair shapes split the artwork at its articulations and close gaps where clothing originally overlapped.
- `near` and `far` register shoulder, elbow and wrist in the original pose. Two fixed-length arm segments solve to each wrist. The hand rotates around the wrist so the thumb and fingers can stay registered to the object while the elbow bends. The two hands have opposed thumb positions.
- Register eyes, mouth, head pivot, face and upper-body bounds. Gorgon's restrained head inclination, eyes and small mouth movement use the shared facial intention cue. The head and horns turn together. The original resting lip line and eye texture remain visible at close range.
- The optional `restraint` setting registers the number of bands and whether the outer forearm carries a cord. The bands and cord follow that arm. A different character can omit them.
- `desk` gives the surface extents and colour. `container` identifies the vessel, width, height, home position, detached lid position, resting hand positions and sip target. Register a stage object of `kind: "jar"` at the seat mark and stage the performer there. The station owns the physical tabletop and jar drawing. Without the registered fixture the character can appear with the seated source artwork and articulated face.

Stage positions use the usual set percentages. The precise desktop, fingertips, lid and mouth use the performer's drawing coordinates, preserving contact through camera changes. The desk includes a named visitor contact point. Alden's taped right hand uses that point independently of the seated rig.

## Direct the object

The following Story 2 sequence leaves the reader in control of each reveal. The `open` cue includes reaching for a closed jar. A preceding `take` is available when the grasp needs its own readable beat.

```text
story 2
scene consulate
show Gorgon neutral at desk_guard
camera wide cut
I: A jar stands on the desk.
container Gorgon jar indicate
I: He gestures toward it.
container Gorgon jar open
I: He takes the lid off.
container Gorgon jar sip
I: He takes a sip.
container Gorgon jar set-down
I: The room stays quiet.
end
```

| Cue | Elapsed time | Endpoint |
| --- | ---: | --- |
| indicate | 1.90 s | The indicating hand relaxes. Ownership and lid state carry through. |
| take | 2.00 s | The hand holds the jar at the surface. |
| open | 2.75 s | One hand supports the jar while the other twists the lid. The removed lid rests on the desk. |
| sip | 3.25 s | The open jar rises to the lips, tilts, returns upright and settles, still held. |
| set-down | 1.50 s | The fingers leave the returned glass. Both hands relax. |

Compiled stage state records the jar's open or closed state, the performing actor and the grip. A later `sip` requires an open jar on every incoming path. Restored bookmarks and reduced-motion playback show the committed result. The current transient cue plays on a fresh reveal. A settled restore uses the existing `restoreChair` stage signal or clears the transient cue when loading saved reader history.

## Camera and reflection

The performer exposes named SVG bounds for `face`, `eye`, `eyes`, `hands`, `right-hand`, `left-hand`, `upper-body`, `jar`, `lid` and `desk`. The jar and lid bounds move with their own objects. Use the jar insert while a hand finds the lid. A medium upper-body composition generally gives the lifted glass, moving elbow and face more room than the tight insert.

`camera detail Gorgon eye cut` opts into a clipped reflection of the other visible cartoon actor on this stage. The renderer references the live puppet drawing, including its current clothes and pose, reverses its image and weakens it at the edge of the eye. A small offset follows the partner's movement relative to the room. Other shots retain the ordinary dark eyes and lamp catches. The reflection is an illustrated approximation of a convex eye. It currently supports one cartoon partner.

## What the visual review changed

The first articulated pass kept too much of the surrounding garment in the cropped sleeves. A high-magnification jar insert showed hard triangular edges, a floating thumb and a seam near the mouth. The revised rig reconstructs each flexing sleeve as a rounded, shaded contour using the source palette. Both hands draw over their cuffs, and the gripping fingers can cover the glass and lid. The lid's ridges turn across the cylindrical edge before the lid lifts and tilts. Lowering the sip elbow, turning the glass toward the mouth and tracking the moving mouth target keeps the cuff out of the face. The new reflection gives the dark eye more room around Alden and keeps its original texture.

The regression suite samples the action every 13 ms, compares both bone lengths with their registered lengths, checks the glass against the mouth, and exercises lid state through pause, rapid advance, restored and reduced-motion playback. Run `npx vitest run src/test/seated-illustration.test.tsx`.

An additional Chromium pass took 366 rendered samples at 960 × 540, 390 × 250 and 320 × 215. At full contact the peak distance between the grip marker and the body target was 0.000011 CSS pixel across 129 observations. The lid grip was within 0.000020 CSS pixel across 129 observations and the glass rim was within 0.000010 CSS pixel of the mouth across 81 observations. The released lid stayed fixed over 153 successive comparisons. These measurements describe SVG registration at three browser viewport sizes. Full-speed motion, thumb readability and facial believability still depend on visual review.
