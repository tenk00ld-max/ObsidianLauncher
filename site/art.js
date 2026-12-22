'use strict';
// Dessine un éclat d'obsidienne unique par jeu. Aucun visuel officiel n'est utilisé.
(function () {
  const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const seed = (str) => [...str].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
  window.shardArt = (id, hue, w, h) => {
    const r = rng(seed(id)), cx = w * (w > h * 2 ? 0.66 + r() * 0.14 : 0.3 + r() * 0.4), cy = h * (0.25 + r() * 0.25), R = Math.hypot(w, h), n = 13, rings = [0, 0.1, 0.24, 0.46, 1.1];
    const off = r() * 6.28, light = r() * 6.28;
    const pts = rings.map((d, i) => Array.from({ length: n }, (_, k) => { const a = off + ((k + (r() - 0.5) * 0.62) / n) * 6.283, q = i === 0 ? 0 : R * d * (0.8 + r() * 0.4); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; }));
    let out = '';
    const tri = (a, b, c, i) => {
      const mx = (a[0] + b[0] + c[0]) / 3 - cx, my = (a[1] + b[1] + c[1]) / 3 - cy;
      const facing = (Math.cos(Math.atan2(my, mx) - light) + 1) / 2, fall = 1 - i / 5;
      const L = 6 + facing * facing * 44 * fall + r() * 11, C = 24 + facing * 50;
      const f = `hsl(${(hue + (r() - 0.5) * 34 + 360) % 360} ${C.toFixed(0)}% ${L.toFixed(0)}%)`;
      out += `<path d="M${[a, b, c].map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z" fill="${f}" stroke="${f}" stroke-width=".7"/>`;
    };
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n; tri(pts[i][k], pts[i + 1][k], pts[i + 1][j], i); if (i) tri(pts[i][k], pts[i][j], pts[i + 1][j], i); }
    return `<svg class="art" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${out}</svg>`;
  };
  const TIER = { bronze: ['#e0a072', '#8a4f2c', '#4e2a17'], argent: ['#e6ebee', '#9aa6ad', '#525d64'], or: ['#ffe08a', '#d49a2a', '#7a5210'], platine: ['#d8fff1', '#8fb8ff', '#5b4b9c'], off: ['#343b3d', '#23292b', '#181c1e'] };
  // Trophée taillé en facettes.
  window.trophyIcon = (tier, size = 28) => { const [a, b, c] = TIER[tier] || TIER.off; return `<svg class="trophy" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><path fill="${c}" d="M12 9H5l3 11 8 4zM36 9h7l-3 11-8 4z"/><path fill="${a}" d="M12 5h12v14L15 23z"/><path fill="${b}" d="M24 5h12l-3 18-9-4z"/><path fill="${b}" d="M15 23l9-4v14z"/><path fill="${c}" d="M33 23l-9-4v14z"/><path fill="${a}" d="M22 31h2v7h-4z"/><path fill="${c}" d="M24 31h2l2 7h-4z"/><path fill="${b}" d="M14 38h10v6H12z"/><path fill="${c}" d="M24 38h10l2 6H24z"/></svg>`; };
  window.olLogo = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true"><path fill="#33403d" d="M24 2 8 13l6 12z"/><path fill="#c9f2df" d="M24 2l-10 23 12-5z"/><path fill="#6f8f9f" d="M24 2l2 18 14-7z"/><path fill="#1b2322" d="M8 13 5 31l9-6z"/><path fill="#4d5f78" d="M40 13l-14 7 9 12z"/><path fill="#8f7fc0" d="M26 20 14 25l8 21 13-14z"/><path fill="#26302f" d="M14 25 5 31l17 15z"/><path fill="#2c2a40" d="M40 13l-5 19-13 14 20-17z"/></svg>`;
})();
