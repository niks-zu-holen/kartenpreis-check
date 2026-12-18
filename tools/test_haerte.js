// Härtetest nach den eBay-Fällen F-069 bis F-072, 18.12.2026.
// Künstliche Titel prüfen die Regeln, nicht die Existenz oder den Preis eines Drucks.
// Lokal mit node tools/test_haerte.js. Die Kataloge stammen aus tools/test_titel.js.
'use strict';
const E = require('../src/engine.js');
const pokemonDb = E.preparePokemon(require('../data/pokemon_index.json'));
const opDb = E.prepareOnePiece(require('../cache/op_products.json').products, require('../cache/op_prices.json').priceGuides);
const totals = {};
let failures = 0;
function check(group, ok, ...details) {
  totals[group] = (totals[group] || 0) + 1;
  if (!ok && ++failures <= 15) console.error('FALSCH', group, ...details);
}
const grades = ['', ' PSA 9', ' BGS 9.5', ' CGC 10'];
function compare(game, titles, expected) {
  const cases = titles.map(t => E.analyze(t, { pokemonDb, opDb }));
  for (const [i,r] of cases.entries()) {
    const filter = E.soldFilter(r.p,r.pokemon);
    for (const [j,t] of titles.entries()) {
      check(game, r.p.game === game && filter(t) === expected(i,j), titles[i], '↔', t);
    }
  }
}
const svp = pokemonDb.byId.get('svp');
// Jede ETB-Nummer sowohl RAW als auch mit verschiedenen Gradern und fehlendem Stempelhinweis.
for (const id of [13,14,27,44,51,65,66,75,97,98,123,129,141,159,173,189,203,209,210]) {
  const [num,name] = svp.cardMap.get(String(id));
  for (const g of grades) {
    const base = 'Pokemon '+name+' SVP '+num+' EN'+g;
    const r = E.analyze(base,{pokemonDb});
    check('offen', r.kind==='stampMissing' && !r.queries && !r.ersatzQuery && !E.pokemonPrice({trend:50},r.p), base);
    compare('pokemon', [' Pokemon Center Stamped',' PC Stamp',' Unstamped',' Ohne Stempel',''].map(s=>base+s),
      (i,j)=> i<4 && j<4 && Math.floor(i/2)===Math.floor(j/2));
  }
}
for (const name of ['Nami OP01-016','Trafalgar Law OP01-047','Shanks OP01-120','Roronoa Zoro OP01-025']) {
  for (const g of grades) {
    const base = 'One Piece '+name+' Alt Art EN'+g;
    compare('onepiece', [' Pre Errata',' Alpha Pre-Errata',' Errata',' Post Errata','',' Pre-Errata / Errata'].map(s=>base+s),
      (i,j)=>i<5 && j<5 && Math.floor(i/2)===Math.floor(j/2));
    if (g) {
      const t = 'One Piece '+name+' Alt Art Pre-Errata'+g;
      const r=E.analyze(t+' EN',{opDb});
      for (const v of [t,t+' JP',t+' EN JP']) {
        for (const opts of [{},{anyGrade:true},{anyLang:true},{anyVariant:true}])
          check('Sprache',!E.soldFilter(r.p,null,opts)(v),t,v,opts);
      }
      check('offen',E.analyze(t,{opDb}).kind==='languageMissing',t);
    }
  }
}
for (const name of ['Jamal Musiala','Lionel Messi','Aaron Judge','Shohei Ohtani','Lewis Hamilton','Max Verstappen']) {
  for (const g of grades) {
    const base='Topps Chrome '+name+' 2025 #81 ';
    compare('topps',['Green /99','Green Lava /99','Green Wave /99','Green Pixel /99','Green Logofractor /99','Green /99 + Base','Green /99 + /150 Blue'].map(s=>base+s+g),
      (i,j)=>i<5 && i===j);
    for (const suffix of ['Green /99 + Base','Green /99 + /150 Blue','Green PSA 10 / 9']) {
      const r=E.analyze(base+suffix+g,{});
      check('offen',r.kind==='multi' && !r.queries,base+suffix+g);
    }
  }
}
console.log(totals, Object.values(totals).reduce((a,b)=>a+b,0), 'Prüfungen,', failures, 'Fehler');
process.exitCode = failures ? 1 : 0;
