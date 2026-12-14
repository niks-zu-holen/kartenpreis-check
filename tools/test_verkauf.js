// Testsammlung für den Verkaufsfilter (welche eBay-Verkäufe zum Angebot zählen) mit echten Fällen vom iPhone.
// Aufruf: node tools/test_verkauf.js   → je Fall: Angebot, dann jeder Verkaufstitel mit ✓ (zählt) / ✗ (zählt nicht)
// Neue Fehlfälle: unten in FAELLE eintragen (Angebotstitel wie das Skript ihn sieht, Verkäufe mit Soll-Ergebnis).
const fs = require('fs');
const path = require('path');
const E = require('../src/engine.js');
const db = E.preparePokemon(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'pokemon_index.json'), 'utf8')));

// [Angebot, Hinweis-Spiel, [[Verkaufstitel, soll zählen?], …]]
const FAELLE = [
  // iPhone 14.12. 02:46, Whatnot: Toedscool AR #080 PSA 10 (JP, Violet ex). Gezählt hatten Gastly, Magikarp, One Piece Luffy.
  ['2023 Pokemon Japanese Sv1V-Violet Ex Toedscool Art Rare PSA GEM MT 10 Violet ex 080 Japanese', 'pokemon', [
    ['2023 POKEMON JAPANESE SV1V-VIOLET EX ART RARE #080 TOEDSCOOL PSA 10', true],
    ['MAGIKARP POKEMON TRIPLET BEAT SV1A ART RARE #080 JP 2023 PSA 10', false],
    ['GASTLY ART RARE POKEMON SV5K WILD FORCE 2024 080 JAPANESE PSA 10', false],
    ['MONKEY D. LUFFY ONE PIECE MOS BURGER PROMO P-080 JP 2024 PSA 10', false],
    ['MONKEY D. LUFFY ONE PIECE MOS BURGER PROMO #080 JP 2024 PSA 10', false],
    ['Pokémon JCC JP Magikarp #080 SV1a 2023 Art Rare PSA 10 Gem Mint', false],
    ['Toedscool 080/078 Violet ex Japanese AR PSA 10', true],
    ['Pokemon Tentagra 080/078 AR Japanisch PSA 10', true],
  ]],
  // iPhone 14.12. 01:57, KaraCardz: Hiroshima's Pikachu 261/SV-P PSA 10 (Sammel-Slab mit 3 Karten zählte mit)
  ["Hiroshima's Pikachu · Scarlet & Violet Promos Pokemon Center · 261/SV-P · Japanisch · PSA 10", 'pokemon', [
    ["PSA 10 Hiroshima's Pikachu 261/SV-P Special Box Promo Pokemon Card Japanese", true],
    ['Hiroshima’s Pikachu #261 Japanese Special Box Pokémon Center PSA 10', true],
    ["Pokémon TCG Hiroshima's Pikachu SV-P Promo 261/SV-P JP Holo PSA 10", true],
    ['PSA 10 Tohoku Hiroshima Fukuoka Pikachu 260 261 289/SV-P Special Box', false],
    ['Pokemon Japanese Raichu 261/SV-P Promo PSA 10', false],
    ['Pikachu 261/SV-P Hiroshima PSA 9', false],
  ]],
  // iPhone 14.12., Vinted: Mew ex 30C 152 PSA 10
  ['Mew ex (30C 152) PSA10', 'pokemon', [
    ['Mew ex 152/128 30C Pokémon EN Illustration Rare PSA 10', true],
    ['Mewtwo ex 152/128 30C PSA 10', false],
  ]],
  // iPhone 14.12. 03:23, Whatnot: FA Electivire VSTAR Universe PSA 10 ohne Nummer (kein Katalogtreffer). Die Suche hatte den
  // Namen verloren („sword shield vstar universe fa PSA 10“), gezählt hatten Charizard, Riolu, Suicune …
  ['Sword & Shield Vstar Universe Fa/Electivire Vstar Universe PSA GEM MT 10 Japanese', 'pokemon', [
    ['FA/CHARIZARD V VSTAR UNIVERSE POKEMON SWSH 2022 211 JAP PSA 10', false],
    ['FA/RIOLU VSTAR UNIVERSE POKEMON SWSH 201 2022 JAPANESE PSA 10', false],
    ['Pokémon Suicune V 215/172 Japanese VSTAR Universe Holo PSA 10 Ultra', false],
    ['2022 POKEMON JAPANESE SWORD & SHIELD VSTAR UNIVERSE #014 CHARIZARD PSA 10', false],
    ['2022 POKEMON JAPANESE VSTAR UNIVERSE FA/CHARIZARD V #211 PSA 10 GEM MT', false],
    ['2022 POKEMON JAPANESE SWORD & SHIELD VSTAR UNIVERSE FA/ELECTIVIRE PSA 10', true],
    ['Elevoltek VSTAR Universe Japanisch PSA 10', true],
    ['Electivire VSTAR Universe Japanese PSA 9', false],
  ]],
  // One Piece: anderes Spiel mit gleicher Nummer zählt nicht; Varianten nur unter sich (14.12.)
  ['Monkey D. Luffy OP01-120 PSA 10', 'onepiece', [
    ['One Piece Monkey D. Luffy OP01-120 Romance Dawn PSA 10', true],
    ['Pokemon Pikachu 120 PSA 10', false],
  ]],
  ['Monkey D. Luffy OP05-119 PSA 10', 'onepiece', [
    ['One Piece Luffy OP05-119 Secret Rare PSA 10', true],
    ['One Piece Luffy OP05-119 Manga Rare PSA 10', false],
    ['One Piece Luffy OP05-119 Alt Art Parallel PSA 10', false],
  ]],
  ['Monkey D. Luffy OP05-119 Manga Alt Art PSA 10', 'onepiece', [
    ['One Piece Luffy OP05-119 Manga Rare PSA 10', true],
    ['One Piece Luffy OP05-119 Super Parallel PSA 10', true],
    ['One Piece Luffy OP05-119 Secret Rare PSA 10', false],
  ]],
  ['Shanks OP01-120 Parallel PSA 10', 'onepiece', [
    ['One Piece Shanks OP01-120 Alt Art PSA 10', true],
    ['One Piece Shanks OP01-120 PSA 10', false],
  ]],
  // Pokémon: 1. Edition, Shadowless, Reverse Holo nur unter sich (14.12.)
  ['Glurak 4/102 Base Set 1. Edition PSA 9', 'pokemon', [
    ['Charizard 4/102 Base Set 1st Edition Holo PSA 9', true],
    ['Charizard 4/102 Base Set Unlimited Holo PSA 9', false],
  ]],
  ['Charizard 4/102 Base Set Unlimited PSA 9', 'pokemon', [
    ['Charizard 4/102 Base Set Holo PSA 9', true],
    ['Charizard 4/102 Base Set 1st Edition Holo PSA 9', false],
    ['Charizard 4/102 Base Set Shadowless PSA 9', false],
  ]],
  ['Pikachu 025/165 151 Reverse Holo PSA 10', 'pokemon', [
    ['Pikachu 025/165 Pokemon 151 Reverse Holo PSA 10', true],
    ['Pikachu 025/165 Pokemon 151 PSA 10', false],
  ]],
];

let ok = 0, bad = 0;
for (const [titel, spiel, verkaeufe] of FAELLE) {
  const r = E.analyze(titel, { hint: { game: spiel }, pokemonDb: db });
  const m = r.pokemon && r.pokemon.ok ? ` → ${r.pokemon.card.en} ${r.pokemon.set.id} #${r.pokemon.card.localId}` : '';
  console.log(`\n${titel}${m}  [${(r.queries || []).join(' | ')}]`);
  const f = E.soldFilter(r.p, r.pokemon);
  for (const [t, soll] of verkaeufe) {
    const ist = f(t);
    if (ist === soll) ok++; else bad++;
    console.log(`  ${ist ? '✓' : '✗'}${ist === soll ? '  ' : ' FALSCH (soll ' + (soll ? '✓' : '✗') + ')'}  ${t}`);
  }
}
console.log(`\n${ok} richtig, ${bad} falsch`);
process.exitCode = bad ? 1 : 0;
