import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { db } from '@/db/schema';
import { collectContexts } from '@/services/vocabulary-private';

export default function VocabularyProgress({ owner }: { owner: string }) {
  const summary = useLiveQuery(async () => {
    const account = db;
    if ((await account.app_metadata.get('currentUserId'))?.value !== owner)
      return;
    const { contexts } = await collectContexts(account);
    let connected = 0,
      recent = 0;
    for (const examples of contexts.values()) {
      if (
        examples.some((c) => c.sourceType === 'episode') &&
        examples.some((c) => (c.sourceType || 'reading') === 'reading')
      )
        connected++;
      if (
        examples.some(
          (c) => Date.parse(c.savedAt || '') >= Date.now() - 7 * 86400000,
        )
      )
        recent++;
    }
    return { words: contexts.size, connected, recent };
  }, [owner]);
  return (
    <div>
      <Link to="/vocabulary" className="underline">
        My vocabulary connections
      </Link>
      {summary && summary.words > 0 && (
        <p className="text-sm">
          {summary.words} words with saved examples · {summary.recent} with a
          save this week
          {summary.connected > 0
            ? ' · ' +
              summary.connected +
              ' with both reading and episode examples'
            : ''}
        </p>
      )}
    </div>
  );
}
