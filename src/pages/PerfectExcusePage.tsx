import {useEffect, useMemo, useState, type CSSProperties} from 'react';
import StoryPlayer, {type StoryProgress} from '@/components/animated/StoryPlayer';
import {comparisonScript, loadExcusePackage, offlineEditionPath, type Edition} from '@/components/animated/perfect-excuse.mjs';
import {replayStory, validatePackage, type StoryPackage} from '../../functions/learning-content/src/story-engine.js';
import './perfect-excuse.css';

type Cut = 'staged' | 'plain';


function readBookmark(pack: StoryPackage, saveKey: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey) || 'null') as StoryProgress | null;
    if (!saved || !Array.isArray(saved.steps) || !Array.isArray(saved.quizzes)) return;
    const {story} = validatePackage(pack);
    if (story) replayStory(story, saved.steps, saved.seed);
    return saved;
  } catch { return; }
}

export function ExcusePlayer({pack, downloadUrl, edition = 'perfect-excuse'}: {pack: StoryPackage; downloadUrl?: string; edition?:Edition}) {
  const reference = edition === 'perfect-excuse';
  const saveKey = reference ? 'lif-supporting-documents-v1' : 'lif-'+edition+'-v1';
  const [cut, setCut] = useState<Cut>(() => {
    try {return reference && localStorage.getItem(saveKey+'-cut') === 'plain' ? 'plain' : 'staged';}
    catch {return 'staged';}
  });
  const [pictureOnly, setPictureOnly] = useState(() => {
    try {return localStorage.getItem(saveKey+'-picture-only') === 'true';} catch {return false;}
  });
  function showPictures(value: boolean) {
    setPictureOnly(value);
    try {localStorage.setItem(saveKey+'-picture-only', String(value));} catch { /* Session setting still applies. */ }
  }
  const [session, setSession] = useState(0);
  const [bookmark, setBookmark] = useState(() => readBookmark(pack, saveKey));
  const version = useMemo(() => {
    if (cut === 'staged') return pack;
    const {name, src} = pack.assets.backgrounds.classroom;
    return {...pack, script: comparisonScript(pack.script), assets: {...pack.assets, backgrounds: {classroom: {name, src}}}};
  }, [cut, pack]);
  function save(progress: StoryProgress | undefined) {
    setBookmark(progress);
    try {
      if (progress) localStorage.setItem(saveKey, JSON.stringify(progress));
      else localStorage.removeItem(saveKey);
    } catch { /* The current session still retains progress when storage is unavailable. */ }
  }
  function restart() { save(undefined); setSession(value => value + 1); }
  const [initial, setInitial] = useState(bookmark);
  const switchCut = () => {
    setInitial(bookmark);
    const next = cut === 'staged' ? 'plain' : 'staged';
    try {localStorage.setItem(saveKey+'-cut', next);} catch { /* Use the selection in memory. */ }
    setCut(next);
  };
  const menu = <div className="excuse-menu">
    {reference && <><p>{cut === 'staged' ? 'Watching the directed cut.' : 'Watching the unstaged read-through.'} Both cuts use the same dialogue and choices.</p>
    <button onClick={switchCut}>{cut === 'staged' ? 'Compare unstaged version' : 'Watch directed version'}</button></>}
    <button onClick={() => {setInitial(undefined); restart();}}>Restart from the beginning</button>
    <label><input type="checkbox" checked={pictureOnly} onChange={e=>showPictures(e.target.checked)}/> Picture only during dialogue and narration</label>
    {downloadUrl && <a href={downloadUrl} download={pack.title+'.html'}>Save offline edition</a>}
  </div>;
  return <main className="excuse-demo" data-picture-only={pictureOnly} style={{'--excuse-room': `url("${Object.values(pack.assets.backgrounds)[0].src}")`} as CSSProperties}>
    <StoryPlayer key={cut+session} pack={version} cinema initial={initial} onProgress={save}
      onReplay={() => {setInitial(undefined); restart();}} tools={menu}
      endContent={<aside className="excuse-ending">{menu}</aside>}/>
  </main>;
}

async function readAsset(path: string) {
  const response = await fetch(import.meta.env.BASE_URL + path);
  if (!response.ok) throw Error('The episode could not load. Please reload to try again.');
  return response;
}

export default function PerfectExcusePage({edition = 'perfect-excuse'}:{edition?: Edition}) {
  const [pack, setPack] = useState<StoryPackage>();
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    loadExcusePackage({
      readJson: async path => (await readAsset(path)).json(),
      readText: async path => (await readAsset(path)).text(),
      imageUrl: path => import.meta.env.BASE_URL + path,
    }, edition).then(value => {if (active) setPack(value);}).catch(e => {if (active) setError(String(e));});
    return () => {active = false;};
  }, [edition]);
  if (!pack) return <main className="p-6" role="status">{error || 'Opening episode…'}</main>;
  return <ExcusePlayer key={edition} edition={edition} pack={pack} downloadUrl={import.meta.env.PROD ? import.meta.env.BASE_URL+offlineEditionPath(edition) : undefined}/>;
}
