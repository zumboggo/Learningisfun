# Generated flashcards and the Mandarin atlas

## Study

In the teacher’s **Chinese** workspace, choose **Study with my schedule** for a collection. **Explore preview** opens practice without a review record. The class library uses the existing optional deck association with a null daily target. Opening a diagram or playing a recording awards no academic credit.

| Collection | Prompts | Sheets or sentences | Public practice |
| --- | ---: | ---: | --- |
| 认识成都 · Discover Chengdu | 25 | 4 study sheets + overview | [Open Chengdu](https://zumboggo.github.io/Learningisfun/#/practice/atlas/chengdu) |
| 认识中国 · Discover China | 34 | 7 regional sheets + overview | [Open China](https://zumboggo.github.io/Learningisfun/#/practice/atlas/china) |
| 语境中的中文 · Chinese in Context | 20 | 20 sentences | [Open Chinese in Context](https://zumboggo.github.io/Learningisfun/#/practice/atlas/context) |

**地图总览 · Atlas overview** opens a zoomable index for each geography collection. Choose a Chinese or English name in **Place index** to open its detailed sheet. Both names are printed together on each sheet and covered by one mask during recall. Downloading the pack also saves the overview for offline viewing and export. [Chengdu overview](../../../public/atlas/v1/chengdu-overview-bilingual.webp) · [China overview](../../../public/atlas/v1/china-overview-bilingual.webp)

The China preview starts with Sichuan. **Fit** shows the whole sheet. Double-tap or pinch the diagram to zoom. Drag inside the diagram to pan. The surrounding review card retains its usual swipe controls. **Locate it** hides the labels. A wrong selection invites another try. A correct selection reveals the answer. Scheduled review still requires a separate, intentional rating.

In **Study preferences → Audio and recall → Image recall**, choose the author’s setting, Hide one, Hide all or Locate it. Choose Audio first together with Locate it to hear the name before trying to find it. Spoken prompts use the existing playback sequence and start Speed Focus after the final repetition. Map sheets in these collections disable the timer by default. An author can set a longer timer or inherit the study preference. English-to-Chinese production, administrative centres, listening and free exploration are also available in the public regional preview.

On a scheduled deck, **Explore sources** opens free exploration. Choose **Study this sheet** there to restrict the scheduled pool to that source. The existing daily limits, weekdays and due-card selection still apply.

## Author

Open **Knowledge → Create deck**, enter a title and choose **Create cloze or image deck**. On an owned deck, choose **Author sources**. A new advanced deck is created without class assignments. Teachers can separately use the existing class controls when ready.

- **Cloze.** Enter a sentence, highlight an unmarked phrase and choose **Hide selection**. Select an existing blank and use **Group with selected blank** to recall two phrases together. Numbered markup also works, including `{{c1::四川::a province}}`. Add pronunciation, a hint or a translation under **Language, source and recall**. Review hides the relevant text and withholds answer-bearing recordings until reveal.
- **Image occlusion.** Upload a PNG, JPEG, WebP or GIF, paste an image in the image editor, or choose an existing deck image. Uploads are converted to a bounded WebP and stored with deck-scoped permissions. Choose a drawing tool and drag. For a polygon, tap the corners in order and finish it. Use **Select** to move a mask or drag its corner handle. The numeric bounds offer precise edits. The original image and expected answer share a live author preview.
- **Multiple targets.** Name each target, then select it from the target menu. Use Duplicate, Remove, Undo or Redo. Grouping selected targets creates one fresh prompt with several masks. Escape returns to selection. Delete removes a selected target. Command/Ctrl+D duplicates it. Command/Ctrl+Z and Shift+Command/Ctrl+Z undo and redo outside text inputs.
- **Saving.** Save the source before navigating away. Offline saves display their pending state. The editor keeps the account’s pending revision on conflict. Export the draft before choosing to reload the server copy. The first upload of a private image needs connectivity. A previously stored image can be edited offline.

## Identity, permissions and storage

A persisted source ID identifies the note. Each child has a separate persisted target ID. SHA-256 over the deck, source and target IDs yields the same scheduled card ID on the client and server. Mask coordinates, ordering, wording and image content can change. Correcting an existing answer retains its reviews after confirmation. **Replace target with new learning material** gives it a fresh history. Removal drops the active card, retains prior review records and retires the target ID. Restoring unrelated material under a retired identity is rejected.

The server checks the deck owner and role, compares the expected revision, and atomically commits the source, projected cards, retirements and deck revision. An identical retry is idempotent. Private sources live in the function-only Appwrite `flashcard_sources` collection. Student reviewers receive ordinary card projections, with opaque sibling mask identifiers. Existing cards and FSRS records require no conversion. Drafts use the account’s existing IndexedDB scope.

The image store holds one binary per account and permitted asset. Projections reference the shared image and carry normalized mask geometry. The viewer keeps at most five idle or recently used image URLs, with active views retained as needed. **Offline media** downloads the missing images and word recordings, with an option to include example sentences. Download before travelling and wait for **Download checked**. Browser eviction can require downloading again. Pre-generated Mandarin audio uses the local Kokoro model on the Mac. The existing installed-device-voice preference also works during review.

## Exchange formats

The author desk imports cloze CSV or version 1 LIF source packages. Reviewing an import shows new, changed, matching and retired targets, invalid input and missing private attachments. Apply only after comparing the result. Each source save is atomic. If a multi-source import stops partway, reopen the same package to compare against the completed saves.

Supported cloze CSV columns include `source_text,target,hint,translation,pronunciation,example,tags,source_id,target_id,title,language,meaning`. Use UTF-8, quote fields containing commas and separate tags with a vertical bar. Repeat the same source ID and original sentence on rows that hide different phrases. Use numbered cloze syntax to disambiguate repeated words. Supplying permanent IDs allows future text corrections to match the same prompts.

```csv
source_id,target_id,source_text,target,pronunciation,translation,language
morning-cup,coffee,我每天早上都喝咖啡。,咖啡,kāfēi,I drink coffee every morning.,zh-CN
```

A JSON package contains `format: "lif-sources"`, `version: 1` and a `sources` array. Each source records its ID, kind, language, title, image or marked sentence, attribution and targets. Rectangles and ellipses use `x,y,w,h` fractions of image dimensions. Polygon vertices use fractions inside their bounding box. Shapes on one target belong to one question. Private export media are embedded in the package and uploaded under the receiving deck’s permissions. Built-in assets use versioned relative LIF references. Only authored content is exported. The same IDs in a different deck produce independent cards. Each preview links to its usable JSON package.

For ordinary vocabulary, **Create deck → Paste cards** accepts tabs, comma-separated values or an em dash. Inspect the preview, change the delimiter or correct invalid rows before adding. The existing basic CSV importer remains available.

## Geographic sources and coverage

The China sheets use the PRC classification of 23 provinces, five autonomous regions, four centrally administered municipalities and two special administrative regions. Taiwan’s entry explains actual administration and identifies Taipei. Municipalities and special administrative regions are identified as cities without a separate provincial capital. Each marker is a city or administrative-seat point. The charts support relative-location recall. They do not test the shapes of provincial boundaries. [Official classification](https://www.locpg.gov.cn/2022-06/07/c_1211652713.htm) · [GeoNames gazetteer and CC BY 4.0 licence](https://www.geonames.org/export/)

The four Chengdu sheets use public landmarks and selected metro stations. They distinguish the Shuangqiao Road and Financial City stations from the broader neighbourhoods. Nearby attractions carry separate labels with leader lines. Source coordinates are retained with each exported target. The source input lists each location and its reference. [Location register](../../../scripts/atlas/chengdu.json) · [Chengdu listings](https://en.wikivoyage.org/wiki/Chengdu) · [Shuangqiao Road station](https://zh.wikipedia.org/wiki/双桥路站) · [Eastern Suburb Memory](https://www.openstreetmap.org/way/259715485)

All sheets use a local equirectangular projection of longitude and latitude, corrected at the sheet’s mid-latitude. The grid, north arrow and regional distance scale accompany the coordinate-based labels. Chengdu roads, rivers, water bodies and woodland come from a local OpenFreeMap/OpenMapTiles extract of OpenStreetMap. China’s sheets show generalized Natural Earth rivers. The 13 pages each use an original ImageGen illustration, with cartoon architecture and landscape elements in the margins. Pin coordinates, lettering, callouts and masks come from the atlas renderer. Devices download the finished sheets without making tile requests. [Geometry sources and reproduction](../../../scripts/atlas/geometry-sources.md) · [Original artwork and prompts](../../../scripts/atlas/art/prompts.json) Redistribution and overlay permission for an official national boundary map was not established. The Western Europe authoring example uses the public-domain Natural Earth 1:110m countries and city positions. [Natural Earth usage terms](https://www.naturalearthdata.com/about/terms-of-use/) · [Paris location](https://www.geonames.org/2988507/paris.html) · [MNR standard maps](https://bzdt.ch.mnr.gov.cn/) · [Chengdu map service](https://cdmap.cd168.cn/)

Attribution for Chengdu points is to the Wikivoyage and Wikipedia contributors and OpenStreetMap contributors. The derived Chengdu schematic artwork is distributed under CC BY-SA 4.0. OpenStreetMap data retains its ODbL terms. PRC classifications and GeoNames points are separately attributed in the China sheets. [Creative Commons BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [OpenStreetMap copyright](https://www.openstreetmap.org/copyright)

## Verification

The production build passed the existing story checks and TypeScript compilation. Vitest passed 1,495 tests across 277 files, including 43 new generated-source, transaction and spoken-prompt cases. The other repository test runners also passed.

| Browser exercise | Observed result |
| --- | --- |
| Coffee cloze and Paris mask | Both retained their card IDs and two intentional ratings after editing, closing, reopening, offline review and reconnect. The simulated backend acknowledged four unique reviews and four events. |
| Teacher authoring | Uploaded a diagram, drew ten rectangles, entered ten answers, selected a target and saved. A separate 60-target package opened in 158 ms including import, and a geometry edit saved in 125 ms, using local fixture transport. |
| Visual study | Reviewed ten distinct Chengdu prompts with playable names and example text. Wrong and correct Locate It selections, spoken prompts, Hong Kong selection, pan, zoom, resize and landscape rotation ran against the production frontend. |
| Private learning entry | A synthetic teacher entered through **Chinese → Study with my schedule**, explored with zero reviews, then rated one scheduled card. Real learner histories were left untouched. |
| Offline | Each complete collection reopened offline and played a name and sentence. A separate 34-prompt cached China run made zero media requests. Desktop Chrome installed the localhost PWA, closed it, reopened it offline in standalone mode, located Sichuan and played its recording. |
| Session 4 regressions | The mixed controller session completed 30 presentations, including 11 audio-first prompts. Timers began after audio completion. Classroom review, reverse recall, controller bounce, quota rollback, interrupted downloads, corruption recovery and ten listening items also passed. |

Browser dimensions included a 412 × 915 Android viewport, 393 × 852, landscape, tablet and laptop. These were simulated. The Samsung S23 Ultra, headphones and physical 8BitDo Micro were not exercised. A native speaker has not audited every synthesized place name. Live teacher-account ratings and a second physical device resynchronizing the same edits were not tested. The authoring and review sync acceptance uses isolated browser identities and deterministic transport. Production preparation separately verified the transaction API, stored card identities and destination.

### Transfer and storage

| Collection | Source JSON | Maps | Names | Sentences | Full media download | Requests |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chengdu | 26,782 B | 1,032,434 B | 237,312 B | 401,472 B | 1,671,218 B | 55 |
| China | 39,373 B | 994,946 B | 292,464 B | 521,136 B | 1,808,546 B | 76 |
| Chinese in Context | 17,938 B | 0 | 117,504 B | 471,168 B | 588,672 B | 40 |

The cold geographic previews fetched one map each. The cloze preview opened with zero media requests. Each full pack fetched each unique media file once. The figures are observed response-body bytes, excluding HTTP headers, browser storage overhead and shared application code. The 60-target editor used 9.96 MB of JavaScript heap before import and 11.45 MB after loading the additional cards and ten zoom-and-fit cycles, measured after garbage collection. These desktop snapshots are not a mobile memory ceiling. The main JS entry grew from 437,661 to 439,632 bytes, with a final compressed size of 126,879 bytes under gzip. The author desk and public atlas entry chunks are loaded on demand.

[Image editor](author-desk.png) · [Cloze editor](cloze-editor.png) · [Chengdu phone view](chengdu-phone.png) · [Sichuan reveal](sichuan-reveal.png) · [Cloze reveal](cloze-reveal.png) · [Locate It recording with simulated touch](locate-sichuan.webm)

## Session 5 handoff

Build one short Mandarin reading on the existing pronunciation and account-scoped media services. Give sentences persistent IDs, let the learner reveal pinyin and translation independently, and offer **Save word** as an intentional action. Keep reading exposure separate from FSRS evidence. Prove the same reading, pronunciation and saved word after an offline reopen before expanding to a library of episodes.
