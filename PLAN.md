# Kartenpreis-Check fürs iPhone

**Ziel:** Beim Stöbern auf eBay und anderen Plattformen am iPhone steht direkt neben jedem Angebot der aktuelle
**europäische Marktwert**. Das gilt für **Pokémon, One Piece und Topps**, für **RAW-Karten** (mit passendem Zustand) und
für **Slabs** (PSA, CGC, BGS, AOG). Es entstehen **0 € laufende Kosten**.

- 16.12.2026 · v1.4.17 · Kartenidentität und Kaufwerte absichern (46 Befunde behoben).

- 16.12.2026 · v1.4.20 · Sonderzeichen, Shopkarten und Beobachtungsliste (54 Befunde behoben).

- 16.12.2026 · v1.4.26 · Verkaufsdetails, Preisverlauf und Quellenvergleich (57 Befunde behoben).

- 16.12.2026 · v1.4.27 · F-001, japanische D&P-Ausgaben ohne Katalogtreffer im Verkaufsvergleich trennen.

- 16.12.2026 · v1.4.28 · F-002, japanische LEGEND-, BW- und XY-Setnamen sowie alleinstehende Nummern erkennen.

- 16.12.2026 · v1.4.29 · F-003 bis F-006, Trainer, Mega-EX, Ballmuster und Auflagen aus der eBay-Stichprobe.

- 17.12.2026 · v1.4.30 · F-007 bis F-012, japanische Jubiläumskarten, One Piece Day und Topps-Parallelen im Kreuzvergleich.
- 17.12.2026 · v1.4.31 · F-013 bis F-019, Topps-Produktlinien und Inserts, unbekannte Grader, One-Piece-Nachdrucke.
- 17.12.2026 · v1.4.32 · F-020 bis F-026, Ballmuster, Slab-Noten, Jubiläen, PSA-Promos, Topps-Varianten und Pausen in mehreren Tabs.
- 17.12.2026 · v1.4.33 · F-027 und F-028, Grader-Kürzel im Topps-Code und Noten neben „Kandidat“.
- 18.12.2026 · v1.4.40 · F-048, Topps Japan Edition auch bei gleichen Inserts und Nummern trennen.
- 18.12.2026 · v1.4.41 · F-049, seltene Topps-Varianten und nummerierte Auflagen vor dem Preisvergleich auswählen.
- 18.12.2026 · v1.4.44 · F-050 und F-051, fehlende Pokémon-Nummer nach Set und Kartenname am Foto auswählen. 1.4.42 und 1.4.43 nur lokal geprüft.
- 18.12.2026 · v1.4.45 · F-052, Topps-Fußballsaisons mit Leerzeichen abgrenzen.

- 19.12.2026 · v1.4.59 · F-075 bis F-081, TCG Classic, Nummer/Gesamt, Promos und Jubiläumskarten im TCGScout-Großtest. 1.4.57 und 1.4.58 nur lokal.
- 20.12.2026 · v1.4.61 · F-082 und F-083, Pokémon-Nummern mit a/b bei Angeboten und Verkäufen unterscheiden und Konflikte bei fehlender Nummer erkennen. 1.4.60 nur lokal.
- 20.12.2026 · v1.4.64 · F-084 bis F-086, Icognito-Zeichen, nummerierte Drucke und Fotoauswahl. 1.4.62 und 1.4.63 nur lokal.
- 18.12.2026 · v1.4.56 · F-074, Anzeige auf eBay bei erneut aufgebautem Preisbereich wieder einsetzen.
- 18.12.2026 · v1.4.55 · F-069 bis F-073, One-Piece-Textfassungen, Topps-Mehrfachangebote, ETB-Promos, Stempelauswahl und Iron Bundle. Härtetest mit `node tools/test_haerte.js`.
- 18.12.2026 · v1.4.53 · F-060 bis F-068, Sonderdrucke und Promos, Nummern aus Artikelmerkmalen, Slab-Noten, Formel 1 und Ballmuster. 180 verschiedene eBay-Angebote gesichtet.
- 18.12.2026 · v1.4.49 · F-054 bis F-059, Artikelmerkmale, Fan-Karten, Pixel, National Chicago, wiederholte Grader und Sprachbelege für One-Piece-Slabs.
- 18.12.2026 · v1.4.46 · F-053, Verkäufe mit Signaturhinweis bei allen drei Marken von regulären Karten trennen.
- 17.12.2026 · v1.4.39 · F-047, ausdrücklich unbewertete Karten nach der Rückkehr zur Suche als RAW behandeln.
- 17.12.2026 · v1.4.38 · F-044 bis F-046, SR und SEC trennen, Noten im Hintergrund abgleichen, manuelle Variantenwahl auf eBay.
- 17.12.2026 · v1.4.37 · F-040 bis F-043, PRB-Bände und Druckjahre, eindeutige Verkäufe und bestätigte Grading-Noten.
- 17.12.2026 · v1.4.36 · F-038 und F-039, Kalender- und Together-Stempel trennen, kein Normalwert für Crimps und Fehlschnitte.
- 17.12.2026 · v1.4.35 · F-036 und F-037, Topps Update, Chrome Update und Perspectives trennen.
- 17.12.2026 · v1.4.34 · F-029 bis F-035, Topps-Insertcodes und 50/50, vierter Druck des Grundsets und Sprache bei One Piece.

---

## Schritt 1: Datenquellen (geprüft am 13.12.2026) ✅

