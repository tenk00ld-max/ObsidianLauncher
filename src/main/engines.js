'use strict';
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const extract = require('extract-zip');
const { ENGINES } = require('../shared/games');

function findExe(dir, name, depth = 2) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return null; }
  const hit = entries.find((e) => e.isFile() && e.name.toLowerCase() === name.toLowerCase());
  if (hit) return path.join(dir, hit.name);
  if (depth > 0) for (const e of entries) if (e.isDirectory()) { const r = findExe(path.join(dir, e.name), name, depth - 1); if (r) return r; }
  return null;
}

async function findAsset(engine, fetchImpl) {
  const re = new RegExp(engine.asset, 'i');
  const get = async (p) => {
    const r = await fetchImpl(`https://api.github.com/repos/${engine.repo}/${p}`, { headers: { Accept: 'application/vnd.github+json' } });
    if (r.status === 403 || r.status === 429) throw new Error('GitHub limite les demandes pour le moment. Réessaie dans une heure.');
    return r.ok ? r.json() : null;
  };
  const latest = await get('releases/latest');
  const releases = latest ? [latest] : [];
  let hit = releases.flatMap((r) => r.assets || []).find((a) => re.test(a.name));
  if (!hit) hit = ((await get('releases?per_page=20')) || []).flatMap((r) => r.assets || []).find((a) => re.test(a.name));
  if (!hit) throw new Error(`Aucune version Windows de ${engine.name} n’est disponible en ce moment.`);
  return hit;
}

// Télécharge la version Windows officielle, vérifie son empreinte, puis la met en place.
async function install(id, root, { fetchImpl = fetch, onProgress = () => {} } = {}) {
  const engine = ENGINES[id];
  const dest = path.join(root, id);
  const asset = await findAsset(engine, fetchImpl);
  await fsp.mkdir(root, { recursive: true });
  const zip = path.join(root, `${id}.zip.part`);
  const tmp = path.join(root, `${id}.new`);
  try {
    const res = await fetchImpl(asset.browser_download_url);
    if (!res.ok || !res.body) throw new Error(`Le téléchargement a échoué (code ${res.status}). Réessaie.`);
    const total = Number(res.headers.get('content-length')) || asset.size || 0;
    const hash = crypto.createHash('sha256');
    const out = await fsp.open(zip, 'w');
    let done = 0;
    try {
      for await (const chunk of res.body) {
        const b = Buffer.from(chunk);
        hash.update(b); await out.writeFile(b); done += b.length;
        onProgress({ done, total });
      }
    } finally { await out.close(); }
    if (asset.digest && asset.digest !== `sha256:${hash.digest('hex')}`) throw new Error('Le fichier reçu est abîmé. Relance l’installation.');
    await fsp.rm(tmp, { recursive: true, force: true });
    await extract(zip, { dir: path.resolve(tmp) });
    if (!findExe(tmp, engine.exe)) throw new Error(`Le téléchargement de ${engine.name} ne contient pas le programme attendu.`);
    await fsp.rm(dest, { recursive: true, force: true });
    await fsp.rename(tmp, dest);
  } finally {
    await fsp.rm(zip, { force: true });
    await fsp.rm(tmp, { recursive: true, force: true });
  }
  return findExe(dest, engine.exe);
}
module.exports = { install, findExe, findAsset };
