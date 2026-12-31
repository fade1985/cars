import { defineConfig } from 'vite';
import { publicar } from './tools/publicar.mjs';
// base relativa: la carpeta dist funciona colgada de cualquier ruta
export default defineConfig({ base: './', plugins: [publicar()], build: { target: 'es2022', chunkSizeWarningLimit: 1200 } });
