import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { openStory } from '@/services/reader-library';
import { isStory, type Book } from '@/services/sentence-book';
import SentenceReader from '@/components/texts/SentenceReader';
export function StoryReading({
  slug,
  owner,
  canSave,
  classId,
  onExit,
}: {
  slug: string;
  owner: string;
  canSave: boolean;
  classId?: string;
  onExit: (p: string) => void;
}) {
  const [book, setBook] = useState<Book | null>(null),
    [error, fail] = useState('');
  useEffect(() => {
    let live = true;
    setBook(null);
    fail('');
    void openStory(slug)
      .then((b) => {
        if (live) setBook(b);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [slug, owner]);
  if (!book)
    return (
      <section>
        <p role="status">{error || 'Opening reading…'}</p>
        {error && <button onClick={() => onExit('')}>Back</button>}
      </section>
    );
  return (
    <SentenceReader
      key={owner + slug}
      book={book}
      owner={owner}
      canSave={canSave}
      classId={classId}
      onExit={onExit}
    />
  );
}
export default function StoryReaderPage() {
  const { slug = '' } = useParams(),
    { user, loading, workshopMode } = useAuth(),
    [closed, exit] = useState(false);
  if (loading) return <p>Opening reading…</p>;
  if (!isStory(slug)) return <p>Reading unavailable.</p>;
  if (closed)
    return (
      <main className="chinese-home">
        <h1>Reading paused</h1>
        <button className="chunky-link" onClick={() => exit(false)}>
          Continue reading
        </button>{' '}
        <Link to={user ? '/decks' : '/'}>{user ? 'Vocabulary' : 'Home'}</Link>
      </main>
    );
  return (
    <StoryReading
      slug={slug}
      owner={user?.$id || ''}
      canSave={
        !!user &&
        ['teacher', 'student', 'admin'].includes(user.role) &&
        !workshopMode
      }
      onExit={() => exit(true)}
    />
  );
}
