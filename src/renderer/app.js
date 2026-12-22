'use strict';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
let S, view = 'library', gameId = null, dlgId = null, progress = {}, msgTimer;

const date = (ms) => new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const dur = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return s < 60 ? 'Pas encore joué' : h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`; };
const size = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(1).replace('.', ',')} Go` : `${Math.round(b / 1e6)} Mo`);
// Cadrage de chaque image : [vignette, bandeau, format large]
const FRAME = { yw1: ['50% 0%', '50% 96%'], yw2: ['88% 50%', '50% 45%', 1], blasters: ['6% 50%', '50% 60%', 1], yw3: ['3% 50%', '50% 30%', 1], busters2: ['50% 30%', '50% 18%'], yw4: ['50% 30%', '50% 20%'], ssa: ['50% 50%', '50% 34%'], giants: ['50% 45%', '50% 42%'], swapforce: ['50% 42%', '50% 36%'], trapteam: ['50% 50%', '50% 45%'], superchargers: ['50% 50%', '50% 50%'], imaginators: ['46% 50%', '50% 60%', 1] };
const src = (g) => esc(g.cover || `covers/${g.id}.webp`);
const frame = (g) => (g.cover ? ['50% 50%', '50% 50%'] : FRAME[g.id]);
const tile = (g) => !g.cover && !g.art ? `${shardArt(g.id, g.hue, 300, 400)}<span class="mark">${esc(g.mark)}</span>` : `<img class="cover" src="${src(g)}" style="object-position:${frame(g)[0]}" alt="">`;
const banner = (g) => !g.cover && !g.art ? `<div class="pic shard">${shardArt(g.id, g.hue, 1320, 410)}</div>` : `<div class="pic ${frame(g)[2] ? 'wide' : ''}"><img class="blur" src="${src(g)}" alt=""><img class="sharp" src="${src(g)}" style="object-position:${frame(g)[1]}" alt=""></div>`;
const LABEL = { install: 'À installer', rom: 'Copie du jeu à ajouter', compiler: 'Compilateur à installer', prepare: 'À préparer', ready: 'Prêt à jouer' };

function say(text, err) { const m = $('#msg'); m.textContent = text; m.className = `on${err ? ' err' : ''}`; clearTimeout(msgTimer); msgTimer = setTimeout(() => { m.className = ''; }, err ? 9000 : 4500); }
async function call(name, ...a) { const r = await ol[name](...a); if (!r.ok) { say(r.error, true); return undefined; } return r.value; }

function mainButton(g) {
  if (S.playing === g.id) return '<button class="btn main" disabled>En cours</button>';
  if (g.busy) return `<button class="btn main" disabled id="prog" data-engine="${g.engine}">Téléchargement</button>`;
  const b = (act, text) => `<button class="btn main" data-act="${act}" data-id="${g.id}">${text}</button>`;
  return { install: b('install', 'Installer'), rom: b('pickRom', 'Choisir mon jeu'), compiler: b('installCompiler', 'Installer le compilateur'), prepare: b('play', 'Préparer le jeu'), ready: b('play', 'Jouer') }[g.status];
}
const hint = (g) => ({
  install: `OL télécharge ${S.engines[g.engine].name} depuis sa page officielle. Le jeu lui-même n’est pas fourni : il te faudra ${g.romLabel}.`,
  rom: `Il manque ${g.romLabel}. Une copie se fait avec GodMode9 sur ta 3DS.`,
  compiler: 'Clockwork a besoin du compilateur gratuit de Microsoft pour transformer le jeu. Une seule fois pour tous les jeux 3DS, environ 7 Go.',
  prepare: { clockwork: 'Clockwork s’ouvre et transforme ton jeu en programme PC. Attends la fin, puis reviens ici.', col: 'Core of Light s’ouvre pour installer le jeu depuis ton disque.', yw4: 'YW4 Recomp s’ouvre et te demande ta copie Switch, puis construit le jeu.' }[g.engine],
  ready: '',
}[g.status]);

