# Zusammenarbeit Claude ↔ Codex

Zwei Entwickler arbeiten abwechselnd an diesem Projekt: **Claude** und **Codex**. Nie gleichzeitig: Wer gerade dran
ist, bestimmt der Nutzer. Diese Datei ist die **gemeinsame Übergabe**. Wer anfängt, liest sie zuerst. Wer aufhört,
bringt sie auf den neuesten Stand.

## Aktueller Stand (immer oben aktuell halten)

| | |
|---|---|
| Zuletzt dran | Claude |
| Veröffentlichte Version | 1.4.6 (Commit `16000e4`, 16.12.2026) |
| Letzter Commit | siehe `git log --oneline -1` |
| Tests | `node tools/test_verkauf.js` → 391 richtig, 0 falsch |
| Läuft gerade / halb fertig | – |
| Offene Befunde | siehe `codex-test/BEFUNDE.md` (Codex-Testlauf) |
| Nächster Schritt | Codex behebt die Befunde (`codex-test/AUFTRAG_CODEX_2.md`) |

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

- –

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

### 2026-12-16 · Claude · Commit 125f07f · Start der Zusammenarbeit
**Stand:** v1.4.6 veröffentlicht. Letzte Korrekturen:
- 1.4.4: 3rd Ann, Alt Leader / (V.2), Pristine Gold
- 1.4.5: Silver SP
- 1.4.6: Nachdrucke aus OP14–OP16 / EB03 und fremde Set-Kürzel; Ho-Oh und Promo-Slabs ohne Nummer

Codex-Testlauf (`codex-test/AUFTRAG_CODEX.md`) läuft. Danach behebt Codex die Befunde nach `codex-test/AUFTRAG_CODEX_2.md`.
