'use strict';
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const SKIP = new Set(['cache', 'pictures', 'textures', 'games']);

// [nom dans la sauvegarde, dossier d'origine, dossiers à ignorer]
const sources = (p) => [
  ['yokai-3ds', path.join(p.appData, 'yw2-recomp', 'games'), null],
  ['yokai-watch-4', path.join(p.appData, 'YW4 Recomp', 'save'), null],
  ['skylanders', path.join(p.documents, 'Skylanders'), SKIP],
  ['ol', p.userLibrary, null],
];
const copy = (from, to, skip) => fsp.cp(from, to, { recursive: true, filter: (s) => !skip || !path.relative(from, s).split(path.sep).some((x) => skip.has(x.toLowerCase())) });

async function backup(dir, paths, label = '') {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19) + label;
  const root = path.join(dir, 'OL-Sauvegardes');
  const tmp = path.join(root, `${stamp}.part`);
  await fsp.mkdir(tmp, { recursive: true });
  let n = 0;
  for (const [name, from, skip] of sources(paths)) if (fs.existsSync(from)) { await copy(from, path.join(tmp, name), skip); n++; }
  const dest = path.join(root, stamp);
  await fsp.rename(tmp, dest);
  return { dest, count: n };
}
function list(dir) {
  try { return fs.readdirSync(path.join(dir, 'OL-Sauvegardes')).filter((n) => /^\d{4}-\d\d-\d\dT[\d-]+[a-z-]*$/.test(n)).sort().reverse(); } catch { return []; }
}
// Remet une sauvegarde en place, après avoir gardé une copie de l'état actuel.
async function restore(dir, name, paths) {
  if (!list(dir).includes(name)) throw new Error('Cette sauvegarde n’existe plus.');
  await backup(dir, paths, '-avant-restauration');
  const from = path.join(dir, 'OL-Sauvegardes', name);
  for (const [n, to] of sources(paths)) if (fs.existsSync(path.join(from, n))) await fsp.cp(path.join(from, n), to, { recursive: true, force: true });
}
module.exports = { backup, list, restore };