| Bereich | Quelle | Kosten | Ergebnis des Tests |
|---|---|---|---|
| **Pokémon RAW** | TCGdex-API: deutsche und englische Kartennamen, Set und Nummer, dazu **Cardmarket-Preise** (Trend, Ø 1/7/30 Tage, ab-Preis), täglich aktualisiert | kostenlos, kein Schlüssel, vom iPhone direkt abrufbar | ✅ „Glurak-ex 199/165 (151)“: Trend 314,49 €, Ø 30 Tage 308,08 € |
| **One Piece RAW** | Offizielle **Cardmarket-Preisliste** (Gratis-Download, täglich gegen 02:45 neu) und Produktliste | kostenlos | ✅ 13.338 Karten. Versionen (Normal, Parallel, Manga, EN/JP) lassen sich über Set-Code und Datum trennen |
| **Slabs** (PSA/CGC/BGS/AOG) | **eBay.de, verkaufte Artikel** (letzte 90 Tage), daraus der Durchschnitt der letzten 5 Verkäufe (bis v0.4.1 Median) | kostenlos | ✅ erreichbar, aber **nur eingeloggt** (eBay verlangt dafür inzwischen ein Login). Läuft deshalb im eigenen Safari auf dem iPhone |
| **Topps** (RAW + Slabs) | eBay.de, verkaufte Artikel | kostenlos | Cardmarket führt keine Sportkarten |

**Nicht kostenlos oder ungeeignet:** Cardmarket-API (nur für Profi-Verkäufer), PriceCharting und Card Ladder
(kostenpflichtig, US-Preise), eigene iPhone-App (Mac + 99 $/Jahr), eigene Safari-Erweiterung (nur mit Mac/Xcode).

**Grenzen, offen gesagt:**
- Cardmarket trennt die Preise nicht nach Zustand. Der Zustand wird deshalb per Abschlag **geschätzt**
  (Startwerte: NM/Mint 100 %, EX bzw. „Lightly Played/leicht bespielt“ 85 %, Good/„mäßig bespielt“ 70 %,
  Played/„stark bespielt“ 50 %, Poor/beschädigt 30 %, anpassbar) und im Etikett als „geschätzt“ markiert.
  Steht kein Zustand im Angebot, wird Near Mint angenommen.
- Pokémon-Preise auf Cardmarket mischen die Sprachen (DE/EN/…). Japanische Karten laufen als eigene Sets.
- Slab-Werte hängen davon ab, wie viele vergleichbare Verkäufe es gibt. Bei weniger als 3 Treffern zeigt das Etikett „wenig Daten“.

---

## Aufbau (ohne Server, ohne Kosten)

```
iPhone Safari  +  App „Userscripts“ (kostenlos, Open Source, App Store)
      └── unser Skript  kartenpreis.user.js  läuft auf ebay.de (später Kleinanzeigen, Vinted …)
            1. liest Titel, Preis und Zustand jedes Angebots
            2. erkennt Spiel, Karte (Name, Nummer, Set-Code), Sprache, Grading-Firma und Note
            3. holt den Preis:  RAW → TCGdex / Cardmarket     Slab und Topps → eBay-Verkäufe
            4. blendet ein Preis-Etikett unter dem Angebot ein
               grün = unter Markt · gelb = etwa Markt · rot = über Markt; antippen → Details + Links
```

- Ein Zwischenspeicher auf dem iPhone (24 h) macht es schnell und spart Daten.
- **eBay-App:** Über einen Kurzbefehl im Teilen-Menü („Preis prüfen“) öffnet sich das Angebot in Safari, wo das
  Skript läuft (iOS 17+).

---

## Fahrplan

1. ✅ Datenquellen prüfen
2. ✅ Grundentscheidungen (13.12.): eBay per **App und Safari** · später auch **Kleinanzeigen, Vinted, Whatnot und
   Online-Shops** mit Einzelkarten · Installation und Updates über ein **GitHub-Konto** (automatische Updates) ·
   Sprachen **DE, EN, JP**
3. ✅ Erkennung gebaut und mit echten eBay-Titeln getestet (Ergebnis unten)
4. ✅ GitHub eingerichtet (öffentliches Repo `niks-zu-holen/kartenpreis-check`) und Userscript v0.1.0 für eBay.de
   gebaut: RAW Pokémon + One Piece, Slabs/Topps per Antippen, Artikelseiten automatisch (Ergebnis unten)
