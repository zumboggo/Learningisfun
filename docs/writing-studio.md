# Writing Studio

Open Writing → Writing Studio or the shortcut in an active class. New assignment publishes a title and instructions to one class. Target length and due date are reminders. The teacher can edit the assignment and switch pasting or Faithful Translation off for future use. The student chooses an assignment and writes directly below the instructions.

## Visibility

Each assignment draft starts shared with the owning teacher. Before writing, students see the setting and can select Turn off sharing → Make private. A connection is needed to confirm a change. Private work still saves to the student's account. The teacher sees the same “No shared draft” line as for an unopened assignment. Re-enabling sharing exposes the current versions and retained history, including edits made while private. Access is checked on every teacher request. Already viewed material cannot be recalled. The teacher reader rechecks when focused, on refresh and every 45 seconds while open.

Standalone Faithful Translation retains its existing private default. No previous work is published. Personal notes, Dangerous Writing, other websites and clipboard contents outside the assignment are outside the recorder's scope.

## Reviewing writing

Students can use My history. Teachers open a shared draft in the class list. Choose the original or revised English, play at 1–20×, shorten pauses, step between edits, inspect deletions, compare earlier text with the latest version or jump to the largest paste. The dashboard counts whitespace-separated words, so the character count in the editor is more useful for Chinese. Active time sums positive gaps of at most one minute between recorded student edits. Replacements include corrections from keyboards and input methods.

Treat the record as context for a conversation. The browser captures changes to the text and labels paste and drop events when available. Typing from notes, dictation, composition input, browser tools and missing events can complicate interpretation. The record cannot establish authorship, verify sources, prove AI use or rule it out. The app gives no suspicion score.

## Translation and Canvas

Translate to English uses the existing class owner's AI billing and Faithful Translation instructions. Each request requires a student click and confirmation. The limit is 6,000 original characters for translation and 40,000 characters per editable version. The original stays editable. The translated source snapshot and unchanged result are available alongside a separate revised English draft. Translating a changed source again replaces the English working copy after confirmation. Previous changes remain in the retained replay. Disabling translation in an assignment does not control external tools.

The selected version exports locally as a PDF or DOCX with assignment title and student name. PDF paragraphs requiring additional device fonts are rendered as images. Use Word for editable multilingual text. Copy Text copies only the chosen body. Students submit through Canvas. There is no submission, grade or reflection step here.

## Storage and testing

The learning-content function uses server-only teacher_workspace records and the existing transactional workspace guard. Assignments belong to a class. Current drafts belong to a student and assignment. Reversible edit batches are stored in daily chunks. Server reads hide history older than 180 days by UTC day and the scheduled cleanup removes expired chunks in bounded batches. Current versions and cumulative counts remain, independently of replay expiration.

The account-scoped device cache stores the open draft and outstanding edits. Uploads are serialized with sequence checks and batch IDs. On interruptions reopen the assignment in the same browser to retry. Divergent copies pause uploads until the student chooses which text to keep. Replay requires a connection.

Run npm test and npm run build. Deploy learning-content with scripts/deploy-episode-backend.mjs, then run node scripts/smoke-writing-studio.mjs --run using the existing private Appwrite setup before pushing master. The smoke test uses temporary accounts, cleans up its own fixtures, and does not request a paid translation.
