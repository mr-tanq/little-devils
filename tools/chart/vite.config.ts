import { resolve } from 'node:path'; import { defineConfig } from 'vite';
export default defineConfig({ root: import.meta.dirname, publicDir: resolve(import.meta.dirname, '../../client/public'), server: { port: 5199, fs: { allow: [resolve(import.meta.dirname, '../..')] } } });
