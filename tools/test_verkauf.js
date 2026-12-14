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
  // Set-Prüfung (14.12.): gleiche Karte und Nummer in einem anderen Set. Jahr (PSA-Etikett) und fremder Set-Name sortieren aus;
  // ohne Set-Angabe im Verkauf lässt sich das nicht unterscheiden (zählt).
  ['Charmeleon 24/102 Base Set PSA 9', 'pokemon', [
    ['1999 Pokemon Game Charmeleon 24/102 Base Set PSA 9', true],
    ['1999 POKEMON GAME #24 CHARMELEON PSA 9', true],
    ['2020 Pokemon Sword & Shield Vivid Voltage #024 Charmeleon PSA 9', false],
    ['Charmeleon 024 Vivid Voltage Holo PSA 9', false],
    ['Pokemon Charmeleon 24 Farbenschock PSA 9', false],
    ['Charmeleon 24 Holo PSA 9', true],
  ]],
  ['Pikachu 027/078 Pokemon GO PSA 10', 'pokemon', [
    ['2022 Pokemon Go #027 Pikachu PSA 10', true],
    ['2014 Pokemon XY Furious Fists #27 Pikachu PSA 10', false],
    ['1999 Pokemon Black Star Promo #27 Pikachu PSA 10', false],
    ['Pikachu 027 Furious Fists Holo PSA 10', false],
  ]],
  ['Umbreon VMAX 215/203 Evolving Skies PSA 10', 'pokemon', [
    ['2021 Pokemon Sword & Shield Evolving Skies #215 Umbreon VMAX PSA 10', true],
    ['Umbreon VMAX 215/203 Alt Art Evolving Skies PSA 10', true],
  ]],
  // Sprache aus dem Set (14.12.): Karten, die es nur auf Japanisch gibt, ohne Sprachangabe im Titel → Japanisch;
  // Verkäufe ohne Sprachangabe zählen dann mit, ausdrücklich andere Sprachen nicht
  ["💎PSA 10 Hiroshima's Pikachu P [SV-P 261](Special Box \"Pokemon Center Hiroshima\") [POKE]", 'pokemon', [
    ["Hiroshima's Pikachu 261/SV-P Japanese Promo PSA 10", true],
    ["PSA 10 Hiroshima's Pikachu 261/SV-P Special Box Promo", true],
    ["Hiroshima's Pikachu 261/SV-P Chinese PSA 10", false],
  ]],
  ['Charizard ex 201/165 PSA 10', 'pokemon', [
    ['Charizard ex 201/165 SAR Japanese Pokemon 151 PSA 10', true],
    ['Pokemon Card 151 Charizard ex SAR 201/165 PSA 10', true],
    ['Charizard ex 201/165 SAR Englisch PSA 10', false],
  ]],
  ['Pikachu 025/165 PSA 10', 'pokemon', [ // gibt es auch auf Englisch: bleibt Englisch
    ['Pikachu 025/165 Pokemon 151 PSA 10', true],
    ['Pikachu 025/165 Japanese 151 PSA 10', false],
  ]],
  // Sondernoten (14.12.): Pristine/Perfect/Black Label nur unter sich, normale 10 nur unter sich
  ['Charizard 4/102 Base Set Unlimited CGC Pristine 10', 'pokemon', [
    ['Charizard 4/102 Base Set Holo CGC 10 Pristine', true],
    ['Charizard 4/102 Base Set Holo CGC 10 Gem Mint', false],
    ['Charizard 4/102 Base Set Holo CGC 10', false],
  ]],
  ['Charizard 4/102 Base Set Unlimited CGC 10 Gem Mint', 'pokemon', [
    ['Charizard 4/102 Base Set Holo CGC 10 Gem Mint', true],
    ['Charizard 4/102 Base Set Holo CGC 10', true],
    ['Charizard 4/102 Base Set Holo CGC Pristine 10', false],
    ['Charizard 4/102 Base Set Holo CGC Perfect 10', false],
  ]],
  ['Umbreon VMAX 215/203 Evolving Skies BGS 10 Black Label', 'pokemon', [
    ['Umbreon VMAX 215/203 Evolving Skies BGS 10 Black Label', true],
    ['Umbreon VMAX 215/203 Evolving Skies BGS 10 Pristine', false],
    ['Umbreon VMAX 215/203 Evolving Skies PSA 10', false],
  ]],
  ['Umbreon VMAX 215/203 Evolving Skies BGS 10 Pristine', 'pokemon', [
    ['Umbreon VMAX 215/203 Evolving Skies BGS 10 Pristine', true],
    ['Umbreon VMAX 215/203 Evolving Skies BGS 10 Black Label', false],
  ]],
  ['Charizard 4/102 Base Set Unlimited CGC 10 Gem Mint', 'pokemon', [ // „pristine“ ohne 10 daneben ist Beschreibung
    ['Charizard 4/102 Base Set Holo CGC 10 Gem Mint pristine condition', true],
  ]],
  ['Charizard 4/102 Base Set Unlimited SGC 10 Pristine', 'pokemon', [
    ['Charizard 4/102 Base Set Holo SGC 10 Pristine Gold Label', true],
    ['Charizard 4/102 Base Set Holo SGC 10 Gem Mint', false],
  ]],
  // iPhone 14.12.: „Celebi“ ist kein Nachdruck-Wort („celeb…“), Vivid Voltage ≠ Shining Celebi aus der Classic Collection
  ['Pokémon TCG Celebi 009/185 Vivid Voltage Amazing Rare Holo Englisch PSA 9', 'pokemon', [
    ['Celebi 009/185 Amazing Rare Vivid Voltage PSA 9 Mint', true],
    ['2020 Pokemon SWSH Vivid Voltage Celebi #009 PSA 9', true],
    ['2026 POKEMON 30C EN-30TH CELEBRATION CLASSIC COLLECTION SHINING CELEBI PSA 9', false],
    ['2026 Pokemon 30th Celebration Shining Celebi 106/105 Classic Collection PSA 9', false],
  ]],
  ["Iono's Wattrel 232/Sv-p Scarlet Violet Promo Japanisch Mint PSA 9", null, [
    ["Iono's Wattrel 232/SV-P Japanese Promo PSA 9", true],
    ["Iono's Wattrel 232/SV-P Japanese Promo PSA 10", false],
  ]],
  // Japanische Sets ohne Kartenliste bei TCGdex (14.12.): Karte über Set + Nummer + Namen aus dem Titel
  ['PSA 10 Nachtara VMAX SA 095/069 S6a Japanisch', 'pokemon', [
    ['Umbreon VMAX 095/069 SA Eevee Heroes Japanese PSA 10', true],
    ['PSA 10 Umbreon VMAX 095/069 S6a Japanese Pokemon Card', true],
    ['Umbreon VMAX 215/203 Evolving Skies PSA 10', false],
    ['Umbreon VMAX 095/069 Eevee Heroes Japanese PSA 9', false],
    ['Glaceon VMAX 041/069 Eevee Heroes Japanese PSA 10', false],
    ['Umbreon VMAX 095/069 Eevee Heroes Korean PSA 10', false],
  ]],
  ['Pokémon Marnie #198 Shiny Star V s4a PSA 9 Japanisch 2020 Graded Slab TCG', 'pokemon', [
    ['Marnie 198/190 SR Shiny Star V Japanese PSA 9', true],
    ['Marnie 198/190 SR Shiny Star V Japanese PSA 10', false],
    ['Marnie 169/202 Sword Shield Full Art PSA 9', false],
  ]],
  ['PSA10 - Pikachu (S-P 227)', 'pokemon', [
    ['Pikachu 227/S-P Japanese Promo PSA 10', true],
    ['PSA 10 Pikachu S-P 227 Promo Japanese', true],
    ['Pikachu 227/SV-P Japanese Promo PSA 10', false],
    ['Pikachu 227/S-P Japanese Promo PSA 9', false],
  ]],
  // One Piece mit getrenntem Code (14.12.): „#109 | OP07“ = OP07-109
  ['Monkey D. Luffy #109 | OP07 | Psa 9 | Englisch', null, [
    ['Monkey D. Luffy OP07-109 Leader English PSA 9', true],
    ['One Piece Luffy OP07-109 PSA 9', true],
    ['Monkey D. Luffy OP07-109 PSA 10', false],
    ['Monkey D. Luffy OP05-119 PSA 9', false],
  ]],
  ['Umbreon VMAX 215/203 Evolving Skies PSA 10', 'pokemon', [ // PSA hat keine Sonderstufe
    ['Umbreon VMAX 215/203 Evolving Skies PSA 10 Gem Mint Pristine Condition', true],
  ]],
];

