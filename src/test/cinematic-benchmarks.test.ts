import {readFile} from 'node:fs/promises';
import {expect,it} from 'vitest';
import {compileStory,advanceStory,initialStoryState,settleStory,type StoryPackage} from '../../functions/learning-content/src/story-engine.js';
import {actingAt} from '../../functions/learning-content/src/facial-performance.js';
import {directPerformance,reviewEpisode} from '../components/animated/episode-director';
import {loadExcusePackage} from '../components/animated/perfect-excuse.mjs';
import {makeRehearsal} from '../components/animated/performance-rehearsal';

const io={readText:(p:string)=>readFile('public/'+p,'utf8'),readJson:async(p:string)=>JSON.parse(await readFile('public/'+p,'utf8')),imageUrl:(p:string)=>p};
function route(pack:StoryPackage,choice:number){
  const {story,errors}=compileStory(pack.script,pack.assets);
  expect(errors).toEqual([]);
  let state=settleStory(story,initialStoryState(story,23));
  const beats=[];
  while(!state.ended){
    const node=story.nodes[state.cursor];
    beats.push({type:node.type,text:node.text,actor:node.actor,options:node.options?.map((o:any)=>[o.id,o.text])});
    state=advanceStory(story,state,node.type==='choice'?node.options[choice].id:null);
  }
  return {beats,state};
}
it('preserves both reader routes of the archived Supporting Documents player exactly',async()=>{
  const html=await io.readText('stories/animated/perfect-excuse/phase-2.html');
  const frozen=JSON.parse(html.match(/<script type="application\/json" id="episode">([\s\S]*?)<\/script>/)![1]);
  const pack=await loadExcusePackage(io);
  for(const choice of [0,1]){
    expect(route(pack,choice).beats).toEqual(route(frozen,choice).beats);
    expect(route(pack,choice).state.stage.objects?.notebook.holder).toBe('Mei');
  }
});
it('preserves one owner and one written payoff across both Emergency branches',async()=>{
  const pack=await loadExcusePackage(io,'the-emergency');
  for(const choice of [0,1]){
    const {state,beats}=route(pack,choice);
    expect(state.stage.objects?.pencil.holder).toBe('Kevin');
    expect(state.stage.objects?.notebook.inscription).toBe('Buy a pencil.');
    expect(beats.at(-1)?.text).toBe('Buy a pencil.');
  }
  const shots=reviewEpisode(pack).frames;
  const offer=shots.find(f=>f.state.cues?.some(c=>c.action==='offer'))!;
  expect(offer.state.stage.objects?.pencil.holder).toBe('Mei');
  expect(offer.state.stage.objects?.pencil.offeredTo).toBe('Kevin');
  for(const f of shots){
    const markers=actingAt(pack.script.split('\n'),f.current);
    for(const id of Object.keys(markers))expect(f.state.stage.actors[id]).toBeDefined();
  }
});
it('emits an inspectable dramatic performance and refuses an unreachable insertion',async()=>{
  const pack=await loadExcusePackage(io,'the-emergency'),room=pack.assets.backgrounds.library;
  const rehearsal=makeRehearsal(room,pack.assets.characters,'Mei','Kevin','exchange','two','normal','pencil');
  const frame=reviewEpisode(rehearsal.pack).frames[0];
  const {script}=directPerformance(rehearsal.pack,frame,'Mei','Kevin','impress');
  expect(script).toContain('# acting Mei embarrassed-pride');
  expect(script).toContain('# acting Kevin polite-disbelief subtle');
  expect(script).not.toContain('# gesture count-on-fingers');
  const distant={...rehearsal.pack,script:rehearsal.pack.script.replace('at rehearsal_b','at aisle')};
  expect(()=>directPerformance(distant,reviewEpisode(distant).frames[0],'Mei','Kevin','object:pencil:offer')).toThrow(/closer/);
});
