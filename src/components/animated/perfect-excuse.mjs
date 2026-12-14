// Both cuts derive from one script, so dialogue, branching and bookmarks share identical beats.
export function comparisonScript(script) {
  return script.split('\n').flatMap(line => {
    if (line.startsWith('show ')) return [line.replace(/ at .+$/, line.startsWith('show Kevin ') ? ' left' : ' right')];
    if (/^(camera|environment|walk|object|orient|look|express|react|rest|# gesture) /.test(line)) return [];
    return [line];
  }).join('\n').replace('scene classroom', 'scene classroom\ncamera wide cut');
}

export async function loadExcusePackage({readText, readJson, imageUrl}) {
  const root = 'stories/animated/';
  const [script, room, kevin, mei] = await Promise.all([
    readText(root+'perfect-excuse/episode.story'),
    readJson(root+'sets/classroom-morning/set.json'),
    readJson(root+'rigs/kevin-cartoon.json'),
    readJson(root+'rigs/mei-cartoon.json'),
  ]);
  room.src = await imageUrl(room.src);
  room.stage.layers = await Promise.all(room.stage.layers.map(async layer => ({...layer, src: await imageUrl(layer.src)})));
  return {
    format: 2, title: 'Supporting Documents', profile: 'standalone', assessmentMode: 'none', quiz: [],
    description: 'Kevin arrives early to rehearse a very short explanation.',
    notice: 'Kevin has arrived early with a diagram of the spill, a timeline and exactly one missing assignment. An original comedy starring Kevin and Mei. Your place is saved on this device when storage is available.',
    script, assets: {backgrounds: {classroom: room}, characters: {Kevin: kevin, Mei: mei}},
  };
}
