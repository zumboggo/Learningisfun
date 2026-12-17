# Private Notes

Notes is enabled only for David's verified Appwrite account (`6a7bc5ea003e7aecc810`). The route is `#/notes`; the Notes function independently checks its `NOTES_OWNER_ID` environment variable on every request. Set `NOTES_ENABLED=false` on the function to disable access. No client can read or write the operations collection directly, including its owner: all access goes through the function.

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

Initial templates: editable `/Daily` with Priorities, Schedule, Notes and Reflection headings. David's second template can be added in Settings; its exact text has not been supplied. The [Capacities preview and Pages plan](notes-capacities.md) explains how to inspect an export locally. The preview does not import content.

Verification: the full 255-file Vitest suite and downstream Node checks pass, and the production build passes. Browser checks cover typing, linked completion, tag results, search expanding saved writing, template insertion, empty dates, and 390px/1360px layouts. Pricing fixtures now use a fixed verification date, with an explicit expired-price rejection test; production pricing limits remain unchanged.

The Notes screen uses one centered, left-aligned writing column. The compact header keeps Day/Tags, search, previous/Today/next and a calendar icon; the calendar opens only on request and closes on date selection, Escape or an outside click. A small Add Templates menu inserts saved templates or opens template management, alongside the slash-command hint. Block actions live behind a gutter handle, task checkboxes remain visible, and saved writing collapses to its title. Text areas grow with their contents and have no editing border, resize grip, focus ring or shaded block background. Inactive text highlights hashtags inline, without repeating tag chips beneath each block.

Linked Planning tasks display a two-line preview with an ellipsis and a compact source arrow after the text. Full text stays in the task/source record and exports; unlinking is available in the source note's block menu. New links insert before the checklist's trailing empty entry. Notes shows a single trailing insertion point (including notebooks with older saved empty tails), and only an entirely empty day shows the Start writing hint. Enter continues into the next paragraph, arrow keys cross paragraph boundaries, and Backspace removes empty paragraphs or joins ordinary paragraphs. Nonempty linked tasks and saved writing retain their boundaries so their source identities remain intact.
