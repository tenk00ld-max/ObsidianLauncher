'use strict';
const { app, BrowserWindow, ipcMain, dialog, shell, screen } = require('electron');
const fs = require('fs');
const path = require('path');
const { spawn, execFile } = require('child_process');
const { ENGINES, GAMES } = require('../shared/games');
const roms = require('./roms');
const engines = require('./engines');
const trophies = require('./trophies');
const backups = require('./backup');
const { Session } = require('./sessions');

const WIN = process.platform === 'win32';
const VS_PAGE = 'https://visualstudio.microsoft.com/fr/visual-cpp-build-tools/';
const LINKS = { clockwork: `https://github.com/${ENGINES.clockwork.repo}`, yw4: `https://github.com/${ENGINES.yw4.repo}`, col: `https://github.com/${ENGINES.col.repo}`, godmode9: 'https://github.com/d0k3/GodMode9', compiler: VS_PAGE };

if (process.env.OL_USERDATA) app.setPath('userData', process.env.OL_USERDATA);
if (!app.requestSingleInstanceLock()) app.quit();

let win, lib, P, compiler = null, session = null, polling = false;
const busy = new Set();
const byId = (id) => { const g = GAMES.find((x) => x.id === id); if (!g) throw new Error('Jeu inconnu.'); return g; };
const send = (m) => { if (win && !win.isDestroyed()) win.webContents.send('event', m); };

