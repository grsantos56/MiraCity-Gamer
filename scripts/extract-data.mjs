/**
 * Extrai dados, CSS, markup e JS de legacy/Mirador.html (ou ./Mirador.html).
 * Gera public/data/*.json e src/game/** fragmentos concatenados pelo plugin Vite.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const htmlPath = fs.existsSync(path.join(root, 'legacy', 'Mirador.html'))
  ? path.join(root, 'legacy', 'Mirador.html')
  : path.join(root, 'Mirador.html');

if (!fs.existsSync(htmlPath)) {
  console.error('Mirador.html não encontrado em', htmlPath);
  process.exit(1);
}

const html = fs.readFileSync(htmlPath, 'utf8');

const DATA_FILES = {
  OSMD: 'osm.json',
  BLDD: 'buildings.json',
  DEMD: 'dem.json',
  ANIMD: 'anim.json',
  RIGD: 'rigs.json',
  M3D: 'models.json',
  TEXD: 'textures.json',
};

// Apenas seções vizinhas no HTML podem ir para o mesmo arquivo
// (a ordem de concatenação precisa ser a do script original).
const SECTION_FILE = [
  ['UTILIDADES', 'math.js'],
  ['MUNDO', 'world.js'],
  ['MINIMAPA', 'world.js'],
  ['ESTADO', 'state.js'],
  ['FÁBRICAS', 'entities.js'],
  ['PARTÍCULAS', 'entities.js'],
  ['COLISÃO COM O MUNDO', 'collision.js'],
  ['FÍSICA DOS CARROS', 'vehicles.js'],
  ['IA DOS CARROS', 'ai.js'],
  ['IA DOS PEDESTRES', 'ai.js'],
  ['TIROS', 'combat.js'],
  ['DANO', 'combat.js'],
  ['CRIME', 'combat.js'],
  ['POLÍCIA', 'combat.js'],
  ['CAPTURÁVEIS', 'combat.js'],
  ['SPAWN', 'combat.js'],
  ['FÍSICA DOS VEÍCULOS', 'physics.js'],
  ['TEXTURA DO CHÃO', 'render.js'],
  ['MOTOR 3D', 'render.js'],
  ['GRÁFICOS EXTRAS', 'render.js'],
  ['PERSONAGENS ANIMADOS', 'characters.js'],
  ['FÍSICA DAS PESSOAS', 'ragdoll.js'],
  ['HUD', 'hud.js'],
  ['PERSONAGENS', 'missions/npcs.js'],
  ['AJUDANTES', 'missions/helpers.js'],
  ['MISSÕES', 'missions/act1.js'],
  ['MOTOR DE MISSÕES', 'missions/engine.js'],
  ['MARCADORES', 'missions/engine.js'],
  ['LOJA', 'shop.js'],
  ['COLECIONÁVEIS', 'missions/collectibles.js'],
  ['HISTÓRIA', 'missions/cast.js'],
  ['ETAPAS PRONTAS', 'missions/stages.js'],
  ['ATO II', 'missions/act2.js'],
  ['ATO III', 'missions/act3.js'],
  ['ATO IV', 'missions/act4.js'],
  ['ATO V', 'missions/act5.js'],
  ['LINHAS SECUNDÁRIAS', 'missions/side.js'],
  ['TODAS AS MISSÕES', 'missions/registry.js'],
  ['BICOS', 'missions/jobs.js'],
  ['ÁUDIO', 'audio.js'],
  ['CANVAS', 'ui.js'],
  ['UI', 'ui.js'],
  ['ENTRADA', 'input.js'],
  ['JOGADOR', 'player.js'],
  ['LOOP', 'loop.js'],
  ['SAVE', 'save.js'],
  ['INÍCIO DE JOGO', 'boot.js'],
  ['MENUS', 'boot.js'],
  ['TELA DE TÍTULO', 'boot.js'],
  ['AQUECIMENTO', 'boot.js'],
  ['BOOT', 'boot.js'],
];

function mkdirp(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function extractTag(source, tag) {
  const open = source.indexOf(`<${tag}`);
  if (open < 0) return '';
  const start = source.indexOf('>', open) + 1;
  const close = source.lastIndexOf(`</${tag}>`);
  return source.slice(start, close);
}

// --- CSS ---
const css = extractTag(html, 'style').replace(/^\r?\n/, '');
mkdirp(path.join(root, 'src'));
fs.writeFileSync(path.join(root, 'src', 'styles.css'), css.trimStart());
console.log('src/styles.css', css.length, 'chars');

// --- body markup (sem o script do jogo) ---
const bodyFull = extractTag(html, 'body');
const scriptIdx = bodyFull.search(/<script[\s>]/);
const bodyMarkup = (scriptIdx >= 0 ? bodyFull.slice(0, scriptIdx) : bodyFull).trim();

const indexHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>Mirador</title>
<meta name="claude:search" content="Mirador é um jogo de ação em mundo aberto 3D, com câmera em terceira pessoa atrás do personagem, para celular e computador, ambientado nas ruas reais de Mirador, no Maranhão, tiradas do OpenStreetMap. O jogador anda pela cidade, dirige carros, foge da polícia, compra armas e segue uma campanha de cinco atos. Tem casas coloridas, cerrado, o Rio Itapecuru e ciclo de dia e noite.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bungee&family=Rubik:wght@500;700;900&display=swap" rel="stylesheet">
</head>
<body>
${bodyMarkup}
<script type="module" src="/src/main.js"></script>
</body>
</html>
`;
fs.writeFileSync(path.join(root, 'index.html'), indexHtml);
console.log('index.html');

// --- script do jogo ---
const scriptOpen = html.lastIndexOf('<script>');
const scriptClose = html.lastIndexOf('</script>');
const script = html.slice(scriptOpen + '<script>'.length, scriptClose);

const dataDir = path.join(root, 'public', 'data');
mkdirp(dataDir);

const dataLineRe = /^const (OSMD|BLDD|DEMD|ANIMD|RIGD|M3D|TEXD)=/;
const jsLines = [];
for (const line of script.split(/\r?\n/)) {
  const m = line.match(dataLineRe);
  if (!m) {
    jsLines.push(line);
    continue;
  }
  const name = m[1];
  const literal = line.slice(line.indexOf('=') + 1).replace(/;?\s*$/, '');
  let value;
  try {
    value = new Function(`return (${literal})`)();
  } catch (err) {
    console.error('Falha ao avaliar', name, err);
    process.exit(1);
  }
  const out = path.join(dataDir, DATA_FILES[name]);
  fs.writeFileSync(out, JSON.stringify(value));
  const kb = (fs.statSync(out).size / 1024).toFixed(1);
  console.log(`public/data/${DATA_FILES[name]}  ${kb} KB`);
}

const gameJs = jsLines.join('\n')
  .replace(/^\s*boot\(\);\s*$/m, '')
  .replace(/\n{3,}/g, '\n\n');

const sectionRe = /^\/\/ =+\s*(.+?)\s*=+\s*$/gm;
const sections = [];
let match;
const headers = [];
while ((match = sectionRe.exec(gameJs))) {
  headers.push({ title: match[1], index: match.index, end: match.index + match[0].length });
}

const preamble = gameJs.slice(0, headers[0] ? headers[0].index : gameJs.length).trim();
for (let i = 0; i < headers.length; i++) {
  const start = headers[i].index;
  const end = headers[i + 1] ? headers[i + 1].index : gameJs.length;
  sections.push({ title: headers[i].title, code: gameJs.slice(start, end).trim() });
}

function matchKey(title, key) {
  if (title === key) return true;
  if (!title.startsWith(key)) return false;
  const next = title[key.length];
  return !next || /[\s·\-\/(,:]/.test(next);
}

function fileForTitle(title) {
  const hit = SECTION_FILE.find(([key]) => matchKey(title, key));
  if (!hit) {
    console.warn('seção sem mapa:', title);
    return 'boot.js';
  }
  return hit[1];
}

const buckets = new Map();
const PARTS_ORDER = [];
let lastFile = null;

function addChunk(file, code) {
  const stem = file.replace(/\.js$/, '');
  if (lastFile && (lastFile === file || lastFile.startsWith(stem + '-'))) {
    buckets.get(lastFile).push(code);
    return;
  }
  if (buckets.has(file)) {
    let n = 2;
    while (buckets.has(`${stem}-${n}.js`)) n++;
    file = `${stem}-${n}.js`;
  }
  PARTS_ORDER.push(file);
  buckets.set(file, []);
  buckets.get(file).push(code);
  lastFile = file;
}

if (preamble) addChunk('math.js', preamble);
for (const { title, code } of sections) addChunk(fileForTitle(title), code);

const gameDir = path.join(root, 'src', 'game');
mkdirp(path.join(gameDir, 'missions'));

for (const rel of PARTS_ORDER) {
  const chunks = buckets.get(rel);
  const dest = path.join(gameDir, rel);
  mkdirp(path.dirname(dest));
  fs.writeFileSync(dest, chunks.join('\n\n') + '\n');
  console.log('src/game/' + rel, chunks.length, 'bloco(s)');
}

const orderPath = path.join(root, 'scripts', 'game-parts.json');
fs.writeFileSync(orderPath, JSON.stringify(PARTS_ORDER, null, 2));
console.log('ok', htmlPath);