function library() {
  const f = [...S.games].sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0))[0];
  const series = [...new Set(S.games.map((g) => g.series))];
  return `<section class="feature">${banner(f)}<div><h1>${esc(f.title)}</h1><p>${f.lastPlayed ? `Dernière partie le ${date(f.lastPlayed)}, ${dur(f.playtime)} de jeu.` : esc(f.tag)}</p><div class="btns">${mainButton(f)}<button class="btn" data-game="${f.id}">Voir la page</button></div></div></section>
  ${series.map((s) => { const l = S.games.filter((g) => g.series === s); return `<div class="row"><h2>${esc(s)}</h2><span>${l.filter((g) => g.status === 'ready').length} sur ${l.length} prêts</span></div><div class="grid">${l.map((g) => `<button class="card ${g.status === 'ready' ? '' : 'missing'}" data-game="${g.id}"><div class="tile">${tile(g)}${g.trophies.platinum ? `<span class="plat">${trophyIcon('platine', 34)}</span>` : ''}</div><b>${esc(g.title)}</b><small>${g.status === 'ready' && g.playtime >= 60 ? dur(g.playtime) : LABEL[g.status]}</small></button>`).join('')}</div>`; }).join('')}`;
}

function trophyList(g, manual) {
  return `<ul class="tro">${g.trophies.items.map((t) => `<li class="${t.date ? '' : 'no'}">${trophyIcon(t.date ? t.tier : 'off', 32)}<div><b>${esc(t.name)}</b><p>${esc(t.desc)}</p></div>${manual && t.manual ? `<button class="chk" data-man="${esc(t.id)}" data-id="${g.id}" data-on="${t.date ? '' : '1'}" aria-label="${t.date ? 'Annuler' : 'Valider'} le trophée ${esc(t.name)}">${t.date ? 'Annuler' : 'Je l’ai fait'}</button>` : t.date ? `<time>${t.date > 1 ? date(t.date) : 'Obtenu'}</time>` : '<span></span>'}</li>`).join('')}</ul>`;
}
function game(g) {
  const T = g.trophies, order = ['install', 'rom', 'compiler', 'prepare', 'ready'], at = order.indexOf(g.status);
  const steps = [[`${S.engines[g.engine].name} téléchargé`, at > 0], ...(g.engine === 'clockwork' ? [['Copie du jeu ajoutée', at > 1], ['Compilateur installé', at > 2]] : []), ['Jeu préparé', at > 3]];
  return `<section class="hero">${banner(g)}<div><h1>${esc(g.title)}</h1><p>${esc(g.tag)}</p></div></section>
  <div class="act">${mainButton(g)}${g.status !== 'install' && g.engine === 'col' && !g.rom && g.status !== 'ready' ? `<button class="btn" data-act="pickRom" data-id="${g.id}">Choisir mon disque</button>` : ''}${g.status === 'ready' || g.engine === 'col' && g.status !== 'install' ? `<button class="btn" data-act="openEngine" data-id="${g.id}">${g.engine === 'col' ? 'Figurines et portail' : 'Options du jeu'}</button>` : ''}${hint(g) ? `<p class="hint">${hint(g)}</p>` : ''}</div>
  <div class="cols"><div><section><p class="lead">${esc(g.desc)}</p></section>
  <section><div class="row"><h2>Trophées</h2><span>${T.total ? `${T.got} sur ${T.total}` : ''}</span></div>
  ${T.total ? `<div class="bar"><i style="width:${(T.got / T.total) * 100}%"></i></div>${trophyList(g, true)}<p class="note">${T.real ? 'Ce sont les vrais succès du jeu, lus en direct.' : 'Ce jeu n’a pas de succès d’origine, alors OL en propose. Le temps de jeu est suivi tout seul, le reste se valide à la main.'}</p>` : '<p class="hint">Les vrais succès du jeu apparaîtront ici dès qu’il sera installé par Core of Light.</p>'}</section></div>
  <aside><section><h2>Le jeu</h2><dl><dt>Sortie d’origine</dt><dd>${g.year}</dd><dt>Console</dt><dd>${esc(g.platform)}</dd><dt>Taille</dt><dd>${g.rom ? `${size(g.rom.size)} (ta copie)` : esc(g.size)}</dd>${g.rom && g.rom.region ? `<dt>Ta version</dt><dd>${esc([g.rom.version, g.rom.region].filter(Boolean).join(', '))}</dd>` : ''}<dt>Temps de jeu</dt><dd>${dur(g.playtime)}</dd>${g.lastPlayed ? `<dt>Dernière partie</dt><dd>${date(g.lastPlayed)}</dd>` : ''}</dl></section>
  ${g.status === 'ready' ? '' : `<section><h2>Installation</h2><ol class="steps">${steps.map(([t, ok]) => `<li class="${ok ? 'ok' : ''}">${esc(t)}</li>`).join('')}</ol></section>`}
  <section><h2>Configuration</h2><table><thead><tr><th></th><th>Minimum</th><th>Recommandé</th></tr></thead><tbody>${Object.keys(g.spec.min).map((k) => `<tr><th>${esc(k)}</th><td>${esc(g.spec.min[k])}</td><td>${esc(g.spec.rec[k])}</td></tr>`).join('')}</tbody></table><p class="note">${esc(g.spec.note)}</p></section>
  <section><h2>Personnaliser</h2><div class="btns"><button class="link" data-act="cover" data-id="${g.id}">Changer l’image</button>${g.cover ? `<button class="link" data-clear="${g.id}">Remettre l’image d’origine</button>` : ''}<button class="link" data-act="open" data-id="${g.engine}">Page de ${esc(S.engines[g.engine].name)}</button></div></section></aside></div>`;
}

