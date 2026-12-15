# Sharing the Story 2 stage

Learning is Fun owns the script parser, scene state, staging geometry, actor rigs and DOM renderer. A story describes a performance in scene coordinates. A save records the reader's choices and position. Timing, viewport size and the current animation frame belong to the renderer. This separation lets replay reconstruct an interrupted shot from the script.

## Destination adapters

The classroom player owns assignments and assessment. A standalone host can consume the same package, provide a local bookmark and bundle the selected scenery. Chunky Chinese pins a copy of the shared runtime with an upstream revision and per-file hashes. Its adapter owns interlinear pages, reveal timing, cached speech and bookmarks. The physical watch uses stable story labels and its own compact display recipes.

Keep set descriptors and art in the reusable scenery library. Include only a chosen set's images in portable packages. For recurring characters, keep appearances in the cast library and select performances by cue. A private storyboard uses the same stage as playback and embeds supported public scenery for local review.

### Next extraction boundary

Keep the verified, revision-pinned sync while there are two maintained app consumers. Extract the pure compiler, reducer and set schema as a versioned module first. Run old saved routes against both implementations as contract tests. Extract the React renderer separately once the Chinese cast and furniture overlays are explicit extension points. Version the art catalogue independently so updating a gesture does not invalidate every downloaded set.

An experimental renderer can consume a settled scene, current line and finite cue list. It needs to demonstrate the same mark geometry, prop ownership, cancellation and reduced-motion final pose on one existing scene before broader adoption. Keep text layout and reader navigation in the host.

## Implementations reviewed