// --- État enregistré ---
function load() {
  try { lib = JSON.parse(fs.readFileSync(P.userLibrary, 'utf8')); } catch (e) {
    // Un fichier illisible est mis de côté, jamais écrasé.
    if (e.code !== 'ENOENT') try { fs.copyFileSync(P.userLibrary, `${P.userLibrary}.abime-${Date.now()}`); } catch { /* rien à garder */ }
    lib = {};
  }
  lib.settings ||= { sound: true };
  lib.games ||= {};
  for (const g of GAMES) lib.games[g.id] ||= {};
}
function save() {
  const tmp = `${P.userLibrary}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(lib, null, 1));
  fs.renameSync(tmp, P.userLibrary);
}

// --- Ce qui est installé ---
const engineExe = (id) => engines.findExe(path.join(P.engines, id), ENGINES[id].exe);
const skyRoots = () => [path.join(P.engines, 'col', 'Skylanders'), path.join(P.documents, 'Skylanders')];
function skyExe(game) {
  for (const root of [path.join(P.engines, 'col', 'Games'), path.join(P.localAppData, 'Programs')]) {
    const p = path.join(root, game.app, game.exe);
    if (fs.existsSync(p)) return p;
  }
  return null;
}
function status(game, exe) {
  const g = lib.games[game.id];
  if (!exe[game.engine]) return 'install';
  if (game.engine === 'clockwork') {
    if (!g.rom || !fs.existsSync(g.rom.file)) return 'rom';
    if (fs.existsSync(path.join(P.appData, 'yw2-recomp', 'modules', `${g.rom.binary}.dll`))) return 'ready';
    return compiler === false ? 'compiler' : 'prepare';
  }
  if (game.engine === 'col') return skyExe(game) ? 'ready' : 'prepare';
  return g.ran ? 'ready' : 'prepare';
}
function findCompiler() {
  return new Promise((done) => {
    if (!WIN) return done(null);
    const vswhere = path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft Visual Studio', 'Installer', 'vswhere.exe');
    if (!fs.existsSync(vswhere)) return done(false);
    execFile(vswhere, ['-latest', '-products', '*', '-requires', 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64', '-property', 'installationPath'], { windowsHide: true }, (e, out) => done(!e && !!out.trim()));
  });
}
const listOf = (game) => trophies.listFor(game, lib.games[game.id], skyRoots());
function state() {
  const exe = Object.fromEntries(Object.keys(ENGINES).map((id) => [id, engineExe(id)]));
  return {
    settings: lib.settings, version: app.getVersion(),
    engines: Object.fromEntries(Object.entries(ENGINES).map(([id, e]) => [id, { name: e.name, installed: !!exe[id] }])),
    backups: lib.settings.backupDir ? backups.list(lib.settings.backupDir) : [],
    playing: session && session.last !== null ? session.game.id : null,
    games: GAMES.map((game) => {
      const g = lib.games[game.id];
      return { id: game.id, series: game.series, title: game.title, mark: game.mark, year: game.year, hue: game.hue, tag: game.tag, desc: game.desc, engine: game.engine, platform: game.platform, size: game.size, romLabel: game.romLabel, spec: game.spec,
        status: status(game, exe), rom: g.rom || null, cover: g.cover || null, art: fs.existsSync(path.join(__dirname, '../renderer/covers', `${game.id}.webp`)), playtime: g.playtime || 0, lastPlayed: g.lastPlayed || null, busy: busy.has(game.engine), trophies: listOf(game) };
    }),
  };
}
const changed = () => { save(); send({ type: 'state', state: state() }); };

// --- Notifications de trophées ---
const queue = [];
let toastWin = null;
function toast(game, t) {
  const list = listOf(game);
  queue.push({ hue: game.hue, title: game.title, name: t.platinum ? 'Platine obtenu' : t.name, tier: t.platinum ? 'platine' : t.tier, count: `${list.got} sur ${list.total}`, sound: lib.settings.sound ? '1' : '' });
  if (!toastWin) nextToast();
}
function nextToast() {
  const t = queue.shift();
  if (!t) return;
  const { workArea: a } = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  const width = 420, height = 116;
  toastWin = new BrowserWindow({ width, height, x: a.x + a.width - width - 16, y: a.y + 16, frame: false, transparent: true, resizable: false, focusable: false, skipTaskbar: true, show: false, webPreferences: { autoplayPolicy: 'no-user-gesture-required' } });
  toastWin.setAlwaysOnTop(true, 'screen-saver');
  toastWin.setIgnoreMouseEvents(true);
  const w = toastWin;
  w.loadFile(path.join(__dirname, '../renderer/toast.html'), { query: t });
  w.once('ready-to-show', () => w.showInactive());
  setTimeout(() => { if (!w.isDestroyed()) w.destroy(); toastWin = null; nextToast(); }, t.tier === 'platine' ? 7500 : 5000);
}
function checkTrophies(game) {
  const g = lib.games[game.id];
  trophies.updateAuto(game, g);
  for (const t of trophies.diffSeen(g, listOf(game))) toast(game, t);
}

// --- Partie en cours ---
function running(procs) {
  return new Promise((done) => {
    if (!WIN) return done(false);
    execFile('tasklist', ['/FO', 'CSV', '/NH'], { windowsHide: true, maxBuffer: 1 << 24 }, (e, out) => {
      if (e) return done(null);
      const names = new Set(out.split(/\r?\n/).map((l) => (l.match(/^"([^"]+)"/) || [])[1]?.toLowerCase()));
      done(procs.some((p) => names.has(p.toLowerCase())));
    });
  });
}
async function poll() {
  if (!session || polling) return;
  polling = true;
  try {
    const s = session;
    const on = await running(s.game.procs);
    if (on === null || s !== session) return;
    const ev = s.step(on);
    if (!ev) return;
    checkTrophies(s.game);
    changed();
    if (ev === 'end' && lib.settings.backupDir && lib.settings.autoBackup) await doBackup().catch((e) => send({ type: 'error', message: `Sauvegarde automatique impossible : ${e.message}` }));
  } finally { polling = false; }
}
async function doBackup() {
  if (!lib.settings.backupDir) throw new Error('Choisis d’abord un dossier de sauvegarde.');
  save();
  const r = await backups.backup(lib.settings.backupDir, P);
  changed();
  return r;
}
function start(exe, args = []) {
  return new Promise((ok, ko) => {
    const child = spawn(exe, args, { cwd: path.dirname(exe), detached: true, stdio: 'ignore' });
    child.once('error', (e) => ko(new Error(`Impossible de lancer ${path.basename(exe)} : ${e.message}`)));
    child.once('spawn', () => { child.unref(); ok(); });
  });
}
function openFor(game, play) {
  const exe = engineExe(game.engine);
  if (!exe) throw new Error('Installe d’abord ce jeu.');
  const rom = lib.games[game.id].rom;
  const args = game.engine === 'yw4' || !rom || !fs.existsSync(rom.file) ? [] : game.engine === 'clockwork' ? [play ? '--play' : '--launcher', rom.file] : skyExe(game) ? [] : [rom.file];
  return start(exe, args);
}

// --- Actions demandées par l'interface ---
const actions = {
  state,
  async install(id) {
    const game = byId(id);
    if (!engineExe(game.engine)) {
      if (busy.has(game.engine)) return;
      busy.add(game.engine); changed();
      let last = 0;
      try {
        await engines.install(game.engine, P.engines, { onProgress: (p) => { if (Date.now() - last > 120) { last = Date.now(); send({ type: 'progress', engine: game.engine, ...p }); } } });
      } finally { busy.delete(game.engine); changed(); }
    }
    if (game.engine === 'clockwork') { compiler = await findCompiler(); if (!lib.games[id].rom && lib.settings.romDir) await actions.rescan(); }
    changed();
  },
  async pickRom(id) {
    const game = byId(id);
    if (!game.ext) return;
    const r = await dialog.showOpenDialog(win, { title: `Où est ton jeu ${game.title} ?`, defaultPath: lib.settings.romDir, filters: [{ name: 'Copie du jeu', extensions: game.ext }], properties: ['openFile'] });
    if (r.canceled) return;
    const file = r.filePaths[0];
    if (game.engine === 'clockwork') {
      const info = await roms.identify3ds(file);
      if (!info.ok) throw new Error(info.error);
      if (info.game !== id) throw new Error(`Ce fichier contient ${byId(info.game).title}, pas ${game.title}.`);
      lib.games[id].rom = { file, version: info.version, region: info.region, binary: info.binary, size: info.size };
    } else lib.games[id].rom = { file, size: fs.statSync(file).size };
    changed();
  },
  async play(id) {
    const game = byId(id);
    if (session && session.last !== null) throw new Error(`${session.game.title} est déjà en cours.`);
    session = new Session(game, lib.games[id]);
    const direct = game.engine === 'col' && skyExe(game);
    const ready = status(game, { [game.engine]: engineExe(game.engine) }) === 'ready';
    try { await (direct ? start(direct) : openFor(game, ready)); } catch (e) { session = null; throw e; }
  },
  openEngine(id) { return openFor(byId(id), false); },
  manual(id, tid, on) {
    const game = byId(id), g = lib.games[id];
    if (!(game.trophies || []).some((t) => t.id === tid && !t.auto)) throw new Error('Ce trophée ne se coche pas à la main.');
    g.trophies ||= {};
    if (on) g.trophies[tid] = Date.now(); else delete g.trophies[tid];
    checkTrophies(game); changed();
  },
  async pickDir(kind) {
    if (!['romDir', 'backupDir'].includes(kind)) return;
    const r = await dialog.showOpenDialog(win, { title: kind === 'romDir' ? 'Ton dossier « Mes ROM »' : 'Où garder tes sauvegardes ?', defaultPath: lib.settings[kind], properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled) return;
    lib.settings[kind] = r.filePaths[0];
    if (kind === 'romDir') return actions.rescan();
    lib.settings.autoBackup ??= true;
    changed();
  },
  async rescan() {
    if (!lib.settings.romDir) return 0;
    const found = await roms.scan(lib.settings.romDir);
    let n = 0;
    for (const f of found) {
      const g = lib.games[f.game];
      if (g.rom && fs.existsSync(g.rom.file)) continue;
      g.rom = { file: f.file, version: f.version, region: f.region, binary: f.binary, size: f.size }; n++;
    }
    changed();
    return n;
  },
  async backup() { const r = await doBackup(); return r.count; },
  async restore(name) {
    if (session && session.last !== null) throw new Error('Ferme le jeu en cours avant de restaurer.');
    const { response } = await dialog.showMessageBox(win, { type: 'question', buttons: ['Restaurer', 'Annuler'], defaultId: 1, cancelId: 1, message: 'Remplacer tes sauvegardes actuelles ?', detail: 'OL garde d’abord une copie de l’état actuel dans le même dossier. Les jeux doivent être fermés.' });
    if (response !== 0) return false;
    const { settings } = lib;
    const local = Object.fromEntries(GAMES.map((g) => [g.id, { rom: lib.games[g.id].rom, cover: lib.games[g.id].cover }]));
    save();
    await backups.restore(settings.backupDir, name, P);
    load();
    // Les dossiers et les chemins restent ceux de ce PC.
    lib.settings = settings;
    for (const [id, v] of Object.entries(local)) { delete lib.games[id].rom; delete lib.games[id].cover; for (const k in v) if (v[k]) lib.games[id][k] = v[k]; }
    session = null;
    changed();
    return true;
  },
  async cover(id, clear) {
    const g = lib.games[byId(id).id];
    if (clear) { delete g.cover; return changed(); }
    const r = await dialog.showOpenDialog(win, { title: 'Choisis une image', filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] }], properties: ['openFile'] });
    if (r.canceled) return;
    const src = r.filePaths[0], dir = path.join(app.getPath('userData'), 'covers');
    fs.mkdirSync(dir, { recursive: true });
    const dest = path.join(dir, `${id}-${Date.now()}${path.extname(src).toLowerCase()}`);
    fs.copyFileSync(src, dest);
    g.cover = require('url').pathToFileURL(dest).href;
    changed();
  },
  async installCompiler() {
    if (!WIN) return shell.openExternal(VS_PAGE);
    const child = spawn('winget', ['install', '--id', 'Microsoft.VisualStudio.2022.BuildTools', '-e', '--override', '--passive --wait --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended'], { detached: true, stdio: 'ignore' });
    child.on('error', () => shell.openExternal(VS_PAGE));
    child.on('exit', async () => { compiler = await findCompiler(); changed(); });
  },
  open(key) { if (Object.hasOwn(LINKS, key)) return shell.openExternal(LINKS[key]); },
  setting(key, value) { if (['sound', 'autoBackup'].includes(key)) { lib.settings[key] = !!value; changed(); } },
};

app.whenReady().then(async () => {
  P = {
    userLibrary: path.join(app.getPath('userData'), 'library.json'), engines: path.join(app.getPath('userData'), 'moteurs'),
    documents: process.env.OL_DOCUMENTS || app.getPath('documents'), appData: app.getPath('appData'), localAppData: process.env.LOCALAPPDATA || app.getPath('appData'),
  };
  fs.mkdirSync(path.dirname(P.userLibrary), { recursive: true });
  load();
  compiler = await findCompiler();
  for (const g of GAMES) if (!g.trophies) checkTrophies(g);
  save();
  for (const [name, fn] of Object.entries(actions)) {
    ipcMain.handle(name, async (_e, ...a) => { try { return { ok: true, value: await fn(...a) }; } catch (e) { return { ok: false, error: e.message }; } });
  }
  win = new BrowserWindow({ width: 1320, height: 840, minWidth: 940, minHeight: 620, show: false, backgroundColor: '#0b0d0e', title: 'ObsidianLauncher', titleBarStyle: 'hidden', titleBarOverlay: { color: '#0b0d0e', symbolColor: '#c9cfcc', height: 40 }, webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.loadFile(path.join(__dirname, '../renderer/index.html'));
  win.once('ready-to-show', () => win.show());
  win.on('focus', async () => { if (compiler === false) compiler = await findCompiler(); send({ type: 'state', state: state() }); });
  setInterval(() => poll().catch(() => {}), 5000);
});
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => { if (lib) save(); app.quit(); });
