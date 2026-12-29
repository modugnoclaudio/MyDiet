/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { pluginSicurezza } from './scripts/csp.ts';

// Su GitHub Pages l'app è servita da https://<utente>.github.io/MyDiet/
const base = process.env.GITHUB_PAGES === 'true' ? '/MyDiet/' : '/';

export default defineConfig({
  base,
  plugins: [
    preact(),
    pluginSicurezza(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      // Il carattere fa parte dell'app: deve esserci anche offline
      workbox: { globPatterns: ['**/*.{js,css,html,woff2}'] },
      manifest: {
        name: 'MyDiet',
        short_name: 'MyDiet',
        description: 'Traccia gli alimenti mangiati durante la giornata e le relative calorie.',
        lang: 'it',
        theme_color: '#13684f',
        background_color: '#13684f',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'scripts/**/*.test.ts'],
  },
});
