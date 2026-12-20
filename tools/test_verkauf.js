// Testsammlung für den Verkaufsfilter (welche eBay-Verkäufe zum Angebot zählen) mit echten Fällen vom iPhone.
// Aufruf: node tools/test_verkauf.js   → je Fall: Angebot, dann jeder Verkaufstitel mit ✓ (zählt) / ✗ (zählt nicht)
// Neue Fehlfälle: unten in FAELLE eintragen (Angebotstitel wie das Skript ihn sieht, Verkäufe mit Soll-Ergebnis).
const fs = require('fs');
const path = require('path');
const E = require('../src/engine.js');
const db = E.preparePokemon(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'pokemon_index.json'), 'utf8')));
// One-Piece-Katalog aus dem Zwischenspeicher von test_titel.js (fehlt er: erst „node tools/test_titel.js“ laufen lassen)
const CACHE = path.join(__dirname, '..', 'cache');
const opDb = fs.existsSync(path.join(CACHE, 'op_products.json')) && fs.existsSync(path.join(CACHE, 'op_prices.json'))
  ? E.prepareOnePiece(JSON.parse(fs.readFileSync(path.join(CACHE, 'op_products.json'), 'utf8')).products,
    JSON.parse(fs.readFileSync(path.join(CACHE, 'op_prices.json'), 'utf8')).priceGuides) : null;

