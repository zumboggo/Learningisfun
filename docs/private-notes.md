# Private Notes

Notes is enabled only for David's verified Appwrite account (`6a7bc5ea003e7aecc810`). The route is `#/notes`; the Notes function independently checks its `NOTES_OWNER_ID` environment variable on every request. Set `NOTES_ENABLED=false` on the function to disable access. No client can read or write the operations collection directly, including its owner: all access goes through the function.

## Pages

Open [Notes → Pages](https://zumboggo.github.io/Learningisfun/#/notes?view=pages). Day remains the default. Choose **New page**, type a title and press Enter to write. **Organize** opens the single Type selector, collection checkboxes and tag input. Press Enter or Add to commit comma-separated tags. A label can contain spaces. Renaming a Type or Collection updates every Page that refers to its ID. The default Page type is fixed.

Pins appear at the top. Choose a Type or Collection before creating a Page to use it as a starting point. Search covers titles, paragraphs, Type, Collections, page-level tags and inline hashtags. The global Notes search and Tags views include active Pages. Open the status filter for **Archive** or **Trash**. Both are reversible. A duplicate gets independent paragraphs and a new ID. The URL uses only the Page ID and navigation context, so renames leave links intact. There is no classroom publishing path. A Page's #Todo text never schedules a Planning task.

### Persistence and compatibility

Pages share the private Notes owner check, IndexedDB and operation log. Page metadata, label definitions and individual paragraphs are versioned independently. The paragraph identity includes the owning Page ID. Opening a Page never creates a dated block. Page drafts use the existing account-scoped metadata table and are promoted to operations in a single transaction. Disconnecting after a server write can safely retry the same operation ID.

The deployed private function supports a fixed set of record kinds. The Pages codec in `src/features/notes/pages.ts` stores validated JSON deltas inside the existing template text envelope with a dedicated name and ID namespace. The envelope is always hidden from legacy template lists via its deletion flag. This flag is independent of archive, trash and paragraph removal. Never compact these records as discarded templates. Current clients decode them before materializing templates. This keeps earlier clients from exposing new content as dated notes, templates or Planning items. The version 1 JSON backup includes the entire journal, with separate, readable Markdown files under Pages in the ZIP. Archive and Trash have separate subdirectories.

Run `npx vitest run src/test/notes-pages.test.tsx src/test/private-notes.test.ts src/test/notes-store.test.ts` to exercise the editor, disconnection, replay, backup validation and compatibility with the existing function. The Capacities archive remains separate from this feature.

## Writing and reading

- Select a paragraph to edit its Markdown. The compact toolbar supports bold, italic, strikeout, heading, bullet, number, checklist and quote. Command or Control with B or I formats a selection. Enter continues lists and an empty list item exits the list. Shift+Enter keeps a line break. Click outside a paragraph to see the result, or choose **Read** for a clean document, including simple pipe tables. Find in this note searches all sections.
- Checkboxes stored as `- [ ]` and `- [x]` belong to the note. Only the existing explicit Daily Note `#Todo` syntax links to Planning. Tap a tag in a preview or open Tags to read complete passages by date. Adjacent tags, punctuation, Chinese text and explicit multiword `#[Family meal]` tags work. Whole-page matches take precedence over duplicate inline matches. The source button returns to the Page or exact paragraph.
- **Add Templates → Save as template** opens an editable snapshot. Checkboxes reset. Saved writing entries and Page references stay out of the template. The same command is in Page actions. Insert from the menu or type a slash command and press Enter. Earlier notes do not change when a template changes.
- **Block options → Turn into Page** opens a title dialog. Conversion leaves a link at the source unless Keep the original paragraph is checked. Linked Planning tasks and saved writing always use Copy to Page. The Page header, copied paragraphs and optional source replacement are committed in one local transaction.
- Large pastes are stored in sections of up to 8,000 UTF-16 units, with surrogate pairs kept intact. A continuation is a storage boundary inside a single paragraph. Continuation IDs start with `cont1-` in Pages or `continued-` in Daily Notes. The editor renders up to 20 blocks at once. Document sections are navigable from the top and, for longer views, the bottom. A long paste into a Planning task or a saved writing entry must go into a separate paragraph.

The tests in `src/test/notes-writing.test.tsx` use synthetic documents. No personal export is bundled.

## Storage and recovery

`brainstorming/private_note_operations` stores immutable, idempotently appended operations. A monotonically ordered stamp merges field patches; conflicting block text is retained as an earlier version with a recovery action. Deletion markers survive stale devices. Blocks have an assigned Shanghai calendar date separate from creation time; there are no day documents to create merely by navigating.

IndexedDB is scoped to the signed-in account. Every typing change writes a durable local draft; idle sync folds drafts into history operations, then uploads pending operations and pulls paginated changes. Drafts survive reload and failed sync. The app never sends note text to AI providers. Local device storage is not encrypted. The visible save status distinguishes local persistence from successful cloud sync.

The ZIP export contains Markdown by date and `notes-backup.json`. Restore validates the backup and adds missing operation IDs transactionally, retaining existing notes. Templates are copied into independent blocks; future template edits do not modify past notes.

## Planning compatibility

Existing task lines and completion flags are retained. Versioned metadata (`todoIds`, `todoLinks`, `cardLinks`) gives tasks stable IDs and source references. Linked completion and placement are owned by the Notes task entity; the board contains a presentation copy for PDF/Markdown/JSON exports. Linked text is edited at its source. Card moves, reorder, and archives preserve references. An occupied card requires unlinking before merging text. The iframe bridge checks origin/source, and the host permits Notes actions only for the enabled account.

Local task changes are queued in an account-scoped outbox until the Notes store confirms persistence. Applying remote board snapshots does not emit false user task changes. Unlinking retains both copies; deleting a source never deletes Planning content. Deleted boards leave source tasks pending for an explicit replacement board. Refresh archives completed linked tasks; unchecking a source reopens it.

## Deployment and verification

Run `node --env-file=$HOME/.config/learningisfun/appwrite.env scripts/setup-private-notes.mjs` to provision and deploy the private backend. The script verifies the existing account identity and private collection/function permissions. No secrets are committed or logged.

Run `scripts/verify-private-notes.mjs` with the same environment for live owner access, synthetic-account denial, anonymous denial, idempotent writes and direct database denial. It removes all synthetic records, sessions and the disposable account afterward.

Focused tests: private-notes, notes-store, notes-planning, planning-editor, planning-sync, planning-server, dangerous-writing, writing-feedback-page. Run TypeScript and the production build, then the existing master-branch Pages workflow.

Initial templates: editable `/Daily` with Priorities, Schedule, Notes and Reflection headings. David's second template can be added in Settings; its exact text has not been supplied. Existing Capacities content is not imported.

Verification: the full 255-file Vitest suite and downstream Node checks pass, and the production build passes. Browser checks cover typing, linked completion, tag results, search expanding saved writing, template insertion, empty dates, and 390px/1360px layouts. Pricing fixtures now use a fixed verification date, with an explicit expired-price rejection test; production pricing limits remain unchanged.

The Notes screen uses one centered, left-aligned writing column. The compact header keeps Day/Pages/Tags, search, previous/Today/next and a calendar icon; the calendar opens only on request and closes on date selection, Escape or an outside click. A small Add Templates menu inserts saved templates or opens template management, alongside the slash-command hint. Block actions live behind a gutter handle, task checkboxes remain visible, and saved writing collapses to its title. Text areas grow with their contents and have no editing border, resize grip, focus ring or shaded block background. Inactive text highlights hashtags inline, without repeating tag chips beneath each block.

Linked Planning tasks display a two-line preview with an ellipsis and a compact source arrow after the text. Full text stays in the task/source record and exports; unlinking is available in the source note's block menu. New links insert before the checklist's trailing empty entry. Notes shows a single trailing insertion point (including notebooks with older saved empty tails), and only an entirely empty day shows the Start writing hint. Enter continues into the next paragraph, arrow keys cross paragraph boundaries, and Backspace removes empty paragraphs or joins ordinary paragraphs. Nonempty linked tasks and saved writing retain their boundaries so their source identities remain intact.
