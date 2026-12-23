import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
// Television browsers are often years old, so both the script and the styles are compiled down.
export default defineConfig({ root: 'client', plugins: [react()], build: { outDir: '../dist/client', emptyOutDir: true, target: 'chrome64', cssTarget: 'chrome64', modulePreload: false, assetsInlineLimit: 0 } });
