import {stories as readingSamples} from '@/services/sentence-book';
import type { ReactNode } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { hasChineseWorkspace, SUPER_SUPPORTIVE_DECK_ID } from '@/services/personal-workspace';

const stories = [
  { slug: 'today-youre-the-teacher', title: "Today, You’re the Teacher" },
  { slug: 'a-message-from-tomorrow', title: 'A Message from Tomorrow' },
];

export function ChineseWorkspace({ children }: { children?: ReactNode }) {
  const { user, isTeacher } = useAuth();
  if (!isTeacher || !hasChineseWorkspace(user)) return <Navigate to="/dashboard" replace />;
  let recent='';try{recent=JSON.parse(localStorage.getItem('lif:reader:'+user?.$id+':last')||'null')||'';}catch{/* Storage may be unavailable. */}
  if (children) return <>{children}</>;
  return <section className="chinese-home">
    <h1>Chinese</h1>
    <Link className="chunky-link" to="/vocabulary?classId=4c220cf5-914a-4267-a2bf-495239497ba7">My Vocabulary</Link>
    <h2>Core Vocabulary</h2>
    <Link className="chunky-link" to={'/decks/' + SUPER_SUPPORTIVE_DECK_ID + '/review'}>
      Super Supportive Vocabulary <span aria-hidden="true">→</span>
    </Link>
    <h2>Mandarin flashcards</h2>
    <div><Link className="chunky-link" to="/practice/pronunciation/zh">Practise everyday Mandarin</Link> <Link to="/decks/import">Import a personal deck</Link></div>
    <h2>Optional study collections</h2><div className="chinese-stories">{Object.entries({chengdu:'认识成都 · Discover Chengdu',china:'认识中国 · Discover China',context:'语境中的中文 · Chinese in Context'}).map(([slug,title])=><section key={slug}><strong>{title}</strong><p><Link to={'/decks/atlas45-'+slug+'/review'}>Study with my schedule</Link></p><p><Link to={'/practice/atlas/'+slug}>Explore preview</Link></p></section>)}</div>
    <a href="https://zumboggo.github.io/ChunkyChinese/">Open Chunky Chinese <span aria-hidden="true">↗</span></a>
    <h2>Optional Mandarin readings</h2><div className="chinese-stories">{readingSamples.map(book=><section key={book.id}><Link to={'/texts/reader-'+book.id+'?classId=4c220cf5-914a-4267-a2bf-495239497ba7&view=sentence'} key={book.id}><strong lang="zh-CN">{book.title}</strong><span>{book.subtitle}{book.id===recent?' · Continue reading':''}</span></Link><Link to={'/texts/reader-'+book.id+'?classId=4c220cf5-914a-4267-a2bf-495239497ba7&view=sentence&preview=vocabulary'}>Preview vocabulary</Link></section>)}</div>
    <h2>Mandarin episodes</h2>
    <div className="chinese-stories">{stories.map(story =>
      <Link to={'/chinese/episodes/' + story.slug} key={story.slug}>
        <img alt="" src={import.meta.env.BASE_URL + 'stories/shared/chinese-demos/' + story.slug + '.webp'} />
        <strong>{story.title}</strong>
      </Link>)}</div>
  </section>;
}
