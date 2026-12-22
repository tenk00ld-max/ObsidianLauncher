'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const { identify3ds, scan } = require('../src/main/roms');
const T = require('../src/main/trophies'), E = require('../src/main/engines'), B = require('../src/main/backup');
const { Session } = require('../src/main/sessions');
const { GAMES } = require('../src/shared/games');
const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ol-'));

function cart({ id = 0x00040000001b2900n, clear = true, container = true } = {}) {
  const n = Buffer.alloc(0x200); n.write('NCCH', 0x100, 'latin1'); n.writeBigUInt64LE(id, 0x118); n[0x18f] = clear ? 4 : 0;
  if (!container) return n;
  const c = Buffer.alloc(0x4000); c.write('NCSD', 0x100, 'latin1'); c.writeUInt32LE(0x20, 0x120);
  return Buffer.concat([c, n]);
}
test('reconnaît une cartouche, sa version et sa région', async () => {
  const d = dir(); fs.mkdirSync(path.join(d, 'sous'));
  fs.writeFileSync(path.join(d, 'sous', 'a.3ds'), cart()); fs.writeFileSync(path.join(d, 'b.cxi'), cart({ id: 0x0004000000167800n, container: false })); fs.writeFileSync(path.join(d, 'x.3ds'), 'non');
  const f = await scan(d);
  assert.deepEqual(f.map((x) => x.binary).sort(), ['yw1_eur', 'yw2_eur']);
});
test('refuse une copie chiffrée, un autre jeu ou un faux fichier', async () => {
  const d = dir(), p = path.join(d, 'a.3ds');
  for (const [b, re] of [[cart({ clear: false }), /chiffrée/], [cart({ id: 1n }), /pas un Yo-kai/], [Buffer.alloc(0x300), /pas une copie/], [Buffer.alloc(3), /trop petit/], [cart().subarray(0, 0x4000), /incomplète/]]) { fs.writeFileSync(p, b); const r = await identify3ds(p); assert.equal(r.ok, false); assert.match(r.error, re); }
});
test('lit les vrais succès Skylanders, le platine et ce qui est nouveau', () => {
  const root = dir(), game = GAMES.find((g) => g.id === 'giants');
  fs.mkdirSync(path.join(root, 'Pictures', 'Giants'), { recursive: true }); fs.mkdirSync(path.join(root, 'Giants', 'achievements'), { recursive: true });
  fs.writeFileSync(path.join(root, 'Pictures', 'Giants', 'achievements.txt'), 'title\t415608DA\r\n1\t10\tach-1.png\tUn\tdesc\tlock\r\n2\t50\t\tDeux\tdesc\tlock\r\n');
  const toml = path.join(root, 'Giants', 'achievements', '415608DA.toml'); const ft = (ms) => (BigInt(ms) + 11644473600000n) * 10000n;
  fs.writeFileSync(toml, `[unlocked.1]\nfiletime = ${ft(1700000000000)}\n`);
  const g = {}; let l = T.listFor(game, g, [root]);
  assert.deepEqual([l.got, l.total, l.platinum, l.items[0].date], [1, 2, null, 1700000000000]);
  assert.deepEqual(T.diffSeen(g, l), []);
  fs.appendFileSync(toml, `[unlocked.2]\nfiletime = ${ft(1700000100000)}\n`);
  l = T.listFor(game, g, [root]);
  assert.equal(l.platinum, 1700000100000); assert.equal(T.diffSeen(g, l).length, 2); assert.deepEqual(T.diffSeen(g, l), []);
});
test('compte le temps de jeu, ignore la veille et valide les trophées OL', () => {
  const game = GAMES.find((g) => g.id === 'yw1'), g = {}, s = new Session(game, g); let t = new Date(2026, 0, 5, 14).getTime();
  assert.equal(s.step(false, t), null); assert.equal(s.step(true, t), 'start');
  for (let i = 0; i < 720; i++) s.step(true, (t += 5000));
  assert.equal(g.playtime, 3600); s.step(true, (t += 8 * 3600e3)); assert.equal(g.playtime, 3600);
  assert.equal(s.step(false, t), null); assert.equal(s.step(false, t), 'end');
  T.updateAuto(game, g); assert.deepEqual(Object.keys(g.trophies).sort(), ['h1', 'start']);
  assert.equal(T.diffSeen(g, T.listFor(game, g, [])).length, 2);
});
test('installe un moteur, et refuse un fichier abîmé sans toucher à l’ancien', async () => {
  const root = dir(), src = dir(); fs.mkdirSync(path.join(src, 'clockwork-windows')); fs.writeFileSync(path.join(src, 'clockwork-windows', 'clockwork.exe'), 'v1');
  require('child_process').execFileSync('zip', ['-qr', 'a.zip', 'clockwork-windows'], { cwd: src });
  const zip = fs.readFileSync(path.join(src, 'a.zip')); let digest = `sha256:${crypto.createHash('sha256').update(zip).digest('hex')}`;
  const f = async (u) => (u.includes('api.github') ? Response.json({ assets: [{ name: 'clockwork-windows-x86_64.zip', browser_download_url: 'https://x/a.zip', digest }] }) : new Response(zip));
  const exe = await E.install('clockwork', root, { fetchImpl: f }); assert.equal(fs.readFileSync(exe, 'utf8'), 'v1');
  digest = 'sha256:00'; await assert.rejects(E.install('clockwork', root, { fetchImpl: f }), /abîmé/);
  assert.ok(fs.existsSync(exe)); assert.deepEqual(fs.readdirSync(root), ['clockwork']);
});
test('sauvegarde et restaure', async () => {
  const d = dir(), p = { appData: path.join(d, 'a'), documents: path.join(d, 'd'), userLibrary: path.join(d, 'library.json') }, s = path.join(p.appData, 'yw2-recomp', 'games', '1', 'save'), c = path.join(p.documents, 'Skylanders', 'Giants', 'cache');
  fs.mkdirSync(s, { recursive: true }); fs.mkdirSync(c, { recursive: true }); fs.writeFileSync(path.join(s, 'x'), 'avant'); fs.writeFileSync(path.join(c, 'gros'), '1'); fs.writeFileSync(p.userLibrary, '{}');
  const r = await B.backup(path.join(d, 'bk'), p); assert.ok(!fs.existsSync(path.join(r.dest, 'skylanders', 'Giants', 'cache')));
  fs.writeFileSync(path.join(s, 'x'), 'après'); await B.restore(path.join(d, 'bk'), path.basename(r.dest), p);
  assert.equal(fs.readFileSync(path.join(s, 'x'), 'utf8'), 'avant'); assert.equal(B.list(path.join(d, 'bk')).length, 2);
  await assert.rejects(B.restore(path.join(d, 'bk'), '../..', p));
});
