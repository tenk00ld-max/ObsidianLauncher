'use strict';
const G = [['yw1', 'Yo-kai Watch', '50% 0%'], ['yw2', 'Yo-kai Watch 2', '88% 50%'], ['blasters', 'Yo-kai Watch Blasters', '6% 50%'], ['yw3', 'Yo-kai Watch 3', '3% 50%'], ['busters2', 'Yo-kai Watch Busters 2', '50% 30%'], ['yw4', 'Yo-kai Watch 4++', '50% 30%'], ['ssa', 'Spyro’s Adventure', '50% 50%'], ['giants', 'Giants', '50% 45%'], ['swapforce', 'Swap Force', '50% 42%'], ['trapteam', 'Trap Team', '50% 50%'], ['superchargers', 'SuperChargers', '50% 50%'], ['imaginators', 'Imaginators', '46% 50%']];
document.getElementById('logo').innerHTML = olLogo(28);
document.getElementById('heroart').innerHTML = shardArt('obsidienne', 178, 1600, 760);
document.getElementById('games').innerHTML = G.map(([id, t, h]) => `<figure><div><img src="covers/${id}.webp" alt="" loading="lazy" style="object-position:${h}"></div><figcaption>${t}</figcaption></figure>`).join('');

// Comparaison Switch / PC : la barre est un vrai curseur, utilisable à la souris, au doigt et au clavier.
const cmp = document.getElementById('cmp'), range = cmp.querySelector('input'), zoom = document.getElementById('zoom');
const move = () => { cmp.style.setProperty('--x', `${range.value}%`); range.setAttribute('aria-valuetext', `${range.value} % en version Switch`); };
range.addEventListener('input', move);
document.querySelectorAll('[data-scene]').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('[data-scene]').forEach((o) => o.setAttribute('aria-pressed', o === b));
  cmp.querySelector('.old').src = `compare/${b.dataset.scene}-switch.webp`;
  cmp.querySelector('.new').src = `compare/${b.dataset.scene}-4k.webp`;
  cmp.style.setProperty('--o', b.dataset.focus);
}));
zoom.addEventListener('click', () => { const on = cmp.classList.toggle('zoom'); zoom.setAttribute('aria-pressed', on); });
move();
