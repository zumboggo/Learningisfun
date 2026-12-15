# Reusable Story 2 locations

Each directory in `public/stories/animated/sets/` contains a background entry named `set.json` and its WebP artwork. Use the whole entry as one named background in the package’s `assets.backgrounds`. The paths in the descriptor start at the destination’s public root. Resolve the main image and each layer against that same root when mounting in a standalone host. The marks, contact geometry and camera language are shared across destinations.

| Location | Stage locations | Direction |
| --- | --- | --- |
| Morning classroom (`classroom-morning`) | `doorway`, `teacher_desk`, `student_desk_left`, `desk_side`, `window`, `bookshelf`, `room_center`, `foreground_left` | Start wide with the door closed. Open it and show the arriving actor at the threshold. Track the walk to the reading desk. At the desk, seat the actor before taking the notebook. Use a medium shot to read, an insert for the pencil and a reverse shoulder shot when the visitor has a question. |
| The reading room (`reading-room`) | `bookshelf`, `reading_table`, `reader`, `writer`, `table_end`, `aisle`, `ceiling`, `window`, `room_center`, `foreground_left` | Start the reader at the shelves. Walk to the table, pick up the book, then open it. Frame the reader’s hands with the table in view. The books and lamp behind the near edge of the table give a foreground reference in a reverse or pullback. |
| The village market (`village-street`) | `gate`, `well`, `stall`, `room_center`, `foreground_left` | Establish the route from the gate. Follow an approaching actor past the well to the stall. The fruit crate masks the lower body of a seller at the stall. Let a customer cross deeper into the lane or move to the foreground for a reveal. The fruit belongs to the scenery. |

The classroom’s doorway joins a distant sunlit corridor to the main room. Its independently drawn hinged door opens onto the threshold. The seat sits behind the actor and the desk sits in front, with the closed notebook on top. The reading room combines the approved library plate from *The Door That Disappeared* with a separate oak table, a lamp on stacked books and a movable book. The village reuses the approved Teaching Stone village plate with a near layer of fruit baskets and crates. The classroom plate and separate props were illustrated with built-in ImageGen for these sets. The dedicated WebP copies let hosts download the scenery without downloading the older episodes.

The camera and stage cues, including the persistent notebook and door states, are documented in the [shared directing guide](episode-direction.md).

## Supporting Documents

