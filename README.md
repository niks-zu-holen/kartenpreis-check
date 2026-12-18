# Kartenpreis-Check

Ein Userscript für Safari auf dem iPhone (App „Userscripts“) und eine Chrome-Erweiterung für den PC. Es setzt neben
Sammelkarten-Angebote auf **eBay.de**, **Kleinanzeigen**, **Vinted**, **Whatnot** und in **Karten-Shops** den
**europäischen Marktwert**, damit man sofort sieht, ob ein Preis fair ist und bis wohin sich ein Ankauf lohnt.
Für **Pokémon**, **One Piece** und **Topps**, ungegradet (RAW) und als Slab. Kostenlos, ohne Server, ohne Konto.

- **Anleitung für Nutzer:** https://niks-zu-holen.github.io/kartenpreis-check/ (Datei `index.html`)
- **Installations- und Update-Adresse:** `https://raw.githubusercontent.com/niks-zu-holen/kartenpreis-check/main/kartenpreis.user.js`
- **Änderungen je Version:** [`CHANGELOG.md`](CHANGELOG.md)

## Was es zeigt

Bei 19 SVP-Promos mit möglichem Pokémon-Center-Stempel fragt der Check bei fehlender Angabe nach dem Aufdruck. Bei One Piece werden Pre-Errata und Errata getrennt. Die Auswahl nur nach Prüfung des Kartenfotos oder des Slab-Etiketts bestätigen.

Bei One-Piece-Slabs müssen Angebot und Verkauf ausdrücklich dieselbe Sprache nennen. Eine eindeutige Angabe in den Artikelmerkmalen kann die fehlende Sprache des Angebots ergänzen. Bei widersprüchlichen Angaben entfällt der Wert. Für RAW bleibt die bisherige Englisch-Annahme bestehen.

Bei ungegradeten One-Piece-Promos mit mehreren möglichen Drucken erscheint eine Preisspanne. Bei Pokémon kann die Kartennummer aus den Artikelmerkmalen kommen. Bleiben mehrere Nummern möglich, reicht eine Mehrheit der Verkäufe für einen Kaufwert nicht aus. Bei Topps Formel 1 trennt der Check Fahrer, Team, Motiv, Kartennummer und Jahrgang. Stimmen Titel und Bild nicht überein, prüfe den Druck am Foto.

Bei Pokémon mit Signaturhinweis im Titel entfällt der Kaufwert. Bei allen drei Marken bleiben signierte Verkäufe aus dem Vergleich für reguläre Karten heraus.

Unter jedem erkannten Angebot steht ein Etikett, z. B. für eine PSA-10-Auktion:

```
PSA 10 · eBay 193 € (5)
max. Gebot 147 €  [✓ lohnt]
179–220 € · neuester vor 4 Tagen · −48 % (Gebot) · Ankauf bis 144–154 €
```

Farbiger Streifen links = Bewertung (grün, hellgrün, gelb, rot, grau). Antippen öffnet die Details: oben die Rechnung
(max. Gebot, Ankauf-Grenze, Angebot in % vom Marktwert), dann die gezählten Verkäufe, Hinweise und Links als Knöpfe
(Cardmarket, bei Slabs „Cardmarket (ohne Note)“, eBay, Zertifikat).

- **Marktwert:** Pokémon RAW von Cardmarket über [TCGdex](https://tcgdex.dev) (Trend, Ø 30/7 Tage, ab-Preis; Karten auf
  DE/EN/JP), One Piece RAW aus der offiziellen Cardmarket-Preisliste (täglich), Slabs (PSA, CGC, BGS, AOG …), Topps und
  Sonderauflagen (1st Edition, Shadowless, Stempel, Turnier-/Preiskarten) als Durchschnitt der **letzten 5 verkauften**
  passenden Angebote auf eBay.de. Werte ab 100 € ohne Cent.
