import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  envDir: '..',
  plugins: [vue(), tailwindcss()],
  server: { host: '127.0.0.1', port: 5174 },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
});
