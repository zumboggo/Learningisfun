# From daily capture to lasting Pages

Imagine writing “The class argued about whether courage needs an audience” in today's note. Choose **Make Page**, name it **Teaching Beowulf**, and keep a link on the day. Next week, mention the same Page from another day. Opening the Page should show both dated passages in context, even after a rename. That is the first workflow to prove.

This plan covers the private [Notes screen](../src/pages/NotesPage.tsx). Classroom Today Notes, student work and shared texts stay separate. Only the read-only export preview is implemented here. Pages, private image storage and an import that saves changes are proposed below.

## What already works

| Habit | Capacities | LIF today | Smallest useful change |
| --- | --- | --- | --- |
| [Daily Notes](https://docs.capacities.io/reference/dates-and-daily-notes) | One capture space per day, with references to the date | Dated blocks, Shanghai calendar, offline drafts, writing sessions and Planning | Keep Day as the landing view. Let a paragraph grow into a Page while keeping its original date visible. |
| [Pages](https://docs.capacities.io/reference/basic-types/pages) | An independent object with blocks, tags and optional visual details | A titled writing session still belongs to a day. There is no independent Page. | Add Pages beside Day and Tags, with recent and pinned titles, plus New Page. Reuse the writing surface. |
| [Tags](https://docs.capacities.io/reference/tags) | Tag the entire object or just one passage | Inline hashtags index individual blocks. Multiword tags are not a single inline match. | Add whole-Page tags under the title. Group matches by Page and Day. Show which passage matched and let a tap open it. Preserve multiword tags as metadata. |
| [Templates](https://docs.capacities.io/reference/templates) | Preset blocks and properties for a particular object type | Saved text expands to independent blocks by menu or slash command | Use the existing library from both editors. Keep insertion manual. Offer Save as template on a Page and retain the built-in Daily option when adding the first custom template. |
| [Backlinks](https://docs.capacities.io/reference/backlinks) | A linked object shows the referring blocks | Planning can already return to a specific block on a date | A short “Mentioned in” list under a Page with snippets and return links. |
| [Full export](https://docs.capacities.io/reference/export) | Markdown with front matter, local links, separate media and CSV collections | LIF exports Markdown per date and version 1 JSON operations. Restore accepts LIF JSON only. | Keep Restore separate. Preview the foreign files, map references, then explicitly import a batch. |

## Check an export before committing to migration

In Capacities, select **Settings → Offline & Sync → Media loading → Everything**. Wait for the media to download. Under **Full Export → Manual Full Export**, include media. Retain an untouched original. Work from a copy, preferably a single space for the first trial.

In this branch open **Notes → Notes settings → Preview a Capacities export**. Choose a ZIP (up to 100 MB) or an extracted folder. Use the folder for large image libraries. A scan is limited to 25,000 files, 50 MB of UTF-8 Markdown, 2 MB per note and 100,000 detected links. Clear preview or close settings to discard it. The preview has no write path to the notebook, Planning, analytics or storage. Regular sync for existing LIF notes can still run independently.

- Compare counts with the source. Filter **Needs review** to find duplicate titles, dates that overlap existing local writing, ambiguous links, external media and historical #Todo tags. Search by title or path to inspect an excerpt and open a linked image. PNG, JPEG, GIF and WebP previews are limited to 12 MB each.
- Treat counts as estimates. The scanner recognizes common English folder/type names, ISO dates, simple tag lists, inline hashtags, relative Markdown links and wiki links. It does not evaluate YAML, render HTML, fetch URLs or parse CSV contents. It cannot guarantee the meaning of rich blocks, localized type names, metadata-only image references, custom objects or templates. A matched path alone does not validate image contents.
- Check a representative sample against the original before deciding how to map unknowns. Include an old day, an occupied day, a multiword tag, a bilingual Page, a repeated title and one image used twice. Keep the source archive private. A synthetic or redacted example with the same structure is enough to debug most mapping issues.

## Build order and acceptance criteria

### 1. One editor, two destinations

Add Page records with immutable IDs, title, optional tags, timestamps, pin and archive state. Introduce an explicit destination for each block. Existing dated blocks remain days without rewriting history. Page blocks refer to a Page ID and never appear under their creation date. Keep the original creation timestamp. A Page title is editable and need not be unique.

Update the [private function validator](../functions/private-notes/src/handler.js), [model and backup validator](../src/features/notes/model.ts), [store](../src/features/notes/store.ts), and [Planning return route](../src/pages/teacher/PlanningPage.tsx) together. Deploy backward-compatible server validation first. Gate new writes on support and protect older clients from treating Page content as daily writing. Preserve version 1 restores, draft recovery and earlier revisions. Export Pages separately by safe title and ID.

**Pass when** an offline Page survives reload and sync, never marks the calendar, appears in search and tag results, and opens from a stable link after renaming. A mixed day/Page backup must restore into a clean profile with the same content. Browsing an empty day still creates nothing.

### 2. Make connections easy to follow

Add a block action to create a Page and leave a reference. Keep the original block ID so its history and Planning task survive the move. Use a single transaction for the change. Keep linked tasks and saved writing intact until their return paths are tested. Support typing [[ to find or create a Page, then store the chosen ID. Resolve labels from the current title. Build backlinks from source blocks so edits remove stale references. Keep this private index local.

**Pass when** two days can refer to the same Page, either backlink returns to the exact paragraph, and renaming or archiving a Page cannot redirect a link to a different Page with the same title.

### 3. Prove private image storage and recovery

Keep binaries outside text history. The existing operation ceiling is 120,000 bytes. Store originals in private owner-scoped file storage with an ID, content hash, type, size and original name. Deduplicate per owner, preserve alt text and order, and create small thumbnails. Cache selected images for offline viewing. Count unique bytes and estimate storage before uploading. Keep filenames and file URLs out of public Pages builds and logs.

**Pass when** the same image appears in two notes with one stored original, an interrupted upload resumes, another account cannot access it, and a portable ZIP restores Markdown, original images and their links in a clean profile. Check large backups against the current 50 MB JSON restore limit and 100,000-operation ceiling before expanding imports.

### 4. Import a small batch and prove undo

Keep the local preview separate from a later **Import selected** action. Read identities first, then resolve links. Prefer space plus source ID when available. Fall back to normalized source path with a content fingerprint, surfacing renames or changed content for review. Keep unknown metadata and source Markdown recoverable. Do not guess between repeated names. For existing days, default to skipping and offer a clearly labeled appended section. Never replace existing writing. Keep imported templates inactive until explicitly approved. Historical #Todo text must stay inert across reloads and sync, including the store's reconciliation pass.

Stage the batch with a manifest of original paths, target IDs, hashes and warnings. Preserve an LIF backup first. Use resumable, idempotent writes and publish only complete batches. Undo should remove only unmodified imported material, flag later edits and retain shared images. Avoid rebuilding the full history for each paragraph.

**Pass when** a small pilot can be imported twice with no duplicates, survive a lost acknowledgement, leave Planning counts unchanged, and be undone without disturbing older writing or later edits. Check links and images on desktop and phone, online and offline. Only then scale up. Keep Capacities available until the final LIF backup has been restored and spot-checked.

**Defer** custom object builders, graph views, nested folders, saved database queries and automatic two-way sync. Revisit them only if a recurring retrieval problem survives the simpler workflow.

## Verification for this branch

Run the [preview tests](../src/test/capacities-preview.test.tsx), existing private Notes, Notes store, document flow and Planning tests, TypeScript and the production build. On desktop and phone, try the same synthetic space as a ZIP and a folder. Inspect the image, clear the preview, choose the same file again and close settings during a scan. Check that no export bytes reach a network request or notebook operation and that non-owner accounts cannot open the private screen.
