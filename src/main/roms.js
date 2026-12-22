'use strict';
const fs = require('fs/promises');
const path = require('path');
const { TITLES } = require('../shared/games');

// Lit l'en-tête d'une copie 3DS : quel jeu, quelle région, chiffrée ou non.
async function identify3ds(file) {
  const fh = await fs.open(file, 'r');
  try {
    const { size } = await fh.stat();
    const read = async (pos, len) => { const b = Buffer.alloc(len); const { bytesRead } = await fh.read(b, 0, len, pos); return b.subarray(0, bytesRead); };
    let head = await read(0, 0x200);
    if (head.length < 0x200) return { ok: false, error: 'Ce fichier est trop petit pour être un jeu.' };
    if (head.toString('latin1', 0x100, 0x104) === 'NCSD') {
      head = await read(head.readUInt32LE(0x120) * 0x200, 0x200);
      if (head.length < 0x200) return { ok: false, error: 'Cette copie est incomplète. Refais-la avec GodMode9.' };
    }
    if (head.toString('latin1', 0x100, 0x104) !== 'NCCH') return { ok: false, error: 'Ce fichier n’est pas une copie de cartouche 3DS.' };
    const id = head.readBigUInt64LE(0x118).toString(16).padStart(16, '0');
    const known = TITLES[id];
    if (!known) return { ok: false, error: 'C’est bien un jeu 3DS, mais pas un Yo-kai Watch pris en charge.' };
    const [game, version, region, binary] = known;
    if (!(head[0x18f] & 0x04)) return { ok: false, game, error: 'Cette copie est encore chiffrée. Dans GodMode9, choisis « Decrypt file » sur le fichier, puis recopie-le ici.' };
    return { ok: true, game, version, region, binary, size, id };
  } finally { await fh.close(); }
}

// Cherche les copies 3DS dans le dossier « Mes ROM » (et 3 niveaux de sous-dossiers).
async function scan(dir, depth = 3) {
  const found = [];
  let entries;
  try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return found; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory() && depth > 0) found.push(...await scan(p, depth - 1));
    else if (e.isFile() && /\.(3ds|cci|cxi)$/i.test(e.name)) {
      const r = await identify3ds(p).catch(() => null);
      if (r && r.ok) found.push({ file: p, ...r });
    }
  }
  return found;
}
module.exports = { identify3ds, scan };
