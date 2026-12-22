'use strict';
const fs = require('fs');
const path = require('path');
const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };

// Succès d'origine des Skylanders, tels que Core of Light et ses jeux les enregistrent.
function realTrophies(game, roots) {
  for (const root of roots) {
    const pics = path.join(root, 'Pictures', game.dir);
    let title = '';
    const items = [];
    for (const line of read(path.join(pics, 'achievements.txt')).split(/\r?\n/)) {
      const f = line.split('\t');
      if (f.length === 2 && f[0] === 'title') { title = f[1].trim(); continue; }
      if (f.length < 6) continue;
      const score = Number(f[1]) || 0;
      items.push({ id: String(Number(f[0])), name: f[3], desc: f[4], score, tier: score >= 50 ? 'or' : score >= 25 ? 'argent' : 'bronze' });
    }
    if (!items.length) continue;
    const got = title && /^[0-9a-z]+$/i.test(title) ? parseUnlocked(read(path.join(root, game.dir, 'achievements', `${title}.toml`))) : {};
    for (const a of items) if (a.id in got) a.date = got[a.id] || 1;
    return items;
  }
  return null;
}
function parseUnlocked(toml) {
  const out = {};
  let cur = null;
  for (const line of toml.split(/\r?\n/)) {
    const h = line.match(/^\[unlocked\.(\d+)\]/);
    if (h) { cur = String(Number(h[1])); out[cur] = 0; continue; }
    if (line.startsWith('[')) { cur = null; continue; }
    const v = cur !== null && line.match(/^\s*filetime\s*=\s*(\d+)/);
    if (v && v[1] !== '0') out[cur] = Number(BigInt(v[1]) / 10000n - 11644473600000n);
  }
  return out;
}

const reached = (rule, g) => Object.entries(rule).every(([k, need]) => (k === 'days' ? (g.days || []).length : g[k] || 0) >= need);

// Met à jour les trophées OL automatiques dans l'état du jeu.
function updateAuto(game, g, now = Date.now()) {
  g.trophies ||= {};
  for (const a of game.trophies || []) if (a.auto && !g.trophies[a.id] && reached(a.auto, g)) g.trophies[a.id] = now;
}

function listFor(game, g, roots) {
  const real = !game.trophies;
  const items = real ? realTrophies(game, roots) || [] : game.trophies.map((a) => ({ id: a.id, name: a.name, desc: a.desc, tier: a.tier, manual: !a.auto, date: (g.trophies || {})[a.id] }));
  const got = items.filter((a) => a.date).length;
  const platinum = items.length > 0 && got === items.length ? Math.max(...items.map((a) => a.date)) : null;
  return { real, items, got, total: items.length, platinum };
}

// Ce qui est nouveau depuis la dernière fois. Au premier passage, on note sans notifier (sauf si « fresh » le demande).
function diffSeen(g, list) {
  if (!list.total) return [];
  const now = [...list.items.filter((a) => a.date).map((a) => a.id), ...(list.platinum ? ['platinum'] : [])];
  const first = !g.seen;
  const before = new Set(g.seen || []);
  g.seen = now;
  if (first && list.real) return [];
  return now.filter((id) => !before.has(id)).map((id) => (id === 'platinum' ? { platinum: true } : list.items.find((a) => a.id === id)));
}
module.exports = { realTrophies, parseUnlocked, updateAuto, listFor, diffSeen };
