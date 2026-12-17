// Desenha os blocos do chão fora da thread principal.
// Recebe {img, trees} uma vez; depois, um pedido por bloco. Devolve {k, lod, b} ou {k, lod, err}.
import { CH, CHP, renderChunk } from './draw.js';

let img = {};
let trees = false;

self.onmessage = (e) => {
  const d = e.data;
  if (d.img) {
    img = d.img;
    trees = d.trees;
    return;
  }
  try {
    const S = Math.round(CHP * d.res);
    const g = new OffscreenCanvas(S, S).getContext('2d', { alpha: false, willReadFrequently: true });
    // ImageBitmap não aceita flipY no envio à placa de vídeo, então já sai invertido
    g.translate(0, S);
    g.scale(1, -1);
    const tget = (x, y) => d.tiles[(y - d.cy * CH) * CH + x - d.cx * CH];
    renderChunk(g, d.cx, d.cy, d.res, { img, trees, tget, L: d.L });
    const b = g.canvas.transferToImageBitmap();
    self.postMessage({ k: d.k, lod: d.lod, b }, [b]);
  } catch (err) {
    self.postMessage({ k: d.k, lod: d.lod, err: String(err) });
  }
};
