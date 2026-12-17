import { readFile } from 'node:fs/promises';
import { planMigration, hash } from './model.mjs';

const args = process.argv.slice(2);
let source, destination, scope;
if (args.includes('--fixture'))
  ({ source, destination, scope } = await (
    await import('./synthetic.mjs')
  ).fixture());
else {
  const arg = (name) => {
    const i = args.indexOf(name);
    return i < 0 ? undefined : args[i + 1];
  };
  if (!arg('--destination') || !arg('--destination-owner'))
    throw Error(
      'Use --fixture, or --destination FILE --destination-owner ID [--source FILE --source-owner ID].',
    );
  destination = JSON.parse(await readFile(arg('--destination'), 'utf8'));
  source = arg('--source')
    ? JSON.parse(await readFile(arg('--source'), 'utf8'))
    : null;
  scope = {
    destinationOwner: arg('--destination-owner'),
    sourceOwner: arg('--source-owner'),
  };
}
const { rows, counts, episodes, sourceStatus } = planMigration(
  source,
  destination,
  scope,
);
console.log('Read-only migration preview · ' + sourceStatus);
if (!rows) console.log('Unselected source records and histories: unknown.');
else {
  console.table(counts);
  console.table(
    rows.map((r) => ({
      ...r,
      destination: r.destination
        ? 'lif_' + hash([r.destination]).slice(0, 24)
        : null,
    })),
  );
  console.table(episodes);
}
