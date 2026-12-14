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
