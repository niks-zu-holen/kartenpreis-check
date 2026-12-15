// Baut onepiece.json: One-Piece-Katalog und Preise von Cardmarket in einer kompakten Datei (C11, Gesamttest 15.12.:
// die beiden Cardmarket-Dateien sind 5,3 MB ungepackt und wurden je Seite einzeln geladen; diese Datei ~0,3 MB gepackt).
// Läuft täglich per GitHub-Action (.github/workflows/op-daten.yml), Ergebnis im Zweig „daten“ (ohne Verlauf, kein Wachsen
// des Repos). Das Skript nimmt die Datei, solange sie höchstens 3 Tage alt ist, sonst wie früher direkt Cardmarket.
// Aufruf: node tools/baue_op_daten.mjs [Zieldatei]
import { writeFileSync } from 'node:fs';

const CM = 'https://downloads.s3.cardmarket.com/productCatalog';
const out = process.argv[2] || 'onepiece.json';

async function getJson(url) {
  for (let i = 0; i < 4; i++) {
    try { const r = await fetch(url); if (r.ok) return await r.json(); } catch {}
    await new Promise(s => setTimeout(s, 2000 * (i + 1)));
  }
  throw new Error('Abruf fehlgeschlagen: ' + url);
}

const [prod, pg] = await Promise.all([getJson(`${CM}/productList/products_singles_18.json`), getJson(`${CM}/priceGuide/price_guide_18.json`)]);
const price = new Map(pg.priceGuides.map(g => [g.idProduct, g]));
// je Karte: [idProduct, Name, idExpansion, dateAdded, trend, avg30, avg7, low] (genau die Felder, die das Skript nutzt)
const p = prod.products.map(x => {
  const g = price.get(x.idProduct) || {};
  return [x.idProduct, x.name, x.idExpansion, x.dateAdded, g.trend ?? null, g.avg30 ?? null, g.avg7 ?? null, g.low ?? null];
});
if (p.length < 5000) throw new Error('zu wenige Karten: ' + p.length); // halbe Datei von Cardmarket: lieber nichts veröffentlichen
const json = JSON.stringify({ v: 1, t: Date.now(), at: pg.createdAt, products: prod.createdAt, p });
writeFileSync(out, json);
console.log(`${out}: ${p.length} Karten, Preise vom ${pg.createdAt}, ${(json.length / 1024).toFixed(0)} KB`);
