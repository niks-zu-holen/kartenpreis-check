// Baut data/pokemon_index.json: alle Pokémon-Sets (international DE/EN + japanisch) mit Kartenliste.
// Quellen (kostenlos, ohne Schlüssel): TCGdex (Sets/Karten), PokéAPI (Artnamen JP/EN/DE für japanische Karten).
// Preise sind NICHT enthalten, die holt das Userscript live von TCGdex.
// Aufruf: node tools/baue_pokemon_index.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://api.tcgdex.net/v2';
const SPECIES_CSV = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species_names.csv';

async function getJson(url, opts) {
  for (let i = 0; i < 4; i++) {
    try { const r = await fetch(url, opts); if (r.ok) return await r.json(); } catch {}
    await new Promise(s => setTimeout(s, 1000 * (i + 1)));
  }
  throw new Error('Abruf fehlgeschlagen: ' + url);
}

async function setsInLang(lang) {
  const query = `{ sets @locale(lang: "${lang}") { id name releaseDate tcgOnline serie { id } cardCount { official total } cards { localId name } } }`;
  const d = await getJson(`${API}/graphql`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query }),
  });
  if (d.errors) throw new Error(lang + ': ' + JSON.stringify(d.errors).slice(0, 300));
  return d.data.sets.filter(s => s.serie?.id !== 'tcgp' && s.id !== 'P-A'); // ohne TCG Pocket (digital)
}

async function pool(items, n, fn) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}

// Artnamen: { ja: Map(jaName -> [en, de]) }
async function speciesNames() {
  const r = await fetch(SPECIES_CSV); const txt = await r.text();
  const by = {};
  for (const line of txt.split('\n').slice(1)) {
    const [id, lang, name] = line.split(',');
    if (!name) continue;
    by[id] ??= {};
    if (lang === '1' || lang === '11') by[id].ja ??= new Set(), by[id].ja.add(name);
    if (lang === '9') by[id].en = name;
    if (lang === '6') by[id].de = name;
  }
  const ja = [];
  for (const v of Object.values(by)) if (v.ja && v.en) for (const j of v.ja) ja.push([j, v.en, v.de || v.en]);
  ja.sort((a, b) => b[0].length - a[0].length); // längster Name zuerst (z. B. „メガリザードン“ vor „リザードン“)
  return ja;
}

async function main() {
  const t0 = Date.now();
  const [en, de, ja, species] = await Promise.all([setsInLang('en'), setsInLang('de'), setsInLang('ja'), speciesNames()]);
  for (const [l, s] of [['en', en], ['de', de], ['ja', ja]]) console.log(l, s.length, 'Sets,', s.reduce((a, x) => a + (x.cards?.length || 0), 0), 'Karten');

  // Offizielle Set-Kürzel (MEW, PAF, POR …) stehen nur in der REST-Detailansicht
  const details = await pool(en.map(s => s.id), 6, id => getJson(`${API}/en/sets/${encodeURIComponent(id)}`).catch(() => null));
  const abbr = Object.fromEntries(en.map((s, k) => [s.id, details[k]?.abbreviation?.official || null]));

  const deMap = Object.fromEntries(de.map(s => [s.id, s]));
  // ohne Zeitstempel: die Datei ändert sich nur, wenn sich der Katalog ändert (keine leeren Wochen-Commits)
  const out = { quelle: 'TCGdex + PokéAPI, Kartenkatalog ohne Preise', sets: [] };

  for (const s of en) {
    const d = deMap[s.id];
    const deNames = Object.fromEntries((d?.cards || []).map(c => [c.localId, c.name]));
    out.sets.push({
      id: s.id, g: 'i', en: s.name, de: d?.name || null,
      codes: [...new Set([abbr[s.id], s.tcgOnline].filter(Boolean).map(c => c.toLowerCase()))],
      o: s.cardCount?.official || 0, t: s.cardCount?.total || 0, r: s.releaseDate || null,
      k: (s.cards || []).map(c => [c.localId, c.name, deNames[c.localId] || null]),
    });
  }
  let jaHit = 0, jaAll = 0;
  for (const s of ja) {
    out.sets.push({
      id: s.id, g: 'j', ja: s.name, codes: [s.id.toLowerCase()],
      o: s.cardCount?.official || 0, t: s.cardCount?.total || 0, r: s.releaseDate || null,
      k: (s.cards || []).map(c => {
        jaAll++;
        const sp = species.find(([j]) => c.name.includes(j));
        if (!sp) return [c.localId, c.name];
        jaHit++;
        const rest = c.name.replace(sp[0], '').replace(/[ーｰ・\s]/g, ' ').trim(); // Zusatz wie ex, V, VMAX, GX
        const suffix = /^[a-z0-9 ]+$/i.test(rest) ? ' ' + rest : '';
        return [c.localId, c.name, sp[1] + suffix, sp[2] + suffix];
      }),
    });
  }
  const file = join(ROOT, 'data', 'pokemon_index.json');
  mkdirSync(dirname(file), { recursive: true });
  const json = JSON.stringify(out);
  writeFileSync(file, json);
  const n = out.sets.reduce((a, s) => a + s.k.length, 0);
  console.log(`JP-Karten mit EN/DE-Artnamen: ${jaHit}/${jaAll}`);
  console.log(`fertig: ${out.sets.length} Sets, ${n} Karten -> data/pokemon_index.json (${(json.length / 1024).toFixed(0)} KB) in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

main().catch(e => { console.error(e); process.exit(1); });
