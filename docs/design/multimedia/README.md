# Multimedia flashcards

## Try a session

Open **Chinese → Practise everyday Mandarin** in David’s teacher workspace, or open either practice link directly. Both public decks work without an account. Their ratings stay within the preview session. The Mandarin deck has 24 everyday words and expressions with tone-marked pinyin, a translation and a sentence per item. The English deck has eight rhetorical and literary terms. [Everyday Mandarin](https://zumboggo.github.io/Learningisfun/#/practice/pronunciation/zh) · [Words for English class](https://zumboggo.github.io/Learningisfun/#/practice/pronunciation/en)

1. In Everyday Mandarin, choose **Use Mandarin controller setup**. This selects 50% visual, 40% listening and 10% productive recall, two readings at natural speed, a five-second thinking interval with automatic reveal, Flow Mode and hidden rating buttons. Short sessions can have different actual proportions.
2. Open **Offline audio**, include example recordings if wanted, and choose **Download remaining audio**. Wait for the stored count and completion message. Press **Study now**. Enter or your reveal shortcut also starts a session when the card setup page has focus.
3. To keep scheduled progress, open **Chinese → Import a personal deck** or **Knowledge → Import CSV**. Import your own word list, or choose **Download this deck as CSV** in the demo to import all its cards with their published recordings. Open that deck’s Study preferences and enable **Customize audio for this deck** to give it independent settings. In **Audio and recall**, choose Mandarin Balanced. In **Focus and timing**, choose five seconds, automatic reveal and Flow Mode. Hide rating buttons in **Flashcard controls**.

### Make a recording pack on a Mac

LIF normally uses an installed local browser voice for the card’s language. macOS can also record a whole deck once so a phone can use exactly the Mac’s voice offline. The generator uses the built-in `say` and `afconvert` commands. Run it from the implementation checkout with an installed target voice and matching meaning voice.

```sh
python3 scripts/mac-pronunciation-pack.py public/pronunciation/v1/zh-deck.csv ~/Downloads/my-mandarin-audio --voice Tingting --meaning-voice Samantha --meanings --examples
```

Import the output `vocabulary.csv`, expand **Match recordings and images**, and select the M4A files together. Choose **Recording first** for this deck to hear the Mac voice even when your phone offers its own. A ZIP must first be unpacked. For the public sample, the published MP3s were synthesized locally with Kokoro on this Mac from original vocabulary entries. Personal Apple-voice output and Chunky Chinese library files stay out of the public preview. [Mandarin example CSV](https://zumboggo.github.io/Learningisfun/pronunciation/v1/zh-example.csv) · [English example CSV](https://zumboggo.github.io/Learningisfun/pronunciation/v1/en-example.csv) · [Kokoro model and license](https://huggingface.co/hexgrad/Kokoro-82M)

## Card data and authoring

Front and back remain the word and primary meaning. Their Markdown, tags, hints, IDs, personal memory aids, assignments and scheduling continue to use the existing model. An optional `languageMedia` JSON string on the same record carries only extra fields. For example, a card with front 发现 and back “to discover” can store the following.

```json
{"language":"zh-CN","translationLanguage":"en-US","pronunciation":"fāxiàn","reverse":true,"example":"我发现了一条小路。","exampleTranslation":"I discovered a little path."}
```

Teachers and personal deck owners can expand **Language and media** in the card editor. Word, meaning and example audio, phonetic transcription, additional meanings, part of speech, example transcription and translation, context variant, source and an image with a description are optional. An image defaults to the answer. Choose front placement when it serves as a visual cue. Previewing a card has no academic effect.

| CSV columns | Use |
| --- | --- |
| `word`, `meaning` | Map the ordinary front and back. Original front/back, term/definition, question/answer and manual column mapping still work. |
| `language`, `translation_language` | BCP 47 locale, e.g. zh-CN and en-US. |
| `pinyin` or `pronunciation`, `variant`, `part_of_speech`, `additional_meanings` | Phonetics, contextual reading and secondary information. |
| `example`, `example_translation`, `example_pronunciation` | Optional sentence material. |
| `audio_filename`, `meaning_audio_filename`, `example_audio_filename` | Match selected MP3, M4A, Ogg or WAV files by filename. |
| `image_filename`, `image_alt`, `image_side` | A selected PNG, JPEG, WebP or GIF, or an existing image reference. Use `front` for a prompt picture. |
| `reverse`, `source`, `tags`, `hint` | Use `no` for a language item unsuitable for reversal. Ordinary legacy cards require opt-in. |

The preview counts matched, missing, unsupported and repeated references. Files have a 1.5 MB upload limit. Rows with missing front or back are excluded. A missing named file leaves the text usable. Selected media uploads when saving the deck with the owner’s permissions.

## Playback and scheduling

The default source order is a matching installed on-device voice, followed by the card’s explicit recording. An explicit recording for a pronunciation variant takes precedence. Recording-first reverses the ordinary order. Recordings are looked up by asset identity in the signed-in account’s local store before LIF requests one from permitted storage. The app excludes browser voices marked remote. Mandarin requires an exact compatible locale. Availability of a voice depends on the browser and installed voice data. A blocked autoplay offers Replay to enable sound. A failed audio question falls back to a visible prompt for intentional review. [Browser local voice indicator](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService)

There is no text-only lookup that might confuse readings of 行. The Mac generator keys clips by spoken text, voice, role, pronunciation variant, OS and recording-format version. Equal uploaded bytes share one asset within a deck. Classroom media has a deck-specific namespace. The existing authenticated Appwrite function verifies deck access and card association, then issues a five-minute read token. The shared classroom original occupies storage once. Students on different devices download their own offline copy. Compatible app updates keep IndexedDB media.

| Presentation | Prompt and eligibility |
| --- | --- |
| Standard | Existing visual prompt. Read the prompt or answer on demand when language or audio is supplied. |
| Audio first | A replay control replaces text and pictures. Sound plays before the recall interval. |
| Reverse | The meaning appears alone on explicitly reversible cards. Target speech is available after reveal. |
| Mixed | A stable selection per pending card uses the chosen proportions among its eligible presentations. Mandarin Balanced is 50/40/10, Listening Intensive is 20/80/0 and Production Practice is 30/20/50, in standard/listening/reverse order. |
| Listening practice | The scheduled or unlimited pool is filtered for playable word audio. The eligibility count helps explain a short or empty pool. |

All directions use the original card and FSRS state. A scheduled rating updates the existing review path once. Direction is saved in the local review record. Separate cross-device skill histories remain future work. Unlimited review and public practice are independent of scheduling. Repetition, viewing an answer and hands-free exposure earn no scheduled credit.

Speed Focus starts after the last completed recording or on-device utterance, including the gap between repetitions. Replay restarts the thinking interval by default. Clearing that preference retains the remaining time. Card changes, reveal, undo, dialogs, pause and visibility changes cancel obsolete playback. The rating remains a separate learner action.

**Hands-free practice** offers Listen and Recall, Shadowing and Immersion. Choose a pause, session length, repeat after meaning, sentence and continuous advance. The session includes cards whose tracks support the selected sequence. Play/pause, previous, next and replay are available on screen and by shortcut. The app registers compatible Media Session controls. Foreground use with the screen awake is the supported experience. Hiding the app pauses playback. Returning and resuming starts the current item again. [Media Session controls](https://developer.mozilla.org/en-US/docs/Web/API/MediaSession/setActionHandler)

## 8BitDo Micro

Use the controller’s **K** keyboard mode and pair it by Bluetooth. Open **Study preferences → Flashcard controls → Keyboard & controller**. Focus an action and press its button. The detected key and action are displayed. Backspace clears a field, duplicate bindings are rejected and Restore default shortcuts resets the draft. Try inputs on **Test a shortcut here**, then **Apply preferences**. Bindings are saved per account on this browser/device. Keyboard-mode controllers sharing the same browser use the same bindings. [8BitDo Micro keyboard mapping](https://support.8bitdo.com/ultimate/micro.html)

| Action | Default |
| --- | --- |
| Reveal or start | Space or Enter |
| Again, Hard, Good, Easy | 1, 2, 3, 4 |
| Toggle Flow Mode, replay word | 5, 6 |
| Replay example, meaning | E, M |
| Undo, pause/resume, toggle hands-free, exit | Z, P, L, X |
| Previous, next in hands-free practice | Left, Right |

Chunky Chinese uses keyboard Choices A–F. LIF retains the four rating numbers and Choice F replay. It adds per-deck preferences, a complete post-audio recall interval, private classroom permissions and intentional FSRS ratings. No Chunky data was migrated. The Mac generator serves the same practical purpose as pre-generated audio in Anki, with a separate local real-time playback option. [HyperTTS](https://www.vocab.ai/hypertts) · [AwesomeTTS usage](https://ankiatts.appspot.com/usage)

## Offline storage and bandwidth

Pack download checks actual local binary entries, fetches only missing content with up to three simultaneous requests, and checks downloaded recordings for decodability in supported browsers. Pause, resume, remove and retry are available. A changed file has a different content address. Removing a pack leaves cards, reviews and recordings retained by another downloaded deck intact. The study screen code is prepared on explicit download. Browser eviction can remove data, so check the counts before travel. Remote image links and unrelated app pages are outside the pronunciation pack.

The 24-word Mandarin MP3 sample contains 153,648 bytes of words, 139,968 bytes of meanings and 320,112 bytes of sentences. Total audio is 613,728 bytes. The figures below extrapolate the sample at the same encoding and typical speech lengths. MB are decimal.

| Recordings | Word audio | Example sentences | Words, meanings and sentences |
| ---: | ---: | ---: | ---: |
| 100 | 0.64 MB | 1.33 MB | 2.56 MB |
| 500 | 3.20 MB | 6.67 MB | 12.79 MB |
| 1,000 | 6.40 MB | 13.34 MB | 25.57 MB |

Thirty students downloading the full sample once use approximately 18.4 MB of media traffic. Five hundred words for those students would use about 96 MB of word audio alone. Device speech incurs no media downloads. Private clips consume existing Appwrite storage, transfer and token-generation executions on a cache miss. Public samples use existing Pages hosting. Neither path calls a paid generation API.

## Verification and next session

See the [acceptance record and screenshots](verification.md). Session 4.5 should extend the existing authoring preview with cloze prompts and image occlusion. Keep prompt identity stable when editing masks, provide a concealed-answer accessibility preview for each prompt and test a small private import end-to-end before expanding import formats.
