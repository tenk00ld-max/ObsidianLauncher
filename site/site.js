'use strict';
const G = [['yw1', 'Yo-kai Watch', '1', 48], ['yw2', 'Yo-kai Watch 2', '2', 14], ['blasters', 'Yo-kai Watch Blasters', 'B', 350], ['yw3', 'Yo-kai Watch 3', '3', 200], ['busters2', 'Yo-kai Watch Busters 2', 'B2', 165], ['yw4', 'Yo-kai Watch 4++', '4', 275], ['ssa', 'Spyro’s Adventure', 'SA', 265], ['giants', 'Giants', 'G', 28], ['swapforce', 'Swap Force', 'SF', 190], ['trapteam', 'Trap Team', 'TT', 140], ['superchargers', 'SuperChargers', 'SC', 5], ['imaginators', 'Imaginators', 'IM', 310]];
document.getElementById('logo').innerHTML = olLogo(28);
document.getElementById('heroart').innerHTML = shardArt('obsidienne', 178, 1600, 760);
document.getElementById('games').innerHTML = G.map(([id, t, m, h]) => `<figure><div>${shardArt(id, h, 300, 400)}<span>${m}</span></div><figcaption>${t}</figcaption></figure>`).join('');