5. ⏳ Installation auf dem iPhone (Userscripts-App, Safari-Erlaubnis für ebay.de) und Test – **läuft live** (13.12.):
   Etiketten erscheinen, eBay-Verkäufe funktionieren eingeloggt. v0.1.1 nach erstem Live-Test: Trainer-Galerie und
   andere Sondernummern (TG03/TG30, GG, SV, RC), Grader EGS und PCA, Classic Collection 2021/2026 (Nachdrucke werden
   nicht mehr mit Originalen vermischt), Hinweis „NM?“ bei Vintage-Karten ohne Zustand, Topps-Saison „2020/21“ ≠ Seriennummer
   v0.1.2 nach Slab-Test: Celebrations-Nachdrucke auch ohne „Classic Collection“ im Titel (4/102 + Celebrations/25th,
   Abkürzungen CLSC. COLL./CELEB), Sondernummern ohne Nenner (#SV107), nackte Nummer + Set-Name („174 … Brilliant Stars“),
   Promo-Breitsuche, Gesamtzahl-Prüfung bei Verkäufen (4/102 ≠ 4/25), Ersatzwert aus anderen Sprachen, wenn es keine
   Verkäufe in der Sprache des Angebots gibt (grau, „andere Sprache“)
   v0.1.3 nach Bildschirmaufnahme der Artikelseite: richtiger Titel (eBay hat eine versteckte zweite Überschrift
   „Willkommen bei der Bildersuche“), nur ein Etikett pro Artikelseite, Grader/Note aus „Artikelzustand: Bewertet - PSA 10“,
   laufende Auktionen als „(Gebot)“ gekennzeichnet. Testseite Artikel: `test/itm/artikel.html`
   **13.12. 18:26 eBay-Sperre** („Something went wrong on our end“) am iPhone nach mehreren Verkaufswert-Abfragen.
   v0.1.4: eBay-Abfragen nur noch per Antippen (auch auf Artikelseiten), höchstens 2 Suchen je Karte, eine Abfrage
   gleichzeitig mit 8 s Abstand, höchstens 20 pro Stunde, bei Sperre 2 Stunden Pause (auch wenn die Sperrseite selbst
   angezeigt wird). Test: `test/sperre.html`
   v0.1.5 (Wunsch: Preise ohne extra Antippen): gespeicherte eBay-Werte (12 h) erscheinen in Listen sofort ohne Anfrage,
   Artikelseiten laden wieder automatisch (gedrosselt), nur neue Werte in Suchlisten brauchen ein Antippen
6. Slabs + Topps über eBay-Verkäufe auf dem iPhone prüfen (eBay zeigt verkaufte Artikel nur eingeloggt)
7. ✅ Kurzbefehl für die eBay-App funktioniert (Link kopieren → Kurzbefehl → Safari, Anleitung im README;
   Teilen direkt liefert keinen Link). v0.1.6: Grund und Uhrzeit einer eBay-Pause werden angezeigt, Captcha-Seite erkannt
   v0.1.7: Versuch „nur hinten tippen“ (Bildschirmfoto → Texterkennung → Zwischenstation app/ auf GitHub Pages →
   eBay-Suche). VERWORFEN 13.12.: die Weiterleitung von github.io auf ebay.de öffnet auf dem iPhone die eBay-App statt
   Safari. Es bleibt bei Link kopieren + doppelt hinten tippen. (app/, 404.html, parseOcr, test/ocr.html liegen noch da.)
   v0.1.8: Sammelangebot-Erkennung entschärft (CGC-Slowpoke wurde als „Sammelangebot“ gezeigt): Setnamen „Mystery of
   the Fossils“/„Mystery Dungeon“ ausgenommen, „1x“/„x1“ ist eine Karte, „9.5/10“ ist eine Note, „Komplett“ zählt bei
   Slabs nicht, „lot“ nur als ganzes Wort (nicht „Lotad“); das Etikett nennt das auslösende Wort.
   v0.1.9: echter Fall „Slowpoke PSA 10/CGC10 … 070/M-P CGC 10“: „10/CGC10“ ist keine Kartennummer (auch nicht im
   Verkaufsfilter), ein Grader, der öfter mit Note dasteht, schlägt den zuerst genannten (→ CGC 10 statt PSA 10).
   v0.2.0 (13.12.): KLEINANZEIGEN (Nutzer: „Kleinanzeigen zuerst“). Liste (Handy li.adlist--item, Computer article[data-adid])
   und Anzeige (#vip-ad-… / #viewad-…), Preise „1.800 € VB“, RAW über Cardmarket, Slabs per Antippen über GM.xmlHttpRequest
   an ebay.de; eBay-Drosselung + Verkaufswerte im gemeinsamen GM-Speicher (gilt für beide Seiten). Off-eBay nie automatisch.
   Fehlt die eBay-Anmeldung von dort, 24 h keine Abfrage mehr. Pokémon-Titel ohne Kartennummer (Figur, Shirt) ohne eBay-Suche.
   Tests: test/ka/liste.html, test/ka/anzeige.html (?pc, ?login=nein, ?neu, ?ohne-io), eBay simuliert in test/ka/gm_shim.js.
   13.12. 23:50 erster iPhone-Test auf Kleinanzeigen: eBay-Pause ausgelöst (eBay weist die Abfrage über die
   Userscripts-App ab: Status 403, bestätigt). v0.2.1: Pause merkt sich die Seite; nach einer Abweisung von einer fremden Seite
   30 Tage keine eBay-Abfragen mehr von dort (auch rückwirkend für Pausen ohne Herkunft < 24 h); Antippen einer Pause
   klappt die Erklärung auf statt neu zu fragen. Slab-Werte auf Kleinanzeigen damit nur aus dem gemeinsamen Speicher.
   v0.2.2 (Nutzer: „Gerne“ zum Umbau des 2-h-Schutzes): Pause gestaffelt 15 min → 1 h → 4 h (Abweisungen der letzten 24 h),
   Knopf „Pause aufheben und jetzt fragen“ (eine Abfrage, Zählung bleibt), Abweisungen von Kleinanzeigen pausieren eBay
   nicht mehr (nur Abschaltung von dort); die Kleinanzeigen-Pause vom 13.12. 23:50 gilt auf eBay nicht mehr.
   v0.3.0 (Nutzer 14.12.: „diese Methode generell als Alternative … auslesen und direkte Zurückleitung zum Angebot“):
   „eBay-Wert holen“ für alle fremden Seiten. Etikett → Link lange drücken → „In neuem Tab öffnen“; der eBay-Tab liest
   die offene Verkaufsliste aus (Markierung #kpc-holen=… im Link, sonst Vormerkung „holen“ im gemeinsamen Speicher,
   30 min), ggf. 2. Suche gedrosselt, speichert sold:<Suche>, schließt sich (window.close, Tab hat nur eine Seite);
   das Ursprungs-Etikett aktualisiert sich beim Zurückkehren (visibilitychange + alle 3 s „holen_done“). Keine
   eBay-Abfragen mehr über die Userscripts-App. Test: test/sch/verkauft.html.
   iPhone 14.12. 00:17: Wert geholt und am Angebot angezeigt (Charizard V SWSH050 PSA 10: eBay 85,28 € aus 30).
   window.close() greift in Safari nicht; Zurückwischen schließt den Tab und springt zum Angebot – Nutzer: „so passt es“.
   v0.3.1: Schließversuch entfernt, Hinweis im eBay-Tab und Etikett-Text sagen „vom linken Rand nach rechts wischen“.
   v0.4.0 (Nutzer 14.12.: „Vinted als Nächstes“): Vinted-Adapter. Karten über data-testid „<präfix>-<id>“ +
   --overlay-link (Titel im title-Attribut „Titel, marke: …, zustand: …“), --price-text, --description-title (Marke →
   Spiel-Hinweis), --breakdown (Preis inkl. Vinted-Gebühr); Artikelseite item-page-summary-plugin h1, item-price,
   item-sidebar-price-container. Vergleich mit Artikelpreis, Gebühr als Hinweis. Neu gezeichnete Karten bekommen ihr
   Etikett zurück. Slabs über „eBay-Wert holen“. Tests: test/vinted/liste.html, test/vinted/artikel.html.
   v0.4.1 (Nutzer 14.12.: „eBay-Wert holen“ nur Alternative, Hauptweg soll wie auf eBay sein; Auswahl: „Direkt fragen
   wie auf eBay“, nur Vinted): Vinted fragt eBay direkt über GM.xmlHttpRequest (Artikelseite automatisch, Liste per
   Antippen, gemeinsame Drosselung). Abweisung (403/Sperre/Captcha) oder fehlende Anmeldung → offsite_off:Vinted
   30 Tage, keine eBay-Pause, Ausweichweg „eBay-Wert holen“ mit Grund. Kleinanzeigen bleibt beim Link.
   iPhone 14.12.: Direktabfrage von Vinted aus klappt („jetzt lädt es davor“) – anders als am 13.12. von Kleinanzeigen (403).
   v0.4.3 (Nutzer 14.12.: „Kleinanzeigen auch direkt versuchen“): Direktabfrage auch auf Kleinanzeigen (neuer Schalter
   offsite_off:Kleinanzeigen, die alte Abschaltung vom 13.12. gilt nicht mehr). iPhone 14.12. 00:53 bestätigt:
   Pikachu McDonald's 020/M-P PSA 10 lädt beim Öffnen der Anzeige von selbst (eBay 82,40 € aus den 5 neuesten von 38).
   Nächste Kleinigkeit: Titel in der Verkaufsliste werden hart nach 60 Zeichen abgeschnitten („… PSA 1“ statt „PSA 10“)
   → am Wortende kürzen und „…“ anhängen (mit dem nächsten Update).
   v0.4.2 (Nutzer 14.12., Mew ex 30C 152 PSA 10 auf Vinted: Median 380 € obwohl günstigere Verkäufe → „die letzten
   3–5 Verkäufe zusammenrechnen“): eBay-Wert = Durchschnitt der neuesten (höchstens) 5 Verkäufe, sortiert nach
   Verkaufsdatum (auch über beide Suchen); Preisvorschläge zählen nicht (eBay zeigt nur den alten Angebotspreis).
   Beispiel: 299,99 + 380 + 380 → 353,33 € statt 380 €.
   v0.5.0 (Nutzer 14.12.: „Online-Shops“, Auswahl aus meiner Liste + Yugimon): KaraCardz, Bayzing, Lotticards, Cardcat,
   Yugimon, Gate to the Games, Card-Corner, Cardcosmos, TRADER. Eine Erkennung für Shopify/JTL/WooCommerce
   (JSON-LD bzw. Mikrodaten auf der Artikelseite, Produktkacheln in Listen), Direktabfrage eBay wie auf Vinted,
   Shops „quiet“ (Sealed/Unbekanntes ohne Etikett, nicht zugeordnete RAW-Karten nur auf Antippen). Live geprüft
   (Skript in die echten Seiten geladen, ohne eBay-Abfragen): alle Shops außer TRADER (dort keine Pokémon-Einzelkarten
   gefunden). Dazu: Titel in der Verkaufsliste am Wortende gekürzt, Topps Value/Hobby/Blaster-Box = Sealed.
   iPhone 14.12.: Yugimon klappt; die anderen Shops testet der Nutzer noch.
   v0.5.1 (iPhone 14.12., KaraCardz Hiroshima's Pikachu 261/SV-P PSA 10 für 210 €: Wert 249,17 € statt ~190 €, weil ein
   Sammelverkauf „Tohoku Hiroshima Fukuoka Pikachu 260 261 289“ für 471 € mitzählte): Verkäufe mit 3+ Kartennummern
   im Titel zählen nicht, dazu Ausreißer (> 1,8× bzw. < 0,5× Median der neuesten 10, ab 4 Verkäufen) markiert und
   übersprungen. Testfall ?verkauft=pika: 192,72 € (5) · +9 %.
   Whatnot (Nutzer 14.12.: „nur in der App“ → geprüft: Live-Shows am Handy nur in der App, Suche „Produkte“ und
   Angebotsseiten im Browser ohne Login; Nutzer: „Ja, bau es für die Produkte ein“) → v0.6.0: Kacheln
   [data-testid=listing-card], Angebotsseite listing-title + Produktdetails-Tabelle, Startpreis (Vorabgebot, 1 €) und
   Yen ohne Vergleich, Pokémon ohne Hinweis nur mit Katalogtreffer. Dazu Erkennung „[SV-P 261]“/„M-P 020“
   (japanische Promos, Nummer hinter dem Kürzel). OFFEN: am iPhone bestätigen; Teilen-Link aus der Whatnot-App testen.
   Damit sind alle geplanten Plattformen drin (eBay, Kleinanzeigen, Vinted, Shops, Whatnot-Produkte).
   iPhone 14.12. 02:46: Whatnot geht (Toedscool AR #080 PSA 10, eBay-Wert lädt selbst). Nutzer: „jetzt an die generelle
   Verbesserung, weil noch Karten falsch sind in der Preisanfrage“. Fall: Toedscool #080 zählte Gastly #080, Magikarp #080
   und One Piece Luffy P-080 (89,79 € statt ~20–57 €, echter Toedscool-Verkauf als Ausreißer aussortiert).
   v0.6.1: Verkaufsfilter verlangt gleichen Kartennamen (EN/DE; nur bei nur-japanischem Katalognamen nicht), gleiches Spiel,
   gleiche Variante (One Piece normal/Alt Art/Manga/SP/Treasure; Pokémon 1. Edition, Shadowless, Reverse Holo).
   Neue Testsammlung tools/test_verkauf.js (echte Fälle, 33/33). Weitere Fehlfälle dort eintragen.
   iPhone 14.12. 03:23, Whatnot „Sword & Shield Vstar Universe Fa/Electivire …“ (ohne Nummer, kein Katalogtreffer): Suche
   verlor den Namen („sword shield vstar universe fa PSA 10“), gezählt Charizard/Riolu/Suicune → 89,36 €. v0.6.2: Suche
   ohne Katalogtreffer mit Pokémon-Name zuerst, ohne doppelte Wörter und Ära („Sword & Shield“); Filter verlangt dann
   den Namen oder sein DE/EN-Gegenstück (Electivire ↔ Elevoltek). test_verkauf 41/41.
   v0.6.3 (Nutzer-Entscheid 14.12., Limit am iPhone erreicht): höchstens 50 statt 20 eBay-Abfragen pro Stunde (ab v0.8.4: 100, Nutzer-Entscheid 14.12. im Chrome-Testlauf, ohne Abweisung bei 50/h);
   8 s Abstand und die gestaffelte Pause nach einer Abweisung bleiben.
   v0.7.0 (Nutzer-Entscheide 14.12.): eBay-Werte 5 Tage speichern + „Neu laden“; Spanne und Alter des neuesten
   Verkaufs im Etikett; Set-Prüfung (Jahr ±1, fremdes Set mit gleicher Karte/Nummer; 1.162 Name+Nummer-Paare gibt es
   in mehreren Sets); Ersatzwert aus der nächsten Note (3. Suche nur dann, gestrichelt orange, ohne Vergleich);
   Ankauf-Grenze 75–80 % vom Marktwert mit „✓ lohnt“ (Angebot + Versand, Vinted mit Käuferschutz).
   Anleitungsseite index.html (GitHub Pages, neutral ohne Shop-Bezug). test_verkauf 59/59.
   v0.7.1 (Nutzer 14.12.: „alles noch in eine Chrome-Erweiterung für den PC“): chrome-erweiterung/ (MV3) und
   kartenpreis-check-chrome.zip aus demselben Bau; GM-Ersatz über Hintergrund-Abrufe + chrome.storage; Symbol zeigt
   „neu“ bei neuer Version (kein Selbst-Update ohne Chrome Web Store, der einmalig 5 $ kostet).
   v0.7.2 (Nutzer 14.12., Punkte 4+5): Sprache aus dem Set (nur-JP-Karten ohne Sprachangabe → ja, langFromSet),
   Sondernoten als eigene Stufe (gradeKey 10,2 Pristine / 10,3 Black Label / 10,4 Perfect). test_verkauf 88/88.
   v0.7.3 (Nutzer 14.12.: „optimieren wir es maximal“, Anleitung immer mitpflegen): japanische Sets ohne TCGdex-
   Kartenliste über Kürzel/Set-Namen/Nummer + Namen (emptySetMatch), One-Piece-Code getrennt, Fremdwährung per
   EZB-Kurs. test_verkauf 105/105, test_titel: Pokémon erkannt 56 → 58, One Piece 27 → 29.
   v0.7.4 (iPhone-Bilder 14.12.): Celebi ≠ Celebration, Pokémon ohne „Pokémon“ im Titel (Name + Nummer/Kürzel),
   gedruckte Nummer in der Suche. test_verkauf 111/111.
   v0.7.5 (Nutzer 14.12.: „Maximal-Gebotsangabe, dass wir noch in unserer Range sind“): max. Gebot/Preis =
   80 % Marktwert − Versand (Vinted: − Käuferschutz), in Zeile 2 und den Details (dort auch 75 %).
   v0.7.6 (Nutzer 14.12.: Beobachtungsliste ohne Etiketten): ebayCards() für /mye/-Seiten über /itm/-Links;
   Aufbau der echten Seite nur geschätzt (Testseite test/mye/beobachtungsliste.html), Rückmeldung abwarten.
   v0.7.7 (Nutzer 15.12.: „dass wirklich nur die richtige Karte zugeordnet wird, bei Topps aufs Jahr und die Nummerierung
   achten“): strenger Topps-Filter, Pokémon-Varianten (Stamp …), Pseudo-Noten, Mehrheitsprüfung, Ausreißer ab 3.
   test_verkauf 175/175.
   v0.7.8 (Nutzer 15.12.: weitere kostenlose Preisquellen für Topps; 130point geprüft: ganze Seite hinter Cloudflare,
   nur US, kein Abruf → „Option 2“): eBay.com-Ersatz + Links SportsCardsPro/130point/PSA. Echte eBay.com-Abfrage
   am iPhone noch ungetestet (Anmeldung, Seitenaufbau, Dollar-Anzeige).
   v0.7.9 (iPhone 15.12. Neuer Simplicidad /5, Kimmich Chrome Bayern Green Auto): Namen aus Großbuchstaben-Titeln, bessere
   Such-Links, eBay.com-Link + Abweisungsgrund. eBay.com wies am iPhone gleich die 1. Abfrage ab (vermutlich 403 wie eBay.de
   von fremden Seiten am 13.12.) → Vorschlag an Nutzer: USA-Wert über einen eBay.com-Tab holen (wie „eBay-Wert holen“).
   Entscheid 13.12.: Suchlisten laden neue eBay-Werte weiterhin nur per Antippen (kein Auto-Laden)
   v0.8.0 (14.12., Nutzer: „gezielte Tests … Suche, Auffindbarkeit, Zuordnung maximal optimieren“, Chrome-Erweiterung am PC):
   4 Suchlisten ausgewertet (~240 Titel → test/titel.txt), 9 Werte live angetippt. eBay.de per Erweiterung ok, eBay.com 403,
   Artikelseite ok (Versand „Gratis“ fehlte). Fehler: Krabby 1. Edition ← englische Unlimited, OP-Codes aus Set + Nummer falsch,
   Suchen ohne Namen, Sequential/Complete-Set als Einzelkarte, Topps-Namen mit Insert-Wörtern. test_verkauf 201/201.
   v0.8.1 (Nutzer 14.12.: 403 am iPhone nach Neuladen oft weg; Entscheid „Ja, bau beides ein“): 403 → genau 1 Wiederholung,
   erst dann Pause; Artikelseite fragt 2,5 s nach dem Laden. Geprüft auf test/sperre.html (?einmal und dauerhaft) und itm.
   v0.8.2 (Nutzer 14.12. „Ja, bau das automatische Neuladen ein“): Erweiterung lädt sich bei neuer Version im Ordner selbst
   neu (alle 2 min), alte offene Seiten zeigen einen Hinweis.
   v0.8.3 (14.12.): nur Versionssprung als Test. Nach dem Hand-Neuladen auf 0.8.2 lokal gebaut, nach 2½ min lief im
   echten Chrome 0.8.3 (Etikett-Fußzeile auf eBay) → Selbst-Neuladen geprüft.
   v0.8.4 (Nutzer 14.12.: Limit erhöhen, wenn unproblematisch): 100 eBay-Abfragen/h. v0.8.5 (Nutzer 14.12.: voller Testlauf
   eBay, Fehler festhalten und optimieren): Korrekturen aus dem Chrome-Testlauf (siehe CHANGELOG „v0.8.4/0.8.5“).
   v0.8.6–0.8.11 (Nutzer 14.12.: Ideen 1–5 umsetzen, dann gezielt genauste Tests aller Karten/Varianten, Gefundenes gleich
   breit mit optimieren): siehe CHANGELOG „v0.8.6–0.8.11“.
   v0.9.0 (Nutzer 14.12.: SportsCardsPro-Preis per Klick übernehmen und zurück zu eBay, 5 Tage speichern): siehe README
   „Seit v0.9.0“.
   v0.9.5–0.9.8 (Nutzer 15.12.: 130point genauso übernehmen, Prüfung hat der Nutzer selbst bestätigt): siehe README
   „Seit v0.9.5–0.9.8“.
   v0.9.9–0.9.10 (Nutzer 15.12.: beide Quellen übernommen → 130point Hauptwert, SportsCardsPro als Vergleich, ab 25 % Abstand
   Warnung und niedrigerer Wert): siehe CHANGELOG „v0.9.9–0.9.10“.
   v0.9.11–0.9.12 (Nutzer 15.12.: Optimierung starten, erst Teil A „falsche Werte“ abschließen): A1–A6 erledigt, siehe README
   „Seit v0.9.11–0.9.12“.
   v0.9.13–0.9.15 (Nutzer 15.12.: weiter mit B „fehlende Etiketten“): B7–B9 erledigt, siehe CHANGELOG „v0.9.13–0.9.15“.
   v0.9.16–0.9.18 (Nutzer 15.12.: „weiter mit C“): C10 + C11 erledigt, siehe CHANGELOG „v0.9.16–0.9.18“.
   v0.9.19 (Nutzer 15.12., vor D): One-Piece-Versionen mit derselben Nummer global getrennt, siehe CHANGELOG „v0.9.19“.
   v0.9.20 (Nutzer 15.12.: „Alles aus D bitte optimal umsetzen“): D1–D6 erledigt, siehe CHANGELOG „v0.9.20“.
   v0.9.21 (iPhone 15.12.): neue eBay-Merkmalnamen (Zertifikat, Grader, Note), Versionsgrund in der Liste.
   v0.9.22 (Chrome live 15.12.): „Preise uneinheitlich“ bei zwei Preisgruppen, „Portgas D. Ace PSA 10“ nicht mehr Grader ACE.
   v1.0.0 (Nutzer 15.12.: E starten, alles selbst live in Chrome testen): Etikett/Details kompakter, Anleitung gestrafft,
   README als Beschreibung, Änderungen in CHANGELOG.md (früher „Seit v…“-Abschnitte im README).
   v1.0.1 (Chrome live 15.12.): Set-Name ohne Nummer („151 Glurak SIR“) zählte andere Glurak-Karten → `setHint`.
   v1.0.2: Pokémon ohne Nummer mit mehreren passenden Karten im Set → grau „⚠ Nr. fehlt“ (statt gelb/rot mit max. Gebot).
   v1.2.0 (Nutzer 15.12.: „maximale Effizienz“): 130point/SportsCardsPro als Prüfung bei wenigen eBay.de-Verkäufen.
   v1.1.0 (iPhone 15.12.: „sieht immer noch sehr gleich aus“): sichtbar neues Etikett/Details, Cardmarket-Link bei Slabs.
   v1.0.3 (F): Topps-Sealed bei TRADER, „Ankauf bis“ mit Cent unter 20 €; F-Prüfungen abgeschlossen (siehe unten).
   v1.3.1 (Nutzer 15.12.: „letzte Neuerung … final“): PriceCharting für Pokémon-/One-Piece-Slabs (ein Antippen, Karte und
   Variante automatisch), vor 130point; Stichprobe Slabs mit 4 Korrekturen. **Funktionsumfang final** (siehe unten).
   v1.4.2 (Nutzer 15.12.: Ideen 1–3 „noch umsetzen … dann einfrieren und auf Fehlersuche gehen“): PriceCharting/
   SportsCardsPro mit Einzelverkäufen und Durchschnitt, Kartenseite für alle Noten gemerkt, Preisverlauf ↑/↓ mit
   aufklappbaren Monatswerten; Anleitung für Tester. **Eingefroren: nur noch Fehlersuche** (siehe unten).
   v1.4.4 (iPhone 15.12., 2 Meldungen): „3rd Ann“ = Jubiläum, Aktions-Drucke getrennt, „Alt Leader“/„(V.2)“ = Alt Art
   (PriceCharting wählte die normale Karte), „Pristine Gold“ = Beckett-Etikett, „500 Years“ keine Nummer, US-Knöpfe bei
   „andere Sprache“.
   v1.4.6 (iPhone 16.12.): OP-Nachdrucke aus OP14–OP16/EB03 und fremde Set-Kürzel; Pokémon-Slabs ohne „Pokémon“ (Ho-Oh, Promo ohne Nummer).
   v1.4.5 (iPhone 16.12.): Silver-/Gold-Drucke bei One Piece nur unter sich (Shanks Silver SP bekam die OP09-SP).

### Funktionsumfang final (15.12.2026, v1.3.1)
Neue Funktionen nur noch auf ausdrücklichen Wunsch. Weiterentwickeln auf dieser Basis: Aufbau und Erweiterungspunkte im
README („Entwicklung“ → „Aufbau“), jede Korrektur mit Testfall in `tools/test_verkauf.js`, Titel-Diff vor/nach jeder
Änderung leer halten, Anleitung `index.html` + CHANGELOG mitpflegen. Die drei gesammelten Ideen (PriceCharting-
Einzelverkäufe, Kartenseite je Karte, Preisverlauf) sind in v1.4.2 umgesetzt.

### Eingefroren, Fehlersuche (ab 15.12.2026, v1.4.2)
Keine neuen Funktionen. Der Nutzer und ein Tester (Link zur Anleitung) melden Zuordnungsfehler mit Bildschirmfoto von
Etikett und Details, Angebotslink und einem Satz, was falsch ist. Ablauf je Meldung: Fall in `tools/test_verkauf.js`
(bzw. `tools/titel.txt`), Korrektur in `src/engine.js`, alle Tests + Titel-Diff, Patch-Version (1.4.x), CHANGELOG,
Installationslink mit Version an den Nutzer.
8. Feinschliff: Zustandsabschläge, Varianten (Reverse Holo, Parallel, Manga), Lücken im japanischen Katalog

### Offen vor 1.0 (Gesamttest 15.12., v0.9.10, Chrome live + Offline-Tests)
Getestet: eBay-Suchlisten (Pokémon DE/EN/JP RAW + Slabs, One Piece RAW + Slab, Topps), eBay-Artikelseite, Beobachtungsliste,
Kleinanzeigen, Vinted (Liste + Artikel), Whatnot, 9 Shops, Konsole, Rechenzeit, Datenmengen. 274/274 Tests, Titel-Diff leer.

A – falsche Werte (zuerst) – ERLEDIGT in v0.9.11–0.9.12:
1. Vintage-WOTC ohne „1st Edition“: Cardmarket-Trend mischt 1. Edition/Shadowless/Unlimited und Sprachen
   (Dragonir 18/102 DE 20,95 €, Digdri 19/102 14,67 € bei ab-Preis 0,49 €) → „✓ lohnt“, max. Gebot 15 € zu hoch.
2. Pokémon ohne Katalogtreffer (Trainer, JP-Lücken): Verkaufsfilter prüft nur die Nummer → Jacq SAR 104/078 sv1S zählte
   Pepper SAR 104/078 sv1V. Name und Set-Code (sv1S ≠ sv1V) mit prüfen.
3. Grader „Gradify“ fehlt: „Gradify 10 … Perfekt“ = RAW (CM 319 €, ✓ lohnt bei 1 €), „… Pristine“ = Note unklar.
4. Kleinanzeigen: Slab nur in der Beschreibung („Slab CGC 10 Pristine“) → RAW-Wert 1,71 €. Vorschautext mit prüfen.
5. One Piece Turnier-/Preiskarten (Treasure Cup, Top 64, Winner, Judge …): normaler Druck genommen
   (OP16-015 Treasure Cup Top 64 für 1.000 € → 0,89 € rot). Als Sonderdruck behandeln.
6. One Piece Jubiläum/Anniversary-Slabs: Verkäufe ohne „Anniversary“ zählen mit (hier nur als Ausreißer gerettet).

B – fehlende Etiketten – ERLEDIGT in v0.9.13–0.9.15:
7. Beobachtungsliste: eBay baut die Liste ~1–4 s nach dem Laden neu auf → erste sichtbare Angebote verlieren das Etikett
   und bekommen keins mehr (`data-kpc` bleibt am LI). Fehlende Etiketten neu setzen.
8. Listen: Einzelkarte ohne Nummer („Glurak VMAX 330 KP Holo Deutsch“) bekommt still nichts → evtl. kleines „? Nr. fehlt“.
9. Kleinigkeiten: Cardcat-Startseiten-Karussell ohne Etiketten; „Coin Set“ (Cardcosmos) zeigt „Sprache nicht unterstützt“
   statt nichts; „ST13-003L“ nicht erkannt; Vinted „Glurak ex (MEW 199) Glutexo und Glumanda“ als Einzelkarte.
   Neu beim A-Test: Kleinanzeigen-Sammelanzeigen „Pokemon Karten Slabs PSA 9/10 CGC 10“ (→ „PSA 9“), „Pokemon Karten CGC graded
   Slabs“ (→ „Grader/Note unklar“), „CGC 10 – Bisasam Schiggy …“ (2 Pokémon) als Einzelkarte statt Sammelangebot.

C – Tempo/Datenmenge – ERLEDIGT in v0.9.16–0.9.18:
10. Slab-Werte: 8 s Abstand + 2–3 Abfragen je Karte → 3 Karten nacheinander 1,5 / 25 / 33 s. Idee: Wert nach der
    1. Abfrage schon zeigen, 2. Abfrage verfeinert (gleiche eBay-Last).
11. One-Piece-Daten 5,3 MB ungepackt (Cardmarket-S3 ohne gzip), je Seite eigener Speicher (eBay, Kleinanzeigen, Vinted …),
    Preise alle 20 h. Idee: tägliche kompakte Datei im Repo (GitHub-Action, gzip ~0,2–0,4 MB). Pokémon-Index 357 KB gzip
    ebenfalls je Seite.
12. Rechenzeit unkritisch (0,44 ms/Titel am PC, langsamster 16 ms: Promo-Titel).

D – Ideen – ERLEDIGT in v0.9.20 (neu geplant nach v0.9.19, Nutzer: alles umsetzen):
D1. Aussortierte Verkäufe anderer Versionen in den Details benennen („5 Verkäufe anderer Versionen nicht gezählt“).
D2. Zertifikatsnummer → Link zur Prüfseite (PSA, CGC, BGS), nur Link.
D3. Slab ohne Verkäufe: Cardmarket-RAW-Wert grau als Richtwert (kein Vergleich, kein max. Gebot).
D4. 130point-Übernahme auch für Pokémon- und One-Piece-Slabs (130point führt alle Karten).
D5. Cardmarket-Link: direkt zur Karte geht nicht (keine Adresse je Produkt-ID, pokemontcg.io-Weiterleitung ~40 % Fehler)
    → Pokémon-Suche mit Name + Kartennummer, „nur Name“ als Rückfall. Am iPhone prüfen, ob Cardmarket die Nummer findet.
D6. „? Nr. fehlt“ nur auf Angebotsseiten.

E – 1.0-Feinschliff – ERLEDIGT in v1.0.0: Etikett am iPhone 3 statt 4 Zeilen (ab 100 € ohne Cent, „wenig Daten“ in Zeile 2),
    Verkaufsliste kompakt (Datum kurz, Titel max. 2 Zeilen, Grund eigene Zeile), Anleitung 4.894 → 2.874 Wörter (Einzelheiten
    aufklappbar), README als Beschreibung, CHANGELOG.md.

F – ERLEDIGT in v1.0.3 (Chrome live 15.12.): SCP → 130point läuft (auch mit neuer 130point-Startseite), Gate to the Games ok,
    TRADER nur Sealed (dort Topps-Sealed-Etiketten behoben). Offen nur am iPhone durch den Nutzer: „Cardmarket (diese Karte)“
    einmal antippen (Cloudflare verhindert die Prüfung am PC). Ursprüngliche Punkte:
    iPhone-Ansicht und Userscripts-Freigabe für sportscardspro.com/130point.com;
    SCP+130point „✓ übereinstimmend“ noch nicht live gesehen; Gate to the Games zeigt ohne Cookie-Zustimmung keinen Inhalt;
    Trader-Online führt keine Pokémon-Einzelkarten (nur Sealed).

---

## Ergebnis Schritt 4 (13.12.2026)

- **Repo:** https://github.com/niks-zu-holen/kartenpreis-check (öffentlich, enthält keine Cardmarket-Preisdaten)
- **Installations-/Update-Adresse:** `https://raw.githubusercontent.com/niks-zu-holen/kartenpreis-check/main/kartenpreis.user.js`
- **Automatik:** GitHub Actions baut den Pokémon-Katalog jeden Montag neu und speichert ihn nur bei Änderungen
  (erster Lauf erfolgreich).
- **Etikett:** grün (mehr als 10 % unter Markt), gelb (±10 %), rot (darüber), grau (Info/laden). Antippen öffnet Details
  mit Trend, Ø 30/7 Tage, ab-Preis, Zustandsabschlag, Versand und Links zu Cardmarket und eBay-Verkäufen.
- **Daten auf dem iPhone:** einmalig ca. 6 MB (Pokémon-Katalog 1,3 MB, One-Piece-Preisliste), danach im Speicher der
  Seite; Pokémon-Katalog 7 Tage, One-Piece-Preise 20 h, Kartenpreise 12 h, eBay-Verkäufe 12 h.
- **eBay-Verkäufe** in Suchlisten nur per Antippen (damit eBay das Konto nicht als Bot einstuft), auf Artikelseiten
  automatisch. Artikelmerkmale (Zustand, Grader, Note, Sprache, Kartennummer) werden auf Artikelseiten mitgelesen.
- **Test** mit nachgebauter eBay-Suchseite (`test/fixture_suche.html`, Server `kartenpreis-test` Port 8790):
  Pokémon DE/EN/JP, One Piece Alt Art, PSA-Slab, Topps und Sammelangebot verhalten sich wie geplant.
- **Neue Version veröffentlichen:** `@version` in `src/header.js` erhöhen → `node tools/baue_userscript.mjs` → commit + push.
  Ohne höhere Versionsnummer lädt das iPhone kein Update.

## Ergebnis Schritt 3 (13.12.2026)

**Test:** 111 echte eBay.de-Titel (`test/titel.txt`), Ergebnisse in `test/ergebnis_mit_preisen.txt`.

| | Anzahl |
|---|---|
| Pokémon-Einzelkarten sicher zugeordnet | **53 von 61** |
| One-Piece-Karten zugeordnet | **25 von 27** (1× chinesische Karte, 1× Fremd-Slab ohne Kartencode) |
| Topps → Suchbegriffe für eBay-Verkäufe | 11 von 11 |
| Sammelangebote / Sealed korrekt aussortiert | 10 |

- **Slab-Noten trotz Grader-Spam:** „AOG 9 no PSA BGS CGC 10“ → AOG 9, „CGC 9 PSA BGS AOG“ → CGC 9,
  „Beckett BGS 9,5“ → BGS 9.5. Bei widersprüchlichen Angaben steht „Note unsicher“.
- **Japanisch:** über Set-Kürzel (sm11b, s12a, SV2a, M2a …) und Nummer, inkl. japanischer Cardmarket-Preise.
- **Nicht zugeordnet (8):** Lücken im TCGdex-Katalog (z. B. japanische Sets CP6, S4a), chinesische Karten,
  Vintage-JP ohne Kartennummer. Slabs davon laufen trotzdem über eBay-Verkäufe.
- **One Piece:** Normal und Parallel werden sicher getrennt. Bei SP-/Wanted-/Manga-Versionen mit mehreren Drucken
  zeigt das Etikett ehrlich eine Preisspanne statt eines falschen Einzelwerts.
- **Beispiel mit Live-Preis:** „Glurak VSTAR Promo SWSH262 Deutsch“ für 40,00 € → Cardmarket-Trend 89,69 € →
  **−55 %, grün**. „Hoopa ex 098/182 English NM“ für 5,99 € → Trend 0,79 € → **+658 %, rot**.

## Dateien

| Pfad | Inhalt |
|---|---|
| `src/engine.js` | Erkennung: Spiel, Sprache, Zustand, Grader + Note, Karten-Zuordnung, eBay-Suchbegriffe |
| `tools/baue_pokemon_index.mjs` | baut `data/pokemon_index.json` (410 Sets, 34.800 Karten, DE/EN/JP, ohne Preise) |
| `tools/test_titel.js` | Testlauf: `node tools/test_titel.js --preise` |
| `src/app.js` | Laufzeit im Browser: Daten laden und zwischenspeichern, Etiketten auf eBay.de |
| `src/header.js` | Userscript-Kopf (Version, Berechtigungen, Update-Adresse) |
| `tools/baue_userscript.mjs` | baut `kartenpreis.user.js` aus header + engine + app |
| `kartenpreis.user.js` | fertiges Skript zum Installieren |
| `.github/workflows/katalog.yml` | wöchentliche Katalog-Aktualisierung |
| `test/fixture_suche.html` | nachgebaute eBay-Suchseite zum Testen im Browser |
| `test/titel.txt` | echte eBay-Titel als Testmaterial |