function showcase() {
  const won = S.games.filter((g) => g.trophies.platinum).length, tot = S.games.reduce((n, g) => n + g.trophies.got, 0);
  return `<div class="head"><h1>Ma vitrine</h1><p>${won ? `${won} platine${won > 1 ? 's' : ''} et ${tot} trophées.` : tot ? `${tot} trophée${tot > 1 ? 's' : ''} pour l’instant, le premier platine est à prendre.` : 'Elle est vide pour l’instant. Lance un jeu pour gagner ton premier trophée.'} Choisis une coupe pour voir ce qu’elle demande.</p></div>
  ${[...new Set(S.games.map((g) => g.series))].map((s) => `<div class="row"><h2>${esc(s)}</h2></div><div class="shelf">${S.games.filter((g) => g.series === s).map((g) => `<button class="stand ${g.trophies.platinum ? 'won' : ''}" data-cup="${g.id}"><span class="cup">${trophyIcon(g.trophies.platinum ? 'platine' : 'off', 106)}</span><span class="plinth"><b>${esc(g.title.replace(/^Skylanders: /, ''))}</b><small>${g.trophies.platinum ? date(g.trophies.platinum) : g.trophies.total ? `${g.trophies.got} sur ${g.trophies.total}` : 'Pas installé'}</small></span></button>`).join('')}</div>`).join('')}`;
}
function cup(id) {
  dlgId = id;
  const g = S.games.find((x) => x.id === id), T = g.trophies, d = $('#dlg');
  d.innerHTML = `<div class="dh">${banner(g)}${trophyIcon(T.platinum ? 'platine' : 'off', 84)}<div><h2 tabindex="-1" style="outline:0">${esc(g.title)}</h2><p>${T.platinum ? `Platine obtenu le ${date(T.platinum)}` : T.total ? `Encore ${T.total - T.got} trophée${T.total - T.got > 1 ? 's' : ''} avant le platine` : 'Installe le jeu pour voir ses succès.'}</p></div></div><div class="db">${T.total ? trophyList({ ...g, trophies: { ...T, items: [...T.items].sort((a, b) => (a.date || 9e15) - (b.date || 9e15)) } }) : ''}<div class="btns" style="margin-top:20px"><button class="btn" data-game="${id}">Voir la page</button><button class="btn" data-close>Fermer</button></div></div>`;
  if (!d.open) { d.showModal(); d.querySelector('h2').focus(); d.scrollTop = 0; }
}

