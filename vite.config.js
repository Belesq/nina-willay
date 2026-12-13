import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // Never inline fonts as data: URLs (the CSP allows font-src 'self' only).
  build: { assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf)$/.test(file) ? false : undefined) },
  plugins: [
    react(),
    // Installable app for low connectivity. Only the app shell and our own static files are precached.
    // Weather (api.open-meteo.com) and map tiles are NOT cached by the service worker: offline, the app shows the
    // last saved alert with its date and time (localStorage), never cached weather presented as live.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script', // registerSW.js file, no inline script (keeps the CSP strict)
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Nina Willay',
        short_name: 'Nina Willay',
        description: 'Experimental community burn early warning for the Sacred Valley, Cusco. Does not guarantee safety.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#faf6f0',
        theme_color: '#2a1f17',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,geojson}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//], // serverless functions are never answered by the service worker
        runtimeCaching: [],
        cleanupOutdatedCaches: true,
        // A new deploy takes over at once (otherwise it waits until every tab is closed and people keep seeing the old version).
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
});
