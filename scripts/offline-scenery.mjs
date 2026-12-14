// A story can return to one illustration with a different arrangement of props.
// Keep one copy per image in HTML. A portable JSON export still has literal URLs.
export function compactScenery(pack){
 const rooms=structuredClone(pack);
 const images=Object.values(rooms.assets.backgrounds).flatMap(room=>[room,...(room.stage?.layers||[])]);
 const counts=new Map();
 for(const {src} of images)counts.set(src,(counts.get(src)||0)+1);
 const shared=[...counts].filter(([,count])=>count>1).map(([src])=>src);
 if(!shared.length)return pack;
 const index=new Map(shared.map((src,i)=>[src,i]));
 for(const image of images)if(index.has(image.src))image.src=index.get(image.src);
 rooms.offlineScenery=shared;
 return rooms;
}
export function expandScenery(pack){
 if(!pack.offlineScenery)return pack;
 for(const room of Object.values(pack.assets.backgrounds)){
  for(const image of [room,...(room.stage?.layers||[])])if(typeof image.src==='number')image.src=pack.offlineScenery[image.src];
 }
 delete pack.offlineScenery;
 return pack;
}
