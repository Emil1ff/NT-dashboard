import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

const src = (path: string) => fileURLToPath(new URL(`./src/${path}`, import.meta.url));

export default defineConfig(({ command, mode, isPreview }) => {
  const { VITE_POS_API_BASE_URL: apiUrl } = loadEnv(mode, process.cwd(), 'VITE_POS_API_BASE_URL');
  const useLocalPosProxy =
    command === 'serve' &&
    !isPreview &&
    /^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?\/?$/.test(apiUrl ?? '');

  return {
    base: '/',
    plugins: [react()],
    define: { POS_DEV_PROXY_ENABLED: JSON.stringify(useLocalPosProxy) },
    server: {
      proxy: useLocalPosProxy
        ? {
            '/api/': {
              target: apiUrl,
              changeOrigin: true,
              bypass: (request) => {
                const remote = request.socket.remoteAddress;
                if (remote !== '127.0.0.1' && remote !== '::1' && remote !== '::ffff:127.0.0.1')
                  return false;
              }
            }
          }
        : undefined
    },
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
  };
});
