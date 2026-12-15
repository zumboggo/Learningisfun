# A handler, a cat and a carrier

Register a `cat-v1` character and a `cartoon-v1` handler. A carrier in the scene definition names the cat, an exit mark, a bin at the packing mark, and a door handle at the exit. The scene immediately draws the loose cat, open carrier, empty tin and stationary fixtures. The handler joins that drawing on the first cue. Register the cat once in the cast. The set supplies its position.

The departure room and ginger coat are working examples in `public/stories/animated/sets/consulate-departure/set.json` and `public/stories/animated/rigs/victor-tabby.json`. The coat, striped tail, pale muzzle and chest, and dark carrier follow the approved images in episodes 26, 27 and 29. The room reuses the existing background and opens the jar through its initial fixture state.

| Cue | Duration | Physical result |
| --- | ---: | --- |
| `animal Alden Victor carrier notice` | 2.10 s | Eyes and ears turn, weight sinks and four paws stay planted. |
| `animal Alden Victor carrier brace` | 3.60 s | The handler squats, supports the chest and haunch, then feels the hind paws release last. |
| `animal Alden Victor carrier dodge` | 2.65 s | Victor reaches for the taped hand, which recoils. The opposite hand still supports the animal. |
| `animal Alden Victor carrier settle` | 3.00 s | The handler repositions, the cat slips through the opening and the gate closes. |
| `animal Alden Victor carrier discard` | 3.10 s | The empty tin arcs behind the bin rim. The handler lifts the closed carrier by its handle. |
| `animal Alden Victor carrier lift` | 1.60 s | An alternative after settling. The closed carrier rises and the tin stays on its lid. |
| `animal Alden Victor carrier handle` | 1.35 s | At the exit, one hand finds the brass lever while the other holds the carrier. |

Enter the packing mark before `notice`. Keep each cue on its own reveal. After `discard` or `lift`, use an ordinary `walk Alden to door` before `handle`. Each reveal commits a physical endpoint. Pausing freezes the clock. Advancing early or restoring a bookmark uses the committed pose. A reduced-motion reader sees the same settled state. Dialogue following the handle cue can turn the face without dislodging either hand.

Use `camera detail Alden packing cut` for the whole struggle, `animal` for the expression, `near-miss` for both hands, `carrier` for the gate, `tin` for the arc, `handle` for contact or `departure` for the interrupted upper-body hold. The station uses the handler's 240 × 600 SVG and the same mark-to-stage transform for the door and bin. The two arms solve to independent surface points with fixed limb lengths. A shallow foreground rim and grille cover the settled cat. Each mounted operator has private SVG IDs.

Run `npx vitest run src/test/animal-performance.test.tsx` in the canonical app. It checks independently released paws, supported contacts, the near miss, the alternate lift, save/replay continuity, early advance, reduced motion and invalid authoring. For rendered geometry, transform a landmark’s local circle through its own `getScreenCTM()`, then through the inverse matrix of `[data-animal-operator]`. Available landmarks include `data-pet-finger`, `data-cat-paw`, `data-carrier-grip` and `data-exit-socket`.

In the 390 CSS-pixel Chromium rehearsal, both wrist markers matched the solver within 0.001 native units at 20 sampled moments. The near paw passed 11.92 units from the taped fingertip at 0.977 seconds in the dodge. The taped hand registered at the exit socket at the end of the reach and in the later listening shot. These are geometry and desktop phone-viewport results. Real-device performance is measured separately.
