import react from '@vitejs/plugin-react';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { defineConfig, type Plugin } from 'vite';
/** Puts the on-device face finder next to the game, so phones never ask another company's server for it. */
const face: Plugin = { name: 'face-files', apply: 'build', closeBundle() {
  const out = 'dist/client/face', from = 'node_modules/@mediapipe/tasks-vision/wasm'; mkdirSync(out, { recursive: true });
  for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm', 'vision_wasm_nosimd_internal.js', 'vision_wasm_nosimd_internal.wasm']) copyFileSync(`${from}/${f}`, `${out}/${f}`);
  for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm', 'vision_wasm_nosimd_internal.js', 'vision_wasm_nosimd_internal.wasm', 'face_landmarker.task']) { const b = readFileSync(`${out}/${f}`); writeFileSync(`${out}/${f}.gz`, gzipSync(b, { level: 9 })); writeFileSync(`${out}/${f}.br`, brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } })); }
} };
// Television browsers are often years old, so both the script and the styles are compiled down.
export default defineConfig({ root: 'client', plugins: [react(), face], build: { outDir: '../dist/client', emptyOutDir: true, target: 'chrome64', cssTarget: 'chrome64', modulePreload: false, assetsInlineLimit: 0 } });
