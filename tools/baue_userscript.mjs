// Baut kartenpreis.user.js aus src/header.js + src/engine.js + src/app.js.
// Aufruf: node tools/baue_userscript.mjs
import { readFileSync, writeFileSync } from 'node:fs';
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
