import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = path.dirname(fileURLToPath(import.meta.url));
const VIRTUAL = 'virtual:mirador-game';
const RESOLVED = '\0' + VIRTUAL;

function miradorGame() {
  return {
    name: 'mirador-game',
    resolveId(id) {
      if (id === VIRTUAL) return RESOLVED;
    },
    load(id) {
      if (id !== RESOLVED) return;
      const orderPath = path.join(root, 'scripts', 'game-parts.json');
      this.addWatchFile(orderPath);
      const parts = JSON.parse(fs.readFileSync(orderPath, 'utf8'));
      const body = parts.map((rel) => {
        const file = path.join(root, 'src', 'game', rel);
        if (!fs.existsSync(file)) throw new Error('Parte do jogo ausente: ' + rel);
        this.addWatchFile(file);
        return fs.readFileSync(file, 'utf8');
      }).join('\n\n');
      const src = (rel) => path.resolve(root, 'src', rel).replace(/\\/g, '/');
      return `
import * as THREE from 'three';
import * as POSTPROCESSING from 'postprocessing';
import { OSMD, BLDD, DEMD, ANIMD, RIGD, M3D, TEXD, GUND } from '${src('data/store.js')}';
import { T, TG, TR, TS, TB, TSA, TW, TP, TPL, TF, CH, CHP, CRES, hash2, groundNoise, offsetLine, renderChunk } from '${src('ground/draw.js')}';
import GroundWorker from '${src('ground/worker.js')}?worker';

${body}

export { boot };
`;
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [miradorGame()],
  server: { port: 5173 },
  optimizeDeps: {
    include: ['three', 'postprocessing'],
  },
  build: {
    target: 'es2019',
    chunkSizeWarningLimit: 6000,
  },
});
