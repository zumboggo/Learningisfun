/** Preserve on-demand review code even when the first navigation preceded service-worker control. */
export async function prepareStudyScreens(demo:boolean, signal:AbortSignal, feature?:'reader'|'episodes') {
  if (!import.meta.env.PROD) return;
  if (!('caches' in window) || !('serviceWorker' in navigator)) throw Error('Offline storage unavailable.');
  await navigator.serviceWorker.ready;
  const base=new URL(import.meta.env.BASE_URL,location.origin);
  const indexUrl=new URL('study-offline.json',base);
  const cache=await caches.open('lif-feature-code-v1');
  const response=navigator.onLine ? await fetch(indexUrl,{cache:'no-cache',signal}) : await cache.match(indexUrl);
  if(!response?.ok)throw Error('The offline study screens are missing.');
  const manifest=await response.clone().json();
  const files:unknown=manifest[feature||(demo?'demo':'account')];
  if(!Array.isArray(files)||!files.length)throw Error('No study screens listed.');
  for(const file of files){
    signal.throwIfAborted();
    if(typeof file!=='string'||!/^assets\/[\w.-]+\.(?:js|css)$/.test(file))throw Error('Invalid study screen.');
    const url=new URL(file,base);
    if(await caches.match(url,{ignoreVary:true}))continue;
    const asset=await fetch(url,{signal});
    if(!asset.ok||!/(?:javascript|css)/.test(asset.headers.get('content-type')||''))throw Error('Study screen unavailable.');
    await cache.put(url,asset);
  }
  await cache.put(indexUrl,response);
}
