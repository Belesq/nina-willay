import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Plain Vite serves api/*.js as source files. Never mistake those for serverless responses.
function localReadOnlyApi(server) {
  server.middlewares.use((req, res, next) => {
    const path = req.url.split('?')[0];
    if (!/^\/api\/(status|log|firms|station|yesterday)\/?$/.test(path)) return next();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    const status = path.replace(/\/$/, '') === '/api/status';
    res.statusCode = status ? 200 : 503;
    res.end(JSON.stringify({ ok: status, scope: 'local', serverless: false }));
  });
}

export default defineConfig({
  // Cache the mapping library independently of changes to the bulletin.
  build: {
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'leaflet', test: /node_modules[\\/]leaflet[\\/]/ }] } },
    },
  },
  plugins: [
    react(),
    { name: 'local-api-scope', configureServer: localReadOnlyApi, configurePreviewServer: localReadOnlyApi },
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
      },
    }),
  ],
});
