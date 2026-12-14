// Baut kartenpreis.user.js aus src/header.js + src/engine.js + src/app.js,
// dazu dasselbe Skript als Chrome-Erweiterung (chrome-erweiterung/ und kartenpreis-check-chrome.zip).
// Aufruf: node tools/baue_userscript.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { deflateRawSync, crc32 } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(join(ROOT, f), 'utf8');
const header = read('src/header.js');
const version = /@version\s+(\S+)/.exec(header)[1];
const out = [
  header.trim(),
  '',
  `/* Kartenpreis-Check ${version} – gebaut ${new Date().toISOString().slice(0, 10)} aus src/ (nicht direkt bearbeiten) */`,
  read('src/engine.js').trim(),
  '',
  read('src/app.js').replace(/__VERSION__/g, 'v' + version).trim(),
  '',
].join('\n');
writeFileSync(join(ROOT, 'kartenpreis.user.js'), out);
console.log(`kartenpreis.user.js v${version} gebaut (${(out.length / 1024).toFixed(1)} KB)`);

// ───────────── Chrome-Erweiterung (Nutzer-Wunsch 14.12.: auch am PC) ─────────────
// Inhaltsskript = GM-Ersatz (src/chrome/shim.js) + das fertige Userscript; Netzabrufe über src/chrome/background.js.
// Symbole: tools/baue_icons.py (liegen im Repo).
const EXT = join(ROOT, 'chrome-erweiterung');
mkdirSync(join(EXT, 'icons'), { recursive: true });
const matches = [...header.matchAll(/@match\s+(\S+)/g)].map(m => m[1]);
const hosts = [...header.matchAll(/@connect\s+(\S+)/g)].map(m => `https://${m[1]}/*`);
const icons = { 16: 'icons/16.png', 32: 'icons/32.png', 48: 'icons/48.png', 128: 'icons/128.png' };
const manifest = {
  manifest_version: 3,
  name: 'Kartenpreis-Check',
  version,
  description: 'Zeigt neben Pokémon-, One-Piece- und Topps-Angeboten den Marktwert aus Cardmarket und eBay-Verkäufen.',
  homepage_url: 'https://niks-zu-holen.github.io/kartenpreis-check/',
  icons,
  action: { default_title: `Kartenpreis-Check ${version}`, default_icon: icons },
  permissions: ['storage', 'alarms'],
  host_permissions: hosts,
  background: { service_worker: 'background.js' },
  content_scripts: [{ matches, js: ['content.js'], run_at: 'document_end' }],
};
if (manifest.description.length > 132) throw new Error('Beschreibung zu lang für Chrome');
const files = {
  'manifest.json': JSON.stringify(manifest, null, 2) + '\n',
  'content.js': `/* Kartenpreis-Check ${version} – Chrome-Erweiterung, gebaut aus src/ (nicht direkt bearbeiten) */\n` + read('src/chrome/shim.js').trim() + '\n\n' + out,
  'background.js': read('src/chrome/background.js'),
};
// manifest.json zuletzt: die entpackt geladene Erweiterung lädt sich neu, sobald dort eine neue Version steht (background.js)
for (const f of ['content.js', 'background.js', 'manifest.json']) writeFileSync(join(EXT, f), files[f]);
for (const f of readdirSync(join(EXT, 'icons'))) files['icons/' + f] = readFileSync(join(EXT, 'icons', f));

// ZIP zum Herunterladen (Ordner „kartenpreis-check-chrome“ darin), feste Zeitstempel: gleicher Inhalt = gleiche Datei
function zip(entries) {
  const loc = [], cen = [];
  let off = 0;
  for (const [name, data] of entries) {
    const raw = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8'), comp = deflateRawSync(raw, { level: 9 });
    const nm = Buffer.from(name, 'utf8'), crc = crc32(raw) >>> 0, DATE = (46 << 9) | (1 << 5) | 1; // 1.1.2026
    const head = Buffer.alloc(30); head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6); head.writeUInt16LE(8, 8);
    head.writeUInt16LE(0, 10); head.writeUInt16LE(DATE, 12); head.writeUInt32LE(crc, 14); head.writeUInt32LE(comp.length, 18); head.writeUInt32LE(raw.length, 22); head.writeUInt16LE(nm.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10);
    c.writeUInt16LE(0, 12); c.writeUInt16LE(DATE, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(off, 42);
    loc.push(head, nm, comp); cen.push(c, nm); off += 30 + nm.length + comp.length;
  }
  const cd = Buffer.concat(cen), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...loc, cd, end]);
}
const zipBuf = zip(Object.keys(files).sort().map(f => ['kartenpreis-check-chrome/' + f, files[f]]));
writeFileSync(join(ROOT, 'kartenpreis-check-chrome.zip'), zipBuf);
console.log(`Chrome-Erweiterung v${version} gebaut (chrome-erweiterung/, kartenpreis-check-chrome.zip ${(zipBuf.length / 1024).toFixed(1)} KB)`);
