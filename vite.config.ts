import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: './',
          name: 'Crown & Steam 1836',
          short_name: 'Crown 1836',
          description:
            '19th-century Victorian grand strategy, market economics, political simulation, and diplomacy game.',
          theme_color: '#1A100B',
          background_color: '#1A100B',
          display: 'standalone',
          orientation: 'landscape',
          start_url: './',
          scope: './',
          lang: 'en',
          dir: 'ltr',
          icons: [
            {
              src: './pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,jpg,jpeg,webp,svg,woff,woff2}'],
          globIgnores: ['**/assets/aistudio/**'],
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          navigateFallback: './index.html',
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          additionalManifestEntries: [
            {url: './src/assets/images/victorian_title_backdrop_1797290476436.jpg', revision: '3'},
            {url: './src/assets/images/event_parliament_debate_1797290477004.jpg', revision: '3'},
            {url: './src/assets/images/event_industrial_revolution_1797290477826.jpg', revision: '3'},
            {url: './src/assets/images/event_diplomatic_congress_1797290479758.jpg', revision: '3'},
            {url: './src/assets/images/ruler_william_iv_1797937314460.jpg', revision: '2'},
            {url: './src/assets/images/ruler_louis_philippe_1797937314736.jpg', revision: '2'},
            {url: './src/assets/images/ruler_friedrich_wilhelm_iii_1797937317946.jpg', revision: '2'},
            {url: './src/assets/images/ruler_ferdinand_i_1797937318002.jpg', revision: '2'},
            {url: './src/assets/images/ruler_nicholas_i_1797937315882.jpg', revision: '2'},
            {url: './src/assets/images/ruler_mahmud_ii_1797937339082.jpg', revision: '2'},
            {url: './src/assets/images/ruler_muhammad_ali_1797937338348.jpg', revision: '2'},
            {url: './src/assets/images/ruler_andrew_jackson_1797937339428.jpg', revision: '2'},
            {url: './src/assets/images/ruler_tokugawa_ienari_1797937340156.jpg', revision: '2'},
          ],
          runtimeCaching: [
            {
              urlPattern: /(?:^|\/)(?:src\/)?assets\/images\/.*\.(?:jpg|jpeg|png|webp)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'game-artwork-cache-v3',
                expiration: {
                  maxEntries: 32,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\.(?:png|jpg|jpeg|webp|svg|ico)$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'game-static-media-v2',
                expiration: {
                  maxEntries: 40,
                  maxAgeSeconds: 60 * 60 * 24 * 180,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so relative URLs like
      // "./src/assets/images/..." still resolve in static zip builds (itch.io),
      // and removes non-game user attachment screenshots (dist/assets/aistudio) to keep build < 20MB.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const distAistudio = path.resolve(distDir, 'assets/aistudio');
          if (fs.existsSync(distAistudio)) {
            fs.rmSync(distAistudio, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
