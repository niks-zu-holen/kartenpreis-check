# Kartenpreis-Check

Ein Userscript für Safari auf dem iPhone (und jeden Desktop-Browser mit Userscript-Erweiterung). Es setzt neben
Sammelkarten-Angebote auf eBay.de den **europäischen Marktwert**:

- **Pokémon RAW:** Cardmarket-Preise (Trend, Ø 30/7 Tage, ab-Preis) über [TCGdex](https://tcgdex.dev), Karten auf DE/EN/JP
- **One Piece RAW:** offizielle Cardmarket-Preisliste (täglich)
- **Slabs (PSA, CGC, BGS, AOG …) und Topps:** Median der **verkauften** Angebote auf eBay.de (dazu muss man bei eBay eingeloggt sein)
- **Zustand** (NM, EX, GD, PL, Poor) wird erkannt und per Abschlag geschätzt

Das Etikett ist grün, wenn das Angebot mehr als 10 % unter dem Markt liegt, gelb bei ±10 % und rot darüber.
Antippen zeigt die Details und Links zu Cardmarket und zu den eBay-Verkäufen.

## Installation (iPhone)

1. App **Userscripts** aus dem App Store installieren (kostenlos).
2. Einstellungen → Apps → Safari → Erweiterungen → **Userscripts** einschalten und unter „Berechtigungen“ für
   `ebay.de` **erlauben**.
3. In Safari diese Adresse öffnen und im Userscripts-Menü (Puzzle-Symbol in der Adressleiste) **Installieren** tippen:
   `https://raw.githubusercontent.com/niks-zu-holen/kartenpreis-check/main/kartenpreis.user.js`

Updates kommen über dieselbe Adresse.

## Kurzbefehl für die eBay-App

Userscripts laufen nur in Safari. Es gibt zwei Kurzbefehle; beide startest du per Tippen auf die iPhone-Rückseite
(**Einstellungen → Bedienungshilfen → Tippen → Auf Rückseite tippen**).

### A) Nur hinten tippen (Bildschirmfoto + Texterkennung) – empfohlen

Im Angebot in der eBay-App (Titel sichtbar, also oben im Angebot) doppelt hinten tippen. Der Kurzbefehl liest den
Bildschirmtext auf dem iPhone aus und öffnet Safari: oben steht das Angebot mit Bewertung, darunter eine eBay-Suche
nach derselben Karte zum Vergleichen.

1. Kurzbefehl **Kartenpreis Foto** mit diesen Aktionen:
   1. **Bildschirmfoto aufnehmen**
   2. **Text aus Bild extrahieren**
   3. **URL codieren** (Suche: „codieren“)
   4. **URL**: `x-safari-https://niks-zu-holen.github.io/kartenpreis-check/app/#kpc=` und **im selben Feld** direkt
      dahinter die Variable aus Schritt 3 (*Text der codierten URL*)
   5. **URLs öffnen**
2. Rückseite **Doppeltippen → Kartenpreis Foto**.

Die Zwischenstation `app/` (GitHub Pages dieses Repos) liest Titel und Preis aus dem Bildschirmtext und öffnet eine
normale eBay-Suche nach der Karte. Der Bildschirmtext steht nur hinter `#` in der Adresse (wird nicht an einen Server
geschickt) und wird sofort entfernt; eBay bekommt nur die Suche und – wieder hinter `#` – Titel und Preis.
Früher ging der Kurzbefehl direkt auf `ebay.de/itm/#kpc=…`; das löste am 13.12. eBays Schutzseite aus.

### B) Genau dieses Angebot öffnen (Link kopieren)

Die eBay-App gibt beim „Teilen“ an Kurzbefehle keinen Link weiter, „Link kopieren“ dagegen schon.

1. Kurzbefehl **Kartenpreis**: **Zwischenablage abrufen** → **URL** `x-safari-` + Variable *Zwischenablage*
   (im selben Feld! Die Aktion kann mehrere Links halten; ein eigener Eintrag ergibt „Ungültige URL: x-safari-“)
   → **URLs öffnen**.
2. Rückseite **Dreimal tippen → Kartenpreis**. Im Alltag: eBay-App **Teilen → Link kopieren**, dann dreimal tippen.
3. Ohne Nachfrage beim Einfügen: **Einstellungen → Apps → Kurzbefehle → Aus anderen Apps einsetzen → Erlauben**.

`x-safari-https://` öffnet den Link in Safari statt in der eBay-App (ab iOS 17).

## Aufbau

| Pfad | Inhalt |
|---|---|
| `kartenpreis.user.js` | das fertige Skript (gebaut, nicht direkt bearbeiten) |
| `src/engine.js` | Erkennung: Spiel, Sprache, Zustand, Grader + Note, Karten-Zuordnung |
| `src/app.js` | Laufzeit: Daten laden, Etiketten auf eBay einblenden |
| `data/pokemon_index.json` | Pokémon-Kartenkatalog (TCGdex + PokéAPI, ohne Preise), wöchentlich automatisch aktualisiert |
| `tools/` | Bau- und Testskripte (`node tools/baue_userscript.mjs`, `node tools/test_titel.js --preise`) |

Datenquellen: TCGdex (Karten + Cardmarket-Preise), Cardmarket-Preisliste (One Piece, wird direkt auf dem Gerät
geladen), PokéAPI (Pokémon-Namen JP/EN/DE), eBay.de (verkaufte Artikel). Alle Werte sind Richtwerte ohne Gewähr.