| Reference | Technique worth carrying into this engine |
| --- | --- |
| [animeStudio](https://github.com/denerFernandes/animeStudio) | Author sets, rig controls and reusable clips separately. Attach the held item to a solved hand and evaluate secondary motion after the primary pose. |
| [CartoonAI](https://github.com/scorpile/CartoonAI) | Use ordered foreground layers, planted feet and a shared series library. Check cuffs and hand silhouettes on each recurring cast member. |
| [cinecode](https://github.com/zakariaf/cinecode) | Compare a shot contact sheet with a strip of motion samples. A representative still reveals a framing fault but can miss mid-gesture contact. |
| [FilmAgent](https://filmagent.github.io/) | Have the writer, actor and camera passes critique the same dramatic change, then rehearse their combined result. |
| [Cutscene Agent](https://github.com/KuaishouGameMind/cutscene_agent) | Query the available assets before directing. Inspect a rendered shot before selecting replacements. |
| [Rive](https://rive.app/use-cases/character-animation) | Independently control eye direction, expression and body state. If prototyping a new renderer, drive it from the existing reader state. |
| [Spine](https://en.esotericsoftware.com/spine-demos) | Test two-bone contact at the near and far limits of reach. Mix upper-body expression with locomotion and reuse the rig across appearances. |

This implementation uses project-owned code and artwork. No external sample code, rigs or demo media were imported. The animeStudio, CartoonAI, cinecode and Cutscene Agent repositories identify their code as MIT. Rive identifies its runtimes as MIT. Those statements cover specific software and do not grant blanket rights to demonstration assets. Check the exact file and applicable runtime or artwork license before a future import.

## December 2026 release checkpoint

The reference production is *Supporting Documents*. Its directed and plain cuts share the same script and choice history. A local Chromium review exercised the classroom crossing, reverse shots, a long reading hold, pause during a crossing, rapid advance, seated writing and a reload on the notebook insert. The independent review led to a closer approach for Mei, a visible chair, a lower notebook placement and a fix for pausing locomotion. Both cuts completed offline with external networking disabled. A separate rehearsal exercised the three location packs. Phone and tablet coverage used emulated viewports.

The first follow-up should be one exchange at the desk. Author a reachable grip point on each actor and a placement point on the desk. Animate approach, contact, ownership change and release, then sample the two hands and prop at intermediate frames on different rigs. The current give and put cues change logical ownership or placement on a cut. The door has open/closed state and a registered image layer. The rig has no general hand-to-handle solver. Wider turns still rely on authored angle art and a foreground shoulder silhouette. Profile representative Android and iOS hardware before expanding ambient crowds or adding another renderer.

## Expressive acting and contact compatibility

| Feature | Classroom and self-contained HTML | Chunky Chinese phone | Pebble | Experimental renderer |
| --- | --- | --- | --- | --- |
| Branch, line, object holder and settled state | Native Story 2 state | Same pinned reducer beneath reading pages | Adapt to watch labels and compact scenes | Read a host snapshot |
| Nuanced facial direction and within-line transitions | Cartoon rigs, character profile or neutral fallback | Shared cartoon stage on animation reveals | Select an available expression per scene | Requires a rig with matching controls |
| Offer, withdrawal, shared grip and release | Layered set, two reachable cartoon rigs | Shared stage with the same requirements | Author distinct held-object poses | Must demonstrate ownership across seeks |
| Writing on a page | Open notebook and pencil with one writer | Shared stage on visual reveals | Reveal the words in watch text | Requires an object anchor and text surface |
| Reader controls and accessibility | Host owns progress, pause and motion setting | Phone owns interlinear, speech, reveals and progress | Watch owns input and playback | Host owns navigation and reading |
| Director, strip and comparison | Teacher storyboard, public rehearsal and archived comparison | Destination-aware command-line board and catalogue | Verify separately in watch tools | See experiment plan |

A legacy illustrated sprite can retain its published pose and dialogue. A performance that depends on seeing contact needs a compatible rig or an explicitly authored fallback. For a source-led series, preserve its existing cast designs and character-specific choices. The studio uses temporary matched rehearsal marks. A production episode uses its real marks and furniture.

The [renderer experiment](episode-renderer-experiment.md) defines the exchange, timing, independent variables and evidence for a future Rive or animeStudio trial.

### Phase 3 benchmark

The review compared the exact archived standalone with the revised *Supporting Documents* in Chromium at 1440 × 900, 1024 × 768 and 390 × 844. Three fresh browser contexts per viewport loaded local files with networking disabled. Heap measurements used the same story beat after forced collection. The walking sample measured requestAnimationFrame intervals. These are emulated viewports on a desktop machine.

| Observation | Phase 2 | Phase 3 |
| --- | ---: | ---: |
| Standalone HTML bytes | 1,373,086 | 1,404,321 |
| Median milliseconds to Accept, desktop / tablet / phone | 78.6 / 63.8 / 68.6 | 66.0 / 69.7 / 71.1 |
| 95th-percentile frame interval during the crossing | 17.6 ms | 16.8 ms |
| Retained JavaScript heap at the comparison beat | 5.56–5.57 MiB | 5.91–5.92 MiB |

Across those short crossing samples there were zero intervals over 50 ms. The revised library benchmark occupied 1,362,918 bytes. Object-count and transformed wrist-to-grip measurements covered both benchmark transfers. Each had one object throughout the measured transfer and the largest sampled shared-grip gap was under 0.1 CSS pixel. The visual review separately caught desk occlusion that those measurements could not detect. Rehearsal now shows both wrists and the inscription on the classroom tabletop. The regression suites compare the archive's reader routes and exercise an interrupted offer, an ordinary give, a turned page and restored ownership.

A table pickup or put-down still resolves at the readable boundary. Door handles, chair pulling and full-body collision need authored contact targets and environmental constraints. For the next increment, rehearse one continuous pickup from a surface through a supported wrist, then return the object to its original spot. Profile that identical exchange on physical phones before considering a renderer change.

## Phase 4 native stage

The shared native stage now rehearses the pencil pickup and return described in the Phase 3 benchmark. Its surface solver uses stable object identity, two-bone arms, a registered grip and a short-lived visual transition between the committed endpoints. The set supplies navigation lanes, physical targets and optional lighting. The person editing a scene can use symbolic intentions and inspect the ordinary Story 2 instructions they produce. The player, assessment tools and host bookmark format keep their existing responsibilities. [Surface commands](episode-surface-contact.md) · [Location geometry](episode-locations.md) · [Phase 4 review and continuation](episode-phase-four.md)

## Phase 5 furniture and saved performances

The stage now draws a registered station and its occupant in the same coordinate system. The set owns the chair dimensions and approach marks. The actor owns a small committed furniture state. A transient cue supplies the clock for the visible transition. The native renderer samples feet, hips, wrists and furniture at that clock; the authoring monitor can supply a fixed time. Ordinary scene advancement commits the endpoint and releases the clock. After a saved reader step is restored, the endpoint is already available from ordinary story replay. Older scripts keep their existing placement and seated commands. [Shared chair sampler](../functions/learning-content/src/chair-motion.js) · [Phase 5 review](episode-phase-five.md)

Use the linked station for a full sit, and a simple seated rest when a scene starts with someone already seated. The web hosts and HTML reader share the illustrated renderer. Pebble keeps its separate reduced recipes. The production library reports the destination and exposes the chair dimensions only for stages that supply a station. Reusing the library alcove adds a small set descriptor to a new episode, with one copy of the existing painting.

The chair applies the idea of a fixed world-space foot plant within an authored step interval. Analytic two-link solves give the knees and elbows a stable bend direction. The pull, release, descent and delayed settling are authored and judged from motion strips. The references informed those choices; the implementation uses the native drawing coordinates and new scene-specific timing. [Kovar, Schreiner and Gleicher on footplant constraints](https://graphics.cs.wisc.edu/Papers/2002/KSG02/) · [Lasseter on anticipation, staging and follow-through](https://philipclaude.github.io/csci461f25/papers/Lasseter_1987_Principles_of_traditional_animation.pdf)

## Character delivery and static illustration layers

The package keeps one approved image and its authored head, chest, arm and feature registration. On a capable browser the seated illustration component isolates the base, head and torso once at the original resolution. Later frames transform reusable images alongside the same animated eyes, hands, vessel and reflections. Source clipping remains available during preparation and when raster preparation fails. The cache is scoped to the drawing record, artwork and station layout. Character intention, persistent story state and the learner's reveal clock remain independent of the rendering path.

Acting profiles and finite intention stages live in the shared facial-performance module. The animal station likewise samples one finite clock for both wrists, the cat, gate, tin and handle. The reader restores the station endpoint from story state. Rehearsal can seek the same clock directly. The diagnostic mounts the native stage in an isolated player with local reporting. See [Phase 7](episode-phase-seven.md).
