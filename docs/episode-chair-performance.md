# Directing an actor at a chair and desk

The native Story 2 chair station keeps the actor, chair and desk in one shot. Use the **Furniture Studio** to rehearse the movement and try another actor, entrance or chair size. Its phase slider and contact overlay let you inspect a hand, shoe or hip during a particular movement. The reader runs the same actor and furniture renderer. [Rehearse the chair](https://zumboggo.github.io/Learningisfun/#/game/chair-rehearsal) · [Watch the visual comparison](https://zumboggo.github.io/Learningisfun/stories/shared/phase-five/visuals/)

## Write the beat

A single command performs the whole 24.6-second action. Place it before the line on which the action should play. A wide view keeps the hands, cushion and shoes visible.

```text
story 2
scene room
show Kevin neutral at entry_left
camera wide cut
I: The room is ready.
chair Kevin visitor_chair cycle confident from left
I: He tries the chair.
end
```

Use the registered actor ID from the package. The standard cast IDs are Kevin, Mei and Hepting. Other cartoon-v1 rigs use neutral timing. The explicit direction `as mei` after an entrance or style assigns Mei's timing to a compatible actor. Character IDs, display names and a rig's explicit `chairProfile` identify performers. A set's `room` alias should resolve to the interview-room set or another registered chair station.

| Action | What plays | What later lines retain |
| --- | --- | --- |
| `cycle` | Walk in, pull, turn, sit, listen, rise, push and leave | Actor back at the approach mark and chair home |
| `hesitate` | Approach, pull, turn, begin to sit and check the descent | Bent knees with the pelvis visibly above the cushion |
| `sit` | Approach through elbow support, or finish from the half-sit | Both feet supported, hips on the cushion, forearms on the desk |
| `lean` | Listen forward and lean back | Seated actor |
| `stand` | Bring the weight forward, stand, regrip, push home and walk away | Empty chair and actor at the approach mark |

The hesitant performance can span dialogue and choices. Give the same actor and object a later `sit` command. The sampled continuation begins at the held pose even when the next command changes the style. Each shoe gets its own small adjustment when the two styles use different stances.

```text
chair Kevin visitor_chair hesitate nervous from left
Kevin: My knees are waiting for instructions.
Hepting: You can take your time.
chair Kevin visitor_chair sit relaxed
I: He has sat down by the time I ask.
```

Styles are relaxed, confident, nervous and exhausted. The nervous take checks the descent, brings the feet inward and raises the forearms. Confident opens the stance and lifts the chest. Exhausted drops the head and lets the weight arrive earlier. Kevin's quicker fold and larger listening movement, Mei's gentler settling and Mr. Hepting's more economical lean use the same fixed-length limbs. Their profile differences are easiest to compare at the same clock time.

## Place the furniture

Put a `kind: "chair"` fixture at a floor mark with distinct approach marks on both sides. The `furniture` object registers the geometry in the actor's 240 × 600 drawing space. A mark with scale 0.79 displays the actor at 79% of the stage height. Approach marks at the same depth as the seat give the clearest view of foot plants throughout the walk.

| Furniture field | Interview set | Supported range |
| --- | ---: | ---: |
| seatHeight | 129 | 115–141 |
| seatDepth | 105 | 86–116 |
| backHeight | 145 | 125–154 |
| pullDistance | 54 | 36–62 |
| deskHeight | 222 | 208–252 |

Set `entryLeft` and `entryRight` to stage mark IDs. Put the incoming actor on the matching approach mark. The right-hand take reverses the arrangement of the chair and desk. The compiler selects that orientation when the scene opens, so the empty furniture already faces the correct way before the actor reaches it. Start a new scene to reverse the staging. Frame the partner and leave that side of the stage free. An unusually tall or deep desk still merits a wide-shot check for overlap with the partner or room art. The seated set has a drawn clear space for the knees; arbitrary furniture arrangements and collision detection against other actors are outside this interaction.

## Movement and geometry

The clock specifies a sequence of separate foot plants and swings. At each sample the pelvis follows the supporting feet until the hips travel back toward the seat. The leg solver puts the knees on the forward side and solves two 109-unit bones to each ankle. A continuous trouser silhouette wraps both bones, and the seat of the trousers and chair cushion share the same compression amount. The right hand closes before the chair begins to move. A low rail adds enough knee bend to keep the wrist within reach.

The seated torso rotates around the pelvis. The wrist solver transforms the rail or desk goal back through the torso rotation and width before solving the elbow and forearm. Two tabletop lanes give the far and near arms different visible paths. During hand support the near and far sleeves draw in front of the shirt. The exit turns the face, gaze and shoes toward the approach mark.

Footplant intervals follow the familiar animation practice of constraining the contacting foot while the rest of the character can move. Anticipation, overlap and a brief settle informed the decision to close the hand before pulling, change the supporting foot during the pull, and compress the cushion on arrival. Preferred knee and elbow directions prevent limbs from flipping across the body. [Kovar, Schreiner and Gleicher on footplants](https://pages.cs.wisc.edu/~kovar/footskateCleanup.pdf) · [Lasseter on timing, anticipation and follow-through](https://users.cs.northwestern.edu/~animation/Lasseter_1987.pdf) · [Epic on preferred angles and full-body IK](https://dev.epicgames.com/community/learning/tutorials/RByR/unreal-engine-how-to-tune-the-full-body-ik-solver)

## Reader state and verification

`actor.chair` stores the object, entrance side and origin, intention style, cast profile and committed phase. The transient chair cue runs on the current readable beat. Subsequent dialogue, restored bookmarks and reduced-motion views show the committed half-sit, seat or empty fixture. A new reveal starts the cue even if its host remounts the stage. A host restoring a bookmark can clear the transient chair cue or use `restoreChair` on that saved step. Manual scrubbing moves only the active cue. Use `rehearsalMs` and `chairOverlay` on StoryStage for reproducible study frames.

- The automated chair test samples the full movement every 19 ms at standard furniture dimensions and both supported extremes in all four styles. It verifies stance-foot locking, alternating lift, limb lengths, rail reach, seat registration and the end mark. It also checks interrupted style changes, both reader mount paths and invalid or superseded cues. Run `npx vitest run src/test/chair-performance.test.tsx`.
- A separate Chromium run sampled the rendered SVG transforms at 960 × 540 and 390 × 260 stage sizes for Kevin, Mei and Mr. Hepting, both sides, four styles and three seats. The maximum distance between the right-hand contact marker and the back-rail marker was under 0.001 CSS pixel across 720 grip observations. The vertical difference between the pelvis marker and the compressed cushion was zero across 432 seating observations. These checks measure registration. Hand overlap, believable weight and finger readability still need a viewer.
- An independent 390 × 844 reader pass caught Kevin returning upright during his interrupted sit. After revision, his bent knees and cushion clearance held through the choice and the teacher's story. A second review found a hidden far forearm. Lowering the desk, moving the two support lanes apart and finally lowering the far palm exposed both hands. The far hand remains close to the near upper arm at the deepest lean. Finger wraps and distinct cast body language at phone size are productive subjects for the next drawing pass.

The review page includes the previous seated rest, the first and revised desk lean, a three-performer comparison and the full action in an animated WebP at 0.6× speed. The native interactive studio also provides normal-speed playback and frame-level inspection. [View the evidence](https://zumboggo.github.io/Learningisfun/stories/shared/phase-five/visuals/)
