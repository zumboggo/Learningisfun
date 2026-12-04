import {useState} from 'react';
import {DangerousWriting} from '@/components/writing/DangerousWriting';
import {FaithfulTranslation} from '@/components/writing/FaithfulTranslation';
export function WritingPage(){
  const [translationOpened,setTranslationOpened]=useState(false);
  const [tab,setTab]=useState<'practice'|'translation'>('practice');
  return <main className="mx-auto max-w-5xl space-y-4 p-4"><h1 className="text-2xl font-bold">Writing</h1>
    <nav aria-label="Writing tools" className="flex flex-wrap gap-2">{([['practice','Dangerous Writing'],['translation','Faithful Translation']] as const).map(([id,label])=><button key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);if(id==='translation')setTranslationOpened(true);}} className={`rounded-lg px-4 py-3 font-medium ${tab===id?'bg-teal-800 text-white':'bg-gray-100 text-gray-700'}`}>{label}</button>)}</nav>
    <div hidden={tab!=='practice'}><DangerousWriting/></div><div hidden={tab!=='translation'}>{translationOpened&&<FaithfulTranslation/>}</div>
  </main>;
}
