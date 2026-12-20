# Zusammenarbeit Claude ↔ Codex

Zwei Entwickler arbeiten abwechselnd an diesem Projekt: **Claude** und **Codex**. Nie gleichzeitig: Wer gerade dran
ist, bestimmt der Nutzer. Diese Datei ist die **gemeinsame Übergabe**. Wer anfängt, liest sie zuerst. Wer aufhört,
bringt sie auf den neuesten Stand.

## Aktueller Stand (immer oben aktuell halten)

| | |
|---|---|
| Zuletzt dran | Codex · 20.12.2026 · Icognito F-084 bis F-086 abgeschlossen, Übergabe an Claude |
| Veröffentlichte Version | [1.4.64](https://raw.githubusercontent.com/niks-zu-holen/kartenpreis-check/3c527fc381df9c09f5762f358aebe4bc505ad8da/kartenpreis.user.js) · Userscript und Chrome-ZIP |
| Letzter Commit | Programmstand 3c527fc, danach diese Übergabe. Aktueller Hash über `git log -1 --oneline` |
| Tests | 4.542 Erkennungs- und Verkaufsfälle, 4.008 Variantenpaare, 663 Gegenproben, 3.956 Härtetests und 58 lokale Browserprüfungen bestanden. 509 Archivtitel unverändert. |
| TCGScout | Offline 41.276 von 41.328 internationalen und 8.592 von 8.805 japanischen Titeln richtig, jeweils 0 falsch. 194 von 194 Icognito-Titeln und 31 von 31 Verkaufsvergleichen richtig. |
| Offene Befunde | Korrekturen bis F-086 veröffentlicht. TCGScout liest ! und ? in der Nummer noch nicht für die Kartenfilter. Yamato OP04-112 Manga Alt Art bleibt offen. |
| Nächster Schritt | Im App-Projekt die beiden Zeichen im Leser für Kartenüberschriften prüfen. Für den Kartenpreis-Check die offenen SV-Nummern aus Hidden Fates gegen gleichlautende japanische Setcodes abgrenzen. |

## Regeln für beide

**Projekt und Ziel:**
- Kartenpreis-Check: iOS-Userscript und Chrome-Erweiterung aus demselben Code. Werte müssen stimmen, also weder zu
  hoch noch zu niedrig. Alles bleibt kostenlos.
- **Der Funktionsumfang ist eingefroren.** Erlaubt sind Fehlerbehebungen und Verbesserungen bestehender Regeln
  (Erkennung, Zuordnung, Filter, Rechnen, Anzeige, Anleitung).
- Neue Funktionen nur nach Rückfrage beim Nutzer.

**Code und Bauen:**
- Code nur in `src/` (`engine.js`, `app.js`, `header.js`, `chrome/background.js`), Tests in `tools/` und `test/`.
- Gebaute Dateien **nie** von Hand ändern. Gebaut wird immer mit `node tools/baue_userscript.mjs`; das erzeugt
  `kartenpreis.user.js`, `chrome-erweiterung/` und `kartenpreis-check-chrome.zip`.
- Kommentare im Code auf Deutsch, mit Herkunft des Falls. Beispiel:
  `// Codex-Test B-017 (16.12.): „…“ zählte …`

**Tests vor jedem Commit:**
1. `node tools/test_verkauf.js`: muss **0 falsch** zeigen. Neue Fälle kommen oben in `FAELLE`, die Gegenbeispiele
   gehören immer mit dazu.
2. Titel-Vergleich:
   - **vor** der Änderung `node tools/test_titel.js > codex-test/titel_vorher.txt` (bzw. Claude: Scratchpad);
   - danach dasselbe in `titel_nachher.txt`, dann `diff`.
   - Jede Änderung im Diff muss gewollt und im Logbuch erklärt sein. Reine Tagespreis-Schwankungen zählen nicht.
3. Bei Änderungen an `app.js`: die passende Testseite auf dem lokalen Server prüfen
   (`python -m http.server 8790 --bind 127.0.0.1`, `test/...html`), ohne Konsolenfehler.
   Etiketten in Listen erscheinen erst beim Scrollen.

**Commits:**
- **Ein Commit = eine Ursache**, damit jeder Schritt einzeln mit `git revert` zurückgenommen werden kann.
- Commit-Nachricht auf Deutsch.
- Codex beginnt die Nachricht mit `[Codex]` und nennt die Befund-Nummern.
- Claude endet seine Nachrichten mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Keine Modell-Kennungen in Dateien des Repos.
- Das Repo ist öffentlich: keine E-Mail-Adresse, keine Tokens oder Passwörter und keine persönlichen Daten in Dateien
  oder Commits.

**Veröffentlichen (Patch-Version):**
1. `@version` in `src/header.js` erhöhen. Immer **höher** als jede je gebaute Version, sonst lädt Chrome die
   Erweiterung nicht neu. Zwischenstände, die nicht veröffentlicht werden, verbrauchen die Nummer trotzdem.
2. Bauen, dann beide Tests ausführen.
3. Doku nachziehen:
   - `CHANGELOG.md`: neuer Eintrag oben;
   - `PLAN.md`: eine Zeile;
   - `index.html`: **jede neue oder geänderte Regel** steht in der Anleitung, Versionsbeispiel „z. B. „Kartenpreis-Check v1.4.x““;
   - `README.md`, falls betroffen.
4. Commit, dann Push: `GCM_INTERACTIVE=never git push origin main` (Anmeldung über den Git-Credential-Manager;
   Token nie ausgeben oder eintippen).
5. Prüfen, ob die neue Version wirklich online ist: über die Adresse mit dem Commit-Hash
   `https://raw.githubusercontent.com/niks-zu-holen/kartenpreis-check/<hash>/kartenpreis.user.js`.
   Die Adresse mit `main` hinkt ca. 5 Minuten hinterher.
6. Dem Nutzer melden, **immer mit Installationslink und Version**:
   https://raw.githubusercontent.com/niks-zu-holen/kartenpreis-check/main/kartenpreis.user.js

**Grenzen (vom Nutzer festgelegt, gelten immer):**
- **eBay:**
  - eBay-Last minimal halten: kein automatisiertes Abfragen, kein Scraping, keine Schleifen.
  - Sperren niemals umgehen (kein IP-Wechsel o. ä.). Nach einer Sperrseite mindestens 30 Minuten Pause.
  - Nutzerentscheidung vom 18.12.2026 · Nach einer selbstständig abgeschlossenen Prüfung mit geladener Seite normal weiterarbeiten. Bei echter Sperre sofort stoppen und dem Nutzer Bescheid geben.
  - Das Limit von 100 eBay-Abfragen pro Stunde nicht anheben oder entfernen.
- **Bedienung im Browser:**
  - Keine Captchas oder Bot-Prüfungen anklicken („Nur einen Moment…“), sondern die Seite schließen.
  - Keine Cookie-Banner akzeptieren.
  - Nichts kaufen, bieten oder Preisvorschläge senden.
- **PriceCharting, SportsCardsPro, 130point:** nur auf Antippen, keine automatische Hintergrund-Abfrage.
- **Nicht vorschlagen:**
  - Preisabgleich mit dem Yugimon-Shop
  - eBay.com-Tab-Ansatz
  - Cardleague-Link
  - Foto/OCR-Kurzbefehl
- **Nicht anfassen:** außerhalb von `Kartenpreis-Check/` nichts. Insbesondere nicht den Ordner
  `D:\Claude Frame TV Upgrade\3D-Druck\` und nicht das NAS.

**Unklare Entscheidungen** (z. B. „Angebot ohne Sprache = EN oder JP?“) nicht selbst entscheiden: beim Nutzer
nachfragen und im Logbuch unter „Offene Fragen an den Nutzer“ festhalten.

## Offene Fragen an den Nutzer

- Keine. Am 17.12.2026 hat der Nutzer auch künftige geprüfte Korrekturen zur direkten Veröffentlichung im bestehenden Projekt freigegeben. Neue Funktionen bleiben rückfragepflichtig.
- B-056 ist am 16.12. entschieden. Bei mehrdeutigem Topps-Spielernamen bleibt der Kaufwert aus, bis die Identität eindeutig ist.
- F-059 ist am 18.12. entschieden. Bei allen One-Piece-Slabs nur werten, wenn Angebot und Verkauf eine eindeutige und übereinstimmende Sprache haben. Bei RAW bleibt die bisherige Regel bestehen.

## Logbuch (neueste Einträge oben)

Jeder Eintrag in diesem Format:

```
### 2026-12-16 · Codex · Commit abc1234 · Befunde B-003, B-007
**Problem:** …
**Ursache:** … (Datei/Funktion)
**Änderung:** … (was genau, welche Regel)
**Tests:** test_verkauf 398/0 (+7 Fälle), Titel-Diff: 2 gewollte Änderungen (welche), Testseite … geprüft
**Risiko / offen:** …
**Zurücknehmen:** git revert abc1234
```

### 2026-12-20 · Codex · Übergabe an Claude · 1.4.64

Programmstand 3c527fc. Keine halb fertigen Änderungen. Die lokalen Zwischenstände 1.4.62 und 1.4.63 wurden nicht veröffentlicht. Der Kartenpreis-Check verwendet weiterhin „Name · Set #Nummer“. Die Grenze des externen Kartenfilters ist im folgenden Eintrag beschrieben.

### 2026-12-20 · Codex · Icognito F-084 bis F-086

**F-084 · e411f11** · Im internationalen Großtest blieben alle 56 Titel aus der Icognito-Reihe offen. Die bisherige Nummernsuche erwartete Ziffern. In `src/engine.js` prüft `unownNumber` Name, Zeichen und Setbeleg einschließlich der gedruckten Gesamtzahl. `soldFilter` trennt die Zeichen, `soldQueries` sucht nach Nummer und Set. `src/app.js` zeigt das Fragezeichen lesbar. Die Katalogkennung bleibt [exu-%3F](https://api.tcgdex.net/v2/en/cards/exu-%253F). Druckbeispiele mit [A/28](https://bulbapedia.bulbagarden.net/wiki/Unown_%28EX_Unseen_Forces_A%29) und [!/28](https://bulbapedia.bulbagarden.net/wiki/Unown_%28EX_Unseen_Forces_%21%29) geprüft. 1.651 rote Prüfungen, dann elf weitere bei fehlenden Angaben, fremden Sets und gemischten Angeboten. Danach 4.517/0, darunter 1.568 paarweise Vergleiche. Satzzeichen brauchen eine eindeutige Schreibweise. Bei Rücknahme zuerst F-086 und F-085 zurücknehmen, dann `git revert e411f11`.

**F-085 · a8f8e9a** · Die Mengenprüfung erkannte „Icognito X 30/105“ als 30 Stück. `parse` nimmt nur X im Namen direkt vor Nummer/Gesamt aus. `wrongUnownLetter` prüft bei nummerierten Karten zusätzlich, ob der angegebene Buchstabe zum Katalognamen passt. Tatsächliche Mengen, fehlende Nummern und widersprüchliche Buchstaben separat geprüft. Neun rote Prüfungen, danach 4.535/0. Ein falsch beschriftetes Foto bleibt unerkannt. Rücknahme mit `git revert a8f8e9a`.

**F-086 · dc0b3c3** · Der neue Schutz bei fehlender Nummer unterdrückte in der lokalen Zwischenversion die bestehende Auswahl von Icognito VSTAR in Silberne Sturmwinde. Bei eindeutigem Set und mehreren belegten Nummern behält `analyze` die Wahlmöglichkeit. Ohne Bestätigung kein Preisvergleich. Vier rote Gegenproben, danach 4.542/0. Die Katalogprüfung umfasst 66 Sets und alle 555 geprüften Nummernoptionen. Der Nutzer muss die gedruckte Nummer am Foto bestätigen. Rücknahme mit `git revert dc0b3c3` würde die Auswahl wieder sperren. Nach Rücknahmen mit höherer Versionsnummer neu bauen.

**Nachtest** · Alle drei Schritte ließen die 509 Archivtitel unverändert. Von 41.328 internationalen Titeln 41.276 richtig, 0 falsch, 52 offen. Alle 194 Icognito-Prüftitel richtig. Bei 8.805 japanischen Titeln 8.592 richtig, 0 falsch, 213 offen. TCGScout 31/31 Verkaufsvergleiche und 97/98 Referenztitel. Yamato bleibt offen. Die neun Plausibilitätshinweise sind unverändert. Alle Quoten gelten nur für die jeweiligen Prüftitel.

**App-Grenze** · Im lokalen Browser mit TCGScout-Testbrücke und simulierten Verkäufen wurden A, B, ! und ? getrennt. Unklare Zeichen ergaben keinen Kaufwert. Die Auswahl von #199 und die Rücknahme funktionierten. Das Überschriftenformat bleibt gleich. Der externe Leser `cardOf` übernimmt Buchstaben, sein Nummernmuster schließt ! und ? aus. Die Preisfelder im Skript sind korrekt, das Feld für den Kartenfilter der App bleibt für diese zwei Zeichen leer. Keine Änderung an der App und keine Prüfung auf dem Gerät.

### 2026-12-20 · Codex · Übergabe an Claude · 1.4.61

Programmstand b1b00a8. Die Nummernkorrektur und der Schutz bei fehlender Nummer gehören zusammen. Keine halb fertigen Änderungen. Der Browsertest deckt die Übergabe an die App mit simulierten Daten ab. Das Nachladen auf einem Gerät bleibt ungeprüft.

### 2026-12-20 · Codex · TCGScout-Nachtest F-082 und F-083

**F-082 · a9dc0b6** · Von den 183 offenen internationalen Prüftiteln trugen 72 eine Nummer mit a oder b. Bei Jirachi XY67 zählte XY67a, während Golduck 50a/147 selbst beim identischen Verkauf scheiterte. `matchPokemon`, `slashDens` und `soldFilter` erhalten den Buchstaben, prüfen den Nenner und verwerfen widersprüchliche Nummern. Zuerst 16 rote Gegenproben, dann zwei weitere mit Doppelnummern. Anschließend 2.774/0 und keine Änderung bei den 509 Archivtiteln. Die Unterstützung gilt für die im Index belegten Buchstaben a und b. Getrennt geschriebene Endbuchstaben sind mehrdeutig. Rücknahme nach F-083 mit `git revert a9dc0b6`.

**F-083 · 9fb7547** · In der unveröffentlichten 1.4.60 ließ der Filter bei Rayquaza GX ohne Nummer nur den Verkauf 160/168 durch. Die drei Verkäufe 177a/168 fehlten bei der Konfliktprüfung. Beide Browserbreiten zeigten deshalb einen Kaufwert. `soldFilter` lässt bei fehlender Angebotsnummer die Varianten bis zu `mixedNumbers` durch. Dort werden auch 50a und 50b ohne Nenner sowie Grundnummern zu beobachteten Buchstabendrucken unterschieden. Sieben von neun neuen Prüfungen waren zunächst rot. Anschließend 2.783/0, die 509 Archivtitel unverändert. Ohne Druckhinweis auf beiden Seiten kann die Unterscheidung weiter scheitern. Rücknahme mit `git revert 9fb7547` nur zusammen mit F-082, dann mit höherer Versionsnummer bauen.

**Browser** · Alle 58 lokalen Fälle bestanden mit 1.4.61. Bei Rayquaza stand auf beiden Breiten wieder „Nr. fehlt · kein Kaufwert“. Zusätzlich in der lokalen TCGScout-Testumgebung mit dem Einspielcode der App sechs Angebote gegen sieben simulierte Verkäufe geprüft. Jedes Angebot erhielt genau seinen eigenen Verkauf. Die Brücke las Glurak #001, Golduck #50a und #50b sowie Jirachi #XY67 und #XY67a getrennt. Bei Lugia ex 017/034 blieb die Katalogkennung leer, der Verkauf 029/030 wurde verworfen. Keine eBay-Abfragen und keine Änderung an der App. Das Nachladen auf einem Gerät wurde nicht beobachtet.

**Prüfstände 1.4.61** · Von 41.328 internationalen Titeln 41.217 richtig, 0 falsch, 111 offen. Der Einzelvergleich der alten 183 offenen Fälle bestätigte 72 neu erkannte Titel mit korrektem Set und Buchstaben. Japanische Kontrolle 8.592 von 8.805 richtig, 0 falsch, 213 offen. TCGScout `verkauf_test.js` 31/31, `zuordnung_test.js` 97/98 mit einem offenen Yamato, `plausibel_test.js` unverändert 172 Treffer mit denselben neun erklärbaren Hinweisen. Offline-Testdaten, keine allgemeine eBay-Quote.

### 2026-12-19 · Codex · Übergabe an Claude · 1.4.59 · F-075 bis F-081

Der Programmstand 7b9c7f8 ist auf main veröffentlicht. Beide Downloads der Commit-Adresse stimmen bytegenau mit dem lokalen Build überein. Alle 58 isolierten Browserprüfungen bestanden. Die App und das Überschriftenformat blieben unverändert. Das automatische Nachladen in der App wurde nicht beobachtet. Die folgenden Einträge enthalten die Einzelfälle, verbleibende Grenzen und Möglichkeiten zur Rücknahme.

### 2026-12-19 · Codex · TCGScout · F-075 bis F-081

**F-075 · 45a3fa3** · „Classic Collection“ überschattete bei Lugia ex 017/034 das Jahr 2023. `matchPokemon`, `soldQueries` und `soldFilter` trennen Classic-Decks ohne Katalogpreis von den Jubiläumsdrucken. Die Nummer /030 wird zusätzlich am Nachdruck geprüft. Zuerst 14 Fehler, danach zwei weitere rote Gegenproben. Anschließend 2.637/0. Im Vergleich der 509 Titel wechselte nur Lugia von 30th-c #029 zu offen mit zwei gezielten Suchen. Ein vollständig fehlender Druckhinweis bleibt riskant. Rücknahme mit `git revert 45a3fa3`.

**F-076 · 8898b0b** · Die Gesamtzahl wurde neben einem Kürzel als zweite Kartennummer gelesen. Die Set-Auswertung behält das Verhältnis, die Suche nach Einzelnummern überspringt den Nenner. Dieselbe Ursache erklärt Fälle 2 bis 4. Bei einer eindeutig nummerierten Black Star Promo mit Motivzusatz kann der Artname ausreichen. Gegenproben vorab rot, danach 2.688/0. Bei Spectra, Phyllali und Mega Schlapor entfielen unpassende Alternativen. Alle drei blieben offen. Bei Pikachu ex 764/742 fiel der Bonus für das angrenzende Kürzel weg, die Punktzahl sank von 106 auf 98 bei gleicher Karte. In 14 deutschen EX-Sets passten 1.481 von 1.481 numerischen Fällen. Die 28 Buchstaben und Zeichen aus EX Verborgene Mächte Icognito blieben offen. Rücknahme mit `git revert 8898b0b`.

**F-077 · 448749b** · „Pikachu 4/102 Celebrations“ bekam allein über den Namen eine fremde Karte. Bei bekanntem Widerspruch in allen passenden Ursprungssets bleibt die Identität offen. Zwei explizite Originalnummern müssen übereinstimmen. Fehlende Ursprungsdaten erlauben keinen vollständigen Abgleich. Vier rote Fälle, danach 2.696/0 und kein Titelunterschied. Rücknahme mit `git revert 448749b`.

**F-078 · 3f95964** · Glurak ohne Nummer blieb trotz eindeutigem deutschen Jubiläumstitel offen. Nur bei expliziter deutscher Sprache, passendem Einzelmotiv und ohne Konkurrenten im Hauptset kommt eine namensbasierte Zuordnung infrage. Unklare Zusätze bleiben ausgenommen. Fünf rote Fälle, danach 2.711/0 und kein Titelunterschied. Rücknahme mit `git revert 3f95964`.

**F-079 · a07fe42** · Der lateinische Wortvergleich übersah japanische Kartennamen. Vollständigen Originalnamen mit passender Setbezeichnung und Nummer/Gesamt prüfen. Namensfragmente reichen nicht. Sechs rote Fälle, danach 2.724/0 und kein Titelunterschied. Rücknahme mit `git revert a07fe42`.

**F-080 · 54730c1** · Bei japanischem TCG Classic passte 017/032 zuvor zufällig zur Größe von CP3. Bei eindeutigem Setnamen, Sprache und Nummer greift der vorhandene Weg für Sets ohne Kartenliste. Keine TCGdex-ID und kein Katalogpreis. Die Bezeichnung ist vom Titel abhängig. Vier rote Fälle, danach 2.732/0 und kein Titelunterschied. Rücknahme mit `git revert 54730c1`.

**F-081 · 17167c8** · Bei „30 Jahre Classic Collection 2021“ wurde der Jahrgang durch andere Treffer überstimmt. Widersprüche zwischen Jubiläum und Jahr sperren Angebot und Verkauf. Die bloßen Nummern 25 und 30 sind kein Jahrgang. Ohne Jahr kann ein Druck weiterhin mehrdeutig sein. Fünf rote Fälle, danach 2.740/0 und kein Titelunterschied. Rücknahme mit `git revert 17167c8`.

**Prüfstände** · Die Erkennung und die Vergleiche liegen in `tools/test_verkauf.js`. Alle Tests liefen ohne eBay-Abfragen. Die zusätzlichen konstruierten Fälle sind getrennt von den 509 unveränderten Archivtiteln. Die Detailüberschrift und das Format „Karte: Name · Set #Nummer“ sind unverändert. Nach einer Rücknahme die abhängigen Änderungen beachten und mit höherer Versionsnummer neu bauen.

- `alle_karten_test.js` · 41.328 internationale Titel, 41.145 richtig, 0 falsch, 183 offen. Vorher 15 falsch bei gleicher Anzahl offener Titel. Separate japanische Gegenprobe ab 2016 mit englischem Namen, numerischer Nummer und Setcode ergab 8.805 Titel, 8.592 richtig, 0 falsch, 213 offen.
- `zuordnung_test.js` · 97 von 98 richtig, 0 falsch. Yamato OP04-112 Manga Alt Art bleibt offen, da für diesen Druck kein eigener Manga-Preis belegt ist. `verkauf_test.js` · 31 von 31 richtig, vorher 28 von 31.
- `plausibel_test.js` · 172 zugeordnet, neun Hinweise nach Prüfung erklärbar. Wasser-Energie hat eine abweichende Schreibweise, Hop und Mew sind kurz, bei Slowpoke ist 10/CGC10 eine Notenangabe. Fünf Jubiläumskarten haben Originalnummern statt der internen Katalognummer. Lugia ex gehört nicht mehr zu den Auffälligkeiten.
- Die Quoten beziehen sich auf die festen Prüftitel und sagen nichts über die Vollständigkeit der eBay-Suchergebnisse aus.

### 2026-12-18 · Codex · Übergabe an Claude · Härtetest F-069 bis F-074

**Befunde und Änderungen**

- F-069 · Ein Errata-Verkauf zählte bei Pre-Errata mit. One Piece trennt die Textfassungen und unklare Angaben. Der allgemeine Cardmarket-Preis entfällt bei benannter Fassung. In Chrome getrennte Gruppen nachgeprüft. Ein früherer positiver Ace-Test mit Errata auf nur einer Seite wurde korrigiert und um einen passenden Verkauf ergänzt.
- F-070 · Topps wertete mehrere mit Plus verbundene Parallelen als Einzelangebot. Der neue Filter erkennt solche Gruppen. Das Dreierangebot blieb bei der eBay-Nachprüfung ohne Einzelvergleich.
- F-071 · ETB wurde pauschal als Box gelesen. Bei nummerierten, gestempelten Pokémon-Promos kann ETB die Herkunft bezeichnen. Versiegelte Produkte bleiben gesperrt.
- F-072 · Bei Relaxo belegte erst das Slab-Etikett den Center-Druck. Für 19 SVP-Nummern mit zwei Drucken und englischer oder fehlender Sprachangabe greift bei unklarem Titel die bestehende Fotoauswahl. Auch Verkäufe brauchen einen Druckbeleg. Den bisherigen Test mit zwei unklaren Relaxo-Titeln entsprechend korrigiert. Auswahl und Zurücksetzen auf eBay bestätigt.
- F-073 · „Iron Bundle“ löste den Paketfilter aus. Nur der Name ist ausgenommen. Ein weiteres Bundle bleibt ein Ausschlussgrund.
- F-074 · Lokaler Austausch des Preisbereichs entfernte das Etikett. Bis zu drei Wiederherstellungen behalten bei gleichen Daten die Abfrage bei. Bei neuen Daten wird neu geprüft. Auf eBay war das Preisfeld nach Neuladen sichtbar. Der ursprüngliche Auslöser bleibt ungesichert.

**Tests und Titelvergleich** · 1.4.54 war ein lokaler Zwischenstand. 1.4.55 enthält F-069 bis F-073, 1.4.56 zusätzlich F-074. Die oben genannten Tests bestanden. Der neue Härtetest ergab auf 1.4.53 noch 1.332 Abweichungen in 3.956 künstlichen Grenzfällen. Das ist keine eBay-Fehlerquote. Bei F-072 änderten sich sieben von 509 Titelergebnissen wie beabsichtigt. Evoli 173, Relaxo 051 und Pikachu 027 warten auf die Stempelwahl. Vier explizite Relaxo-Titel suchen gezielt nach Pokémon Center. Sonst keine Titeldifferenzen. Lokale Chrome-Prüfung bei 390 und 1.280 px ohne Konsolenfehler, zusätzlich je zwei Titelwechsel und Wechsel zwischen Liste und Artikel.

**Risiko und offene Punkte** · Fehlende Textfassungen auf beiden Seiten, unbekannte Stempel und unzutreffende Titel können weiterhin falsche Zuordnungen verursachen. Einzelne Verkaufstitel und stark streuende Vergleichsgruppen sind begrenzt aussagekräftig. Kein Gerätetest auf iOS. Details lokal in `codex-test/HAERTETEST-2026-12-18.md`.

**Zurücknehmen** · Je Ursache `git revert <Hash>`, F-069 `4219805`, F-070 `0d4aba5`, F-071 `b923559`, F-072 `d48bd54`, F-073 `7ec47d1`, F-074 `367d432`. Der gemeinsame Bau von 1.4.55 liegt in `120877e`. Nach Rücknahme Versionsnummer erhöhen, neu bauen und prüfen.

### 2026-12-18 · Codex · Version 1.4.53 · F-060 bis F-068

**Problem und Ursache** · Bei Pokémon blieb eine niederländisch beschriftete Kartennummer ungenutzt. Ohne Nummer konnte die Mehrheit fremder Verkäufe den Vergleich bestimmen. Bei Topps gerieten Rennserie, Team und Motiv in die Nummer oder den Namen. IT-1 wurde als Sprache gelesen. Bei One Piece genügte eine Preisreihenfolge für eine unklare Promo.

**Änderung und Rücknahme** · Je Ursache einzeln mit `git revert` zurücknehmbar, dann mit höherer Versionsnummer neu bauen.

- F-060 0ddcd9d trennt College Basketball und US Voyage von regulären Drucken. F-066 9c64111 zeigt bei mehrdeutigen RAW-Promos nur die Spanne über alle Drucke.
- F-061 f8a6fbf ergänzt lokalisierte Nummernfelder. F-062 cb17f19 unterbindet die Mehrheitswahl bei verschiedenen Pokémon-Nummern. F-067 51ce5dc benennt widersprüchliche Ballmuster.
- F-063 56a98af ordnet die Note der direkt vorangestellten Prüffirma zu. F-064 8e2845b schließt unklare Paare wie „PSA 10 / 9“ aus.
- F-065 bb38efd trennt Fahrer, Team, Jahr, Motiv und Nummer bei Topps Formel 1. F-068 3bc2a99 nimmt Nummern mit Bindestrich aus der Sprachprüfung. Build efb2fbd. 1.4.50 bis 1.4.52 nur lokal.

**Tests** · Zahlen oben. In Chrome auf eBay.de mit 1.4.50 bei Rayquaza jetzt drei Verkäufe der Nummer 240 mit Ø 262,03 € statt fünf der Nummer 177a mit Ø 180 €. Unter 1.4.53 in der Topps-Liste AGS 9,5 und kein Einzelwert beim Mehrfachangebot. Inside Trax zeigt den Fahrer und #IT1 in der weiteren Suche, keine passenden Verkäufe. Die Browserprüfung endete selbstständig.

**Offen** · Bei zwei Law-Angeboten mit gleicher Nummer und ausdrücklicher Alt-Art-Angabe zeigten die Fotos unterschiedliche Motive. Keine Korrektur allein anhand der Artikelnummer. Der Check liest keine Fotos. Ein Aufdruck auf dem Bild allein oder ein abweichendes Jahr bleibt manuell zu prüfen.

### 2026-12-18 · Codex · Versionen 1.4.46 und 1.4.49 · F-053 bis F-059

**Problem und Ursache** · Bei Luffy war ein japanischer Verkauf ohne Sprache im Titel als englisch gezählt worden. Signaturen, Fan-Karten und seltenere Topps-Drucke konnten reguläre Preise erhalten. Widersprüche aus dem Artikel fehlten in der Liste.

**Änderung und Rücknahme** · F-053 9343610 trennt Signaturhinweise, Build f7c466f. F-054 02d0a0c berücksichtigt bei Pokémon widersprechende Merkmale auch nach Rückkehr in die Liste. F-055 a2899f3 erkennt Customer Card. F-056 679de6c trennt Pixel und F-057 0e533bd National Chicago. F-058 cda9a65 erkennt die Note bei wiederholter Prüffirma. F-059 b32f4fc verlangt die eindeutige Sprache für One-Piece-Slabs auch bei Ersatznoten und gespeicherten Vergleichen. Build 2a08d5a. Bei Bedarf einzelne Ursache mit `git revert` zurücknehmen und neu bauen.

**Tests und Risiko** · Bei F-059 wechselten 13 Titel ohne Sprachbeleg in den Zustand „Kartensprache fehlt“, neun bisher angenommene Katalogtreffer entfielen. In Chrome bei Luffy live ein belegter englischer Verkauf zu 4.099 € statt Ø 3.030 € aus fünf Treffern. Sehr geringe Datenbasis. Bei Glurak BGS 8,5 ein regulärer Vergleich. Beim widersprüchlichen Glurak entfiel der Kaufwert nach dem Öffnen auch in der Suche.

### 2026-12-18 · Codex · Übergabe an Claude · F-044 bis F-052

**Stand** · Die Bildauswahl für alle drei Marken ist veröffentlicht. Beide Downloads der Version 1.4.45 wurden auch über main bytegenau bestätigt. Der Chrome-Test steht bei 88 verschiedenen Angeboten. Zweimal Glurak-ex 183/165 mit passendem Foto und 36,12 € CM, einmal Glurak-ex 199/165 als BGS 8,5 erkannt. Verkaufsprüfung beim Slab noch offen. Das 3er-Set erhielt keinen Einzelpreis. Noch 15 RAW und zwölf Slabs bei Pokémon, 17 RAW und 19 Slabs bei One Piece, 22 RAW und sieben Slabs bei Topps. Das lokale Prüfprotokoll enthält die Belege. Neue Katalogprüfung mit `node tools/test_kartennummern.js`.

### 2026-12-18 · Codex · Version 1.4.45 · F-052

**Chrome auf eBay** · In 1.4.44 bei Topps Wonderkids Japan Edition PSA 10 drei Verkäufe der Japan Edition #3 zu 281,26 €, 267,19 € und 267,19 €, vier reguläre Versionen verworfen. Das große Foto des Angebots und die Vorschau des ersten Verkaufs zeigen dasselbe Motiv und #3. Beim regulären Druck weiterhin 237 € aus fünf Verkäufen. Bei einer weiteren Topps-Now-Karte enthielt die Liste einen Titel der Vorsaison, der nur als Preisvorschlag aus der Rechnung fiel. Um 00:57 MEZ kurze Browserprüfung, danach selbstständig wieder Trefferliste.

**Ursache und Änderung** · F-052 in bed6c2b. In `toppsParts` war die getrennt geschriebene Saison „2024 25“ ein Einzeljahr mit zwei möglichen Saisons. `spacedSeason` erkennt beim Fußball zwei aufeinanderfolgende Jahre und bei eigenständiger Kartennummer mit # auch die Kurzform. Lose Nummern ohne eigenen Nummernbeleg und Seriennummern wie 25/50 bleiben erhalten.

**Tests** · 1.935 richtig, 4.008 Variantenpaare und 563 Gegenproben, kein Titeldiff. Zehn lokale Chrome-Prüfungen mit Userscript und Erweiterung, darunter ein ausdrücklich gezählter Verkauf der Vorsaison als Gegenprobe. 1.4.44 über main und Commit, 1.4.45 über die Commit-Adresse bytegenau bestätigt.

**Risiko / offen** · Bei fehlenden Saison- und Nummernhinweisen ist das einzelne Kalenderjahr weiterhin mehrdeutig. Die Korrektur der Saison wurde mit nachgebauten Verkäufen geprüft.

**Zurücknehmen** · `git revert bed6c2b` und höher als 1.4.45 neu bauen.

### 2026-12-18 · Codex · Version 1.4.44 · F-050 und F-051

**Problem und Ursache** · Bei Pokémon mit mehreren Nummern in einem Set blieben ohne Titelnummer nur ein gemischter Wert ohne Ankauf oder ein fehlender Treffer. Der erste lokale Auswahlversuch vermischte Formen wie M Charizard EX und Charizard EX. „GO“ wurde als zu kurz verworfen. Arceus ist auch der Name eines Sets.

**Änderung** · F-050 in 38bf77a. `pokemonChoices` in `src/engine.js` prüft Katalognummer, Namen, Form und Set. `pickOffer` in `src/app.js` lässt den Nutzer auf eBay bei mehreren passenden Nummern anhand des Fotos auswählen. Auswahl wie bei der Auflage lokal bis fünf Tage an dasselbe Angebot gebunden und änderbar. F-051 in 5906ed8. `setHintFor` berücksichtigt den vollständigen Namen Pokémon GO mit bekannter westlicher Sprache und einen eindeutigen mehrteiligen Setnamen neben einem Artennamen. Widersprechende japanische Setcodes verhindern die Auswahl. Die internen Builds 1.4.42 und 1.4.43 wurden durch 1.4.44 ersetzt.

**Tests** · 1.925 richtig, 4.008 Variantenpaare und 563 Gegenproben, kein Titeldiff. `node tools/test_kartennummern.js` prüft 229 Fälle aus 66 Sets mit 555 auswählbaren Nummern und 555 Gegenproben mit ausdrücklich genannter Nummer. Im lokalen Chrome 56 Browserfälle, 52 Auswahlprüfungen und acht Prüfungen zu Speicherung, Tabwechsel und RAW. Keine Fehler. Bei 151 Glurak nach Wahl jeweils nur der betreffende Verkauf, kein Kaufwert vor Wahl. Das sind simulierte Daten.

**Risiko / offen** · Die Stichprobe deckt einen Ausschnitt des Katalogs ab. Bei fehlender Sprache, unklarer Form oder lückenhaften Katalogdaten kann die Auswahl entfallen. Kein automatischer Bildabgleich.

**Zurücknehmen** · `git revert 5906ed8`, danach gegebenenfalls `git revert 38bf77a` und mit einer höheren Nummer als 1.4.44 neu bauen.

### 2026-12-17/18 · Codex · Versionen 1.4.38 bis 1.4.41 · F-044 bis F-049

**Freigabe** · Der Nutzer hat die Bildauswahl und ihre Veröffentlichung ausdrücklich bestätigt. Eindeutige Angebote sollen direkt ausgewertet werden.

| Befund | Status | Problem, Ursache und Änderung |
|---|---|---|
| F-044 | ✅ 1fc27c0 | Ohne Druckjahr zählte ein als SR bezeichneter Verkauf bei SEC. Der Verkaufsfilter in `src/engine.js` trennt ausdrücklich unterschiedliche Seltenheiten. |
| F-045 | ✅ 0cb83a8 | Beim Tabwechsel ohne Fokusereignis blieb eine in den Artikeldetails bestätigte Note aus. `refreshGrades` in `src/app.js` prüft die lokale Änderungsmarke auch ohne Fokusereignis. Keine zusätzliche eBay-Anfrage. |
| F-046 | ✅ c273d55 | Fehlendes Motiv konnte zum Normalpreis führen. `pickOffer` und `choosePrint` sperren bei mehreren möglichen One-Piece-Motiven und bei fehlender Auflage japanischer E-Serie-Slabs den Kaufwert bis zur Bildwahl. Topps nutzt belegte Unterschiede bei fehlender Produktlinie, Nummer, Saison oder Angabe der Parallele. Mehrdeutige Namen bleiben gesperrt. |
| F-047 | ✅ 75ff0d1 | Die Liste zeigte eine Titel-Note trotz eindeutig unbewertetem Artikel. Der gespeicherte Zustand hat bei derselben ID und passendem Titel Vorrang. |
| F-048 | ✅ 2ae27e2 | Die Japan Edition teilte fünf Verkäufe und damit 237,02 € mit dem regulären Wonderkids-Druck. `toppsParts` erfasst die Ausgabe separat von Name und Sprache. Der Filter trennt beide Richtungen. |
| F-049 | ✅ 2dd41a5 | Bei 2 gegen 1 verschwand die seltene Topps-Nummer. /50 und /99 derselben Farbe wurden gemischt. `soldStats` prüft die passenden eBay-Verkäufe vor Mehrheits- und Preisfilter. Preisvorschläge und abweichende Now-Ereignisse sind ausgenommen. |

**Live in Chrome** · Zoro OP06-118 aus 2024 nach Neuladen 62,35 € statt 68,24 €. Der Verkauf aus dem PRB-Folgeband zu 109,47 € entfiel. Dasselbe Ergebnis nach der Wahl Normal bei SEC ohne Jahr. Zwei separate RAW-Angebote mit gleichem Titel ließen sich einzeln auf Parallel umstellen, dann je 68,74 € statt 3,54 €. Beim japanischen PSA-10-Slab mit Alternate Art auf dem Etikett verschwand der Normalpreis von 47,36 €. Neuer Slab-Preis offen. Beim als PSA 10 betitelten Mew nach Öffnen des unbewerteten Artikels auch in der Suche RAW 1,86 €. Am 18.12. um 00:22 MEZ kurze Prüfseite, automatisch wieder Trefferliste. Keine Interaktion mit der Prüfung. Weitere eBay-Aufrufe frühestens 00:52 MEZ.

**Tests und Veröffentlichung** · 1.4.39 mit 1.867, 1.4.40 mit 1.878, 1.4.41 mit 1.885 richtig, jeweils 4.008 Paare und 563 Gegenproben fehlerfrei. 509 Titel ohne ungewollte Änderung, zum Tageswechsel nur Preisänderungen. Bei 1.4.40 zusätzlich 56 lokale Browserfälle, 30 Auswahlfälle und acht Prüfungen zu Speicherung, Tabwechsel und RAW. Bei 1.4.41 alle 38 Auswahlfälle einschließlich Zurücksetzen und klarer Titel. Beide Downloads der Builds f208f98, 312341e, 60f6e41 und 580a412 über Commit und main geprüft.

**Risiko / offen** · Cardmarket liefert für One Piece hier keine verlässlichen Motivnamen. Die Preisreihenfolge ist eine Schätzung, Sonderdrucke können fehlen. Die Topps-Auswahl gilt für die aktuelle Auswertung. Das Bild beurteilt der Nutzer. Fehlende Angaben auch in den Vergleichstiteln, nur am Bild erkennbare Stempel und abweichende Druckjahre bleiben Risiken.

**Zurücknehmen** · Einzeln mit `git revert <Hash>` aus der Tabelle, bei Abhängigkeiten neueste Änderung zuerst. Anschließend stets mit höherer Versionsnummer neu bauen.

### 2026-12-17 · Codex · Versionen 1.4.34 bis 1.4.37 · F-029 bis F-043

**Stand** · Builds 09b051d, c7cfcdf, 25c7fd4 und 793d1a2 über die Commit-Adressen mit HTTP 200 und Git-Blob-Vergleich für beide Dateien geprüft. Auch beide main-Downloads für 1.4.37 stimmten am 17.12. um 09:40 MEZ überein.

**Chrome und eBay** · Nach manueller Freigabe weitere 38 unterschiedliche Angebote mit Fotos oder Vorschaubildern gesichtet. Eins der 46 insgesamt bleibt unklar. Verkaufslisten nur teilweise geprüft. Erneute Abweisungen bei eBay.com um 08:51 und eBay.de um 08:52 und 08:56 gemeldet. Nach Freigabe durch den Nutzer konnte die Stichprobe fortgesetzt werden. Um 09:40 MEZ bei der Zoro-Nachkontrolle erneut eine Prüfseite, abgebrochen. Keine Umgehung. Das lokale Prüfprotokoll enthält die Einzelbelege.

- Pokémon · Bei Garados SoulSilver 023 enthielten die fünf gespeicherten Vergleiche weder Bandit Ring noch CP6. Bei Evoli hat v1.4.36 in der Liste die falschen 0,12 € bei Together, Weihnachtskalender und Crimp entfernt. Zwei passende Schneeflocken-Verkäufe ergaben 5,75 €, 21 fremde Versionen ausgeschlossen.
- Topps · Bei Ohtani zeigte v1.4.33 für #1 und #91CB-1 je 19,68 €. Nach Neuladen in v1.4.35 je ein Verkauf zu 26,47 € und 12,89 €. Geometric #91CB-1 hatte 76,71 € aus drei Perspectives-Verkäufen. Danach verblieb ein eigener Verkauf zu 22,03 €. Einzelverkäufe mit geringer Aussagekraft.
- One Piece · Der Zoro-Verkauf mit abweichender Seltenheitsangabe zeigte auf dem PSA-Label PRB02 EN von 2025, im Set-Merkmal The Best Vol. 2. Der Verkauf war beim Original von 2024 mitgezählt. Beim Gegenvergleich verdrängte ein doppelt gezählter Verkauf ohne Bandnummer den passenden PRB02-Verkauf. Die BGS-Note einer weiteren Karte war nur im Artikelzustand ersichtlich.

| Befund | Status | Ursache und Korrektur in `src/engine.js` und `src/app.js` |
|---|---|---|
| F-029 | ✅ behoben in c32b952 | `toppsNumber` und `toppsCode` erhalten den numerischen Anfang von #91CB-1. Keine Mischung mit #1 oder #91CB-2. |
| F-030 | ✅ behoben in 19b45fc | `toppsParts` erkennt Big Ticket Player(s) als Insert. „Big“ gehörte vorher zum Spielernamen. |
| F-031 | ✅ behoben in 55e001b | `fourthPrint` trennt ausdrücklich bezeichnete vierte Drucke des Grundsets in Verkaufstiteln und sperrt den pauschalen Cardmarket-Wert. Bildhinweise allein reichen weiterhin nicht. |
| F-032 | ✅ behoben in b0ae9f4 | `toppsParts` erkennt Wrecking Crew und ordnet Dodgers und Angels dem Team zu. |
| F-033 | ✅ behoben in 3ed7c2f | `secondPlayer` schließt mit „&“ verbundene vollständige Spielernamen beim Einzelvergleich aus. Vorher entschied teils erst die Ausreißerprüfung. |
| F-034 | ✅ behoben in 11a04e8 | `toppsEventNumbers` trennt den Namen der Serie 50/50, HR/SB, Kartennummer und Auflage. |
| F-035 | ✅ behoben in 673e796 | `parse` erkennt KO nach One-Piece-Set- oder Kartencodes als Koreanisch. KO als Spieleffekt bleibt ausgenommen. |
| F-036 | ✅ behoben in 5f32601 | `TOPPS_PRODUCTS` und `soldFilter` trennen Update und Chrome Update von der Hauptserie, auch bei gleicher Nummer. Suchtest für Jokic enthält deshalb jetzt „chrome update“. |
| F-037 | ✅ behoben in 11c84b1 | `toppsParts` trennt Perspectives vom Namen. Fremde Inserts ohne Nummer fielen vorher durch die Prüfung. |
| F-038 | ✅ behoben in 7484d78 | `eventStamp` und `differentPrint` trennen Schneeflocke, Pokémon Together und Standard bei derselben Nummer. Der normale Preis war bei Evoli für beide Stempel erschienen. |
| F-039 | ✅ behoben in 6292368 | `physicalDefect` sperrt individuelle Crimps und Fehlschnitte in Angebot und Verkäufen aller drei Marken. `app.js` erklärt den ausbleibenden Kaufwert. |
| F-040 | ✅ behoben in ac1e0f7 | `parse` erkennt die Bandnummer von The Best. `soldFilter` lässt einen nicht genannten Band nicht mehr für PRB02 gelten. |
| F-041 | ✅ behoben in 8ddd769 | Bei gleichsprachigen One-Piece-Slabs mit ausdrücklich genannten Jahren konnte der Folgejahrgang mitzählen. Die Jahrestoleranz entfällt bei derselben erkannten Sprache. |
| F-042 | ✅ behoben in dd7a863 | `soldValue` nutzt `addSale`. Ein Verkauf mit gleicher eBay-Nummer am selben Tag zählt auch bei abweichenden Umrechnungen nur einmal. Ein angenommener Preisvorschlag schließt den Verkauf aus. |
| F-043 | ✅ behoben in e9652d4 | `itemPage`, `evaluate` und `refreshGrades` in `src/app.js` erhalten die bestätigte Note bei Rückkehr in die Liste. Gleiche Artikelnummer, normalisierter Titel und höchstens fünf Tage alte Angaben erforderlich. |

**Belege zur Abgrenzung** · [Topps Chrome 2026](https://setchecklists.com/2026-topps-chrome-baseball/), [Big Ticket Players](https://www.tcdb.com/Checklist.cfm/sid/661316/2026-Topps-Chrome-Big-Ticket-Players), [Topps 50/50](https://www.checklistinsider.com/2024-topps-50-50-shohei-ohtani-baseball), [Machop #52](https://t206cards.com/checklists/pokemon-base-set/machop), [Evoli 133 mit unterschiedlichen Stempeln](https://heycoolbinder.com/card/sv3pt5-133-eevee).

**Tests** · 1.854/1.854 Filter- und Erkennungsfälle (+176 seit v1.4.33), 4.008/4.008 Variantenpaare, 563/563 Gegenproben. Bei den 509 Referenztiteln keine Abweichung. Lokale Tests in Chrome bei 375 und 1.280 Pixeln mit simulierten Verkäufen. 38 Fälle in v1.4.34, 42 in v1.4.35, 48 in v1.4.36 und 54 in v1.4.37. Die Testseite simuliert auch die leere US-Antwort. Die drei Zoro- und Dublettenproben sowie der Tabwechsel reproduzierten in v1.4.36 den Fehler. In v1.4.37 blieb die BGS-Note in zwei zusätzlichen Tabwechseltests auch nach dem Neuladen nur beim richtigen Angebot.

**Risiko und offen** · Fehlt der Stempel oder Druck im Text, kann weiterhin der Preis der normalen Karte erscheinen. Beispiele sind Machollo und Evoli. Bei nicht erwähntem Grading kann die Liste bis zum ersten Öffnen RAW zeigen. Die Jahresprüfung kann auch bei fehlerhaften Jahresangaben echte Treffer ausschließen. Bei Mehrfachangeboten zählt jede Artikelnummer höchstens einmal am selben Tag. Das kann einzelne Verkäufe unterschätzen. Mew 011/025 und Ohtani mit abweichendem Jahr offen. Die letzte Version ist online, ihre eBay-Nachkontrolle steht aus.

**Zurücknehmen** · Den jeweiligen Ursachen-Commit aus der Tabelle mit `git revert <Hash>` zurücknehmen. Bei mehreren Änderungen mit der jüngsten beginnen, anschließend neu testen und mit höherer Versionsnummer bauen.

### 2026-12-17 · Codex · Versionen 1.4.32 und 1.4.33 · Übergabe an Claude

**Stand** · Die Builds cb3762a und aaa0841 wurden auf main veröffentlicht. Beide Downloads pro Build über die jeweilige Commit-Adresse mit HTTP 200 und Git-Blob-Hash geprüft. Seit der Kontrolle um 04:56 MEZ stimmen auch beide main-Downloads mit 1.4.33 überein.

**Live in Chrome mit v1.4.31** · Nach der vom Nutzer aufgehobenen Pause 8 One-Piece-Angebote gesichtet, 4 RAW und 4 Slabs. Sieben Fotos einschließlich Vorschaubilder angesehen, zwei Verkaufslisten kontrolliert. Nami Heroines bekam bei einer frischen Abfrage keinen Wert aus 22 anderen Versionen. Bei Nami Manga PRB01 ergaben vier gespeicherte Preise rechnerisch 2.262,21 €. BGS 10, chinesische Sprache und Proxy-Markierung wurden erkannt. Um 04:37 MEZ kam bei Boa Hancock OP07-051 SP PSA 10 erneut eine Prüfseite. Abgebrochen, keine Entsperrung. Noch keine Live-Kontrolle der neuen Versionen.

**Getrennte Gegenproben** · 265 unterschiedliche archivierte eBay-Titel aus test/titel.txt vom 13. und 14.12. Davon 129 Pokémon, 66 One Piece und 70 Topps. 219 Titel mit Suchanfrage und positivem Selbstvergleich wurden jeweils mit „Proxy“ ergänzt. Bei den 25 RAW-Titeln darunter wurde zusätzlich eine getrennte Gegenprobe mit angehängtem „PSA 10“ ausgeführt. In 1.4.32 blieben drei falsche RAW-Treffer. In 1.4.33 wurden alle 244 veränderten Vergleichstitel abgelehnt. Kein Ersatz für die Live-Bildprüfung.

| Befund | Commit | Ursache und Änderung im Filter in src/engine.js bzw. in der App |
|---|---|---|
| F-020 | 43e3fa4 | Der allgemeine Reverse-Preis galt auch für verschiedene Ballmuster. Eigene Verkaufsvergleiche nach Muster, kein pauschaler RAW-Richtwert beim Slab. Trainername bleibt erhalten. [Ballmuster](https://samuraiswordtokyo.com/blogs/news/holographic-japanese-pokemon-cards-guide) |
| F-021 | bcaff75 | Bei Kobalium wurde aus mehreren fremden Noten eine AOG 10 abgeleitet. Unklare Note bis zur Klärung durch Artikelmerkmale sperren. |
| F-022 | 8cc5600 | Sabo „3rd ANV“ erhielt den Basispreis. Jubiläum und ausdrücklich verschiedene Jahrgänge auch bei Kurzformen prüfen. |
| F-023 | c0a428c | Shanks „PSA Exclusive“ erhielt 0,08 € aus dem Basisdruck. Kein normaler RAW-Preis. Slab-Verkäufe nach Druck trennen. [Magazinpromo](https://www.pricecharting.com/game/one-piece-promo/shanks-magazine-op09-001) |
| F-024 | cbdf18d | Fehlende Topps-Muster und Inserts ließen fremde Vergleiche zu. Nucleus, Fireworks, Gamers, Helix, Radiating Rookies, Renaissance und Ageless Alchemy in Suche und Filter trennen. [Topps Cosmic Chrome](https://ripped.topps.com/2025-26-topps-cosmic-chrome-basketball-collector-card-guide/) |
| F-025 | 119b716 | Topps-Codes ohne Raute gingen verloren. H-5 sowie großgeschriebene Autogrammcodes wie CAC-ANT und BA-JI als Nummern behandeln. |
| F-026 | 4008df4 | Während der Wartezeit konnte ein Tab eine neue Pause oder das Stundenlimit überschreiben. In src/app.js vor dem Abruf erneut prüfen. In Chrome erschien zusätzlich ein Safari-Hinweis. |
| F-027 | 7da58c0 | Gegenprobe mit zusätzlicher Note nach „Auto PSA-ND SV Elversberg“. Die Buchstabenfolge verdeckte PSA 10 und ließ so einen Slab als RAW zu. Autogrammcode vor der Notenerkennung ausklammern. |
| F-028 | f95f6f5 | „Contender“ oder „möglich“ unterdrückte in Gegenproben jede zusätzliche Note. Bei mehreren Noten warten, bis der Zustand geklärt ist. Explizites „RAW – TAG 10 / PSA 10 Kandidat“ bleibt RAW. |

**Tests** · 1.678/1.678 Verkaufsfilter und Erkennung, 4.008/4.008 zusätzliche Variantenpaare, 563/563 Gegenproben. Neun gewollte Unterschiede in 509 Titeln gegenüber 1.4.31. Kobalium verliert die unbelegte Note und Suche, Shanks den Normalpreis. Dadurch ist eine One-Piece-Zuordnung zusätzlich offen. Sabo zeigt eine Nachdruckspanne. Die sechs Topps-Suchen von Haaland, Wembanyama, Beckenbauer, Moore, Ronaldinho und Maradona enthalten jetzt ihre Muster bzw. Inserts. Bei F-028 blieb der ausdrücklich als RAW bezeichnete Glurak im Titelvergleich unverändert.

**Lokaler Chrome-Test** · v1.4.32 mit 20, v1.4.33 mit 24 Durchläufen auf test/itm/versionen.html, jeweils Userscript bei 375 px und Erweiterung mit simulierter Schnittstelle bei 1280 px. Keine Konsolenfehler oder Überläufe. In test/sperre.html?zweittab=pause bzw. ?zweittab=limit je eine simulierte Abfrage vor der Korrektur, danach in beiden Builds jeweils null. Keine externen Browserabfragen und kein physischer iPhone-Test.

**Risiko und Fortsetzung** · 172 neue Sichtungen sowie ausstehende Einzelkontrollen der ersten acht Angebote. Erst nach Ende der Pause mit der im Browser angezeigten Version fortsetzen. Originalbilder zu Zoro und Ohtani bleiben offen. Unvollständige Titel können passende Verkäufe ausschließen. Die Warteprüfung in F-026 bietet keine atomare Sperre für zwei exakt gleichzeitige Abrufe. Lokales Protokoll in codex-test/PRAXISTEST-180.md. Für einen Rückbau die betroffenen Einzelcommits in umgekehrter Reihenfolge mit git revert zurücknehmen und mit höherer Versionsnummer bauen.

### 2026-12-17 · Codex · Version 1.4.31 · Übergabe an Claude

**Stand** · Programmstand `ebb7ec2` auf main. Beide Downloads über Commit und Installationslinks mit HTTP 200 und identischen Git-Blob-Hashes geprüft. Die Erweiterung zeigte auf eBay v1.4.31 an.

**Stichprobe mit 1.4.30** · Sechs manuelle Suchen auf eBay.de in Chrome. Die folgenden Zahlen beschreiben, was die Erweiterung beim Test anzeigte. Sie sind keine bestätigten Marktwerte.

| Stichprobe | Beobachtung |
|---|---|
| Pikachu 025/165 | RAW Common und Pokéball mit unterschiedlichen Cardmarket-Preisen. Master Ball PSA 10 mit vier gezählten Verkäufen, andere Muster ausgeschlossen. Pokéball BGS 9 ohne passende Verkäufe, nur RAW-Orientierung. |
| Glurak 4/102 | Jubiläum und Basis-Set mit verschiedenen Zuordnungen. Bei PSA 5 auf Deutsch nur fremdsprachige Vergleiche. Abweichung zwischen Liste und Detail bei „Grade 9“ (F-015). |
| Nami OP01-016 | Normal, Proxy, PRB01 Manga PSA 10, Heroines PSA 10, EB05 und Starterdecks verglichen. Vier PRB01-Manga-Titel plausibel. Abweichungen bei ST21, ST31 und Heroines (F-016 bis F-018). |
| Zoro OP06-118 | Normal und Parallel in EN und JP getrennt. Custom ohne Originalpreis. PSA 9 zum zweiten Jubiläum mit einem passenden Verkauf. Bei PSA 10 wurden 32 andere Varianten ausgefiltert. Ein Titel der fünf gewerteten Verkäufe bleibt offen. |
| Messi Stadium Club Chrome | Refractor mit uneinheitlichen Preisen ohne Kaufwert. RayWave in allen fünf gewerteten Titeln erkennbar. |
| Ohtani Topps Chrome | Zwei PSA-10-Angebote mit jeweils einem ungeeigneten Verkauf und dadurch einem falschen Maximalpreis (F-013 und F-014). |

**Behobene Ursachen in `src/engine.js`** · Die Testfälle in `tools/test_verkauf.js` schlugen vor der jeweiligen Änderung fehl. Die Kennung in der zweiten Spalte ist jeweils der Commit zum Zurücknehmen mit `git revert`.

| Befund | Commit | Problem und Änderung |
|---|---|---|
| F-013 | `12976a6` | Chrome Refractor 2022 erhielt 276,43 € aus Platinum Anniversary 2023. Die Saisonlogik ließ benachbarte Jahre zu und die Serie fehlte. Platinum Anniversary und Gypsy Queen haben jetzt eigene Produktlinien. Die bisherige Saisonlogik bleibt bestehen. |
| F-014 | `021ef00` | Für Neon Nights NN-4 zählte ein Sensational-Samurai-Verkauf zu 2.787,59 €. „Samurai Japan Shohei“ war der Suchname. Produktname, Kartensprache, Spieler, Insert und vollständiger Code ohne Raute werden getrennt ausgewertet. |
| F-015 | `6e7edd5` | Glurak „Grade 9“ erschien als RAW, obwohl die Artikelseite PGS 9 bestätigte. Eine eindeutige Note ohne Firma blockiert den RAW-Vergleich. Auch One Piece und Topps geprüft. |
| F-016 | `6165b77` | Beide Starterdecks erhielten den Preis des Originals von 1,74 €. Zusätzliche ST-Codes werden zwischen Angebot und Verkauf verglichen. Der ST-Code einer eigenen Kartennummer bleibt zulässig. |
| F-017 | `8ff5c30` | Bei Heroines 2026 ergaben zwei bloße SP-Titel rund 480 €. Ihr Druck war unbewiesen. Ausgabe und gegebenenfalls Jahr prüfen. [Heroines Vol. 2](https://portaltcg.co.uk/blogs/news/one-piece-heroines-edition-vol-2-release-date-card-list) entspricht EB05. |
| F-018 | `8d67ae3` | In der Gegenprobe enthielt der Slab ohne passende Verkäufe noch einen fremden RAW-Richtwert. Der entfällt bei ungesicherten Starterdeck- und Heroines-Nachdrucken. |
| F-019 | `c6bd6be` | Im Gegentest zur neuen Nummernregel verdeckte PSA-10 einen nachfolgenden Insert-Code. Nummer und Kürzel benutzen nun denselben Parser. |

**Tests und Grenzen** · 1.570/1.570 in `tools/test_verkauf.js`, 4.008/4.008 in `tools/test_varianten.js`, 563/563 in `codex-test/pruefe.js`. Die 502 bisherigen Titel blieben unverändert. Sieben neue Titel kamen hinzu. Beim neuen Heroines-Slab entfiel im Titelvergleich die allgemeine Cardmarket-Spanne. Je zehn lokale Chrome-Durchläufe mit Userscript bei 375 px und Erweiterung bei 1280 px bestanden, ohne Konsolenfehler und ohne Überläufe. Simulierte Verkäufe, kein physischer iPhone-Test. Die sieben neuen Fälle stehen in `test/itm/versionen.html`.

**Nachkontrolle auf eBay mit v1.4.31** · ST21 und ST31 zeigten beide den Hinweis auf ein abweichendes Druckset, EB05 den Hinweis auf einen fehlenden gesicherten Einzelpreis. Die reguläre Nami behielt ihren Basiswert. Die nächste Verkaufsabfrage für Heroines traf um 04:28 MEZ auf eine Prüfseite. Keine weiteren Abfragen, kein Entsperren. Für die neu gefilterten Slab-Verkäufe liegt deshalb nur die lokale Gegenprobe vor.

**Offen** · Bei Zoro OP06-118 stand in einem Verkauf „2025 Full Art Foil SR“, während das Angebot „Wings of the Captain 2024“ nannte. Der Link öffnete eine ausverkaufte Katalogseite für PRB01 Manga. Die ursprüngliche Karte ließ sich so nicht bestätigen. Keine pauschale Zuordnung von „Full Art“ zu Manga oder Alt Art. Bei fehlenden Setangaben können die strengeren Vergleiche echte Verkäufe auslassen. Beim Rückbau abhängige Änderungen in umgekehrter Reihenfolge zurücknehmen und mit höherer Versionsnummer bauen.

### 2026-12-17 · Codex · Version 1.4.30 · Übergabe an Claude

**Stand** · Veröffentlichung `695ebe5` auf main. iPhone-Skript und Chrome-ZIP über die Commit-URL abgerufen und beide Git-Blob-Hashes geprüft. Beide Dateien auch über main bytegenau bestätigt.

**Stichprobe in Chrome am 16.12. mit v1.4.29** · Die neun Garados-Angebote aus dem vorigen Durchlauf wurden um One Piece, Topps und andere Pokémon erweitert. Beobachtete Listen und abgeleitete Testdaten sind getrennt zu bewerten.

| eBay.de | Ergebnis |
|---|---|
| Luffy OP05-119 englisches Original | Vier gezählt, 22 andere Versionen ausgeschlossen. Die sichtbaren Titel waren plausibel. |
| Luffy OP05-119 japanische Alt Art | Nach dem Nachladen vier gezählt. Auch Parallel und SEC-P standen in den Ergebnissen. |
| Luffy OP05-119 PRB01 englisch | Fünf gezählt, 17 andere Versionen ausgeschlossen. Einige Titel ohne ausdrückliche Sprachangabe. |
| Lamine Yamal Wonderkids | Fünf von acht passenden Verkäufen, eine andere Parallele ausgeschlossen. |
| Lamine Yamal Stadium Club Chrome #27 | Aus dem Zwischenspeicher fünf von 23 passenden Verkäufen. 13 andere Versionen getrennt, darunter drei Autogramme. |
| Lamine Yamal Orange /25 National Debut | Kein Kaufwert. Die ergänzende US-Abfrage schlug fehl. |
| Japanische Promos zum 25. Jubiläum | Sechs unterschiedliche Titel aus der Suche. eBay lehnte die Verkaufsabfrage für Shining Magikarp ab. Die Abfragen wurden daraufhin pausiert. |

**Nachkontrolle am 17.12.** · Im noch offenen Tab mit v1.4.29 waren später Ergebnisse für Shining Magikarp (36 Treffer), Nachtara (14, mit falschem Setnamen) und Pikachu Stamped (ein Treffer mit derselben Artikelnummer wie das aktive Angebot) sichtbar. Bei Pikachu ist unklar, ob es ein früherer Verkauf aus einem Angebot mit mehreren Exemplaren war. In Chrome mit v1.4.30 stand bei Nachtara Gold Star 012/025 jetzt „Promo Card Pack 25th Anniversary Edition #012“. Aus gespeicherten eBay-Daten vom 16.12. um 23:54 meldete die Erweiterung 46 passende Verkäufe. Die fünf sichtbaren Titel passten zu Nachtara Gold Star aus dem japanischen Jubiläumsset. Ihr Mittelwert betrug 276,03 €. Die übrigen 41 wurden nicht einzeln geprüft.

**F-007 · 6872002** · Im lokalen Vergleich von neun realen Garados-Titeln mit derselben Gruppe als Verkäufe rutschten vier Fremddrucke durch. Kein Beleg für vier tatsächlich eingerechnete Verkäufe. Bei E-Series und Jubiläum werden Set und Nummer gemeinsam geprüft. Bei den vier E-Series-Sets enthält die Suche keine Populationszahlen mehr. Bei Titeln ohne Setbeleg können passende Treffer fehlen. Zurück mit `git revert 6872002`.

**F-008 · 59b8da9** · Der japanische Nachtara-Titel 012/025 S8a-P wurde dem Hauptset S8a zugeordnet und scheiterte am Vergleich mit sich selbst. Der Promo Card Pack hat einen eigenen Nenner /025. Für Team Magma’s Groudon 011/025 gibt es im Titelvergleich jetzt einen Treffer statt einer offenen Zuordnung. Siehe [Promos](https://bulbapedia.bulbagarden.net/wiki/S8aP) und [Hauptset](https://bulbapedia.bulbagarden.net/wiki/S8a). Zurück mit `git revert 59b8da9`.

**F-009 · aab1c6d** · Aus der Kurzform „One Piece Day '24“ abgeleitete Gegenproben. OP Day vereinheitlicht und widersprüchliche Eventjahre ausgeschlossen. Ohne ausdrücklich genanntes Eventjahr auf beiden Seiten entscheiden die sonstigen Merkmale. Zurück mit `git revert aab1c6d`.

**F-010 · b16e3b4** · Bei gleichem Spieler und gleicher Nummer konnten Members Only und Mini Diamonds als Basisdruck zählen. RayWave hatte bei getrennter Schreibweise keinen Treffer. Die Muster werden in der Namens- und Druckerkennung berücksichtigt. Bei Stephen Curry Gold Mini Diamond /50 enthält die erste Suche nun das Muster. Siehe [Topps zu den Produktvarianten](https://ripped.topps.com/uk/which-topps-stadium-club-chrome-ucl-2025-26-box-is-best-for-you/). Zurück mit `git revert b16e3b4`.

**F-011 · 749d440** · Im Curry-Gegentest wirkte „2025-26 #16 13/50“ wie drei Karten. Die Lot-Prüfung lässt bei Topps erkannte Saisonangaben aus. Tests mit Basketball und Fußball, echten Mehrfachnummern und falschen Auflagen. Zurück mit `git revert 749d440`.

**F-012 · 48b756a** · Bei verkürzten japanischen Titeln werden die Art und Nummer im Promo-Pack gegengeprüft. S8a-P ohne Sprachangabe folgt der bisherigen Annahme für japanische Setcodes. Bei explizit anderssprachigen Karten wird die Zuordnung nicht erzwungen. Keine erfundene Katalog-ID. Trainer bleiben ohne Artnachweis. Zurück mit `git revert 48b756a`.

**Prüfstand** · 1.495/1.495 in `tools/test_verkauf.js`, darunter 622 Pokémon-, 308 One-Piece- und 315 Topps-Paare mit explizitem Spielhinweis. Sechs Paare ohne Spielhinweis und 244 weitere Prüfungen. Darin enthalten sind 110 Proben für die 22 Pokémon-Karten des Promo-Packs. Die drei Trainer sind von diesen 110 Proben ausgenommen. 563/563 in `codex-test/pruefe.js`. Beim Vergleich der 502 Titel änderten sich ausschließlich Groudon und Curry wie oben beschrieben. Je zehn lokale Chrome-Fälle mit Userscript bei 375 px und Erweiterungscode bei 1280 px. Alle 20 Sollanzeigen korrekt, keine Konsolenfehler oder Überläufe. Simulierte Verkäufe, kein iPhone-Gerätetest.

**Zusätzlicher Test · 41b512a** · `node tools/test_varianten.js` nach `node tools/test_titel.js`. Offline-Kreuzvergleich mit 38 Namen. 1.024 Paare für 16 Pokémon, 968 für acht One-Piece-Figuren und 2.016 für 14 Topps-Sportler. 4.008/4.008 korrekt. Die Kombinationen sind konstruiert und keine Liste tatsächlich erschienener Drucke. Zurück mit `git revert 41b512a`.

**Weiterarbeit** · Für neue Reihen in `tools/test_verkauf.js` über `kreuzvergleich` eindeutige unterschiedliche Drucke in beiden Richtungen prüfen. Gleichwertige Schreibweisen zusätzlich positiv testen. Veränderte Titel und synthetische Preise belegen Filterverhalten, keine tatsächlichen Marktpreise. Sperrzeiten, manuelle eBay-Bedienung und Stundenlimit beibehalten. Bei einem Rückbau die abhängigen Änderungen in umgekehrter Reihenfolge zurücknehmen und mit höherer Versionsnummer neu bauen.

### 2026-12-16 · Codex · Version 1.4.29 · eBay-Stichprobe und Übergabe an Claude

Neun japanische Garados-Angebote mit PSA 10 auf eBay.de im normalen Chrome-Browser mit v1.4.28 geprüft. Gezielte Auswahl aus einer Suche. Preise sind Momentaufnahmen. Nur die sichtbaren Treffer wurden überprüft. Bei gekürzten Titeln lässt sich die Variante nicht immer abschließend beurteilen.

| Angebot | Beobachtung in Chrome mit v1.4.28 |
|---|---|
| SoulSilver 023 | 13 passende Treffer, die fünf neuesten mit 325,22 €, 315,94 €, 357 €, 357,74 € und 448,59 €. Keine Nummernwarnung mehr. |
| CP6 032/087 | Fünf gezählte Jubiläumskarten, 13 Verkäufe ohne Erstauflagenhinweis getrennt. |
| Dark Gyarados 005 | Drei sichtbare Verkäufe aus der 25th Anniversary Edition. |
| Scarlet ex 091 | Fünf Verkäufe, sichtbare Nummern und Setangaben plausibel. |
| SV2a 130/165 | Kein japanischer Kaufvergleich, ein anderssprachiger Vergleich separat, neun Reverse-Drucke ausgeschlossen. |
| Giovanni’s Gyarados Gym 2 | Misty’s Gyarados #130 zu 1.004,99 € floss ein. |
| Mega Gyarados EX 019/080 | SoulSilver für 357 € und Bandit Ring für 555,55 € flossen ein. |
| Master Ball Mirror 130/165 | Mehrere gekürzte Titel. Die Verwechslung mit generischem Reverse Holo ist in der Gegenprobe nachgewiesen. |
| Mysterious Mountains 028 | PSA-Label und Artikelmerkmale nennen die Erstauflage. In der Liste stand sie nicht im Titel, drei explizite Erstauflagen fielen heraus. |

**F-003 · 31a751b**<br>
Bei fehlendem Katalogtreffer reichte die Art trotz abweichendem Trainer. `soldFilter` unterscheidet acht Gym-Trainer einschließlich verschiedener Schreibweisen. Bei fehlendem Trainer kann ein passender Verkauf entfallen. 846/846 (+27). Zurück mit `git revert 31a751b`.

**F-004 · a0a7848**<br>
Die freie Nummer des fremden Verkaufs fiel aus der Prüfung. Bei Mega-EX ohne Katalogtreffer müssen „M“ oder „Mega“, EX und die angegebene Nummer passen. Abweichende Nenner scheiden aus. Unvollständige Titel können fehlen. 874/874 (+28). Zurück mit `git revert a0a7848`.

**F-005 · b6262a3**<br>
Die gemeinsame Reverse-Kennung unterschied keine Ballmuster. Gleiche Nummern erfordern jetzt auch dasselbe ausdrücklich benannte Muster. Abkürzungen können fehlen. 902/902 (+28). Zurück mit `git revert b6262a3`.

**F-006 · 9df63c6**<br>
Die Auflage aus den Artikelmerkmalen fehlte in der Prüfung. Eindeutige Besonderheiten auswerten, bei Widerspruch keinen Kaufwert zeigen und bei vier japanischen E-Series-Sets ohne Auflagenangabe auf die Detailprüfung verweisen. Die Listenansicht kennt die Artikelmerkmale nicht. 907/907 (+5). Zurück mit `git revert 9df63c6`.

**Prüfstand**<br>
Je Durchgang 563/563 Gegenproben und keine Änderung bei den 502 bisherigen Titeln. Zwölf lokale Chrome-Durchläufe mit 375 und 1.280 Pixeln, einschließlich Auflagenkonflikten, SoulSilver und Moonlit Pursuit. Keine Konsolenfehler oder horizontalen Überläufe. 1.4.29 mit Zustimmung veröffentlicht. Userscript und Chrome-ZIP über Commit-URL verifiziert. Kein Live-Nachtest dieser Version auf dem iPhone.

**F-007 · neu im lokalen Kreuzvergleich**<br>
Das Angebot Dark Gyarados #005 lässt Mysterious Mountains 28 ohne Raute zu. Umgekehrt lässt eine bestätigte Erstauflage bei Mysterious Mountains noch jüngere Sets zu. Die Kombinationen stammen aus dem Kreuzvergleich realer Titel. Eine solche Preisverwechslung war bei diesen beiden Angeboten live nicht belegt.

### 2026-12-16 · Codex · Commit 1a78621 · F-002 · Japanische Setnamen und alleinstehende Nummern

**Problem**<br>
Bei SoulSilver #023 erschienen Bandit Ring #021 und 20th Anniversary #032 sowie der Hinweis „Nr. fehlt“.

**Ursache und Änderung**<br>
Für japanische Sets ohne Kartenliste fehlten englische Namen. Die Erkennung in `src/engine.js` verbindet [LEGEND-, BW- und XY-Namen](https://bulbapedia.bulbagarden.net/wiki/List_of_Japanese_TCG_Expansions) mit vorhandenen Setdaten und prüft freie Nummern, Jahresangaben, Varianten und Nenner. Bei einem unbekannten Set liefern führende Nullen ein zusätzliches Indiz.

**Tests und Veröffentlichung**<br>
819/819 (+59) und 563/563. Bei 502 Titeln änderte sich nur die Begründung „Kürzel“ zu „Setname“ bei Mewtwo CP6. Acht Chrome-Tests mit und ohne passende Treffer. In der Nachstellung blieben zwei Verkäufe. Am echten Angebot erkannte die Chrome-Erweiterung 1.4.28 die SoulSilver Collection #023 und zählte die fünf neuesten von 13 passenden Treffern. Beide Downloads über Commit und main geprüft, bytegleich mit Git.

**Risiko und Rücknahme**<br>
Ein unvollständiger Verkauf kann herausfallen. `git revert 1a78621`, danach höher bauen.

### 2026-12-16 · Codex · Commit ebf46a2 · F-001 · **Übergabe an Claude**

**Problem**<br>
Bei Mewtwo-Holo Moonlit Pursuit 2007 1st Edition PSA 10 bestimmte ein DP5-Verkauf für 85,92 € die Gebotsgrenze von 68,74 €. CP6 und LV.X standen als ungezählte Preisvorschläge in der Liste.

**Ursache**<br>
Ohne Katalogtreffer erkannte `soldFilter` die frei stehende 181 nicht. Die [DPBP-Nummer](https://bulbapedia.bulbagarden.net/wiki/List_of_Pok%C3%A9mon_by_Diamond_%26_Pearl_Battle_Pok%C3%A9dex_number) bezeichnet die Art und kann sich über Drucke hinweg wiederholen. In der Suche verdrängten Auflage und D&P den zweiten Teil des Setnamens.

**Änderung**<br>
`src/engine.js` prüft bei fehlendem Katalogtreffer die [japanischen D&P-Ausgaben](https://bulbapedia.bulbagarden.net/wiki/List_of_Japanese_TCG_Expansions) und zwei Half Decks. Bei erkanntem Teilset muss der Verkauf es nennen. Widersprüche bei Nummer, Jahr, Setcode und Variante schließen ihn aus. Die Verkaufsabfrage übernimmt den vollständigen erkannten Setnamen.

**Tests**<br>
760 richtig, 0 falsch (+54), 563/563 Gegenproben. Bei 502 Titeln änderte sich nur die Mewtwo-Suche von „mewtwo moonlit 1st ed d PSA 10“ zu „mewtwo moonlit pursuit PSA 10“. In `test/itm/versionen.html` bei 375 und 1.280 Pixeln in Chrome mit Userscript und simuliertem Erweiterungsbetrieb ergab `?fall=moonlit` genau einen Verkauf, `?fall=moonlitFremd` keinen Kaufwert. Keine Konsolenfehler oder horizontalen Überläufe. Gekürzte Titel für den Test ergänzt. Kein Live-Preisabruf.

**Risiko und Veröffentlichung**<br>
Ein passender Verkauf ohne den genannten Setnamen kann fehlen. Ein einzelner Treffer ist eine dünne Datenbasis. Version 1.4.27 nach ausdrücklicher Freigabe auf main veröffentlicht. Beide Downloads über den vollständigen Commit-Hash geprüft (HTTP 200, identische Git-Dateien). Der allgemeine Installationslink lieferte direkt nach dem Push noch 1.4.26 aus dem Cache.

**Zurücknehmen**<br>
`git revert ebf46a2`, danach für einen neuen Build eine höhere Version verwenden.

### 2026-12-16 · Codex · **Übergabe an Claude**

**Stand**<br>
Alle 57 Befunde sind behoben. Die Einzelcommits und ihre Gegenbeispiele stehen unten. Die lokale Datei `codex-test/BEFUNDE.md` ordnet jedem Befund seinen Commit zu. Alle fünf Verbesserungen an Anleitung, Sprachangabe, Verkaufstiteln und lokalen Testzielen sind umgesetzt.

| Veröffentlichte Version | Commit | Inhalt |
|---|---|---|
| 1.4.17 | f10300a | 46 hohe Befunde zu Kartenidentität, Verkaufsvergleichen und Kaufgrenzen |
| 1.4.20 | d6f587a | 8 mittlere Befunde zu Erkennung, Shoplisten und Beobachtungsliste |
| 1.4.26 | 48bef8d | 3 niedrige Befunde, fünf Verbesserungen und ergänzende Setwarnung für B-014 |

**Prüfung**<br>
706 Verkaufsfilterfälle und 563 Gegenproben richtig. Der abschließende Vergleich der 502 Titel blieb unverändert. Auch 1.100 zusätzliche Verkaufspaare und zweimal 60 weitere Titel ergaben keine Abweichungen. Bei unklaren Topps-Namen bleibt der Kaufwert entsprechend der Nutzerentscheidung aus.

19 lokale HTML-Seiten bei 375 und 1.280 Pixeln mit Userscript und simuliertem Erweiterungsbetrieb sowie acht weitere Varianten ergaben 84 Chrome-Durchläufe ohne Konsolenfehler oder horizontale Überläufe. Externe Antworten waren simuliert. Kein iPhone- oder Live-Marktplatztest. Alle sieben ZIP-Dateieinträge stimmen per SHA-256 mit dem Erweiterungsordner überein. Userscript und Manifest tragen 1.4.26.

**Veröffentlichung und Online-Prüfung**<br>
Nach direkter Nutzerfreigabe am 16.12.2026 alle drei Patchstände gemeinsam per Fast-Forward von 15927b3 auf ccfef86 veröffentlicht. Die URLs mit den vollständigen Commit-Hashes der drei Versionen lieferten für Userscript und Chrome-ZIP jeweils HTTP 200. Alle sechs Downloads stimmten bytegenau mit den Git-Dateien überein. Auch der [Installationslink](https://raw.githubusercontent.com/niks-zu-holen/kartenpreis-check/main/kartenpreis.user.js) und das [Chrome-ZIP](https://raw.githubusercontent.com/niks-zu-holen/kartenpreis-check/main/kartenpreis-check-chrome.zip) auf `main` lieferten bereits 1.4.26. Keine offenen Befunde oder ausstehenden Freigaben.

**Zurücknehmen**<br>
Für eine einzelne Ursache den beim Befund genannten Commit zurücknehmen, Tests erneut ausführen und für jede geänderte Auslieferung eine höhere Patchnummer als 1.4.26 verwenden.

### 2026-12-16 · Codex · Commit 020962c · B-014 · Set-Warnung beim Namensabgleich erhalten
**Problem:** Die Set-Warnung für Ho-Oh verschwand vor der Ausgabe trotz offenem Katalogtreffer.<br>
**Ursache:** tools/test_verkauf.js, src/engine.js · Die erneute Bewertung unsicherer Namen überschrieb den Konflikt und erzeugte eine Ersatzsuche.<br>
**Änderung:** Bei widersprüchlichem Set oder Nenner vor der Ersatzsuche abbrechen. Die Meldung bleibt in der Liste sichtbar.<br>
**Tests:** test_verkauf 706 richtig, 0 falsch, 563/0 in der Gegenprüfung. Gewollte Titeländerungen bei Ho-Oh mit SV10 086/063, sv4a 086/063 und SV9a 086/100. Zehn lokale Angebote in zwei Breiten, einschließlich mehrdeutiger Topps-Namen.<br>
**Risiko / offen:** Ein korrigierter, eindeutiger Titel muss weiter zum Set führen.<br>
**Zurücknehmen:** `git revert 020962c`

### 2026-12-16 · Codex · Commit 6eb0035 · B-037 · Vergleichsmerkmale in Verkaufstiteln hervorheben
**Problem:** Nummer, Variante und Note gingen in langen Verkaufstiteln leicht unter.<br>
**Ursache:** src/app.js · Die bestehende Tabelle zeigte den gekürzten Titel als einheitlichen Text.<br>
**Änderung:** Nummern, gängige Varianten und Noten im sichtbaren Teil der Verkaufstitel fett hervorheben. Die Filterentscheidung bleibt unverändert.<br>
**Tests:** test_verkauf 702 richtig, 0 falsch, 563/0 in der Gegenprüfung, keine Titeländerungen. Verkaufstabelle und ausgeblendete Varianten in itm/artikel.html und itm/versionen.html mit 375 und 1.280 Pixeln.<br>
**Risiko / offen:** Die Hervorhebung dient der Lesbarkeit. Der Grund für einen Ausschluss steht weiterhin separat.<br>
**Zurücknehmen:** `git revert 6eb0035`

### 2026-12-16 · Codex · Commit 6b49889 · B-048 · Passende und falsche Karten im lokalen Übernahmetest trennen
**Problem:** Alle sechs Suchzeilen führten auf dieselbe fremde Karte.<br>
**Ursache:** test/pc/dragon.html, test/pc/suche.html · Für korrekte Zielseiten gab es keinen eigenen lokalen Test.<br>
**Änderung:** Je Zeile eine unterscheidbare Dragon-Ausgabe und einen synthetischen Testpreis ausgeben. Mit ?fremdziel bleibt der absichtlich falsche Meganium-Link prüfbar.<br>
**Tests:** test_verkauf 702 richtig, 0 falsch, 563/0 in der Gegenprüfung, keine Titeländerungen. 10 positive Übergaben mit passender Zeile, Betrag und Speicher plus eine abgewiesene Fehlleitung in lokalem Chrome.<br>
**Risiko / offen:** Synthetische Daten. Keine Aussagen über aktuelle Drittseiten.<br>
**Zurücknehmen:** `git revert 6b49889`

### 2026-12-16 · Codex · Commit 856f702 · B-055 · Herkunft der Sprachangabe verständlicher erklären
**Problem:** Die bisherige Erklärung behauptete bei SV-P eine ausschließlich japanische Ausgabe.<br>
**Ursache:** src/app.js · Der Hinweis unterschied Annahme und tatsächliche Angabe nicht ausreichend.<br>
**Änderung:** In den Details Artikelmerkmal, Titel, Set-Hinweis und englischen Standardvergleich benennen. Zusätzliche Sprachcodes ausschreiben.<br>
**Tests:** test_verkauf 702 richtig, 0 falsch, 563/0 in der Gegenprüfung, keine Titeländerungen. Lokale Artikelseite und Suchliste in beiden Skriptvarianten ohne Konsolenfehler.<br>
**Risiko / offen:** Ein Sprachhinweis ersetzt keine Prüfung des Kartenbilds.<br>
**Zurücknehmen:** `git revert 856f702`

### 2026-12-16 · Codex · Commit 88b9e74 · Befund B-050
**Problem:** Bei genug aktuellen Verkäufen verschwindet ein bereits gespeicherter PriceCharting-Vergleich.<br>
**Ursache:** src/app.js · withMan las den lokalen Vergleich nur bei wenigen oder alten Verkäufen.<br>
**Änderung:** Auch bei ausreichend Handel gespeicherte Vergleichswerte lesen. Der eBay-Hauptwert bleibt maßgeblich. Keine zusätzlichen Seitenabrufe.<br>
**Tests:** B-050 vorher 2 richtig, 3 falsch, danach 5 richtig, 0 falsch. test_verkauf 702 richtig, 0 falsch (+0). 0 zusätzliche Titel. Bestehende Titel unverändert. Lokaler Test itm/versionen.html mit einem und vier Verkäufen mit Build 1.4.22 ohne Konsolenfehler.<br>
**Risiko / offen:** Aus dem vorhandenen Speicher lesen, keine zusätzlichen Abrufe. Der sichere Hauptwert bleibt maßgeblich.<br>
**Zurücknehmen:** `git revert 88b9e74`

### 2026-12-16 · Codex · Commit 76cfc0f · Befund B-044
**Problem:** Der Trendpfeil erscheint bereits bei weniger als zehn Prozent Änderung.<br>
**Ursache:** src/app.js · trendOf benutzte die gerundete Prozentzahl für den Pfeil.<br>
**Änderung:** Die Richtung anhand der ursprünglichen Monatswerte bestimmen. Nur den Prozenttext runden.<br>
**Tests:** B-044 vorher 3 richtig, 3 falsch, danach 6 richtig, 0 falsch. test_verkauf 702 richtig, 0 falsch (+0). 0 zusätzliche Titel. Bestehende Titel unverändert. Lokaler Test itm/versionen.html mit lokal übernommenem Verlauf mit Build 1.4.21 ohne Konsolenfehler.<br>
**Risiko / offen:** Exakt ±10 % muss weiter einen Pfeil ergeben.<br>
**Zurücknehmen:** `git revert 76cfc0f`

### 2026-12-16 · Codex · Commit 955cb61 · Befund B-037
**Problem:** Für fehlende Autogramme und Patches nennt das Detailfenster eine andere Parallele oder Auflage.<br>
**Ursache:** src/engine.js · versionDiff reduzierte jede Abweichung auf Parallele oder Auflage.<br>
**Änderung:** Autogramm, Patch/Relic und Variation explizit nennen. Andere Parallelen behalten die bisherige Bezeichnung.<br>
**Tests:** B-037 vorher 6 richtig, 3 falsch, danach 9 richtig, 0 falsch. test_verkauf 702 richtig, 0 falsch (+9). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Nur die Erklärung ändern. Der Ausschluss bleibt korrekt.<br>
**Zurücknehmen:** `git revert 955cb61`

### 2026-12-16 · Codex · Commit d3a66e0 · Befund B-045
**Problem:** Die Beobachtungsliste fügt bei jedem Durchlauf weitere Etiketten in das Karussell ein.<br>
**Ursache:** src/app.js · scanMyEbay suchte bei äußeren Links nur im Inneren des Angebots.<br>
**Änderung:** Das direkt nach dem Link montierte Etikett beim erneuten Scan berücksichtigen. Nach Entfernen bleibt ein Neuaufbau möglich.<br>
**Tests:** B-045 vorher 0 richtig, 2 falsch, danach 2 richtig, 0 falsch. test_verkauf 693 richtig, 0 falsch (+0). 0 zusätzliche Titel. Bestehende Titel unverändert. Lokaler Test mye/beobachtungsliste.html mit drei Zeitmessungen in beiden Builds mit Build 1.4.19 ohne Konsolenfehler.<br>
**Risiko / offen:** Wirklich entfernte Etiketten nach einem Neuaufbau weiter ersetzen. Normale Angebotsblöcke behalten genau eines.<br>
**Zurücknehmen:** `git revert d3a66e0`

### 2026-12-16 · Codex · Commit da823b4 · Befund B-047
**Problem:** Die einzelne Mewtwo-Shopkarte verliert ihr Etikett wegen der Kategorie „Einzelkarten“.<br>
**Ursache:** src/engine.js · parse wertete Einzelkarten ohne Bruch immer als Sammlung.<br>
**Änderung:** Eine eindeutige Note darf den bloßen Kategorienamen überstimmen. Mengen, Nummernbereiche und Auswahl bleiben Ausschlussgründe.<br>
**Tests:** B-047 vorher 1 richtig, 3 falsch, danach 4 richtig, 0 falsch. test_verkauf 693 richtig, 0 falsch (+0). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Bei Auswahl, Nummernbereich oder mehreren Karten weiterhin kein Einzelpreis.<br>
**Zurücknehmen:** `git revert da823b4`

### 2026-12-16 · Codex · Commit cf3f2e0 · Befund B-046
**Problem:** Eine Statue erhält ein Pokémon-Verkaufsetikett.<br>
**Ursache:** src/engine.js · pokemonNamed konnte gleichnamige Sammelfiguren als Karten erkennen.<br>
**Änderung:** Figuren und Statuen ohne Kartenbeleg nicht über bloße Namensähnlichkeit als Pokémon einstufen.<br>
**Tests:** B-046 vorher 1 richtig, 3 falsch, danach 4 richtig, 0 falsch. test_verkauf 693 richtig, 0 falsch (+0). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Echte Slabs ohne Nummer wie Giratina weiter anzeigen. Keine allgemeine Sperre für den Namen Golem.<br>
**Zurücknehmen:** `git revert cf3f2e0`

### 2026-12-16 · Codex · Commit 1ae663e · Befund B-023
**Problem:** Die Kombination aus Kartennummer und X-Fractor wird als Lot aussortiert.<br>
**Ursache:** src/engine.js · MULTI_RE interpretierte die Ziffer vor X als Stückzahl.<br>
**Änderung:** X-Fractor bei der Mengenprüfung wie Xfractor behandeln. Echte Mengen weiterhin ausschließen.<br>
**Tests:** B-023 vorher 4 richtig, 4 falsch, danach 8 richtig, 0 falsch. test_verkauf 693 richtig, 0 falsch (+3). 5 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** „2x“ als echte Menge ausschließen. Xfractor ohne Bindestrich behalten.<br>
**Zurücknehmen:** `git revert 1ae663e`

### 2026-12-16 · Codex · Commit bb77070 · Befund B-021
**Problem:** Farben und Autogrammhinweise werden zum Nachnamen des Spielers.<br>
**Ursache:** src/engine.js · Die Namenserkennung kannte weniger Fachbegriffe als der Variantenvergleich.<br>
**Änderung:** Gemeinsame deutsche Farbwörter und weitere Attributbegriffe aus Spielernamen herausnehmen.<br>
**Tests:** B-021 vorher 4 richtig, 8 falsch, danach 12 richtig, 0 falsch. test_verkauf 690 richtig, 0 falsch (+4). 8 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Dreiteilige echte Namen erhalten. „Gold“ und „Auto“ bleiben Attribute.<br>
**Zurücknehmen:** `git revert bb77070`

### 2026-12-16 · Codex · Commit d3dec91 · Befund B-020
**Problem:** Komplett kleingeschriebene Spielernamen ergeben keine brauchbare Spielersuche.<br>
**Ursache:** src/engine.js · toppsParts verlangte einen Großbuchstaben am Wortanfang.<br>
**Änderung:** Wenn die erste Suche keinen Namen findet, nach mindestens zwei aufeinanderfolgenden kleingeschriebenen Namenswörtern suchen. Produkt- und Teamwörter ausnehmen.<br>
**Tests:** B-020 vorher 1 richtig, 3 falsch, danach 4 richtig, 0 falsch. test_verkauf 686 richtig, 0 falsch (+0). 4 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Reine Liga- und Produktnamen nicht als Personen übernehmen.<br>
**Zurücknehmen:** `git revert d3dec91`

### 2026-12-16 · Codex · Commit 63a2a13 · Befund B-014
**Problem:** Ein widersprüchliches Set oder eine falsche Gesamtzahl bleibt bei Ho-Oh ohne Warnung.<br>
**Ursache:** src/app.js und src/engine.js · matchPokemon gewichtete den besten Kandidaten trotz widersprechender Druckangaben hoch.<br>
**Änderung:** Bei eindeutig fremdem japanischem Set oder abweichender Gesamtzahl keine automatische Kaufempfehlung anzeigen.<br>
**Tests:** B-014 vorher 3 richtig, 3 falsch, danach 6 richtig, 0 falsch. test_verkauf 686 richtig, 0 falsch (+0). 6 zusätzliche Titel. Bestehende Titel unverändert. Lokaler Test fixture_suche.html und itm/versionen.html mit Build 1.4.18 ohne Konsolenfehler.<br>
**Risiko / offen:** Fehlerhafte Angaben nicht still überschreiben. Eindeutiges SV9a 086/063 bleibt sicher.<br>
**Zurücknehmen:** `git revert 63a2a13`

### 2026-12-16 · Codex · Commit ec26a04 · Befund B-001
**Problem:** Einige Pokémon mit Sonderzeichen verlieren ohne Spielhinweis ihr Etikett.<br>
**Ursache:** src/engine.js · speciesIndex übernahm nur einen Teil einteiliger Artnamen.<br>
**Änderung:** Kurze Katalognamen mit Apostroph, Geschlechtssymbol oder Doppelpunkt auch ohne Spielwort erkennen.<br>
**Tests:** B-001 vorher 2 richtig, 5 falsch, danach 7 richtig, 0 falsch. test_verkauf 686 richtig, 0 falsch (+0). 7 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Golem als gewöhnliches Wort ohne Kartenhinweis nicht aufwerten, Ho-Oh erhalten.<br>
**Zurücknehmen:** `git revert ec26a04`

### 2026-12-16 · Codex · Commit da08c04 · Befund B-056
**Problem:** Nachnamen wie Villa und Bronze verschwinden als Vereinswort oder Farbe.<br>
**Ursache:** src/app.js und src/engine.js · Ein Namenswort mit Vereins- oder Farbbedeutung verschwand und ein Vorname genügte als Identität.<br>
**Änderung:** Auf Nutzerentscheidung bei unklarem Spielernamen keinen Kaufwert anzeigen. Möglichen Nachnamen im Vergleich mitprüfen. Eindeutige Teamnamen und Farbparallelen bleiben erhalten.<br>
**Tests:** B-056 vorher 3 richtig, 10 falsch, danach 13 richtig, 0 falsch. test_verkauf 686 richtig, 0 falsch (+7). 6 zusätzliche Titel. Bestehende Titel unverändert. Lokaler Test mye/beobachtungsliste.html und whatnot/liste.html mit Build 1.4.16 ohne Konsolenfehler.<br>
**Risiko / offen:** Aston Villa nach einem vollständigen Spielernamen bleibt Verein. David Silva darf nur zu David Silva zählen.<br>
**Zurücknehmen:** `git revert da08c04`

### 2026-12-16 · Codex · Commit 42edf76 · Befund B-051
**Problem:** Bei Gleichstand von Jahrgang oder Produktlinie fehlt die versprochene Warnung und der gemischte Wert bleibt nutzbar.<br>
**Ursache:** src/app.js und src/engine.js · mixedNumbers bemerkte nur ungleiche Kartennummern.<br>
**Änderung:** Nach Mehrheitsfilter nur gemeinsame Saison oder Produktlinie zulassen. Andernfalls statt eines gemischten Kaufwerts Warnung mit der Verkaufstabelle zeigen.<br>
**Tests:** B-051 vorher 2 richtig, 4 falsch, danach 6 richtig, 0 falsch. test_verkauf 679 richtig, 0 falsch (+0). 0 zusätzliche Titel. Bestehende Titel unverändert. Lokaler Test itm/versionen.html und mye/beobachtungsliste.html mit Build 1.4.15 ohne Konsolenfehler.<br>
**Risiko / offen:** Bei klarer Mehrheit abweichende Verkäufe aussortieren und keine unnötige Warnung zeigen.<br>
**Zurücknehmen:** `git revert 42edf76`

### 2026-12-16 · Codex · Commit d01400f · Befund B-049
**Problem:** Ein Dezimalkomma macht im 130point-Import aus 65,00 € einen Verkauf zu 6.500 €.<br>
**Ursache:** src/app.js · p130Cards entfernte jedes Komma unabhängig von der Position.<br>
**Änderung:** Ein oder zwei Endziffern hinter dem letzten Trenner als Dezimalstellen lesen. Vorherige Tausendergruppen validieren.<br>
**Tests:** B-049 vorher 2 richtig, 3 falsch, danach 5 richtig, 0 falsch. test_verkauf 679 richtig, 0 falsch (+0). 0 zusätzliche Titel. Bestehende Titel unverändert. Lokaler Test lokaler 130point-Nachbau und itm/versionen.html mit Build 1.4.14 ohne Konsolenfehler.<br>
**Risiko / offen:** Englische Tausender und echte Dollarwerte erhalten. Unbekannte Formate besser verwerfen.<br>
**Zurücknehmen:** `git revert d01400f`

### 2026-12-16 · Codex · Commit 9641e7c · Befund B-048
**Problem:** Die PriceCharting-Übernahme speichert eine widersprüchliche Zielkarte unter der gewählten Suchzeile.<br>
**Ursache:** src/app.js · Die Suchzeile ersetzte den Namen auf der Zielseite.<br>
**Änderung:** Zielüberschrift immer selbst abgleichen. Nur eine auf der verifizierten Suchzeile belegte fehlende Auflage ergänzen. Manuelle Auswahl bleibt möglich.<br>
**Tests:** B-048 vorher 0 richtig, 6 falsch, danach 6 richtig, 0 falsch. test_verkauf 679 richtig, 0 falsch (+0). 0 zusätzliche Titel. Bestehende Titel unverändert. Lokaler Test pc/suche.html und pc/karte.html mit falschem Ziel mit Build 1.4.13 ohne Konsolenfehler.<br>
**Risiko / offen:** Aus der Zeile ergänzte Auflagen und abweichende Schreibweisen zulassen. Einen expliziten Spiel- oder Namenswechsel blockieren.<br>
**Zurücknehmen:** `git revert 9641e7c`

### 2026-12-16 · Codex · Commit 5b2eed1 · Befund B-043
**Problem:** Spannen und Ab-Preise werden wie feste Kaufpreise behandelt.<br>
**Ursache:** src/app.js und src/engine.js · Die Adapter kürzten Preisbereiche schon vor der Einzelpreisprüfung.<br>
**Änderung:** Unverbindliche Werte auch mit Gedankenstrich, bis oder to bei Shops, Kleinanzeigen und Fremdwährungen aussortieren.<br>
**Tests:** B-043 vorher 3 richtig, 6 falsch, danach 9 richtig, 0 falsch. test_verkauf 679 richtig, 0 falsch (+0). 0 zusätzliche Titel. Bestehende Titel unverändert. Lokaler Test shop/liste.html, ka/liste.html und fixture_suche.html mit Build 1.4.12 ohne Konsolenfehler.<br>
**Risiko / offen:** Einzelpreise und VB mit konkreter Zahl beibehalten, „bis“ weiterhin ausnehmen.<br>
**Zurücknehmen:** `git revert 5b2eed1`

### 2026-12-16 · Codex · Commit d56ea49 · Befund B-041
**Problem:** Unter einem Euro zeigt dasselbe Etikett „lohnt nicht“ und „✓ lohnt“.<br>
**Ursache:** src/app.js · buy setzte den Haken unabhängig vom Mindestbetrag.<br>
**Änderung:** Das vorhandene Minimum von einem Euro gilt auch für das Häkchen.<br>
**Tests:** B-041 vorher 2 richtig, 3 falsch, danach 5 richtig, 0 falsch. test_verkauf 679 richtig, 0 falsch (+0). 0 zusätzliche Titel. Bestehende Titel unverändert. Lokaler Test shop/liste.html und ka/liste.html mit Build 1.4.11 ohne Konsolenfehler.<br>
**Risiko / offen:** 1 € und darüber weiterhin zulassen, wenn die Gesamtkosten passen.<br>
**Zurücknehmen:** `git revert d56ea49`

### 2026-12-16 · Codex · Commit 5991d02 · Befund B-040
**Problem:** Ist der Versand unbekannt, verschwinden bereits bekannte feste Einfuhrgebühren.<br>
**Ursache:** src/app.js · buy koppelte die Gebühren an bekannte Versandkosten.<br>
**Änderung:** Bei fehlender Versandangabe die bekannte Gebühr in der Summe und beiden Gebotsgrenzen berücksichtigen. Den offenen Versand weiter anzeigen.<br>
**Tests:** B-040 vorher 2 richtig, 3 falsch, danach 5 richtig, 0 falsch. test_verkauf 679 richtig, 0 falsch (+0). 0 zusätzliche Titel. Bestehende Titel unverändert. Lokaler Test fixture_suche.html und itm/artikel.html mit Build 1.4.10 ohne Konsolenfehler.<br>
**Risiko / offen:** Bei Gratisversand nicht doppelt addieren. Bekannte Versandkosten weiter einzeln berücksichtigen.<br>
**Zurücknehmen:** `git revert 5991d02`

### 2026-12-16 · Codex · Commit 4aafdc8 · Befund B-039
**Problem:** Ein deutscher angenommener Preisvorschlag ohne durchgestrichenen Preis zählt als Verkauf.<br>
**Ursache:** src/app.js · soldItems prüfte nur englische Texte und durchgestrichene Preise.<br>
**Änderung:** Auch akzeptierte, angenommene und mit Preisvorschlag verkaufte Angebote kennzeichnen.<br>
**Tests:** B-039 vorher 2 richtig, 3 falsch, danach 5 richtig, 0 falsch. test_verkauf 679 richtig, 0 falsch (+0). 0 zusätzliche Titel. Bestehende Titel unverändert. Lokaler Test itm/artikel.html und sch/verkauft.html mit Build 1.4.9 ohne Konsolenfehler.<br>
**Risiko / offen:** „oder Preisvorschlag“ allein belegt keine Annahme. Der echte erzielte Preis bei 130point ist ein anderer Fall.<br>
**Zurücknehmen:** `git revert 4aafdc8`

### 2026-12-16 · Codex · Commit fb37b29 · Befund B-038
**Problem:** Drei oder mehr veraltete Verkäufe behalten das volle Höchstgebot.<br>
**Ursache:** src/app.js · fewEff hing ausschließlich von der Anzahl ab.<br>
**Änderung:** Auch über 42 Tage alte unbestätigte Verkäufe führen zur vorsichtigen Rechnung ab dem Minimum.<br>
**Tests:** B-038 vorher 2 richtig, 3 falsch, danach 5 richtig, 0 falsch. test_verkauf 679 richtig, 0 falsch (+0). 0 zusätzliche Titel. Bestehende Titel unverändert. Lokaler Test itm/versionen.html und itm/artikel.html mit Build 1.4.8 ohne Konsolenfehler.<br>
**Risiko / offen:** Frische Dreiergruppen und bestätigte Werte bleiben beim Mittel.<br>
**Zurücknehmen:** `git revert fb37b29`

### 2026-12-16 · Codex · Commit 6313876 · Befund B-052
**Problem:** Bei widersprüchlichen Sprachen genügt die erste passende Angabe für die Wertung.<br>
**Ursache:** src/app.js und src/engine.js · detectLang entschied nach dem ersten Fund.<br>
**Änderung:** Uneindeutige Sprachangaben für Angebot und Verkauf ausschließen. Verlässliche Artikelmerkmale haben Vorrang.<br>
**Tests:** B-052 vorher 10 richtig, 10 falsch, danach 20 richtig, 0 falsch. test_verkauf 679 richtig, 0 falsch (+20). 0 zusätzliche Titel. Bestehende Titel unverändert. Lokaler Test fixture_suche.html, itm/artikel.html mit Build 1.4.7 ohne Konsolenfehler.<br>
**Risiko / offen:** Eindeutige Übersetzungen wie „JP Japanese“ weiter zählen. Fehlende Sprache getrennt behandeln.<br>
**Zurücknehmen:** `git revert 6313876`

### 2026-12-16 · Codex · Commit 55ca24f · Befund B-042
**Problem:** Gruppierte Eurobeträge verlieren führende Stellen oder werden zu Centbeträgen.<br>
**Ursache:** src/engine.js · parsePrice konnte mitten in einer Zahl beginnen.<br>
**Änderung:** Gruppierte Beträge mit Punkt, Komma oder Leerzeichen und beiden Dezimalformaten verarbeiten.<br>
**Tests:** B-042 vorher 2 richtig, 3 falsch, danach 5 richtig, 0 falsch. test_verkauf 659 richtig, 0 falsch (+0). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Deutsche Punktgruppierung und Komma-Cent erhalten. Bei Mehrdeutigkeit den Vergleich sperren.<br>
**Zurücknehmen:** `git revert 55ca24f`

### 2026-12-16 · Codex · Commit 3e4690a · Befund B-055
**Problem:** Das Kürzel SV-P erzwingt Japanisch sogar bei indonesischen Batik-Promos.<br>
**Ursache:** src/engine.js · LANGS kannte indonesische Titel nicht.<br>
**Änderung:** Indonesische Sprachangaben erkennen und ohne passenden Katalog keinen JP-Preis übernehmen.<br>
**Tests:** B-055 vorher 3 richtig, 6 falsch, danach 9 richtig, 0 falsch. test_verkauf 659 richtig, 0 falsch (+5). 4 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Echte japanische Promos mit passendem Datensatz weiter erkennen. Die Standardannahme nicht über ausdrückliche Herkunft stellen.<br>
**Zurücknehmen:** `git revert 3e4690a`

### 2026-12-16 · Codex · Commit 6cc08d9 · Befund B-057
**Problem:** Bei vorangestellter Population ersetzt „Pop“ den gesamten Spielernamen.<br>
**Ursache:** src/engine.js · toppsParts hielt ein vorangestelltes Pop für einen Spielernamen.<br>
**Änderung:** Nur Pop oder Population mit Zahl entfernen. Popp als Nachname bleibt erhalten.<br>
**Tests:** B-057 vorher 4 richtig, 9 falsch, danach 13 richtig, 0 falsch. test_verkauf 654 richtig, 0 falsch (+9). 4 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Alexandra Popp bleibt ein Name. Dieselbe Karte zählt auch ohne Population, andere Spieler mit gleicher Population bleiben draußen.<br>
**Zurücknehmen:** `git revert 6cc08d9`

### 2026-12-16 · Codex · Commit 93217f3 · Befund B-036
**Problem:** Case-Hit und Super-Fractor zählen zur normalen Topps-Karte.<br>
**Ursache:** src/engine.js · toppsParts erkannte nur die zusammengeschriebene Textur.<br>
**Änderung:** Bezeichnungen der Sonderdrucke vor dem Textur- und Variantenvergleich normalisieren.<br>
**Tests:** B-036 vorher 29 richtig, 3 falsch, danach 32 richtig, 0 falsch. test_verkauf 645 richtig, 0 falsch (+32). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** X-Fractor, normale Base, Original-Autogramme und Farbparallelen weiterhin trennen.<br>
**Zurücknehmen:** `git revert 93217f3`

### 2026-12-16 · Codex · Commit 754bd49 · Befund B-035
**Problem:** Topps vergleicht ausdrücklich verschiedene Kartensprachen.<br>
**Ursache:** src/engine.js · Die Sprachregel nahm sämtliche Sportkarten aus.<br>
**Änderung:** Bei zwei ausdrücklichen, verschiedenen Sprachen ausschließen. Fehlende Angaben bleiben offen.<br>
**Tests:** B-035 vorher 2 richtig, 4 falsch, danach 6 richtig, 0 falsch. test_verkauf 613 richtig, 0 falsch (+6). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Vereinsland und Sprache der Beschreibung nicht mit der Kartensprache verwechseln.<br>
**Zurücknehmen:** `git revert 754bd49`

### 2026-12-16 · Codex · Commit feadbee · Befund B-034
**Problem:** Umgedrehte Vornamen lassen Jobe als Jude Bellingham zählen.<br>
**Ursache:** src/engine.js · soldFilter prüfte den Vornamen nur links vom Nachnamen.<br>
**Änderung:** Auch in der Reihenfolge Nachname, Vorname bei erkennbar abweichendem Namen ablehnen.<br>
**Tests:** B-034 vorher 4 richtig, 3 falsch, danach 7 richtig, 0 falsch. test_verkauf 607 richtig, 0 falsch (+7). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Beide Reihenfolgen mit Jude behalten. Jobe vor und nach dem Nachnamen ausschließen.<br>
**Zurücknehmen:** `git revert feadbee`

### 2026-12-16 · Codex · Commit 75a8c67 · Befund B-025
**Problem:** Match-Attax verliert seine Produktlinie und kann dadurch andere Serien zulassen.<br>
**Ursache:** src/engine.js · TOPPS_PRODUCTS erkannte nur die Schreibweise mit Leerraum.<br>
**Änderung:** Trennzeichen in der Produktbezeichnung vereinheitlichen.<br>
**Tests:** B-025 vorher 3 richtig, 5 falsch, danach 8 richtig, 0 falsch. test_verkauf 600 richtig, 0 falsch (+3). 5 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Match Attax mit Leerzeichen weiter erkennen, Finest getrennt halten.<br>
**Zurücknehmen:** `git revert 75a8c67`

### 2026-12-16 · Codex · Commit 16921d9 · Befund B-024
**Problem:** Trotz eindeutiger Saison verschwindet das Exemplar 24/25 als vermeintlicher zweiter Jahrgang.<br>
**Ursache:** src/engine.js · noSeason verwarf jede Zahlenfolge mit aufeinanderfolgenden Jahren.<br>
**Änderung:** Ausdrücklich als Auflage bezeichnete Brüche oder weitere kurze Brüche neben einer vollständigen Saison als Exemplarnummer lesen.<br>
**Tests:** B-024 vorher 2 richtig, 3 falsch, danach 5 richtig, 0 falsch. test_verkauf 597 richtig, 0 falsch (+0). 5 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** 24/25 allein bleibt mehrdeutig. Eine einzelne Saison 2023/24 nie zu /24 machen.<br>
**Zurücknehmen:** `git revert 16921d9`

### 2026-12-16 · Codex · Commit dde68fe · Befund B-022
**Problem:** Bindestriche in Vereins- und Graderbezeichnungen erzeugen falsche Farbparallelen.<br>
**Ursache:** src/engine.js · Die Farbabfragen erwarteten nur Leerzeichen.<br>
**Änderung:** Auch Bindestriche innerhalb von Red Bull, Red Star, Black Label und Gold Label als Trennung behandeln.<br>
**Tests:** B-022 vorher 5 richtig, 4 falsch, danach 9 richtig, 0 falsch. test_verkauf 597 richtig, 0 falsch (+3). 6 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Eine echte Red-, Black- oder Gold-Parallele bleibt relevant.<br>
**Zurücknehmen:** `git revert dde68fe`

### 2026-12-16 · Codex · Commit 283488e · Befund B-018
**Problem:** Signaturen und mehrere Aktions- oder Preiskarten erhalten den normalen RAW-Preis.<br>
**Ursache:** src/engine.js · matchOnePiece nahm bei nicht aufgeschlüsselten Sonderaktionen den Standarddruck.<br>
**Änderung:** Bei Preiskarten die vorhandene spezielle Suche nutzen, für nicht belegte Sonderdrucke keinen Standardpreis zeigen.<br>
**Tests:** B-018 vorher 4 richtig, 7 falsch, danach 11 richtig, 0 falsch. test_verkauf 594 richtig, 0 falsch (+0). 11 zusätzliche Titel. 1 beabsichtigte Änderungen durch die genannte Regel bei „Tony Tony.Chopper OP04-010 Winner Promo ONE PIECE Card Game“.<br>
**Risiko / offen:** Eine normale Nami bleibt bepreisbar. Winner, Judge und Treasure Cup weiter gesondert bewerten.<br>
**Zurücknehmen:** `git revert 283488e`

### 2026-12-16 · Codex · Commit 3dcdfc2 · Befund B-054
**Problem:** P-Promocodes überspringen die Prüfung auf Turnier- und Finalistendrucke.<br>
**Ursache:** src/engine.js · Die P-Reihe war vom Vergleich der Turniermerkmale ausgenommen.<br>
**Änderung:** Bei P-Codes Event Pack, Gift Collection, Finalist, Turnierart und Rang prüfen, Kurzform CS als Championship einordnen.<br>
**Tests:** B-054 vorher 2 richtig, 5 falsch, danach 7 richtig, 0 falsch. test_verkauf 594 richtig, 0 falsch (+7). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Gleich bezeichnete Drucke desselben Codes behalten. Unterschiedliche Finalisten- und Geschenkfassungen nicht vermischen.<br>
**Zurücknehmen:** `git revert 3dcdfc2`

### 2026-12-16 · Codex · Commit 3b742a0 · Befund B-033
**Problem:** Trennzeichen verschieben Verkäufe in die falsche Versionsklasse.<br>
**Ursache:** src/engine.js · Varianten und Preisereignisse erkannten nur einzelne Schreibweisen.<br>
**Änderung:** Bindestriche innerhalb von Versionswörtern und getrenntes Pre Release vor der Klassifikation vereinheitlichen. Kartencodes bleiben erhalten.<br>
**Tests:** B-033 vorher 14 richtig, 6 falsch, danach 20 richtig, 0 falsch. test_verkauf 587 richtig, 0 falsch (+20). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Normales AA von Manga und Red Manga getrennt halten. V.2, Parallel und Alt weiter gleich behandeln.<br>
**Zurücknehmen:** `git revert 3b742a0`

### 2026-12-16 · Codex · Commit 9f6d47d · Befund B-032
**Problem:** Aktionsangebote übernehmen Verkäufe gewöhnlicher Drucke und anderer Platzierungen.<br>
**Ursache:** src/engine.js · OP_LOOSE wies Sonderdrucke nur in einer Richtung ab.<br>
**Änderung:** Abweichende Aktionen, Signaturen, Pre-Releases und Platzierungen ausfiltern. Eine ungenannte Platzierung bei ausdrücklich passender Preiskarte bleibt möglich.<br>
**Tests:** B-032 vorher 31 richtig, 6 falsch, danach 37 richtig, 0 falsch. test_verkauf 567 richtig, 0 falsch (+37). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Gleiche Aktionen zählen. Ein expliziter anderer Rang ist ein Konflikt. Generische Preiskarten mit passender Turnierinformation gesondert beurteilen.<br>
**Zurücknehmen:** `git revert 9f6d47d`

### 2026-12-16 · Codex · Commit 02436e6 · Befund B-031
**Problem:** Eine fremde Figur mit passender Kartennummer wird gezählt.<br>
**Ursache:** src/engine.js · soldFilter vertraute einem Code auch bei falscher Figur.<br>
**Änderung:** Die im Katalog bekannten Figurenwörter mit den Namen des Codes abgleichen. Angebote ohne Namenshinweis bleiben zulässig.<br>
**Tests:** B-031 vorher 7 richtig, 3 falsch, danach 10 richtig, 0 falsch. test_verkauf 530 richtig, 0 falsch (+10). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Kurzformen und reine Codetitel nicht pauschal ablehnen. Andere Nummern bleiben ausgeschlossen.<br>
**Zurücknehmen:** `git revert 02436e6`

### 2026-12-16 · Codex · Commit f032fd2 · Befund B-029
**Problem:** Ohne Katalogtreffer können Trainerwörter einen falschen Pokémon-Namen ersetzen.<br>
**Ursache:** src/engine.js · speciesOf verlor durch Trennzeichen zerlegte Arten. Der Ersatzvergleich benutzte dann den Trainer.<br>
**Änderung:** Benachbarte Namensbestandteile beim Abgleich mit dem Artverzeichnis und bei Verkäufen gemeinsam prüfen.<br>
**Tests:** B-029 vorher 1 richtig, 3 falsch, danach 4 richtig, 0 falsch. test_verkauf 520 richtig, 0 falsch (+4). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Ho-Oh und Ho Oh als gleiche Art behandeln. Keine Zuordnung nur nach dem Trainer zulassen.<br>
**Zurücknehmen:** `git revert f032fd2`

### 2026-12-16 · Codex · Commit 612c716 · Befund B-053
**Problem:** Die Gradingnote kann allein als vermeintliche Kartennummer genügen.<br>
**Ursache:** src/engine.js · Die Nummernsuche bezog Noten und Graderpräfixe mit ein.<br>
**Änderung:** Die Note vor der Suche nach der Nummer ausblenden, explizite Nummern mit # oder Nenner erhalten.<br>
**Tests:** B-053 vorher 4 richtig, 3 falsch, danach 7 richtig, 0 falsch. test_verkauf 516 richtig, 0 falsch (+7). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Ein echtes #4 oder 4/102 weiter zählen. Eine ohne # gedruckte Nummer neben dem Grader zulassen, wenn separat vorhanden.<br>
**Zurücknehmen:** `git revert 612c716`

### 2026-12-16 · Codex · Commit eea0b76 · Befund B-028
**Problem:** Die richtigen Ziffern reichen trotz falscher Nummernserie oder zweiter Karte.<br>
**Ursache:** src/engine.js · sameNum entfernte unterschiedliche Präfixe und akzeptierte eine von mehreren Nummern.<br>
**Änderung:** Abweichende Reihen wie TG und GG ausschließen und alle genannten Kartennummern abgleichen. Reine Ziffern bleiben möglich.<br>
**Tests:** B-028 vorher 6 richtig, 5 falsch, danach 11 richtig, 0 falsch. test_verkauf 509 richtig, 0 falsch (+11). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Führende Nullen und eine wiederholte identische Nummer nicht wie ein Lot behandeln.<br>
**Zurücknehmen:** `git revert eea0b76`

### 2026-12-16 · Codex · Commit f4e9ee5 · Befund B-027
**Problem:** Beschädigte Slabs und intakte Slabs werden vermischt.<br>
**Ursache:** src/engine.js · CRACK_RE deckte Lücken und umgekehrte Fälle nicht ab.<br>
**Änderung:** Riss, Sprung und crack am Gehäuse auch mit Bindewörtern auswerten. Nur gleichen Schadensstatus zählen.<br>
**Tests:** B-027 vorher 5 richtig, 6 falsch, danach 11 richtig, 0 falsch. test_verkauf 498 richtig, 0 falsch (+11). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Ein bloßes „Case“ bedeutet keinen Riss. Keine normale Empfehlung für einen beschädigten Slab.<br>
**Zurücknehmen:** `git revert f4e9ee5`

### 2026-12-16 · Codex · Commit 7e562e4 · Befund B-026
**Problem:** PSA-Noten mit Qualifier fließen in reguläre Verkäufe ein.<br>
**Ursache:** src/engine.js · soldFilter verglich nur die Note.<br>
**Änderung:** Direkt zur PSA-Note gehörende Qualifier und ausdrücklich benannte Einschränkungen müssen übereinstimmen.<br>
**Tests:** B-026 vorher 6 richtig, 7 falsch, danach 13 richtig, 0 falsch. test_verkauf 487 richtig, 0 falsch (+13). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Zertifikat, gewöhnliche Note und Gem Mint bleiben zulässig. Keine frei stehenden Buchstaben in Namen interpretieren.<br>
**Zurücknehmen:** `git revert 7e562e4`

### 2026-12-16 · Codex · Commit c22eafa · Befund B-019
**Problem:** Eine ausdrücklich andere Kartensprache wird als Englisch ohne Annahmehinweis angezeigt.<br>
**Ursache:** src/engine.js · matchOnePiece behandelte unbekannte Ausgaben wie Englisch.<br>
**Änderung:** Nur EN, JP und die bisherige kenntlich gemachte Annahme verwenden.<br>
**Tests:** B-019 vorher 3 richtig, 3 falsch, danach 6 richtig, 0 falsch. test_verkauf 474 richtig, 0 falsch (+0). 6 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Keine neue Sprachversion behaupten. Ohne Sprache bleibt EN als markierte Annahme möglich.<br>
**Zurücknehmen:** `git revert c22eafa`

### 2026-12-16 · Codex · Commit 1177452 · Befund B-017
**Problem:** Manga ohne passende Sonderversion wird als reguläre Parallelkarte bepreist.<br>
**Ursache:** src/engine.js · matchOnePiece wählte ohne Sonderdruck den teuersten Heimatdruck.<br>
**Änderung:** Fehlt die Sonderstufe, keinen konkreten Preis annehmen.<br>
**Tests:** B-017 vorher 2 richtig, 4 falsch, danach 6 richtig, 0 falsch. test_verkauf 474 richtig, 0 falsch (+0). 6 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** AA bleibt Parallel. Ein explizites PRB01 darf die eigene Preisgruppe nutzen.<br>
**Zurücknehmen:** `git revert 1177452`

### 2026-12-16 · Codex · Commit e426107 · Befund B-016
**Problem:** RAW-Nachdrucke mit explizitem späterem Set bekommen den Preis des Originals.<br>
**Ursache:** src/engine.js · matchOnePiece nahm bei Nachdrucken das Heimatset der Nummer.<br>
**Änderung:** Fremde Drucksets ohne sichere Zuordnung offenlassen. PRB und bekannte EB04-Zuordnung bleiben separat.<br>
**Tests:** B-016 vorher 2 richtig, 5 falsch, danach 7 richtig, 0 falsch. test_verkauf 474 richtig, 0 falsch (+0). 7 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Ohne Widerspruch bleibt die normale Karte gültig. PRB separat beibehalten.<br>
**Zurücknehmen:** `git revert e426107`

### 2026-12-16 · Codex · Commit 8b6b40c · Befund B-030
**Problem:** Nachdrucke aus OP17 und OP18 zählen beim ausgeschriebenen Setnamen zur ursprünglichen Karte.<br>
**Ursache:** src/engine.js · OP_SET_NAMES endete bei OP16.<br>
**Änderung:** OP17, OP18 und angekündigten OP19-Namen mit Apostroph- und Kommaschreibweisen berücksichtigen.<br>
**Tests:** B-030 vorher 12 richtig, 3 falsch, danach 15 richtig, 0 falsch. test_verkauf 474 richtig, 0 falsch (+15). 0 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Eigener Name und gleiches Set zählen. OP16, OP17, OP18 und PRB als fremde Kürzel weiter ausschließen.<br>
**Zurücknehmen:** `git revert 8b6b40c`

### 2026-12-16 · Codex · Commit 987dced · Befund B-015
**Problem:** Eine dreistellige Populationsangabe erzeugt eine erfundene Kartennummer.<br>
**Ursache:** src/engine.js · opSplit entfernte nur das kurze Pop ohne Satzzeichen.<br>
**Änderung:** Nur eine verbleibende alleinstehende Nummer als Kartennummer verwenden.<br>
**Tests:** B-015 vorher 6 richtig, 3 falsch, danach 9 richtig, 0 falsch. test_verkauf 459 richtig, 0 falsch (+0). 9 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Echte Nummern hinter #, neben OP07 oder am Ende behalten.<br>
**Zurücknehmen:** `git revert 987dced`

### 2026-12-16 · Codex · Commit a334527 · Befund B-013
**Problem:** Pikachu Nr. 27 aus der Wizards-Zeit wird sicher als moderne SVP-Promo erkannt.<br>
**Ursache:** src/engine.js · matchPokemon suchte bei Promo und loser Nummer nur moderne Reihen.<br>
**Änderung:** Bei explizitem WOTC- oder Wizards-Hinweis die Nummer gegen die Wizards-Reihe prüfen.<br>
**Tests:** B-013 vorher 1 richtig, 3 falsch, danach 4 richtig, 0 falsch. test_verkauf 459 richtig, 0 falsch (+0). 4 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Bei eindeutigem SVP-Kürzel weiter die moderne Karte wählen. Bei unklarer Serie lieber offenlassen.<br>
**Zurücknehmen:** `git revert a334527`

### 2026-12-16 · Codex · Commit 5d7e285 · Befund B-012
**Problem:** Die Pokémon-Center-Promo ohne das Wort Stamp erhält den normalen Wert.<br>
**Ursache:** src/engine.js · POKE_VARIANTS verlangte Stamp oder Stempel.<br>
**Änderung:** Ausdrückliche Pokémon-Center-Promo und Logo wie einen gestempelten Druck behandeln.<br>
**Tests:** B-012 vorher 4 richtig, 6 falsch, danach 10 richtig, 0 falsch. test_verkauf 459 richtig, 0 falsch (+5). 5 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Eine Händlerangabe „gekauft im Pokémon Center“ und gewöhnliche SVP 051 bleiben zulässig.<br>
**Zurücknehmen:** `git revert 5d7e285`

### 2026-12-16 · Codex · Commit 06ed455 · Befund B-011
**Problem:** Mit Bindestrich wird eine 1st Edition zum normalen RAW-Preis bewertet.<br>
**Ursache:** src/engine.js · firstEd erlaubte nur Leerraum.<br>
**Änderung:** Trennzeichen zwischen Ordinalzahl und Edition sowie Pre und Release zulassen.<br>
**Tests:** B-011 vorher 10 richtig, 6 falsch, danach 16 richtig, 0 falsch. test_verkauf 454 richtig, 0 falsch (+10). 6 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Bekannte Schreibweisen behalten, „Unlimited“ bleibt Standard.<br>
**Zurücknehmen:** `git revert 06ed455`

### 2026-12-16 · Codex · Commit d2f7859 · Befund B-010
**Problem:** „Kein Black Label“ erzeugt die höchste BGS-Stufe, „Black-Label“ die normale.<br>
**Ursache:** src/engine.js · tierFlags ignorierte Negation und Trennzeichen.<br>
**Änderung:** Black Label nur ohne unmittelbare Verneinung und auch mit Bindestrich als Sondernote erkennen.<br>
**Tests:** B-010 vorher 5 richtig, 5 falsch, danach 10 richtig, 0 falsch. test_verkauf 444 richtig, 0 falsch (+4). 6 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** BGS Pristine und Gold Label bleiben reguläre Zehnen.<br>
**Zurücknehmen:** `git revert d2f7859`

### 2026-12-16 · Codex · Commit f175af9 · Befund B-009
**Problem:** Bindestriche lassen ausdrücklich nachgemachte Karten wie Originale erscheinen.<br>
**Ursache:** src/engine.js · FAKE_RE erwartete Leerzeichen.<br>
**Änderung:** Fan-Art, Fan-Made und Custom-Card auch mit Bindestrich ausschließen.<br>
**Tests:** B-009 vorher 22 richtig, 13 falsch, danach 35 richtig, 0 falsch. test_verkauf 440 richtig, 0 falsch (+27). 8 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Originale und reine „Metal Energy“ behalten. Die Schreibweise mit Leerzeichen bleibt ausgeschlossen.<br>
**Zurücknehmen:** `git revert f175af9`

### 2026-12-16 · Codex · Commit 95bb509 · Befund B-008
**Problem:** Zubehör und digitale Codes mit Kartenname und Nummer erhalten einen Einzelkartenwert.<br>
**Ursache:** src/engine.js · parse prüfte Zubehör nicht.<br>
**Änderung:** Nur-Zubehör und explizite Codekarten als Nicht-Einzelkarte kennzeichnen. Mitgeliefertes Zubehör bleibt zulässig.<br>
**Tests:** B-008 vorher 4 richtig, 8 falsch, danach 12 richtig, 0 falsch. test_verkauf 413 richtig, 0 falsch (+5). 7 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Karte „inkl. Toploader“ und „mit Sleeve“ behalten.<br>
**Zurücknehmen:** `git revert 95bb509`

### 2026-12-16 · Codex · Commit b4a7747 · Befund B-007
**Problem:** Verneinte Schäden senken den NM-Wert auf 30 %.<br>
**Ursache:** src/engine.js · parseCondition prüfte Schadenswörter isoliert.<br>
**Änderung:** Nur direkt verneinte Schadensangaben entfernen. Andere Schäden im selben Titel bleiben wirksam.<br>
**Tests:** B-007 vorher 2 richtig, 4 falsch, danach 6 richtig, 0 falsch. test_verkauf 408 richtig, 0 falsch (+0). 6 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** „Knick vorhanden“ und „creased“ weiter abwerten.<br>
**Zurücknehmen:** `git revert b4a7747`

### 2026-12-16 · Codex · Commit 4df4bbd · Befund B-006
**Problem:** Die aufgedruckten HP halbieren auch bei NM den RAW-Wert.<br>
**Ursache:** src/engine.js · parseCondition wertete HP auch neben einer Trefferpunktzahl als starken Verschleiß.<br>
**Änderung:** HP in Verbindung mit zwei- oder dreistelliger Zahl vor dem Zustandsvergleich entfernen.<br>
**Tests:** B-006 vorher 2 richtig, 3 falsch, danach 5 richtig, 0 falsch. test_verkauf 408 richtig, 0 falsch (+0). 5 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** HP ohne Zahl als Zustand erhalten.<br>
**Zurücknehmen:** `git revert 4df4bbd`

### 2026-12-16 · Codex · Commit 79c7e01 · Befund B-005
**Problem:** Die im Handbuch angegebenen Abschläge für Played, Good und Poor greifen falsch.<br>
**Ursache:** src/engine.js · COND und conditionFromEbay übersprangen einfache Zustände oder stuften Poor zu hoch ein.<br>
**Änderung:** Poor dem schlechtesten Zustand zuordnen und einfache Played-, Good- und Bespielt-Angaben nach den mehrteiligen Ausdrücken auswerten.<br>
**Tests:** B-005 vorher 4 richtig, 4 falsch, danach 8 richtig, 0 falsch. test_verkauf 408 richtig, 0 falsch (+0). 8 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Lightly Played bleibt EX, MP bleibt GD. „ex“ im Kartennamen darf keinen Abschlag auslösen.<br>
**Zurücknehmen:** `git revert 79c7e01`

### 2026-12-16 · Codex · Commit b260398 · Befund B-004
**Problem:** Erhoffte Noten werden als vorhandene Slabs angeboten und gezählt.<br>
**Ursache:** src/engine.js · PSEUDO_RE erkannte nur einen Teil der Grader und Wunschformulierungen.<br>
**Änderung:** Kandidaten, Chancen und mögliche Noten gruppenübergreifend als unbewertet behandeln.<br>
**Tests:** B-004 vorher 5 richtig, 8 falsch, danach 13 richtig, 0 falsch. test_verkauf 408 richtig, 0 falsch (+5). 8 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Eine echte Note mit „Gem Mint“ behalten. Die Kandidaten dürfen auch als Verkauf keine Slabs sein.<br>
**Zurücknehmen:** `git revert b260398`

### 2026-12-16 · Codex · Commit 32b4051 · Befund B-003
**Problem:** Direkt angehängte Noten machen mehrere Slabs zu RAW-Karten.<br>
**Ursache:** src/engine.js · words und GRADERS verwendeten unterschiedliche Listen.<br>
**Änderung:** Graderpräfixe aus der zentralen Graderliste ableiten. Die Sonderprüfung für Figuren wie Ace bleibt bestehen.<br>
**Tests:** B-003 vorher 2 richtig, 6 falsch, danach 8 richtig, 0 falsch. test_verkauf 403 richtig, 0 falsch (+0). 8 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** Portgas D. Ace bleibt ein Figurenname. PSA10 und ARS 10 weiter erkennen.<br>
**Zurücknehmen:** `git revert 32b4051`

### 2026-12-16 · Codex · Commit 8085484 · Befund B-002
**Problem:** Sprachangaben wie japonais oder Spanish bleiben leer und können in englischen Vergleichen landen.<br>
**Ursache:** src/engine.js · LANGS ließ Übersetzungen und kurze Sprachcodes aus.<br>
**Änderung:** Japanische und spanische Bezeichnungen ergänzen, IT und ES als Großbuchstaben auswerten. Kein EN-Vergleich für explizit andere Sprachen.<br>
**Tests:** B-002 vorher 9 richtig, 13 falsch, danach 22 richtig, 0 falsch. test_verkauf 403 richtig, 0 falsch (+12). 10 zusätzliche Titel. Bestehende Titel unverändert.<br>
**Risiko / offen:** „it“ im englischen Satz und „de“ als französische Präposition sind keine verlässlichen Kürzel.<br>
**Zurücknehmen:** `git revert 8085484`

### 2026-12-16 · Claude · Commit 125f07f · Start der Zusammenarbeit
**Stand:** v1.4.6 veröffentlicht. Letzte Korrekturen:
- 1.4.4: 3rd Ann, Alt Leader / (V.2), Pristine Gold
- 1.4.5: Silver SP
- 1.4.6: Nachdrucke aus OP14–OP16 / EB03 und fremde Set-Kürzel; Ho-Oh und Promo-Slabs ohne Nummer

Codex-Testlauf (`codex-test/AUFTRAG_CODEX.md`) läuft. Danach behebt Codex die Befunde nach `codex-test/AUFTRAG_CODEX_2.md`.