// [Angebot, Hinweis-Spiel, [[Verkaufstitel, soll zählen?], …]]
// F-007 (Chrome, 16.12.): Je Gruppe sind alle Drucke verschieden. Auch die Gegenrichtung testen.
// Bei Mysterious Mountains stammt die Erstauflage aus den Artikelmerkmalen.
function kreuzvergleich(spiel, titel) {
  return titel.map((angebot, i) => [angebot, spiel, titel.map((verkauf, j) => [verkauf, i === j])]);
}
// F-059. Die alten Variantenpaare gingen bei fehlender Sprache von EN aus.
// Originale ohne Nachweis müssen jetzt scheitern. Dieselben Paare mit explizitem
// EN prüfen weiterhin Druck, Nummer und Note, unabhängig vom Sprachfilter.
function mitSprachbeleg([a,game,vs]) {
  if (game !== 'onepiece' || !/\b(?:psa|bgs|cgc|tag|sgc)\s*\d/i.test(a)) return [[a,game,vs]];
  const en = s => /\b(?:en|eng|english|englisch|jp|jap|jpn|japan\w*|ko|kr|korean\w*|cn|chinese|de|deutsch|german|fr|french|it|ita|es|spanish)\b/i.test(s) ? s : s+' EN';
  const original = vs.filter(([v]) => en(a)!==a || en(v)!==v);
  if (!original.length) return [[a,game,vs]];
  return [[a,game,original.map(([v]) => [v,false])], [en(a),game,vs.map(([v,s]) => [en(v),s])]];
}
const FAELLE = [
  ['Pokemon Silver Tempest Unown VSTAR EN PSA 10','pokemon',[
    ['Unown VSTAR 066/195 Silver Tempest EN PSA 10',false],
    ['Unown VSTAR 199/195 Silver Tempest EN PSA 10',false]]],
  // F-085 (20.12.) Buchstabe im Namen neben der numerischen Kartennummer.
  ['Pokemon Unown [X] 71/132 Secret Wonders English PSA 9','pokemon',[
    ['Unown X 71/132 Secret Wonders English PSA 9',true],
    ['Unown 71/132 Secret Wonders English PSA 9',true],
    ['Unown Y 71/132 Secret Wonders English PSA 9',false],
    ['Unown [X] 70/132 Secret Wonders English PSA 9',false],
    ['Unown X/28 EX Unseen Forces English PSA 9',false],
    ['Unown X 71/132 2x English PSA 9',false]]],
  ['Pokemon Icognito X 30/105 Neo Destiny Deutsch PSA 10','pokemon',[
    ['Icognito [X] 30/105 Neo Destiny Deutsch PSA 10',true],
    ['Icognito X 30/105 Neo Destiny Deutsch PSA 10',true],
    ['Icognito W 30/105 Neo Destiny Deutsch PSA 10',false]]],
  ['Pokemon Unown A/28 PSA 10','pokemon',[
    ['Unown A/28 Pikachu PSA 10',false],['Lugia A/28 Verborgene Mächte Icognito PSA 10',false],
    ['Unown A/28 14 PSA 10',false],['EX Unseen Forces Holo Unown A PSA 10',true],
    ['Unown A/28 Neo Revelation PSA 10',false],['Unown A/28 Triumphant PSA 10',false],
    ['Unown A/28 2005 PSA 10 Pop 4',true],['Unown A/28 B PSA 10',false]]],
  // F-084 (20.12.) Alle 28 Zeichen in beiden Sprachen in beide Richtungen prüfen.
  ...['Unown','Icognito'].flatMap(name => {
    const de=name==='Icognito', lang=de?'Deutsch':'English', set=de?'EX Verborgene Mächte':'EX Unseen Forces';
    const signs=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ!?'];
    return signs.map(a=>[name+' '+a+'/28 '+set+' '+lang+' PSA 9','pokemon',
      signs.map(b=>[set+' '+name+' ['+b+'] '+lang+' PSA 9',a===b])]);
  }),
  ['Unown A Unseen Forces English PSA 9','pokemon',[
    ['PSA 9 Unown A/28 English',true],['2005 Unown #A EX Unseen Forces PSA 9',true],
    ['Unown A Neo Discovery 14/75 PSA 9',false],['Unown EX Unseen Forces PSA 9',false],
    ['Unown A/28 Japanese PSA 9',false],['Unown A/28 PSA 10',false],
    ['Unown A/28 Reverse Holo PSA 9',false],['Unown A/28 B/28 PSA 9',false],
    ['Unown A/28 Neo Discovery PSA 9',false],['Unown A/28 #B PSA 9',false],
    ['Unown A PSA 9',false],['Unown A EX Unseen Forces 14/75 PSA 9',false]]],
  ['Pokémon Icognito ?/28 EX Verborgene Mächte Deutsch PSA 10','pokemon',[
    ['Icognito #? Verborgene Maechte Deutsch PSA 10',true],
    ['Verborgene Mächte Icognito [!] Deutsch PSA 10',false],
    ['Icognito %3F EX Verborgene Mächte Deutsch PSA 10',true],
    ['Icognito? EX Verborgene Mächte Deutsch PSA 10',false],
    ['Icognito ?/28 English PSA 10',false]]],
  // F-083 (Browser, 20.12.) Ohne eigene Nummer beide Ausgaben bis zur Konfliktprüfung behalten.
  ['Pokémon Shiny Rayquaza GX PSA 9','pokemon',[
    ['Rayquaza GX 160/168 PSA 9',true],['Shiny Rayquaza GX 177a/168 PSA 9',true],
    ['Shiny Rayquaza GX 177a/168 PSA 10',false]]],
  ['Pokemon Shaymin EX 77a Roaring Skies English PSA 10','pokemon',[
    ['Shaymin EX 77a 77 Roaring Skies English PSA 10',false],
    ['Shaymin EX 77a/108 Roaring Skies English PSA 10',true]]],
  // F-082 (TCGScout, 20.12.) Der Buchstabe gehört zur gedruckten Nummer.
  ...kreuzvergleich('pokemon', ['50a','50b'].map(n=>'Pokemon Golduck '+n+' Aquapolis English PSA 10')),
  ...kreuzvergleich('pokemon', ['XY67','XY67a'].map(n=>'Pokemon Jirachi '+n+' XY Black Star Promos English PSA 10')),
  ...kreuzvergleich('pokemon', ['77','77a'].map(n=>'Pokemon Shaymin EX '+n+' Roaring Skies English PSA 10')),
  ['Pokemon Golduck 50a/147 Aquapolis English PSA 10','pokemon',[
    ['Aquapolis #050A Golduck English PSA 10',true],
    ['Golduck 50a/147 Aquapolis English PSA 10',true],
    ['Golduck 50a/144 Aquapolis English PSA 10',false],
    ['Golduck 50b/147 Aquapolis English PSA 10',false],
    ['Golduck 50 Aquapolis English PSA 10',false]]],
  ['Pokemon Jirachi XY67a XY Black Star Promos English PSA 10','pokemon',[
    ['Jirachi XY 067A Black Star Promo English PSA 10',true],
    ['Jirachi XY67 Black Star Promo English PSA 10',false]]],
  // F-081 (TCGScout-Gegenprobe, 19.12.) Jahr und Jubiläum müssen zusammenpassen.
  ['Glurak 4/102 30 Jahre Classic Collection Deutsch PSA 10','pokemon',[
    ['Glurak 4/102 30 Jahre Classic Collection 2021 Deutsch PSA 10',false],
    ['Glurak 4/102 25th Classic Collection 2026 Deutsch PSA 10',false],
    ['Glurak 4/102 30th Celebrations Classic Collection 2026 Deutsch PSA 10',true]]],
  // F-080 (Titelkontrolle, 19.12.) Die japanische Decknummer ist kein CP3-Beleg.
  ['Lugia ex EX Holo Japanisch Pokemon TCG Classic: Venusaur 017/032 2023 PSA 9','pokemon',[
    ['Lugia ex 017/032 Pokemon TCG Classic Japanese PSA 9',true],
    ['Pokemon TCG Classic Lugia ex 17/32 JP PSA 9',true],
    ['Lugia ex 017/032 CP3 Japanese PSA 9',false],
    ['Lugia ex 017/032 30th Classic Collection Japanese PSA 9',false],
    ['Lugia ex 017/034 Pokemon TCG Classic Japanese PSA 9',false],
    ['Lugia ex 017/032 Pokemon TCG Classic English PSA 9',false],
    ['Venusaur 017/032 Pokemon TCG Classic Japanese PSA 9',false]]],
  // F-079 (TCGScout, 19.12.) Exakter japanischer Name, Set und Nummer.
  ['リザードン 30th CELEBRATION 137/103 ポケモンカード PSA 10','pokemon',[
    ['リザードン 30th CELEBRATION 137/103 ポケモンカード PSA 10',true],
    ['Pokemon Charizard 137/103 Japanese M6a PSA 10',true],
    ['ゲンガー 30th CELEBRATION 137/103 ポケモンカード PSA 10',false],
    ['リザードン 30th CELEBRATION 136/103 ポケモンカード PSA 10',false]]],
  ['Lugia 30th Celebration Pokemon Deutsch Holo PSA 10','pokemon',[
    ['Lugia 9/111 Neo Genesis Deutsch PSA 10',false]]],
  // F-078 (TCGScout, 19.12.) Ein einziger deutscher Jubiläumsdruck.
  ['Glurak 30th Celebration Pokemon Deutsch Holo PSA 10','pokemon',[
    ['Glurak 4/102 30 Jahre Klassische Sammlung PSA 10 Deutsch',true],
    ['Glurak 4/102 Grundset Holo PSA 10 Deutsch',false],
    ['Pokemon Glurak 4/102 Celebrations Classic Collection PSA 10 Deutsch',false]]],
  // F-077 (TCGScout, 19.12.) Der Name allein belegt keine Originalnummer.
  ['Birthday Pikachu 24/53 Celebrations Holo English PSA 10','pokemon',[
    ['Pokemon Birthday Pikachu 24/53 Celebrations Classic Collection English PSA 10',true],
    ['Pokemon Birthday Pikachu 4/102 Celebrations Classic Collection English PSA 10',false],
    ['Pokemon Birthday Pikachu 24/102 Celebrations Classic Collection English PSA 10',false]]],
  ['Pokemon Pikachu 085/225 SVP Black Star Promos English PSA 9','pokemon',[
    ['Pikachu 085/225 SVP Black Star Promos English PSA 9',true],
    ['Pikachu with Grey Felt Hat SVP 085 English PSA 9',true],
    ['Pikachu 225/225 SVP Black Star Promos English PSA 9',false],
    ['Pikachu 085/165 English PSA 9',false]]],
  // F-076 (TCGScout, 19.12.) Nummer und Setgröße auch bei gleichem Namen trennen.
  ['Pokemon Xerneas EX 97/146 XY English NM','pokemon',[
    ['Pokemon Xerneas EX XY 97/146 English NM',true],
    ['Pokemon Xerneas EX 146/146 XY English NM',false]]],
  ['Pokemon Glumanda 98/97 EX Drache Deutsch NM','pokemon',[
    ['Glumanda EX Drache 98/97 Deutsch NM',true],
    ['Glumanda Expedition 97/165 Deutsch NM',false]]],
  // F-075 (TCGScout, 19.12.) Die Classic-Decks von 2023 sind keine Jubiläumsdrucke.
  ['Pokemon Lugia ex 017/034 CGC 9 Mint Holo Classic Collection 2023 PSA BGS AOG TAG','pokemon',[
    ['Pokemon TCG Classic Lugia ex 017/034 CGC 9',true],
    ['Lugia ex 17/34 Classic Collection CGC 9',true],
    ['Lugia 9/111 Neo Genesis 30 Jahre Classic Collection CGC 9',false],
    ['Lugia 029/030 30th Classic Collection CGC 9',false],
    ['Lugia ex 017/100 Classic Collection CGC 9',false],
    ['Lugia ex 017/034 CGC 10',false],
    ['Lugia ex Classic Collection 30 Jahre CGC 9',false],
    ['Ho-Oh ex 017/034 TCG Classic CGC 9',false]]],
  ['Lugia 9/111 30 Jahre Classic Collection CGC 9','pokemon',[
    ['Lugia ex 017/034 Classic Collection CGC 9',false],
    ['Lugia ex 2023 Classic Collection CGC 9',false],
    ['Lugia 029/030 30th Classic Collection CGC 9',true],
    ['Lugia 028/030 30th Classic Collection CGC 9',false]]],
  ['Glurak 4/102 30 Jahre Classic Collection PSA 10 Deutsch','pokemon',[
    ['Pokemon Glurak 001/030 30 Jahre PSA 10 Deutsch',true],
    ['Glurak 4/102 30 Jahre Klassische Sammlung PSA 10 Deutsch',true],
    ['Glurak 4/102 Celebrations Classic Collection PSA 10 Deutsch',false]]],
  // F-073 (Härtetest, 18.12.) Bundle ist hier Teil des englischen Pokémon-Namens.
  ['Pokemon Iron Bundle SVP 066 EN Pokemon Center Stamped PSA 9','pokemon',[
    ['Pokemon Iron Bundle SVP 066 EN PC Stamp PSA 9',true],
    ['Pokemon Iron Bundle SVP 066 EN PC Stamp PSA 9 Bundle',false],
    ['Pokemon Iron Bundle SVP 066 EN PC Stamp PSA 9 + Booster Bundle',false],
    ['Pokemon Iron Bundle SVP 066 EN Unstamped PSA 9',false]]],
  // F-072 (Chrome, 18.12.) Die Karte mit und ohne Center-Stempel trägt dieselbe Nummer.
  ...['Snorlax SVP 051','Charmander SVP044','Magneton SVP 159','Eevee SVP173'].flatMap(name =>
    ['', ' PSA 9'].flatMap(g => {
      const t = 'Pokemon '+name+' EN'+g;
      return [[t+' Pokemon Center Stamped','pokemon',[[t+' Pokémon Center Logo',true],[t+' PC Stamp',true],
        [t+' Pokemon Center Exclusive',true],[t+' No Stamp',false],[t+' Stamped',false],[t,false],[t+' GameStop Stamped',false]]],
        [t+' Unstamped','pokemon',[[t+' Ohne Stempel',true],[t+' No Stamp',true],[t+' Pokemon Center Stamped',false],[t,false]]]];
    })),
  // F-070 (Chrome, 18.12.) Mehrere Parallelen mit Pluszeichen im selben Angebot.
  ...['Jamal Musiala','Lewis Hamilton','Aaron Judge'].map(name => {
    const t='2020-21 Topps Chrome '+name+' #81 Green /99';
    return [t,'topps',[[t,true],[t+' + Base',false],[t+' + /150 Green',false]]];
  }),
  // F-069 (eBay, 18.12.) Nami Pre-Errata zählte einen Errata-Verkauf zu 996,30 €.
  ...['Nami OP01-016', 'Trafalgar Law OP01-047', 'Shanks OP01-120'].flatMap(name =>
    ['', ' PSA 10'].flatMap(g => {
      const t = 'One Piece '+name+' Alt Art EN'+g;
      return [[t+' Alpha Pre-Errata','onepiece',[[t+' PRE ERRATA',true],[t+' PreErrata',true],
        [t+' Post-Errata',false],[t+' Errata',false],[t,false],[t+' Pre Errata / Errata',false]]],
        [t+' Errata','onepiece',[[t+' Post Errata',true],[t+' Errata',true],[t+' Pre-Errata',false],[t,false]]],
        [t,'onepiece',[[t,true],[t+' Pre-Errata',false],[t+' Errata',false]]]];
    })),
  // F-068 (lokaler Browser, 18.12.) IT-1 ist eine Nummer. Ein separates IT ist eine Sprache.
  ['2024 Topps Chrome F1 George Russell Inside Trax IT1 English PSA 10','topps',[
    ['Topps Chrome 2024 George Russell Inside Trax #IT-1 PSA 10',true],
    ['Topps Chrome 2024 George Russell Inside Trax IT-1 EN PSA 10',true],
    ['Topps Chrome 2024 George Russell Inside Trax #IT-1 IT PSA 10',false]]],
  // F-065 (Chrome, 18.12.) Formel 1 ist keine Kartennummer. Team und Insert gehören nicht zum Namen.
  ['Topps Chrome Formel 1 2025 No. 102 Max Verstappen Grand Prix Winner Refractor','topps',[
    ['2025 Topps Chrome F1 Max Verstappen #102 Refractor',true],
    ['2024 Topps Chrome F1 Max Verstappen #102 Refractor',false],
    ['2025 Topps Chrome F1 Max Verstappen #101 Refractor',false]]],
  ['Topps Chrome F1 2024 Max Verstappen Oracle Red Bull Racing #5 Refractor','topps',[
    ['Topps Chrome Formula One 2024 Max Verstappen #5 Refractor',true],
    ['Topps Chrome F1 2024 Max Verstappen/Hadjar #5 Refractor',false],
    ['Topps Chrome F1 2024 Max Verstappen #5 Logofractor Refractor',false]]],
  ['2024 Topps Chrome Formula 1 Inside Trax IT1 George Russell PSA 10','topps',[
    ['2024 Topps Chrome F1 George Russell Inside Trax #IT-1 PSA 10',true],
    ['2024 Topps Chrome F1 George Russell Inside Trax IT2 PSA 10',false],
    ['2024 Topps Chrome F1 George Russell #1 PSA 10',false]]],
  ['Topps Chrome Formula 1 Lewis Hamilton Podium PSA 10','topps',[
    ['Topps Chrome F1 Lewis Hamilton Podium PSA 10',true],
    ['Topps Chrome F1 Lewis Hamilton Camber PSA 10',false]]],
  // F-063 (Chrome, 18.12.) Die Note folgt direkt auf AGS, PSA ist ein Suchwort.
  ...[['Topps Chrome Max Verstappen #152','topps'],['One Piece Nami OP01-016 EN','onepiece'],
      ['Pokémon Pikachu 025/165 English','pokemon']].map(([t,g]) =>
    [t+' PSA AGS 9.5',g,[[t+' AGS 9.5',true],[t+' PSA 9.5',false],[t+' AGS 9',false]]]),
  // F-061 (Chrome, 18.12.) Niederländisches Merkmal „Kaartnummer“ enthält 240/150.
  ['Pokémon Shiny Rayquaza GX PSA 9 MINT 240/150','pokemon',[
    ['2018 Pokémon Rayquaza GX #177a/168 Shiny Hidden Fates Full Art PSA 9',false],
    ['Rayquaza GX 240/150 Japanese PSA 9',true],
  ]],
  // F-060 (Chrome, 18.12.) Aktionsdrucke mit derselben P-Nummer.
  ...kreuzvergleich('onepiece',['','College Basketball US Voyage','US Voyage','Treasure Cup'].map(v =>
    'One Piece Monkey D Luffy P-055 '+v+' Promo EN PSA 10')),
  ['2026 One Piece Monkey D. Luffy College Basketball US Voyage Promo #P-055 PSA 10 EN','onepiece',[
    ['One Piece Luffy P-055 Promo English PSA 10',false],
    ['One Piece Luffy P-055 College Basketball English PSA 10',true],
    ['One Piece Luffy P-055 College-Basketball US-Voyage English PSA 10',true],
  ]],
  // F-059 (Chrome, 18.12.) Die Sprache des japanischen Verkaufs fehlte im Titel.
  ['PSA One Piece EN Monkey D. Luffy OP13-118 Manga Alt Art PSA 10 2025','onepiece',[
    ['2025 One Piece Monkey D. Luffy Manga Art SSP #OP13-118 PSA 10 GEM MINT',false],
    ['2025 One Piece Monkey D. Luffy Manga Art SSP #OP13-118 PSA 10 GEM MINT English',true],
    ['2025 One Piece Monkey D. Luffy Manga Art SSP #OP13-118 PSA 10 GEM MINT Japanese',false],
    ['One Piece Luffy Manga OP13-118 PSA 10 English from Japan',true],
  ]],
  ['One Piece Luffy Manga OP13-118 PSA 10 Japanese','onepiece',[
    ['One Piece Luffy Manga OP13-118 PSA 10 from Japan',false],
    ['One Piece Luffy Manga OP13-118 PSA 10 Japanese from JP',true],
  ]],
  // F-058 (Chrome, 18.12.) Der erste Grader steht ohne Note am Titelanfang.
  ...[['One Piece TCG EN Monkey D. Luffy OP13-118 Manga Alt Art','onepiece','PSA','10'],
      ['Pokémon Pikachu 025/165 English','pokemon','BGS','9.5'],
      ['Topps Chrome Jamal Musiala #81','topps','PSA','9']].map(([t,game,f,g]) => [
    f+' '+t+' '+f+' '+g,game,[[t+' '+f+' '+g,true],[t,false],[t+' '+f+' 8',false]],
  ]),
  // F-057 (Chrome, 18.12.) Messeausgabe mit Aufdruck, Event vor oder nach dem Spieler.
  ...kreuzvergleich('topps',['','National Chicago','Japan Edition'].map(x =>
    '2023 Topps Chrome UCL Jamal Musiala Refractor '+x)),
  ['2023 Topps Chrome UCL National Chicago Exklusiv JAMAL MUSIALA Refractor München','topps',[
    ['2023 Topps Chrome UCL Jamal Musiala Refractor National Chicago',true],
    ['2023 Topps Chrome UCL The National Chicago Exclusive Jamal Musiala Refractor',true],
    ['2023 Topps Chrome UCL Jamal Musiala Refractor',false],
    ['2023 Topps Chrome UCL National Chicago Jamal Lewis Refractor',false],
    ['2025 Topps Chrome UCL National Chicago Jamal Musiala Refractor',false],
    ['2023 Topps Chrome UCL Jamal Musiala Refractor Chicago National',true],
    ['2023 Topps Chrome UCL Jamal Musiala National Team Refractor',false],
  ]],
  // F-056 (Chrome, 18.12.) Gleiche Farbe und Auflage, anderes Muster.
  ...kreuzvergleich('topps', ['Green','Green Pixel','Green Wave','Green Pulsar'].map(x =>
    'Topps Chrome Bundesliga Jamal Musiala '+x+' Refractor /99')),
  ['Topps Chrome Bundesliga Jamal Musiala FC Bayern München Grün Pixel Refractor /99','topps',[
    ['Topps Chrome Bundesliga Green Pixel Refractor Jamal Musiala /99',true],
    ['Topps Chrome Bundesliga Jamal Musiala Green-Pixel Refractor /99',true],
    ['Topps Chrome Bundesliga Jamal Musiala Green Refractor /99',false],
    ['Topps Chrome Bundesliga Jamal Musiala Grün Pixel /50',false],
  ]],
  // F-055 (Chrome, 18.12.) „Customer Card“ im Titel, als Fanmade beschrieben.
  ...[['One Piece Boa Hancock OP07-051 Japanisch','onepiece'],
      ['Pokémon Pikachu 025/165 English','pokemon'],
      ['Topps Chrome Jude Bellingham #22 PSA 10','topps']].map(([t,game]) => [t,game,[
    ...['Customer Card','Customer-Karte','Custom Cards','Customkarten'].map(s => [t+' '+s,false]),
    [t,true],
  ]]),
  ...[
  // F-053 (Gegenproben zum Glurak-Slab, 18.12.) Die zweite Note kann das Autogramm bewerten.
  ...[['Pokémon Glurak ex 199/165 Deutsch BGS 8.5','pokemon'],
      ['Pokémon Pikachu 025/165 English','pokemon'],
      ['One Piece Nami OP01-016 PSA 10','onepiece'],
      ['Topps Chrome Jude Bellingham #22 PSA 10','topps']].map(([t,game]) => [t,game,[
    ...['Signed','Auto 10','Auto10','handsigniert','Signatur','Signature','mit Unterschrift','Autogramm','hand signed'].map(s => [t+' '+s,false]),
    ...['','nicht signiert','unsigned','non-auto','ohne Autogramm','no signature'].map(s => [t+' '+s,true]),
  ]]),
  ['Topps Chrome Jude Bellingham #22 Auto PSA 10','topps',[
    ['Topps Chrome Jude Bellingham #22 PSA 10 handsigniert',true],
    ['Topps Chrome Jude Bellingham #22 PSA 10 non-auto',false],
    ['Topps Chrome Jude Bellingham #22 PSA 10 ohne Autogramm',false],
  ]],
  ['One Piece Nami OP01-016 Signature PSA 10','onepiece',[
    ['One Piece Nami OP01-016 PSA 10 Signatur',true],
    ['One Piece Nami OP01-016 PSA 10 nicht signiert',false],
  ]],
  // F-052 (Chrome, 18.12.) PSA-Label 2024-25, Titel mit Leerzeichen und eigener Kartennummer.
  ['Lamine Yamal #17 FC Barcelona Topps Now UCL 2024 25 PSA 10','topps',[
    ['2023-24 Topps Now UCL Lamine Yamal #17 PSA 10',false],
    ['2024-25 Topps Now UCL Lamine Yamal #17 PSA 10',true],
    ['2024/25 Topps Now UCL Lamine Yamal #18 PSA 10',false],
    ['2024 Topps Now UCL Lamine Yamal #17 PSA 10',true],
  ]],
  ['2024/25 Topps Chrome UCL Jude Bellingham #7 PSA 10','topps',[
    ['2023 24 Topps Chrome UCL Jude Bellingham #7 PSA 10',false],
    ['2024 25 Topps Chrome UCL Jude Bellingham #7 PSA 10',true],
    ['2023 2024 Topps Chrome UCL Jude Bellingham #7 PSA 10',false],
    ['2024 2025 Topps Chrome UCL Jude Bellingham #7 PSA 10',true],
  ]],
  ['Topps Chrome Aaron Judge 2024 25 PSA 10','topps',[
    ['2024 Topps Chrome Aaron Judge #25 PSA 10',true],
    ['2024 Topps Chrome Aaron Judge #23 PSA 10',false],
  ]],
  // F-051 (18.12.) Nummern aus der Bildauswahl für Pokémon GO und Strahlende Sterne.
  ['Pokemon GO Mewtwo VSTAR EN PSA 10 #079/078','pokemon',[
    ['Pokemon GO Mewtwo VSTAR EN 079/078 PSA 10',true],
    ['Pokemon GO Mewtwo VSTAR EN 031/078 PSA 10',false],
    ['Pokemon GO Mewtwo VSTAR JP 079/071 PSA 10',false],
  ]],
  ['Pokemon Brilliant Stars Arceus VSTAR EN PSA 10 #176','pokemon',[
    ['Pokemon Brilliant Stars Arceus VSTAR 176/172 EN PSA 10',true],
    ['Pokemon Brilliant Stars Arceus VSTAR 184/172 EN PSA 10',false],
  ]],
  // F-050 (18.12.) Bei Auswahl einer Katalognummer müssen Nummer und Nenner stimmen.
  ['Pokemon 151 Charizard ex PSA 10 EN #199','pokemon',[
    ['Pokemon 151 Charizard ex 199/165 EN PSA 10',true],
    ['Pokemon 151 Charizard ex 183/165 EN PSA 10',false],
    ['Pokemon 151 Charizard ex 199/198 EN PSA 10',false],
    ['Pokemon 151 Charizard ex PSA 10 EN',false],
  ]],
  // F-049 (18.12.) Ein unvollständiges Angebot erlaubt zunächst beide Auflagen zur Bildprüfung.
  ['Topps Chrome Aaron Judge Green #17 PSA 10','topps',[
    ['Topps Chrome Aaron Judge Green 12/50 #17 PSA 10',true],
    ['Topps Chrome Aaron Judge Green 8/99 #17 PSA 10',true],
    ['Topps Chrome Aaron Judge Green 8/99 #18 PSA 10',false],
  ]],
  ['Topps Chrome Aaron Judge Green /50 #17 PSA 10','topps',[
    ['Topps Chrome Aaron Judge Green 12/50 #17 PSA 10',true],
    ['Topps Chrome Aaron Judge Green 8/99 #17 PSA 10',false],
  ]],
  // F-048 (Chrome, 17./18.12.): Die Japan Edition bekam fünf reguläre Wonderkids-Verkäufe.
  ['Lamine Yamal Rookie Wonderkids Topps Chrome UCC 2023/24 Japan Edition PSA 10','topps',[
    ['2023-24 Topps Chrome UCC Wonderkids Lamine Yamal PSA 10',false],
    ['Lamine Yamal RC Wonderkids PSA 10 - Barcelona - 2023-24 Topps Chrome UCC',false],
    ['Topps Chrome UCC 2023-24 Japan Ed. Lamine Yamal Wonderkids PSA 10',true],
    ['Lamine Yamal Wonderkids Topps Chrome UCC 2023/24 Japanese Edition PSA 10',true],
    ['Lamine Yamal Wonderkids Topps Chrome UCC 2023/24 Japan Edition Auto PSA 10',false],
  ]],
  ['Lamine Yamal RC PSA 10 Wonderkids Barcelona Topps Chrome UCC 2023-24','topps',[
    ['Lamine Yamal Rookie Wonderkids Topps Chrome UCC 2023/24 Japan Edition PSA 10',false],
    ['2023-24 Topps Chrome UCC Lamine Yamal Wonderkids PSA 10',true],
  ]],
  ['Topps Chrome 2024 Japan Edition Shohei Ohtani #17','topps',[
    ['2024 Topps Chrome Shohei Ohtani Japan Edition #17',true],
    ['2024 Topps Chrome Shohei Ohtani #17',false],
    ['2024 Topps Chrome Japan Edition Aaron Judge #17',false],
    ['2024 Topps Chrome Japan Edition Shohei Ohtani #18',false],
  ]],
  // F-044 (Chrome, 17.12.): Der PRB02-Verkauf mit SR zählte bei SEC ohne Jahresangabe.
  ['One Piece Roronoa Zoro OP06-118 Wings of the Captain SEC PSA 10 EN','onepiece',[
    ['PSA 10 2025 One Piece CCG Roronoa Zoro Full Art Foil SR OP06-118 EN',false],
    ['Roronoa Zoro OP06-118 Super Rare PSA 10 EN',false],
    ['Roronoa Zoro OP06-118 Secret Rare PSA 10 EN',true],
    ['Roronoa Zoro OP06-118 SEC SR PSA 10 EN',false],
    ['Roronoa Zoro OP06-118 Wings of Captain EN 2024 PSA 10',true],
  ]],
  ['One Piece Luffy OP05-119 SR-P PSA 10 JP','onepiece',[
    ['Luffy OP05-119 SEC-P PSA 10 JP',false],
    ['Luffy OP05-119 Secret Rare Parallel PSA 10 JP',false],
    ['Luffy OP05-119 Super Rare Parallel PSA 10 JP',true],
  ]],
  ['One Piece Luffy OP05-119 SEC SR PSA 10 JP','onepiece',[
    ['Luffy OP05-119 PSA 10 JP',false],
  ]],
  // F-041 (eBay, 17.12.2026) Bei gleichsprachigen One-Piece-Slabs abweichende Druckjahre ausschließen
  ['RORONOA ZORO ONE PIECE OP06-WINGS OF THE CAPTAIN EN 2024 118 PSA 10','onepiece',[
    ['PSA 10 2025 One Piece CCG Roronoa Zoro Full Art Foil SR OP06-118 EN',false],
    ['RORONOA ZORO ONE PIECE OP06-118 WINGS OF THE CAPTAIN 2024 ENGLISH PSA 10',true],
    ['Roronoa Zoro OP06-118 SEC One Piece Wings of the Captain - PSA 10 Gem Mint',true],
  ]],
  ['PSA 10 2025 One Piece CCG Roronoa Zoro Full Art Foil SR OP06-118 EN','onepiece',[
    ['RORONOA ZORO ONE PIECE OP06-WINGS OF THE CAPTAIN EN 2024 118 PSA 10',false],
  ]],
  ['2024 One Piece Nami OP01-016 Japanese PSA 10','onepiece',[
    ['2025 Nami OP01-016 Japanese PSA 10',false],
    ['2024 Nami OP01-016 Japanese PSA 10',true],
    ['Nami OP01-016 Japanese PSA 10',true],
  ]],
  // F-040 (eBay, 17.12.2026) PRB-Nummer auch bei The Best mit Bandangabe verlangen
  ['PSA 10 2025 One Piece CCG Roronoa Zoro Full Art Foil SR OP06-118 EN Premium Booster -The Best- Vol. 2','onepiece',[
    ['2024 One Piece The Best Roronoa Zoro Secret Rare #OP06-118 PSA 10 GEM MINT',false],
    ['Bandai One Piece Card Game Roronoa Zoro Foil Promo OP06-118 PRB02 PSA 10',true],
    ['Roronoa Zoro OP06-118 PRB01 PSA 10',false],
    ['Roronoa Zoro OP06-118 The Best PSA 10',false],
  ]],
  ['Roronoa Zoro OP06-118 The Best PSA 10','onepiece',[
    ['Roronoa Zoro OP06-118 PRB02 PSA 10',false],
    ['Roronoa Zoro OP06-118 PRB01 PSA 10',false],
  ]],
  ['One Piece Nami OP01-016 PRB02 PSA 10','onepiece',[
    ['Nami OP01-016 The Best Volume 2 PSA 10',true],
    ['Nami OP01-016 The Best Vol. 1 PSA 10',false],
    ['Nami OP01-016 The Best PSA 10',false],
  ]],
  // F-039 (eBay, 17.12.2026) Individuelle Crimps und Fehlschnitte aus dem Preisvergleich nehmen
  ['Pokemon Evoli 133/165 Deutsch','pokemon',[
    ['Pokemon Evoli 133/165 Deutsch Crimp Error',false],
    ['Pokemon Evoli 133/165 Deutsch',true],
  ]],
  ['One Piece Nami OP01-016 English PSA 10','onepiece',[
    ['One Piece Nami OP01-016 English PSA 10 Miscut',false],
    ['One Piece Nami OP01-016 English PSA 10',true],
  ]],
  ['Topps Chrome 2026 Shohei Ohtani #1','topps',[
    ['Topps Chrome 2026 Shohei Ohtani #1 Crimped',false],
    ['Topps Chrome 2026 Shohei Ohtani #1',true],
  ]],
  // F-038 (eBay, 17.12.2026) Kalenderkarten und Pokémon Together von anderen Stempeln trennen
  ...kreuzvergleich('pokemon',[
    'Pokemon Evoli 133/165 Deutsch',
    'Pokemon Evoli 133/165 Deutsch Weihnachtskalender',
    'Pokemon Evoli 133/165 Deutsch Gemeinsam Post Event',
    'Pokemon Evoli 133/165 Deutsch Stamp',
  ]),
  ['Pokémon TCG Evoli Holo 133/165 KP 70 Weihnachtskalender 2025 DE','pokemon',[
    ['Evoli 133/165 Deutsch Snowflake Stamp',true],
    ['Evoli 133/165 Deutsch Adventskalender',true],
    ['Evoli 133/165 Deutsch Schneeflocke',true],
    ['Evoli 133/165 Deutsch Snowflake Stamp Sealed',false],
    ['Evoli 133/165 Deutsch Pokemon Center Stamp',false],
  ]],
  ['Pokemon Pikachu 025/165 English Pokemon Together PSA 10','pokemon',[
    ['Pikachu 025/165 English Pokemon Together Stamp PSA 10',true],
    ['Pikachu 025/165 English Holiday Calendar PSA 10',false],
    ['Pikachu 025/165 English PSA 10',false],
  ]],
  // F-037 (eBay, 17.12.2026) Perspectives als Insert vom Topps-Spielernamen trennen
  ['2026 Topps Chrome Update Shohei Ohtani Perspectives Geometric Refractor #P-20','topps',[
    ['2026 Topps Chrome Update Shohei Ohtani #P-20 Perspectives Geometric Refractor',true],
    ['2026 Topps Chrome Update Shohei Ohtani Perspectives Geometric Refractor Dodgers',true],
    ['2026 Topps Chrome Update Shohei Ohtani Geometric Refractor #P-20',true],
    ['2026 Topps Chrome Update Shohei Ohtani Geometric Refractor #P-21',false],
    ['2026 Topps Chrome Update Shohei Ohtani Geometric Refractor',false],
  ]],
  ['2026 Topps Chrome Update Shohei Ohtani Geometric Refractor #1','topps',[
    ['2026 Topps Chrome Update Shohei Ohtani Perspectives Geometric Refractor Dodgers',false],
    ['2026 Topps Chrome Update Shohei Ohtani Geometric Refractor #1',true],
  ]],
  ['2026 Topps Chrome Shohei Ohtani 1991 Topps Baseball #91CB-1 Geometric Refractor','topps',[
    ['2026 Topps Chrome Update Shohei Ohtani #P-20 Perspectives Geometric Refractor',false],
    ['2026 Topps Chrome Update Shohei Ohtani Perspectives Geometric Refractor #P-20',false],
    ['2026 Topps Chrome Update Shohei Ohtani Perspectives Geometric Refractor Dodgers',false],
    ['2026 Topps Chrome Shohei Ohtani Geometric Refractor 91CB-1',true],
  ]],
  // F-036 (eBay, 17.12.2026) Chrome Update und reguläre Topps-Drucke auch bei gleicher Nummer trennen
  ...kreuzvergleich('topps', [
    '2026 Topps Chrome Shohei Ohtani Geometric Refractor #1',
    '2026 Topps Chrome Update Shohei Ohtani Geometric Refractor #1',
    '2026 Topps Update Shohei Ohtani Geometric Refractor #1',
  ]),
  ...kreuzvergleich('topps', [
    '2026 Topps Shohei Ohtani #1',
    '2026 Topps Update Shohei Ohtani #1',
  ]),
  ['2026 Topps Chrome Shohei Ohtani Geometric Refractor','topps',[
    ['2026 Topps Chrome Update Shohei Ohtani Perspectives Geometric Refractor Dodgers',false],
    ['2026 Topps Chrome Update Shohei Ohtani #P-20 Perspectives Geometric Refractor',false],
    ['2026 Topps Chrome Update Shohei Ohtani Perspectives Geometric Refractor #P-20',false],
  ]],
  ['2025 Topps Chrome Update Aaron Judge #12 PSA 10','topps',[
    ['Aaron Judge 2025 Topps Update Chrome #12 PSA 10',true],
    ['Aaron Judge 2025 Topps Chrome #12 PSA 10',false],
    ['Aaron Judge 2025 Topps Chrome Update #13 PSA 10',false],
  ]],
  // F-035 (eBay-Titel und Gegenproben, 17.12.2026) Koreanisches KO nach One-Piece-Setcodes als Sprachangabe auswerten
  ['One Piece Boa Hancock OP07-051 SP OP09 KO PSA 10','onepiece',[
    ['Boa Hancock OP07-051 SP Korean PSA 10',true],
    ['Boa Hancock OP07-051 SP English PSA 10',false],
    ['Boa Hancock OP07-051 SP PSA 10',false],
  ]],
  ['One Piece Boa Hancock OP07-051 SP English PSA 10','onepiece',[
    ['One Piece Boa Hancock OP07-051 SP OP09 KO PSA 10',false],
  ]],
  // F-034 (eBay-Titel und Gegenproben, 17.12.2026) Bei Topps 50/50 Serie, Ereignis, Nummer und Auflage getrennt lesen
  ['2024 Topps Chrome 50/50 Shohei Ohtani HR #30 Refractor LA Dodgers','topps',[
    ['2024 Topps Chrome Shohei Ohtani #30 Refractor /50',false],
    ['Topps Chrome 50/50 Shohei Ohtani HR #30 Refractor',true],
    ['Topps Chrome 50/50 Shohei Ohtani SB #30 Refractor',false],
    ['Topps Chrome 50/50 Shohei Ohtani #30 Refractor',false],
  ]],
  ['2024 Topps Chrome 50/50 Shohei Ohtani #43 HR #27 Refractor Dodgers NM','topps',[
    ['Topps Chrome 50/50 Shohei Ohtani HR #27 #43 Refractor',true],
    ['Topps Chrome 50/50 Shohei Ohtani #43 Refractor',true],
    ['Topps Chrome 50/50 Shohei Ohtani #43 HR #26 Refractor',false],
    ['Topps Chrome 50/50 Shohei Ohtani #43 HR #27 Refractor /99',false],
  ]],
  // F-033 (eBay-Titel und Gegenproben, 17.12.2026) Topps-Doppelkarten aus Einzelvergleichen herausfiltern
  ['2026 Topps Chrome Baseball Shohei Ohtani Refractor #1 Dodgers','topps',[
    ['2025 Topps Chrome Platinum Shohei Ohtani & Sandy Koufax Refractor',false],
    ['Shohei Ohtani [Refractor] #91CB-1 2026 Topps Chrome 1991',false],
    ['2026 Topps Chrome Baseball Shohei Ohtani Refractor #1 Dodgers',true],
  ]],
  ['Topps Chrome Lionel Messi #7 Refractor','topps',[
    ['Topps Chrome Lionel Messi & Cristiano Ronaldo #7 Refractor',false],
    ['Topps Chrome Lionel Messi #7 Refractor',true],
  ]],
  // F-032 (eBay-Titel und Gegenproben, 17.12.2026) Wrecking Crew und Teamnamen im Topps-Spielernamen erkennen
  ['2026 Topps Chrome Shohei Ohtani Wrecking Crew Refractor #WC-2 Dodgers','topps',[
    ['2026 Topps Chrome Shohei Ohtani Refractor #WC-2',true],['2026 Topps Chrome Shohei Ohtani Refractor #WC-1',false],['2026 Topps Chrome Baseball Shohei Ohtani Refractor #1 Dodgers',false],
  ]],
  ['2026 Topps Chrome Baseball Shohei Ohtani Refractor #1 Dodgers','topps',[
    ['2026 Topps Chrome Shohei Ohtani Wrecking Crew Refractor',false],['Shohei Ohtani [Refractor] #91CB-1 2026 Topps Chrome 1991',false],
  ]],
  // F-031 (eBay-Titel und Gegenproben, 17.12.2026) Vierten Druck des Pokémon-Grundsets von regulären Drucken trennen
  ['Machop Machollo Base Set PSA 10 #52 Englisch','pokemon',[
    ['Machop 52/102 Base Set PSA 10 Gem Mint English',true],
    ['Machop 52/102 Base Set 1999-2000 English PSA 10',false],
    ['Machop 52/102 4th Print English PSA 10',false],
  ]],
  ['Pokemon Machop 52/102 Base Set 1999-2000 English PSA 10','pokemon',[
    ['Machop 52/102 Base Set PSA 10 English',false],
    ['Machop 52/102 Base Set Fourth Print English PSA 10',true],
    ['Machop 52/102 4th Print English PSA 10',true],
  ]],
  ['Pokemon Pikachu 58/102 Base Set 4th Print English','pokemon',[
    ['Pikachu 58/102 Base Set 1999–2000 English',true],
    ['Pikachu 58/102 Base Set Unlimited English',false],
  ]],
  // F-030 (eBay-Titel und Gegenproben, 17.12.2026) Big Ticket Players als Topps-Insert vom Spielernamen trennen
  ['Topps MLB Chrome 2026 No. BTP-3 Shohei Ohtani Big Ticket Player Refractor','topps',[
    ['Topps Chrome 2026 Shohei Ohtani #BTP-3 Refractor',true],
    ['Topps Chrome 2026 Shohei Ohtani #BTP-4 Refractor',false],
    ['Topps Chrome 2026 Shohei Ohtani Refractor',false],
  ]],
  // F-029 (eBay-Titel und Gegenproben, 17.12.2026) Topps-Insertcodes mit führenden Ziffern vollständig vergleichen
  ['2026 Topps Chrome Shohei Ohtani 1991 Topps 75th Anniversary Refractor #91CB-1','topps',[
    ['2026 Topps Chrome Shohei Ohtani REFRACTOR #1 LA Dodgers Holo',false],['2026 Topps Chrome Shohei Ohtani 1991 Topps 75th Anniversary Refractor #91CB-2',false],['Topps Chrome 2026 Shohei Ohtani #91CB-1 Refractor',true],['2026 Topps Chrome Shohei Ohtani 1991 Topps Baseball #91CB-1 Geometric Refractor',false],
    ['Topps Chrome 2026 Shohei Ohtani 91CB-01 Refractor',true],
    ['Topps Chrome 2026 Shohei Ohtani Refractor',false],
  ]],
  ['2026 Topps Chrome Shohei Ohtani REFRACTOR #1 LA Dodgers Holo','topps',[
    ['2026 Topps Chrome Shohei Ohtani 1991 Topps 75th Anniversary Refractor #91CB-1',false],['Topps Chrome 2026 Shohei Ohtani #1 Refractor',true],
  ]],
  ['Topps Chrome Aaron Judge #86BC9 Refractor','topps',[
    ['Topps Chrome Aaron Judge #86BC-9 Refractor',true],
    ['Topps Chrome Aaron Judge #86BC-8 Refractor',false],
    ['Topps Chrome Aaron Judge #9 Refractor',false],
  ]],
  // F-028 (eBay-Titel und Gegenproben, 17.12.2026) Bei möglicher Note und zweiter Notenangabe den RAW-Vergleich aussetzen
  ['Pokemon Glurak 4/102 Holo Deutsch','pokemon',[
    ['Pokemon Glurak 4/102 Holo Deutsch NM Raw - TAG 10 / PSA 10 Kandidat',true],
    ['Pokemon Glurak 4/102 Holo Deutsch TAG 10 / PSA 10 Kandidat',false],
  ]],
  ['Mega Rayquaza Ex M6 110/076 Koreanisch Pokemon TCG PSA10 Contender','pokemon',[
    ['Mega Rayquaza Ex M6 110/076 Koreanisch Pokemon TCG PSA10 Contender',true],
    ['Mega Rayquaza Ex M6 110/076 Koreanisch Pokemon TCG PSA10 Contender PSA 10',false],
    ['Mega Rayquaza Ex M6 110/076 Koreanisch Pokemon TCG BGS 9 PSA10 Contender',false],
  ]],
  ['Topps Celebration 2022 Son Heung-Min Platinum /25 PSA 10? Möglich?','topps',[
    ['Topps Celebration 2022 Son Heung-Min Platinum /25 PSA 10? Möglich?',true],
    ['Topps Celebration 2022 Son Heung-Min Platinum /25 PSA 10? Möglich? PSA 10',false],
  ]],
  // F-027 (eBay-Titel und Gegenproben, 17.12.2026) Autogrammcodes mit Grader-Kürzel von einer nachfolgenden Slab-Note trennen
  ['Topps Bundesliga 2026/27 Noah Darvich Future Stars Auto PSA-ND SV Elversberg','topps',[
    ['Topps Bundesliga 2026/27 Noah Darvich Future Stars Auto #PSA-ND',true],
    ['Topps Bundesliga 2026/27 Noah Darvich Future Stars Auto BA-ND',false],
    ['Topps Bundesliga 2026/27 Noah Darvich Future Stars Auto PSA-ND SV Elversberg PSA 10',false],
  ]],
  ['Topps Bundesliga 2026/27 Noah Darvich Future Stars Auto PSA-ND SV Elversberg PSA 10','topps',[
    ['PSA 10 Topps Bundesliga 2026/27 Noah Darvich Future Stars Auto #PSA-ND',true],
    ['Topps Bundesliga 2026/27 Noah Darvich Future Stars Auto PSA-ND',false],
  ]],
  // F-025 (eBay-Titel und Gegenproben, 17.12.2026) Topps-Autogrammcodes und einstellige Insert-Präfixe ohne Raute lesen
  ['Topps 2024 Chrome F1 Andrea Kimi Antonelli CAC-ANT Chrome Auto PSA 9', 'topps', [
    ['Topps Chrome 2024 Andrea Kimi Antonelli #CAC-ANT Autograph PSA 9', true],
    ['Topps Chrome 2024 Andrea Kimi Antonelli #FCA-ANT Autograph PSA 9', false],
    ['Topps Chrome 2024 Andrea Kimi Antonelli FCA-ANT Auto PSA 9', false],
  ]],
  ['Topps Chrome Jackson Irvine BA-JI Autograph 15/50 FCSP', 'topps', [
    ['Jackson Irvine Topps Chrome BA-JI Auto /50', true],
    ['Jackson Irvine Topps Chrome CA-JI Auto /50', false],
    ['Jackson Irvine Topps Chrome On-Card Auto #BA-JI /50', true],
  ]],
  ['Topps Chrome Helix Franz Beckenbauer #H-5 PSA 10', 'topps', [
    ['Franz Beckenbauer Topps Chrome Helix H-5 PSA 10', true],
    ['Franz Beckenbauer Topps Chrome Helix H-6 PSA 10', false],
  ]],
  // F-024 (eBay-Titel und Gegenproben, 17.12.2026) Nucleus und Fireworks sowie weitere Topps-Inserts getrennt vergleichen
  ['2023 Topps Cosmic Chrome Victor Wembanyama #151 Nucleus Refractor RC PSA 10','topps',[
    ['Topps Cosmic Chrome Victor Wembanyama #151 Refractor PSA 10',false],
    ['Topps Cosmic Chrome Victor Wembanyama #151 Nucleus Refractor PSA 10',true],
  ]],
  ['Topps Merlin Erling Haaland Gamers Orange Fireworks /25 PSA 9','topps',[
    ['Topps Merlin Erling Haaland Orange /25 PSA 9',false],
    ['Topps Merlin Erling Haaland Gamers Orange /25 PSA 9',false],
    ['Erling Haaland Topps Merlin Gamers Orange Fireworks 17/25 PSA 9',true],
  ]],
  ...kreuzvergleich('topps', ['Base','Radiating Rookies','Helix','Gamers','Ageless Alchemy','Renaissance'].map(x=>'Topps Chrome Mikey Moore '+x+' PSA 10')),
  // F-023 (eBay-Titel und Gegenproben, 17.12.2026) PSA-Magazinpromos von regulären One-Piece-Drucken unterscheiden
  ['One Piece Shanks OP09-001 Leader PSA Exclusive Card EN', 'onepiece', [
    ['One Piece Shanks OP09-001 Leader EN', false],
    ['Shanks OP09-001 PSA Magazine Promo English', true],
    ['Shanks OP09-001 PSA Magazin EN PSA 10', false],
  ]],
  ['One Piece Shanks OP09-001 EN PSA 10', 'onepiece', [
    ['PSA 10 Shanks OP09-001 PSA Magazine Exclusive EN',false],
    ['Shanks OP09-001 PSA 10 English',true],
  ]],
  ['One Piece Shanks OP09-001 PSA Magazine EN PSA 10','onepiece',[
    ['Shanks OP09-001 PSA 10 EN',false],
    ['PSA 10 Shanks OP09-001 PSA Exclusive EN',true],
  ]],
  // F-022 (eBay-Titel und Gegenproben, 17.12.2026) One-Piece-Jubiläen auch mit ANV und ANN nach Jahrgang trennen
  ['One Piece Card Game Sabo OP10-049 Promo Foil EN PSA 10 3rd ANV 2025','onepiece',[
    ['Sabo OP10-049 EN PSA 10',false],
    ['Sabo OP10-049 EN PSA 10 3rd Anniversary',true],
    ['Sabo OP10-049 EN PSA 10 3rd Ann',true],
    ['Sabo OP10-049 EN PSA 10 2nd ANV',false],
    ['Sabo OP10-049 EN PSA 10 4th Ann.',false],
  ]],
  ['One Piece Nami OP01-016 2nd Anniversary PSA 10','onepiece',[
    ['Nami OP01-016 2nd ANV PSA 10',true],
    ['Nami OP01-016 3rd ANV PSA 10',false],
  ]],
  // F-020 (eBay-Titel und Gegenproben, 17.12.2026) Ballmuster mit eigenen Verkäufen statt allgemeinem Reverse-Preis bewerten
  ['Pikachu 025/165 SV2a Monster Ball Mirror Japanese PSA 10', 'pokemon', [
    ['Pikachu 025/165 SV2a Poke Ball JP PSA 10',true],
    ['Pikachu 025/165 SV2a Monsterball JP PSA 10',true],
    ['Pikachu 025/165 SV2a Master Ball Mirror Japanese PSA 10',false],
    ['Pikachu 025/165 SV2a Reverse Japanese PSA 10',false],
  ]],
  ['Bisasam 001/165 SV2a Meisterball Japanisch', 'pokemon', [
    ['Bulbasaur 001/165 Master Ball Japanese',true],
    ['Bulbasaur 001/165 Monster Ball Mirror Japanese',false],
    ['Bulbasaur 001/165 Pokemon Japanese',false],
  ]],
  // F-019 (eBay, 17.12.2026) Grading mit Bindestrich vor Insert-Codes übergehen
  ['PSA-10 Topps Chrome Lionel Messi WK-8', 'topps', [
    ['Topps Chrome Lionel Messi #WK-8 PSA 10',true],
    ['Topps Chrome Lionel Messi WK-9 PSA-10',false],
    ['PSA-10 Topps Chrome Lionel Messi WK-9',false],
  ]],
  ['PSA-10 Topps Chrome Lionel Messi', 'topps', [
    ['Topps Chrome Lionel Messi PSA 10',true],
    ['Topps Chrome Lionel Messi WK-9 PSA-10',false],
  ]],
  // F-017 (eBay, 17.12.2026) Heroines-Drucke nach Ausgabe von allgemeinen SP-Verkäufen abgrenzen
  ['NAMI ONE PIECE OP01-016 HEROINES 2026 ENGLISH SPECIAL ALTERNATE ART PSA 10','onepiece',[
    ['One Piece Nami OP01-016 SP Special Alt Art Foil EN PSA 10',false],
    ['One Piece Card Game Nami OP01-016 SP English PSA 10',false],
    ['One Piece Nami OP01-016 Heroines 2026 SP English PSA 10',true],
    ['Nami OP01-016 Heroines 2025 Special EN PSA 10',false],
  ]],
  ['One Piece Nami OP01-016 Heroines Edition Vol.2 SP PSA 10','onepiece',[
    ['Nami OP01-016 SP EB05 PSA 10',true],
    ['Nami OP01-016 EB-03 SP PSA 10',false],
    ['One Piece Nami OP01-016 Heroines Edition Vol.1 SP PSA 10',false],
    ['One Piece Nami OP01-016 Heroines Edition Vol 2 SP PSA 10',true],
    ['One Piece Nami OP01-016 Heroines SP PSA 10',false],
  ]],
  ['One Piece Nami OP01-016 SP PSA 10','onepiece',[
    ['Nami OP01-016 SP Heroines PSA 10',false],
    ['Nami OP01-016 SP PSA 10',true],
  ]],
  // F-016 (eBay, 17.12.2026) Starterdeck-Nachdrucke bei gleichem One-Piece-Kartencode trennen
  ...kreuzvergleich('onepiece', [
    'One Piece Nami St21 Op01-016 Englisch Rare PSA 10',
    'One Piece Nami (OP01-016) ST31 Rare Englisch NM PSA 10',
    'One Piece Nami OP01-016 Rare English PSA 10',
  ]),
  ['One Piece Nami ST-21 OP01-016 EN', 'onepiece', [
    ['One Piece Nami OP01-016 ST21 Englisch Rare',true],
    ['One Piece Nami OP01-016 Englisch Rare',false],
  ]],
  ['One Piece Kaido ST04-003 Japanese PSA 10','onepiece',[
    ['Kaido ST04-003 Japanese PSA 10',true],
    ['Kaido ST04-003 ST-21 Japanese PSA 10',false],
  ]],
  // F-015 (eBay, 17.12.2026) Grade mit Note und unbekanntem Prüfer als Slab behandeln
  ['Pokemon Glurak Base Set 4/102 English', 'pokemon', [
    ['Pokemon Glurak Base Set 4/102 English Grade 9', false],
    ['Pokemon Glurak Base Set 4/102 English Grade 9 Kandidat', true],
  ]],
  // F-014 (eBay, 17.12.2026) Topps-Inserts mit vollständigem Code prüfen und Seriennamen vom Spieler trennen
  ['2026 Topps Chrome Team Samurai Japan Shohei Ohtani Neon Nights NN-4 PSA 10', 'topps', [
    ['SHOHEI OHTANI 2026TOPPS CHROME TEAM SAMURAI JP-COLL SENSATIONAL SAMURAI PSA 10', false],
    ['Topps Chrome Samurai Japan Shohei Ohtani Sensational Samurai #SS-1 PSA 10', false],
    ['Topps Chrome Samurai Japan Shohei Ohtani Neon Nights NN-1 PSA 10', false],
    ['Topps Chrome Samurai Japan Shohei Ohtani Neon Nights NN-4 PSA 10', true],
    ['Shohei Ohtani Topps Chrome Samurai Japan #NN-4 PSA 10', true],
    ['Shohei Ohtani Topps Chrome Samurai Japan PSA 10', false],
    ['Topps Chrome Team Samurai Japan Shohei Ohtani Neon Nights NN-4 PSA 9', false],
  ]],
  ['Topps Chrome Jude Bellingham WK-8 PSA 10','topps', [
    ['Topps Chrome Jude Bellingham #WK-08 PSA 10', true],
    ['Topps Chrome Jude Bellingham WK-9 PSA 10', false],
    ['Topps Chrome Jude Bellingham PSA 10', false],
  ]],
  // F-013 (eBay, 17.12.2026) Platinum Anniversary und Gypsy Queen von regulärem Topps Chrome trennen
  ...kreuzvergleich('topps', [
    '2022 Topps Chrome Refractor Shohei Ohtani PSA 10 GEM Mint MVP Los Angeles Angels',
    'Topps 2023 Chrome Platinum Anniversary Shohei Ohtani #200 Refractor PSA 10',
    'Topps Gypsy Queen Chrome Shohei Ohtani 2022 #39 Refractor PSA 10',
  ]),
  ['Topps Chrome Platinum Anniversary Mike Trout #11 Refractor PSA 9', 'topps', [
    ['Mike Trout Topps Platinum Anniversary Chrome Refractor #11 PSA 9', true],
    ['Mike Trout Topps Chrome Refractor #11 PSA 9', false],
    ['Mike Trout #11 Refractor PSA 9', false],
  ]],
  ['Topps Gypsy Queen Chrome Aaron Judge #7', 'topps', [
    ['Aaron Judge Topps Chrome Gypsy Queen #7', true],
    ['Aaron Judge Topps Gypsy Queen #7', false],
    ['Aaron Judge Topps Chrome #7', false],
  ]],
  // F-012 (17.12.): unvollständige Angaben von beiden Seiten prüfen.
  ["Dark Gyarados 005/025 Japanese PSA 10", 'pokemon', [
    ["Dark Garados 005/025 JP PSA 10",true],
    ["Dark Gyarados 005/028 25th JP PSA 10",false],
    ["Dark Gyarados 005/025 30th JP PSA 10",false],
    ["Gyarados Mysterious Mountains JP 2002 28 PSA 10",false],
    ["Gyarados 005/025 JP 2026 PSA 10",false],
  ]],
  ["Pokémon Dark Gyarados Holo 25th Anniversary #005 Japanisch PSA 10", 'pokemon', [
    ["Dark Garados 005/025 JP PSA 10",true],
    ["Dark Gyarados 005/028 25th JP PSA 10",false],
    ["Dark Gyarados 005/025 30th JP PSA 10",false],
    ["Gyarados Mysterious Mountains JP 2002 28 PSA 10",false],
    ["Gyarados 005/025 JP 2026 PSA 10",false],
  ]],
  ["Dark Gyarados 005 S8a-P PSA 10", 'pokemon', [
    ["Dark Garados 005/025 JP PSA 10",true],
    ["Dark Gyarados 005/028 25th JP PSA 10",false],
    ["Dark Gyarados 005/025 30th JP PSA 10",false],
    ["Gyarados Mysterious Mountains JP 2002 28 PSA 10",false],
    ["Gyarados 005/025 JP 2026 PSA 10",false],
  ]],
  // F-011 (17.12.): Saisonende, Kartennummer und Seriennummer beschreiben eine Einzelkarte.
  ["2025-26 Topps Chrome Black #16 Stephen Curry Gold Mini Diamond #/50 PSA 9", 'topps', [
    ["Topps Chrome Black Stephen Curry 2025-26 #16 Gold Mini-Diamonds 13/50 PSA 9",true],
    ["Topps Chrome Black Stephen Curry 2025-26 #16 Gold Mini-Diamonds 13/99 PSA 9",false],
    ["Topps Chrome Black Stephen Curry 2025-26 #16 Gold Mini Diamonds #17 #18 /50 PSA 9",false],
  ]],
  ["Topps Stadium Club Chrome Lennart Karl 2025-26 #18 Members Only Green /99", 'topps', [
    ["Lennart Karl Topps Stadium Club Chrome 2025-26 #18 Members Only Green 83/99 FC Bayern",true],
    ["Lennart Karl Topps Stadium Club Chrome 25-26 #18 Members Only Green 83/99 FC Bayern",true],
    ["Lennart Karl Topps Stadium Club Chrome 2024-25 #18 Members Only Green 83/99 FC Bayern",false],
    ["Lennart Karl Topps Stadium Club Chrome 2025-26 #18 #21 #31 Members Only Green /99",false],
  ]],
  // F-010: Kontrolltitel aus dem Basketball statt aus dem Fußball.
  ['2025-26 Topps Chrome Black #16 Stephen Curry Gold Mini Diamond #/50 PSA 9', 'topps', [
    ['Topps Chrome Black Stephen Curry 2025-26 #16 Gold Mini-Diamonds 3/50 PSA 9', true],
    ['Topps Chrome Black Stephen Curry 2025-26 #16 Gold 3/50 PSA 9', false],
    ['Topps Chrome Black Stephen Curry 2025-26 #16 Gold Mini Diamond 3/50 PSA 10', false],
  ]],
  // F-010: aus den Topps-Titeln abgeleitete Gegenproben mit identischer Nummer.
  ["Topps Stadium Club Chrome Lennart Karl Members Only #18 Green /99", 'topps', [
    ["Lennart Karl Topps Stadium Club Chrome #18 Green 83/99 Members Only",true],
    ["Lennart Karl Topps Stadium Club Chrome #18 Green 83/99",false],
    ["Lennart Karl Topps Stadium Club Chrome #18 Green 20/99 Members-Only",true],
  ]],
  ["Topps Stadium Club Chrome Lennart Karl #18 Green /99", 'topps', [
    ["Lennart Karl Topps Stadium Club Chrome #18 Green 12/99 Members Only",false],
    ["Lennart Karl Topps Stadium Club Chrome #18 Green 12/99",true],
  ]],
  ["Topps Stadium Club Chrome Lamine Yamal #27 RayWave PSA 10", 'topps', [
    ["Topps Stadium Club Chrome Lamine Yamal #27 Ray Wave PSA 10",true],
    ["Topps Stadium Club Chrome Lamine Yamal #27 Wave PSA 10",false],
    ["Topps Stadium Club Chrome Lamine Yamal #27 Ray-Wave PSA 10",true],
  ]],
  ["Topps Stadium Club Chrome Mini-Diamonds Jude Bellingham #7 /399", 'topps', [
    ["Topps Stadium Club Chrome Jude Bellingham #7 Mini Diamonds 91/399",true],
    ["Topps Stadium Club Chrome Jude Bellingham #7 91/399",false],
    ["Topps Stadium Club Chrome Jobe Bellingham #7 Mini Diamonds 91/399",false],
  ]],
  // Kontrollierte Abwandlungen, keine Aussage über die Verfügbarkeit jeder Kombination.
  ...kreuzvergleich('topps', ['Base', 'Refractor', 'RayWave', 'Wave', 'Mini Diamonds', 'Members Only', 'Auto', 'Relic', 'Image Variation'].map(v =>
    'Topps Stadium Club Chrome Lionel Messi #17 ' + v + ' PSA 10')),
  ...kreuzvergleich('onepiece', ['SEC', 'Alt Art', 'Manga', 'Wanted', 'SP', 'PRB01', 'PRB01 Alt Art'].map(v =>
    'One Piece Portgas D Ace OP13-119 ' + v + ' EN PSA 10')),
  ...kreuzvergleich('pokemon', ['Holo', 'Reverse Holo', 'Master Ball Mirror', 'Poke Ball Mirror', 'Stamped'].map(v =>
    'Pikachu 025/165 SV2a Japanese ' + v + ' PSA 10')),
  // F-009: Echte Kurzschreibweise aus Chrome, Jahrgänge zur Gegenprobe verändert.
  ["One Piece Card Japanese - Luffy One Piece Day '24 #OP07-109 - PSA 10 GEM MINT", 'onepiece', [
    ["Luffy OP07-109 One Piece Day 2024 JP PSA10", true],
    ["Luffy OP07-109 OP Day '24 JP PSA10", true],
    ["Luffy OP07-109 One Piece Day '25 JP PSA10", false],
    ["Luffy OP07-109 OP Day 2025 JP PSA10", false],
    ["Luffy OP07-109 One Piece Day JP PSA10", true],
  ]],
  ["One Piece Luffy P-036 OP Day 2025 EN PSA 10", 'onepiece', [
    ["Luffy P-036 One Piece Day '25 English PSA10", true],
    ["Luffy P-036 OP Day 24 English PSA10", false],
    ["Luffy P-036 One Piece Day 2024 English PSA10", false],
    ["Luffy P-036 English PSA10", false],
  ]],
  // F-009 (Chrome, 16.12.): echte Titel und gezielt veränderte Versionen, keine Marktpreise.
  ...kreuzvergleich('onepiece', [
    "MONKEY D. LUFFY ONE PIECE OP05-119 AWAKENING OF THE NEW ERA 2023 ENGLISH PSA 10",
    "MONKEY D LUFFY ALTART ONEPIECE JAP OP05-119 AWAKENING OF THE NEW ERA 2023 PSA 10",
    "One Piece Monkey D. Luffy OP05-119 aus PRB01 PSA 10 SEC EN Bandai",
    "One Piece Monkey D. Luffy OP05-119 Manga Rare PSA 10 EN",
    "One Piece Monkey D. Luffy OP05-119 Wanted OP09 PSA 10 EN",
    "2024 One Piece PRB01 Premium Booster Monkey.D.Luffy Alt Art OP05-119 PSA 10 EN"
  ]),
  ["MONKEY D. LUFFY ONE PIECE OP05-119 AWAKENING OF THE NEW ERA 2023 ENGLISH PSA 10", 'onepiece', [
    ["One Piece TCG 2023 Monkey D. Luffy OP05-119 Secret Rare Foil PSA 10 EN",true],
    ["Luffy OP05-119 2nd Anniversary PSA 10 EN",false],
    ["One Piece Monkey D Luffy OP05-119 Alt Art English PSA 10",false],
    ["One Piece Luffy OP05-119 PSA 10 Japanese",false],
    ["One Piece Monkey D Luffy OP05-119 PSA 9 English",false],
  ]],
  ["MONKEY D LUFFY ALTART ONEPIECE JAP OP05-119 AWAKENING OF THE NEW ERA 2023 PSA 10", 'onepiece', [
    ["Monkey D. Luffy OP05-119 Alternate Art Japanisch One Piece PSA 10 Gem Mint",true],
    ["Monkey D. Luffy SEC-P [OP05-119] One Piece JP PSA10",true],
    ["Bandai One Piece TCG Monkey D. Luffy OP05-119 Alt Art Foil Japanese PSA 10",true],
    ["Monkey D Luffy OP05-119 Manga Rare PSA 10 JP",false],
    ["Monkey D Luffy OP05-119 Alt Art PRB01 PSA 10 JP",false],
  ]],
  ["One Piece Monkey D. Luffy OP05-119 aus PRB01 PSA 10 SEC EN Bandai", 'onepiece', [
    ["Monkey D. Luffy 2024 English One Piece PRB01 #OP05-119 Secret Rare PSA 10",true],
    ["2024 One Piece PRB01 Premium Booster OP05-119 Monkey D. Luffy PSA 10",true],
    ["Monkey D. Luffy 2024 English One Piece PRB01 #OP05-119 Alt Art PSA 10",false],
  ]],
  ["One Piece Card Game PSA 10 Monkey D. Luffy P-036 OP04 PreRelease Winner Promo", 'onepiece', [
    ["One Piece Luffy P-036 OP04 Pre Release Winner English PSA10",true],
    ["One Piece Luffy P-036 OP04 PreRelease Promo PSA10",false],
    ["One Piece Luffy P-036 OP04 PreRelease Judge Promo PSA10",false],
    ["One Piece Luffy P-036 OP04 PreRelease Winner Promo JP PSA10",false],
  ]],
  ["One Piece Card Japanese - Luffy One Piece Day 2024 #OP07-109 - PSA 10 GEM MINT", 'onepiece', [
    ["Luffy OP07-109 One Piece Day 2024 JP PSA10",true],
    ["Luffy OP07-109 JP PSA10",false],
    ["Luffy OP07-109 One Piece Day 2025 JP PSA10",false],
  ]],
  ...kreuzvergleich('topps', [
    "Lamine Yamal RC PSA 10 Wonderkids Barcelona Topps Chrome UCC 2023-24",
    "2023/24 Topps UEFA Chrome Euro Lamine Yamal /25 Orange RC National Debut PSA 10",
    "Topps Stadium Club Chrome UCC 2023-24 Lamine Yamal #27 PSA 10 RC",
    "Lamine Yamal 2023-24 Topps Stadium Club Chrome UEFA Rookie RC PSA 9 Barcelona",
    "Topps Chrome UEFA UCC Lamine Yamal 2023-24 PSA 10 RC",
    "Topps Stadium Club Chrome UCC 2023-24 Lamine Yamal #27 PSA 10 RC Auto"
  ]),
  ["Lamine Yamal RC PSA 10 Wonderkids Barcelona Topps Chrome UCC 2023-24", 'topps', [
    ["2023-24 Topps Chrome UEFA Club Competitions Wonderkids Lamine Yamal RC PSA 10",true],
    ["2023-24 Topps Chrome UCC - Lamine Yamal, Wonderkids RC PSA10",true],
    ["Lamine Yamal RC Wonderkids PSA 10 - Barcelona - 2023-24 Topps Chrome UCC",true],
    ["Lamine Yamal RC Wonderkids PSA 10 Topps Chrome UCC 2024-25",false],
    ["Lamine Yamal Wonderkids Topps Chrome 2023-24 Refractor PSA 10",false],
  ]],
  ["2023/24 Topps UEFA Chrome Euro Lamine Yamal /25 Orange RC National Debut PSA 10", 'topps', [
    ["Lamine Yamal 2023/24 Topps UEFA Chrome Euro National Debut Orange 11/25 PSA 10",true],
    ["Lamine Yamal 2023/24 Topps UEFA Chrome Euro National Debut Orange /50 PSA 10",false],
    ["Lamine Yamal 2023/24 Topps UEFA Chrome Euro National Debut Gold /25 PSA 10",false],
    ["Lamine Yamal 2023/24 Topps UEFA Chrome Euro National Debut Orange Wave /25 PSA 10",false],
  ]],
  ["Topps Stadium Club Chrome UCC 2023-24 Lamine Yamal #27 PSA 10 RC", 'topps', [
    ["Topps Stadium Club Chrome UCL 23/24 Lamine Yamal RC ROOKIE #27 PSA 10",true],
    ["LAMINE YAMAL 2023-24 TOPPS STADIUM CLUB CHROME UCC ROOKIE RC #27 PSA 10",true],
    ["Topps Stadium Club Chrome UCC 2023-24 Lamine Yamal #28 PSA 10 RC",false],
    ["Topps Stadium Club Chrome UCC 2023-24 Lamine Yamal #27 PSA 10 RC Variation",false],
    ["Topps Stadium Club Chrome UCC 2023-24 Lamine Yamal #27 PSA 10 RC Gold /50",false],
  ]],
  ["Lennart Karl Topps Stadium Club Chrome Members Only Green RC 83/99 FC Bayern", 'topps', [
    ["Lennart Karl Topps Stadium Club Chrome Members Only Green RC 11/99 FC Bayern",true],
    ["Lennart Karl Topps Stadium Club Chrome Green RC 83/99 FC Bayern",false],
    ["Lennart Karl Topps Stadium Club Chrome Members Only Green RC 83/99 Auto",false],
    ["Lennart Karl Topps Stadium Club Chrome Members Only Green RC /50",false],
  ]],
  // F-008: weiterer Treffer aus dem Titelvergleich.
  ["Pokémon TCG Team Magma's Groudon 011/025 25th Anniversary Holo JP PSA 10 2021", 'pokemon', [
    ["Team Magma's Groudon 011/025 S8a-P Japanisch PSA 10", true],
    ["Groudon #011 S8a Japanisch PSA 10", false],
  ]],
  // F-008 (Chrome, 16.12.): S8a-P und S8a haben dieselben Nummern mit verschiedenen Nennern.
  ...kreuzvergleich('pokemon', [
    "2021 POKEMON JAPANESE PROMO 25TH ANNIVERSARY #010 SHINING MAGIKARP-HOLO PSA 10",
    "Umbreon Gold Star 012/025 25th Anniversary Promo s8a-P PSA 10 Pokemon Japanese",
    "PSA 10 Pikachu 001/028 25th Anniversary Stamped s8a Pokemon Card Japanese 2021",
    "Pokémon TCG 2021 Charizard 001/025 25th Anniversary Promo Holo PSA 10 JP",
    "Pokemon Donphan 019/025 25th Anniversary Promo Holo PSA 10 JAPANESE MINT JAP JP",
    "PSA 10 Cleffa 009/025 S8aP 25th Anniversary Promo Pokemon Card Japanese"
  ]),
  ["Umbreon Gold Star 012/025 25th Anniversary Promo s8a-P PSA 10 Pokemon Japanese", 'pokemon', [
    ["Nachtara Gold Star 012/025 Japanese PSA 10",true],
    ["Umbreon #012 S8aP JP PSA 10",true],
    ["Umbreon Gold Star 25th Anniversary 012 JP PSA 10",true],
    ["Umbreon 012/028 Japanese PSA 10",false],
    ["Umbreon S8a #012 JP PSA 10",false],
    ["Umbreon S8a-P 011/025 JP PSA 10",false],
    ["Umbreon 012/025 English PSA 10",false],
    ["Umbreon S8a-P 012/025 JP 2026 PSA 10",false],
    ["Umbreon S8a-P 012/025 JP PSA 9",false],
    ["Umbreon 012/S-P Japanese PSA 10",false],
  ]],
  ["2021 POKEMON JAPANESE PROMO 25TH ANNIVERSARY #010 SHINING MAGIKARP-HOLO PSA 10", 'pokemon', [
    ["Shining Karpador 010/025 25th JP PSA 10",true],
    ["Shining Magikarp 010/028 25th JP PSA 10",false],
    ["Shining Magikarp 25th Japanese PSA 10",false],
  ]],
  ["PSA 10 Pikachu 001/028 25th Anniversary Stamped s8a Pokemon Card Japanese 2021", 'pokemon', [
    ["Pikachu 001/028 25th Stamped JP PSA 10",true],
    ["Pikachu S8a-P 001 25th Stamped JP PSA 10",false],
  ]],
  ["Pokémon TCG 2021 Charizard 001/025 25th Anniversary Promo Holo PSA 10 JP", 'pokemon', [
    ["Glurak S8a-P 001 Japanisch PSA 10",true],
    ["Charizard Promo 25th Anniversary #001 Japanese PSA 10",true],
    ["Charizard #001 Japanese PSA 10",false],
    ["Charizard 25th Anniversary 001/028 Japanese PSA 10",false],
  ]],
  ...kreuzvergleich('pokemon', [
    "GYARADOS-HOLO SOULSILVER COLL-1ST ED. POKEMON JP SOULSILVER COLL 2009 023 PSA 10",
    "Gyarados Garados 032/087 PSA 10 Holo CP6 1st Edition Pokémon 20th Anniversary JP",
    "PSA 10 1999 Pokémon TCG Gym 2 Japanisch Giovanni's Gyarados Holo #130",
    "GYARADOS HOLO POKEMON MYSTERIOUS MOUNTAINS 2 SWIRLS POP 370 JAP 2002 28 PSA 10 1st Edition",
    "Pokémon Dark Gyarados Holo 25th Anniversary #005 Japanisch PSA 10",
    "Pokémon TCG Gyarados ex 091/078 SV1S Scarlet Ex JP Holo EX PSA 10 2023",
    "PSA 10 Mega Gyarados EX 1ED 019/080 XY RR Pokemon Karten Japanisch 2015 019",
    "2023 Pokemon SV2a JP Gyarados (Garados) 130/165 PSA 10 in Japanisch",
    "PSA 10 Gyarados 130/165 Master Ball Mirror Holo 151 Pokemon Karte Japanese 2023"
  ]),
  ["GYARADOS HOLO POKEMON MYSTERIOUS MOUNTAINS 2 SWIRLS POP 370 JAP 2002 28 PSA 10 1st Edition", 'pokemon', [
    ["2002 Gyarados 028 Mysterious Mountains JP PSA 10 1st Edition",true],
    ["Gyarados #028 JP 1st Ed Split Earth PSA 10",false],
    ["Gyarados #028 JP 1st Ed Mysterious Mountains 2016 PSA 10",false],
    ["Gyarados JP 1st Ed Mysterious Mountains Pop 28 PSA 10",false],
    ["Gyarados 028/088 JP 1st Ed Mysterious Mountains PSA 10",true],
  ]],
  ["Pokémon Dark Gyarados Holo 25th Anniversary #005 Japanisch PSA 10", 'pokemon', [
    ["Pokemon Karte PSA 10 Dark Gyarados 005/025 25th Anniversary Japanese",true],
    ["DARK GYARADOS HOLO POKEMON 25TH ANNIVERSARY PROMO PCP #005 JP 2021 PSA 10",true],
    ["Pokémon Karte PSA10 - Dark Garados 005/025 Holo 25th Anniversary Ed. Japanisch",true],
    ["Gyarados #005 JP Mysterious Mountains PSA 10",false],
    ["Dark Gyarados Holo Japanese 25th Anniversary 006 PSA 10",false],
  ]],
  // F-005 (Chrome 16.12.2026) Meisterball und Pokéball von gewöhnlichem Reverse Holo trennen
  ["PSA 10 Gyarados 130/165 Master Ball Mirror Holo 151 Pokemon Karte Japanese 2023", "pokemon", [
    ["2023 Pokemon SV 151 JP Gyarados Reverse Holo #130/165 PSA 10",false],
    ["PSA 10 Gyarados 130/165 Master Ball Reverse Holo JP",true],
    ["PSA 10 Gyarados 130/165 Masterball JP",true],
    ["Garados 130/165 Meisterball Japanisch PSA 10",true],
    ["Gyarados 130/165 Poké Ball Mirror Japanese PSA 10",false],
    ["Gyarados 130/165 Master Ball Poke Ball JP PSA 10",false],
    ["Gyarados 130/165 Masterball Mirror JP PSA 9",false],
  ]],
  ["Pikachu 025/165 Japanese PSA 10 Poke Ball Reverse", "pokemon", [
    ["Pikachu 025/165 Japanese PSA 10 Pokéball",true],
    ["Pikachu 025/165 Japanese PSA 10 Masterball Reverse",false],
    ["Pikachu 025/165 Japanese PSA 10 Mirror",false],
    ["Pikachu 025/165 Japanese PSA 10 Holo",false],
  ]],
  ["Pikachu 025/165 Japanese PSA 10 Reverse Holo", "pokemon", [
    ["Pikachu 025/165 Japanese PSA 10 Mirror",true],
    ["Pikachu 025/165 Japanese PSA 10 Master Ball Mirror",false],
    ["Pikachu 025/165 Japanese PSA 10 Poke Ball Mirror",false],
  ]],
  ["Gyarados 130/165 Japanese PSA 10 Poke Ball Reverse", "pokemon", [
    ["Gyarados 130/165 Japanese PSA 10 Pokéball",true],
    ["Gyarados 130/165 Japanese PSA 10 Masterball Reverse",false],
    ["Gyarados 130/165 Japanese PSA 10 Mirror",false],
    ["Gyarados 130/165 Japanese PSA 10 Holo",false],
  ]],
  ["Gyarados 130/165 Japanese PSA 10 Reverse Holo", "pokemon", [
    ["Gyarados 130/165 Japanese PSA 10 Mirror",true],
    ["Gyarados 130/165 Japanese PSA 10 Master Ball Mirror",false],
    ["Gyarados 130/165 Japanese PSA 10 Poke Ball Mirror",false],
  ]],
  ["Bulbasaur 001/165 Japanese PSA 10 Poke Ball Reverse", "pokemon", [
    ["Bulbasaur 001/165 Japanese PSA 10 Pokéball",true],
    ["Bulbasaur 001/165 Japanese PSA 10 Masterball Reverse",false],
    ["Bulbasaur 001/165 Japanese PSA 10 Mirror",false],
    ["Bulbasaur 001/165 Japanese PSA 10 Holo",false],
  ]],
  ["Bulbasaur 001/165 Japanese PSA 10 Reverse Holo", "pokemon", [
    ["Bulbasaur 001/165 Japanese PSA 10 Mirror",true],
    ["Bulbasaur 001/165 Japanese PSA 10 Master Ball Mirror",false],
    ["Bulbasaur 001/165 Japanese PSA 10 Poke Ball Mirror",false],
  ]],
  // F-004 (Chrome 16.12.2026) Mega-EX-Verkäufe ohne Katalog mit Nummer und Nenner prüfen
  ["PSA 10 Mega Gyarados EX 1ED 019/080 XY RR Pokemon Karten Japanisch 2015 019", "pokemon", [
    ["GYARADOS-HOLO SOULSILVER COLL-1ST ED. POKEMON JP SOULSILVER COLL 2009 023 PSA 10",false],
    ["M Gyarados EX 019/080 1st Edition Pokemon Japanese PSA 10",true],
    ["GYARADOS HOLO BANDIT RING-1ST ED. POKEMON JAP XY BANDIT RING 2015 021 PSA 10",false],
    ["Leviator Garados 021 1st Ed PSA 10 Pokemon Bandit Ring Japanisch Gem Mint",false],
    ["2015 Pokemon JPN XY Rage/Bkn Heavens #019 M Gyarados EX 1st Edition PSA 10",true],
    ["M Garados EX Japanisch #19 1. Auflage PSA 10",true],
    ["Gyarados Holo JP 019/080 1st Ed PSA 10",false],
    ["Gyarados EX JP 019/080 1st Ed PSA 10",false],
    ["M Gyarados EX 019/081 JP 1st Edition PSA 10",false],
    ["Mega Gyarados EX JP 1st Edition PSA 10",false],
    ["Mega Gyarados EX JP 1st Edition PSA 10 Pop 19",false],
    ["M Gyarados EX JP 019 1st Ed PSA 10",true],
  ]],
  ["Mega Charizard EX JP 012/080 PSA 10", "pokemon", [
    ["M Charizard EX JP 012/080 PSA 10",true],
    ["Charizard EX JP 012/080 PSA 10",false],
    ["M Charizard EX JP 012/081 PSA 10",false],
    ["M Charizard EX JP #12 PSA 10",true],
  ]],
  ["Mega Blastoise EX JP 022/080 PSA 10", "pokemon", [
    ["M Blastoise EX JP 022/080 PSA 10",true],
    ["Blastoise EX JP 022/080 PSA 10",false],
    ["M Blastoise EX JP 022/081 PSA 10",false],
    ["M Blastoise EX JP #22 PSA 10",true],
  ]],
  ["Mega Rayquaza EX JP 070/080 PSA 10", "pokemon", [
    ["M Rayquaza EX JP 070/080 PSA 10",true],
    ["Rayquaza EX JP 070/080 PSA 10",false],
    ["M Rayquaza EX JP 070/081 PSA 10",false],
    ["M Rayquaza EX JP #70 PSA 10",true],
  ]],
  ["Mega Venusaur EX JP 011/080 PSA 10", "pokemon", [
    ["M Venusaur EX JP 011/080 PSA 10",true],
    ["Venusaur EX JP 011/080 PSA 10",false],
    ["M Venusaur EX JP 011/081 PSA 10",false],
    ["M Venusaur EX JP #11 PSA 10",true],
  ]],
  // F-003 (Chrome 16.12.2026) Trainer bei Pokémon ohne Katalogtreffer unterscheiden
  ["PSA 10 1999 Pokémon TCG Gym 2 Japanisch Giovanni's Gyarados Holo #130", "pokemon", [
    ["MISTY'S GYARADOS HOLO POKEMON GYM #130 JP 1998 PSA 10",false],
    ["1999 POKEMON JAPANESE GYM 2 #130 GIOVANNI'S GYARADOS-HOLO PSA 10",true],
    ["1998 Giovanni's Gyarados Gym 2 Holo PSA 10 #130 Japanese Pokemon TCG",true],
    ["Giovannis Garados #130 Japanisch PSA 10",true],
    ["Giovanni Gyarados JP Gym 2 #130 PSA 10",true],
    ["Gyarados Japanese #130 PSA 10",false],
    ["Misty Gyarados Japanese #130 PSA 10",false],
    ["Misty’s Gyarados 130 Gym 2 JP PSA 10",false],
    ["Brock Gyarados #130 JP PSA 10",false],
  ]],
  ["Brock's Onix Gym #95 JP PSA 9", "pokemon", [
    ["Brocks Onix Gym #95 JP PSA 9",true],
    ["Misty's Onix Gym #95 JP PSA 9",false],
    ["Onix Gym #95 JP PSA 9",false],
  ]],
  ["Misty's Gyarados Gym #130 JP PSA 9", "pokemon", [
    ["Mistys Gyarados Gym #130 JP PSA 9",true],
    ["Giovanni's Gyarados Gym #130 JP PSA 9",false],
    ["Gyarados Gym #130 JP PSA 9",false],
  ]],
  ["Erika's Venusaur Gym #3 JP PSA 9", "pokemon", [
    ["Erikas Venusaur Gym #3 JP PSA 9",true],
    ["Blaine's Venusaur Gym #3 JP PSA 9",false],
    ["Venusaur Gym #3 JP PSA 9",false],
  ]],
  ["Sabrina's Gengar Gym #94 JP PSA 9", "pokemon", [
    ["Sabrinas Gengar Gym #94 JP PSA 9",true],
    ["Koga's Gengar Gym #94 JP PSA 9",false],
    ["Gengar Gym #94 JP PSA 9",false],
  ]],
  ["Blaine's Arcanine Gym #59 JP PSA 9", "pokemon", [
    ["Blaines Arcanine Gym #59 JP PSA 9",true],
    ["Erika's Arcanine Gym #59 JP PSA 9",false],
    ["Arcanine Gym #59 JP PSA 9",false],
  ]],
  ["Lt. Surge's Pikachu Gym #25 JP PSA 9", "pokemon", [
    ["Lt. Surges Pikachu Gym #25 JP PSA 9",true],
    ["Brock's Pikachu Gym #25 JP PSA 9",false],
    ["Pikachu Gym #25 JP PSA 9",false],
  ]],
  // F-002 (iPhone 16.12.2026) SoulSilver 023 ohne Raute. Gekürzte Titel für die Gegenproben ergänzt.
  ['GYARADOS-HOLO SOULSILVER COLL-1ST ED. POKEMON JP SOULSILVER COLL 2009 023 PSA 10', 'pokemon', [
    ['GYARADOS-HOLO SOULSILVER COLL-1ST ED. POKEMON JP SOULSILVER COLL 2009 023 PSA 10', true],
    ['2009 Pokemon Japanese SoulSilver #023 Gyarados Holo 1st Ed PSA 10', true],
    ['PSA 10 Gyarados 021/081 1st Ed Holo Bandit Ring XY7 Japanese Pokemon Card MINT', false],
    ['GYARADOS HOLO POKEMON 20TH ANNIVERSARY 1ST ED #032 JP 2016 PSA 10', false],
    ['PSA 10 Gyarados Holo 032/087 CP6 20th Anniversary 1st Ed 2016 Japanese', false],
    ['GYARADOS HOLO BANDIT RING-1ST ED. POKEMON JAP XY BANDIT RING 2015 021 PSA 10', false],
    ['Leviator Garados 021 1st Ed PSA 10 Pokemon Bandit Ring Japanisch Gem Mint', false],
    ['Gyarados Japanese SoulSilver Collection 023/070 1st Ed PSA 10', true],
    ['Garados Japanisch Soul Silver Coll. Nr. 23 1. Auflage PSA 10', true],
    ['Gyarados 1st Edition JPN Soul-Silver 23 PSA10', true],
    ['Gyarados JPN 1st Edition L1b #023 PSA 10', true],
    ['Gyarados PSA 10 023/070 Japanese Holo 1st Ed', true],
    ['Gyarados JP 2009 L1 023/070 PSA 10 1st Ed', true],
    ['Gyarados JP SoulSilver Coll. 1st Ed PSA 10 POP 021 Cert 12345678 023', true],
    ['Gyarados JP SoulSilver 130 HP #023 1st Ed PSA 10 Pop 32', true],
    ['Gyarados JP 1st Ed PSA 10 SoulSilver 021', false],
    ['Gyarados JP 1st Ed PSA 10 SoulSilver 021 Pop 23', false],
    ['Gyarados JP 1st Ed PSA 10 SoulSilver POP 023', false],
    ['Gyarados JP 1st Ed PSA 10 SoulSilver 021 #023', false],
    ['Gyarados JP 1st Ed PSA 10 SoulSilver 023/081', false],
    ['Gyarados JP 1st Ed PSA 10 SoulSilver 023 2015', false],
    ['Gyarados JP 1st Ed PSA 10 HeartGold Collection 023/070', false],
    ['Gyarados JP 1st Ed PSA 10 Bandit Ring 023', false],
    ['Gyarados JP 1st Ed PSA 10 XY7 023', false],
    ['Gyarados JP 1st Ed PSA 10 CP6 023', false],
    ['Gyarados JP 1st Ed PSA 10 L1a 023', false],
    ['Gyarados JP 1st Ed PSA 10 023/093 EX Battle Boost', false],
    ['Gyarados JP 1st Ed PSA 10 023', false],
    ['Gyarados JP 1st Ed PSA 10 SoulSilver Holo', false],
    ['Gyarados JP 1st Ed PSA 9 SoulSilver 023', false],
    ['Gyarados JP 1st Ed PSA 10 SoulSilver 023 Reverse Holo', false],
    ['Gyarados JP 1st Ed PSA 10 SoulSilver 023 Non-Holo', false],
    ['Gyarados JP 1st Ed PSA 10 SoulSilver 023 EX', false],
    ['Gyarados JP PSA 10 SoulSilver 023 Unlimited', false],
    ['Gyarados English 1st Ed PSA 10 SoulSilver 023', false],
    ['Pikachu JP 1st Ed PSA 10 SoulSilver 023', false],
  ]],
  ['Pokemon Gyarados Bandit Ring JP 2015 021 1st Ed PSA 10', 'pokemon', [
    ['Garados 021/081 XY7 Japanisch PSA 10 1. Auflage', true],
    ['Gyarados 020/081 Bandit Ring Japanese 1st Edition PSA 10', false],
    ['Gyarados Japanese 1st Edition #021 SoulSilver PSA 10', false],
    ['Gyarados 023 SoulSilver JP 2009 PSA 10 1st Edition', false],
  ]],
  ['Gyarados 20th Anniversary JP 2016 032 1st Ed PSA 10', 'pokemon', [
    ['PSA 10 Gyarados Holo 032/087 CP6 Japanese 1st Edition', true],
    ['Gyarados SoulSilver 032 JP 1st Edition PSA 10', false],
  ]],
  ['Pokemon Pikachu HeartGold Coll 2009 015 Japanisch PSA 9', 'pokemon', [
    ['Pikachu Heart Gold Collection #15 JP PSA 9', true],
    ['Pikachu SoulSilver Collection #15 JP PSA 9', false],
    ['Pikachu HeartGold 016 Japanisch PSA 9', false],
  ]],
  ['Pokemon Charizard Wild Blaze JP 2014 081 PSA 10', 'pokemon', [
    ['Glurak JP XY2 081/080 PSA 10', true],
    ['Charizard JP XY7 081 PSA 10', false],
  ]],
  ['Pokemon Pikachu JP 2006 025 PSA 10', 'pokemon', [
    ['Pikachu JP 2006 #025 PSA 10', true],
    ['Pikachu JP 2006 026 PSA 10', false],
    ['Pikachu JP 2016 #025 PSA 10', false],
    ['Pikachu JP PSA 10 POP 025', false],
  ]],
  // F-001 (iPhone, 16.12.2026) Gekürzte Verkaufstitel aus der Meldung mit Testangaben ergänzt.
  // Eine DPBP-Nummer gehört zur Pokémon-Art. Selbst #181 kann auf unterschiedlichen Drucken stehen.
  ['MEWTWO-HOLO MOONLIT 1ST ED. POKEMON JP D&P MOONLIT PURSUIT 2007 181 PSA 10', 'pokemon', [
    ['MEWTWO-HOLO MOONLIT 1ST ED. POKEMON JP D&P MOONLIT PURSUIT 2007 181 PSA 10', true],
    ['Mewtwo Mewtu 049/087 PSA 10 Holo CP6 1st Edition Pokémon JP', false],
    ['Pokemon Card Mewtwo 049/087 Holo 20th Anniversary 1st Ed 2016 JPN PSA 10', false],
    ['Pokémon TCG Mewtwo LV.X Holo Japanisch Heatran vs Regigigas 1st Ed PSA 10', false],
    ['Mewtwo | DP5 | PSA 10 | JPN Diamond & Pearl Regigigas Half Deck 1st Edition', false],
    ['Mewtwo Holo DPBP#181 Regigigas Half Deck JPN 1st Edition PSA 10', false],
    ['Mewtu #181 2007 Japanisch PSA 10 1. Auflage', false],
    ['Mewtwo DP4 Dawn Dash #181 1st Edition JPN PSA 10', false],
    ['Mewtwo CP6 Moonlit Pursuit #181 1st Edition JPN PSA 10', false],
    ['Mewtwo DP5 Moonlit Pursuit 181 1st Edition JPN PSA 10', false],
    ['Mewtwo JP Moonlit Pursuit Regigigas Half Deck #181 1st Edition PSA 10', false],
    ['Mewtwo 1st Edition JP 2008 Moonlit Pursuit #181 PSA 10', false],
    ['Mewtwo 1st Edition JP Moonlit Pursuit #180 PSA 10', false],
    ['Mewtwo 1st Edition JP Moonlit Pursuit 182 PSA 10', false],
    ['Mewtwo 1st Edition JP Moonlit Pursuit 049/087 PSA 10', false],
    ['Mewtwo 1st Edition JP Moonlit Pursuit #181 #182 PSA 10', false],
    ['Mewtwo LV.X JP Moonlit Pursuit #181 1st Ed PSA 10', false],
    ['Mewtwo LV X JP Moonlit Pursuit #181 1st Ed PSA 10', false],
    ['Mewtwo EX JP Moonlit Pursuit #181 1st Ed PSA 10', false],
    ['Mewtwo Non-Holo JP Moonlit Pursuit 1st Ed PSA 10', false],
    ['Mewtwo 1st Ed JP PSA 10', false],
    ['Pikachu JP Moonlit Pursuit 1st Ed #181 PSA 10', false],
    ['Mewtwo JP Moonlit Pursuit Unlimited #181 PSA 10', false],
    ['Mewtwo JP Moonlit Pursuit Reverse 1st Ed #181 PSA 10', false],
    ['Mewtwo JP Moonlit Pursuit 1st Ed #181 PSA 9', false],
    ['Mewtwo Holo 1st Edition Japanese DP4 Moonlit Pursuit #181 PSA 10', true],
    ['2007 Pokemon JPN D&P Moonlit Pursuit 1st Ed. Mewtwo-Holo DPBP#181 PSA 10', true],
    ['Mewtu 1. Auflage Japanisch Moonlit-Pursuit PSA10', true],
    ['PSA 10 Mewtwo Lv.51 2007 Moonlit Pursuit 1st Edition JPN Pop 123', true],
    ['PSA 10 Mewtwo 90 HP Moonlit Pursuit 1st Ed. JP POP 42 #181', true],
    ['Mewtwo #181 1st Edition Moonlit Pursuit JPN PSA 10 Cert 12345678', true],
  ]],
  ['2008 Pokemon 1st Edition Giratina Holo Cry Mysterious #526 PSA 10 pop 75', 'pokemon', [
    ['Giratina JP 1st Ed Cry from the Mysterious #526 PSA 10', true],
    ['Giratina JP 1st Ed Temple of Anger #526 PSA 10', false],
    ['Giratina JP 1st Ed DP4 #526 PSA 10', false],
    ['Giratina JP 1st Ed Cry Mysterious 527 PSA 10', false],
  ]],
  ['Pokemon Pikachu Japanese DP1 Diamond Collection 025 PSA 9', 'pokemon', [
    ['Pikachu JPN Diamond Collection DPBP#025 PSA 9', true],
    ['Pikachu JPN Pearl Collection DPBP#025 PSA 9', false],
    ['Pikachu JPN Diamond Collection #26 PSA 9', false],
  ]],
  ['Mewtwo LV.X Japanese DP5 Regigigas Half Deck #181 PSA 10', 'pokemon', [
    ['Mewtwo Lv X JP Regigigas Half Deck DPBP#181 PSA 10', true],
    ['Mewtwo JP Regigigas Half Deck #181 PSA 10', false],
    ['Mewtwo LV.X JP Moonlit Pursuit #181 PSA 10', false],
    ['Mewtwo LV.X JPN DP5 #181 PSA 10', false],
  ]],
  ['Pokemon Mewtwo Japanese DP4 #181 PSA 10', 'pokemon', [
    ['Mewtwo Japanese DP5 #181 PSA 10', false],
    ['Mewtwo JP CP6 PSA 10', false],
    ['Mewtwo JP DP4 #181 LV.X PSA 10', false],
    ['Mewtwo JP DP4 182 PSA 10', false],
    ['Mewtwo JP DP4 181 PSA 10', true],
  ]],
  ['Mewtwo Japanese Moonlit Pursuit DPBP181 PSA 10', 'pokemon', [
    ['Mewtwo JP Moonlit Pursuit DPBP182 PSA 10', false],
    ['Mewtwo JP Moonlit Pursuit DPBP#181 PSA 10', true],
    ['Mewtwo JP Moonlit Pursuit 2007 PSA 10 Pop #21', true],
    ['Mewtwo JP Moonlit Pursuit DPBP#181 181/SV-P PSA 10', false],
  ]],
  // B-037 (16.12.2026) Für fehlende Autogramme und Patches nennt das Detailfenster eine andere Parallele oder Auflage.
  ["Topps Chrome Jude Bellingham #22 PSA 10", "topps", [
    ["Topps Chrome Jude Bellingham #22 PSA 10 Auto",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Patch",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Image Variation",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Gold",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10",true],
  ]],
  // B-023 (16.12.2026) Die Kombination aus Kartennummer und X-Fractor wird als Lot aussortiert.
  ["Topps Chrome Jude Bellingham #22 Xfractor PSA 10", "topps", [
    ["Topps Chrome Jude Bellingham #22 PSA 10",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 X-Fractor",true],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Xfractor",true],
  ]],
  // B-021 (16.12.2026) Farben und Autogrammhinweise werden zum Nachnamen des Spielers.
  ["Topps Chrome Jude Bellingham #22 Signed PSA 10", "topps", [
    ["Topps Chrome Jude Bellingham #22 PSA 10",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Auto",true],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Autograph",true],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Signed",true],
  ]],
  // B-056 (16.12.2026) Nachnamen wie Villa und Bronze verschwinden als Vereinswort oder Farbe.
  ["Topps Chrome David Villa #9 PSA 10", "topps", [
    ["Topps Chrome David Villa #9 PSA 10",true],
    ["Topps Chrome David Silva #9 PSA 10",false],
    ["Topps Chrome David Beckham #9 PSA 10",false],
    ["Topps Chrome David Alaba #9 PSA 10",false],
  ]],
  // B-056 (16.12.2026) Nachnamen wie Villa und Bronze verschwinden als Vereinswort oder Farbe.
  ["Topps Chrome Lucy Bronze #12 PSA 10", "topps", [
    ["Topps Chrome Lucy Bronze #12 PSA 10",true],
    ["Topps Chrome Lucy Parker Bronze #12 PSA 10",false],
    ["Topps Chrome Lucy Quinn Bronze #12 PSA 10",false],
  ]],
  // B-052 (16.12.2026) Bei widersprüchlichen Sprachen genügt die erste passende Angabe für die Wertung.
  ["Charizard ex 199/165 EN PSA 10", "pokemon", [
    ["Charizard ex 199/165 EN PSA 10 JP",false],
    ["Charizard ex 199/165 EN PSA10 English",true],
  ]],
  // B-052 (16.12.2026) Bei widersprüchlichen Sprachen genügt die erste passende Angabe für die Wertung.
  ["Pokémon Mewtwo VSTAR s12a 221 JP PSA 10", "pokemon", [
    ["Pokémon Mewtwo VSTAR s12a 221 JP PSA 10 EN",false],
    ["Pokémon Mewtwo VSTAR s12a 221 JP PSA10 Japanese",true],
  ]],
  // B-052 (16.12.2026) Bei widersprüchlichen Sprachen genügt die erste passende Angabe für die Wertung.
  ["Pokémon Charizard ex sv4a 349/190 JP PSA 10", "pokemon", [
    ["Pokémon Charizard ex sv4a 349/190 JP PSA 10 EN",false],
    ["Pokémon Charizard ex sv4a 349/190 JP PSA10 Japanese",true],
  ]],
  // B-052 (16.12.2026) Bei widersprüchlichen Sprachen genügt die erste passende Angabe für die Wertung.
  ["Pokémon Ethan’s Ho-Oh ex SV9a 086/063 JP PSA 10", "pokemon", [
    ["Pokémon Ethan’s Ho-Oh ex SV9a 086/063 JP PSA 10 EN",false],
    ["Pokémon Ethan’s Ho-Oh ex SV9a 086/063 JP PSA10 Japanese",true],
  ]],
  // B-052 (16.12.2026) Bei widersprüchlichen Sprachen genügt die erste passende Angabe für die Wertung.
  ["Pokémon M1L Mega Lucario ex 088 JP PSA 10", "pokemon", [
    ["Pokémon M1L Mega Lucario ex 088 JP PSA 10 EN",false],
    ["Pokémon M1L Mega Lucario ex 088 JP PSA10 Japanese",true],
  ]],
  // B-052 (16.12.2026) Bei widersprüchlichen Sprachen genügt die erste passende Angabe für die Wertung.
  ["Pokémon Pikachu 261/SV-P JP PSA 10", "pokemon", [
    ["Pokémon Pikachu 261/SV-P JP PSA 10 EN",false],
    ["Pokémon Pikachu 261/SV-P JP PSA10 Japanese",true],
  ]],
  // B-052 (16.12.2026) Bei widersprüchlichen Sprachen genügt die erste passende Angabe für die Wertung.
  ["Pokémon Giratina 11th Movie Promo JP PSA 10", "pokemon", [
    ["Pokémon Giratina 11th Movie Promo JP PSA 10 EN",false],
    ["Pokémon Giratina 11th Movie Promo JP PSA10 Japanese",true],
  ]],
  // B-052 (16.12.2026) Bei widersprüchlichen Sprachen genügt die erste passende Angabe für die Wertung.
  ["Pokémon Mew Corocoro 151 JP PSA 10", "pokemon", [
    ["Pokémon Mew Corocoro 151 JP PSA 10 EN",false],
    ["Pokémon Mew Corocoro 151 JP PSA10 Japanese",true],
  ]],
  // B-052 (16.12.2026) Bei widersprüchlichen Sprachen genügt die erste passende Angabe für die Wertung.
  ["One Piece Nami OP01-016 EN PSA 10", "onepiece", [
    ["One Piece Nami OP01-016 EN PSA 10 JP",false],
    ["One Piece Nami OP01-016 EN PSA10 English",true],
  ]],
  // B-052 (16.12.2026) Bei widersprüchlichen Sprachen genügt die erste passende Angabe für die Wertung.
  ["One Piece Nami OP01-016 JP PSA 10", "onepiece", [
    ["One Piece Nami OP01-016 JP PSA 10 EN",false],
    ["One Piece Nami OP01-016 JP PSA10 Japanese",true],
  ]],
  // B-055 (16.12.2026) Das Kürzel SV-P erzwingt Japanisch sogar bei indonesischen Batik-Promos.
  ["Pokémon Pikachu Berkemeja Batik 155/SV-P Indonesia PSA 10", "pokemon", [
    ["Pikachu 155/SV-P PSA 10 JP",false],
    ["Pikachu 155/SV-P PSA 10 Japanese",false],
    ["Pikachu 155/SV-P PSA 10 Japanisch",false],
    ["Pikachu 155/SV-P PSA 10 EN",false],
    ["Pikachu 155/SV-P PSA 10 Indonesia",true],
  ]],
  // B-057 (16.12.2026) Bei vorangestellter Population ersetzt „Pop“ den gesamten Spielernamen.
  ["Pop 3 PSA 8 • Topps Now Rachel Daly #38 RC", "topps", [
    ["Pop 3 PSA 8 • Topps Now Alex Morgan #38 RC",false],
    ["PSA 8 • Topps Now Rachel Daly #38 RC",true],
    ["Pop 3 PSA 8 • Topps Now Rachel Daly #38 RC",true],
  ]],
  // B-057 (16.12.2026) Bei vorangestellter Population ersetzt „Pop“ den gesamten Spielernamen.
  ["Pop 3 PSA 8 • Topps Now Frank Lampard #58 RC", "topps", [
    ["Pop 3 PSA 8 • Topps Now John Terry #58 RC",false],
    ["PSA 8 • Topps Now Frank Lampard #58 RC",true],
    ["Pop 3 PSA 8 • Topps Now Frank Lampard #58 RC",true],
  ]],
  // B-057 (16.12.2026) Bei vorangestellter Population ersetzt „Pop“ den gesamten Spielernamen.
  ["Pop 5 Topps Chrome Kai Havertz #9 PSA 10", "topps", [
    ["Pop 5 Topps Chrome Serge Gnabry #9 PSA 10",false],
    ["Topps Chrome Kai Havertz #9 PSA 10",true],
    ["Pop 5 Topps Chrome Kai Havertz #9 PSA 10",true],
  ]],
  // B-036 (16.12.2026) Case-Hit und Super-Fractor zählen zur normalen Topps-Karte.
  ["Topps Chrome Jude Bellingham #22 PSA 10", "topps", [
    ["Topps Chrome Jude Bellingham #22 PSA 10 Case-Hit",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Super-Fractor",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Super Fractor",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Image Variation",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 SSP",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Case Hit",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Superfractor",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Auto",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Patch",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Relic",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Gold",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Gold Refractor /50",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Blue Wave",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 /99",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 15/50",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 X-Fractor",false],
    ["Topps Chrome Jude Bellingham #23 PSA 10",false],
    ["Topps Finest Jude Bellingham #22 PSA 10",false],
    ["Topps Chrome Jude Bellingham #22 BGS 10",false],
    ["Topps Chrome Jude Bellingham #22 PSA 9",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Rookie",true],
    ["Topps Chrome Jude Bellingham #22 PSA 10 RC",true],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Red Bull Salzburg",true],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Gem Mint 10",true],
  ]],
  // B-036 (16.12.2026) Case-Hit und Super-Fractor zählen zur normalen Topps-Karte.
  ["Topps Chrome Jude Bellingham #22 PSA 10 Bundesliga 2022/23", "topps", [
    ["Topps Chrome Jude Bellingham #22 PSA 10 Champions League 2022/23",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Bundesliga 2024/25",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Bundesliga 2022/23",true],
  ]],
  // B-036 (16.12.2026) Case-Hit und Super-Fractor zählen zur normalen Topps-Karte.
  ["Topps Chrome Jude Bellingham #22 PSA 10 Gold /50", "topps", [
    ["Topps Chrome Jude Bellingham #22 PSA 10 Gold /99",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Red /50",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Gold Wave /50",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Gold Refractor 15/50",true],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Gold 01/50",true],
  ]],
  // B-035 (16.12.2026) Topps vergleicht ausdrücklich verschiedene Kartensprachen.
  ["Topps Chrome Jude Bellingham #22 PSA 10 Card language English", "topps", [
    ["Topps Chrome Jude Bellingham #22 PSA 10 Kartensprache Deutsch",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Card language Japanese",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Card language French",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Card language Korean",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Kartensprache Englisch",true],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Card language English",true],
  ]],
  // B-034 (16.12.2026) Umgedrehte Vornamen lassen Jobe als Jude Bellingham zählen.
  ["Topps Chrome Jude Bellingham #22 PSA 10", "topps", [
    ["Topps Chrome Bellingham, Jobe #22 PSA 10",false],
    ["Topps Chrome Bellingham Jobe #22 PSA 10",false],
    ["Topps Chrome BELLINGHAM - JOBE #22 PSA 10",false],
    ["Topps Chrome Jobe Bellingham #22 PSA 10",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10",true],
    ["Topps Chrome Bellingham, Jude #22 PSA 10",true],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Pop 3",true],
  ]],
  // B-025 (16.12.2026) Match-Attax verliert seine Produktlinie und kann dadurch andere Serien zulassen.
  ["Topps Match-Attax Jude Bellingham #22 PSA 10", "topps", [
    ["Topps Chrome Jude Bellingham #22 PSA 10",false],
    ["Topps Finest Jude Bellingham #22 PSA 10",false],
    ["Topps Match Attax Jude Bellingham #22 PSA 10",true],
  ]],
  // B-022 (16.12.2026) Bindestriche in Vereins- und Graderbezeichnungen erzeugen falsche Farbparallelen.
  ["Topps Chrome Jude Bellingham #22 PSA 10", "topps", [
    ["Topps Chrome Jude Bellingham #22 PSA 10 Red Refractor",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Red-Bull Leipzig",true],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Red Bull Leipzig",true],
  ]],
  // B-054 (16.12.2026) P-Promocodes überspringen die Prüfung auf Turnier- und Finalistendrucke.
  ["One Piece Portgas.D.Ace P-028 PSA 10 Gift Collection 2023", "onepiece", [
    ["One Piece Portgas.D.Ace P-028 PSA 10 CS 2023 Event Pack Finalist",false],
    ["One Piece Portgas.D.Ace P-028 PSA 10 Championship 2023 Finalist",false],
    ["One Piece Portgas.D.Ace P-028 PSA 10 2023 Event Pack Vol. 1",false],
    ["One Piece Portgas.D.Ace P-028 PSA 10 2023 Gift Collection",true],
  ]],
  // B-054 (16.12.2026) P-Promocodes überspringen die Prüfung auf Turnier- und Finalistendrucke.
  ["One Piece Portgas.D.Ace P-028 PSA 10 CS 2023 Event Pack Finalist", "onepiece", [
    ["One Piece Portgas.D.Ace P-028 PSA 10 Gift Collection 2023",false],
    ["One Piece Portgas.D.Ace P-028 PSA 10 Event Pack Vol. 1",false],
    ["One Piece Portgas.D.Ace P-028 PSA 10 2023 CS Event Pack Finalist",true],
  ]],
  // B-033 (16.12.2026) Trennzeichen verschieben Verkäufe in die falsche Versionsklasse.
  ["One Piece Nami OP01-016 PSA 10", "onepiece", [
    ["One Piece Nami OP01-016 PSA 10 Pre Release",false],
    ["One Piece Nami OP01-016 PSA 10 Treasure-Rare",false],
    ["One Piece Nami OP01-016 PSA 10 Treasure-Cup",false],
    ["One Piece Nami OP01-016 PSA 10",true],
  ]],
  // B-033 (16.12.2026) Trennzeichen verschieben Verkäufe in die falsche Versionsklasse.
  ["One Piece Nami OP01-016 PSA 10 Manga", "onepiece", [
    ["One Piece Nami OP01-016 PSA 10 Red-Manga",false],
    ["One Piece Nami OP01-016 PSA 10 Red Manga",false],
    ["One Piece Nami OP01-016 PSA 10 AA",false],
    ["One Piece Nami OP01-016 PSA 10 SAA",true],
    ["One Piece Nami OP01-016 PSA 10 Super Alt Art",true],
    ["One Piece Nami OP01-016 PSA 10 Super-Alt-Art",true],
    ["One Piece Nami OP01-016 PSA 10 Comic Parallel",true],
  ]],
  // B-033 (16.12.2026) Trennzeichen verschieben Verkäufe in die falsche Versionsklasse.
  ["One Piece Nami OP01-016 PSA 10 Alt Art", "onepiece", [
    ["One Piece Nami OP01-016 PSA 10 Super-Alt-Art",false],
    ["One Piece Nami OP01-016 PSA 10 Manga",false],
    ["One Piece Nami OP01-016 PSA 10 SP",false],
    ["One Piece Nami OP01-016 PSA 10 Wanted",false],
    ["One Piece Nami OP01-016 PSA 10 Alt",true],
    ["One Piece Nami OP01-016 PSA 10 AA",true],
    ["One Piece Nami OP01-016 PSA 10 (V.2)",true],
    ["One Piece Nami OP01-016 PSA 10 Parallel",true],
    ["One Piece Nami OP01-016 PSA 10 Alternate Art",true],
  ]],
  // B-032 (16.12.2026) Aktionsangebote übernehmen Verkäufe gewöhnlicher Drucke und anderer Platzierungen.
  ["One Piece Nami OP01-016 PSA 10 Treasure Campaign", "onepiece", [
    ["One Piece Nami OP01-016 PSA 10",false],
    ["One Piece Nami OP01-016 PSA 10 Top 128",false],
    ["One Piece Nami OP01-016 PSA 10 Treasure Campaign",true],
  ]],
  // B-032 (16.12.2026) Aktionsangebote übernehmen Verkäufe gewöhnlicher Drucke und anderer Platzierungen.
  ["One Piece Nami OP01-016 PSA 10 Pre-Release", "onepiece", [
    ["One Piece Nami OP01-016 PSA 10",false],
    ["One Piece Nami OP01-016 PSA 10 Top 128",false],
    ["One Piece Nami OP01-016 PSA 10 Pre-Release",true],
  ]],
  // B-032 (16.12.2026) Aktionsangebote übernehmen Verkäufe gewöhnlicher Drucke und anderer Platzierungen.
  ["One Piece Nami OP01-016 PSA 10 Top 64", "onepiece", [
    ["One Piece Nami OP01-016 PSA 10",false],
    ["One Piece Nami OP01-016 PSA 10 Top 128",false],
    ["One Piece Nami OP01-016 PSA 10 Top 64",true],
  ]],
  // B-032 (16.12.2026) Aktionsangebote übernehmen Verkäufe gewöhnlicher Drucke und anderer Platzierungen.
  ["One Piece Nami OP01-016 PSA 10 Flagship", "onepiece", [
    ["One Piece Nami OP01-016 PSA 10",false],
    ["One Piece Nami OP01-016 PSA 10 Top 128",false],
    ["One Piece Nami OP01-016 PSA 10 Flagship",true],
  ]],
  // B-032 (16.12.2026) Aktionsangebote übernehmen Verkäufe gewöhnlicher Drucke und anderer Platzierungen.
  ["One Piece Nami OP01-016 PSA 10 Standard Battle", "onepiece", [
    ["One Piece Nami OP01-016 PSA 10",false],
    ["One Piece Nami OP01-016 PSA 10 Top 128",false],
    ["One Piece Nami OP01-016 PSA 10 Standard Battle",true],
  ]],
  // B-032 (16.12.2026) Aktionsangebote übernehmen Verkäufe gewöhnlicher Drucke und anderer Platzierungen.
  ["One Piece Nami OP01-016 PSA 10", "onepiece", [
    ["One Piece Nami OP01-016 PSA 10 Treasure Campaign",false],
    ["One Piece Nami OP01-016 PSA 10 Pre-Release",false],
    ["One Piece Nami OP01-016 PSA 10 Top 64",false],
    ["One Piece Nami OP01-016 PSA 10 One Piece Day",false],
    ["One Piece Nami OP01-016 PSA 10 Winner",false],
    ["One Piece Nami OP01-016 PSA 10 Judge",false],
    ["One Piece Nami OP01-016 PSA 10 Championship",false],
    ["One Piece Nami OP01-016 PSA 10 Treasure Cup",false],
    ["One Piece Nami OP01-016 PSA 10 2nd Anniversary",false],
    ["One Piece Nami OP01-016 PSA 10 3rd Ann",false],
    ["One Piece Nami OP01-016 PSA 10 Signed",false],
    ["One Piece Nami OP01-016 PSA 10 PRB01",false],
    ["One Piece Nami OP01-016 PSA 10 PRB02",false],
    ["One Piece Nami OP01-016 PSA 10 Silver SP",false],
    ["One Piece Nami OP01-016 PSA 10 Gold SP",false],
    ["One Piece Nami OP01-016 PSA 10 Wanted Poster",false],
    ["One Piece Nami OP01-016 PSA 10 Red Manga",false],
    ["One Piece Nami OP01-016 PSA 10 Manga",false],
    ["One Piece Nami OP01-016 PSA 10 Treasure Rare",false],
    ["One Piece Nami OP01-016 PSA 10 AA",false],
    ["One Piece Nami OP01-016 PSA 10 SP",false],
    ["One Piece Nami OP01-016 PSA 10 EN",true],
  ]],
  // B-031 (16.12.2026) Eine fremde Figur mit passender Kartennummer wird gezählt.
  ["One Piece Nami OP01-016 PSA 10", "onepiece", [
    ["One Piece Zoro OP01-016 PSA 10",false],
    ["One Piece Luffy OP01-016 PSA 10",false],
    ["One Piece Sanji OP01-016 PSA 10",false],
    ["Nami OP01-017 PSA10",false],
    ["Nami OP01-016 PSA9",false],
    ["Nami OP01-016 CGC 10",false],
    ["One Piece Nami OP01-016 PSA 10 JP",false],
    ["Nami OP01-016 PSA10",true],
    ["ONE PIECE OP01 #016 NAMI PSA 10",true],
    ["One Piece OP01-016 PSA 10",true],
  ]],
  // B-029 (16.12.2026) Ohne Katalogtreffer können Trainerwörter einen falschen Pokémon-Namen ersetzen.
  ["Pokémon Ethan’s Ho-Oh ex SV10 086/100 JP PSA 10", "pokemon", [
    ["Ethan Pikachu 086/100 JP PSA 10",false],
    ["Ethan Mew 086/100 JP PSA 10",false],
    ["Ethan Lugia SV10 086/100 JP PSA 10",false],
    ["Ethan Ho-Oh SV9a 086/063 JP PSA 10",false],
  ]],
  // B-053 (16.12.2026) Die Gradingnote kann allein als vermeintliche Kartennummer genügen.
  ["Pokémon Charizard Base Set 4/102 PSA 4", "pokemon", [
    ["Charizard PSA 4",false],
    ["PSA4 Charizard",false],
    ["Charizard Holo PSA4",false],
    ["Charizard PSA 4 #6",false],
    ["Charizard 4/102 PSA4",true],
    ["Charizard #4 PSA 4",true],
    ["PSA4 Charizard 4/102",true],
  ]],
  // B-028 (16.12.2026) Die richtigen Ziffern reichen trotz falscher Nummernserie oder zweiter Karte.
  ["Pokémon Pikachu GG30/GG70 PSA 10", "pokemon", [
    ["Pikachu PSA 10 #TG30",false],
    ["Pikachu PSA 10 #SM30",false],
    ["Pikachu PSA 10 #SV30",false],
    ["Pikachu PSA 10 #GG30 + Mew #GG10",false],
    ["Pikachu #GG30 PSA10",true],
    ["Pikachu GG30/GG70 PSA 10",true],
  ]],
  // B-028 (16.12.2026) Die richtigen Ziffern reichen trotz falscher Nummernserie oder zweiter Karte.
  ["Charizard ex 199/165 PSA 9", "pokemon", [
    ["Charizard #199 + Charizard #183 PSA 9",false],
    ["Charizard ex 183/165 PSA 9",false],
    ["Charizard #199/200 PSA 9",false],
    ["Charizard #199 PSA9",true],
    ["Charizard ex #199 199/165 PSA 9",true],
  ]],
  // B-027 (16.12.2026) Beschädigte Slabs und intakte Slabs werden vermischt.
  ["Charizard ex 199/165 PSA 9", "pokemon", [
    ["Charizard ex 199/165 PSA 9 Sprung im Case",false],
    ["Charizard ex 199/165 PSA 9 Slab mit Riss",false],
    ["Charizard ex 199/165 PSA 9 case with crack",false],
    ["Charizard ex 199/165 PSA 9 cracked slab",false],
    ["Charizard ex 199/165 PSA 9 Slab cracked",false],
    ["Charizard ex 199/165 PSA 9 damaged case",false],
    ["Charizard ex 199/165 PSA 9",true],
    ["Charizard ex 199/165 PSA 9 with case",true],
  ]],
  // B-027 (16.12.2026) Beschädigte Slabs und intakte Slabs werden vermischt.
  ["Charizard ex 199/165 PSA 9 cracked Slab", "pokemon", [
    ["Charizard ex 199/165 PSA 9",false],
    ["Charizard ex 199/165 PSA 9 Mint",false],
    ["Charizard ex 199/165 PSA 9 English",false],
  ]],
  // B-026 (16.12.2026) PSA-Noten mit Qualifier fließen in reguläre Verkäufe ein.
  ["Charizard ex 199/165 PSA 9", "pokemon", [
    ["Charizard ex 199/165 PSA 9 OC",false],
    ["Charizard ex 199/165 PSA 9 MK",false],
    ["Charizard ex 199/165 PSA 9 (OC)",false],
    ["Charizard ex 199/165 PSA 9 (ST)",false],
    ["Charizard ex 199/165 PSA 9 Qualifier",false],
    ["Charizard ex 199/165 BGS 9",false],
    ["Charizard ex 199/165 PSA 8",false],
    ["Charizard ex 199/165 PSA 9 Cert 83635367",true],
    ["2023 Pokémon Charizard ex 199/165 PSA9",true],
    ["2024 Charizard ex 199/165 PSA 9",true],
  ]],
  // B-026 (16.12.2026) PSA-Noten mit Qualifier fließen in reguläre Verkäufe ein.
  ["Charizard ex 199/165 PSA 9 (OC)", "pokemon", [
    ["Charizard ex 199/165 PSA 9",false],
    ["Charizard ex 199/165 PSA 9 (MK)",false],
    ["Charizard ex 199/165 PSA 9 OC",true],
  ]],
  // B-030 (16.12.2026) Nachdrucke aus OP17 und OP18 zählen beim ausgeschriebenen Setnamen zur ursprünglichen Karte.
  ["One Piece Shanks OP13-028 PSA 10", "onepiece", [
    ["One Piece Shanks OP13-028 PSA 10 The World's Strongest Warriors",false],
    ["One Piece Shanks OP13-028 PSA 10 THE WORLD’S STRONGEST WARRIORS",false],
    ["One Piece Shanks OP13-028 PSA 10 OP17",false],
    ["One Piece Shanks OP13-028 PSA 10 OP-17",false],
    ["One Piece Shanks OP13-028 PSA 10 PRB01",false],
    ["Shanks OP13-028 PSA10 Carrying On His Will",true],
  ]],
  // B-030 (16.12.2026) Nachdrucke aus OP17 und OP18 zählen beim ausgeschriebenen Setnamen zur ursprünglichen Karte.
  ["One Piece Nefeltari Vivi OP13-012 PSA 10", "onepiece", [
    ["One Piece Nefeltari Vivi OP13-012 PSA 10 The Dominance of God",false],
    ["One Piece Nefeltari Vivi OP13-012 PSA 10 OP18",false],
    ["One Piece Nefeltari Vivi OP13-012 PSA 10 OP-18",false],
    ["Nefeltari Vivi OP13-012 PSA10",true],
  ]],
  // B-030 (16.12.2026) Nachdrucke aus OP17 und OP18 zählen beim ausgeschriebenen Setnamen zur ursprünglichen Karte.
  ["2025 Charlotte Katakuri OP11-067 Alt Art PSA10", "onepiece", [
    ["2026 Charlotte Katakuri OP11-067 Alt Art PSA10 The Time of Battle",false],
    ["2026 Charlotte Katakuri OP11-067 Alt Art PSA10 OP16 EN",false],
    ["2027 Charlotte Katakuri OP11-067 Alt Art PSA10",false],
    ["2026 Charlotte Katakuri OP11-067 Alternate Art PSA 10",false], // F-041: 2025 und 2026 bei gleicher Sprache trennen
    ["2025 Charlotte Katakuri OP11-067 Alternate Art PSA 10",true],
    ["2025 Charlotte Katakuri OP11-067 AA PSA 10",true],
  ]],
  // B-012 (16.12.2026) Die Pokémon-Center-Promo ohne das Wort Stamp erhält den normalen Wert.
  ["Pokémon Snorlax SVP 051 PSA 10", "pokemon", [
    ["Pokémon Snorlax SVP 051 PSA 10 Pokémon Center Logo",false],
    ["Pokémon Snorlax SVP 051 PSA 10 Pokemon Center Promo",false],
    ["Pokémon Snorlax SVP 051 PSA 10 Pokemon-Center-Logo",false],
    ["Pokémon Snorlax SVP 051 PSA 10 Stamped",false],
    ["Snorlax SVP 051 PSA10",false], // F-072 Zwei unklare Etiketten belegen keinen Druck.
  ]],
  // B-011 (16.12.2026) Mit Bindestrich wird eine 1st Edition zum normalen RAW-Preis bewertet.
  ["Charizard 4/102 PSA 9", "pokemon", [
    ["Charizard 4/102 PSA 9 1st-Edition",false],
    ["Charizard 4/102 PSA 9 First-Edition",false],
    ["Charizard 4/102 PSA 9 1st Edition",false],
    ["Charizard 4/102 PSA 9 Shadowless",false],
    ["Charizard 4/102 PSA 9 Reverse Holo",false],
    ["Charizard 4/102 PSA 9 Staff",false],
    ["Charizard 4/102 PSA 9 Stamp",false],
    ["Charizard 4/102 PSA 9 Pre-Release",false],
    ["Charizard 4/102 PSA 9 Pre Release",false],
    ["Charizard Base Set 4/102 PSA9",true],
  ]],
  // B-010 (16.12.2026) „Kein Black Label“ erzeugt die höchste BGS-Stufe, „Black-Label“ die normale.
  ["Charizard ex 199/165 BGS 10", "pokemon", [
    ["Charizard ex 199/165 BGS 10 Black-Label",false],
    ["Charizard ex 199/165 BGS Black Label 10",false],
    ["Charizard ex 199/165 BGS 10 no Black Label",true],
    ["Charizard ex 199/165 BGS 10 Pristine Gold",true],
  ]],
  // B-009 (16.12.2026) Bindestriche lassen ausdrücklich nachgemachte Karten wie Originale erscheinen.
  ["Charizard ex 199/165 PSA 9", "pokemon", [
    ["Charizard ex 199/165 PSA 9 Fan-Made",false],
    ["Charizard ex 199/165 PSA 9 Custom-Card",false],
    ["Charizard ex 199/165 PSA 9 Fan-Art",false],
    ["Charizard ex 199/165 PSA 9 Proxy",false],
    ["Charizard ex 199/165 PSA 9 Fake",false],
    ["Charizard ex 199/165 PSA 9 Lot",false],
    ["Charizard ex 199/165 PSA 9 Sammlung",false],
    ["Charizard ex 199/165 PSA 9 Display",false],
    ["Charizard ex 199/165 PSA 9",true],
  ]],
  // B-009 (16.12.2026) Bindestriche lassen ausdrücklich nachgemachte Karten wie Originale erscheinen.
  ["One Piece Nami OP01-016 PSA 10", "onepiece", [
    ["One Piece Nami OP01-016 PSA 10 Fan-Made",false],
    ["One Piece Nami OP01-016 PSA 10 Custom-Card",false],
    ["One Piece Nami OP01-016 PSA 10 Fan-Art",false],
    ["One Piece Nami OP01-016 PSA 10 Proxy",false],
    ["One Piece Nami OP01-016 PSA 10 Fake",false],
    ["One Piece Nami OP01-016 PSA 10 Lot",false],
    ["One Piece Nami OP01-016 PSA 10 Sammlung",false],
    ["One Piece Nami OP01-016 PSA 10 Display",false],
    ["One Piece Nami OP01-016 PSA 10",true],
  ]],
  // B-009 (16.12.2026) Bindestriche lassen ausdrücklich nachgemachte Karten wie Originale erscheinen.
  ["Topps Chrome Jude Bellingham #22 PSA 10", "topps", [
    ["Topps Chrome Jude Bellingham #22 PSA 10 Fan-Made",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Custom-Card",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Fan-Art",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Proxy",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Fake",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Lot",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Sammlung",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10 Display",false],
    ["Topps Chrome Jude Bellingham #22 PSA 10",true],
  ]],
  // B-008 (16.12.2026) Zubehör und digitale Codes mit Kartenname und Nummer erhalten einen Einzelkartenwert.
  ["Charizard ex 199/165 PSA 9", "pokemon", [
    ["Charizard ex 199/165 PSA 9 Toploader only",false],
    ["Charizard ex 199/165 PSA 9 nur Sleeves",false],
    ["Charizard ex 199/165 PSA 9 Code Card only",false],
    ["Charizard ex 199/165 PSA 9 inkl. Toploader",true],
    ["Charizard ex 199/165 PSA 9 mit Sleeve",true],
  ]],
  // B-004 (16.12.2026) Erhoffte Noten werden als vorhandene Slabs angeboten und gezählt.
  ["Charizard ex 199/165 PSA 10", "pokemon", [
    ["Charizard ex 199/165 PSA 10 möglich",false],
    ["Charizard ex 199/165 könnte PSA 10 werden",false],
    ["Charizard ex 199/165 PSA 10 Chance",false],
    ["Charizard ex 199/165 PSA 10 Ready",false],
    ["Charizard ex 199/165 PSA10",true],
  ]],
  // B-002 (16.12.2026) Sprachangaben wie japonais oder Spanish bleiben leer und können in englischen Vergleichen landen.
  ["Charizard ex 199/165 PSA 9", "pokemon", [
    ["Charizard ex 199/165 PSA 9 ES",false],
    ["Charizard ex 199/165 PSA 9 Spanish",false],
    ["Charizard ex 199/165 PSA 9 japonais",false],
    ["Charizard ex 199/165 PSA 9 IT",false],
    ["Charizard ex 199/165 PSA 9 日本語",false],
    ["Charizard ex 199/165 PSA 9 FR",false],
    ["Charizard ex 199/165 PSA 9 JP",false],
    ["Charizard ex 199/165 PSA 9 DE",false],
    ["Charizard ex 199/165 PSA 9 KR",false],
    ["Charizard ex 199/165 PSA 9 CN",false],
    ["Charizard ex 199/165 PSA 9",true],
    ["Charizard ex 199/165 PSA 9 EN",true],
  ]],
  // Chrome-Stichprobe 15.12. (v1.3.0): „Pop 14“ (PSA-Population) ist keine Kartennummer; „#6“ ist eine andere Karte
  ['Pokémon Crobat 14/95 HG & SS League Promo English Crosshatch Holo PSA 10 POP 103', 'pokemon', [
    ['Pop 14 - PSA 10 Crobat #6 Pokemon Sun & Moon Base Set - Holo', false],
    ['Pokémon Crobat HG & SS #14 Holo Pokémon League PSA 10 2010 Anglais', true],
    ['2010 Crobat Hg Ss Pokémon League Crosshatch Holo #14 PSA 10', true],
  ]],
  // iPhone 16.12. (v1.4.5): Katakuri OP11-067 bekam den OP16-Nachdruck („The Time of Battle“)
  ['Charlotte Katakuri OP11-067 Alternate Art (englisch), PSA 10 Gem Mint', 'onepiece', [
    ['2026 One Piece The Time of Battle Charlotte Katakuri Alt Art #OP11-067 PSA 10', false],
    ['2026 ONE PIECE OP16 EN CHARLOTTE KATAKURI SPECIAL ALTERNATE ART #OP11-067 PSA 10', false],
    ['2025 One Piece Charlotte Katakuri OP11-067 Alternate Art PSA 10', true],
    ['2025 One Piece A Fist of Divine Speed Charlotte Katakuri Alt Art OP11-067 PSA 10', true],
  ]],
  ['Borsalino EB04-058 PSA 10 EN', 'onepiece', [
    ['2026 One Piece OP15-EB04 Adventure on Kami\'s Island Borsalino EB04-058 PSA 10', true],
  ]],
  // iPhone 16.12. (v1.4.4): Silver SP (OP13, 3rd Anniversary) bekam die normale SP/Wanted aus OP09
  ['One Piece Shanks OP09-004 JP Silver SP BGS 9.5', 'onepiece', [
    ['2024 Bandai One Piece JP Emperors in the New World Shanks SP BGS 9.5 #OP09-004', false],
    ['Bandai One Piece Card Game Shanks OP09-004 SP JP BGS 9.5', false],
    ['One Piece Shanks OP09-004 Silver SP Japanese BGS 9,5 JP', true],
  ]],
  ['One Piece Shanks OP09-004 SP Japanese BGS 9.5', 'onepiece', [
    ['One Piece Shanks OP09-004 Silver SP Japanese BGS 9,5 JP', false],
    ['Bandai One Piece Card Game Shanks OP09-004 SP JP BGS 9.5', true],
  ]],
  // iPhone 15.12. (v1.4.2): „3rd Ann Treasure“ (3rd Anniversary Treasure Campaign Pack) zählte für die normale ST10-006
  ['Bandai One Piece Card Game 2024 JP Monkey D. Luffy ST10-006 SR BGS 10', 'onepiece', [
    ['2025 One Piece 3rd Ann Treasure Japanese Monkey D. Luffy Rare #ST10-006 BGS 10', false],
    ['2023 ONE PIECE PROMOS JAPANESE #ST10-006 MONKEY.D.LUFFY SR 3RD ANNIVERSARY TREASURE CAMPAIGN PACK BGS 10', false],
    ['One Piece Treasure Campaign Monkey D Luffy ST10-006 Japanese BGS 10', false],
    ['One Piece Day 24 Monkey D Luffy ST10-006 Japanese BGS 10', false],
    ['One Piece Monkey.D.Luffy ST10-006 SR Japanese BGS 10 Pristine', true],
  ]],
  // iPhone 15.12. (v1.4.2): „Alt Leader“ ist die Alt Art; „Pristine Gold“ ist das Beckett-Etikett, keine Gold-Version
  ['2024 One Piece OP07-001 Monkey D. Dragon Alt Leader – BGS 10 Pristine Gold', 'onepiece', [
    ['One Piece OP07-001 Monkey D Dragon Leader Parallel BGS 10', true],
    ['Monkey.D.Dragon Alternate Art OP07-001 500 Years in the Future BGS 10 Pristine', true],
    ['Monkey D Dragon OP07-001 Leader BGS 10 Pristine', false],
    ['One Piece Monkey D. Dragon OP07-001 Leader Alt BGS 10 Gold Label', true],
    ['One Piece TCG BGS 10 Monkey.D.Dragon (OP07-001) (V.2) 500 Years into the Future', true],
    ['One Piece TCG BGS 10 Monkey.D.Dragon (OP07-001) (V.1) 500 Years into the Future', false],
  ]],
  // Chrome-Test 15.12. (v1.4.0, PriceCharting-Verkäufe): ST04-003 Kaido Wanted ist eine Parallele in OP03, PSA schreibt „OP03 … #003 KAIDO“
  ['One Piece TCG Kaido OP03 Wanted Alt Art ST04-003 Japan Foil PSA 10', 'onepiece', [
    ['2023 ONE PIECE JAPANESE OP03-PILLARS OF STRENGTH #003 KAIDO PSA 10', true],
    ['2023 One Piece Japanese OP03 Pillars of Strength #003 Kaido Wanted PSA 10', true],
    ['2023 ONE PIECE JAPANESE OP03-PILLARS OF STRENGTH #003 IZO PSA 10', false],
    ['2023 ONE PIECE JAPANESE OP04-KINGDOMS OF INTRIGUE #003 KAIDO PSA 10', false],
    ['2023 ONE PIECE JAPANESE PILLARS OF STRENGTH WANTED ALT ART #003 KAIDO PSA 10', true],
    ['2023 ONE PIECE JAPANESE PILLARS OF STRENGTH #004 KAIDO PSA 10', false],
    ['One Piece Kaido ST04-003 Wanted Alternate Art OP03 Japanese PSA 10', true],
  ]],
  // Set nur als Name, Code fehlt („AWAKENING OF THE NEW ERA #119“): zählt wie mit Code, die Version wird trotzdem geprüft
  ['One Piece Monkey D Luffy OP05-119 Manga Alt Art PSA 10 EN', 'onepiece', [
    ['2023 ONE PIECE AWAKENING OF THE NEW ERA MANGA #119 MONKEY.D.LUFFY PSA 10', true],
    ['2023 ONE PIECE AWAKENING OF THE NEW ERA #119 MONKEY.D.LUFFY PSA 10', false],
    ['2023 ONE PIECE OP05-AWAKENING OF THE NEW ERA #119 MONKEY.D.LUFFY PSA 10', false],
    ['2023 ONE PIECE PILLARS OF STRENGTH MANGA #119 MONKEY.D.LUFFY PSA 10', false],
  ]],
  ['One Piece Kaido ST04-003 Japanese PSA 10', 'onepiece', [
    ['2023 ONE PIECE JAPANESE OP03-PILLARS OF STRENGTH #003 KAIDO PSA 10', false],
    ['One Piece Kaido ST04-003 Japanese PSA 10 Super Rare', true],
  ]],
  // Chrome-Stichprobe 15.12. (v1.3.0): „2nd Anni Set“ ist die 2nd-Anniversary-Ausgabe; „A Fist of Divine Speed“ (OP11) bei EB01-057 ist die SP
  ['Bandai One Piece Card Game Marshall D. Teach 2nd Anniversary OP09-081 PSA10 EN', 'onepiece', [
    ['PSA 10 Marshall D. Teach (English Version 2nd Anni Set) OP09-081 One Piece', true],
    ['2024 One Piece 2nd Anniversary Marshall D. Teach Leader #OP09-081 PSA 10', true],
    ['2025 One Piece OP09-081 Marshall.D.Teach ST-27 PSA10 Englisch', false],
  ]],
  ['One Piece Card Game Shirahoshi EB01-057 EN Alt Art Foil Super Rare PSA 10', 'onepiece', [
    ['2025 One Piece A Fist of Divine Speed Shirahoshi Alternate Art #EB01-057 PSA 10', false],
    ['ONE PIECE Shirahoshi EB01-057 SR ALT ART Memorial Collection English PSA 10', true],
    ['Bandai One Piece CCG Shirahoshi EB01-057 Alternate Art Holo EN PSA 10', true],
    ['Shirahoshi (SP) EB01-057 A Fist of Divine Speed Foil PSA 10', false],
  ]],
  // Chrome-Stichprobe 15.12. (v1.3.0): Set ohne Nummer im Angebot, gezählt wurden Squirtle-Promos; „Base Set 2“ galt auch als Grundset
  ['Squirtle Schiggy PSA 10 Base Set 2 Englisch Gem Mint', 'pokemon', [
    ['SQUIRTLE 1ST PARTNER POKEMON EN-MEGA EVOLUTION BLACK STAR PROMO 2026 PSA 10', false],
    ['SQUIRTLE 151 POSTER COLL POKEMON EN-SC & VI BLACK STAR PROMO 2023 048 PSA 10', false],
    ['SQUIRTLE POKEMON MEP FIRST PARTNER ILLUS COLL IR ENG 039 2026 PSA 10', false],
    ['Squirtle 63/102 Base Set Unlimited PSA 10', false],
    ['Pokemon Base Set 2 Squirtle 93/130 PSA 10 Gem Mint', true],
    ['SQUIRTLE POKEMON BASE SET 2 PSA 10 2000', true],
  ]],
  // Chrome live 15.12. (v1.2.1): japanische Reverse-Variante heißt auf eBay.com/PriceCharting „Mirror (Holo)“
  ['Pokémon TCG Mega Meganium ex 018/742 JP Reverse Holo PSA 10 Japanese', 'pokemon', [
    ['PSA 10 Mega Meganium ex Mirror 018/742 Japanese Start Deck 100', true],
    ['PSA 10 Mega Meganium ex Reverse Holo 018/742 2025 Pokemon Card Japanese', true],
    ['PSA10 Mega Meganium EX 018/742 Pokemon Card Japanese', false],
    ['Mega Meganium ex PSA 10 2026 Pokemon Ascended Heroes #272/217 SIR', false],
  ]],
  // Chrome live 15.12. (v1.0.0): Set „151“ ohne Kartennummer zählte andere Glurak-Karten → „✓ lohnt“, max. Gebot 305 €
  ['Pokémon TCG 151 Glurak SIR PSA 10 Deutsch', 'pokemon', [
    ['Pokemon Go Strahlendes Glurak 011/078 Deutsch PSA 10', false],
    ['MEGA CHARIZARD X EX POKEMON PHANTASMAL FLAMES SIR #125 DE 2025 PSA 10', false],
    ['GLURAK EX POKEMON 234/091 PALDEAN FATES SIR GERMAN PSA 10 2024', false],
    ['CHARIZARD POKEMON CELEB. CLASSIC COLLECTION BS RARE HOLO GER 4/102 2021 PSA 10', false],
    ['CHARIZARD GLURAK VSTAR FA POKEMON ULTRA-PREMIUM COLL SWSH262 DE 2022 PSA 10', false],
    ['GLURAK POKEMON 4/102 CELEBRATIONS 25TH HOLO GERMAN PSA 10 2021', false],
    ['MEGA GLURAK X EX POKEMON 130/094 2025 FATALE FLAMMEN HOLOFOIL DEUTSCH PSA 10', false],
    ['PSA 10 Glurak ex 234/091 Paldeas Schicksale Holo SIR DE 2024 Pokémon TCG', false],
    ['Glurak ex Paldeas Schicksale SIR Deutsch PSA 10', false],
    ['GLURAK EX POKEMON 199/165 151 SIR GERMAN PSA 10 2023', true],
    ['Pokemon 151 Glurak ex 199/165 SIR Deutsch PSA 10', true],
  ]],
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
  // iPhone 15.12.: Versionen mit derselben Nummer. Romance Dawn OP01-024 bekam PRB-01-Nachdrucke („The Best“, „SR-P“)
  ['Romance Dawn OP01-024 PSA 10 Gem Mint Japanese #858d', 'onepiece', [
    ['One Piece Card Monkey D. Luffy OP01-024 PRB-01 Premium The Best PSA 10', false],
    ['PSA 10 Monkey D Luffy SR-P OP01-024 One Piece Card The Best Japanese', false],
    ['One Piece JCC 2022 Romance Dawn JP Monkey D. Luffy OP01-024 PSA 10', true],
    ['One Piece Monkey D Luffy OP01-024 Parallel Japanese PSA 10', false],
  ]],
  ['Monkey D Luffy OP01-024 PRB-01 The Best Japanese PSA 10', 'onepiece', [
    ['One Piece Card Monkey D. Luffy OP01-024 PRB-01 Premium The Best Japanese PSA 10', true],
    ['One Piece JCC 2022 Romance Dawn JP Monkey D. Luffy OP01-024 PSA 10', false],
    ['Monkey D Luffy OP01-024 PRB-02 Japanese PSA 10', false],
  ]],
  // iPhone 15.12.: Ace OP13-119 „Super Alternate Art“ bekam Wanted-Poster- und Alt-Art-Verkäufe (130–394 €)
  ['Portgas.D.Ace (119) (Super Alternate Art) OP13-119 Carrying on HisWillFoil PSA10 EN', 'onepiece', [
    ['One Piece CCG OP13 Portgas.D.Ace Wanted Alt Art OP13-119 PSA 10', false],
    ['PSA 10 One Piece Card Game EN Portgas D. Ace Alt Art OP13 #119 2025', false],
    ['PORTGAS D. ACE ONE PIECE CARRYING ON HIS WILL OP13-119 ALT ART FOIL PSA 10', false],
    ['2025 One Piece Portgas D Ace Wanted Alt Art Errata #OP13-119 PSA 10', false],
    ['2025 One Piece Carrying On His Will Portgas D Ace Wanted Alt Art OP13-119 PSA 10', false],
    ['PORTGAS D ACE ONE PIECE ALTERNATE ART EN OP13-119 2025 PSA 10', false],
    ['Portgas.D.Ace (119) (Super Alternate Art) OP13-119 PSA 10', true],
    ['One Piece Portgas D Ace OP13-119 Manga Super Parallel PSA 10 English', true],
    ['Portgas.D.Ace (119) (Red Super Alternate Art) OP13-119 PSA 10', false],
  ]],
  ['2025 One Piece Portgas D Ace Wanted Poster OP13-119 PSA 10', 'onepiece', [
    // F-069: Wanted allein belegt die zusätzliche Textausgabe nicht.
    ['2025 One Piece Portgas D Ace Wanted Alt Art Errata #OP13-119 PSA 10', false],
    ['2025 One Piece Portgas D Ace Wanted Alt Art #OP13-119 PSA 10', true],
    ['One Piece CCG OP13 Portgas.D.Ace Wanted Alt Art OP13-119 PSA 10', true],
    ['PORTGAS D ACE ONE PIECE ALTERNATE ART EN OP13-119 2025 PSA 10', false],
    ['Portgas.D.Ace (119) (Super Alternate Art) OP13-119 PSA 10', false],
  ]],
  ['PORTGAS D ACE ONE PIECE ALTERNATE ART EN OP13-119 2025 PSA 10', 'onepiece', [
    ['PSA 10 One Piece Card Game EN Portgas D. Ace Alt Art OP13 #119 2025', true],
    ['2025 One Piece Portgas D Ace Wanted Alt Art Errata #OP13-119 PSA 10', false],
    ['Portgas D. Ace Red Manga OP13-119 PSA 10', false],
    ['Portgas.D.Ace (119) (Super Alternate Art) OP13-119 PSA 10', false],
  ]],
  ['Portgas D. Ace Red Super Alternate Art OP13-119 PSA 10', 'onepiece', [
    ['Portgas D. Ace OP13-119 Red Manga PSA 10', true],
    ['Portgas.D.Ace (119) (Alternate Art) (Manga) (Red Parallel) PSA 10 OP13-119', true],
    ['Portgas.D.Ace (119) (Super Alternate Art) OP13-119 PSA 10', false],
  ]],
  // ältere Wanted-Poster = Bandai „SP CARD“ (15.12.); signierte Karten sind eigene Karten
  ['One Piece TCG Kaido OP03 Wanted SP ST04-003 Japanese PSA 10', 'onepiece', [
    ['Kaido ST04-003 SP Japanese PSA 10', true],
    ['Kaido ST04-003 Wanted Poster Japanese PSA 10', true],
    ['Kaido ST04-003 Japanese PSA 10', false],
  ]],
  ['Kaido ST04-003 Wanted Japanese PSA 10', 'onepiece', [
    ['Kaido ST04-003 SP Japanese PSA 10', false],
    ['Kaido ST04-003 Wanted SP Japanese PSA 10', true],
  ]],
  ['Monkey D Luffy OP01-003 Leader Red Parallel PSA 10', 'onepiece', [
    ['Monkey D Luffy OP01-003 Leader Parallel PSA 10', true],
    ['Monkey D Luffy OP01-003 Leader Red Manga PSA 10', false],
  ]],
  ['Monkey D Luffy OP05-119 Manga PSA 10', 'onepiece', [
    ['Monkey D Luffy OP05-119 Manga Signed PSA 10', false],
    ['Monkey D Luffy OP05-119 Manga Rare PSA 10', true],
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
    ['One Piece Luffy OP07-109 PSA 9', false],
    ['One Piece Luffy OP07-109 English PSA 9', true],
    ['Monkey D. Luffy OP07-109 PSA 10', false],
    ['Monkey D. Luffy OP05-119 PSA 9', false],
  ]],
  ['Umbreon VMAX 215/203 Evolving Skies PSA 10', 'pokemon', [ // PSA hat keine Sonderstufe
    ['Umbreon VMAX 215/203 Evolving Skies PSA 10 Gem Mint Pristine Condition', true],
  ]],
  // iPhone 15.12. 10:11, eBay: Jude Bellingham Stadium Club Chrome UCL #54 PSA 10 (2020-21). Gezählt hatten Topps Now,
  // Topps Now Bundesliga #4 und Joga Bonito; Living #234 und Chrome Bundesliga #31 Refractor standen in der Liste
  ['Jude Bellingham RC #54 PSA 10 Topps Stadium Club Chrome UCL', 'topps', [
    ['Topps Chrome Stadium Club CL Dortmund 2020/21 Jude Bellingham Rookie PSA 10', true],
    ['Jude Bellingham 2020 Topps Living UCL #234 RC Rookie PSA 10 GEM MINT', false],
    ['Jude Bellingham 2020/21 Topps Now Bundesliga Rookie RC #4 PSA 10', false],
    ['Topps Stadium Club Chrome UCL Jude Bellingham RC 2020/21 PSA 10', true],
    ['Topps Now 2020/21 Jude Bellingham Rookie PSA 10 Borussia Dortmund', false],
    ['Jude Bellingham Base Joga Bonito BVB Borussia Dortmund Topps PSA 10', false],
    ['Topps Chrome Bundesliga 2020/21 Jude Bellingham #31 Refractor RC PSA 10', false],
    ['2020-21 Topps Stadium Club Chrome UEFA Jude Bellingham #54 RC PSA 10 Gem Mint', true],
    ['2020-21 Topps Stadium Club Chrome Jude Bellingham #54 Refractor PSA 10', false],
    ['2020-21 Topps Stadium Club Chrome Jude Bellingham #54 Purple Refractor /99 PSA 10', false],
    ['2020-21 Topps Stadium Club Chrome Jude Bellingham #54 PSA 9', false],
    ['Jobe Bellingham 2023-24 Topps Stadium Club Chrome RC PSA 10', false],
    ['Jude Bellingham Topps RC PSA 10', false],
    ['Jude Bellingham PSA 10 Topps Stadium Club Chrome #54 Auto', false],
    ['Jude Bellingham 2022-23 Topps Stadium Club Chrome UCC #54 PSA 10', true],
  ]],
  // Nummerierte Parallele (Nutzer 15.12.: „bei den nummerierten Versionen auf die Nummerierung achten“) und Jahrgang
  ['2023-24 Topps Chrome UEFA Club Competitions Jamal Musiala Gold Refractor 12/50 PSA 10', 'topps', [
    ['Jamal Musiala 2023/24 Topps Chrome UCC Gold Refractor /50 PSA 10', true],
    ['Topps Chrome 23-24 Jamal Musiala Gold Refractor #/50 PSA 10', true],
    ['Jamal Musiala 2023-24 Topps Chrome Gold Refractor 33/50 PSA 10', true],
    ['Jamal Musiala 2023-24 Topps Chrome Orange Refractor /25 PSA 10', false],
    ['Jamal Musiala 2023-24 Topps Chrome Gold Wave Refractor /50 PSA 10', false],
    ['Jamal Musiala 2022-23 Topps Chrome Gold Refractor /50 PSA 10', false],
    ['Jamal Musiala 2023-24 Topps Chrome Refractor PSA 10', false],
    ['Jamal Musiala 2023-24 Topps Chrome Gold Refractor /50 Auto PSA 10', false],
    ['Jamal Musiala 2023-24 Topps Chrome Bundesliga Gold Refractor /50 PSA 10', false],
    ['Jamal Musiala 2023 Topps Chrome UCC Gold /50 Refractor PSA 10', true],
    ['Jamal Musiala 20/21 Topps Chrome Gold Refractor /50 PSA 10', false],
    ['Jamal Musiala 2023-24 Topps Chrome Sapphire Gold /50 PSA 10', false],
  ]],
  ['Topps Now 2024 Lamine Yamal #12 PSA 10', 'topps', [
    ['Lamine Yamal Topps Now 2024 #12 PSA 10 Gem Mint', true],
    ['Lamine Yamal Topps Now #45 PSA 10', false],
    ['Lamine Yamal 2024 Topps Chrome Euro #12 PSA 10', false],
    ['Lamine Yamal Topps Now 2024 #12 1/1 PSA 10', false],
  ]],
  // iPhone 15.12. 09:59: Bisasam 133/132 MEG PSA 10. Gezählt hatte die gestempelte Box-Topper-Karte (969 €) und ein
  // Verkauf für 19,50 € (Titel abgeschnitten, vermutlich „PSA 10 Kandidat“ o. ä.)
  ['Pokémon PSA 10 Bisasam 133/132 Mega-Entwicklung', 'pokemon', [
    ['Pokémon TCG Bulbasaur #133/132 MEG Illustration Rare Foil PSA 10 Cert 123456', true],
    ['Pokemon PSA 10 Gem Mint Mega Evolution Box Topper Stamped Bulbasaur 133/132', false],
    ['Pokemon Bulbasaur 133/132 Mega Evolution Stamp PSA 10', false],
    ['Pokémon Mega Evolution Bulbasaur 133/132 Special Illustration Rare PSA 10 Candidate', false],
    ['Bisasam 133/132 Mega-Entwicklung PSA 10 Kandidat', false],
    ['Bulbasaur 133/132 Mega Evolution PSA 10 ready', false],
    ['Bulbasaur 133/132 Mega Evolution - PSA 10 Qualität!', false],
    ['Bulbasaur 133/132 Mega Evolution Fehldruck PSA 10', false],
  ]],
  ['Bulbasaur 133/132 MEG Englisch Mit STAMP PSA 9', 'pokemon', [
    ['Pokemon Bulbasaur 133/132 Mega Evolution Stamped PSA 9', true],
    ['Pokemon Bulbasaur 133/132 Mega Evolution PSA 9', false],
  ]],
  // iPhone 15.12. 09:59: Meloetta EX Shiny Collection 1st Ed Japanese PSA 10 (025/020 und 011/020 sind verschiedene Karten)
  ['Pokemon Meloetta EX 011/020 Shiny Collection 1st Ed Japanese PSA 10 Gem Mint', 'pokemon', [
    ['Pokemon Meloetta EX 025/020 Shiny Collection 1st Edition Japanese PSA 10', false],
    ['PSA 10 Pokemon Meloetta EX 011/020 R Shiny Collection 1st Edition Japanese', true],
    ['2013 POKEMON JPN B&W SHINY COLLECTION 1ST EDITION #011 MELOETTA EX PSA 10', true],
    ['MELOETTA EX 011/020 1ST EDITION SHINY COLLECTION POKEMON JAPANESE PSA 10', true],
    ['Japanese Pokemon - PSA 10 Meloetta EX Holo BW Shiny Collection 1st Ed', true],
    ['MELOETTA EX 011/020 SHINY COLLECTION POKEMON JAPANESE PSA 10', false],
  ]],
  // „Parallel“ ohne Farbe: irgendeine Parallele zählt, die Basiskarte nicht
  // iPhone 15.12. 11:33: Titel in Großbuchstaben, Spieler wurde „SIMPLICIDAD“ bzw. „KIMMICH AUTO-GREEN“
  ['MANUEL NEUER TOPPS UCC SIMPLICIDAD AUTO 1/5 INFRA. RED ENG 2025 PSA 10', 'topps', [
    ['2025-26 Topps Simplicidad Manuel Neuer Infranqueables Auto Red /5 PSA 10', true],
    ['MANUEL NEUER TOPPS SIMPLICIDAD AUTO RED 3/5 PSA 10 UCC 2025', true],
    ['2025-26 Topps Simplicidad Manuel Neuer Auto Blue /10 PSA 10', false],
    ['2025-26 Topps Chrome Manuel Neuer Auto Red /5 PSA 10', false],
    ['2025-26 Topps Simplicidad Thomas Muller Auto Red /5 PSA 10', false],
    ['2025-26 Topps Simplicidad Manuel Neuer Auto Red /5 PSA 9', false],
  ]],
  ['JOSHUA KIMMICH AUTO-GREEN TOPPS CHROME FC BAYERN MUNCHEN AUTOS 2022 JK PSA 10', 'topps', [
    ['2022-23 Topps Chrome Bayern Joshua Kimmich Green Refractor Auto PSA 10', true],
    ['JOSHUA KIMMICH TOPPS CHROME FC BAYERN AUTO GREEN /99 2022 PSA 10', true],
    ['2022-23 Topps Chrome Bayern Joshua Kimmich Auto Gold /50 PSA 10', false],
    ['2022-23 Topps Chrome Bayern Joshua Kimmich Green Auto PSA 9', false],
    ['2022-23 Topps Chrome Bayern Joshua Zirkzee Green Auto PSA 10', false],
  ]],
  ['Topps Chrome Jamal Musiala #81 FC Bayern München Bundesliga 2023 Parallel', 'topps', [
    ['Topps Chrome Bundesliga 2023 Jamal Musiala #81 Refractor', true],
    ['Topps Chrome Bundesliga 2022-23 Jamal Musiala #81 Aqua Refractor', true],
    ['Topps Chrome Bundesliga 2023 Jamal Musiala #81 Base', false],
    ['Topps Chrome Bundesliga 2023 Jamal Musiala #81 Refractor PSA 10', false],
  ]],
  // Chrome-Test 14.12.: „1 Edition“ (ohne Punkt) galt nicht als 1st Edition → englische Unlimited-Krabby zählten
  ['Krabby 51/62 1 Edition Dschungel PSA 10 deutsch', 'pokemon', [
    ['1999 Pokemon Fossil 51 Krabby PSA 10 GEM MINT', false],
    ['1999 POKEMON FOSSIL #51 KRABBY PSA 10', false],
    ['Pokemon Krabby 51/62 Fossil 1. Edition Deutsch PSA 10', true],
  ]],
  // Chrome-Test 14.12.: Doppelname mit Bindestrich fand sich im Verkaufstitel nie („heungmin“ ≠ „heung min“)
  ['2022-23 Topps Chrome UCC Son Heung-Min Gold Refractor /50 PSA 10', 'topps', [
    ['Topps Chrome UCC 2022/23 Heung-Min Son Gold Refractor /50 PSA 10', true],
    ['2022-23 Topps Chrome UCC Son Heung Min Gold Refractor 12/50 PSA 10', true],
    ['2022-23 Topps Chrome UCC Son Heung-Min Orange Refractor /25 PSA 10', false],
  ]],
  // Chrome-Test 14.12.: „Die-Cut“ wurde Teil des Spielernamens → kein Verkauf passte
  ['2020-21 Topps Finest Bundesliga Jude Bellingham Die-Cut RC PSA 10', 'topps', [
    ['2020-21 Topps Finest Bundesliga Jude Bellingham Die Cut Rookie PSA 10', true],
    ['2020-21 Topps Finest Bundesliga Jobe Bellingham Die-Cut PSA 10', false],
  ]],

  // ── Chrome-Testlauf 14.12. (v0.8.3/0.8.4) ──
  // B/D: „RC“ angeklebt, „BULI“, Nummer ohne „#“
  ['JUDE BELLINGHAMRC REFRACTOR 32 TOPPS FINEST BULI 2020-21 EN PSA 10', 'topps', [
    ['2020-21 Topps Finest Bundesliga Jude Bellingham #32 Refractor RC PSA 10', true],
    ['Topps Finest UCL 2020-21 Jude Bellingham #6 REFRACTOR PSA 10', false],
  ]],
  ['2021 ToppsNow Bundesliga #44 Erling Haaland PSA 10', 'topps', [
    ['2021 Topps Now Bundesliga #44 Erling Haaland PSA 10', true],
    ['ERLING HAALAND TOPPS NOW BUNDESLIGA 2021 83 PSA 10', false],
    ['erling haaland psa 10 topps now card', false], // C: Topps Now mit Nummer → Verkauf ohne Nummer zählt nicht
  ]],
  // C: Topps Now – „#148“ darf nicht „#2“ / „#008“ zählen, „099“ = „#99“ ≠ „#9“
  ['Topps Now UCL 2024-25 Lamine Yamal #148 FC Barcelona PSA 10', 'topps', [
    ['2024-25 Topps Now UEFA Champions League #148 Lamine Yamal PSA 10', true],
    ['2025 Topps Now Lamine Yamal Messi Legacy Lives On #2 PSA 10 Barcelona', false],
    ['2025 Topps Now UEFA Nations League #008 Cristiano Ronaldo, Lamine Yamal PSA 10', false],
  ]],
  ['LAMINE YAMAL TOPPS NOW UCL ROOKIE CARD FC BARCELONA 099 2023 PSA 10', 'topps', [
    ['2023-24 Topps Now UEFA Champions League #099 Lamine Yamal PSA 10', true],
    ['2023 TOPPS NOW CHAMPIONS LEAGUE #99 LAMINE YAMAL PSA 10', true],
    ['2023 TOPPS NOW CHAMPIONS LEAGUE #9 LAMINE YAMAL PSA 10', false],
    ['Lamine Yamal Travis Scott 2024 Topps NOW FC Barcelona #1 PSA 10', false],
  ]],
  // AA: Insert-Verkäufe bei Base-Angebot und umgekehrt
  ['Lennart Karl 2025-26 Topps Chrome Bundesliga #82 RC', 'topps', [
    ['Lennart Karl 2025-26 Topps Chrome Bundesliga Rookie #82', true],
    ['Lennart Karl Topps Chrome Bundesliga Wonderkids Holo WK-8', false],
  ]],
  ['Lennart Karl Topps Chrome Bundesliga Wonderkids Gold /50', 'topps', [
    ['Lennart Karl Wonderkids Gold Refractor /50 Topps Chrome Bundesliga', true],
    ['Lennart Karl Youthquake Gold /50 Topps Chrome YQ-8', false],
  ]],
  // FF: „#3/10“ ist die Auflage, nicht Note 3/10; Insert „Progression“
  ['Giovanni Reyna Topps Chrome Progression Red #3/10 PSA 10', 'topps', [
    ['Giovanni Reyna Topps Chrome Progression Red Refractor 7/10 PSA 10', true],
    ['Giovanni Reyna Topps Chrome Sapphire Red 5/5 PSA 10', false],
  ]],
  // DD: Insert-Name „Blue Moon Ballers“ ist kein Spielername
  ['BLUE MOON BALLERS 322/399 TOPPS UEFA CC HAALAND DE BRUYNE IAF 86 2022 PSA 10', 'topps', [
    ['2022 Topps UEFA Club Competitions Moon Ballers Haaland De Bruyne Blue /399 PSA 10', true],
    ['2022 Topps UEFA Club Competitions Erling Haaland Blue /399 PSA 10', false],
  ]],
  // J/K: Verkauf mit gesprungenem Slab bzw. zweitem Grader
  ['Bea 180/185 Farbenschock Full Art PSA 10', 'pokemon', [
    ['Pokemon Bea 180/185 Vivid Voltage Full Art PSA 10', true],
    ['Pokemon Bea 180/185 Vivid Voltage Full Art PSA 10 Cracked Slab', false],
  ]],
  ['Arceus V 165/172 Brilliant Stars PSA 10', 'pokemon', [
    ['Arceus V 165/172 Brilliant Stars Alt Art PSA 10', true],
    ['Arceus V 165/172 Brilliant Stars PSA 10 CGC', false],
  ]],
  // H: „PSA 10 - 226/217“ ist kein Nummernbereich
  ['Psyduck PSA 10 - 226/217 - Illustration Rare - Ascended Heroes', 'pokemon', [
    ['Psyduck 226/217 Ascended Heroes Illustration Rare PSA 10', true],
  ]],
  // T: One-Piece-Promo (Winner) ≠ Storage-Box-Druck, anderes Jahr
  ['NAMI ONE PIECE STANDARD BATTLE WINNER ST01-007 JAPANESE 2022 PSA 10', 'onepiece', [
    ['2022 One Piece Nami ST01-007 Standard Battle Winner Promo Japanese PSA 10', true],
    ['NAMI ONE PIECE PB STORAGE BOX SET ST01-007 JAPANESE 2024 PSA 10', false],
  ]],
  ['Ms. All Sunday OP06-064 Special Alt Art 2024 PSA 10', 'onepiece', [
    ['2024 One Piece Ms. All Sunday OP06-064 Special Alt Art PSA 10', true],
    ['2026 One Piece Ms. All Sunday OP06-064 SP PSA 10', false],
    ['One Piece Ms. All Sunday OP14-084 SP PSA 10', false],
  ]],
  ].flatMap(mitSprachbeleg),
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

// Mehrheitsprüfung (15.12.): fehlt im Angebot Jahrgang/Nummer, zählen Verkäufe einer anderen Ausgabe nicht
// [Angebot, Spiel, [[Verkaufstitel, erwarteter Grund oder null], …]]
const MEHRHEIT = [
  // Angebot mit Farbe, ohne Auflage (iPhone 15.12. Kimmich): die meisten Verkäufe sagen /99 → /25 ist eine andere Parallele
  ['JOSHUA KIMMICH AUTO-GREEN TOPPS CHROME FC BAYERN MUNCHEN AUTOS 2022 JK PSA 10', 'topps', [
    ['2022-23 Topps Chrome Bayern Joshua Kimmich Green Auto /99 PSA 10', null],
    ['JOSHUA KIMMICH TOPPS CHROME BAYERN GREEN REFRACTOR AUTO 45/99 PSA 10', null],
    ['2022-23 Topps Chrome Bayern Joshua Kimmich Green Auto PSA 10', null],
    ['2022-23 Topps Chrome Bayern Joshua Kimmich Green Wave Auto /25 PSA 10', 'andere Auflage'],
  ]],
  ['Jude Bellingham RC PSA 10 Topps Stadium Club Chrome', 'topps', [
    ['Topps Stadium Club Chrome UCL Jude Bellingham RC 2020/21 PSA 10', null],
    ['Topps Chrome Stadium Club CL Dortmund 2020/21 Jude Bellingham Rookie PSA 10', null],
    ['2021 Topps Stadium Club Chrome Jude Bellingham RC PSA 10', null],
    ['Jude Bellingham 2022-23 Topps Stadium Club Chrome UCC #54 PSA 10', 'anderer Jahrgang'],
    ['Jude Bellingham Topps Stadium Club Chrome PSA 10', null],
  ]],
  ['Pokemon Meloetta EX Shiny Collection 1st Ed Japanese PSA 10 Gem Mint', 'pokemon', [
    ['Pokemon Meloetta EX 025/020 Shiny Collection 1st Edition Japanese PSA 10', 'andere Kartennummer'],
    ['PSA 10 Pokemon Meloetta EX 011/020 R Shiny Collection 1st Edition Japanese', null],
    ['2013 POKEMON JPN B&W SHINY COLLECTION 1ST EDITION #011 MELOETTA EX PSA 10', null],
    ['Japanese Pokemon - PSA 10 Meloetta EX Holo BW Shiny Collection 1st Ed', null],
  ]],
  // Topps Now ohne Nummer (Nutzer 14.12.: Ereignistext nutzen): „Derby Win“ entscheidet über die Nummer
  ['Erling Haaland 2021 Topps Now Bundesliga Derby Win PR 477 PSA 10', 'topps', [
    ['2021 Topps Now Bundesliga #143 Erling Haaland Derby Win PSA 10', null],
    ['Erling Haaland 2021 Topps Now #144 PSA 10', 'anderes Ereignis (andere Nr.)'],
    ['Erling Haaland Topps Now Derby PSA 10', null],
    ['erling haaland psa 10 topps now card', 'anderes Ereignis'],
  ]],
  // Gleichstand: nichts aussortieren
  ['Jude Bellingham PSA 10 Topps Stadium Club Chrome', 'topps', [
    ['2020-21 Topps Stadium Club Chrome Jude Bellingham PSA 10', null],
    ['2020-21 Topps Stadium Club Chrome Jude Bellingham RC PSA 10', null],
    ['2022-23 Topps Stadium Club Chrome Jude Bellingham PSA 10', null],
    ['2022-23 Topps Stadium Club Chrome UCC Jude Bellingham PSA 10', null],
  ]],
];

let ok = 0, bad = 0;
pruefeKarte('Pokemon Lugia 029/030 30th Classic Collection 2021 CGC 9',null);
for(const t of ['Pokemon Unown A B Unseen Forces English','Pokemon Unown A/28 B PSA 10',
  'Pokemon Unown A - 14 Unseen Forces PSA 10','Pokemon Unown A/28 Triumphant PSA 10',
  'Pokemon Unown A/28 Pikachu PSA 10','Pokemon Unown A PSA 10','Pokemon Icognito ! PSA 10',
  'Pokemon Icognito ?/28 EX Verborgene Mächte 42/146 PSA 10']) {
  const r=E.analyze(t,{pokemonDb:db});
  if(!r.pokemon?.ok && !r.queries?.length)ok++;else{bad++;console.log('FALSCH Zeichen ohne Beleg',t);}
}
for (const [t,id] of [
  ['Pokemon Icognito X 30/105 Neo Destiny Deutsch NM','neo4-30'],
  ['Pokemon Unown X 71/132 Secret Wonders English NM','dp3-71'],
  ['Pokemon Icognito X 71/132 Rätselhafte Wunder Deutsch NM','dp3-71'],
  ['Pokemon Unown Y 71/132 Secret Wonders English NM',null],
  ['Pokemon Unown X 70/132 Secret Wonders English NM',null],
  ['Pokemon Unown [W] 30/105 Neo Destiny English NM',null],
  ['Pokemon Unown [A] 65/130 Diamond & Pearl English NM','dp1-65'],
  ['Pokemon 2x Icognito X 30/105 Neo Destiny Deutsch NM',null],
  ['Pokemon Unown X 3 cards English NM',null]
]) pruefeKarte(t,id);
// F-086. Die Nummernauswahl bleibt offen, bis das Foto geprüft wurde.
for (const [t,numbers] of [
  ['Pokemon Silver Tempest Unown VSTAR EN PSA 10','66,199'],
  ['Pokemon Silberne Sturmwinde Icognito VSTAR Deutsch PSA 10','66,199'],
  ['Pokemon Unown EX Unseen Forces English PSA 10',''],
  ['Pokemon Unown A/28 English PSA 10',''],
  ['Pokemon Silver Tempest Unown VSTAR 066/195 EN PSA 10','']
]) {
  const r=E.analyze(t,{pokemonDb:db}), choices=E.pokemonChoices(r,db);
  if(choices.map(c=>c.number).join(',')===numbers && (!numbers || (!r.pokemon?.ok && !r.queries?.length &&
      choices.every(c=>E.analyze(t+' '+c.tag,{pokemonDb:db}).pokemon?.card?.localId===c.number.padStart(3,'0')))))ok++;
  else{bad++;console.log('FALSCH Nummernauswahl',t,choices.map(c=>c.number));}
}
// F-084. Die Katalogkennung für das Fragezeichen ist %3F.
for (const sign of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ!?') {
  const id=sign==='?'?'%3F':sign;
  for (const t of ['Pokemon Icognito '+id+' EX Verborgene Mächte Icognito Deutsch NM',
    'Pokemon Unown '+id+' Unseen Forces Unown Collection English NM',
    'Unown '+sign+'/28 English PSA 10','Icognito ['+sign+'] EX Verborgene Mächte Deutsch PSA 9']) {
    pruefeKarte(t,'exu-'+id);
  }
}
for(const t of ['Pokemon Unown Unseen Forces PSA 10','Pokemon Unown! Unseen Forces PSA 10',
  'Pokemon Unown ? Unseen Forces PSA 10','Pokemon Unown A/29 Unseen Forces PSA 10',
  'Pokemon Unown A + B EX Unseen Forces PSA 10','Pokemon Unown A/B EX Unseen Forces PSA 10',
  'Pokemon Unown A EX Unseen Forces Unown B English PSA 10',
  'Pokemon Unown A/28 14/75 English PSA 10','Pokemon Unown A/28 Neo Discovery English PSA 10',
  'Pokemon Unown V 065/195 Silver Tempest Unseen Forces PSA 10',
  'Pokemon Unown A/28 Japanese PSA 10','Pokemon Unown A/28 2023 PSA 10',
  'Pokemon Unown A/28 #B PSA 10','Pokemon Unown A/28 #14 PSA 10',
  'Pokemon Icognito !/28 und ?/28 Deutsch PSA 9','Pokemon Unown A/28 1st Edition PSA 10']) {
  const r=E.analyze(t,{pokemonDb:db});
  if(!r.pokemon?.ok && !r.queries?.length) ok++; else {bad++;console.log('FALSCH unklare Zeichen',t);}
}
pruefeKarte('Pokemon Unown [A] 14/75 Neo Discovery English NM','neo2-14');
pruefeKarte('Pokemon Unown V 065/195 Silver Tempest English NM','swsh12-065');
pruefeKarte('Pokemon Unown ! 42/146 Legends Awakened English NM','dp6-42');
for(const [t,expected] of [['Pokemon Unown ?/28 English PSA 10','unown ?/28 PSA 10'],
  ['Icognito A EX Verborgene Mächte Deutsch PSA 9','icognito A/28 PSA 9']]){
  const r=E.analyze(t,{pokemonDb:db});
  if(r.queries?.[0]===expected && r.queries.length>=2 && !r.queries.join(' ').includes('%3F'))ok++;
  else{bad++;console.log('FALSCH Zeichensuche',t,r.queries);}
}
// F-083. Die Mehrheit darf den zweiten Druck nicht verdecken.
for (const [t,vs,want] of [
  ['Pokémon Shiny Rayquaza GX PSA 9',['160/168','177a/168','177a/168','177a/168'],true],
  ['Pokemon Golduck PSA 10',['50a','050B'],true],
  ['Pokemon Golduck PSA 10',['50a','050A'],false],
  ['Pokemon Jirachi PSA 10',['XY67','XY67a'],true],
  ['Pokemon Shaymin EX PSA 10',['77','77a'],true],
  ['Pokemon Shaymin EX PSA 10',['77a','77a/108'],false]
]) {
  const r=E.analyze(t,{pokemonDb:db}), sales=vs.map(x=>t+' '+x).filter(E.soldFilter(r.p,r.pokemon));
  if(sales.length===vs.length && !!E.mixedNumbers(r.p,r.pokemon,sales)===want) ok++;
  else {bad++;console.log('FALSCH Druckkonflikt',t,vs,sales);}
}
// F-082. Dieselbe Regel für reine Nummern und für Promos mit Präfix.
for (const [t,id] of [
  ['Pokemon Golduck 50a Aquapolis English NM','ecard2-50a'],
  ['Pokemon Entoron #050B Aquapolis Deutsch NM','ecard2-50b'],
  ['Pokemon Golduck 50a/144 Aquapolis English NM',null],
  ['Pokemon Golduck 50c Aquapolis English NM',null],
  ['Pokemon Golduck 50a 50b Aquapolis English NM',null],
  ['Pokemon Jirachi XY67a XY Black Star Promos English NM','xyp-XY67a'],
  ['Pokemon Jirachi XY 067A Promo English NM','xyp-XY67a'],
  ['Pokemon Jirachi XY67 Promo English NM','xyp-XY67'],
  ['Pokemon Shaymin EX 77a Roaring Skies English NM','xy6-77a'],
  ['Pokemon Shaymin EX 77/108 Roaring Skies English NM','xy6-77'],
  ['Pokemon Shaymin EX 77a 77 Roaring Skies English NM',null],
  ['Pokemon Shaymin EX 77a 77/108 Roaring Skies English NM',null],
  ['Pokemon Shaymin EX 77a/108 Roaring Skies English NM','xy6-77a']
]) pruefeKarte(t,id);
pruefeKarte('Pokemon Glurak 4/102 30 Jahre Classic Collection 2021 CGC 9',null);
pruefeKarte('Pokemon Glurak 4/102 25th Classic Collection 2026 CGC 9',null);
pruefeKarte('Pokemon Glurak 4/102 30th Celebrations Classic Collection 2026 CGC 9','30th-c-001');
pruefeKarte('Pokemon Glurak 4/102 Classic Collection 2021 Deutsch','cel25cc-CC002');
const deckJP=E.analyze('Lugia ex EX Holo Japanisch Pokemon TCG Classic: Venusaur 017/032 2023 PSA 9',{pokemonDb:db});
if(deckJP.pokemon?.ok && deckJP.pokemon.noCatalog && !deckJP.pokemon.tcgdexId &&
    deckJP.pokemon.set.name==='Pokemon TCG Classic' && deckJP.pokemon.card.localId==='017' &&
    deckJP.queries?.[0]==='lugia ex 017/032 PSA 9') ok++;
else {bad++;console.log('FALSCH TCG Classic JP');}
// F-079. Ein Namensfragment oder ein japanisches Füllwort genügt nicht.
for (const [name,num] of [['リザードン','137'],['ゲンガー','150']]) {
  const title=name+' 30th CELEBRATION '+num+'/103 ポケモンカード';
  pruefeKarte(title,'M6a-'+num);
  if(E.analyze(title,{pokemonDb:db}).p.lang==='ja')ok++;
  else {bad++;console.log('FALSCH Sprache',title);}
}
for(const t of ['リザードンex 30th CELEBRATION 137/103 ポケモンカード',
  'ゲンガー 30th CELEBRATION 137/103 ポケモンカード','リザードン 30th CELEBRATION 137/128 ポケモンカード',
  '30th CELEBRATION 137/103 ポケモンカード','リザードン 30th CELEBRATION 137/103 ポケモンカード Deutsch'])
  pruefeKarte(t,null);
// F-078. Ohne Nummer nur bei genau einem passenden Jubiläumsdruck.
pruefeKarte('Glurak 30th Celebration Pokemon Deutsch Holo','30th-c-001');
pruefeKarte('Pokémon Glurak 30 Jahre Holo Deutsch NM','30th-c-001');
pruefeKarte('Glurak 30th Celebration Pokemon Deutsch Holo PSA 10','30th-c-001');
for (const t of ['Gengar 30th Celebration Pokemon Deutsch Holo','Lugia 30th Celebration Pokemon Deutsch Holo',
  'Glurak 30th Celebration Pokemon Holo','Glurak 30th Celebration Pokemon Deutsch EX',
  'Glurak 30th Celebration Pokemon Deutsch Promo','Pokemon Glurak 30 Jahre Deutsch 1. Edition',
  'Glurak 30th Celebration 2023 Deutsch Pokemon','Glurak 30th Celebration Deutsch Pokemon 999/128'])
  pruefeKarte(t,null);
// F-077. Gleiches Verhältnis in mehreren Sets, der Name muss in einem passen.
pruefeKarte('Pikachu 4/102 Celebrations',null);
pruefeKarte('Pokemon Pikachu 4/102 Classic Collection 30 Jahre Deutsch',null);
pruefeKarte('Pokemon Birthday Pikachu 24/53 Celebrations English','cel25cc-CC008');
pruefeKarte('Pokemon Charizard 4/102 30th Celebration English','30th-c-001');
pruefeKarte('Pokemon Lugia 9/111 Neo Genesis 30 Jahre Classic Collection Deutsch','30th-c-029');
// F-076. Die letzte Karte kann denselben Namen wie eine andere Karte tragen.
for (const lang of ['English','Deutsch']) {
  for (const id of ['97','146']) pruefeKarte('Pokemon Xerneas EX '+id+'/146 XY '+lang+' NM','xy1-'+id);
  for (const id of ['027','088','101','190','214','225'])
    pruefeKarte('Pokemon Pikachu '+id+'/225 SVP Black Star Promos '+lang+' NM','svp-'+id);
}
pruefeKarte('Pokemon Pikachu with Grey Felt Hat 085/225 SVP Black Star Promos English NM','svp-085');
pruefeKarte('Pokemon Pikachu 085 / 225 SVP Black Star Promos English NM','svp-085');
pruefeKarte('Pokemon Pikachu 085/225 SVP Black Star Promos English NM','svp-085');
pruefeKarte('Pokemon Pikachu SVP 085 Promo Deutsch','svp-085');
pruefeKarte('Pokemon Pikachu SVP 085 Promo English','svp-085');
pruefeKarte('Pokemon Charmander SVP 085 Promo English',null);
pruefeKarte('Pokemon Bulbasaur 085/225 SVP Black Star Promos English NM',null);
pruefeKarte('Pokemon Glumanda 98/97 EX Drache Deutsch NM','ex3-98');
pruefeKarte('Pokemon Bisasam 39/95 EX Team Magma vs Team Aqua Deutsch NM','ex4-39');
pruefeKarte('Pokemon Glumanda 97/165 Expedition Deutsch NM','ecard1-97');
pruefeKarte('Pokemon Xerneas EX 97 / 146 XY English NM','xy1-97');
pruefeKarte('Pokemon Xerneas EX 146 XY English NM','xy1-146');
pruefeKarte('Pokemon Magmortar 12/123 Mysterious Treasures English NM','dp2-12');
for (const s of db.sets.filter(s=>s.g==='i' && /^EX /.test(s.de))) {
  const c=s.k.find(c=>c[2] && /^\d+$/.test(c[0]));
  if(c) pruefeKarte('Pokemon '+c[2]+' '+c[0]+'/'+s.o+' '+s.de+' Deutsch NM',s.id+'-'+c[0]);
}
// F-075. Auch bei explizitem Setnamen keine fremde Katalog-ID erzwingen.
function pruefeKarte(t, erwartet) {
  const m=E.analyze(t,{pokemonDb:db}).pokemon;
  const ist=m?.ok ? m.set.id+'-'+m.card.localId : null;
  if (ist===erwartet) ok++;
  else {bad++; console.log('FALSCH',t,ist,'erwartet',erwartet);}
}
for(const [t,id] of [
  ['Pokemon Lugia ex 017/034 Classic Collection 2023 CGC 9',null],
  ['Pokemon Lugia ex 017/034 Classic Collection CGC 9',null],
  ['Pokemon Lugia ex Classic Collection 2023 CGC 9',null],
  ['Pokemon Lugia Classic Collection 2024 CGC 9',null],
  ['Pokemon TCG Classic Collection Lugia 9/111 30 Jahre Deutsch','30th-c-029'],
  ['Pokemon Glurak Classic Collection 2023 Deutsch',null],
  ['Pokemon Lugia 028/030 30th Classic Collection English',null],
  ['Pokémon Glurak 4/102 Holo Deutsch 30 Jahre – NM Raw','30th-c-001'],
  ['Pokémon Gengar 94/102 PSA 10 GEM MINT | 30 Jahre | Classic Collection | Deutsch','30th-c-018'],
  ['Pokémon Karpador 203/193 PSA 10 Deutsch 30 Jahre Classic Collection GEM MT','30th-c-030'],
  ['Charizard - Englisch - Pokemon 30th Celebration Classic Collection Glurak - NM','30th-c-001'],
  ['Glurak Charizard 4/102 Celebrations Classic Collection Holo EN 1 Auflage Grade 9','cel25cc-CC002']
]) pruefeKarte(t,id);
if(E.analyze('Pokemon Lugia ex 017/034 CGC 9 Classic Collection 2023',{pokemonDb:db}).queries?.[0]==='lugia ex 017/034 CGC 9') ok++;
else {bad++;console.log('FALSCH Classic-Suche');}
// F-042 (eBay, 17.12.2026) Einen eBay-Verkauf bei abweichenden Umrechnungen nur einmal zählen
{
  const a={title:'One Piece Zoro',date:'14. Dez. 2026',price:19.22,url:'https://www.ebay.de/itm/123456789012'};
  for(const [b,same] of [[{...a,price:19.05},true],[{...a,price:19.05,url:'https://www.ebay.com/itm/Card/123456789012?x=1'},true],
    [{...a,url:'https://www.ebay.de/itm/123456789013'},false],[{...a,url:null},false],[{...a,date:'13. Dez. 2026'},false]]) {
    const rows=[]; E.addSale?.(rows,a);E.addSale?.(rows,b);
    if(rows.length===(same?1:2))ok++;else{bad++;console.log('FALSCH F-042',rows.length);}
  }
  const rows=[]; E.addSale?.(rows,a);E.addSale?.(rows,{...a,offer:true});
  if(rows.length===1 && rows[0].offer && !a.offer) ok++;else{bad++;console.log('FALSCH F-042 Preisvorschlag');}
}
// F-040 (eBay, 17.12.2026) PRB-Nummer auch bei The Best mit Bandangabe verlangen
{
  for(const [name,no] of [['The Best Vol. 1',1],['Premium Booster Vol. 2',2],['The Best Volume 3',3],['The Best',0]]) {
    const p=E.parse('One Piece Nami OP01-016 '+name);
    if(p.variant.prb===no)ok++;else{bad++;console.log('FALSCH F-040',name,p.variant.prb);}
  }
}
for (const [s,risk] of [['Customer Card',true],['Customer-Karten',true],['Customer Service',false],['Customs',false]]) {
  const r = E.analyze('One Piece Boa Hancock OP07-051 Japanisch '+s,{opDb});
  if (risk ? r.kind === 'fake' && !r.queries && !E.soldFilter(r.p)('One Piece Boa Hancock OP07-051 Japanisch') : !r.p.fake) ok++;
  else {bad++; console.log('FALSCH F-055',s,r.kind);}
}
for (const [title, expected] of [
  ['PSA One Piece TCG EN Monkey D. Luffy OP13-118 Manga Alt Art PSA 10 2025',10],
  ['PSA Pokémon Pikachu 025/165 English no PSA 10',null],
  ['PSA Pokémon Pikachu 025/165 English PSA 10 Kandidat',null],
  ['PSA Pokémon Pikachu 025/165 English PSA 8 PSA 9',null],
  ['PSA Pokémon Pikachu 025/165 English PSA 9 PSA 9',9],
]) {
  const g = E.analyze(title,{opDb,pokemonDb:db}).p.grading;
  if ((g?.grade ?? null) === expected && (!expected || g.firm === 'PSA')) ok++;
  else {bad++; console.log('FALSCH F-058', title, g);}
}
// F-059. Auch gespeicherte Vergleiche, Hinweise und Ersatznoten brauchen eine klare Sprache.
{
  const t = 'One Piece Zoro OP06-118 Manga PSA 10';
  for (const [suffix,override,kind] of [
    ['',{},'languageMissing'],[' EN JP',{lang:'en'},'languageConflict'],[' JP',{lang:'en'},'languageConflict'],
    [' EN',{langConflict:true},'languageConflict'],['',{lang:'en'},'graded'],[' EN',{},'graded'],
  ]) {
    const r = E.analyze(t+suffix,{opDb,override});
    const clear = kind === 'graded';
    const pass = r.kind === kind && (clear ? r.queries?.length : !r.queries && !E.opChoices(r).length);
    if (pass) ok++; else {bad++; console.log('FALSCH F-059',suffix,override,r.kind);}
    for (const opt of [{},{anyGrade:true},{anyLang:true},{anyVariant:true}]) {
      const f = E.soldFilter(r.p,null,opt);
      if (!!f(t+' English') === clear && !f(t) && !f(t+' JP') && !f(t+' EN JP')) ok++;
      else {bad++; console.log('FALSCH F-059',suffix,override,opt);}
    }
  }
}
for (const suffix of ['', ' PSA 10']) {
  const promo = E.analyze('One Piece Luffy P-055 College Basketball US Voyage EN'+suffix,{opDb});
  if (!E.opChoices(promo).length && (suffix ? promo.queries?.length : !promo.onepiece?.chosen)) ok++;
  else {bad++; console.log('FALSCH F-060',suffix);}
}
for (const [t,num,kind] of [
  ['Pokémon Shiny Rayquaza GX PSA 9','240/150','graded'],
  ['Pokémon Shiny Rayquaza GX #240 PSA 9','240 / 150','graded'],
  ['Pokémon Shiny Rayquaza GX 177a/168 PSA 9','240/150','identityConflict'],
  ['Pokémon Shiny Rayquaza GX 240/168 PSA 9','240/150','identityConflict'],
  ['Pokémon Glurak ex 006/165 Deutsch','6/165','raw'],
  ['Pokémon Glurak ex 006/165 Deutsch','199/165','identityConflict'],
]) {
  const r = E.analyze(t,{pokemonDb:db,override:{cardNumber:num}});
  const pass = r.kind === kind && (kind === 'identityConflict' ? !r.queries && !r.pokemon :
    kind === 'raw' ? r.pokemon?.ok : r.p.lang === 'ja' && r.queries?.[0].includes('240') &&
    !E.soldFilter(r.p,r.pokemon)('Rayquaza GX #177a/168 PSA 9') && E.soldFilter(r.p,r.pokemon)('Rayquaza GX 240/150 JP PSA 9'));
  if(pass) ok++; else {bad++; console.log('FALSCH F-061',t,num,r.kind);}
}
for (const [t,f,g] of [['PSA AGS 9.5','AGS',9.5],['PSA CGC 10','CGC',10],['PSA 9 BGS','PSA',9],['BGS PSA 10','PSA',10]]) {
  const grade = E.parse('Topps Chrome Max Verstappen #152 '+t).grading;
  if (grade?.firm === f && grade.grade === g) ok++;
  else {bad++; console.log('FALSCH F-063',t,grade);}
}
// F-064 (Chrome, 18.12.) Zwei getrennte Noten sind kein sicherer Einzel-Slab.
for (const base of ['Topps Chrome F1 Max Verstappen Gold Wave', 'Pokémon Pikachu 025/165 English', 'One Piece Nami OP01-016 EN']) {
  const pair = base + ' PSA 10 / 9', single = base + ' PSA 10';
  if (E.analyze(pair,{}).kind === 'multi' && !E.soldFilter(E.parse(pair))(single) &&
      !E.soldFilter(E.parse(single))(pair)) ok++;
  else {bad++; console.log('FALSCH F-064',pair);}
}
for (const [t,multi] of [['BGS 9,5 / 9',true],['PSA 10 /99',false],['PSA 10 / 99',false],['PSA 10 /5',false],['PSA 9/10',false],['PSA 9 / 10',false]]) {
  if (!!E.parse('Topps Chrome F1 Max Verstappen '+t).multi === multi) ok++;
  else {bad++; console.log('FALSCH F-064',t);}
}
for (const [t,player,num] of [
  ['Formula 1 Lewis Hamilton Pink Wave /225','Lewis Hamilton',null],
  ['F 1 Lewis Hamilton Driver of the Day Abu Dhabi #155','Lewis Hamilton','155'],
  ['FORMULA ONE F 1 LA PASSIONE MAX VERSTAPPEN 49/75','Max Verstappen',null],
  ['F1 Oracle Red Bull Racing Max Verstappen Lazer Refractor','Max Verstappen',null],
  ['F1 Max Verstappen Logofractor #152 07/10','Max Verstappen','152'],
  ['Formel 1 Max Verstappen Grand Prix Winner USA 129','Max Verstappen','129'],
  ['F1 George Russell Inside Trax IT1','George Russell','it1'],
  ['Formula 1 Verstappen Portrait #1','Verstappen','1']]) {
  const x = E.toppsParts(E.parse('Topps Chrome '+t));
  if (x.player.toLowerCase() === player.toLowerCase() && (x.number || x.soft) === num) ok++;
  else {bad++; console.log('FALSCH F-065',t,x.player,x.number || x.soft);}
}
// F-066 (Chrome, 18.12.) Die Reihenfolge der Preise identifiziert keinen Promo-Druck.
for (const t of ['P-017 Promo Alt Art Japanese','OP07-047 Promo Alt Art EN','P-038 Promo EN','OP07-047 Promotional English']) {
  const r = E.analyze('One Piece Trafalgar Law '+t,{opDb});
  if (r.onepiece?.rangeOnly && !r.onepiece.chosen && !E.opChoices(r).length) ok++;
  else {bad++; console.log('FALSCH F-066',t,r.onepiece?.chosen?.label);}
}
for (const t of ['OP01-047 Romance Dawn Alt Art EN','OP07-047 Alt Art EN']) {
  const r = E.analyze('One Piece Trafalgar Law '+t,{opDb});
  if (r.onepiece?.chosen?.label.includes('Parallel')) ok++;
  else {bad++; console.log('FALSCH F-066 regulär',t);}
}
for (const [t,lang,conflict] of [['#IT-1',null,false],['Inside Trax IT-1 EN','en',false],
    ['#FR-12 EN','en',false],['#DE-2','',false],['#IT-1 EN IT','en',true],['#IT-1 IT','it',false]]) {
  const p = E.parse('Topps Chrome F1 George Russell '+t);
  if ((p.lang || null) === (lang || null) && p.langConflict === conflict) ok++;
  else {bad++; console.log('FALSCH F-068',t,p.lang,p.langConflict);}
}
for (const suffix of ['Pre Errata','Post-Errata','Errata','Pre-Errata / Errata']) {
  const r = E.analyze('One Piece Nami OP01-016 English Alt Art '+suffix,{opDb});
  if (!r.onepiece?.chosen && !E.opChoices(r).length && !r.queries?.length) ok++;
  else {bad++; console.log('FALSCH F-069 RAW',suffix);}
}
{
  const r = E.analyze('One Piece Nami OP01-016 EN Pre Errata PSA 9',{opDb});
  if (E.opChoices(r).length >= 2 && !r.onepiece?.chosen && r.queries?.length) ok++;
  else {bad++; console.log('FALSCH F-069 Motivwahl');}
}
for (const [t,multi] of [['/99 RC Green + /150 Blue + Base Card',true],['Green /99 + Base',true],
    ['Gold /50 + Red /5',true],['Green /99 + Toploader',false],['Green Auto + Patch /99',false],
    ['Green /99 + Versand',false],['Black & White Raywave /99',false],['Gold /50 + PSA 10',false]]) {
  const r = E.analyze('2020-21 Jamal Musiala Topps Chrome '+t,{});
  if ((r.kind === 'multi')===multi && (!multi || !r.queries)) ok++;
  else {bad++; console.log('FALSCH F-070',t,r.kind);}
}
// F-071 (eBay, 18.12.) Die ETB als Herkunft einer nummerierten Promo ist keine versiegelte Box.
for (const [t,kind] of [
  ['Charmander SVP 044 Obsidian Flames ETB Pokemon Center Promo Stamped PSA 9','graded'],
  ['Noctowl Stellar Crown ETB, SVP 141, Center Stamped PSA 10','graded'],
  ['Team Rocket Wobbuffet SVP 203 Pokemon Center ETB Stamped Promo Card','raw'],
  ['Pokemon Center ETB sealed mit Promo SVP 044','sealed'],
  ['Pokemon Center ETB Promo SVP 044 versiegelt','sealed'],
  ['Pokemon Center Elite Trainer Box + SVP 044 Stamped Promo','sealed'],
  ['Pokemon Center ETB SVP 044 + Booster Box PSA 10','sealed'],
  ['Pokemon Center ETB mit SVP 044 Promo','sealed']]) {
  const r = E.analyze('Pokemon '+t,{});
  if (r.kind === kind) ok++;
  else {bad++; console.log('FALSCH F-071',t,r.kind);}
}
for (const t of ['Snorlax Svp 051 Psa 9','Pokemon Charmander SVP044','Magneton SVP 159 PSA 10','Eevee SVP 173','Pokemon Pikachu SVP EN 027 PSA 9']) {
  const r = E.analyze(t,{pokemonDb:db});
  if (r.kind === 'stampMissing' && !r.queries && !r.ersatzQuery && !E.soldFilter(r.p,r.pokemon)(t)) ok++;
  else {bad++; console.log('FALSCH F-072',t,r.kind);}
}
for (const t of ['Pokemon Eevee 133/165 PSA 10','Pokemon Charmander SVP 044 German PSA 9',
  'Pokemon Magneton SVP159 Pokemon Center Stamped PSA 10','Pokemon Snorlax SVP051 Unstamped PSA 9']) {
  const r = E.analyze(t,{pokemonDb:db});
  if (r.kind === 'graded' && r.queries?.length) ok++;
  else {bad++; console.log('FALSCH F-072 eindeutig',t,r.kind);}
}
const chicago = E.analyze('2023 Topps Chrome UCL National Chicago Exklusiv JAMAL MUSIALA Refractor München',{});
if (E.toppsParts(chicago.p).player.toLowerCase() === 'jamal musiala' && /national chicago/i.test(chicago.queries?.[0])) ok++;
else {bad++; console.log('FALSCH F-057',chicago.queries);}
// F-054 (Chrome, 18.12.) Bei widersprechenden Merkmalen den regulären Kaufwert sperren.
for (const [title, cardName, edition, conflict] of [
  ['Pokémon Glurak EX 006/165 151 Deutsch', 'Pikachu', 'Drachenwandel', true],
  ['Pokémon Glurak EX 006/165 151 Deutsch', 'Charizard', '151', false],
  ['Pokémon Glurak EX 006/165 151 Deutsch', 'Glurak-ex', 'Drachenwandel', true],
  ['Pokémon Glurak EX 006/165 151 Deutsch', 'Pokémon', 'Karmesin & Purpur', false],
  ['Pokémon Glurak EX 006/165 151 Deutsch', 'Glurak, Pikachu', 'unbekannt', false],
  ['Pokémon Pikachu 025/165 English PSA 10', 'Eevee', '', true],
  ['Pokémon Pikachu 025/165 English PSA 10', 'Pikachu', '151', false],
  ['Pokémon Glurak ex 151 Deutsch', 'Pikachu', '', true],
  ['Pokémon Glurak ex 151 Deutsch', 'Charizard', '', false],
]) {
  const r = E.analyze(title, {pokemonDb: db, override: {cardName, edition}});
  if (conflict ? r.kind === 'identityConflict' && !r.queries && !r.pokemon && !E.pokemonChoices(r,db).length :
      ['raw','graded'].includes(r.kind)) ok++;
  else {bad++; console.log('FALSCH F-054',title,cardName,edition,r.kind);}
}
// F-053 (18.12.) Auch ein signiertes Angebot selbst darf keinen regulären Wert erhalten.
for (const s of ['Pokémon Glurak ex 199/165 Deutsch BGS 8.5 Auto 10','Pokémon Pikachu 025/165 English Signed',
    'Pokémon Glurak ex 151 Handsigniert','Pokémon Pikachu 025/165 ohne Rahmen mit Signatur']) {
  const r = E.analyze(s,{pokemonDb:db});
  if (r.kind === 'signature' && !r.queries && !r.pokemon && !E.pokemonPrice({trend:50},r.p) && !E.soldFilter(r.p,r.pokemon)(s)) ok++;
  else {bad++; console.log('FALSCH F-053',s,r.kind);}
}
// F-039 (eBay, 17.12.2026) Individuelle Crimps und Fehlschnitte aus dem Preisvergleich nehmen
{
  for(const s of ['Pokémon Evoli 133/165 Evolutions Deutsch – Crimp Error Karte','Pokémon Pikachu 025/165 English PSA 10 Miscut','One Piece Nami OP01-016 English Fehlschnitt','2026 Topps Chrome Aaron Judge #7 crimped']) {
    const r=E.analyze(s,{pokemonDb:db,opDb});
    if(r.kind==='physicalDefect' && !r.queries && !E.soldFilter(r.p,r.pokemon)(s)) ok++;
    else {bad++;console.log('FALSCH F-039',s,r.kind);}
  }
  for(const s of ['One Piece Nami OP01-016 English Pre Errata','Pokemon Pikachu 025/165 Error Text']) {
    if(E.analyze(s,{pokemonDb:db,opDb}).kind!=='physicalDefect') ok++;
    else {bad++;console.log('FALSCH F-039',s);}
  }
}
// F-038 (eBay, 17.12.2026) Kalenderkarten und Pokémon Together von anderen Stempeln trennen
{
  for(const [suffix,tag] of [['Weihnachtskalender 2025','Schneeflocke'],['Holiday Calendar','Schneeflocke'],['Snowflake Stamp','Schneeflocke'],['Gemeinsam Post Event','Pokémon Together'],['Pokémon Gemeinsam','Pokémon Together'],['Pokemon Together Stamp','Pokémon Together']]) {
    const r=E.analyze('Pokémon TCG Evoli 133/165 Deutsch '+suffix,{pokemonDb:db});
    if(r.rawSpecial===tag && r.queries?.length && !E.pokemonPrice({trend:3},r.p)) ok++;
    else {bad++;console.log('FALSCH F-038',suffix,r.rawSpecial);}
  }
}
// F-037 (eBay, 17.12.2026) Perspectives als Insert vom Topps-Spielernamen trennen
{
  for(const name of ['Shohei Ohtani Perspectives','Perspectives Aaron Judge']) {
    const t=E.toppsParts(E.parse('Topps Chrome Update 2026 '+name+' Refractor'));
    if(t.inserts.has('perspectives') && t.player===(name.includes('Judge')?'Aaron Judge':'Shohei Ohtani')) ok++;
    else {bad++;console.log('FALSCH F-037',t.player);}
  }
}
// F-036 (eBay, 17.12.2026) Chrome Update und reguläre Topps-Drucke auch bei gleicher Nummer trennen
{
  for(const [title,product] of [['Topps Chrome Update','chrome update'],['Topps Update Series','update'],['Topps Chrome','chrome']]) {
    const t=E.toppsParts(E.parse(title+' Shohei Ohtani #1'));
    if(t.product===product) ok++; else {bad++; console.log('FALSCH F-036',t.product);}
  }
}
// F-035 (eBay-Titel und Gegenproben, 17.12.2026) Koreanisches KO nach One-Piece-Setcodes als Sprachangabe auswerten
{
  for(const [title,lang] of [['One Piece OP09 KO #051 Boa Hancock PSA 10','ko'],['Nami OP01-016 KO PSA 10','ko'],['One Piece EB-05 KO Nami','ko'],['Topps Chrome KO Ohtani',null],['One Piece Nami KO Effects',null]]) {
    const p=E.parse(title);
    if(p.lang===lang)ok++;else{bad++;console.log('FALSCH F-035',title,p.lang);}
  }
}
// F-034 (eBay-Titel und Gegenproben, 17.12.2026) Bei Topps 50/50 Serie, Ereignis, Nummer und Auflage getrennt lesen
{
  for(const [text,num,serial] of [['Topps Chrome 50/50 Shohei Ohtani HR #30',null,null],['Topps Chrome 50/50 Shohei Ohtani #43 HR #27 /99','43','99'],['Topps Chrome Aaron Judge Gold 50/50 #7','7','50'],['Topps Chrome Shohei Ohtani Gold 50/50 #7','7','50']]) {
    const t=E.toppsParts(E.parse(text));
    if(t.number===num && t.serial===serial)ok++;else{bad++;console.log('FALSCH F-034',text,t.number,t.serial);}
  }
}
// F-033 (eBay-Titel und Gegenproben, 17.12.2026) Topps-Doppelkarten aus Einzelvergleichen herausfiltern
{
  for(const name of ['Shohei Ohtani & Sandy Koufax','Lionel Messi & Cristiano Ronaldo']) {
    const r=E.analyze('Topps Chrome '+name+' Refractor',{});
    if(!r.queries?.length)ok++;else{bad++;console.log('FALSCH F-033',name,r.queries);}
  }
}
// F-032 (eBay-Titel und Gegenproben, 17.12.2026) Wrecking Crew und Teamnamen im Topps-Spielernamen erkennen
{
  for(const name of ['Shohei Ohtani Wrecking Crew','Wrecking-Crew Aaron Judge','Shohei Ohtani Dodgers','Los Angeles Dodgers Shohei Ohtani']) {
    const t=E.toppsParts(E.parse('Topps Chrome 2026 '+name+' Refractor'));
    if(t.inserts.has('wrecking crew')===name.includes('Wrecking') && t.player===(name.includes('Judge')?'Aaron Judge':'Shohei Ohtani')) ok++;
    else {bad++;console.log('FALSCH F-032',t.player);}
  }
}
// F-031 (eBay-Titel und Gegenproben, 17.12.2026) Vierten Druck des Pokémon-Grundsets von regulären Drucken trennen
{
  for(const s of ['1999-2000','4th Print','Fourth Printing','4. Druck']) {
    const r=E.analyze('Pokemon Pikachu 58/102 Base Set English '+s,{pokemonDb:db});
    if(r.rawSpecial && r.queries?.length && !E.pokemonPrice({trend:3},r.p))ok++;
    else {bad++;console.log('FALSCH F-031',s,r.rawSpecial);}
  }
}
// F-030 (eBay-Titel und Gegenproben, 17.12.2026) Big Ticket Players als Topps-Insert vom Spielernamen trennen
{
  for(const name of ['Shohei Ohtani Big Ticket Player','Big Ticket Players Aaron Judge','Big-Ticket-Players Shohei Ohtani']) {
    const p=E.parse('Topps Chrome 2026 '+name+' Refractor'), t=E.toppsParts(p);
    if(t.inserts.has('big ticket players')&&t.player===(name.includes('Judge')?'Aaron Judge':'Shohei Ohtani')) ok++;
    else {bad++;console.log('FALSCH F-030',t.player);}
  }
}
// F-029 (eBay-Titel und Gegenproben, 17.12.2026) Topps-Insertcodes mit führenden Ziffern vollständig vergleichen
{
  for(const [code,expected] of [['91CB-1','91cb1'],['#86BC9','86bc9'],['#91CB-01','91cb1'],['2025/26',null],['PSA-10',null],['#1','1'],['17/99',null]]) {
    const t=E.toppsParts(E.parse('Topps Chrome Shohei Ohtani '+code));
    if(t.number===expected) ok++; else {bad++;console.log('FALSCH F-029',code,t.number);}
  }
}
// F-028 (eBay-Titel und Gegenproben, 17.12.2026) Bei möglicher Note und zweiter Notenangabe den RAW-Vergleich aussetzen
{
  for(const name of ['Pokemon Pikachu 025/165','One Piece Nami OP01-016 EN','Topps Chrome Lionel Messi #7']) {
    const title=name+' PSA 10 Kandidat BGS 9.5',ctx={pokemonDb: db, opDb},r=E.analyze(title,ctx);
    if(r.kind==='graded' && !r.queries && r.p.grading.unsure && !r.p.grading.grade &&
      E.analyze(name+' PSA 10 Kandidat',ctx).kind==='raw' &&
      E.analyze(title,{...ctx,override:{ungraded:true}}).kind==='raw' &&
      E.analyze(title,{...ctx,override:{grading:{firm:'BGS',grade:9.5}}}).queries?.length) ok++;
    else {bad++;console.log('FALSCH F-028',name);}
  }
}
// F-027 (eBay-Titel und Gegenproben, 17.12.2026) Autogrammcodes mit Grader-Kürzel von einer nachfolgenden Slab-Note trennen
{
  for(const [suffix,grade,num] of [['PSA-ND',null,'psand'],['PSA-ND SV Elversberg PSA 10',10,'psand'],['PSA-ND SV Elversberg BGS 9',9,'psand'],['PSA-GM 10',10,null],['PSA-DNA 9',9,null],['PSA-10',10,null]]) {
    const p=E.parse('Topps Bundesliga Noah Darvich Auto '+suffix), number=E.toppsParts(p).number;
    if((p.grading?.grade??null)===grade && number===num) ok++; else {bad++;console.log('FALSCH F-027',suffix,p.grading,number);}
  }
}
// F-025 (eBay-Titel und Gegenproben, 17.12.2026) Topps-Autogrammcodes und einstellige Insert-Präfixe ohne Raute lesen
{
  for(const [t,n] of [['Topps Chrome Kenan Yildiz CA-KY Auto','caky'],['Topps Chrome On-Card Auto Mario Gomez',null],
    ['Topps Chrome Jude Bellingham Die-Cut RC PSA-10',null],['Topps Chrome Lionel Messi Ray-Wave PSA-10',null]]) {
    if(E.toppsParts(E.parse(t)).number===n)ok++;else{bad++;console.log('FALSCH F-025',t);}
  }
}
// F-023 (eBay-Titel und Gegenproben, 17.12.2026) PSA-Magazinpromos von regulären One-Piece-Drucken unterscheiden
{
  const title='Bandai One Piece Card Game Shanks OP09-001 Leader PSA exclusive Card EN';
  const raw=E.analyze(title,{opDb}), slab=E.analyze(title+' PSA 10',{opDb});
  if (!raw.onepiece.ok && raw.kind==='raw' && !slab.onepiece.ok && slab.queries?.[0].includes('magazine') &&
      E.parse(title+' BGS 9.5').grading?.firm === 'BGS') ok++;
  else {bad++;console.log('FALSCH F-023');}
}
// F-022 (eBay-Titel und Gegenproben, 17.12.2026) One-Piece-Jubiläen auch mit ANV und ANN nach Jahrgang trennen
{
  const a=E.parse('One Piece Sabo OP10-049 3rd ANV');
  if (a.variant.anniv && E.versionDiff(E.parse('One Piece Sabo OP10-049 2nd ANV'), a.title).includes('Jubiläum')) ok++;
  else {bad++;console.log('FALSCH F-022');}
}
// F-021 (eBay-Titel und Gegenproben, 17.12.2026) Bei widersprüchlichen Slab-Noten erst die Artikelmerkmale abwarten
{
  for(const name of ['Kobalium ex 103/086 Full Art Wachsendes Chaos','One Piece Nami OP01-016 EN','Topps Chrome Lionel Messi #7']) {
    const title = name+' AOG no PSA 10 BGS CGC 9.5';
    const ctx = {pokemonDb: db, opDb};
    const unclear = E.analyze(title,ctx), clear = E.analyze(title,{...ctx,override:{grading:{firm:'AOG',grade:9.5}}});
    if (unclear.kind==='graded' && !unclear.queries && !unclear.p.grading.grade && clear.queries?.length && clear.p.grading.grade===9.5) ok++;
    else {bad++;console.log('FALSCH F-021',name);}
  }
}
// F-020 (eBay-Titel und Gegenproben, 17.12.2026) Ballmuster mit eigenen Verkäufen statt allgemeinem Reverse-Preis bewerten
{
  const ctx = {pokemonDb: db}, cm = {trend: 1, 'trend-holo': 3};
  const get = x => E.analyze('Pokemon Pikachu 025/165 SV2a Japanese ' + x, ctx);
  const trainer = E.analyze('Pokemon Master Ball 153/162 Temporal Forces', ctx);
  const checks = ['Master Ball','Meisterball','Pokéball','Monster Ball Mirror'].map(x => {
    const r=get(x);
    return r.rawSpecial && r.queries?.length && !E.pokemonPrice(cm, r.p) && !E.pokemonPrice(cm,get(x+' PSA 10').p);
  });
  checks.push(!get('Master Ball Pokeball').queries && get('Master Ball Pokeball').pokemon.conflict,
    !trainer.p.reverse && !trainer.rawSpecial && E.pokemonPrice(cm, trainer.p)?.ref === 1,
    E.pokemonPrice(cm, get('Reverse Holo').p)?.ref === 3, E.pokemonPrice(cm,get('').p)?.ref === 1);
  for (const [i,v] of checks.entries()) if(v) ok++; else {bad++;console.log('FALSCH F-020',i);}
}
// F-018 (eBay, 17.12.2026) Falsche RAW-Richtwerte bei Slabs aus Sonderausgaben unterdrücken
{
  for (const suffix of ['ST21', 'Heroines Edition Vol.2 SP', 'Heroines 2026 SP', 'EB05 SP']) {
    const r = E.analyze('One Piece Nami OP01-016 English PSA 10 ' + suffix, {opDb});
    if (r.queries?.length && !r.onepiece?.ok && !r.onepiece?.chosen) ok++;
    else { bad++; console.log('FALSCH F-018', suffix); }
  }
}
// F-017 (eBay, 17.12.2026) Heroines-Drucke nach Ausgabe von allgemeinen SP-Verkäufen abgrenzen
{
  const r = E.analyze('Nami OP01-016 Heroines Edition Vol.2 EN One Piece', {opDb});
  if (!r.onepiece?.chosen) ok++; else {bad++; console.log('FALSCH F-017');}
}
// F-016 (eBay, 17.12.2026) Starterdeck-Nachdrucke bei gleichem One-Piece-Kartencode trennen
{
  for(const s of ['ST21', 'ST-31', 'ST 21', '']) {
    const r=E.analyze('One Piece Nami '+s+' OP01-016 Rare English',{opDb});
    if (s ? !r.onepiece?.ok && /Druckset/.test(r.onepiece?.reason) : r.onepiece?.chosen) ok++;
    else {bad++; console.log('FALSCH F-016',s);}
  }
}
// F-015 (eBay, 17.12.2026) Grade mit Note und unbekanntem Prüfer als Slab behandeln
{
  const title = 'Glurak Charizard 4/102 Celebrations Classic Collection Holo EN 1 Auflage Grade 9';
  const ctx = {pokemonDb: db, opDb};
  const item = E.analyze(title, {...ctx, override:{grading:{firm:'PGS',grade:9}}});
  const checks = [item.p.grading?.firm === 'PGS' && item.queries?.length,
    E.analyze(title,{...ctx,override:{ungraded:true}}).kind === 'raw',
    ...[[title,9],['One Piece Nami OP01-016 EN Grade: 9,5',9.5],['Topps Chrome Lionel Messi #7 Grade 10',10]].map(([t,g])=>{
      const r=E.analyze(t,ctx);
      return r.kind === 'graded' && !r.p.grading.firm && r.p.grading.grade === g && !r.queries && !r.rawSpecial;
    }),
    ...['Grade 9/10', 'Grade 10?', 'High Grade 25/100', 'Grade 9 Kandidat'].map(x=>!E.parse('Pokemon Pikachu '+x).grading)];
  for(const [i,v] of checks.entries()) if(v) ok++; else {bad++;console.log('FALSCH F-015',i);}
}
// F-014 (eBay, 17.12.2026) Topps-Inserts mit vollständigem Code prüfen und Seriennamen vom Spieler trennen
{
  const r = E.analyze('2026 Topps Chrome Team Samurai Japan Shohei Ohtani Neon Nights NN-4 PSA 10 EN', {});
  if (!r.p.langConflict && r.p.lang === 'en' && r.queries?.[0].startsWith('Shohei Ohtani topps chrome samurai japan neon nights')) ok++;
  else { bad++; console.log('FALSCH F-014', r.queries); }
}
// F-050 (18.12.) Nur fehlende Nummern aus einem eindeutigen Set anbieten.
for (const [titel, soll] of [
  ['Pokemon 151 Charizard ex PSA 10 EN', '6,183,199'],
  ['Pokémon 151 Glurak ex DE NM', '6,183,199'],
  ['Pokemon Evolving Skies Umbreon VMAX PSA 10', '95,214,215'],
  ['Pokemon Evolving Skies Umbreon V PSA 10', '94,188,189'],
  ['Pokemon Flashfire M Charizard EX EN PSA 10', '13,69,107,108'],
  ['Pokemon Flashfire Charizard EX EN PSA 10', '11,12,100'],
  ['Pokemon Chilling Reign Ice Rider Calyrex VMAX EN PSA 10', '46,202,203'],
  ['Pokemon Chilling Reign Shadow Rider Calyrex VMAX EN PSA 10', '75,204,205'],
  ['Pokemon Team Up Pikachu & Zekrom GX EN PSA 10', '33,162,184'],
  ['Pokemon Team Up Pikachu GX EN PSA 10', ''],
  ['Pokemon Hidden Fates Moltres & Zapdos & Articuno GX EN PSA 10', '44,66,69'],
  ['Pokemon GO Mewtwo VSTAR EN PSA 10', '31,79,86'],
  ['Pokémon GO Dragoran VSTAR DE PSA 10', '50,81'],
  ['Pokemon GO Melmetal VMAX EN', '48,80'],
  ['Pokemon GO Mewtwo VSTAR JP PSA 10', ''],
  ['Pokemon GO Mewtwo VSTAR EN S10b PSA 10', ''],
  ['Pokemon 151 Charizard ex EN sv2a PSA 10', ''],
  ['Pokemon GO Mewtwo VSTAR PSA 10', ''],
  ['Pokemon Mewtwo VSTAR EN PSA 10 Go', ''],
  ['Pokemon GO Mewtwo VSTAR EN 079/078 PSA 10', ''],
  ['Pokemon Brilliant Stars Arceus VSTAR EN PSA 10', '123,176,184'],
  ['Pokémon Strahlende Sterne Arceus VSTAR DE PSA 10', '123,176,184'],
  ['Pokémon Arceus VSTAR DE PSA 10', ''],
  ['Pokemon 151 Charizard ex 199/165 PSA 10 EN', ''],
  ['Pokemon 151 Charizard ex 199 PSA 10 EN', ''],
  ['Pokemon 151 Charizard ex 999 PSA 10 EN', ''],
  ['Pokemon 151 Charizard ex PSA EN', ''],
  ['Pokemon Base Set Pikachu PSA 10', ''],
  ['Pokemon Charizard ex PSA 10', ''],
  ['Pokemon 151 Charizard ex Fake PSA 10 EN', ''],
  ['Pokemon 151 Charizard ex Lot EN', ''],
]) {
  const r = E.analyze(titel, { pokemonDb: db });
  const ist = E.pokemonChoices(r, db).map(x => x.number).join(',');
  if (ist === soll) ok++; else { bad++; console.log('FALSCH F-050/051', titel, ist, soll); }
}
for (const [titel, spiel, verkaeufe] of MEHRHEIT) {
  const r = E.analyze(titel, { hint: { game: spiel }, pokemonDb: db });
  const res = E.consensus(r.p, r.pokemon, verkaeufe.map(v => v[0]));
  console.log(`\nMehrheit: ${titel}`);
  verkaeufe.forEach(([t, soll], i) => {
    const ist = res[i];
    if (ist === soll) ok++; else bad++;
    console.log(`  ${ist || '✓'}${ist === soll ? '  ' : ' FALSCH (soll ' + (soll || '✓') + ')'}  ${t}`);
  });
}
for (const [titel, spiel, verkaeufe] of FAELLE) {
  const r = E.analyze(titel, { hint: { game: spiel }, pokemonDb: db, opDb });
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
// Angebot ohne Kartennummer, gezählte Verkäufe mit verschiedenen Nummern → Hinweis (Chrome-Test 14.12. Haaland Topps Now)
for (const [titel, verkaeufe, soll] of [
  ['Topps Chrome Aaron Judge Green #17 PSA 10', ['Topps Chrome Aaron Judge Green 12/50 #17 PSA 10', 'Topps Chrome Aaron Judge Green 8/99 #17 PSA 10'], 'Auflage, /50, /99'],
  ['Topps Chrome Aaron Judge Green #17 PSA 10', ['Topps Chrome Aaron Judge Green 12/50 #17 PSA 10', 'Topps Chrome Aaron Judge Green 8/50 #17 PSA 10'], null],
  ['Topps Chrome Aaron Judge #7 PSA 10', ['Topps Chrome 2024 Aaron Judge #7 PSA 10', 'Topps Chrome 2025 Aaron Judge #7 PSA 10'], 'Jahrgang, 2024, 2025'],
  ['Topps Chrome Jude Bellingham #7 PSA 10', ['Topps Chrome 2024/25 Jude Bellingham #7 PSA 10', 'Topps Chrome 2025 Jude Bellingham #7 PSA 10'], null],
  ['Topps 2024 Aaron Judge #7 PSA 10', ['Topps Chrome 2024 Aaron Judge #7 PSA 10', 'Topps Finest 2024 Aaron Judge #7 PSA 10'], 'Produktlinie, chrome, finest'],
  ['Topps Chrome Aaron Judge Parallel #7 PSA 10', ['Topps Chrome Aaron Judge Blue #7 PSA 10', 'Topps Chrome Aaron Judge Green #7 PSA 10'], 'Parallele, blue, green'],
  ['Erling Haaland PSA 10 2019 Topps Now BVB Pop 595', ['2019 Topps Now Bundesliga #173 Erling Haaland PSA 10', 'Erling Haaland 2019 Topps Now #144 Rookie PSA 10'], '#173, #144'],
  ['Erling Haaland PSA 10 2019 Topps Now BVB #144', ['2019 Topps Now Bundesliga #173 Erling Haaland PSA 10', 'Erling Haaland 2019 Topps Now #144 Rookie PSA 10'], null],
  ['Erling Haaland PSA 10 2019 Topps Now BVB', ['2019 Topps Now Bundesliga #144 Erling Haaland PSA 10', 'Erling Haaland 2019 Topps Now #144 Rookie PSA 10'], null],
]) {
  const r = E.analyze(titel, { hint: { game: 'topps' }, pokemonDb: db });
  const m = E.mixedNumbers(r.p, r.pokemon, verkaeufe);
  const ist = m ? m.join(', ') : null;
  if (ist === soll) ok++; else bad++;
  console.log(`\nNummern gemischt: ${titel} → ${ist}${ist === soll ? '' : ' FALSCH (soll ' + soll + ')'}`);
}
// Erkennung (Chrome-Test 14.12.): [Titel, Spiel-Hinweis, erwartet „Spiel · Art · Grader Note“]
for (const [titel, spiel, soll] of [
  ['SQUENT. Glurak Turtok Bisaflor 3 Set. PSA 10', 'pokemon', 'pokemon · multi · PSA 10'],
  ['Charizard Blastoise Venusaur PSA 10 Set', 'pokemon', 'pokemon · multi · PSA 10'],
  ['Pokémon Karte Lavados Zapdos Arktos-GX 69/68 Verborgenes Schicksal Deutsch NM', 'pokemon', 'pokemon · raw'], // Tag-Team-Karte
  ['ACE 10 Sandy Shocks ex 108/162 Temporal Forces (NOT PSA)', 'pokemon', 'pokemon · graded · ACE 10'],
  ['Mega Charizard X ex 125/094 PSA 10 ACE/ BGS', 'pokemon', 'pokemon · graded · PSA 10'],
  ['Lionel Messi 2021-22 Topps NOW UCL Signs for PSG #012 GG 10-NO PSA/BGS', 'topps', 'topps · graded · null 10'],
  ['Glurak Rubin 9.5 NO PSA', 'pokemon', 'pokemon · graded · RUBIN 9.5'],
  ['ONE PIECE Card Game Portgas D. Ace Special Foil Vol.5 #005 2026 EN PSA 10', 'onepiece', 'onepiece · graded · PSA 10'],
  ['2023 Panini Select Jude Bellingham Silver Prizm Topps Chrome PSA 10', 'topps', 'panini · graded · PSA 10'],
  ['Pokemon Karte Pikachu 25/102 nm/ex', 'pokemon', 'pokemon · raw · EX'],
]) {
  const r = E.analyze(titel, { hint: { game: spiel }, pokemonDb: db, opDb });
  const g = r.p.grading;
  const ist = [r.p.game, r.kind, g ? `${g.firm} ${g.grade}` : /nm\/ex/.test(titel) ? r.p.cond : null].filter(Boolean).join(' · ');
  if (ist === soll) ok++; else bad++;
  console.log(`\nErkennung: ${titel} → ${ist}${ist === soll ? '' : ' FALSCH (soll ' + soll + ')'}`);
}
// Portgas D. Ace: „Ace“ bleibt in der Suche
{
  const r = E.analyze('ONE PIECE Card Game Portgas D. Ace Special Foil Vol.5 #005 2026 EN PSA 10', { hint: { game: 'onepiece' }, opDb });
  const q = (r.queries || []).join(' | '), gut = /\bace\b/.test(q);
  if (gut) ok++; else bad++;
  console.log(`\nSuche mit „Ace“: ${q}${gut ? '' : ' FALSCH (Ace fehlt)'}`);
}
// Karten-Zuordnung Pokémon (Chrome-Test 14.12.)
for (const [titel, soll] of [
  ['Pokemon Karte Evoli Reverse Holo (Mew 151)', '-'],                          // „Mew 151“ ist das Set, nicht Mew ex 151
  ['Pokemon Glurak ex 006/165 deutsch', 'sv03.5-006 rev=false'],               // nicht Expedition #6 (auch 165 Karten)
  ['Pokemon 151 Glurak ex 006 deutsch', 'sv03.5-006 rev=false'],               // „ex 006“ ist kein Expedition-Kürzel
  ['Pokemon Charizard 6/165 Expedition holo', 'ecard1-6 rev=false'],
  ['Pokemon Mew ex 151 Gold', 'sv03.5-151 rev=false'],
  ['Pokémon Karte TCG Dratini 147/165 Reserve Holo', 'sv03.5-147 rev=true'],  // Tippfehler „Reserve“
  ['Carte Pokémon Carchacrok 104/182 PSA 10 POP 1 ex de Cynthia Rivalités Destinées', 'sv10-104 rev=false'],
]) {
  const r = E.analyze(titel, { hint: { game: 'pokemon' }, pokemonDb: db, opDb });
  const m = r.pokemon, ist = m && m.ok ? `${m.tcgdexId || m.set.id + '-' + m.card.localId} rev=${r.p.reverse}` : '-';
  if (ist === soll) ok++; else bad++;
  console.log(`\nZuordnung: ${titel} → ${ist}${ist === soll ? '' : ' FALSCH (soll ' + soll + ')'}`);
}
// 1st Edition ab 2003 = Japanisch; RAW 1st Edition / Shadowless → eBay-Verkäufe statt Cardmarket
{
  const g = E.analyze('2008 Pokemon 1st Edition Giratina Holo Cry Mysterious #526 PSA 10 pop 75', { hint: { game: 'pokemon' }, pokemonDb: db, opDb });
  const r1 = E.analyze('Charizard 4/102 Base Set Shadowless 1st Edition Holo Englisch Pokemon', { hint: { game: 'pokemon' }, pokemonDb: db, opDb });
  const r2 = E.analyze('Pokemon Glurak 4/102 Base Set holo', { hint: { game: 'pokemon' }, pokemonDb: db, opDb });
  for (const [was, gut] of [['Giratina 1st Ed. 2008 → ja', g.p.lang === 'ja'], ['Glurak 1st Ed. RAW → eBay', r1.rawSpecial === '1st Edition' && r1.queries[0] === 'charizard 4 1st edition'],
    ['Glurak unlimited RAW → Cardmarket', !r2.rawSpecial && !r2.queries]]) {
    if (gut) ok++; else bad++;
    console.log(`\n${was}${gut ? '' : ' FALSCH'}`);
  }
}
// One Piece: Sprache der Heimat-Sets (OP01–OP04 JP nachträglich angelegt) und Versionen (Chrome-Test 14.12.)
if (opDb) for (const [titel, soll] of [
  ['One Piece Card Game Shanks OP01-120 SEC Alt Art EN', '5229 Parallel'],
  ['One Piece Card Game Shanks OP01-120 SEC Alt Art JP', '5484 Parallel'],
  ['One Piece Card Game Shanks OP17-022 EN Foil Alt Art SR', '6723 Parallel'],         // nicht das 75-Karten-Nebenset
  ['One Piece Card Game Edward Newgate OP17-005 Special Alt Art Foil EN', '6723 SP'], // SP als 3. Version im eigenen Set
  ['One Piece Card Game Monkey.D.Luffy OP05-119 SEC Alt Art JP', '5481 Parallel'],
]) {
  const m = E.analyze(titel, { hint: { game: 'onepiece' }, opDb }).onepiece || {};
  const ist = m.chosen ? `${m.chosen.exp} ${/^SP/.test(m.chosen.label) ? 'SP' : m.chosen.label.split(' ')[0]}` : (m.rangeLabel || m.reason || '-');
  if (ist === soll) ok++; else bad++;
  console.log(`\nOne Piece: ${titel} → ${ist}${ist === soll ? '' : ' FALSCH (soll ' + soll + ')'}`);
}
// Topps-Suchen (Chrome-Test 14.12.): „Chrome Black“ ist ein Produkt, White Refractor, Insert „Last Dance“, Grader CRG, „Pick your Card“
for (const [titel, soll] of [
  ['2025-26 Topps Chrome Black Jeremiah Fears RC White Refractor 10/10 #72', 'Jeremiah Fears topps chrome black white refractor /10'],
  ['2025-26 Topps Chrome UEFA Gareth Bale Last Dance Gold Refractor /50 LD-3', 'Gareth Bale topps chrome last dance gold refractor /50'],
  ['2025-26 Topps Chrome Update - Nikola Jokic - REFRACTOR - Denver Nuggets - CRG 10', 'Nikola Jokic topps chrome update refractor CRG 10'],
  ['2025-26 Topps Stadium Club Chrome UEFA Champions League - Pick your Card', 'multi'],
]) {
  const r = E.analyze(titel, { hint: { game: 'topps' } });
  const ist = r.kind === 'multi' ? 'multi' : (r.queries || [])[0];
  if (ist === soll) ok++; else bad++;
  console.log(`\nTopps-Suche: ${titel} → ${ist}${ist === soll ? '' : ' FALSCH (soll ' + soll + ')'}`);
}
// Chrome-Test 14.12. (CGC-Pristine-Suche, One Piece Alt Art): Grader/Stufe, Nachbildungen
for (const [titel, soll] of [
  ['Japanese CGC 10 Solgaleo & Lunala Gx Dream League Pristine 020/049 Holo Pokemon', 'graded CGC 10.2'],
  ['Pokémon TCG Zamazenta 107/098 SV10 Karte JP Japanese PSA CGC Pristine 10', 'graded CGC 10.2'],
  ['Oricorio 176/172 Japanese CGC Pristine', 'graded CGC 10.2'],
  ['Pokemon Charizard PSA Gem Mint Base Set 4/102', 'graded PSA 10'],
  ['Charizard 4/102 Base Set Holo CGC 10 Gem Mint pristine condition', 'graded CGC 10'],
  ['One Piece Card Game Enel Leader OP05-098 Alt Art PROXY', 'fake'],
  ['Pokemon Charizard 4/102 Solid Metal Trading Card - Gold - 1st Edition', 'fake'],
  ['Pokemon Metal Energy 95/102 Base Set', 'raw'],
]) {
  const r = E.analyze(titel, { pokemonDb: db, opDb });
  const g = r.p.grading, k = g && E.gradeKey ? E.gradeKey(g) : g && g.grade;
  const ist = r.kind + (g && r.kind === 'graded' ? ` ${g.firm} ${g.grade === 10 && g.pristine && g.firm !== 'PSA' && g.firm !== 'BGS' ? '10.2' : g.grade}` : '');
  if (ist === soll) ok++; else bad++;
  console.log(`\nErkennung: ${titel} → ${ist}${ist === soll ? '' : ' FALSCH (soll ' + soll + ')'}`);
}
// Gestempelte Karten: Cardmarket-Preis gilt für die normale Karte → eBay-Verkäufe derselben Variante (Chrome-Test 14.12.)
{
  const r = E.analyze('Pokémon Karte Evoli 116/128 Promo 30 Jahre Stamp Deutsch Holo Pokemon Jubiläum', { pokemonDb: db, opDb });
  const ist = `${r.rawSpecial} ${(r.queries || [])[0]}`, soll = 'Stamp evoli 116 stamp';
  if (ist === soll) ok++; else bad++;
  console.log(`\nStamp RAW: → ${ist}${ist === soll ? '' : ' FALSCH (soll ' + soll + ')'}`);
}
// „Ace“ als Figur, nicht als Grader ACE (Chrome-Test 15.12.: „PORTGAS D. ACE PSA 10 … MANGA ALTERNATE ART“ fiel heraus)
for (const [titel, soll] of [
  ['PORTGAS D. ACE PSA 10 2025 ONE PIECE OP13 EN #OP13-119 MANGA ALTERNATE ART 5251', 'PSA 10'],
  ['One Piece Ace PSA 10 OP13-119 Alt Art', 'PSA 10'],
  ['Portgas D Ace OP13-119 SEC Alt Art One Piece Card Game TCG - ACE 10', 'ACE 10'],
  ['Ace & Sabo ACE 10 graded OP13-007', 'ACE 10'],
]) {
  const g = E.parse(titel, { game: 'onepiece' }).grading, ist = g ? `${g.firm} ${g.grade}` : null;
  if (ist === soll) ok++; else bad++;
  console.log(`\nGrader: ${titel} → ${ist}${ist === soll ? '' : ' FALSCH (soll ' + soll + ')'}`);
}
// D (Nutzer 15.12.): aussortierte Verkäufe anderer Versionen benennen (zählen nie), Zertifikatsnummer aus dem Titel
for (const [angebot, verkauf, soll] of [
  // B-037 (16.12.2026) Abweichendes Topps-Merkmal als Grund benennen
  ...[['Auto','Autogramm'], ['Patch','Patch/Relic'], ['Image Variation','Variation'], ['Gold','andere Parallele/Auflage']]
    .map(([text, grund]) => ['Topps Chrome Jude Bellingham #22 PSA 10', 'Topps Chrome Jude Bellingham #22 PSA 10 ' + text, grund]),
  ['Portgas.D.Ace (119) (Super Alternate Art) OP13-119 Carrying on HisWillFoil PSA10 EN', '2025 One Piece Portgas D Ace Wanted Alt Art Errata #OP13-119 PSA 10 EN', 'Wanted Poster, Errata'],
  ['Portgas.D.Ace (119) (Super Alternate Art) OP13-119 Carrying on HisWillFoil PSA10 EN', 'PSA 10 One Piece Card Game EN Portgas D. Ace Alt Art OP13 #119 2025', 'Alt Art'],
  ['Portgas.D.Ace (119) (Super Alternate Art) OP13-119 Carrying on HisWillFoil PSA10 EN', 'Portgas.D.Ace (119) (Super Alternate Art) OP13-119 PSA 9', null], // andere Note: kein Versionsfall
  ['Portgas.D.Ace (119) (Super Alternate Art) OP13-119 Carrying on HisWillFoil PSA10 EN', 'Monkey D Luffy OP13-118 PSA 10', null], // andere Karte
  ['Romance Dawn OP01-024 PSA 10 Gem Mint Japanese', 'PSA 10 Monkey D Luffy OP01-024 One Piece Card The Best Japanese PRB01', 'PRB-01-Nachdruck'],
  ['Glurak 4/102 Base Set Holo PSA 9', '1999 Pokemon Base Set 1st Edition Holo Charizard #4 PSA 9', '1. Edition'],
]) {
  const r = E.analyze(angebot, { pokemonDb: db, opDb, hint: /one piece|op\d\d-/i.test(angebot) ? { game: 'onepiece' } : undefined });
  const strict = E.soldFilter(r.p, r.pokemon)(verkauf), vari = E.soldFilter(r.p, r.pokemon, { anyVariant: true })(verkauf);
  const ist = strict ? 'gezählt' : vari ? E.versionDiff(r.p, verkauf) : null;
  if (ist === soll) ok++; else bad++;
  console.log(`\nAndere Version: ${verkauf} → ${ist}${ist === soll ? '' : ' FALSCH (soll ' + soll + ')'}`);
}
for (const [titel, soll] of [
  ['Pokémon Mewtu VSTAR – s12a 221 – PSA 10 – Japanisch – Cert 83635367', '83635367'],
  ['Glurak PSA 10 Cert#: 150366337', '150366337'],
  ['Zertifikat-Nr. 12345678 PSA 9', '12345678'],
  ['Cert. #12345678 CGC 10', '12345678'],
  ['Glurak 4/102 PSA 10 2021', null],
  ['certified 12345678', null],
]) {
  const ist = E.certNo(titel);
  if (ist === soll) ok++; else bad++;
  console.log(`\nZertifikat: ${titel} → ${ist}${ist === soll ? '' : ' FALSCH (soll ' + soll + ')'}`);
}
// F-012: alle Pokémon des japanischen Promo-Packs. Die drei Trainer sind hier nicht enthalten.
{
  const namen = ['Charizard', 'Venusaur', 'Blastoise', null, 'Dark Gyarados', null, 'Pikachu',
    "Rocket's Zapdos", 'Cleffa', 'Shining Magikarp', "Team Magma's Groudon", 'Umbreon Gold Star', null,
    'Mew ex', 'Gardevoir ex', 'Claydol', 'Luxray LV.X', 'Garchomp LV.X', 'Donphan', 'Reshiram',
    'Zekrom', 'Mewtwo EX', 'Xerneas EX', 'M Rayquaza EX', 'Tapu Lele GX'];
  for (const [i, name] of namen.entries()) {
    if (!name) continue;
    const id = String(i + 1).padStart(3, '0');
    const t = name + ' ' + id + '/025 S8a-P Japanese PSA 10';
    const r = E.analyze(t, { pokemonDb: db, hint: { game: 'pokemon' } });
    const f = E.soldFilter(r.p, r.pokemon);
    const checks = [r.pokemon?.set?.id === 'S8a-P' && r.pokemon.card.localId === id,
      f(t), f(t.replace('S8a-P', '25th Anniversary')), !f(t.replace('/025 S8a-P', '/028 S8a')), !f(t.replace('PSA 10', 'PSA 9'))];
    for (const [j, pass] of checks.entries()) {
      if (pass) ok++; else { bad++; console.log('FALSCH F-012', name, j); }
    }
  }
}
// F-012: Kataloglücke beim japanischen Jubiläum. Ohne „Promo“ müssen Name und Nummer zusammenpassen.
{
  const ctx = { pokemonDb: db, hint: { game: 'pokemon' } };
  const promo = E.analyze('Dark Gyarados 005 S8a-P PSA 10', ctx);
  const checks = [
    promo.pokemon?.set?.id === 'S8a-P' && promo.p.lang === 'ja',
    ...['Dark Garados 005/025', 'Glurak 001/025', 'Karpador #010 25th', 'Mewtwo EX 022/025', 'Umbreon #012 25th']
      .map(t => E.analyze(t + ' Japanese PSA 10', ctx).pokemon?.set?.id === 'S8a-P'),
    ...['Umbreon 011/025 S8a-P', 'Pikachu 001/025 S8a-P', 'Glurak 001/025 S8a-P 2026']
      .map(t => E.analyze(t + ' Japanese PSA 10', ctx).pokemon?.conflict),
    E.analyze('Lugia 005/028 S8a JP PSA 10', ctx).pokemon?.set?.id === 'S8a',
    E.analyze('Charizard 001/025 25th Korean PSA 10', ctx).pokemon?.set?.id !== 'S8a-P',
  ];
  for (const [i, pass] of checks.entries()) {
    if (pass) ok++; else { bad++; console.log('FALSCH F-012', i); }
  }
}
// F-008: Die Set-ID muss auch bei der Anzeige und bei den Ersatzvergleichen stimmen.
{
  const ctx = { pokemonDb: db, hint: { game: 'pokemon' } };
  const promo = E.analyze('Umbreon 012/025 25th Anniversary Promo S8a-P Japanese PSA 10', ctx);
  const main = E.analyze('Pikachu 001/028 S8a 25th Anniversary Japanese PSA 10', ctx);
  const checks = [
    promo.pokemon?.set?.id === 'S8a-P' && promo.pokemon.set.total === 25 && promo.queries?.includes('012/025 PSA 10'),
    main.pokemon?.set?.id === 'S8a' && main.pokemon.set.total === 28,
    ...['012/028', '026/025', '012/025 #013', '012/025 SV1S'].map(n => {
      const bad = E.analyze('Umbreon S8a-P ' + n + ' JP PSA 10', ctx);
      return bad.pokemon?.conflict && !bad.queries;
    }),
    ...[{ anyGrade: true }, { anyLang: true }, { anyVariant: true }].map(opts =>
      !E.soldFilter(promo.p, promo.pokemon, opts)('Umbreon #012 S8a Japanese PSA 10')),
  ];
  for (const [i, pass] of checks.entries()) {
    if (pass) ok++; else { bad++; console.log('FALSCH F-008', i); }
  }
}
// F-006: eBay-Merkmale können die Auflage des Slabs belegen, auch wenn sie im Titel fehlt.
{
  const title = 'GYARADOS HOLO POKEMON MYSTERIOUS MOUNTAINS 2 SWIRLS POP 370 JAP 2002 28 PSA 10';
  const cases = [
    [title, true, true, false], [title, false, false, false],
    [title + ' 1st Ed', true, true, false], [title + ' Unlimited', true, false, true],
    [title + ' 1st Edition', false, true, true],
  ];
  for (const [t, edition, want, conflict] of cases) {
    const r = E.analyze(t, { pokemonDb: db, override: { firstEd: edition } });
    const pass = conflict ? r.kind === 'editionConflict' && !r.queries :
      r.p.firstEd === want && E.soldFilter(r.p, r.pokemon)(title + ' 1st Edition') === want &&
      E.soldFilter(r.p, r.pokemon)(title) === !want;
    if (pass) ok++; else { bad++; console.log('FALSCH Auflage aus Artikelmerkmalen', t, edition); }
  }
}
// F-002: Die 023 muss im eigentlichen Treffer stehen. Widersprüche dürfen keine Ersatzsuche auslösen.
{
  const title = 'GYARADOS-HOLO SOULSILVER COLL-1ST ED. POKEMON JP SOULSILVER COLL 2009 023 PSA 10';
  const ctx = { pokemonDb: db };
  const r = E.analyze(title, ctx);
  const own = r.pokemon;
  const checks = [
    own.ok && own.set.id === 'L1b' && own.card.localId === '023' && own.set.total === 70 && own.noCatalog,
    r.queries?.includes('gyarados 023 PSA 10') && r.queries.includes('023/070 PSA 10'),
    ...['023/081', '023 021', '023 XY7'].map(x => {
      const bad = E.analyze(title.replace('023', x), ctx);
      return bad.pokemon.conflict && !bad.queries;
    }),
    ...[{ anyGrade: true }, { anyLang: true }, { anyVariant: true }].map(opts =>
      !E.soldFilter(r.p, own, opts)('Gyarados Japanese Bandit Ring 021/081 1st Ed PSA 10')),
  ];
  for (const [i, pass] of checks.entries()) {
    if (pass) ok++; else { bad++; console.log('FALSCH F-002', i); }
  }
}
// F-001: Auch die Ersatznote und die Sprach-/Versionshinweise dürfen keinen anderen Druck durchlassen.
{
  const r = E.analyze('MEWTWO-HOLO MOONLIT 1ST ED. POKEMON JP D&P MOONLIT PURSUIT 2007 181 PSA 10', { pokemonDb: db });
  const fremd = 'Mewtwo DP5 JPN Regigigas Half Deck 1st Ed PSA 10';
  for (const opts of [{ anyGrade: true }, { anyLang: true }, { anyVariant: true }]) {
    const test = E.soldFilter(r.p, r.pokemon, opts);
    if (!test(fremd) && test(r.p.title) && r.queries[0].includes('moonlit pursuit')) ok++;
    else { bad++; console.log('FALSCH Druck oder Suchtext', opts); }
  }
}
// Codex-Test B-014 (16.12.): Der Konflikt muss bis zur Oberfläche erhalten bleiben.
for (const [angabe, konflikt] of [['SV10 086/063', true], ['sv4a 086/063', true], ['SV9a 086/100', true], ['SV9a 086/063', false]]) {
  const r = E.analyze('Pokémon Ethan’s Ho-Oh ex ' + angabe + ' JP PSA 10', { pokemonDb: db });
  const passt = konflikt ? r.pokemon.conflict && !r.queries : r.pokemon.ok && !r.pokemon.unsure && r.queries.length;
  if (passt) ok++; else { bad++; console.log('FALSCH Setkonflikt', angabe); }
}
console.log(`\n${ok} richtig, ${bad} falsch`);
process.exitCode = bad ? 1 : 0;
