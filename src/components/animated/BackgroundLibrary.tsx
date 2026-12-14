import {useEffect, useRef, useState} from 'react'
import type {StoryPackage} from '../../../functions/learning-content/src/story-engine.js'

const base = import.meta.env.BASE_URL
const flatScenes = [
  {id:'classroom', name:'School classroom'},
  {id:'workshop', name:'Chicago writing workshop'},
  {id:'rift', name:'Magical time rift'},
]
export const locationSets = [
  {id:'classroom-morning', name:'Morning classroom'},
  {id:'reading-room', name:'Library reading room'},
  {id:'library-entrance', name:'Library entrance'},
  {id:'quiet-classroom', name:'Quiet classroom'},
  {id:'village-street', name:'Village market'},
]

async function embedImage(path:string) {
  const response = await fetch(base + path)
  if (!response.ok) throw Error('Could not load the scenery image.')
  const blob = await response.blob()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(Error('Could not read the scenery image.'))
    reader.readAsDataURL(new Blob([blob], {type:'image/webp'}))
  })
}

async function fetchSet(id:string) {
  const response = await fetch(base + 'stories/animated/sets/' + id + '/set.json')
  if (!response.ok) throw Error('Could not load this location set.')
  return response.json()
}

async function loadBackground(id:string) {
  if (!locationSets.some(set => set.id === id)) {
    return {src:await embedImage('stories/animated/backgrounds/manga-v1/' + id + '.webp')}
  }
  const background = await fetchSet(id)
  const images = [background, ...(background.stage.layers || [])]
  await Promise.all(images.map(async image => {
    if (!/^stories\/[\w/-]+\.webp$/.test(image.src)) throw Error('Unexpected image path in location set.')
    image.src = await embedImage(image.src)
  }))
  return background
}

export default function BackgroundLibrary({pack, onChange}:{pack:StoryPackage; onChange:(p:Partial<StoryPackage>)=>void}) {
  const latest = useRef({pack, onChange})
  latest.current = {pack, onChange}
  const [scene, setScene] = useState('classroom')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const isSet = locationSets.some(set => set.id === scene)
  const [preview, setPreview] = useState<{id:string; src:string; marks:string[]}>()
  useEffect(() => {
    if (!isSet) return
    let active=true
    fetchSet(scene).then(bg => {
      if(active) setPreview({id:scene, src:bg.src, marks:Object.keys(bg.stage.marks)})
    }).catch(err=>{if(active)setError(String(err))})
    return ()=>{active=false}
  }, [scene,isSet])
  async function add() {
    setBusy(true)
    setError('')
    try {
      const background = await loadBackground(scene)
      const {assets} = latest.current.pack
      latest.current.onChange({assets:{...assets, backgrounds:{...assets.backgrounds, [scene]:background}}})
    } catch (err) {
      setError(String(err))
    } finally {
      setBusy(false)
    }
  }
  return <details className="my-3 rounded border p-3">
    <summary className="font-semibold cursor-pointer">Illustrated background library</summary>
    <label>Background<select className="block border rounded p-2" aria-label="Illustrated background" value={scene} disabled={busy}
      onChange={e=>{setScene(e.target.value);setError('')}}>
      <optgroup label="Single backgrounds">{flatScenes.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>
      <optgroup label="Layered location sets">{locationSets.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>
    </select></label>
    {!isSet && <img className="my-3 max-h-48 rounded" src={base+'stories/animated/backgrounds/manga-v1/'+scene+'.webp'} alt={flatScenes.find(s=>s.id===scene)?.name}/>}
    {isSet && preview?.id===scene && <>
      <img className="my-3 max-h-48 rounded" src={base+preview.src} alt={locationSets.find(s=>s.id===scene)?.name}/>
      <p>Stage locations · {preview.marks.join(', ')}</p>
    </>}
    <button disabled={busy} onClick={add}>{busy?'Adding scenery…':'Use '+scene+' background in this draft'}</button>
    {error&&<p role="alert">{error}</p>}
    <p className="mt-2 text-sm">Use “scene {scene}” in the script. Adding it replaces that setting in this draft.</p>
  </details>
}
