# Faithful Translation

Writing → Faithful Translation translates student text into English using the existing metered translation provider. Source language defaults to Auto-detect; the input is limited to 6,000 characters. The prompt preserves vocabulary level, repetition, ambiguity, paragraph structure and existing English without deliberately introducing English errors. Translation remains an aid for reviewing ideas, not evidence of independent English proficiency.

Each successful generation saves an immutable original/translation pair privately in `faithful_translations`. Its class is validated against current student membership, and AI usage is billed to that class's owner through the existing allowance system. The optional assignment/title is a label; this tool does not submit a separate assignment or assign a grade.

The collection has no client permissions. Only authenticated server actions can read it. Student libraries are scoped to the current user; teacher libraries require both `shared=true` and that teacher's ID, with current class ownership verified. Only the original writer may share or revoke sharing. Teachers cannot request access to private records. The generic mutation endpoint does not allow this collection. Sharing is explicit and applies to the saved pair, never to subsequent editor changes. Revocation cannot recall a copy already made by the teacher.

Deployment:

- `node --env-file="$HOME/.config/learningisfun/appwrite.env" scripts/setup-faithful-translations.mjs`
- `node scripts/deploy-episode-backend.mjs`
- Publish the frontend through the normal master/GitHub Pages workflow.

Verification:

- `npm test` includes the UI and backend authorization tests.
- `npm run build` checks TypeScript, story artifacts and the production bundle.
- `node --env-file="$HOME/.config/learningisfun/appwrite.env" scripts/smoke-faithful-translations.mjs --run` creates synthetic users, translates four samples, checks sharing/isolation and removes its fixtures. This performs four metered AI calls and retains their billing audit. The live samples exercise English mistakes, Chinese repetition/fragments/flawed reasoning, mixed-language writing, ambiguity and embedded instructions. AI output is nondeterministic; these checks do not guarantee perfect fidelity for all writing.