- **max. Gebot / max. Preis:** so viel darf man höchstens bieten oder zahlen, damit Preis + Versand (Vinted: + Käuferschutz,
  Ausland: + Einfuhr) unter 80 % des Marktwerts bleiben. **✓ lohnt**, wenn das Angebot darunter liegt; **Ankauf bis**
  = 75–80 % des Marktwerts.
- **Kleine Zeile:** Sicherheit des Werts (wenig Daten, Spanne, Alter des neuesten Verkaufs) und Abstand zum Angebot.
- **Farbe:** grün mehr als 10 % unter Markt (mit Versand „✓ lohnt“), hellgrün lohnt bei nur 1–2 Verkäufen, gelb ±10 %,
  rot darüber, grau nur Information (z. B. ⚠ Preise uneinheitlich, andere Sprache), gestrichelt orange Ersatzwert.
- **Antippen** öffnet die Details: gezählte und nicht gezählte Verkäufe mit Grund, Verkäufe anderer Versionen
  aufklappbar, Zertifikat-Link (PSA, CGC, BGS), Links zu Cardmarket und eBay.
- **Wenige eBay.de-Verkäufe** (unter 3 oder neuester älter als 6 Wochen): PriceCharting (Pokémon-/One-Piece-Slabs, EN/JP;
  ein Antippen wählt Karte und Variante selbst, liest die Einzelverkäufe aller Noten und den Preisverlauf und springt
  zurück), 130point und bei Topps SportsCardsPro auf Antippen als Prüfung. Vergleichswert ist der Durchschnitt der bis zu
  5 neuesten passenden US-Verkäufe, ↑/↓ zeigt den Verlauf der letzten 3 Monate (ab ±10 %), die Monatswerte stehen
  aufklappbar in den Details. Die Kartenseite gilt 5 Tage für alle Noten derselben Karte. Bis 25 % Abstand (vom eBay.de-Wert) und genug Daten gilt der eBay.de-Wert als bestätigt
  („PC 92 € ✓“, nicht mehr „wenig Daten“), sonst rechnet das Skript vorsichtig mit dem niedrigeren Wert
  („⚠ 130p 56 € (−34 %)“). eBay.de bleibt der Hauptwert.
- **Ohne passende Verkäufe:** Richtwert ohne Note (Cardmarket), Wert in anderer Sprache, nächstliegende Note als Ersatz,
  eBay.com (Topps) und – nur auf Antippen – Preis von PriceCharting/SportsCardsPro bzw. Verkäufe von 130point übernehmen.

## Wie die Werte entstehen

Auf eBay öffnet „Variante wählen“ bei unklarem One-Piece-Motiv eine Auswahl direkt am Angebot.
Das gilt auch für fehlende Auflagen bestimmter japanischer Pokémon-Slabs und mehrere mögliche Nummern
desselben Pokémon in einem bekannten Set. Bei Topps liefern widersprüchliche
eBay-Verkäufe die Auswahl für fehlende Angaben, auch bei seltenen Varianten und verschiedenen Auflagen
derselben Farbe. Erst nach der Bildprüfung und Wahl wird gerechnet.
Mit „ändern“ kannst du die Auswahl zurücksetzen. Die Fotos prüfst du selbst.

1. **Erkennung** (`src/engine.js`): Aus dem Titel (auf Artikelseiten auch aus den Artikelmerkmalen) liest das Skript
   Spiel, Sprache, Zustand, Grader und Note, Variante (1st Edition, Reverse Holo, Shadowless, Stempel; bei One Piece
   Alt Art, Manga, Red Manga, Wanted Poster, SP, Treasure Rare, PRB-Nachdruck; bei Topps Produktlinie, Parallele,
   Nummerierung, Autogramm) und ordnet die Karte über den Katalog zu: Pokémon über `data/pokemon_index.json`
   (TCGdex + PokéAPI, deutsche/englische/japanische Namen), One Piece über die Cardmarket-Produktliste.
   Sealed, Sammelangebote und Nachbildungen bekommen keinen Wert; im Zweifel lieber „?“ als ein falscher Wert.
