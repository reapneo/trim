import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './', // works under any GitHub Pages sub-path
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Trim: weight loss', short_name: 'Trim', start_url: '.', scope: '.',
        display: 'standalone', background_color: '#eeeef2', theme_color: '#e65470',
        icons: [192, 512].map((s) => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any maskable' })),
      },
      // everything, animations included, is cached on first visit so it works with no signal
      workbox: { globPatterns: ['**/*.{js,css,html,webp,png,json}'], maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        // the label reader is large, so only people who use it download it, once
        globIgnores: ['**/ocr/**'],
        runtimeCaching: [{ urlPattern: ({ url }) => url.pathname.includes('/ocr/'), handler: 'CacheFirst', options: { cacheName: 'ocr' } }],
      },
    }),
  ],
})
