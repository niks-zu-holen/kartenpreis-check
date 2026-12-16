// F-007 bis F-012. Offline-Kreuzvergleich nach der eBay-Stichprobe vom 16./17.12.2026.
// Aufruf im Projektordner mit node tools/test_varianten.js nach node tools/test_titel.js.
// Künstliche Kombinationen halten Name, Set, Nummer, Sprache und Note absichtlich konstant.
// Geprüft wird die Trennung der Varianten, unabhängig davon, ob jeder Druck erschienen ist.
// Gleichwertige Schreibweisen und fehlende Angaben prüft tools/test_verkauf.js gesondert.
'use strict';
const E = require('../src/engine.js');
const pokemonDb = E.preparePokemon(require('../data/pokemon_index.json'));
const opDb = E.prepareOnePiece(require('../cache/op_products.json').products, require('../cache/op_prices.json').priceGuides);

const gruppen = {
  topps: {
    namen: ['Lionel Messi', 'Lamine Yamal', 'Kylian Mbappé', 'Jude Bellingham', 'Lennart Karl', 'Erling Haaland', 'Stephen Curry',
      'Michael Jordan', 'LeBron James', 'Shohei Ohtani', 'Mike Trout', 'Aaron Judge', 'Max Verstappen', 'Lewis Hamilton'],
    varianten: ['Base', 'Refractor', 'Gold /50', 'Red /5', 'Green /99', 'Gold Wave /50', 'Mini Diamond /50', 'Auto', 'Patch', 'Image Variation', 'RayWave', 'Members Only'],
    titel: (name, v) => 'Topps Chrome ' + name + ' 2024-25 #17 ' + v + ' PSA 10',
  },
  onepiece: {
    namen: ['Monkey D Luffy OP05-119', 'Nami OP01-016', 'Portgas D Ace OP13-119', 'Boa Hancock OP07-051',
      'Shanks OP01-120', 'Roronoa Zoro OP06-118', 'Trafalgar Law OP05-069', 'Tony Tony Chopper EB01-006'],
    varianten: ['', 'Alt Art', 'Manga', 'Wanted', 'SP', 'PRB01', 'PRB01 Alt Art', 'Treasure Cup Winner', 'Judge', '2nd Anniversary', '3rd Anniversary'],
    titel: (name, v) => 'One Piece ' + name + ' ' + v + ' EN PSA 10',
  },
  pokemon: {
    namen: ['Pikachu 025', 'Bulbasaur 001', 'Charmander 004', 'Squirtle 007', 'Eevee 133', 'Mewtwo 150', 'Magikarp 129', 'Gengar 094',
      'Dragonite 149', 'Snorlax 143', 'Jigglypuff 039', 'Lapras 131', 'Vaporeon 134', 'Jolteon 135', 'Flareon 136', 'Meowth 052'],
    varianten: ['Holo', 'Reverse Holo', 'Master Ball Mirror', 'Poke Ball Mirror', 'Stamped', 'Staff', 'Prerelease', 'Jumbo'],
    titel: (name, v) => 'Pokemon ' + name + '/165 SV2a Japanese ' + v + ' PSA 10',
  },
};

let gesamt = 0, fehler = 0;
for (const [game, { namen, varianten, titel }] of Object.entries(gruppen)) {
  let paare = 0;
  for (const name of namen) {
    for (const variante of varianten) {
      const angebot = titel(name, variante);
      const r = E.analyze(angebot, { pokemonDb, opDb, hint: { game } });
      if (r.p.game !== game || !r.queries?.length) {
        console.error('Kein Vergleich für', angebot, r.kind);
        fehler++;
        continue;
      }
      const passt = E.soldFilter(r.p, r.pokemon);
      for (const andere of varianten) {
        const verkauf = titel(name, andere);
        paare++;
        if (passt(verkauf) !== (variante === andere)) {
          console.error('FALSCH', angebot, '↔', verkauf);
          fehler++;
        }
      }
    }
  }
  console.log(game, namen.length, 'Namen,', varianten.length, 'Varianten,', paare, 'Paare geprüft');
  gesamt += paare;
}
console.log(gesamt, 'Paare,', fehler, 'Fehler');
process.exitCode = fehler ? 1 : 0;