2. **RAW:** Cardmarket-Trend der passenden Version mit Zustandsabschlag (NM 100 %, EX 85 %, GD 70 %, PL 50 %, Poor 30 %).
3. **eBay-Verkäufe:** 1–2 Suchen in der Verkaufsliste von eBay.de mit der Anmeldung des Nutzers. Gezählt wird nur
   dieselbe Karte (Name, Nummer, Set, Sprache, Version, Grader, Note); Preisvorschläge, Sammelverkäufe und Ausreißer
   (Median-Regel) zählen nicht. Fällt die Mehrheit der neuesten Verkäufe heraus, steht „⚠ Preise uneinheitlich“ ohne
   Vergleich; liegen die neuesten deutlich unter den älteren, zählen nur die neuesten („⚠ zuletzt gefallen“).
4. **Vergleich:** Angebot (+ Versand, Einfuhr, Käuferschutz) gegen den Marktwert, daraus Farbe, max. Gebot und ✓ lohnt.

Alle Werte sind Richtwerte ohne Gewähr. Gespeichert wird nur auf dem Gerät (eBay-Werte 5 Tage).

## Installation (iPhone)

1. App **Userscripts** aus dem App Store installieren (kostenlos).
2. Einstellungen → Apps → Safari → Erweiterungen → **Userscripts** einschalten und unter „Berechtigungen“ für
   `ebay.de`, `kleinanzeigen.de`, `vinted.de`, `whatnot.com` und die Shops (siehe „Online-Shops“) **erlauben**
   (am einfachsten „Andere Websites: Erlauben“).
3. In Safari diese Adresse öffnen und im Userscripts-Menü (Puzzle-Symbol in der Adressleiste) **Installieren** tippen:
   `https://raw.githubusercontent.com/niks-zu-holen/kartenpreis-check/main/kartenpreis.user.js`

Updates kommen über dieselbe Adresse.

## Chrome-Erweiterung (PC)

Dasselbe Skript als Erweiterung für Chrome/Edge/Brave. `node tools/baue_userscript.mjs`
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

## Wo es läuft

### eBay.de

- Suchliste, Artikelseite und Mein eBay (Beobachtungsliste, zuletzt angesehen). RAW-Karten bekommen sofort den
  Cardmarket-Wert. Slab-Werte lädt die Artikelseite selbst (2–3 s nach dem Laden), in Listen **„Verkaufswert laden ▸“**
  antippen, damit nicht jede Liste viele eBay-Abfragen auslöst.
- Topps ohne Verkäufe auf eBay.de: einmal eBay.com (USA, Dollar mit EZB-Kurs), Links zu SportsCardsPro, 130point und
  PSA-Auktionspreisen.

### PriceCharting, SportsCardsPro, 130point

- Nur auf Antippen aus den Details (Cloudflare-Schutz, keine kostenlose Schnittstelle): das Skript läuft dann auf der
  geöffneten Seite, sucht die passende Karte bzw. die passenden Verkäufe mit denselben Regeln wie auf eBay, speichert den
  Wert 5 Tage und springt zum Angebot zurück. Eine Sicherheitsprüfung dort bestätigt der Nutzer selbst.
- PriceCharting/SportsCardsPro: Von der Kartenseite liest das Skript `#full-prices` (Preis je Note), die Verkaufstabellen
  (`#completed-auctions-condition` → `div.completed-auctions-…`, je Note die 12 neuesten) und `VGPC.chart_data` (Monatswerte
  in Cent, Spalten wie `#price_data`). Gespeichert als `pcc:<Karte ohne Note>` (alle Noten) und `man:<Suche>` (die Note
  des Angebots); die Verkäufe werden bei jeder Anzeige mit `soldFilter` geprüft, so wirken neue Regeln auch auf
  gespeicherte Daten.

### Kleinanzeigen

- Suchliste und Anzeige, am iPhone wie am Computer. RAW-Karten (Pokémon, One Piece) bekommen sofort den Cardmarket-Wert,
  „VB“ wird als „(VB)“ markiert (verglichen wird der angegebene Preis).