function settings() {
  const s = S.settings, sw = (k, t) => `<label class="sw"><input type="checkbox" data-set="${k}" ${s[k] ? 'checked' : ''}>${t}</label>`;
  return `<div class="head"><h1>Réglages</h1></div><div class="set">
  <section><h2>Mes ROM</h2><p>Le dossier où tu ranges les copies de tes propres jeux : sur ce PC, un SSD ou un dossier Google Drive synchronisé. OL y reconnaît les Yo-kai Watch 3DS tout seul.</p>${s.romDir ? `<span class="path">${esc(s.romDir)}</span>` : ''}<div class="btns"><button class="btn" data-dir="romDir">${s.romDir ? 'Changer de dossier' : 'Choisir un dossier'}</button>${s.romDir ? '<button class="btn" data-scan>Chercher à nouveau</button>' : ''}<button class="link" data-open="godmode9">Comment copier une cartouche</button></div></section>
  <section><h2>Sauvegardes</h2><p>Tes parties, tes figurines et tes trophées. Mets ce dossier dans ton Google Drive pour continuer sur un autre PC.</p>${s.backupDir ? `<span class="path">${esc(s.backupDir)}</span>${sw('autoBackup', 'Sauvegarder après chaque partie')}` : ''}<div class="btns" style="margin-top:10px"><button class="btn" data-dir="backupDir">${s.backupDir ? 'Changer de dossier' : 'Choisir un dossier'}</button>${s.backupDir ? '<button class="btn" data-backup>Sauvegarder maintenant</button>' : ''}</div>
  ${S.backups.length ? `<div class="btns" style="margin-top:16px"><select id="bk" aria-label="Sauvegarde à restaurer">${S.backups.map((b) => `<option value="${esc(b)}">${esc(b.replace(/T(\d\d)-(\d\d)-\d\d/, ' à $1:$2').replace('-avant-restauration', ', avant restauration'))} (UTC)</option>`).join('')}</select><button class="btn" data-restore>Restaurer</button></div>` : ''}</section>
  <section><h2>Notifications</h2>${sw('sound', 'Jouer un son quand un trophée tombe')}</section>
  <section><h2>À propos</h2><p>ObsidianLauncher ${esc(S.version)}. Projet personnel, sans lien avec Nintendo, Level-5 ou Activision. Aucun jeu n’est fourni. Les jeux tournent grâce à Clockwork, YW4 Recomp et Core of Light.</p></section></div>`;
}

function render(top) {
  const v = $('#view'), y = v.scrollTop;
  v.innerHTML = view === 'game' ? game(S.games.find((g) => g.id === gameId)) : { library, showcase, settings }[view]();
  v.scrollTop = top ? 0 : y;
  document.querySelectorAll('nav button').forEach((b) => (b.dataset.go === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  if ($('#dlg').open && dlgId) cup(dlgId);
  showProgress();
}
function showProgress() { const b = $('#prog'), p = b && progress[b.dataset.engine]; if (p) b.textContent = p.total ? `Téléchargement ${Math.floor((p.done / p.total) * 100)} %` : `Téléchargement ${size(p.done)}`; }

document.addEventListener('click', async (e) => {
  if (e.target === $('#dlg')) return $('#dlg').close();
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.go) { view = d.go; render(true); }
  else if (d.game) { $('#dlg').close(); view = 'game'; gameId = d.game; render(true); $('#view').focus(); }
  else if (d.cup) cup(d.cup);
  else if ('close' in d) $('#dlg').close();
  else if (d.man) await call('manual', d.id, d.man, !!d.on);
  else if (d.clear) await call('cover', d.clear, true);
  else if (d.dir) await call('pickDir', d.dir);
  else if (d.open) await call('open', d.open);
  else if ('scan' in d) { const n = await call('rescan'); if (n !== undefined) say(n ? `${n} jeu${n > 1 ? 'x' : ''} trouvé${n > 1 ? 's' : ''}.` : 'Aucun nouveau jeu dans ce dossier.'); }
  else if ('backup' in d) { const n = await call('backup'); if (n !== undefined) say('Sauvegarde terminée.'); }
  else if ('restore' in d) { if (await call('restore', $('#bk').value)) say('Sauvegarde restaurée.'); }
  else if (d.act) { if (d.act === 'installCompiler') say('L’installateur de Microsoft va s’ouvrir. Accepte la demande de Windows.'); await call(d.act, d.id); }
});
document.addEventListener('change', (e) => { if (e.target.dataset.set) call('setting', e.target.dataset.set, e.target.checked); });
ol.on((m) => {
  if (m.type === 'state') { S = m.state; render(); }
  else if (m.type === 'progress') { progress[m.engine] = m; showProgress(); }
  else if (m.type === 'error') say(m.message, true);
});
$('#logo').innerHTML = olLogo(26);
call('state').then((s) => { S = s; render(true); });
