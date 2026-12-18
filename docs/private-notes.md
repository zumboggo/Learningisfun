# Private Notes

Notes is enabled only for David's verified Appwrite account (`6a7bc5ea003e7aecc810`). The route is `#/notes`; the Notes function independently checks its `NOTES_OWNER_ID` environment variable on every request. Set `NOTES_ENABLED=false` on the function to disable access. No client can read or write the operations collection directly, including its owner: all access goes through the function.

## On this day

At the bottom of a Daily Note, **On this day** appears when the same calendar date has writing from an earlier year. Open it to read a passage from each year, newest first. **Read the rest here** expands the earlier note in place. **Open note** takes you to the original date. Use **Today** to return. To turn off the invitation, uncheck **Show On this day** in Notes settings on this device.

Matches use the assigned date in the notebook, including dates from imports. February 29 only matches other leap days. Empty and deleted blocks, Pages and future days are excluded. The invitation starts closed. Reading uses locally synced history and leaves past checklists read-only. Changing the preference stores only a per-account flag on the device.

## Pages

Open [Notes → Pages](https://zumboggo.github.io/Learningisfun/#/notes?view=pages). Day remains the default. Choose **New page**, type a title and press Enter to write. **Organize** opens the single Type selector, collection checkboxes and tag input. Press Enter or Add to commit comma-separated tags. A label can contain spaces. Renaming a Type or Collection updates every Page that refers to its ID. The default Page type is fixed.

Pins appear at the top. Choose a Type or Collection before creating a Page to use it as a starting point. Search covers titles, paragraphs, Type, Collections, page-level tags and inline hashtags. The global Notes search and Tags views include active Pages. Open the status filter for **Archive** or **Trash**. Both are reversible. A duplicate gets independent paragraphs and a new ID. The URL uses only the Page ID and navigation context, so renames leave links intact. Classroom copies require an explicit review and a separate publishing step. A Page's #Todo text never schedules a Planning task.

### Copying between Pages and Texts

- From a private Page, choose **Page actions → Copy to Texts…**. Review the editable title and writing. Check inline tags and any personal details before selecting **Create unpublished draft**. The new draft opens in the Edit step of the teaching studio. You can find it later through **Texts → Resume draft**. Saving uses the existing teacher draft service and needs a connection. It never selects a class, starts generation, publishes or assigns the reading.
- In **Texts**, expand a week and select **Save a copy to Pages…** on a text you own. Review the title, byline and writing, then select **Save private Page**. A link-only text keeps its URL. The Page and paragraphs save together in the private notebook and sync through the existing Notes queue. Later edits to either copy stay independent.
- Transfers contain only the reviewed text. Files, file captions, internal Page references, Page labels, annotations, discussions and student work stay with their source. Text drafts support 70,000 characters. Shorten a copy in the review dialog if needed.

### Persistence and compatibility

Pages share the private Notes owner check, IndexedDB and operation log. Page metadata, label definitions and individual paragraphs are versioned independently. The paragraph identity includes the owning Page ID. Opening a Page never creates a dated block. Page drafts use the existing account-scoped metadata table and are promoted to operations in a single transaction. Disconnecting after a server write can safely retry the same operation ID.

The deployed private function supports a fixed set of record kinds. The Pages codec in `src/features/notes/pages.ts` stores validated JSON deltas inside the existing template text envelope with a dedicated name and ID namespace. The envelope is always hidden from legacy template lists via its deletion flag. This flag is independent of archive, trash and paragraph removal. Never compact these records as discarded templates. Current clients decode them before materializing templates. This keeps earlier clients from exposing new content as dated notes, templates or Planning items. The version 1 JSON backup includes the entire journal, with separate, readable Markdown files under Pages in the ZIP. Archive and Trash have separate subdirectories.

Run `npx vitest run src/test/notes-pages.test.tsx src/test/private-notes.test.ts src/test/notes-store.test.ts` to exercise the editor, disconnection, replay, backup validation and compatibility with the existing function. The Capacities archive remains separate from this feature.

## Outlines and quick search

- Place the cursor on a line, click the six dots and choose **Turn into toggle**. On a list, an existing indented run becomes its body. For a plain multiline paragraph, subsequent lines become the body. **Remove toggle** keeps the text and lifts its children one level.
- Press **Enter** at the end of a toggle or choose **Add inside**. Use **Tab** and **Shift+Tab** to indent and outdent a block with its children, up to 12 levels. The menu also has **Indent** and **Outdent**.
- Use the triangle to fold a branch in Edit or Read. A heading covers the paragraphs below it up to the next heading at its level. **Collapse all** and **Expand all** apply across document sections. Fold state and indentation sync with Notes and are included in the restorable ZIP history. Markdown exports include the text of closed sections.
- Hold and drag the six dots to move a branch. The same menu can duplicate it, move it to another day, or move or copy it to an existing active Page. A move to another date preserves the linked task and updates its date in Planning. Copying to a Page keeps original writing sessions and tasks in place. Copying a task line does not create a second Planning task.
- In the teacher workspace use **⌘K** or **Ctrl+K**, or select the magnifying glass in Notes. Search the private notebook on this device by text, file name, caption, hashtag, or date. Try **#Anna**, **yesterday**, **May 2025**, or **2025-05-08**. Use the arrow keys and Enter or select a result. Escape closes search. Opening a passage reveals its folded ancestors.
- A blank query shows the eight most recently opened active Pages on this device, falling back to recent edits. Only Page IDs are saved in account-specific browser storage. Archived and trashed Pages are excluded.

## Slash menu

- In a Daily Note or Page, type **/** at the beginning of a block or after a space. Choose **Toggle**, **Todo**, **Heading**, **Bulleted list**, **Numbered list** or **Quote**. A command after text keeps the text. For example, typing **Travel /tog** and pressing Enter turns Travel into a toggle. Press Enter again to add a child.
- **Todo** creates a checkbox in the note. **Planning task** inserts the existing #Todo marker in eligible Daily Notes. A task needs some text before it appears in Planning.
- Type **/dai** and press Enter to insert Daily at the cursor. Saved templates appear in the same menu. Typing the first two letters of the name on an otherwise empty line also shows a clickable suggestion. Pressing Enter while typing ordinary text still makes a paragraph break.
- Click or tap a result, or use the arrow keys and Enter or Tab. Escape dismisses the menu and leaves the typed text intact.

## Writing and reading

- Select a paragraph to edit its Markdown. The compact toolbar supports bold, italic, strikeout, heading, bullet, number, checklist and quote. Command or Control with B or I formats a selection. Enter continues lists and an empty list item exits the list. Shift+Enter keeps a line break. Click outside a paragraph to see the result, or choose **Read** for a clean document, including simple pipe tables. Find in this note searches all sections.
- Checkboxes stored as `- [ ]` and `- [x]` belong to the note. Only the existing explicit Daily Note `#Todo` syntax links to Planning. Tap a tag in a preview or open Tags to read complete passages by date. Adjacent tags, punctuation, Chinese text and explicit multiword `#[Family meal]` tags work. Whole-page matches take precedence over duplicate inline matches. The source button returns to the Page or exact paragraph.
- **Add Templates → Save as template** opens an editable snapshot. Checkboxes reset. Saved writing entries, files and Page references stay out of the template. The same command is in Page actions. Insert from the menu or type a slash command and press Enter. Earlier notes do not change when a template changes.
- **Block options → Turn into Page** opens a title dialog. Conversion leaves a link at the source unless Keep the original paragraph is checked. Linked Planning tasks and saved writing always use Copy to Page. The Page header, copied paragraphs and optional source replacement are committed in one local transaction.
- Large pastes are stored in sections of up to 8,000 UTF-16 units, with surrogate pairs kept intact. A continuation is a storage boundary inside a single paragraph. Continuation IDs start with `cont1-` in Pages or `continued-` in Daily Notes. The editor renders up to 20 blocks at once. Document sections are navigable from the top and, for longer views, the bottom. A long paste into a Planning task or a saved writing entry must go into a separate paragraph.

The tests in `src/test/notes-writing.test.tsx` use synthetic documents. No personal export is bundled.

## Images and PDFs

In a Daily Note or Page, choose **Attach** to append files. You can also paste a screenshot or drop files on a paragraph to insert them immediately after it. Choose JPEG, PNG, WebP, GIF or PDF, up to 10 MB each and 12 files or 40 MB per batch. The whole batch must pass validation before anything is saved. Audio, SVG and embedded remote images are outside this feature.

Tap a picture to enlarge it or a PDF name to page through it. **Download** saves the original. **Add caption** accepts searchable text and tags. Search matches filenames and captions. PDF contents and text in pictures are not indexed. Files and their captions stay out of templates, Planning and classroom Texts, even when a caption includes `#Todo`. Use the block menu to move or remove an attachment. **Undo** restores it. Removing a placement leaves the original in private history for recovery and other uses.

Once Notes has opened online, you can attach files and view locally saved originals offline. Leave Notes open until the status reads **Saved** before switching devices. A second device needs time to fetch the originals. If the built-in viewer is unavailable offline or the PDF requires a password, use **Download**. Local storage and exported ZIPs are unencrypted.

### Storage and backups

- Each placement is a private paragraph with a content hash, size, file type, safe filename and optional caption. The binary original lives in the account's IndexedDB fileParts table. Each distinct file is stored once per account. The app verifies size, signature and SHA-256 before displaying, downloading or backing it up.
- The existing owner-only Notes function carries the bytes in deterministic, hidden `file1-` records. The versioned template envelope is reserved for transport. Keep these records during history maintenance. Chunks are 6 KiB so a 100-record response of file chunks stays under 1 MB. Retries reuse the same IDs. Client text operations have priority between file batches. Loading or saving an attachment never uses a student-facing URL.
- **Notes settings → Export complete ZIP** includes dated Markdown, Pages, relative links, the JSON history and an Attachments directory containing originals, including earlier revisions and removed placements. If an original is missing or damaged, export stops. Finish syncing or restore a verified backup first.
- **Restore Notes ZIP or JSON** merges a LIF backup into the current notebook. Choose the ZIP on a fresh device. A legacy JSON restore requires any referenced files to exist locally. Restore checks required files before committing changes, skips existing identical records and rejects conflicting history. Limits are 300 MB for the ZIP, 220 MB of originals, 50 MB of JSON and 100,000 history entries. A Capacities export requires a separate import step.
- Run `npx vitest run src/test/notes-attachments.test.tsx` for synthetic coverage of selection, drop, paste, viewer controls, owner access, interrupted sync, account isolation, deduplication, offline upgrades, tampered backups and restoration.

## Previewing an export from Capacities

1. In **Notes → Notes settings → Preview Capacities export**, choose the original Markdown ZIP. The app reads it locally. Closing the preview discards the selection. Scanning, previewing files and reviewing items do not upload them or add them to Notes.
2. Filter by folder or search by title, date, tag, collection or filename. Select an item's title to read it and its checkbox to include it. Start with a few familiar notes. Check **What carries over** for excluded items. The group selector covers matching rows across all result pages. Existing dates and same-title Pages require individual selection.
3. Choose **Review selection** to check the list, file sizes and warnings. **Import into private Notes** saves the selected records and their verified originals together on this device. Leave Notes open until the status says **Saved**. Each batch enters private sync history. You can export a complete ZIP before importing.
4. To continue, open the ZIP again. LIF checks the source path and a revision fingerprint in the private journal, including after backup restoration. Matching paths are skipped, even when the original was edited or deleted. Changed sources are flagged. Renaming a source file or its containing folder can give it a new identity. Review those items individually.

| Export | Destination |
| --- | --- |
| Pages, Songs, Recipes, Writings and other objects | Private Pages with a single Type, tags and all collections listed in the Markdown metadata. Existing label names are reused. Undated objects sort below dated Pages. |
| Daily Notes | Writing appends to the calendar date from the filename. A second file for the same date can be selected separately. Empty days are skipped. Historical blocks never create Planning tasks. New paragraphs retain normal #Todo behavior. |
| Image and PDF originals | Inline attachments wherever referenced. Selecting the file's own record also creates a standalone Page. Reused bytes are stored once. |
| External media and saved websites | Ordinary links. The importer makes no remote fetches. |
| Internal references | Readable labels, or a web address when the target is a saved web link. No backlinks. |
| Explicit templates | Compatible text templates with available slash names. Unsupported ones become Pages. Ordinary Pages can be saved as templates after import. |
| Audio, generic Files and CSV indexes | Excluded. File references can remain as text. |

The importer accepts the flat metadata and folder layout of Capacities Markdown exports. Limits include a 500 MB ZIP, 5,000 Markdown records, 6 MB per Markdown file, 35 MB total writing and the existing Notes backup and per-file limits. Original filenames and any imported text stay out of application source and deployment artifacts. Tests in `src/test/notes-capacities.test.tsx` use synthetic ZIPs.

## Storage and recovery

`brainstorming/private_note_operations` stores immutable, idempotently appended operations. A monotonically ordered stamp merges field patches; conflicting block text is retained as an earlier version with a recovery action. Deletion markers survive stale devices. Blocks have an assigned Shanghai calendar date separate from creation time; there are no day documents to create merely by navigating.

IndexedDB is scoped to the signed-in account. Every typing change writes a durable local draft; idle sync folds drafts into history operations, then uploads pending operations and pulls paginated changes. Drafts survive reload and failed sync. The app never sends note text to AI providers. Local device storage is not encrypted. The visible save status distinguishes local persistence from successful cloud sync.

Templates are copied into independent blocks. Future template edits do not modify past notes.

## Planning compatibility

Existing task lines and completion flags are retained. Versioned metadata (`todoIds`, `todoLinks`, `cardLinks`) gives tasks stable IDs and source references. Linked completion and placement are owned by the Notes task entity; the board contains a presentation copy for PDF/Markdown/JSON exports. Linked text is edited at its source. Card moves, reorder, and archives preserve references. An occupied card requires unlinking before merging text. The iframe bridge checks origin/source, and the host permits Notes actions only for the enabled account.

Local task changes are queued in an account-scoped outbox until the Notes store confirms persistence. Applying remote board snapshots does not emit false user task changes. Unlinking retains both copies; deleting a source never deletes Planning content. Deleted boards leave source tasks pending for an explicit replacement board. Refresh archives completed linked tasks; unchecking a source reopens it.

## Deployment and verification

Run `node --env-file=$HOME/.config/learningisfun/appwrite.env scripts/setup-private-notes.mjs` to provision and deploy the private backend. The script verifies the existing account identity and private collection/function permissions. No secrets are committed or logged.

Run `scripts/verify-private-notes.mjs` with the same environment for live owner access, synthetic-account denial, anonymous denial, idempotent writes and direct database denial. It removes all synthetic records, sessions and the disposable account afterward.

Focused tests: notes-memories, notes-text-copy, private-notes, notes-store, notes-planning, planning-editor, planning-sync, planning-server, dangerous-writing, writing-feedback-page. Run TypeScript and the production build, then the existing master-branch Pages workflow.

Initial templates: editable `/Daily` with Priorities, Schedule, Notes and Reflection headings. David's second template can be added in Settings; its exact text has not been supplied. Capacities imports are optional and run separately from template setup.

Verification: the full 255-file Vitest suite and downstream Node checks pass, and the production build passes. Browser checks cover typing, linked completion, tag results, search expanding saved writing, template insertion, empty dates, and 390px/1360px layouts. Pricing fixtures now use a fixed verification date, with an explicit expired-price rejection test; production pricing limits remain unchanged.

The Notes screen uses one centered, left-aligned writing column. The compact header keeps Day/Pages/Tags, search, previous/Today/next and a calendar icon; the calendar opens only on request and closes on date selection, Escape or an outside click. A small Add Templates menu inserts saved templates or opens template management, alongside the slash-command hint. Block actions live behind a gutter handle, task checkboxes remain visible, and saved writing collapses to its title. Text areas grow with their contents and have no editing border, resize grip, focus ring or shaded block background. Inactive text highlights hashtags inline, without repeating tag chips beneath each block.

Linked Planning tasks display a two-line preview with an ellipsis and a compact source arrow after the text. Full text stays in the task/source record and exports; unlinking is available in the source note's block menu. New links insert before the checklist's trailing empty entry. Notes shows a single trailing insertion point (including notebooks with older saved empty tails), and only an entirely empty day shows the Start writing hint. Enter continues into the next paragraph, arrow keys cross paragraph boundaries, and Backspace removes empty paragraphs or joins ordinary paragraphs. Nonempty linked tasks and saved writing retain their boundaries so their source identities remain intact.
