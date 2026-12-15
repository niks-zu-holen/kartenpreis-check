# Kartenpreis-Check

Ein Userscript für Safari auf dem iPhone (und jeden Desktop-Browser mit Userscript-Erweiterung). Es setzt neben
Sammelkarten-Angebote auf **eBay.de**, **Kleinanzeigen**, **Vinted**, **Whatnot** und in **Karten-Shops** den **europäischen Marktwert**:

- **Pokémon RAW:** Cardmarket-Preise (Trend, Ø 30/7 Tage, ab-Preis) über [TCGdex](https://tcgdex.dev), Karten auf DE/EN/JP
- **One Piece RAW:** offizielle Cardmarket-Preisliste (täglich)
- **Slabs (PSA, CGC, BGS, AOG …) und Topps:** Durchschnitt der **letzten 5 verkauften** Angebote auf eBay.de, nur dieselbe Karte (Name, Nummer, Note, Sprache, Variante wie 1. Edition, Reverse Holo, Manga, Alt Art), ohne Preisvorschläge, Sammelverkäufe und Ausreißer (dazu muss man bei eBay eingeloggt sein)
- **Zustand** (NM, EX, GD, PL, Poor) wird erkannt und per Abschlag geschätzt

Das Etikett ist grün, wenn das Angebot mehr als 10 % unter dem Markt liegt, gelb bei ±10 % und rot darüber.
Antippen zeigt die Details und Links zu Cardmarket und zu den eBay-Verkäufen.

**Anleitung für alle (Installation, was es kann, woher die Werte kommen):**
https://niks-zu-holen.github.io/kartenpreis-check/ (Datei `index.html`)

Seit v0.7.0 (14.12.):
- Zweite Zeile im Etikett: Spanne der gezählten Verkäufe, Alter des neuesten Verkaufs und **Ankauf bis …**
  (75–80 % des Marktwerts); **✓ lohnt**, wenn Angebot + Versand (bei Vinted mit Käuferschutz) darunter liegen.
- **Ersatzwert**: keine Verkäufe mit dieser Note → eine Suche ohne Note, nächstliegende Note desselben Graders,
  gestrichelt orange mit ⚠, ohne Vergleich und ohne Ankauf-Grenze.
- **Set-Prüfung**: Verkäufe mit anderem Jahr (Slab-Etikett, ±1) oder mit dem Namen eines anderen Sets, das dieselbe
  Karte unter derselben Nummer hat, zählen nicht.
- eBay-Werte bleiben **5 Tage** gespeichert, **„Neu laden“** in den Details holt frische.

Seit v0.7.9 (15.12., iPhone-Bilder Neuer/Kimmich):
- Topps-Titel ganz in Großbuchstaben: Kürzel-Regel nur noch für 2–3 Buchstaben (vorher waren MANUEL, NEUER, JOSHUA „Kürzel“
  und SIMPLICIDAD bzw. „KIMMICH AUTO-GREEN“ der Spieler); Bindestrich-Wörter mit Fachbegriff („AUTO-GREEN“) sind kein Name.
  Produkte Simplicidad, Gilt, Transcendent, Luminaries. `NO_NAME` (team, set, eng …) nur für die Namenserkennung.
- Filter: Farbe ohne „Refractor“ = mit (außer Stadium Club Papier); Angebot mit Farbe ohne Auflage → Verkäufe derselben Farbe
  mit Auflage zählen, Mehrheitsprüfung „andere Auflage“.
- Links: Jahr, Produkt, Verein (`toppsTeam`, nur ohne Liga), ganzer Name, #Nummer, Farbe …; Link „Verkäufe auf eBay.com (USA)“;
  Abweisung von eBay.com mit Zeitpunkt und Grund (`us_off`).

Seit v0.8.0 (14.12., erster Testlauf mit der Chrome-Erweiterung am PC, ~240 echte eBay.de-Titel in `test/titel.txt`):
- eBay.de-Abfragen aus der Erweiterung (Hintergrund-`fetch`) klappen am PC; eBay.com weist auch dort ab (403).
- Sammelangebote: „Sequential“, „Complete (10) Set“, Nummernbereich „223-232/193“, „Einzelkarten“ ohne Nummer, mehrere
  One-Piece-Promo-Codes (P-073 | P-074); „Cert Auswahl“ und „ETB Promo“ sind eine Karte.
- Pokémon: unsicherer Treffer mit anderem/unlesbarem Namen wird verworfen (vorher Suchen wie „190 PSA 10“); 1st Edition auch
  „1 Edition“, „1. Auflage“, „Erstauflage“; keine eBay-Suche für RAW ohne Nummer und ohne Pokémon-Namen; weitere Füllwörter
  (carte, karten, nintendo, de/fr …) aus den Ersatz-Suchen.
- One Piece: aus Set + Nummer zusammengesetzter Code („OP06 #064“) muss zum Namen passen, sonst kein Code (Ms. All Sunday ≠
  Vinsmoke Niji); fehlt ein solcher Code im Katalog, Suche mit den Titelwörtern.
- Topps: „ToppsNow“, „Stadium Club“ ohne „Topps“; Produkte Lineage, Reverence, Allen & Ginter, Paddock Pass; Insert-/Füllwörter
  (Die-Cut, Helix, Gamers, Nucleus, Jahre/Years, Pokémon …) nicht im Namen; Kartencodes „BA-JI“ und Wortreste „R-“ kein Name;
  Kürzel in gemischten Titeln nur 2–3 Buchstaben (LUKE LITTLER); Bindestrich-Doppelnamen im Filter auch getrennt.
- Anzeige: gezählte Verkäufe immer in der Liste; `mixedNumbers` → „Nr. unklar“, wenn das Angebot keine Nummer nennt und die
  gezählten Verkäufe verschiedene Nummern haben; Artikelseite liest „Versand: Gratis“ und `ux-labels-values-with-hints`.

Seit v0.8.1 (14.12., Nutzer: 403 am iPhone war nach dem Neuladen oft weg):
- `ebayFetch`: bei Status 403 genau eine Wiederholung (≥ 5 s, wegen `EBAY_GAP` praktisch 8 s), zählt zum Stundenlimit; erst
  wenn auch sie abgewiesen wird, Pause bzw. `us_off`/`offsite_off` mit Grund „Status 403 (auch beim 2. Versuch)“.
  Captcha, 429, 5xx, Sperrseite: weiter sofort Pause. Test: `test/sperre.html?einmal` (nur Abfrage 3 abgewiesen).
- Artikelseite: automatische Abfrage erst 2,5 s nach `load` (Etikett zeigt bis dahin „wird geladen“).

Seit v0.8.2 (14.12., Nutzer: kein Klick in chrome://extensions mehr, Claude kann chrome:// nicht öffnen):
- `src/chrome/background.js`: Alarm `ordner` alle 2 min liest `manifest.json` der entpackt geladenen Erweiterung von der
  Festplatte; neuere Version als die laufende → 10 s warten, nochmal lesen, `chrome.runtime.reload()`.
  Der Bau schreibt `manifest.json` zuletzt.
- `src/chrome/shim.js`: abgehängtes Inhaltsskript (Seite war vor dem Neuladen offen) zeigt oben „Kartenpreis-Check wurde
  aktualisiert“, Antippen lädt die Seite neu. Test: `__kpcAbhaengen()` in `test/chrome_api.js`.
- v0.8.3: reiner Versionssprung; damit im echten Chrome geprüft, dass sich die Erweiterung selbst neu lädt (nach ≤ 2½ min).

Seit v0.9.0–0.9.4 (14.12., Nutzer: manuelle SportsCardsPro-Abfrage direkt übernehmen):
- Topps ohne eBay-Wert: Link „SportsCardsPro: Preis übernehmen ▸“ (selber Tab, Auftrag `ext_job` im gemeinsamen Speicher).
  Auf sportscardspro.com (neues `@match`) liest `scpStart` nur die vom Nutzer geöffnete Seite: Suchliste → passende Zeile
  über `E.soldFilter` (Note egal, „SSP“ entfernt, Auflage neben dem Link, „/10 #46“-Reihenfolge), eindeutig → öffnen, sonst
  grün markieren; Kartenseite `#full-prices` → Spalte zur Note (`scpColumn`), USD per EZB in Euro, `man:<Suche>` 5 Tage.
  Rücksprung per `history.go` (Ausgangspunkt `base` = erste SportsCardsPro-Seite; keine Adresse öffnen, am iPhone startet
  sonst die eBay-App), `ext_back` lässt Zwischenseiten weiter zurückspringen. Etikett „SportsCardsPro x €“ wie ein eBay-Wert,
  wenig Daten außer bei „per day/week“ bzw. ≥ 3 „per month“; „Übernommenen Wert löschen“.

Seit v0.9.5–0.9.8 (15.12., Nutzer: auch 130point per Klick übernehmen):
- Link „130point: Verkäufe übernehmen ▸“ (selber Tab, `ext_job` mit `src:'130'` und Suchwörtern; bei Slabs + Grader und Note).
  130point (neues `@match`, React-Seite, Suche ohne eigene Adresse): `p130Start` wartet den Seitenaufbau ab, trägt die Suche
  über den nativen `value`-Setter + `input`-Ereignis ins Suchfeld ein und klickt „Search“ (eine Suche, wie von Hand).
  `p130Cards` liest die Karten `a.group/card` (Titel `p`, Preis ohne Durchstreichung = echter Preis bei angenommenem
  Preisvorschlag, Art, Datum „25 Nov 26“, Marktplatz); laufende Angebote ohne Datum zählen nicht. Liste gilt als fertig,
  wenn sie 3-mal gleich ist. Gespeichert wird die ganze Liste (`p130:<Suche>`, 5 Tage, Euro per EZB); gefiltert und gerechnet
  wird beim Angebot in `soldValue` mit denselben Regeln wie bei eBay (Karte, Note, Ausreißer, letzte 5, Preisfall).
- Passt nichts: Seite bleibt offen und beobachtet die Liste (Suche ändern → neu lesen, ≤ 20 min); „Trotzdem alle übernehmen“
  speichert `forced` (dann ungefiltert, Etikett „von Hand“). Hinweisfeld unten fest (oben liegt das Suchfeld; React baut
  eingefügte Elemente im Seiteninhalt wieder weg). `p130Run` verhindert doppelte Durchgänge nach Zurück/Vor.
- Vorrang am Etikett ohne eBay.de-Wert: 130point → SportsCardsPro → eBay.com.

Seit v0.9.22 (15.12., Live-Test in Chrome: Ace OP13-119 Super Alternate Art PSA 10 zeigte „eBay 6.750 € (1) · ✓ lohnt, max. Gebot 5.393 €“):
- Ursache 1: Ausreißer-Regel bei zwei Preisgruppen (288 / 1.610 / 6.750 / 7.600 €, die hohen vermutlich Red Manga ohne „Red“):
  Median dazwischen, gezählt blieb nur 6.750 €. Neu `stats().spread`: fällt die Mehrheit der neuesten (≤ 10) Verkäufe als
  Ausreißer heraus (ohne Preisfall-Fall), Etikett grau „eBay 288–7.600 € · ⚠ Preise uneinheitlich“, kein Vergleich, kein max. Gebot.
- Ursache 2: „PORTGAS D. ACE PSA 10 …“ galt als Grader ACE (Wort-Grader). `parseGrading`: „ace“ nach „d“/„portgas“ oder direkt
  vor einem anderen Grader ist kein Grader („TCG - ACE 10“ bleibt ACE).
- Versionen-Kopfzeile: höchstens 4 Gruppen, dann „…“.

Seit v0.9.21 (15.12., iPhone-Bildschirmfotos Mega Meganium ex 018/742 PSA 10):
- eBay.de-Artikelmerkmale heißen im neuen Aufbau (`dl`/`dt`) „Bewertungsexperte“, „Bewertung“ und „Zertifikationsnummer“
  → Grader, Note und Zertifikat werden jetzt auch daraus gelesen (vorher fehlte der Zertifikat-Link).
- Liste „andere Versionen“: Zeile nennt die Version (vorher „Preisvorschlag“ bei Kopfzeile „ohne Reverse“), z. B.
  „(ohne „Reverse“ im Titel, Preisvorschlag, nicht gezählt)“; OP „Normal“ heißt „ohne Versionsangabe im Titel“.

Seit v0.9.20 (15.12., Nutzer: „Alles aus D bitte optimal umsetzen“):
- D1 andere Versionen: `E.soldFilter(…, { anyVariant: true })` prüft Karte, Note und Sprache, aber keine Version (OP-Klasse,
  PRB, signiert, Jubiläum, Preiskarte, Pokémon 1st Ed./Reverse/Shadowless/Stempel, Topps-Parallele). In `soldValue` landen
  solche Verkäufe in `ver` (zählen nie), `E.versionDiff(p, titel)` benennt den Unterschied. Details: aufklappbar
  „N Verkäufe anderer Versionen nicht gezählt (Wanted Poster 3×, Alt Art 2×)“; ohne passende Verkäufe auch am Etikett.
  Keine zusätzliche eBay-Abfrage (dieselben Antworten).
- D2 Zertifikat: `E.certNo(text)` („Cert 83635367“, „Cert#: …“, „Zertifikat-Nr. …“, 7–10 Ziffern), dazu eBay-Merkmal
  „Zertifizierungsnummer“/„Certification Number“ und Kleinanzeigen-Beschreibung. Link: PSA `psacard.com/cert/N`,
  CGC `cgccards.com/certlookup/N/`, BGS `beckett.com/grading/card-lookup?item_type=BGS&item_id=N`. Nur Link, keine Abfrage.
- D3 Richtwert ohne Note: Slab ohne passende Verkäufe → Cardmarket-Preis der ungegradeten Karte grau am Etikett
  („· ohne Note: CM …“), Pokémon über TCGdex, One Piece aus der Tagesdatei (Spanne, wenn die Version offen ist). Kein
  Vergleich, kein max. Gebot. Nicht bei 1st Edition/Shadowless/Stempel/Prerelease/Staff.
- D4 130point auch für Pokémon/One Piece-Slabs (nur auf Antippen): Suchwörter = eBay-Suche mit englischem Namen bzw.
  Kartencode + Note, „japanese“/„german“ bei JP/DE. Auf 130point lädt das Skript jetzt den Kartenkatalog (Pokémon-Index bzw.
  One-Piece-Daten) und übernimmt Note/Sprache aus den eBay-Merkmalen (`job.o`), damit dort genauso gefiltert wird wie am Etikett.
- D5 Cardmarket-Link: Cardmarket hat keine Adresse je Produkt-ID; geprüft wurde auch die Weiterleitung von pokemontcg.io
  (richtige Kartenseite, aber ~40 % Fehler 5xx, keine japanischen Karten) → nicht genutzt. Stattdessen Pokémon RAW:
  „Cardmarket (diese Karte)“ = Suche Name + Kartennummer, „Cardmarket (nur Name)“ als Rückfall (JP: nur Name).
  One Piece bleibt die Suche mit dem Kartencode (listet alle Versionen der Nummer).
- D6 „? Nr. fehlt“ / „? Code fehlt“ nur noch auf der Angebotsseite, in Listen kein Etikett (Vinted: 28 von 156).
- Tests: test_verkauf 322 (neu: andere Versionen, Zertifikat), Testseite `test/itm/versionen.html?fall=ace|ace9|ace2|glurak`,
  `test/ka/liste.html?ohne-io&zusatz=<Titel>`.

Seit v0.9.19 (15.12., Nutzer vor D: „One Piece … falsche Zuordnung, weil es sie in mehreren Varianten mit der selben Nummer gibt …
nicht nur diese Beispiele, sondern One Piece global“):
- Beispiele iPhone: „Romance Dawn OP01-024 PSA 10 Japanese“ zählte PRB-01-Nachdrucke („Premium The Best“, „SR-P … The Best“) mit;
  „Ace OP13-119 (Super Alternate Art)“ zählte Wanted-Poster- und Alt-Art-Verkäufe (130–394 €; SAA roh ~1.000 €).
- `p.variant`: neu `red` (Red Super Alternate Art / Red Manga / Red Comic), `manga` auch „Super Alternate Art“, „SAA“, „Comic Parallel“,
  `alt` auch „SR-P“, „SEC-P“; `prb` (null / 0 ohne Nummer / 1, 2). `opVariant`: red, manga, wanted, sp, tr, alt, normal (Wanted bisher
  nicht unterschieden). „Wanted SP“ passt zu beiden. Filter: PRB nur zu PRB, `OP_SIGN` (signiert) nur unter sich.
- eBay-Suche mit dem Versionswort des Angebots („super“, „red“, „wanted“, „prb“/„best“).
- Cardmarket: `prepareOnePiece` erkennt die PRB-Sets (≥150 Karten, ≥10 Präfixe, ≥75 % in 45 Tagen angelegt, JP/EN-Paare über gleiche
  Codes) → `op.prb` = PRB-01 5804/5805, PRB-02 6233/6242. PRB-Angebote nehmen das PRB-Set als Heimat; Wanted Poster ab OP13 liegt im
  eigenen Set (3. Version und höher); „Super Alternate Art“ zeigt die Spanne der Sonderversionen statt des Parallel-Preises.
- Tests: 36 neue Prüfungen in `tools/test_verkauf.js` (310 richtig).

Seit v0.9.16–0.9.18 (15.12., Gesamttest vor 1.0, Teil C „Tempo/Datenmenge“, Nutzer: weiter mit C):
- C10 Zwischenwert: `soldValue(r, cacheOnly, fresh, onPartial)` meldet nach der 1. Suche einen Wert (`partial: true`), wenn die 2. Suche
  wirklich bei eBay fragt und schon Verkäufe zählen; Etikett „lädt weiter …“, Hinweis in den Details. Testseite `test/sch/zwischenwert.html`:
  3 Slabs angetippt → Werte nach 0,5 / 8 / 16 s statt 25 / 33 s, Abfragen unverändert (8 s Abstand).
- C11 One-Piece-Daten: `tools/baue_op_daten.mjs` + `.github/workflows/op-daten.yml` legen täglich `onepiece.json` (Katalog + Preise,
  1 MB, 0,26 MB gepackt) in den Zweig `daten` (ein Stand, ohne Verlauf). `opRows()` (Adresse mit 6-h-Zeitstempel gegen alte Zwischenspeicher) nimmt sie bis 3 Tage alt, sonst wie früher Cardmarket
  (5,3 MB). Hinweis: Cardmarket aktualisiert die One-Piece-Preisliste nicht täglich (15.12.: Stand 12.12.).

Seit v0.9.13–0.9.15 (15.12., Gesamttest vor 1.0, Teil B „fehlende Etiketten“, Nutzer: mit B weitermachen):
- B7 Beobachtungsliste: eBay baut sie ~1–4 s nach dem Laden neu auf. `ebayCards` merkt sich die Blöcke (`__kpcMye`, `L.el`);
  gezeigt, aber Etikett weg und nicht absichtlich entfernt (`__kpcGone` aus `ui.remove`) → `data-kpc` weg, neu bearbeiten.
  Rahmen-Suche ignoriert Links in eigenen Etiketten (verkaufte Angebote in den Details). Live: 14/14 statt 9/17.
- B8 Einzelkarte ohne Nummer/Code in Listen (nicht in Shops/Whatnot): graues „? Nr. fehlt · kein Wert“ / „? Code fehlt“, nur mit
  Pokémon-Name bzw. One Piece + Kartenwort und ohne „Karten“/„Cards“.
- B9: Cardcat-Startseite (Flatsome `.product-small` in `SHOP_CARDS`, 9 Slabs statt 0); Münz-Sets = Sealed; „ST13-003L“ = ST13-003;
  „Slabs“ (Mehrzahl) = Sammelangebot; drei Pokémon mit „und“ bei sicherem Treffer nur Tag Team, wenn die Karte sie im Namen trägt.
- Vinted/Whatnot/Shops: absichtlich entfernte Etiketten werden beim Neuzeichnen nicht neu bewertet (`__kpcGone`).

Seit v0.9.11–0.9.12 (15.12., Gesamttest vor 1.0, Teil A „falsche Werte“, Nutzer: mit A beginnen und abschließen):
- A1 Vintage: `pokemonPrice(cm, p, mixed)` – WOTC-Sets mit 1. Edition (TCGdex `variants.firstEdition`, Set vor 2004) ohne
  1st Edition im Titel → min(Trend, Ø 30). Ohne Zustand vor 2004 Excellent (0,85) statt NM, Etikett „EX?“, NM-Wert im Hinweis.
  Abgleich eBay DE: Digdri 19/102 Unlimited 5–8 €, NM 11–20 € → vorher max. Gebot 10,64 €, jetzt 5,93 €.
- A2 Pokémon ohne Katalogtreffer: `soldFilter` verlangt eins der ersten zwei Namenswörter (`pokeNameWords`) im Verkauf und
  lehnt fremde JP-Set-Kürzel ab (`jpCodes`, sv1S ≠ sv1V; „SV9/SV94“ zählt nicht als Kürzel).
- A3 Grader: Gradify, HGA, KSA, BCCG, BVG, CSG, ARS (ARS wie ACE nur mit Note dahinter).
- A4 Kleinanzeigen: `gradingFromText(desc, title)` aus Listen-Vorschau (`p.mb-xsmall` u. a.) bzw. `#viewad-description-text`,
  nur wenn der Titel keinen Grader nennt; nichts Vermutetes (`DESC_SPEC_RE`). Als `override.grading` + Hinweis `L.note`.
- A5 One Piece RAW-Preiskarten (`OP_PRIZE`, auch nur „Prize Card“/„Preiskarte“): `rawSpecial` → eBay-Verkäufe
  „<Code> treasure cup“ statt Cardmarket-Normalpreis; nicht bei P-Codes und nicht bei zh/ko/fr. Filter: gleiche Turnierart,
  „Prize Card“/„Preiskarte“ genügt; „Top 64“ & Co. als lockere Angabe. „Sealed with … sleeves“ ist kein Sealed-Produkt.
- A6 One Piece Jubiläum: `OP_ANNIV` ja/nein muss gleich sein, Jubiläumsnummer (2nd/4th) auch.

Seit v0.9.9–0.9.10 (15.12., Nutzer: was gilt, wenn SportsCardsPro und 130point übernommen sind?):
- Beide bleiben getrennt gespeichert (`man:` / `p130:`). 130point = Hauptwert, SportsCardsPro als Vergleich im 130point-Zweig
  (`scpBox`). Kein gemeinsamer Durchschnitt (meist dieselben eBay.com-Verkäufe). Abstand ≤ 25 % (max/min ≤ 1,25) = „✓“;
  dann entfällt „wenig Daten“ bei 1–2 130point-Verkäufen nur, wenn SportsCardsPro selbst ≥ 3 Verkäufe/Monat hat (`scpThin`,
  sonst vermutlich dieselben Verkäufe). Abstand > 25 % = „⚠ SCP x € (±y %)“, Bewertung/max. Gebot mit dem niedrigeren Wert.

Seit v0.8.6–0.8.11 (14.12., Nutzer-Entscheide zu den Verbesserungsideen 1–5 + zweiter, gezielter Chrome-Testlauf über
Pokémon Reverse/1st Edition/Vintage, One Piece Alt Art/SP/Manga, Topps Chrome-Parallels/Autos/Serien):
- max. Gebot bzw. max. Preis immer fett in der ersten Zeile; unter 1 € „lohnt nicht“ / „lohnt nicht (Versand zu hoch)“.
- Hellgrün (`lightgreen`): lohnt, aber weniger als 3 Verkäufe; dann Ankauf-Grenze vom billigsten Verkauf statt vom Durchschnitt.
- Versand in Suchlisten: nach einmal geöffneter Artikelseite deren Versand + Einfuhrgebühren (`ship:<id>`, 5 Tage);
  Hinweis „Versand laut Suchliste“ bei Verkäufern aus dem Ausland.
- Verkäufer-Warnung (`sellerWarn`): 0 Bewertungen, unter 10 Bewertungen, unter 97 % positiv.
- Topps Now ohne Nummer: Ereignis-Wörter („Derby Win“) in der Suche und als Mehrheits-Filter (`toppsEventWords`).
- Stundenlimit: Karte wird nach Ablauf automatisch geladen („Vorgemerkt“), Anzeige „eBay-Abfragen in der letzten Stunde: N von 100“.
- Preis gefallen: mind. 2 der 3 neuesten Verkäufe „zu billig“ und nah beieinander → nur sie zählen (`drop`, „⚠ zuletzt gefallen“).
- Pokémon: „Glurak ex 006/165“ landete bei Expedition #6 (Kürzel EX, ebenfalls 165 Karten) → Kartenzusatz ex/GX/V/VMAX/VSTAR
  zählt beim Treffer (`SUFFIX`), „ex“ hinter einem Pokémon-Namen ist kein Set-Kürzel; Set-Name „151“ ist keine Kartennummer
  („Evoli … (Mew 151)“ wurde Mew ex); Tippfehler „Reserve Holo“; 1st Edition ab 2003 = Japanisch; RAW 1st Edition/Shadowless
  → eBay-Verkäufe derselben Auflage (`rawSpecial`, Cardmarket hat dafür keinen eigenen Preis), ebenso Stamp/Prerelease/Staff;
  1st Edition Base Set gilt als Shadowless.
- Grader: „CGC 10 … Pristine“ getrennt, „PSA CGC Pristine 10“ (erster Grader ohne Note) = CGC, „CGC Pristine“/„PSA Gem Mint“
  ohne Zahl = 10; „x220“ (Artikelnummer) kein Sammelangebot.
- One Piece: Heimat-Sets nur die zwei vollen Ausgaben (vorher zählten 75-Karten-Nebensets → „alle Drucke 0,84–5.033 €“);
  OP01–OP04 JP/EN vertauscht (Cardmarket legte die JP-Sets nachträglich an, `OP_JP_LATE`; Abgleich der Anlagedaten mit den
  Erscheinungsterminen, danach ist EN in allen Sets meist teurer); SP als 3. Version im eigenen Set, SP-Spanne ohne billige
  Nachdrucke; Jubiläums-/Nachdruck-Ausgaben („25th Anniversary“, „Premium Card Collection“) nie zum Parallel-Preis; „Alt.Art“;
  Versionen ohne Preis werden nicht gewählt.
- Topps: „Chrome Black“ als Produkt, Farbe White, Insert „Last Dance“, Grader CRG.
- Nachbildungen (Proxy, Replik, Metallkarte, Fan-Art) → „Nachbildung · kein Originalwert“, zählen nicht als Verkauf;
  „Pick your Card“/„wählen“ = Auswahl-Angebot.

Seit v0.8.4/0.8.5 (14.12., Chrome-Testlauf „wie der Nutzer“: je 3 Pokémon/One Piece/Topps RAW + Slabs mit grünem Etikett
auf die Beobachtungsliste, alle Werte von Hand nachgeprüft; Befunde A–NN):
- Stundenlimit 100 statt 50 (bei 100/h keine Abweisung von eBay.de).
- Farbe: bei bekanntem Versand grün nur mit „✓ lohnt“ (`paint`), bei „Nr. unklar“ höchstens gelb.
- Ausland: Einfuhrumsatzsteuer aus der Suchliste („+ EUR x MwSt.“, `vatText`) und Einfuhrgebühren der Artikelseite
  (`.ux-labels-values--importCharges`, `importText`; Steuer dort geschätzt 19 %) im Gesamtpreis und max. Gebot.
  Artikelseite mit £/$: Preis aus `.x-price-approx__price`, Versand aus „(ca. EUR x)“.
- Suchliste: Versand „+EUR 6,19 · 2-3 Tage Lieferung“ / „Gratis 2-3 Tage Lieferung“ erkannt.
- Zustand aus „Artikelzustand: Nicht bewertet – … (Exzellent)“; „nm/ex“ = Excellent.
- Grader ACE, Rubin, PG; verneinter Haupt-Grader + Note („GG 10 – NO PSA“) → „anderer Grader · kein Vergleich“.
  Grader-Wörter, die auch Namen sind (Portgas D. **Ace**, Tag), bleiben ohne Note dahinter in der Suche.
- Verkaufsfilter: cracked slab, zweiter Haupt-Grader; Pokémon „PSA 10 - 226/217“ kein Nummernbereich; drei verschiedene
  Pokémon ohne „&“ = Sammelangebot (außer Tag-Team-Kartenname).
- Topps: „…RC“ angeklebt, BULI, SCC, Nummer ohne „#“ (`soft`), Topps Now mit Nr. braucht Nr. im Verkauf, Insert-Liste
  + Insert-Codes müssen passen, „#3/10“ und „Red 7/10“ = Auflage (nur „PSA 9/10“ o. ä. ist eine Note).
  Panini vor „Topps“ im Titel → Spiel `panini`, nicht bewertet.
- One Piece: Name muss zum Code passen (auch volle Codes), getrennter Code „OP05 … 016“, 2-stellige Nummer „OP08-23“,
  Jahr ±1, Promo-Wörter streng/locker, Alt Art ohne Parallel-Version → alle Drucke statt Normal.
- Tests: `tools/test_verkauf.js` 242 Fälle (lädt jetzt auch den One-Piece-Katalog aus `cache/`).

Seit v0.7.8 (15.12.):
- **Topps-Ersatz eBay.com (USA):** ohne gezählten eBay.de-Verkauf eine Suche auf ebay.com (gleicher Takt/Limit, GM-Abruf,
  `@connect www.ebay.com`), Dollar per EZB-Kurs → €, Etikett „eBay USA“. Nicht angemeldet → 6 h Ruhe (`us_login`),
  abgewiesen → 24 h (`us_off`), eBay.de wird nicht pausiert. Vor dem Ersatzwert (andere Note).
- **Links** SportsCardsPro (`/search-products?q=…&type=prices`, Format ungeprüft: Cloudflare), 130point (Suchwörter in die
  Zwischenablage) und PSA-Auktionspreise (`/auctionprices/search?q=`, Anmeldung nötig). Kein automatischer Abruf dort.

Seit v0.7.7 (15.12., iPhone-Bilder Bellingham/Bisasam/Meloetta):
- **Topps** nur noch dieselbe Karte: Produktlinie (Now/Living/Joga Bonito/Chrome/Stadium Club Chrome/Sapphire …),
  Kartennummer, Jahrgang/Saison, Liga, Parallele (Refractor/Farbe/Textur), Nummerierung (/50, 12/50, #/50, 1/1), Auto,
  Patch, Variation, Vorname. Suche ohne Jahr/Liga (Schreibweisen), dafür mit Produkt und Parallele.
- **Pokémon:** gestempelt/Prerelease/Staff/Box-Topper/Fehldruck nur unter sich; „PSA 10 Kandidat/ready/Qualität“ = RAW;
  ohne Katalogtreffer muss die Kartennummer stimmen.
- **Mehrheitsprüfung** (`E.consensus`): fehlt im Angebot Jahr/Nummer/Produkt, zählen abweichende Verkäufe nicht.
- **Ausreißer** schon ab 3 Verkäufen (2,5×/0,4× des Medians).

Seit v0.7.6 (14.12.):
- **Mein eBay** (Beobachtungsliste, zuletzt angesehen): Etiketten auch dort. Erkennung ohne feste eBay-Klassen über die
  Artikel-Links (`/itm/<Nummer>`): Rahmen = größter Block mit nur diesem Angebot, Titel = längster Text ohne Preis.

Seit v0.7.5 (14.12.):
- **max. Gebot** (Auktion) bzw. **max. Preis** im Etikett: höchstens so viel bieten/zahlen, dass Preis + Versand
  (Vinted: + Käuferschutz 5 % + 0,70 €) noch ≤ 80 % des Marktwerts; Details mit dem Wert für 75 %. Kostenloser
  Versand in eBay-Listen wird als 0 € gerechnet.

Seit v0.7.4 (14.12., iPhone-Bilder):
- „Celebi“ galt als „Celebration“ (Nachdruck) → Vivid Voltage 009/185 wurde zur Shining Celebi der Classic Collection.
- Ohne „Pokémon“ im Titel und ohne Suchbegriff: Pokémon-Name (jetzt alle Arten, auch ohne ex/V-Karte) + Kartennummer
  oder Set-Kürzel genügt; „232/SV-P“ allein zeigt schon Pokémon an.
- eBay-Suche mit der Nummer wie im Titel gedruckt („celebi 009“, „009/185“ statt „9/185“).

Seit v0.7.3 (14.12.):
- **Japanische Sets ohne Kartenliste** bei TCGdex (80 von 204, z. B. S6a Eevee Heroes, S4a Shiny Star V, S7R, S8a, CP6;
  Promo-Reihen S-P/SM-P/XY-P/BW-P fehlen ganz): Set über Kürzel, englischen Set-Namen (Tabelle `JP_SET_EN` in
  engine.js) oder Nummer/Gesamt, Karte über Nummer + Pokémon-Namen aus dem Titel (`emptySetMatch`, „Set ohne
  Kartenliste“), nur eBay-Verkäufe. Japanische Promo-Reihen werden auseinandergehalten (227/S-P ≠ 227/SV-P).
- Englische Namen für japanische Sets (`JP_SET_EN` erkennt sie auch im Titel, `JP_SET_LABEL` nur Anzeige, weil zu
  allgemein oder gleichnamig mit einem englischen Set).
- **One-Piece-Code getrennt** („Luffy #109 | OP07“, „OP01 016“) → OP07-109.
- **Fremdwährung** (¥, $, £, CHF, CA$, A$; Whatnot) → Euro mit dem EZB-Tageskurs (12 h gespeichert), Hinweis in den Details.

Seit v0.7.2 (14.12.):
- **Sprache aus dem Set**: ohne Sprachangabe, aber Karte nur auf Japanisch (Set nur in JP, Promo-Kürzel SV-P, S-P,
  SM-P …) → Japanisch; Verkäufe ohne Sprachangabe zählen dann mit, ausdrücklich andere Sprachen nicht.
- **Sondernoten**: CGC/SGC/TAG Pristine 10, CGC Perfect 10, BGS Black Label eigene Stufe (Suche mit dem Zusatz,
  Etikett z. B. „CGC 10 Pristine“); beim Ersatzwert ist die normale 10 die nächste Note.

## Installation (iPhone)

1. App **Userscripts** aus dem App Store installieren (kostenlos).
2. Einstellungen → Apps → Safari → Erweiterungen → **Userscripts** einschalten und unter „Berechtigungen“ für
   `ebay.de`, `kleinanzeigen.de`, `vinted.de`, `whatnot.com` und die Shops (siehe „Online-Shops“) **erlauben**
   (am einfachsten „Andere Websites: Erlauben“).
3. In Safari diese Adresse öffnen und im Userscripts-Menü (Puzzle-Symbol in der Adressleiste) **Installieren** tippen:
   `https://raw.githubusercontent.com/niks-zu-holen/kartenpreis-check/main/kartenpreis.user.js`

Updates kommen über dieselbe Adresse.

## Chrome-Erweiterung (PC)

Dasselbe Skript als Erweiterung für Chrome/Edge/Brave (seit v0.7.1, Nutzer-Wunsch 14.12.). `node tools/baue_userscript.mjs`
baut neben `kartenpreis.user.js` auch `chrome-erweiterung/` (Manifest V3) und `kartenpreis-check-chrome.zip`.

- `content.js` = GM-Ersatz (`src/chrome/shim.js`: Abrufe per Nachricht an den Hintergrund, Speicher in
  `chrome.storage.local`) + das fertige Userscript. Seiten wie `@match`, Abrufe nur an die `@connect`-Adressen.
- `background.js` (`src/chrome/background.js`): holt die Seiten mit deiner Chrome-Anmeldung bei eBay; prüft einmal am
  Tag, ob es eine neue Version gibt, und zeigt dann „neu“ am Symbol. Klick aufs Symbol öffnet die Anleitung.
- Installation: `chrome://extensions` → Entwicklermodus → „Entpackte Erweiterung laden“ → Ordner `chrome-erweiterung`
  (oder `kartenpreis-check-chrome` aus der ZIP). Auf diesem PC direkt den Ordner im Repo laden: Chrome liest ihn bei
  jedem Start neu, neue Versionen sind dann ohne Download da.
- Symbole: `python tools/baue_icons.py`. Test im normalen Browser: Testseiten mit `?ext` laden `content.js` mit
  nachgebauter chrome-Schnittstelle (`test/chrome_api.js`).

## eBay schonen

eBay sperrt bei zu vielen Abfragen vorübergehend („Something went wrong on our end“). Das Skript fragt eBay deshalb
höchstens einmal gleichzeitig, mit 8 s Abstand und höchstens 100-mal pro Stunde. Weist eBay trotzdem eine Abfrage ab,
pausiert es gestaffelt: **15 Minuten**, bei der zweiten Abweisung binnen 24 Stunden **1 Stunde**, danach **4 Stunden**.
Im Etikett stehen Uhrzeit, Seite und Grund; der Knopf **„Pause aufheben und jetzt fragen“** schickt genau eine Abfrage
(nur nutzen, wenn eBay in Safari normal läuft – weist eBay wieder ab, greift die nächste Stufe).

## Kleinanzeigen

- Suchliste und Anzeige, am iPhone wie am Computer. RAW-Karten (Pokémon, One Piece) bekommen sofort den Cardmarket-Wert,
  „VB“ wird als „(VB)“ markiert (verglichen wird der angegebene Preis).
- Slabs und Topps wie auf eBay (ab v0.4.3): Die Anzeige lädt den eBay-Wert selbst, in der Liste
  **„Verkaufswert laden ▸“** antippen. Die Abfrage läuft über die Userscripts-App (gleiche Drosselung wie auf eBay).
- Ausweichweg, falls eBay die Abfrage von Kleinanzeigen abweist (am 13.12. einmal Status 403) oder die Anmeldung nicht
  mitkommt: Die Direktabfrage ist dann 30 Tage aus (eBay selbst wird nicht pausiert), das Etikett zeigt
  **„eBay-Wert holen ▸“**. Den Link darin **lange drücken → „In neuem Tab öffnen“** (normales Antippen startet die
  eBay-App). Im eBay-Tab liest das Skript die offene Verkaufsliste aus (keine eigene Abfrage) und speichert den Wert.
  Dann **vom linken Rand nach rechts wischen**: Safari schließt den eBay-Tab und springt zurück ins Angebot, wo der Wert
  schon am Etikett steht (am iPhone so bestätigt, 14.12.).
- Geholte und auf eBay geladene Werte gelten überall (gemeinsamer Speicher, 5 Tage).
- Aus der Kleinanzeigen-App: **Teilen → Link kopieren**, dann doppelt hinten tippen (derselbe Kurzbefehl wie bei eBay).
- Bewertet wird nur der Titel (Beschreibungen enthalten oft andere Karten, „Konvolut auf Anfrage“ usw.).

## Vinted

- Katalog, Artikelseite und „Artikel des Mitglieds“, am iPhone wie am Computer. Das Spiel kommt zusätzlich aus der
  Marke (Pokémon, OnePiece, Topps), Titel ohne „Pokemon“ werden so trotzdem zugeordnet.
- Verglichen wird der Artikelpreis; den Preis mit Vinted-Gebühr (Käuferschutz) nennt das Etikett beim Antippen.
- Slabs und Topps wie auf eBay: Die Artikelseite lädt den eBay-Wert selbst, in der Liste **„Verkaufswert laden ▸“**
  antippen. Die Abfrage läuft über die Userscripts-App (gleiche Drosselung wie auf eBay).
- Weist eBay die Abfrage von Vinted ab (Sperre, 403) oder kommt die Anmeldung nicht mit, schaltet das Skript die
  Direktabfrage auf Vinted 30 Tage ab (eBay selbst wird nicht pausiert) und zeigt den Ausweichweg
  **„eBay-Wert holen ▸“** wie auf Kleinanzeigen (Link lange drücken → „In neuem Tab öffnen“, danach zurückwischen).
- Aus der Vinted-App: **Teilen → Link kopieren**, dann doppelt hinten tippen (derselbe Kurzbefehl).

## Online-Shops

- Ausgewählt am 14.12.: **KaraCardz**, **Bayzing**, **Lotticards**, **Cardcat** (Slabs), **Gate to the Games**,
  **Card-Corner**, **Cardcosmos**, **TRADER** (RAW) und **Yugimon**.
- Eine Erkennung für alle: Shopify, JTL und WooCommerce. Die Artikelseite liest die eingebetteten Produktdaten
  (Name, Preis, Marke), Listen die Produktkacheln (Preis wie angezeigt, ohne durchgestrichenen Altpreis).
- Slabs und Topps wie auf Vinted: Die Artikelseite lädt den eBay-Wert selbst, in der Liste **„Verkaufswert laden ▸“**.
  Weist eBay ab, ist die Direktabfrage für diesen Shop 30 Tage aus, Ausweichweg **„eBay-Wert holen ▸“**.
- Shops führen viel anderes (Sealed, Zubehör, Magic, Yu-Gi-Oh!): Was keine erkannte Einzelkarte ist, bekommt kein
  Etikett. Nennt der Titel nur den Namen („Alvida“), hilft die Produktadresse (…OP01-064…); bei Yugimon Set und
  Sprache aus der Beschreibung („Abra – 054 aus Mega-Entwicklung“).
- Weiterer Shop: Adresse an Claude schicken, dann kommt er in die Liste (`SHOPS` in `src/app.js` und `@match`).

## Whatnot

- Nur **Sofortkauf-Produkte**: Live-Shows gibt es auf dem iPhone nur in der Whatnot-App, dort laufen keine Userscripts.
- In Safari auf whatnot.com suchen und den Reiter **„Produkte“** wählen
  (z. B. `https://www.whatnot.com/de-DE/search?query=psa%2010&searchVertical=PRODUCT`). Den Hinweis
  „Das gibt es in der Whatnot-App!“ mit **„Später“** schließen.
- Die Angebotsseite ergänzt den Titel um die Produktdetails (Sprache, Set, Kartennummer, Grading-Firma und Note,
  Zustand). Slabs und Topps laden den eBay-Wert selbst, in Listen **„Verkaufswert laden ▸“** (wie auf Vinted).
- Kein Vergleich bei **Startpreisen von Live-Auktionen** („Vorabgebot in der App“, in Listen 1 €) und bei Preisen in
  Yen: Dann steht nur der Marktwert da.
- Whatnot führt auch Sport, Magic und vieles mehr: Steht „Pokémon“ nicht im Titel, gibt es ein Etikett nur, wenn die
  Karte im Katalog gefunden wird oder ein Pokémon-Name drinsteht („PSA10 - Pikachu Munch (SM 288)“). Sealed und Unbekanntes bleiben ohne Etikett.
- Aus der Whatnot-App: **Teilen → Link kopieren**, dann doppelt hinten tippen (derselbe Kurzbefehl, noch nicht getestet).

## Kurzbefehl für die eBay-App (und Kleinanzeigen-/Vinted-/Whatnot-App)

Userscripts laufen nur in Safari. Der Kurzbefehl öffnet ein Angebot aus der eBay-App in Safari; du startest ihn per
Tippen auf die iPhone-Rückseite (**Einstellungen → Bedienungshilfen → Tippen → Auf Rückseite tippen**).

Die eBay-App gibt beim „Teilen“ an Kurzbefehle keinen Link weiter, „Link kopieren“ dagegen schon.

1. Kurzbefehl **Kartenpreis**: **Zwischenablage abrufen** → **URL** `x-safari-` + Variable *Zwischenablage*
   (im selben Feld! Die Aktion kann mehrere Links halten; ein eigener Eintrag ergibt „Ungültige URL: x-safari-“)
   → **URLs öffnen**.
2. Rückseite **Doppeltippen → Kartenpreis**. Im Alltag: eBay-App **Teilen → Link kopieren**, dann doppelt hinten tippen.
3. Ohne Nachfrage beim Einfügen: **Einstellungen → Apps → Kurzbefehle → Aus anderen Apps einsetzen → Erlauben**.

`x-safari-https://` öffnet den Link in Safari statt in der eBay-App (ab iOS 17).

Verworfen (13.12.): Kurzbefehl mit Bildschirmfoto + Texterkennung ohne Link kopieren. Die Zwischenstation `app/`
(GitHub Pages) erkennt das Angebot zwar, ihre Weiterleitung auf ebay.de öffnet auf dem iPhone aber wieder die
eBay-App statt Safari. `app/` und `404.html` liegen noch im Repo, werden aber nicht mehr benutzt.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `kartenpreis.user.js` | das fertige Skript (gebaut, nicht direkt bearbeiten) |
| `index.html` | Anleitungsseite (GitHub Pages) |
| `chrome-erweiterung/`, `kartenpreis-check-chrome.zip` | Chrome-Erweiterung (gebaut, nicht direkt bearbeiten; Quellen `src/chrome/`) |
| `src/engine.js` | Erkennung: Spiel, Sprache, Zustand, Grader + Note, Karten-Zuordnung |
| `src/app.js` | Laufzeit: Daten laden, Etiketten auf eBay einblenden |
| `data/pokemon_index.json` | Pokémon-Kartenkatalog (TCGdex + PokéAPI, ohne Preise), wöchentlich automatisch aktualisiert |
| `tools/` | Bau- und Testskripte (`node tools/baue_userscript.mjs`, `node tools/test_titel.js --preise`, `node tools/test_verkauf.js` = welche eBay-Verkäufe zählen, mit echten Fehlfällen) |

Datenquellen: TCGdex (Karten + Cardmarket-Preise), Cardmarket-Preisliste (One Piece, wird direkt auf dem Gerät
geladen), PokéAPI (Pokémon-Namen JP/EN/DE), eBay.de (verkaufte Artikel). Alle Werte sind Richtwerte ohne Gewähr.
