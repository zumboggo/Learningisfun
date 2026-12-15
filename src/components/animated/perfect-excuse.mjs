// The two Supporting Documents cuts share every reader step and choice.
export function comparisonScript(script) {
  return script.split('\n').flatMap(line => {
    if (line.startsWith('show ')) return [line.replace(/ at .+$/, line.startsWith('show Kevin ') ? ' left' : ' right')];
    if (/^(camera|environment|walk|object|orient|look|express|react|rest|# gesture|# acting) /.test(line)) return [];
    return [line];
  }).join('\n').replace('scene classroom', 'scene classroom\ncamera wide cut');
}

const root = 'stories/animated/';
const editions = {
  'perfect-excuse': {
    title: 'Supporting Documents', set: 'classroom-morning', background: 'classroom',
    description: 'Kevin arrives early to rehearse a very short explanation.',
    notice: 'Kevin has arrived early with a diagram of the spill, a timeline and exactly one missing assignment. An original comedy starring Kevin and Mei. Your place is saved on this device when storage is available.',
  },
  'the-emergency': {
    title: 'The Emergency', set: 'reading-room', background: 'library',
    description: 'Mei is one sentence from the end of her mystery when Kevin bursts into the library.',
    notice: 'Mei has one sentence left in her book. Kevin has one idea left in his head. Between them there is one pencil.',
  },
};

export async function loadLocation(set, {readJson, imageUrl}) {
  const room = await readJson(root+'sets/'+set+'/set.json');
  return {...room, src: await imageUrl(room.src), stage: {...room.stage,
    layers: await Promise.all(room.stage.layers.map(async layer => ({...layer, src: await imageUrl(layer.src)})))}};
}

export async function loadExcusePackage(io, edition = 'perfect-excuse') {
  if(['after-you','empty-chair','the-interview'].includes(edition))return loadWorldPackage(io,edition);
  const {title, set, background, description, notice} = editions[edition];
  const [script, room, kevin, mei] = await Promise.all([
    io.readText(root+edition+'/episode.story'), loadLocation(set, io),
    io.readJson(root+'rigs/kevin-cartoon.json'), io.readJson(root+'rigs/mei-cartoon.json'),
  ]);
  return {
    format: 2, title, description, notice, profile: 'standalone', assessmentMode: 'none', quiz: [], script,
    assets: {backgrounds: {[background]: room}, characters: {Kevin: kevin, Mei: mei}},
  };
}

export async function loadWorldPackage(io,id){
  const ids=['the-interview','after-you','empty-chair','directing-basic','directing-automatic','directing-refined'];
  if(!ids.includes(id))throw Error('Unknown world episode');
  const pack=await io.readJson('stories/shared/'+(id==='the-interview'?'phase-five':'phase-four')+'/'+id+'.json');
  for(const room of Object.values(pack.assets.backgrounds)){
    for(const art of [room,...(room.stage?.layers||[])]){
      if(art.src.startsWith('data:image/webp;base64,'))continue;
      if(!/^stories\/animated\/sets\/[a-z0-9-]+\/[a-zA-Z0-9_.-]+\.webp$/.test(art.src))throw Error('Invalid episode scenery path');
      art.src=await io.imageUrl(art.src);
    }
  }
  return pack;
}
export function offlineEditionPath(edition){
 if(edition==='the-interview')return 'stories/shared/phase-five/the-interview.html';
 return ['after-you','empty-chair'].includes(edition)?'stories/shared/phase-four/'+edition+'.html':'stories/animated/'+edition+'/offline.html';
}
