import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/m-lab/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt', // không tự tải lại khi người dùng đang làm bài
      includeAssets: ['bieu-tuong.svg', 'bieu-tuong-180.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webp,gif,cur,wasm,txt}'], maximumFileSizeToCacheInBytes: 10 * 1024 * 1024 },
      manifest: {
        name: 'M-Lab – Phòng thí nghiệm ảo',
        short_name: 'M-Lab',
        description: 'Thiết kế và thử mạch điện, robot ngay trên máy của bạn',
        lang: 'vi',
        start_url: '/m-lab/',
        scope: '/m-lab/',
        display: 'standalone',
        background_color: '#eef2ee',
        theme_color: '#12352f',
        icons: [
          { src: 'bieu-tuong-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'bieu-tuong-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'bieu-tuong-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  worker: { format: 'es' },
  test: { include: ['kiem-thu/*.test.ts'] },
});
