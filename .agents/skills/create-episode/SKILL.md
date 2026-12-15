---
name: create-episode
description: Create, revise, direct and rehearse Story 2 classroom adventures, standalone stories and Chunky Chinese episodes. Use for interactive episodes, acting and cinematography, shared character packs, or staging revisions.
---

# Create Episode

Use this project's current [direction and rehearsal guide](../../../docs/episode-direction.md) and its live animation catalogue for every new or revised Story 2 production. Keep the user's destination-specific preferences. If available, read the full personal authoring guide at `~/.codex/skills/create-episode/SKILL.md` and its applicable references for the cast, narrative, language, source boundaries, media and learning requirements. Use this project's shared directing pass before delivery. For classroom work also consult [the classroom references](../../../docs/create-episode-skill/SKILL.md). Resolve relative references from the file that contains them.

## Produce the episode

1. Establish the destination, audience, source boundary and requested deliverable. Use an existing outline. Keep private source material, student identities and teacher notes out of public assets. Preserve released packages, IDs, branches, quizzes and attempts when staging a draft. Ideas and drafts remain unpublished. Only assign to a class when requested.
2. Give each important character a desire, a recognizable physical habit and a response under pressure. Find a concrete obstacle, an earned payoff and a fresh question. Respect canonical events. Use the story circle when it suits the premise.
3. Run `npm run episode:direct -- --catalogue` at the Learning is Fun root. For Chunky Chinese add `--chunky APP_ROOT` to every director command, follow its current episode quickstart and preserve the pinned player, page reveals, audio, vocabulary and bookmarks. For a standalone host, rehearse its actual Story 2 package before wrapping it. Use native watch recipes only when requested.
4. Write, block, act and frame in separate passes. Pick an available sequence when it fits the turn. Stage ordinary activities and visible listener reactions where they carry meaning. Give quiet moments space. Use the exact two-line gesture syntax from the guide and check the cast has free hands. Never invent cue names. Use the existing editor or the source script.
5. Rehearse with `npm run episode:direct -- PACKAGE.json --board PRIVATE_NEW_PATH.html` and inspect the actual frames. Check the affected listener, staging at joins and the aftermath. Repair unintended mismatches and check again. Verify phone, desktop, motion preferences, quick advances, choices and resume in the destination. Keep the private board out of publication. Record what was checked and any gaps.
6. Retain destination-specific validation and publication safeguards, including approval scope and media budgets. Verify any requested deployment before reporting a live link. Never post grades or assignments to Canvas without separate authorization.

## Rehearse expressive acting and contact

For significant emotional turns and object exchanges, consult the destination's current cue catalogue and the Phase 3 section in `docs/episode-direction.md`. Use character-specific thoughts and restrained listeners. Rehearse real contact across approach, shared grip, release and settled ownership. Use the performance studio and motion strip, then inspect the actual draft with the intended cast, camera and furniture on phone and wide screens. Recheck after revision. Preserve existing reader steps, canonical cast artwork, accessibility and saved choices. Record any destination fallback in the episode's review.

## Direct a living-world scene

Start from the current Learning is Fun production catalogue. Search by use and location, for example `npm run episode:direct -- --find "desk pencil pickup" --limit 6`. Choose a set with the required surface or handle, an approved cast and a traversable route. A portable object retains one identity from surface to hand and back. Put each pickup, examination, handoff, return or latch operation immediately before a readable line. Check the free hand, furniture depth, stance and final owner. For doors, open the leaf before routing another actor through its gated lane.

For a lightly staged draft, run `npm run episode:direct -- PACKAGE.json --plan scene.plan.json --output directed.story`. Review the generated text, choices and outcomes against the original. Check the turning point, each actor's objective and whose reaction the camera should show. The storyboard's **Direct the dialogue** preview can apply a reviewed pass to a draft. Compare a text-hidden performance at phone size before releasing it. Keep an expanded view of both actors when a close-up cuts off the reaction that makes a choice meaningful.

Use Performance Studio to scrub the approach, grip, lift and release, switch cast, adjust light and inspect the surface or wrist gap. Rehearse the final scene on its actual named marks and verify bookmarks, rapid advancement, reduced motion and offline playback. The native stage owns finite physical animation. The host owns reading pace and saved choices. See `docs/episode-surface-contact.md` and `docs/episode-phase-four.md` in the canonical implementation for the supported commands, scene plans and destination limits.

## From premise to a rehearsed physical scene

For an original English or Mandarin story, keep the ordinary-language premise, each character's objective, the consequential choice and the turning point in the production folder. In the canonical Learning is Fun implementation, run `node scripts/episode-production.mjs init NEW_DIRECTORY --premise "…"`. Codex writes the creative brief and dialogue, using the destination's current asset search and language requirements. Keep each scene's source, plan, directed draft and review editable. Recompile a revised scene independently. Review the held-out results and instructions in `docs/episode-phase-five.md` before treating an inferred action or camera change as reliable.

For a chair performance, choose a layered set with a registered chair station and a compatible cartoon actor with both hands available. In the interview alcove use `chair Kevin visitor_chair sit relaxed from left` immediately before a readable beat. The supported actions are `cycle`, `sit`, `hesitate`, `lean` and `stand`. A seated conversation keeps its pose across reader lines. Use a wide shot for the rail, seat, shoes and listener. Open **Performance studio → Full-body chair rehearsal**, rehearse both sides at quarter speed, compare the intended cast and scrub to grip, descent, seat and stand. Inspect the rendered artwork with overlays hidden as well as the target geometry. Preview the actual phone reader, reload mid-scene, then check the self-contained offline edition. A physical-device claim requires a run on that device.

## Directing a conversation

Use the shared native Story 2 stage for animated episodes. Before choosing shots, read the scene as each participant. Mark the expectation, the exact line that changes it, the person receiving that line and the first moment the audience may know it. Run the production desk with `--conversation`. When its local pass abstains, write the small author-time beat cards described in `docs/episode-conversation-direction.md`. Inspect the generated cues and branch rejoins. Spend a cut on a hand, an object or a listener when it changes what the audience can see. Reuse a still composition for an ordinary aftermath.

Rehearse both cast members on their actual floor marks. Use `camera medium-two A B cut`, `camera detail A eye over 1.1`, `camera negative A right cut` and finite `# acting A reconsider-question normal` where the story warrants them. The seated illustration rig supplies landmark framing, independent hands, a registered desk, lid and container. Use the near hand and the camera together so an interrupted gesture stays in frame. Check the actual silent take at phone width, then test it between the reader's intertitles, after Back and after a reload. The classroom conversation rehearsal and Episode 31's complete shot reel are linked in `docs/episode-phase-six.md`.
