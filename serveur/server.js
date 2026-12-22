'use strict';
// Sert le dossier site/. Si la variable OL_PASSWORD existe, le site demande ce mot de passe.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', 'site');
const SETUP = '/downloads/ObsidianLauncher-Setup.exe';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const password = process.env.OL_PASSWORD || '';
if ('OL_PASSWORD' in process.env && password.length < 10) { console.error('OL_PASSWORD doit faire au moins 10 caractères.'); process.exit(1); }

// Seuls les fichiers présents au démarrage sont servis : aucun chemin ne vient de la requête.
const files = new Map(), parts = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name), url = `/${path.relative(ROOT, p).split(path.sep).join('/')}`;
    if (e.isDirectory()) walk(p);
    else if (url.startsWith(`${SETUP}.part-`)) parts.push(p);
    else if (TYPES[path.extname(p)]) files.set(url, p);
  }
})(ROOT);
parts.sort();
const size = parts.reduce((n, p) => n + fs.statSync(p).size, 0);
const hash = (s) => crypto.createHash('sha256').update(s).digest();
const want = hash(password);
function allowed(header = '') {
  if (!header.startsWith('Basic ')) return false;
  const text = Buffer.from(header.slice(6), 'base64').toString('utf8');
  return crypto.timingSafeEqual(hash(text.slice(text.indexOf(':') + 1)), want);
}
async function* joined() { for (const p of parts) yield* fs.createReadStream(p); }

http.createServer((req, res) => {
  const head = { 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
  const text = (code, body, extra) => { res.writeHead(code, { ...head, 'Content-Type': 'text/plain; charset=utf-8', ...extra }); res.end(body); };
  const url = req.url.split('?')[0];
  if (url === '/healthz') return text(200, 'ok');
  if (password && !allowed(req.headers.authorization)) return void setTimeout(() => text(401, 'Mot de passe requis.', { 'WWW-Authenticate': 'Basic realm="ObsidianLauncher", charset="UTF-8"' }), req.headers.authorization ? 800 : 0);
  if (req.method !== 'GET' && req.method !== 'HEAD') return text(405, 'Méthode refusée.');
  let stream, h;
  if (url === SETUP && parts.length) {
    h = { 'Content-Type': 'application/octet-stream', 'Content-Length': size, 'Content-Disposition': 'attachment; filename="ObsidianLauncher-Setup.exe"' };
    stream = () => require('stream').Readable.from(joined());
  } else {
    const file = files.get(url === '/' ? '/index.html' : url);
    if (!file) return text(404, 'Page introuvable.');
    h = { 'Content-Type': TYPES[path.extname(file)], 'Content-Length': fs.statSync(file).size, 'Cache-Control': 'private, max-age=300' };
    stream = () => fs.createReadStream(file);
  }
  res.writeHead(200, { ...head, ...h });
  if (req.method === 'HEAD') return res.end();
  require('stream').pipeline(stream(), res, () => {});
}).listen(process.env.PORT || 10000, '0.0.0.0', () => console.log(`Site prêt, installateur : ${parts.length} morceaux.`));
