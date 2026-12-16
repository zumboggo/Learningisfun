// @ts-expect-error build-only output policy
import privateEpisodeOutput from './scripts/private-output-policy.mjs';
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'

export default defineConfig({
  base: '/Learningisfun/',
  plugins: [
    react(),
    tailwindcss(),
    privateEpisodeOutput(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['images/knowledge-gym/brain-day.webp'],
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
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['stories/**', 'icons/icon-*.png', 'favicon.svg'],
        navigateFallbackDenylist: [/\/stories\//, /\.pdf$/i],
        runtimeCaching: [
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
