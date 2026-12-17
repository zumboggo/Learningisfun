# My Vocabulary and adaptive reading

Open **Knowledge → My Vocabulary**, or use the link in David’s Chinese workspace. Search a word, English meaning, example sentence or pinyin. Searching `pengyou` also finds `péngyou`. Open **Filter and sort** for a deck, language, source, learning stage, notes, pronunciation, recent saves, archived entries or difficult cards. The list renders 50 rows at a time. Filters persist on this device. **Reset view** clears them.

[My Vocabulary](https://zumboggo.github.io/Learningisfun/#/vocabulary) · [Chinese workspace](https://zumboggo.github.io/Learningisfun/#/chinese) · [Preview Lost in Chengdu](https://zumboggo.github.io/Learningisfun/#/texts/reader-lost-in-chengdu?classId=4c220cf5-914a-4267-a2bf-495239497ba7&view=sentence&preview=vocabulary)

## Try a connected word

1. In *Lost in Chengdu*, open the second sentence and tap **今天**. Select the appropriate existing meaning or deliberately save a separate sense. **Open My Vocabulary** opens the entry inside the reader. Back returns to the same sentence.
2. The first conversation in *Today, You’re the Teacher* also uses 今天. Tap the annotated expression on the current spoken line and link the example. A dialogue choice or quiz answer cannot open this save action. Opening a word pauses automatic progression. The episode resumes at the learner’s own position. A saved line does not unlock another branch. [Open the Mandarin episode](https://zumboggo.github.io/Learningisfun/#/chinese/episodes/today-youre-the-teacher)
3. In the entry, open **Example actions** to hear a sentence, revisit its source, select a favourite or correct its sense. Add a private memory aid or write a personal example. An empty memory aid removes it. To remove a personal sentence, edit it, clear it and choose **Remove my example**.
4. Use **Review history and options → Practise this word** for unlimited practice. In Study Preferences, **Example after reveal** selects original, most recent, favourite, rotating or no example. **Change example** moves between available contexts after reveal. **Controls → My Vocabulary** opens the entry without ending an active review. Scheduled practise still requires an intentional rating.
5. Archive hides an entry from the browser. Select **Archived** to restore it. Suspend and bury remain separate study actions. Reporting a shared card requires a deliberate report.

## Identity and corrections

A browser entry points to the existing card ID and deck. Matching uses language, normalized written form, pronunciation, meaning and confirmed examples. Visual location prompts and cloze objectives keep separate identities. Other meanings and decks remain accessible. Homographs and polyphonic characters can retain separate prompts, histories and due dates. A matching word in an English text can have several possible translations.

A new saved word uses the existing Session 5 identity hash. Each source has a stable owner/card/book/sentence key. An episode uses its assignment or demo identity, current node and line fingerprint. A sense correction stores a private association from that source key to the selected existing card. Both cards keep their FSRS state. The original source text and rating events are untouched. Personal examples, memory aids, favourites, archive state and assistance overrides are separate from shared teaching material.

## Assistance and familiarity

| Reader setting | Visible support |
| --- | --- |
| Full support | All available authored pronunciation, glosses and the sentence translation. |
| Adaptive Support | Expressions without reliable evidence and currently relearning words receive available pronunciation and glosses. Learning words retain pronunciation. Familiar and established words read cleanly. |
| Gentle Immersion | Only expressions without evidence and recently difficult words receive automatic pronunciation. Glosses remain a tap away. |
| Independent Reading | Source text with help on demand. A deliberate word preference can keep pronunciation visible. |

Use **Aa → Word-level assistance** to choose a mode. Sentence translation has its own control. The quick buttons can reveal help for one sentence. **Sentence actions** can show all support or restore the learner’s settings. Word overrides change display only.

The preview counts distinct authored expressions using written form, pronunciation and sense. It also counts occurrences to choose up to five recurring or difficult expressions. Its categories distinguish review-backed familiarity, active learning and insufficient evidence. A due date alone never lowers a classification. One successful review alone cannot hide support as established. The reader uses the existing mastery buckets and active relearning state. Learners can inspect, save with a source sentence, practise selected matching cards or continue reading. Counts cover the annotations available for the edition. They cannot establish a percentage of passage comprehension.

English remains the source in English classroom articles. Word lookup can use local cards or a meaning entered deliberately by the learner. Inline help can reuse a confirmed translation for that exact sentence and selected support language. Without that evidence, the existing word sheet, paragraph translations, quotations and academic activities remain available. No automatic dictionary or translation requests were added.

## Privacy, offline use and cost

- Prepare a reading through **Aa → Offline reading** and download its recordings before travel. Open My Vocabulary online to prepare the permitted catalog. The browser, private notes, examples, corrections and recall evidence use the current account’s IndexedDB. Cache readiness still depends on the underlying audio binary.
- The existing function-only Appwrite collection `reading_word_contexts` stores private source snapshots and deliberate field revisions. It has no client permissions. The authenticated function checks the caller, target deck and card, and source ownership for edits. Parent and workshop views cannot use the private actions. Teacher progress reports do not receive a learner’s personal sentences or notes.
- Source links reopen the usual permission-checked route. A learner can retain a short private excerpt when the deck disappears. New snapshots cap source and translated text at 1,500 characters each. They keep permitted media references rather than duplicating audio. Unavailable voices and unavailable sources can still limit playback or source return.
- Each field edit and its queued operation commit together locally. The service accepts a given owner-scoped operation ID once. Pulls use a server creation-time cursor with overlap. Independent contexts merge. A newer field revision survives delayed old revisions. Concurrent changes at the same revision have a deterministic display order. Competing memory aids and sense choices can be explicitly resolved. The backend retains deliberate revisions, including superseded values. This release adds no collection or schema migration.
- Recent deliberate lookups retain a last source location and timestamp per matched card on this device. Repeated navigation creates no per-word server traffic. Reading position, bookmarks, reader appearance and browser filters remain device-local. Private vocabulary edits synchronize. Scheduled review events and grades continue through their existing paths.
- Reading, listening and inspecting a word do not count as demonstrated recall. Personal progress describes actual saved examples, their sources and review evidence. No student assignments, due dates or grades were created for this release.
- Recurring resources are existing Appwrite function executions and storage for deliberate saves, existing static hosting and any requested recordings. No new subscription, dictionary, AI or speech service was added.

## Comparison and handoff

Chunky Chinese’s production word manager provides search, mastery filters and archive/restore. Its word popovers, dictionary and adaptive pinyin make uninterrupted Mandarin reading practical. LIF now uses the same quick inspection pattern and adds class permissions, personal sense corrections, English support, offline source links and shared-card review integrity. Its estimates depend on authored annotations and evidence in this learner’s decks. Chunky’s broader Mandarin dictionary remains an advantage.

For Session 7, start with one authorized episode and a private independent learner profile. Give each spoken line and expression a durable edition-aware ID, verify access and resume after an episode revision, and reuse the existing pronunciation packs. Gather physical Samsung, headphones and controller results before expanding the catalog. [Acceptance evidence and measurements](acceptance.md)
