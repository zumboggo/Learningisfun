// @ts-expect-error build-only output policy
import privateEpisodeOutput from './scripts/private-output-policy.mjs';
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'
import { readFile } from 'node:fs/promises'

export default defineConfig({
  base: '/Learningisfun/',
  plugins: [
    react(),
    tailwindcss(),
    privateEpisodeOutput(),
    {
      name: 'offline-study-screens',
      enforce: 'post',
      generateBundle(_, bundle) {
        const routes = (names: string[]) => {
          const files = new Set<string>();
          function visit(file: string) {
            if (files.has(file)) return;
            files.add(file);
            const chunk = bundle[file];
            if (chunk?.type !== 'chunk') return;
            for (const css of chunk.viteMetadata?.importedCss ?? []) files.add(css);
            chunk.imports.forEach(visit);
          }
          for (const chunk of Object.values(bundle)) {
            if (chunk.type === 'chunk' && names.includes(chunk.name)) visit(chunk.fileName);
          }
          return [...files].sort();
        };
        const study = ['OfflineStudy','workbox-window.prod.es5','FlashcardReviewPage', 'ListeningPractice', 'StudyPreferences', 'AudioPreferences','AtlasPreviewPage','MyVocabularyPage'];
        this.emitFile({type:'asset',fileName:'study-offline.json',source:JSON.stringify({
          entry:Object.values(bundle).find(chunk=>chunk.type==='chunk' && chunk.isEntry && chunk.name==='index')?.fileName,
          episodes:routes([...study,'IndependentEpisodePage','today-youre-the-teacher','a-message-from-tomorrow','EpisodeWord','ChineseWorkspace','DashboardPage','DecksListPage','class-material-refresh.service']),
          reader:routes([...study,'StoryReaderPage','SentenceReader','ArticleSentenceReader','TextReaderPage','ChineseWorkspace','DecksListPage']),
          demo:routes([...study,'PronunciationDemo']),
          account:routes([...study,'DashboardPage','SourceDeskPage','DecksListPage','ChineseWorkspace','class-material-refresh.service']),
        })});
      },
    },
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/fold-leaf-v1.svg'],
      manifest: {
        name: 'Learning is Fun',
        short_name: 'Learning',
        description: 'Offline-first educational flashcard and reading app',
        theme_color: '#02482a',
        background_color: '#faf8f1',
        display: 'standalone',
        start_url: '/Learningisfun/',
        scope: '/Learningisfun/',
        icons: [
          {
            src: 'icons/fold-leaf-v1-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icons/fold-leaf-v1-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'icons/fold-leaf-maskable-v1-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'icons/fold-leaf-maskable-v1-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        globPatterns: ['index.html', 'manifest.webmanifest', 'icons/fold-leaf*', 'assets/*.js', 'assets/*.css'],
        manifestTransforms: [async entries => {
          const html = await readFile(path.resolve('dist/index.html'), 'utf8');
          return {
            manifest: entries.filter(entry => !entry.url.startsWith('assets/') || html.includes('/Learningisfun/' + entry.url)),
            warnings: [],
          };
        }],
        globIgnores: ['stories/**', 'icons/icon-*.png', 'favicon.svg'],
        navigateFallbackDenylist: [/\/mandarin-field-guide\.html$/,/\/stories\//, /\/resources\//, /\.pdf$/i],
        runtimeCaching: [
          {
            urlPattern: ({sameOrigin, url}) => sameOrigin && [
              '/Learningisfun/resources/ap-lang-exam-texts.html',
              '/Learningisfun/mandarin-field-guide.html',
              '/Learningisfun/images/knowledge-gym/brain-day.webp',
              '/Learningisfun/images/student-hero-illustration.png',
              '/Learningisfun/icons.svg',
            ].includes(url.pathname),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'lif-public-resources-v1', cacheableResponse: { statuses: [200] } },
          },
          {
            urlPattern: ({sameOrigin, url}) => sameOrigin && /^\/Learningisfun\/assets\/[\w.-]+-[\w-]+\.(js|css)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'lif-feature-code-v1', matchOptions: {ignoreVary: true}, cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 400 } },
          },
          {urlPattern:/\/images\/study\/[^/]+\.webp$/,handler:"CacheFirst",options:{cacheName:"study-scenes-v1",expiration:{maxEntries:4}}},
          {
            urlPattern: /\/assets\/pdf\.worker\.min-[^/]+\.mjs$/,
            handler: 'CacheFirst',
            options: { cacheName: 'pdf-import-worker', expiration: { maxEntries: 2 } },
          },

        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
