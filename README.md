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

Userscripts laufen nur in Safari. Die eBay-App gibt beim „Teilen“ an Kurzbefehle keinen Link weiter, „Link kopieren“
dagegen schon. Darum arbeitet der Kurzbefehl mit der Zwischenablage (am iPhone getestet am 13.12.2026):

1. App **Kurzbefehle** → **+** → Name **Kartenpreis**.
2. Aktionen nacheinander hinzufügen:
   1. **Zwischenablage abrufen**
   2. **URL** (die Aktion heißt nur „URL“): ins Feld `x-safari-` tippen und **im selben Feld** direkt dahinter die
      Variable *Zwischenablage* einfügen. Achtung: Die Aktion kann mehrere Links enthalten. Steht die Variable als
      eigener Eintrag darunter, kommt „Ungültige URL: x-safari-“.
   3. **URLs öffnen** – Eingabe: *URL*

   Fertig: `Zwischenablage abrufen` → `URL: x-safari-Zwischenablage` → `URL öffnen`
3. Bequem starten: **Einstellungen → Bedienungshilfen → Tippen → Auf Rückseite tippen → Doppeltippen → Kartenpreis**.
   Ohne Nachfrage beim Einfügen: **Einstellungen → Apps → Kurzbefehle → Aus anderen Apps einsetzen → Erlauben**.
4. Im Alltag: in der eBay-App **Teilen → Link kopieren**, dann zweimal hinten aufs iPhone tippen.

`x-safari-https://` öffnet den Link in Safari statt in der eBay-App (ab iOS 17). Den Kurzlink (ebay.io/m/…) löst
Safari selbst auf; der Kurzbefehl fragt eBay nicht ab.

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
