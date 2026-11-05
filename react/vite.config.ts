import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

const src = (path: string) => fileURLToPath(new URL(`./src/${path}`, import.meta.url));

export default defineConfig({
  base: '/',
  plugins: [react()],
  resolve: {
    alias: {
      '@core': src('core'),
      '@features': src('features'),
      '@services': src('services'),
      '@shared': src('shared'),
      'next/link': src('shared/compat/NextLink.tsx'),
      'next/image': src('shared/compat/NextImage.tsx'),
      'next/navigation': src('shared/compat/NextNavigation.ts')
    }
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    target: 'es2022',
    modulePreload: {
      polyfill: false
    }
  }
});