Open [the unassigned Kevin and Mei episode](https://zumboggo.github.io/Learningisfun/#/game/perfect-excuse). After Accept, advance at reading speed. The episode menu offers the unstaged version at the same dialogue or choice and the offline edition. The plain read-through removes authored blocking, layered scenery and camera direction. Both versions use the approved rigs and identical words. Cut selection and progress are stored on the current device when local storage is available.

Edit `public/stories/animated/perfect-excuse/episode.story`. The story starts in Kevin’s warm, self-questioning voice. He wants credit for his preparation. Mei takes his preparation seriously enough to ask a question he missed. The choice changes his rehearsal and rejoins before she arrives.

To rehearse or export this example from the Learning is Fun checkout, choose a fresh package and board filename.

```sh
node scripts/export-perfect-excuse.mjs --package /tmp/supporting-documents.json
npm run episode:direct -- /tmp/supporting-documents.json --board /tmp/supporting-documents.html
node scripts/export-perfect-excuse.mjs "/tmp/Supporting Documents offline.html"
```

The offline edition embeds the same StoryPlayer, cast, scenery and script in one document. Opening it from disk does not require an account or a server. The production build makes it available for download from the episode menu. This demonstration has no classroom assignment, assessment or student reporting.

The reading room includes a reader's chair, the table end, a writer's seat and an aisle entrance. The ceiling mark is a gaze target. Its book, pencil and notebook can be staged independently. For the library exchange, seat the giver at `reader`, approach the `table_end` and use a fitted two-shot through shared contact. At `writer` verify that the tabletop, wrist, page and inscription are all readable in the insert.

## Navigable locations and turnarounds

The library entrance provides a hinged leaf, a threshold, inside and outside marks, two exchange marks and parallel courtesy lanes. Its empty library painting was generated for this production with the built-in image generator on December 15, 2026. Both leaf faces reuse the original morning-classroom painted door. The quiet classroom reuses the approved room, corridor and desk artwork. Its second desk and empty chair give the reader a visible destination for the reconciliation.

In a new set, list bidirectional pairs of mark IDs in `stage.navigation.links`. Optional `obstacles` are rectangular floor footprints in stage percentages. A link crossing a footprint fails validation. Optional `gates` name a `from` mark, a `to` mark and a door `object`. A closed gate keeps the actor at the current mark and emits a `blocked-walk` cue. Routing favours the shorter walk and adds a cost to lanes occupied by another actor. It cannot choreograph two bodies passing simultaneously in a narrow single lane. Stage that exchange with distinct waiting positions.

`walk Actor to destination` uses the selected route, a brief turn before stepping, and perspective-adjusted stride, size and layer depth. Track shots follow the same path. `orient Actor rear-three-quarter` and `orient Actor back` select a rear drawing on the benchmark cartoon rigs. Walk direction establishes screen facing. The existing `move Actor turn` reverses it. Kevin and Mei reuse their approved palette and proportions with new crown, nape, shirt-back and trouser-pocket drawings. Other established classroom identities use a palette-derived fallback. Unsupported rigs retain the available front or three-quarter artwork. Demanding held-object work uses its calibrated frontal arm sockets.

For another character, first compare the front, profile and rear silhouettes together at a medium shot. Preserve skull height, shoulder width, hair length, outfit and planted ankles; check both travel directions against the same floor marks. Use the existing shirt and skin palette, then approve the side of the ear, nape, collar and back seam in a short walk. A single vector recipe serves both directions.

A set can specify `stage.atmosphere.lighting` and up to three normalized ambient bounds with `recipe`, `x`, `y`, `width` and `height` (percentages in painting space). Supported recipes are window light, rain on a pane and steam. Choose presets with the exported `LIGHTING_PRESETS` in `stage-world.js`. For a story change, use e.g. `lighting rainy-afternoon`; `lighting location` restores its set default. Ambient loops pause outside the visible stage and during hidden tabs, reader pause and choices. Reduced motion keeps the still lighting. These surface effects preserve the original illustrated highlights and use no frame-by-frame JavaScript particle loop.

### Background performers and window pools

Two small background performers can share the set without occupying a cast slot. Each performer has an independent pose and its own illustrated prop. A seated reader turns a page, a seated writer moves a pencil across a clipboard, and a standing figure glances aside. Author them in `stage.atmosphere.extras`. The coordinates locate the feet in stage percentages. The named palette supplies neutral uniform colors. For example:

```json
{
  "id": "quiet_reader", "activity": "read", "palette": "sage",
  "x": 29, "y": 76, "scale": 0.37, "depth": 25, "facing": 1
}
```

The allowed activities are `read`, `write`, and `wait`. Allowed palettes are `sage`, `slate`, and `ochre`. Keep the figure small (scale 0.15–0.65) and check it against occluding art at the chosen depth. Phone viewports up to 520 px show only the first performer. A paused, hidden or offscreen stage stops the independent motions. Reduced motion holds the figures still. Rehearsal samples the same stroke or page angle when the playhead returns to a given time.

A set can add a feathered light footprint with `"windowLight":{"x":9,"y":54,"width":57,"height":50,"side":"left"}` inside `stage.atmosphere`. The shoe position samples the footprint while walking. Its intensity shifts the lit side of the garment and the direction and strength of the floor shadow. The library entrance and quiet classroom opt in to this effect. Candlelight uses a local pool, sunset uses low side light and overcast market uses a diffuse sky field. The source painting still determines the interior architecture and painted highlights.

## Chair stations

The library interview alcove shows how to register furniture. Its chair object names a seat mark, approach marks on either side, seat height and depth, back height, desk height and pull distance. These lengths are in native character-drawing units. Preserve the resulting view of the feet across desktop and phone sizes. A second painted chair, a desk foreground across the knees or another actor on the station can undo the value of correct geometry.

Search with `npm run episode:direct -- --find 'chair sit'`, inspect the set's dimensions, then rehearse it from both sides. The three furniture presets in the Studio exercise the supported span. A legacy chair object without the furniture descriptor continues to serve its original placement and slide commands. [Interview alcove descriptor](../public/stories/animated/sets/interview-room/set.json) · [Furniture studio](https://zumboggo.github.io/Learningisfun/#/game/chair-rehearsal)
