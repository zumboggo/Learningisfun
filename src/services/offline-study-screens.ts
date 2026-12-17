type Feature = 'account' | 'demo' | 'reader' | 'episodes';
const base = () => new URL(import.meta.env.BASE_URL, location.origin);
const manifestUrl = () => new URL('study-offline.json', base());
const safeFile = (s: unknown): s is string =>
  typeof s === 'string' && /^assets\/[\w.-]+\.(?:js|css)$/.test(s);
function listedFiles(manifest: Record<string, unknown>, feature: Feature) {
  const list = manifest[feature];
  if (!Array.isArray(list) || !list.length || !list.every(safeFile)) return [];
  const entry = document.querySelector<HTMLScriptElement>(
    'script[type="module"][src]',
  )?.src;
  if (
    entry &&
    (!manifest.entry || new URL(String(manifest.entry), base()).href !== entry)
  )
    return [];
  return list as string[];
}
export async function studyScreensReady(feature: Feature) {
  if (!('caches' in window)) return false;
  const cache = await caches.open('lif-feature-code-v1');
  const index = await cache.match(manifestUrl());
  if (!index) return false;
  const files = listedFiles(await index.json(), feature);
  if (
    !files.length ||
    !(await caches.match(new URL('index.html', base()), {
      ignoreSearch: true,
      ignoreVary: true,
    }))
  )
    return false;
  const checks = await Promise.all(
    files.map((f) =>
      caches.match(new URL(f, base()), {
        ignoreSearch: true,
        ignoreVary: true,
      }),
    ),
  );
  return checks.every(Boolean);
}
export async function prepareStudyScreens(
  demo: boolean,
  signal: AbortSignal,
  feature?: 'reader' | 'episodes',
) {
  if (!import.meta.env.PROD) return;
  if (!('caches' in window) || !('serviceWorker' in navigator))
    throw Error('Offline storage unavailable.');
  await navigator.serviceWorker.ready;
  const cache = await caches.open('lif-feature-code-v1');
  const response = navigator.onLine
    ? await fetch(manifestUrl(), { cache: 'no-cache', signal })
    : await cache.match(manifestUrl());
  if (!response?.ok) throw Error('The offline study screens are missing.');
  const files = listedFiles(
    await response.clone().json(),
    feature || (demo ? 'demo' : 'account'),
  );
  if (!files.length)
    throw Error(
      'Reopen the updated app while connected to prepare these screens.',
    );
  for (const file of files) {
    signal.throwIfAborted();
    const url = new URL(file, base());
    if (await caches.match(url, { ignoreSearch: true, ignoreVary: true }))
      continue;
    const asset = await fetch(url, { signal });
    if (
      !asset.ok ||
      !/(?:javascript|css)/.test(asset.headers.get('content-type') || '')
    )
      throw Error('Study screen unavailable.');
    await cache.put(url, asset);
  }
  await cache.put(manifestUrl(), response);
}