- Slabs und Topps wie auf eBay: Die Anzeige lädt den eBay-Wert selbst, in der Liste
  **„Verkaufswert laden ▸“** antippen. Die Abfrage läuft über die Userscripts-App (gleiche Drosselung wie auf eBay).
- Ausweichweg, falls eBay die Abfrage von Kleinanzeigen abweist oder die Anmeldung nicht
  mitkommt: Die Direktabfrage ist dann 30 Tage aus (eBay selbst wird nicht pausiert), das Etikett zeigt
  **„eBay-Wert holen ▸“**. Den Link darin **lange drücken → „In neuem Tab öffnen“** (normales Antippen startet die
  eBay-App). Im eBay-Tab liest das Skript die offene Verkaufsliste aus (keine eigene Abfrage) und speichert den Wert.
  Dann **vom linken Rand nach rechts wischen**: Safari schließt den eBay-Tab und springt zurück ins Angebot, wo der Wert
  schon am Etikett steht.
- Geholte und auf eBay geladene Werte gelten überall (gemeinsamer Speicher, 5 Tage).
- Aus der Kleinanzeigen-App: **Teilen → Link kopieren**, dann doppelt hinten tippen (derselbe Kurzbefehl wie bei eBay).
- Bewertet wird nur der Titel (Beschreibungen enthalten oft andere Karten, „Konvolut auf Anfrage“ usw.).

### Vinted

- Katalog, Artikelseite und „Artikel des Mitglieds“, am iPhone wie am Computer. Das Spiel kommt zusätzlich aus der
  Marke (Pokémon, OnePiece, Topps), Titel ohne „Pokemon“ werden so trotzdem zugeordnet.
- Verglichen wird der Artikelpreis; den Preis mit Vinted-Gebühr (Käuferschutz) nennt das Etikett beim Antippen.
- Slabs und Topps wie auf eBay: Die Artikelseite lädt den eBay-Wert selbst, in der Liste **„Verkaufswert laden ▸“**
  antippen. Die Abfrage läuft über die Userscripts-App (gleiche Drosselung wie auf eBay).
- Weist eBay die Abfrage von Vinted ab (Sperre, 403) oder kommt die Anmeldung nicht mit, schaltet das Skript die
  Direktabfrage auf Vinted 30 Tage ab (eBay selbst wird nicht pausiert) und zeigt den Ausweichweg
  **„eBay-Wert holen ▸“** wie auf Kleinanzeigen (Link lange drücken → „In neuem Tab öffnen“, danach zurückwischen).
- Aus der Vinted-App: **Teilen → Link kopieren**, dann doppelt hinten tippen (derselbe Kurzbefehl).

### Online-Shops

- **KaraCardz**, **Bayzing**, **Lotticards**, **Cardcat** (Slabs), **Gate to the Games**,
  **Card-Corner**, **Cardcosmos**, **TRADER** (RAW) und **Yugimon**. TRADER führt bei Pokémon, One Piece und Topps nur
  Sealed (geprüft 15.12.), dort erscheint deshalb nichts.
- Eine Erkennung für alle: Shopify, JTL und WooCommerce. Die Artikelseite liest die eingebetteten Produktdaten
  (Name, Preis, Marke), Listen die Produktkacheln (Preis wie angezeigt, ohne durchgestrichenen Altpreis).
- Slabs und Topps wie auf Vinted: Die Artikelseite lädt den eBay-Wert selbst, in der Liste **„Verkaufswert laden ▸“**.
  Weist eBay ab, ist die Direktabfrage für diesen Shop 30 Tage aus, Ausweichweg **„eBay-Wert holen ▸“**.
- Shops führen viel anderes (Sealed, Zubehör, Magic, Yu-Gi-Oh!): Was keine erkannte Einzelkarte ist, bekommt kein
  Etikett. Nennt der Titel nur den Namen („Alvida“), hilft die Produktadresse (…OP01-064…); bei Yugimon Set und
  Sprache aus der Beschreibung („Abra – 054 aus Mega-Entwicklung“).
