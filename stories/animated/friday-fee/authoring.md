# Author this premise

Read premise.txt and the current Create Episode guidance. Use Codex in this authoring session for story reasoning and visual review. All scripts below run locally. Start with discovery.json; search further with npm run episode:direct -- --find "WORDS".

1. Fill production.json with a title, description, purpose, voice, cast desires and an ordered list of scenes. Each scene has id, set, location (script alias), cast (asset IDs), and turn (the exact pivotal line). Different people need a reason to act and to listen.
2. In scenes/ID.story write ordinary Story 2 with concrete actions, stable choices and outcomes. Give each scene its own labels. Reuse the normal classroom or Mandarin requirements for the destination.
3. In scenes/ID.plan.json specify purpose, roles and any event that needs help identifying an actor, object, intention, mark or action. A JSON plan with no events is valid. A refinements object keyed by the exact dialogue or source line can replace a beat's proposed instructions after rehearsal.
4. Run build for the production directory, optionally with --scene ID to direct only that scene. The tool materializes editable scene scripts, per-line decisions, warnings and source digests under build/scenes. Inspect a real browser rehearsal with --board NEW_FILE.html on a single scene. Inspect the approach, grip, reader hold, listener and ending. Record changes and evidence in the scene plan or review notes.
5. Run package for the production directory. It rejects stale scene results and validates the combined story. The portable Story 2 package in build/episode.json can be imported or released through the destination's normal packaging and verification workflow. Student playback performs no inference.