// Ersatzwert (14.12.): ohne Verkäufe mit dieser Note zählen Verkäufe derselben Karte vom selben Grader mit anderer Note
// [Angebot, Spiel, erwartete Ersatz-Suche, [[Verkaufstitel, erwartete Note oder false], …]]
const ERSATZ = [
  ["Hiroshima's Pikachu 261/SV-P Japanisch PSA 10", 'pokemon', 'pikachu 261 PSA', [
    ["PSA 9 Hiroshima's Pikachu 261/SV-P Japanese Promo", 9],
    ["PSA 10 Hiroshima's Pikachu 261/SV-P Japanese Promo", 10],
    ["CGC 9.5 Hiroshima's Pikachu 261/SV-P Japanese Promo", false],
    ['Raichu 261/SV-P Japanese PSA 9', false],
    ["Hiroshima's Pikachu 261/SV-P Japanese", false],
  ]],
  // Pristine 10 ohne Verkäufe: die normale CGC 10 ist die nächste Note (Schlüssel 10), dann 9,5
  ['Charizard 4/102 Base Set Unlimited CGC Pristine 10', 'pokemon', 'charizard 4 CGC', [
    ['Charizard 4/102 Base Set Holo CGC 10 Gem Mint', 10],
    ['Charizard 4/102 Base Set Holo CGC 9.5', 9.5],
    ['Charizard 4/102 Base Set Holo CGC Pristine 10', 10.2],
    ['Charizard 4/102 Base Set Holo PSA 10', false],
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
for (const [titel, spiel, suche, verkaeufe] of ERSATZ) {
  const r = E.analyze(titel, { hint: { game: spiel }, pokemonDb: db });
  const qOk = r.ersatzQuery !== undefined && (!suche || r.ersatzQuery === suche);
  if (qOk) ok++; else bad++;
  console.log(`\nErsatz: ${titel}  [${r.ersatzQuery}]${qOk ? '' : ' FALSCH (soll ' + suche + ')'}`);
  const f = E.soldFilter(r.p, r.pokemon, { anyGrade: true });
  for (const [t, soll] of verkaeufe) {
    const ist = f(t);
    if (ist === soll) ok++; else bad++;
    console.log(`  ${ist}${ist === soll ? '  ' : ' FALSCH (soll ' + soll + ')'}  ${t}`);
  }
}
console.log(`\n${ok} richtig, ${bad} falsch`);
process.exitCode = bad ? 1 : 0;
