import { defineConfig } from 'vite';
// base relativa: la carpeta dist funciona colgada de cualquier ruta
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 1200 } });
