import type { ReactNode } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { hasChineseWorkspace } from '@/services/personal-workspace';

const stories = [
  { slug: 'today-youre-the-teacher', title: "Today, You’re the Teacher" },
  { slug: 'a-message-from-tomorrow', title: 'A Message from Tomorrow' },
];

export function ChineseWorkspace({ children }: { children?: ReactNode }) {
  const { user, isTeacher } = useAuth();
  if (!isTeacher || !hasChineseWorkspace(user)) return <Navigate to="/dashboard" replace />;
  if (children) return <>{children}</>;
  return <section className="chinese-home">
    <h1>Chinese</h1>
    <a className="chunky-link" href="https://zumboggo.github.io/ChunkyChinese/">Open Chunky Chinese <span aria-hidden="true">↗</span></a>
    <h2>Mandarin flashcards</h2>
    <div><Link className="chunky-link" to="/practice/pronunciation/zh">Practise everyday Mandarin</Link> <Link to="/decks/import">Import a personal deck</Link></div>
    <h2>Mandarin episodes</h2>
    <div className="chinese-stories">{stories.map(story =>
      <Link to={'/chinese/episodes/' + story.slug} key={story.slug}>
        <img alt="" src={import.meta.env.BASE_URL + 'stories/shared/chinese-demos/' + story.slug + '.webp'} />
        <strong>{story.title}</strong>
      </Link>)}</div>
  </section>;
}
