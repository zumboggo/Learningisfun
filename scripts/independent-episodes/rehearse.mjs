// Serve the production build with a disposable second edition of one public demo.
import { preview } from 'vite';
import { revisedEpisode, slug } from './revision.mjs';
const { edition, pack } = revisedEpisode(),
  root = '/Learningisfun/stories/shared/chinese-demos/' + slug + '/';
const files = new Map([
  [
    root + 'editions.json',
    { current: edition.edition, releases: ['first', edition.edition] },
  ],
  [root + 'editions/' + edition.edition + '/identity.json', edition],
  ['/Learningisfun/' + edition.packagePath, pack],
]);
const server = await preview({
  preview: { host: '127.0.0.1', port: 4198, strictPort: true },
  plugins: [
    {
      name: 'isolated-episode-revision',
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          const file = files.get((req.url || '').split('?')[0]);
          if (req.method !== 'GET' || !file) return next();
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(file));
        });
      },
    },
  ],
});
server.printUrls();
