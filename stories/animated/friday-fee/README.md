# The Friday Fee

One ordinary premise went through the local production workflow independently of the matched-scene trial. Codex interpreted the premise, chose an intimate voice, established two desires and authored the dialogue, joining choice branches and intention hints. Asset discovery and the director then selected supported actions, compiled the scenes and checked the full package. The runner can consume other premises through the same authoring session. Text alone in the CLI initiates a creative brief and inventory search; it does not independently invent the story.

[Play both scenes](https://zumboggo.github.io/Learningisfun/#/game/fresh-scene-comparison?production=friday-fee)

## Shape of the story

Lin owes the reading club one true sentence. Jordan tries to keep a silly rule from becoming a demand for a confession. One branch borrows another child's truth and the other settles for arithmetic. Both change Jordan's response. At the table Lin reveals what the bookmark did for her brother. Jordan offers a true sentence of his own, which turns the debt into an invitation to read. The ribbon and its history are narrated details. The stage illustrates the book pickup and the two students' reactions.

From the implementation root use the following commands.

```sh
node scripts/episode-production.mjs build stories/animated/friday-fee
node scripts/episode-production.mjs package stories/animated/friday-fee
node scripts/episode-production.mjs build stories/animated/friday-fee --scene ledger --board /tmp/friday-ledger.html
```

For a new premise use `node scripts/episode-production.mjs init NEW_DIRECTORY --premise "Your idea"`. The output gives the author a scaffold, destination resource matches and local production instructions. Keep a scene's source, event plan and any reviewed corrections in its own files. Rebuild only the changed scene, then run package. Each scene has a source and asset digest in its audit. A stale package operation reports which scene needs rebuilding. Art may be inspected in the destination reader or exported as a private rehearsal. The generated build directory can be recreated from the committed sources. A static public index embeds only the final ordinary instructions and shared asset IDs.

This demonstration adds no paid inference or media generation. The broader system still depends on the author choosing a credible desire, writing differentiated paths and resolving visual ambiguities. Source-led classroom and Mandarin productions retain their specific publishing, source, vocabulary and audio workflows.
