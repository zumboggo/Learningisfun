// Assemble the self-contained demonstration from the same approved set, cast and StoryPlayer as the public route.
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {build} from 'vite';
import {compactScenery} from './offline-scenery.mjs';
import {loadExcusePackage, comparisonScript, offlineEditionPath} from '../src/components/animated/perfect-excuse.mjs';
import {validatePackage} from '../functions/learning-content/src/story-engine.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const publicFile = path => resolve(root, 'public', path);
const {values, positionals} = parseArgs({options: {edition: {type:'string',default:'perfect-excuse'}, package: {type: 'boolean'}}, allowPositionals: true});
if (positionals.length > 1 || values.package && !positionals[0]) {
  throw Error('Use export-perfect-excuse.mjs [OUTPUT.html] or --package OUTPUT.json');
}
const edition = values.edition;
if (!['perfect-excuse','the-emergency','after-you','empty-chair','the-interview'].includes(edition)) throw Error('Unknown demo edition');
const output = resolve(positionals[0] ?? resolve(root, 'dist',offlineEditionPath(edition)));
const pack = await loadExcusePackage({
  readText: path => readFile(publicFile(path), 'utf8'),
  readJson: async path => JSON.parse(await readFile(publicFile(path), 'utf8')),
  imageUrl: async path => 'data:image/webp;base64,'+await readFile(publicFile(path), 'base64'),
}, edition);
for (const script of edition === 'perfect-excuse' ? [pack.script, comparisonScript(pack.script)] : [pack.script]) {
  const {errors} = validatePackage({...pack, script});
  if (errors.length) throw Error(JSON.stringify(errors));
}
if (values.package) {
  await writeFile(output, JSON.stringify(pack), {flag: 'wx'});
  console.log('Portable Story 2 package saved to '+output);
} else {
  await writeOfflinePlayer();
}

async function writeOfflinePlayer() {
  const entry = resolve(root, 'src/perfect-excuse-offline-entry.tsx');
  const result = await build({
    root, configFile: false, publicDir: false, logLevel: 'warn',
    resolve: {alias: {'@': resolve(root, 'src')}},
    // Self-contained readers use local progress. Make their bytes independent of
    // the hosting site's public Appwrite configuration, including in Pages CI.
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env.VITE_APPWRITE_ENDPOINT': '""',
      'import.meta.env.VITE_APPWRITE_PROJECT_ID': '""',
      'import.meta.env.VITE_APPWRITE_DATABASE_ID': '""',
    },
    plugins: [{
      name: 'standalone-demo',
      resolveId(id) {if (id === entry) return entry;},
      load(id) {
        if (id !== entry) return;
        return `import {createRoot} from 'react-dom/client';
          import {ExcusePlayer} from './pages/PerfectExcusePage';
          import {expandScenery} from '../scripts/offline-scenery.mjs';
          const pack=expandScenery(JSON.parse(document.getElementById('episode').textContent));
          createRoot(document.getElementById('root')).render(<ExcusePlayer pack={pack} edition={${JSON.stringify(edition)}}/>);`;
      },
    }],
    build: {write: false, minify: true, lib: {entry, formats: ['iife'], name: 'SupportingDocuments'}},
  });
  const files = (Array.isArray(result) ? result[0] : result).output;
  const css = files.filter(f => f.fileName.endsWith('.css')).map(f => f.source).join('\n');
  const js = files.find(f => f.type === 'chunk' && f.isEntry).code;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'">
  <title>${pack.title} · Story 2</title><style>*{box-sizing:border-box}body{margin:0;font:16px system-ui;background:#172b32}button{font:inherit;color:inherit}h1,h2,p{margin:0}.cinema-back{display:none!important}${css}</style></head>
  <body><div id="root"></div><script type="application/json" id="episode">${JSON.stringify(compactScenery(pack)).replaceAll('<', '\\u003c')}</script><script>${js.replace(/<\/script/gi, '<\\/script')}</script></body></html>`;
  await mkdir(dirname(output), {recursive:true});
  await writeFile(output, html);
  console.log('Offline episode saved to '+output+' ('+Buffer.byteLength(html)+' bytes)');
}