- Weiterer Shop: Adresse an Claude schicken, dann kommt er in die Liste (`SHOPS` in `src/app.js` und `@match`).

### Whatnot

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

### Aus der eBay-, Kleinanzeigen-, Vinted- oder Whatnot-App (Kurzbefehl)

Userscripts laufen nur in Safari. Der Kurzbefehl öffnet ein Angebot aus der eBay-App in Safari; du startest ihn per
Tippen auf die iPhone-Rückseite (**Einstellungen → Bedienungshilfen → Tippen → Auf Rückseite tippen**).

Die eBay-App gibt beim „Teilen“ an Kurzbefehle keinen Link weiter, „Link kopieren“ dagegen schon.

1. Kurzbefehl **Kartenpreis**: **Zwischenablage abrufen** → **URL** `x-safari-` + Variable *Zwischenablage*
   (im selben Feld! Die Aktion kann mehrere Links halten; ein eigener Eintrag ergibt „Ungültige URL: x-safari-“)
   → **URLs öffnen**.
2. Rückseite **Doppeltippen → Kartenpreis**. Im Alltag: eBay-App **Teilen → Link kopieren**, dann doppelt hinten tippen.
3. Ohne Nachfrage beim Einfügen: **Einstellungen → Apps → Kurzbefehle → Aus anderen Apps einsetzen → Erlauben**.

`x-safari-https://` öffnet den Link in Safari statt in der eBay-App (ab iOS 17).

Nicht weiterverfolgt: ein Kurzbefehl mit Bildschirmfoto und Texterkennung (die Weiterleitung über GitHub Pages öffnet
am iPhone wieder die eBay-App). `app/` und `404.html` stammen davon und werden nicht benutzt.

## eBay schonen

eBay sperrt bei zu vielen Abfragen vorübergehend („Something went wrong on our end“). Das Skript fragt eBay deshalb
höchstens einmal gleichzeitig, mit 8 s Abstand und höchstens 100-mal pro Stunde. Weist eBay trotzdem eine Abfrage ab,
pausiert es gestaffelt: **15 Minuten**, bei der zweiten Abweisung binnen 24 Stunden **1 Stunde**, danach **4 Stunden**.
Im Etikett stehen Uhrzeit, Seite und Grund; der Knopf **„Pause aufheben und jetzt fragen“** schickt genau eine Abfrage
(nur nutzen, wenn eBay in Safari normal läuft – weist eBay wieder ab, greift die nächste Stufe).

## Entwicklung

- **Bauen:** `node tools/baue_userscript.mjs` setzt `src/header.js`, `src/engine.js` und `src/app.js` zu
  `kartenpreis.user.js` zusammen und baut `chrome-erweiterung/` sowie `kartenpreis-check-chrome.zip`.
- **Neue Version:** `@version` in `src/header.js` erhöhen, bauen, testen, committen und pushen. Das iPhone holt Updates über
  die raw-Adresse (GitHub liefert sie nach bis zu ~5 Minuten aus), die Chrome-Erweiterung lädt sich nach dem Bau selbst neu.
- **Varianten vergleichen** · Nach `node tools/test_titel.js` nutzt `node tools/test_varianten.js` den lokalen Katalog für 4.008 Titelpaare aus Pokémon, One Piece und Topps. Die künstlichen Kombinationen prüfen die Trennung von Varianten unabhängig davon, welche Drucke erschienen sind.
- **Nummernauswahl prüfen** · `node tools/test_kartennummern.js` bildet aus dem Pokémon-Katalog Titel mit und ohne Nummer. Bei mehreren Drucken desselben Namens prüft der Test die angebotenen Nummern und die Zuordnung nach der Auswahl. Er läuft offline.
- **Tests:** `node tools/test_verkauf.js` (welche eBay-Verkäufe zählen, mit echten Fehlfällen), `node tools/test_titel.js`
  (Erkennung von echten und synthetischen Testtiteln aus `test/titel.txt`; vor und nach jeder Änderung vergleichen) und Testseiten unter
  `test/` (eBay, Kleinanzeigen, Vinted, Whatnot, Shops nachgebaut, eBay-Verkäufe simuliert; `?ext` lädt die
  Chrome-Erweiterung mit nachgebauter chrome-Schnittstelle).

