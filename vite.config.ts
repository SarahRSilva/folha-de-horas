import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Caminhos relativos: o mesmo build funciona na raiz ou em subpasta (GitHub Pages).
  base: './',
  // PDF e XLSX ficam em arquivos à parte, baixados só na hora de exportar.
  build: { chunkSizeWarningLimit: 1000 },
  test: { environment: 'node' },
});
