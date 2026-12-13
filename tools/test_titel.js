// Testlauf der Erkennung mit echten eBay-Titeln (test/titel.txt).
// Aufruf: node tools/test_titel.js            (nur Erkennung)
//         node tools/test_titel.js --preise   (zusätzlich Live-Preise von TCGdex für Pokémon)
const fs = require('fs');
const path = require('path');
const E = require('../src/engine.js');

const ROOT = path.join(__dirname, '..');
const CACHE = path.join(ROOT, 'cache');
const CM = 'https://downloads.s3.cardmarket.com/productCatalog';

async function cached(name, url, maxAgeH) {
  const f = path.join(CACHE, name);
  if (fs.existsSync(f) && (Date.now() - fs.statSync(f).mtimeMs) / 36e5 < maxAgeH) return JSON.parse(fs.readFileSync(f, 'utf8'));
  fs.mkdirSync(CACHE, { recursive: true });
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const txt = await r.text(); fs.writeFileSync(f, txt); return JSON.parse(txt);
}

const fmt = x => x == null ? '–' : x.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';

(async () => {
  const withPrices = process.argv.includes('--preise');
  const pokemonDb = E.preparePokemon(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'pokemon_index.json'), 'utf8')));
  const [prod, guide] = await Promise.all([
    cached('op_products.json', `${CM}/productList/products_singles_18.json`, 24 * 7),
    cached('op_prices.json', `${CM}/priceGuide/price_guide_18.json`, 24),
  ]);
  const opDb = E.prepareOnePiece(prod.products, guide.priceGuides);

  const lines = fs.readFileSync(path.join(ROOT, 'test', 'titel.txt'), 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#'));
  const stat = {};
  const inc = k => (stat[k] = (stat[k] || 0) + 1);
  for (const line of lines) {
    const [priceTxt, ...rest] = line.split(' | ');
    const title = rest.join(' | ').trim();
    const offer = E.parsePrice(priceTxt);
    const r = E.analyze(title, { pokemonDb, opDb });
    const p = r.p;
    const tags = [p.game || '?', p.lang || 'sprache?', r.kind];
    if (p.grading) tags.push(`${p.grading.firm || '?'} ${p.grading.grade ?? '?'}${p.grading.unsure ? ' (unsicher)' : ''}`);
    if (p.cond) tags.push('Zustand ' + p.cond);
    if (p.reverse) tags.push('Reverse');
    let out = '';
    if (r.kind === 'multi' || r.kind === 'sealed') { out = '→ kein Einzelkarten-Wert'; inc(r.kind); }
    else if (p.game === 'pokemon') {
      const m = r.pokemon;
      if (m && m.ok) {
        inc('pokemon erkannt');
        out = `→ ${m.card.name} · ${m.set.name} (${m.set.id}) #${m.card.localId}  [${m.via}, ${m.score}${m.unsure ? ', unsicher' : ''}]`;
        if (withPrices && r.kind === 'raw') {
          try {
            const c = await (await fetch(`https://api.tcgdex.net/v2/${m.tcgdexLang}/cards/${encodeURIComponent(m.tcgdexId)}`)).json();
            const pr = E.pokemonPrice(c.pricing && c.pricing.cardmarket, p);
            if (pr) {
              const f = E.COND_FACTOR[p.cond || 'NM'];
              const val = pr.ref * f; const v = E.verdict(offer && offer.value, val);
              out += `\n      Cardmarket Trend ${fmt(pr.trend)} · Ø30 ${fmt(pr.avg30)} · ab ${fmt(pr.low)}${pr.variant ? ' (' + pr.variant + ')' : ''}  → Wert ${p.cond || 'NM'} ≈ ${fmt(val)}  | Angebot ${fmt(offer && offer.value)} ${v ? (v.pct > 0 ? '+' : '') + v.pct.toFixed(0) + ' % ' + v.color : ''}`;
            } else out += '\n      (kein Cardmarket-Preis bei TCGdex)';
          } catch (e) { out += '\n      Preisabruf fehlgeschlagen: ' + e.message; }
        }
      } else { inc('pokemon offen'); out = `✗ ${m ? m.reason : '-'}${m && m.alternatives ? ' · ' + m.alternatives.join(' | ') : ''}`; }
    } else if (p.game === 'onepiece') {
      const m = r.onepiece;
      if (m && m.ok) {
        inc('onepiece erkannt');
        out = `→ ${m.name} ${m.code} ${m.lang.toUpperCase()}${m.assumedLang ? '?' : ''} · ` + (m.chosen ? `${m.chosen.label}: Trend ${fmt(m.chosen.trend)}${m.unsure ? ' (Version unsicher)' : ''}` : `${m.rangeLabel}: Spanne ${fmt(m.rangeOnly[0])} – ${fmt(m.rangeOnly[1])}`)
          + `\n      Versionen: ${m.versions.map(v => `${v.label} ${fmt(v.trend)}`).join(' · ')}${m.otherPrints ? ` · +${m.otherPrints} weitere Drucke` : ''}`;
      } else { inc('onepiece offen'); out = `✗ ${m ? m.reason : '-'}`; }
    } else if (p.game === 'topps') { inc('topps'); out = '→ eBay-Verkäufe'; }
    else { inc('spiel unbekannt'); out = '✗ Spiel nicht erkannt'; }
    if (r.queries) {
      out += `\n      eBay-Verkäufe-Suchen: ${r.queries.map(q => '"' + q + '"').join(' → ')}`;
      if (!(p.grading && p.grading.unsure) && !E.soldFilter(p, r.pokemon)(title)) { out += '  ⚠ Filter lehnt eigenen Titel ab'; inc('filter-selbsttest fehlgeschlagen'); }
    }
    console.log(`\n${priceTxt.trim().padStart(10)} € | ${title}\n      [${tags.join(' · ')}] ${out}`);
  }
  console.log('\n──── Zusammenfassung ────');
  for (const [k, v] of Object.entries(stat)) console.log(k.padEnd(18), v);
})().catch(e => { console.error(e); process.exit(1); });
