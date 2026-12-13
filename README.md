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

Userscripts laufen nur in Safari. Mit diesem Kurzbefehl öffnest du ein Angebot aus der eBay-App per „Teilen“ in Safari:

1. App **Kurzbefehle** → **+** → Name **Kartenpreis**.
2. Unten auf **(i) Details** → **Im Share-Sheet anzeigen** einschalten. Oben bei der Eingabe nur **URLs** und **Text**
   auswählen, bei „Wenn keine Eingabe“ **Zwischenablage abrufen** wählen.
3. Diese Aktionen nacheinander hinzufügen (Suchfeld „Aktion suchen“):
   1. **URLs aus Eingabe abrufen** (Suche: „URLs“) – Eingabe: *Kurzbefehleingabe*
   2. **Element aus Liste abrufen** (Suche: „Element aus Liste“) – *Erstes Element* (neues iOS: *Erstes Objekt*) aus *URLs*
      (die eBay-App kann den Link doppelt mitschicken)
   3. **URL** (Suche: „URL“, die Aktion heißt nur „URL“) – Inhalt: `x-safari-` und direkt dahinter die Variable
      *Element aus Liste* (neues iOS: *Objekt aus Liste*). Nicht die Aktion „Text“ nehmen: daraus wird „Formatierter
      Text“, und „URLs öffnen“ meldet einen Konvertierungsfehler.
   4. **URLs öffnen** – Eingabe: *URL* (als letzte Aktion hinzufügen, dann ist sie automatisch verknüpft)

   Fertig sieht es so aus: `URLs aus Kurzbefehleingabe abrufen` → `Erstes Element aus URLs abrufen` →
   `URL: x-safari-Element aus Liste` → `URL öffnen`. Der Kurzlink (ebay.io/…) wird erst in Safari aufgelöst; der
   Kurzbefehl selbst fragt eBay nicht ab (ein „URL erweitern“ im Kurzbefehl lieferte keine Artikelnummer).
4. In der eBay-App: Angebot → **Teilen** → **Kartenpreis**. Steht er nicht in der Liste: ganz unten
   „Aktionen bearbeiten“ → Kartenpreis hinzufügen.

`x-safari-https://` sorgt dafür, dass der Link in Safari öffnet und nicht wieder in der eBay-App (ab iOS 17).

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
