import { applyData } from './store.js';

const FILES = {
  OSMD: 'osm.json',
  BLDD: 'buildings.json',
  DEMD: 'dem.json',
  ANIMD: 'anim.json',
  RIGD: 'rigs.json',
  M3D: 'models.json',
  TEXD: 'textures.json',
  GUND: 'guns.json',
};

export async function loadData() {
  const base = import.meta.env.BASE_URL;
  const entries = await Promise.all(
    Object.entries(FILES).map(async ([key, file]) => {
      const res = await fetch(`${base}data/${file}`);
      if (!res.ok) throw new Error(`Falha ao carregar ${file} (${res.status})`);
      return [key, await res.json()];
    }),
  );
  const data = Object.fromEntries(entries);
  applyData(data);
  return data;
}