### Aufbau (Stand 1.4.40, Funktionsumfang eingefroren)

1. **Erkennen** (`src/engine.js`): `parse(titel)` → Spiel, Sprache, Karte (Name, Nummer, Set, Code), Variante,
   Grader + Note. `matchPokemon`/`matchOnePiece` ordnen die Karte dem Katalog zu.
2. **Verkäufe prüfen** (`src/engine.js`): `soldFilter(p, match)` entscheidet je Verkaufstitel „zählt / zählt nicht“
   (gleiche Karte, Variante, Note, Sprache), `versionDiff` nennt den Grund für „andere Version“. Jede Korrektur bekommt
   einen Fall in `tools/test_verkauf.js`.
3. **Wert bilden** (`src/app.js`, `soldValue` und die Etikett-Anzeige in `show`): eBay.de ist der Hauptwert;
   unsichere Werte (`shaky`: unter 3 Verkäufe oder neuester älter als 42 Tage) werden mit US-Werten geprüft (`refs`:
   bis 25 % Abstand bestätigt, sonst vorsichtig der niedrigere Wert). `soldStats` rechnet Durchschnitt, Ausreißer und
   Spanne für eBay.de und für die Einzelverkäufe von PriceCharting/SportsCardsPro (`manGet`, `manDetail`, `trendOf`).
4. **Externe Quellen** (`src/app.js`): `EXT_JOB` (Auftrag beim Antippen), `IS_SCP`/`IS_PC` und `scpStart` (Karte auf
   SportsCardsPro/PriceCharting wählen, Preis lesen), `p130Start` (130point). Gespeichert in IndexedDB
   `kartenpreis-check`, Store `kv`: `sold:<Suche>` (eBay-Verkäufe), `p130:<Suche>` (130point), `man:<Suche>`
   (PriceCharting/SportsCardsPro, Feld `src`), `pcc:<Karte ohne Note>` (ganze Kartenseite aller Noten), je `{t, v}` mit
   5 Tagen Gültigkeit.
5. **Neue Quelle anbinden:** `@match` in `src/header.js`, Seitenerkennung wie `IS_PC`, Auftrag über `EXT_JOB`, Ergebnis
   als `man:`-Eintrag mit eigenem `src` speichern; Anzeige und Abgleich laufen dann über `manName`/`manShort` und `refs`.

| Pfad | Inhalt |
|---|---|
| `kartenpreis.user.js` | das fertige Skript (gebaut, nicht direkt bearbeiten) |
| `index.html` | Anleitungsseite (GitHub Pages) |
| `CHANGELOG.md`, `PLAN.md` | Änderungen je Version, Fahrplan und Entscheidungen |
| `chrome-erweiterung/`, `kartenpreis-check-chrome.zip` | Chrome-Erweiterung (gebaut, nicht direkt bearbeiten; Quellen `src/chrome/`) |
| `src/engine.js` | Erkennung: Spiel, Sprache, Zustand, Grader + Note, Karten-Zuordnung |
| `src/app.js` | Laufzeit: Daten laden, Etiketten auf eBay einblenden |
| `data/pokemon_index.json` | Pokémon-Kartenkatalog (TCGdex + PokéAPI, ohne Preise), wöchentlich automatisch aktualisiert |
| Zweig `daten`: `onepiece.json` | One-Piece-Preise und -Produkte (Cardmarket), täglich als kompakte Datei (`.github/workflows/op-daten.yml`) |
| `tools/` | Bau- und Testskripte (`node tools/baue_userscript.mjs`, `node tools/test_titel.js --preise`, `node tools/test_verkauf.js` = welche eBay-Verkäufe zählen, mit echten Fehlfällen) |
