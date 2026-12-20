# Änderungen

Neueste zuerst. Die Anleitung für Nutzer: https://niks-zu-holen.github.io/kartenpreis-check/ (Datei `index.html`).
Ältere Schritte (v0.1–v0.6, 13./14.12.2026) stehen in `PLAN.md`.

## 1.4.64 (20.12.2026) · Icognito und Unown

- Für EX Verborgene Mächte und EX Unseen Forces erkennt der Check A bis Z, ! und ? mit Setbeleg oder gedruckter Nummer wie A/28. Verkäufe anderer Zeichen oder anderer Reihen werden getrennt.
- Bei nummerierten Karten wie Icognito X 30/105 bleibt X ein Namensbestandteil. Bei Widersprüchen zwischen Buchstabe und Nummer entfällt der Kaufwert.
- Bei mehreren belegten Nummern derselben Karte bleibt die Fotoauswahl verfügbar, etwa für Icognito VSTAR aus Silberne Sturmwinde. 1.4.62 und 1.4.63 waren lokale Zwischenstände.

## 1.4.61 (20.12.2026) · Pokémon-Kartennummern mit Buchstaben

- Der Check unterscheidet beispielsweise Entoron 50a und 50b aus Aquapolis sowie Jirachi XY67 und XY67a. Nummern mit führenden Nullen und abweichender Großschreibung bleiben vergleichbar.
- Fehlt die Nummer im Angebot, werden konkurrierende Nummern vor dem Preisvergleich geprüft. Bei unterschiedlichen Varianten entfällt der Kaufwert. 1.4.60 war ein lokaler Zwischenstand.

## 1.4.59 (19.12.2026) · Pokémon-Kartennummern und Jubiläumsdrucke

- TCG Classic von 2023 bleibt ohne Katalogpreis. Die Verkaufssuche berücksichtigt Decknummer und Gesamtzahl. Bei Jubiläumskarten werden Originalnummer und Nummer des Nachdrucks unterschieden.
- Bei japanischen TCG-Classic-Karten mit /032 bleibt die Erkennung über Set, Namen und Nummer möglich. Eine gleiche Setgröße bei CP3 reicht für eine Zuordnung zu CP3 nicht aus.
- Bei widersprüchlichen Jahren und Jubiläumsangaben entfällt die Bewertung. 1.4.57 und 1.4.58 waren lokale Zwischenstände.
- Bei Nummer/Gesamt zählt nur die vordere Nummer als Kartennummer. Das verhindert Verwechslungen bei XY, deutschen EX-Sets und Black Star Promos. Bei eindeutigem Promo-Code und passendem Artnamen darf der Motivzusatz fehlen.
- Bei deutschen Angeboten für das 30. Jubiläum kann eine eindeutige Karte ohne Nummer erkannt werden. Bei japanischen Titeln werden auch ausgeschriebene japanische Kartennamen zusammen mit Set und Nummer geprüft.

## 1.4.56 (18.12.2026) · Preisfeld auf der eBay-Artikelseite

- Entfernt eBay beim Neuaufbau des Preisbereichs die Anzeige, setzt der Check sie für unveränderte Angebote wieder ein. Eine laufende Abfrage bleibt dabei erhalten. Geänderte Angebotsdaten werden neu geprüft.

## 1.4.55 (18.12.2026) · Härtetest für gleich aussehende Drucke

- One Piece trennt Pre-Errata, Errata und Verkäufe ohne Angabe zur Textfassung. Bei einer ausdrücklich genannten Textfassung entfällt der allgemeine Cardmarket-Preis.
- Bei 19 SVP-Promos fragt die Fotoauswahl nach dem Pokémon-Center-Stempel, wenn er bei englischer oder fehlender Sprachangabe offenbleibt. Ein unklarer Vergleichsverkauf belegt keinen der beiden Drucke.
- ETB kann die Herkunft einer nummerierten, gestempelten Promo bezeichnen. Versiegelte Boxen bleiben ausgeschlossen. „Iron Bundle“ wird als Pokémon-Name erkannt.
- Topps erkennt mehrere Drucke wie „/99 Green + /150 Blue + Base“ als Sammelangebot.
- 1.4.54 war ein lokaler Prüfstand. Der neue Härtetest umfasst 3.956 künstliche Vergleiche und Sicherheitsprüfungen.

## 1.4.53 (18.12.2026) · Kartennummern, Slabs und Sonderdrucke

- Pokémon berücksichtigt auch fremdsprachige Felder wie „Kaartnummer“. Ohne belegte Nummer gibt es bei Verkäufen verschiedener Nummern keinen Kaufwert. Bei widersprüchlichen Ballmustern nennt die Warnung jetzt den Grund.
- One Piece trennt College Basketball und US Voyage von regulären Drucken. Bei ungegradeten Promos mit mehreren möglichen Drucken zeigt der Check nur die Spanne aller Drucke.
- Bei „PSA AGS 9.5“ gehört die Note zu AGS. Angebote wie „PSA 10 / 9“ werden aus dem Einzelvergleich ausgeschlossen.
- Topps unterscheidet bei Formel 1 Fahrer, Team, Jahrgang, Motiv und Nummer. „Inside Trax IT1“ ist eine eigene Nummer. Auch „#IT-1“ zählt als Nummer und lässt die Sprache offen. Logofractor ist ein eigenes Muster.
- Die Versionen 1.4.50 bis 1.4.52 waren lokale Prüfstände.

## 1.4.49 (18.12.2026) · Sprache bei One-Piece-Slabs und Druckvarianten

- Für One-Piece-Slabs müssen Angebot und Verkauf eine eindeutige, übereinstimmende Sprache haben. Beim Angebot können die Artikelmerkmale eine fehlende Angabe ergänzen. Bei Widersprüchen entfällt der Kaufwert. Alte Verkäufe werden beim Lesen neu gefiltert.
- Bei Pokémon verhindern eindeutige Widersprüche zwischen Titel und Kartenname oder Edition einen Kaufwert. Nach dem Öffnen kennt die Trefferliste die Merkmale desselben Artikels.
- „Customer Card“ und weitere Custom-Schreibweisen lösen bei allen drei Marken eine Warnung aus. Ein späteres „PSA 10“ wird auch bei vorangestelltem „PSA“ erkannt.
- Bei Topps sind Pixel und National Chicago eigene Merkmale. Die Messebezeichnung gehört nicht zum Spielernamen.
- 1.4.47 und 1.4.48 waren lokale Prüfstände.

## 1.4.46 (18.12.2026) · Signaturen im Kartentitel

- Pokémon mit Signaturhinweis erhalten keinen regulären Kaufwert. Das gilt auch für RAW-Karten und für Slabs mit zweiter Note wie „BGS 8.5 Auto 10“.
- Bei allen drei Marken bleiben Verkäufe mit Signaturhinweis aus dem Vergleich für reguläre Karten heraus. „Nicht signiert“ und „non-auto“ gelten als Verneinung. Bei One Piece und Topps bleibt der Vergleich von Signaturvarianten untereinander möglich.

## 1.4.45 (18.12.2026) · Topps-Fußballsaisons

- „UCL 2024 25“ mit eigener Kartennummer wie #17 wird als Saison 2024/25 gelesen. Die Vorsaison konnte bisher bei derselben Nummer in der Verkaufsliste erscheinen. Eine lose Kartennummer oder eine Nummerierung wie 25/50 bleibt erhalten.

## 1.4.44 (18.12.2026) · Pokémon-Nummer am Foto prüfen

- Wenn das Pokémon und sein Set feststehen und mehrere passende Kartennummern im Katalog stehen, lässt sich die fehlende Nummer am Foto auswählen. Die Auswahl funktioniert für RAW und Slabs auf eBay. Eine eindeutige Nummer im Titel hat Vorrang. Die Auswahl berücksichtigt Formen wie V und VMAX sowie die Namen auf Tag-Team-Karten.
- Bei Pokémon GO mit bekannter westlicher Kartensprache und bei gleichnamigen Pokémon und Sets wie Arceus greift die zusätzliche Prüfung des Setnamens. Ein widersprechender japanischer Setcode verhindert die Nummernauswahl. 1.4.42 und 1.4.43 waren interne Teststände.

## 1.4.41 (18.12.2026) · Seltene Topps-Varianten

- Wenn das Angebot eine Angabe offenlässt, bleiben auch seltene Varianten wählbar. Eine häufigere oder günstigere Karte konnte sie bisher verdrängen. Unterschiedliche nummerierte Auflagen derselben Farbe lassen sich getrennt auswählen. Preisvorschläge begründen keine Auswahl.

## 1.4.40 (18.12.2026) · Topps Japan Edition

- Die Japan Edition zählt nur mit entsprechend gekennzeichneten Verkäufen. Auch „Japan Ed.“ und „Japanese Edition“ werden erkannt. Vor dem Spielernamen konnte „Japan“ bisher fälschlich als Name gelten.

## 1.4.39 (17.12.2026) · Unbewertete Karten in der Suche

- Steht auf der geöffneten Artikelseite ausdrücklich „Nicht bewertet“, übernimmt die eBay-Liste den RAW-Zustand samt bekannter Erhaltung für diesen Artikel. Eine Grading-Note allein im Titel konnte zuvor trotz gegenteiliger Angaben wieder erscheinen.

## 1.4.38 (17.12.2026) · Variante am Kartenfoto auswählen

- Bei mehreren möglichen One-Piece-Motiven auf eBay und offener Auflage bestimmter japanischer Pokémon-Slabs erscheint die Auswahl im Etikett. Bis zur Wahl bleibt der Kaufwert aus. „Ändern“ setzt die Wahl zurück.
- Bei Topps lassen sich fehlende Produktlinie, Jahrgang, Kartennummer oder eine unbestimmte Parallele anhand verschiedener belegter eBay-Verkäufe eingrenzen. Zwei einzelne Kalenderjahre gelten bei fehlendem Jahrgang als getrennte Optionen.
- SR und SEC widersprechen sich auch ohne Druckjahr. Der Suchtab gleicht bestätigte Noten auch dann lokal ab, wenn beim Öffnen eines Artikels der Fokus unverändert bleibt.

## 1.4.37 (17.12.2026) · One Piece und eBay-Verkäufe

- „The Best“ ohne Ausgabenummer reicht bei einem ausdrücklich bezeichneten PRB-Band nicht aus. Bei gleichsprachigen One-Piece-Slabs müssen angegebene Druckjahre übereinstimmen.
- Dieselbe eBay-Artikelnummer am selben Verkaufstag zählt auch bei leicht verschiedenen Eurobeträgen nur einmal. Ein Hinweis auf einen angenommenen Preisvorschlag hat Vorrang.
- Beim Zurückkehren in die eBay-Liste wird die bestätigte Note aus dem Artikelzustand oder den Merkmalen übernommen, sofern Artikelnummer und Titel passen. Die Daten bleiben wie der Versand bis zu fünf Tage lokal gespeichert.

## 1.4.36 (17.12.2026) · Pokémon-Stempel und individuelle Produktionsfehler

- Weihnachtskalender, Adventskalender und Snowflake werden bei Pokémon getrennt von Pokémon Together und Standardkarten verglichen. Das funktioniert, wenn der Titel den Sonderdruck nennt. Ein Stempel allein im Bild kann unbemerkt bleiben.
- Nennt der Titel einen Crimp oder Fehlschnitt, entfällt der Kaufwert bei allen drei Marken. Solche Verkäufe zählen auch nicht zur normalen Karte.

## 1.4.35 (17.12.2026) · Topps Chrome Update

- Topps Update und Chrome Update werden von der Hauptserie getrennt, auch bei gleicher Kartennummer. Die Suche enthält jetzt den Zusatz „Update“.
- Perspectives wird als Insert erkannt, auch wenn es direkt auf den Spielernamen folgt. Beim Test der Geometric #91CB-1 zählen die drei fremden Perspectives-Verkäufe nicht mehr.

## 1.4.34 (17.12.2026) · Ohtani, Grundset und koreanische Slabs

- Topps trennt #91CB-1 und #1. Big Ticket Players und Wrecking Crew sind eigene Inserts. Dodgers und Angels werden als Team erkannt. Ein zweiter vollständiger Spielername nach „&“ verhindert einen Einzelvergleich.
- Bei Topps 50/50 werden Serienname, Home Runs, gestohlene Bases, Kartennummer und Auflage getrennt gelesen.
- Im Pokémon-Grundset zählt ein ausdrücklich genannter vierter Druck nur mit passendem Verkaufstitel. Für diesen Druck entfällt der allgemeine Cardmarket-Preis.
- Bei One Piece wird „KO“ direkt nach einem Set- oder Kartencode als Koreanisch gelesen.

## 1.4.33 (17.12.2026) · Gegenproben für RAW und Slabs

- Ein Topps-Autogrammcode wie „PSA-ND“ verdeckt eine nachfolgende Bewertung wie „PSA 10“ oder „BGS 9“ nicht mehr.
- „PSA 10 Kandidat“ allein bleibt RAW. Steht daneben eine weitere Note, wartet das Skript bei unklarer Zuordnung auf die Artikelmerkmale. Ausdrücklich unbewertete Karten wie „RAW – TAG 10 / PSA 10 Kandidat“ bleiben RAW.

## 1.4.32 (17.12.2026) · Sonderdrucke und eindeutige Slab-Noten

- Pokémon mit Meisterball- oder Pokéball-Muster erhalten nur passende Verkäufe. Der allgemeine Reverse-Preis entfällt auch als RAW-Richtwert bei Slabs.
- Wenn Titel mehrere mögliche Noten nennen und die Zuordnung zur Prüffirma fehlt, können die Artikelmerkmale die Note klären.
- One Piece trennt Jubiläumsnummern auch bei „ANV“ und „Ann.“ sowie PSA-Magazinpromos vom Basisdruck.
- Topps trennt Nucleus, Fireworks und weitere Inserts. Auch „H-5“ und großgeschriebene Autogrammcodes wie „CAC-ANT“ funktionieren ohne Raute.
- Nach der Wartezeit prüft das Skript die Abfragepause und das Stundenlimit erneut. Hinweise für Chrome und Safari beziehen sich auf den verwendeten Browser.

## 1.4.31 (17.12.2026) · Neue eBay-Stichprobe für RAW und Slabs

- Topps Chrome, Platinum Anniversary, Gypsy Queen und Samurai Japan getrennt vergleichen. Bei Inserts wie NN-4 zählt die vollständige Nummer. „PSA-10“ bleibt eine Note.
- „Grade 9“ ohne Prüffirma als unklaren Slab behandeln. Die Artikelmerkmale können den Grader ergänzen.
- Bei One Piece zusätzliche Starterdeck-Codes und Heroines-Ausgaben prüfen. Bei ungesichertem Nachdruck entfallen der Basispreis und der RAW-Richtwert für Slabs.

## 1.4.30 (17.12.2026) · Kartenvarianten bei Pokémon, One Piece und Topps

- Japanische E-Series-Karten anhand von Set und Nummer prüfen. Angaben wie „Pop 370“ gehören nicht in die Suche.
- S8a-P (Jubiläums-Promos, /025) vom Hauptset S8a (/028) trennen. Bei verkürzten japanischen Titeln helfen Name und Nummer. Widersprüche stoppen die Zuordnung.
- One Piece Day und OP Day gleich lesen. Zwei ausdrücklich verschiedene Veranstaltungsjahre schließen sich aus.
- Topps Members Only und Mini Diamonds getrennt bewerten. RayWave, Ray Wave und Ray-Wave sind gleichwertig. Eine Saison wie 2025-26 macht aus einer nummerierten Einzelkarte kein Lot.
- 1.495 Prüfungen einschließlich Kreuzvergleichen aller drei Marken. Die öffentlich sichtbaren eBay-Titel wurden für die Tests gekürzt oder abgewandelt.

## 1.4.29 (16.12.2026) · Trainer, Mega-EX, Ballmuster und Auflagen

- Bei fehlendem Katalogtreffer unterscheidet der Filter die Trainer der Gym-Karten. Für Mega-EX müssen die Mega-Bezeichnung und die Nummer passen, wenn das Angebot eine nennt.
- Meisterball, Pokéball und gewöhnliches Reverse Holo getrennt vergleichen.
- Die eBay-Artikelseite übernimmt eindeutige Auflagen aus den Besonderheiten. Widersprüche stoppen den Vergleich. Für vier japanische E-Series-Sets bleibt der Kaufwert bei unbekannter Auflage offen.
- Neun Angebote in Chrome mit v1.4.28 geprüft. 88 zusätzliche Prüfungen, insgesamt 907 richtig und 0 falsch. Zwölf lokale Chrome-Durchläufe mit v1.4.29.

## 1.4.28 (16.12.2026) · Japanische Setnamen und alleinstehende Nummern

- F-002 aus einer iPhone-Meldung. „SoulSilver Coll 2009 023“ führt zu SoulSilver Collection #023. Bandit Ring #021 und 20th Anniversary #032 entfallen bereits vor der Preisberechnung.
- Weitere japanische LEGEND-, BW- und XY-Setnamen mit den vorhandenen Setdaten verknüpft. Bei fehlender Kartenliste prüft der Filter Nummer, Set und Nenner. Bei japanischen Slabs mit unbekanntem Set können dreistellige Nummern mit führender Null den Vergleich eingrenzen.
- 59 neue Prüfungen, insgesamt 819 richtig und 0 falsch. Chrome-Test mit zwei passenden Verkäufen und Gegenprobe ohne passenden Verkauf.

## 1.4.27 (16.12.2026) · Japanische Diamond-&-Pearl-Drucke

- F-001 aus einer iPhone-Meldung. Bei japanischen D&P-Karten ohne Katalogtreffer prüft der Verkaufsfilter die Ausgabe, auch bei gleicher DPBP-Nummer. Moonlit Pursuit, Regigigas Half Deck und CP6 werden getrennt.
- Die Suche verwendet den erkannten Setnamen vollständig. Auch bei einer Ersatznote muss der Druck passen. Die strengere Prüfung kann Verkäufe mit unvollständigem Titel auslassen.
- 54 neue Prüfungen, insgesamt 760 richtig und 0 falsch. Zwei Chrome-Testfälle zeigen den Unterschied mit und ohne passenden Verkauf.

## 1.4.26 (16.12.2026) · Verkaufsdetails, Preisverlauf und Quellenvergleich

- Die letzten drei Befunde betreffen Gründe für abweichende Topps-Verkäufe, die ungerundete 10-%-Grenze und die Anzeige bereits gespeicherter Vergleiche. 1.4.21 bis 1.4.25 waren lokale Zwischenstände.
- Sprachannahmen in den Details erklären und Nummern, gängige Varianten und Noten in der Verkaufstabelle hervorheben. Rechenbeispiele in der Anleitung ergänzt.
- Bei widersprüchlichem japanischem Set bleibt die Warnung auch bei kurzen Namen wie Ho-Oh erhalten. Die Ersatzsuche entfällt.
- Lokale PriceCharting-Testseiten mit getrennten passenden und unpassenden Zielen. Alle 57 Befunde sind in der Gegenprüfung behoben.

- Verkaufsfilter nach dem Build mit 706 richtig, 0 falsch. Bestehender Titelbestand beim Versionswechsel unverändert.

## 1.4.20 (16.12.2026) · Sonderzeichen, Shopkarten und Beobachtungsliste

- Acht weitere Befunde. 1.4.18 und 1.4.19 waren lokale Zwischenstände.
- Namen mit Apostroph, Geschlechtssymbol oder Doppelpunkt erkennen. Bei widersprüchlichem japanischem Setcode oder Nenner den Kaufvergleich aussetzen.
- Topps liest kleingeschriebene Namen, trennt Attribute vom Spieler und erkennt X-Fractor neben einer Nummer.
- Im Karussell bleiben zwei Etiketten für zwei Karten erhalten. Die Kategorie Einzelkarten darf einen einzelnen Slab enthalten. Eine bloße Statue erhält keinen Wert aus dem Pokémon-Namensvergleich.

- Verkaufsfilter nach dem Build mit 693 richtig, 0 falsch. Bestehender Titelbestand beim Versionswechsel unverändert.

## 1.4.17 (16.12.2026) · Kartenidentität und Kaufwerte absichern

- 46 priorisierte Befunde mit Einzelcommits und Gegenproben im Logbuch. 1.4.7 bis 1.4.16 waren lokale Zwischenstände.
- Pokémon und One Piece trennen Sprachen, Promoreihen, Aktionen, Nummern und Nachdrucke genauer. Für Manga und fremde Set-Drucke entfällt der unbelegte Normal- oder Parallelpreis.
- Topps prüft Spieler, Auflage, Serie, Sonderdrucke und Jahrgänge. Bei unklarem Spielernamen, unvereinbaren Jahren oder Serien entfällt die Kaufempfehlung.
- Echte Gradingnoten, PSA-Zusätze und Gehäuseschäden getrennt prüfen. Zustand, Zubehör und Nachbildungen präziser erkennen.
- Alte Verkäufe, angenommene Preisvorschläge, Kosten und Preisbereiche vorsichtiger rechnen. Zielkarte bei manueller Übernahme erneut prüfen, Dezimaltrennzeichen erhalten.

- Verkaufsfilter nach dem Build mit 686 richtig, 0 falsch. Bestehender Titelbestand beim Versionswechsel unverändert.

## 1.4.6 (16.12., Fehlersuche: 2 Meldungen vom iPhone, allgemein behoben)

- **One Piece Nachdrucke aus neuen Sets:** „Charlotte Katakuri OP11-067 Alternate Art PSA 10“ zählte „2026 One Piece The Time of
  Battle … #OP11-067“ (Special Alternate Art aus OP16). Neue englische Set-Namen: OP14 The Azure Sea's Seven, OP15 Adventure on
  Kami's Island, OP16 The Time of Battle, EB03 Heroines Edition. Allgemein: nennt ein Verkauf ein anderes Set-Kürzel („OP16 EN“
  vom PSA-Etikett), zählt er nicht (EB04 ↔ OP14/OP15 gelten als dasselbe, Englisch erschien EB04 dort).
- **Pokémon ohne „Pokémon“ im Titel ohne Etikett:** „Ethans Ho-Oh ex … PSA 10“ (Name mit Bindestrich: auch Porygon-Z, Chi-Yu …)
  und „Giratina 11th Movie Promo JP PSA 10“ (Slab ohne Kartennummer) bekommen jetzt das Etikett „Verkaufswert laden“.
- Tests 391/391, Titel-Diff leer, Testseite test/fixture_suche.html um die 3 Titel erweitert.

## 1.4.5 (16.12., Fehlersuche: Meldung vom iPhone, allgemein behoben)

- **Silber-/Gold-Drucke getrennt:** „One Piece Shanks OP09-004 JP Silver SP BGS 9.5“ (Silver SP, 3rd Anniversary aus OP13)
  zählte „2024 … Emperors in the New World Shanks SP BGS 9.5 #OP09-004“ (Wanted-Poster-SP aus OP09) für 66 €. Jetzt zählen
  bei One Piece Verkäufe mit „Silver“/„Silber“ bzw. „Gold“ nur zu Angeboten mit demselben Wort und umgekehrt; in den Details
  als „Silver“ / „ohne „Silver““. Die beiden Silver-SP-Verkäufe (775 €, 800 €) zählen weiter. Tests 386/386, Titel-Diff leer.

## 1.4.4 (15.12., Fehlersuche: 2 Meldungen vom iPhone, allgemein behoben; 1.4.3 war ein interner Zwischenstand)

- **Jubiläums-Ausgabe nicht erkannt:** „2025 One Piece 3rd Ann Treasure … #ST10-006 BGS 10“ zählte für die normale ST10-006
  (64 € statt keine passenden Verkäufe). „3rd Ann“ gilt jetzt wie „3rd Anniversary“/„3rd Anni“ als Jubiläumsdruck; außerdem
  zählen Aktions-Drucke („Treasure Campaign Pack“, „One Piece Day“) nur unter sich, in den Details als „Aktions-/Promo-Druck“.
- **PriceCharting öffnete die normale Karte statt der Alt Art:** „OP07-001 Monkey D. Dragon Alt Leader“ galt nicht als Alt
  Art, weil „Alt“ ohne „Art“ dastand. Jetzt zählen bei One Piece auch „Alt“ und „Alternate“ allein als Alt Art (für
  eBay-Verkäufe, Cardmarket-Preis und PriceCharting). Bei der automatischen Wahl auf PriceCharting/SportsCardsPro gelten
  „[Alternate Art]“, „Parallel“, „Manga“, „Wanted Poster“, „SP“ und „Treasure Rare“ als genannt, wenn das Angebot die
  Variante anders schreibt: Die richtige Karte öffnet sich direkt. Der falsch übernommene Wert wird nicht mehr angezeigt
  (die gespeicherte Karte passt nicht zum Angebot).
- **„BGS 10 Pristine Gold“:** Das goldene Beckett-Etikett galt bei One Piece als Gold-Version und hätte bei Topps als
  Gold-Parallele gegolten; „Pristine Gold“ und „Gold Label“ zählen jetzt nur als Etikett.
- Beim Nachprüfen in Chrome (Suchliste „OP07-001 dragon bgs 10“) zusätzlich gefunden und allgemein behoben:
  „(V.2)“ (Cardmarkets Schreibweise der Parallele) gilt bei One Piece als Alt Art; „500 Years in the Future OP07“ wurde
  als Karte „OP07-500“ gelesen (Zahl vor „Years“/„Jahre“ ist keine Kartennummer); in der Ansicht „andere Sprache“ fehlten
  die Knöpfe für PriceCharting und 130point.
- Tests 381/381 (10 neue Fälle), Titel-Diff leer; PriceCharting-Suchliste „OP07-001“ als Testseite nachgebaut
  (`test/pc/suche.html`): öffnet „Monkey.D.Dragon [Alternate Art] OP07-001“ (englisch) automatisch.

## 1.4.2 (15.12., Funktionsumfang eingefroren, ab jetzt Fehlersuche; 1.4.0 und 1.4.1 waren interne Zwischenstände)

**PriceCharting/SportsCardsPro mit Einzelverkäufen** (Nutzer 15.12.: „die letzten 3 bis 5 Verkäufe mitziehen mit Datum
und einzelnen Werten … daraus einen Durchschnitt“)
- Beim Antippen liest das Skript von der Kartenseite außer den Preisen auch die Verkäufe jeder Note (Datum, Titel,
  Dollar-Preis, Link; die 12 neuesten je Note) und prüft sie mit denselben Regeln wie eBay-Verkäufe. Vergleichswert ist
  der Durchschnitt der bis zu 5 neuesten passenden („PC 112 €“), Ausreißer und Preisrückgänge wie bei eBay. Die Details
  zeigen die gezählten Verkäufe mit Datum, Dollar und Euro, nicht passende aufklappbar („8 Verkäufe dort nicht gezählt“),
  dazu den Preis, den PriceCharting selbst nennt. Ohne Einzelverkäufe gilt wie bisher dieser Preis.
- „Genug Daten“ heißt jetzt: eBay.de- und PriceCharting-Verkäufe zusammen mindestens 3 (vorher: Handelsvolumen dort).
- Passt keiner der Verkäufe dort: „keiner der 4 Verkäufe für PSA 10 zählt“, ohne Vergleichswert.

**Kartenseite für alle Noten gemerkt** (Nutzer: „gemerkt … und praktisch gespeichert“): Preise, Verkäufe und Verlauf aller
Noten 5 Tage unter `pcc:<Karte ohne Note>`. Dieselbe Karte als PSA 9 oder CGC 10 hat den Vergleichswert dann ohne neues
Antippen („aus der gespeicherten Kartenseite“). Löschen in den Details löscht beides.

**Preisverlauf** (Nutzer: „mit einem Pfeil nach oben oder unten … maximal, dass man sie nochmal aufklappen kann. Aber es
darf nicht die Ladezeit drunter leiden“): ↑/↓ am Vergleichswert bei mindestens ±10 % in 3 Monaten (Monatswerte von
PriceCharting/SportsCardsPro), in den Details „Preisverlauf PSA 10: ↓ −24 % in 3 Monaten (137,38 $ → 105,05 $)“ zum
Aufklappen mit den letzten 12 Monaten. Kommt beim selben Antippen mit, keine zusätzliche Abfrage.

**Zuordnung:** ST-Karten, die als Parallele in einem OP-Set erschienen sind, schreibt PSA mit dem OP-Set („2023 ONE PIECE
JAPANESE OP03-PILLARS OF STRENGTH #003 KAIDO“ = Kaido ST04-003 Wanted), manche nur mit dem Set-Namen („PILLARS OF
STRENGTH … #003 KAIDO“). Solche Verkäufe zählen jetzt, wenn das Angebot dieses Set selbst nennt, Nummer und Name passen.
Ebenso Verkäufe mit Set-Namen statt Code bei normalen Karten („AWAKENING OF THE NEW ERA MANGA #119 MONKEY.D.LUFFY“ für
OP05-119); die Version (Manga, Alt Art …) wird dabei weiter geprüft. Chrome-Test Kaido: vorher 4 von 12 PriceCharting-
Verkäufen gezählt (139 €), jetzt alle 12, Wert aus den 5 neuesten 106 € (PriceCharting selbst: 105 $ ≈ 98 €).

**Chrome-Erweiterung:** Die Wecker für „neue Version im Ordner“ (alle 2 Min.) und „neue Version auf GitHub“ (täglich)
wurden bei jedem Neustart des Hintergrunddienstes neu gestellt und dadurch immer wieder hinausgeschoben; jetzt nur, wenn
sie fehlen.

**Anleitung** für neue Tester: „In 3 Minuten loslegen“, Hinweis auf die Testphase, neuer Abschnitt „Fehler melden“ (was
mitschicken), Beispiel-Etikett mit „PC … ↓ ✓“, Vergleichswerte und Pfeil unter „Im Etikett“ erklärt.

Live getestet (Chrome): Kaido ST04-003 Wanted PSA 10 auf eBay.de → PriceCharting geöffnet, Karte gewählt, 12 Verkäufe
gelesen, zurück in 2–3 s; Pfeil ↓ (−24 %), Verlauf 12 Monate. Lokal: Meganium PSA 10 (3 von 4 Verkäufen gezählt, Pfeil ↑),
danach dieselbe Karte als CGC 10 ohne neues Antippen, Ace OP13-119 ohne eBay.de-Verkäufe („PriceCharting 1.540 € (3) ↓“),
keiner passend. Tests: 370/370, Titel-Diff leer.

## 1.3.1 (15.12., finaler Funktionsumfang; 1.3.0 war ein interner Zwischenstand)

**PriceCharting** (Nutzer 15.12.: „mit dem Klick direkt auf die richtige Karte … und auch auf die richtige Variante“)
- Pokémon- und One-Piece-Slabs (englisch, japanisch; deutsche Karten führt PriceCharting nicht): bei wenigen eBay.de-Verkäufen
  steht **„PriceCharting: Preis übernehmen ▸“** in den Details, vor 130point. Ein Antippen öffnet PriceCharting, das
  Skript wählt Karte und Variante selbst (gleiche Regeln wie für eBay-Verkäufe: Name, Nummer, Set, Sprache, Variante in
  eckigen Klammern), öffnet sie, liest den Preis für die Note, rechnet in Euro um und springt zurück. 5 Tage gespeichert,
  danach führt der Link direkt zur Kartenseite. Abgleich mit eBay.de wie bei 130point/SportsCardsPro („PC 98 € ✓“ /
  „⚠ PC 1.610 € (+140 %)“); wenig Handel dort („1 sale per month“) bestätigt nicht.
- Kein Preis für die Note: „Kein Preis für PSA 10, zurück“ (Details: „PriceCharting geprüft: kein Preis für PSA 10,
  vorhanden: Ungraded: 19 $“); keine Karte: „Karte nicht gefunden“. Beides wird 5 Tage gemerkt.
- Mehrere passende Karten: Vorrang hat die Variante, deren Wörter im Angebot stehen („Crobat 14/95 League Promo Crosshatch“
  → „Crobat [Crosshatch League] #14“, nicht zusätzlich „Crobat #14“; gilt auch für SportsCardsPro).
- „Mirror (Holo)“ = japanische Reverse-Variante (PriceCharting „[Mirror Holo]“, eBay.com).
- Live getestet (Chrome): Mega Meganium 018/742 JP Reverse → „[Mirror Holo] #18“ (dort kein PSA-10-Preis), Kaido
  ST04-003 Wanted JP → „Kaido [Wanted] ST04-003“ PSA 10 105 $, Crobat 14/95 Crosshatch League EN → PSA 10 1.731 $.

**Abstand bis 25 %** gilt jetzt so, wie er angezeigt wird (Prozent vom eBay.de-Wert). Vorher: „−22 %“ stand als „mehr als
25 % daneben“, weil vom niedrigeren Wert aus gerechnet wurde (+29 %).

**Stichprobe Slabs (Chrome, eBay.de-Suchlisten Pokémon/One Piece/Topps PSA 10, 15 Karten)** – Korrekturen:
- „Squirtle PSA 10 Base Set 2“ ohne Nummer zählte Squirtle-Promos (151 Poster, First Partner, MEP): ohne Set-Namen und
  ohne passende Nummer zählt ein Verkauf nicht mehr; „Base Set 2“ gilt nicht zusätzlich als „Base Set“.
- „Crobat 14/95“ zählte „Pop 14 - PSA 10 Crobat #6 Sun & Moon“: „Pop 14“ ist keine Kartennummer, und eine genannte
  Nummer („#6“) muss die eigene sein.
- One Piece: „2nd Anni Set“ ist die 2nd-Anniversary-Ausgabe (Teach OP09-081); ein Verkauf mit anderem Set-Namen
  („A Fist of Divine Speed“ = OP11 bei EB01-057) ist ein Nachdruck/SP und zählt nicht.
- Ohne Befund: Venusaur Celebrations, Pikachu Black Star #27, Jirachi ex 30C, Mega Scrafty M2a, Blastoise EX XY-P,
  Kaido Wanted, Teach Manga OP09-093, Luffy OP13-001, Wembanyama Cosmic Chrome, Lennart Karl Bowman, Leao Auto /50.

## 1.2.1 (15.12., Chrome-Test am echten Mega Meganium 018/742 JP)

- 130point hatte zu dieser Karte keine Verkäufe (nur 20 laufende Angebote, auch mit „018/742“ gesucht). Neuer Knopf
  „Keine passenden Verkäufe, zurück“: merkt das 5 Tage, die Details sagen „130point am … geprüft: keine passenden
  Verkäufe“ statt erneut zum Absichern aufzufordern.
- Meldung „Keine verkauften Angebote“ erscheint jetzt auch nach einer früheren Suche mit Treffern.

## 1.2.0 (15.12., Nutzer: „maximale Effizienz … wirklich den richtigen Durchschnittspreis“, 130point auch bei Slabs mit Verkäufen)

- 130point (Topps auch SportsCardsPro) jetzt auch, wenn eBay.de **wenige** Verkäufe hat (unter 3 oder neuester älter als
  6 Wochen), nur auf Antippen. eBay.de bleibt der Hauptwert (europäischer Markt), US-Verkäufe prüfen ihn:
  - bis 25 % Abstand und zusammen mind. 3 Verkäufe (SportsCardsPro: genug Handel) → „130p 92 € ✓“, **bestätigt**: nicht
    mehr „wenig Daten“, gerechnet mit dem Durchschnitt statt dem billigsten Verkauf, volle Farben möglich;
  - mehr als 25 % → „⚠ 130p 56 € (−34 %)“, max. Gebot und Farbe vorsichtig mit dem niedrigeren Wert;
  - genug aktuelle eBay.de-Verkäufe → US-Wert nur zum Vergleich, ohne Einfluss.
- Details: Abschnitt „130point (meist eBay.com/USA)“ mit den übernommenen Verkäufen und Lösch-Knopf; Dollar-Preis und Art
  des Verkaufs stehen jetzt unter dem Titel statt neben dem Preis (am iPhone war die Titelspalte zu schmal).
- Testseite: Fall `meganium4` (4 Verkäufe, eBay.de-Wert sicher).

## 1.1.1 (15.12.)

- Gleicher Stand wie 1.1.0 (Rechnung zweispaltig), nur höhere Nummer, damit die Chrome-Erweiterung den letzten Stand lädt.

## 1.1.0 (15.12., iPhone-Foto Mega Meganium: „Hab keinen Cardmarket Link oder so sieht immer noch sehr gleich aus“)

- Neues Aussehen, deutlich sichtbar: Etikett mit farbigem Streifen links, Marktwert groß, **max. Gebot/Preis in eigener
  Zeile** mit grünem Abzeichen „✓ lohnt“, darunter klein die Einzelheiten („lädt weiter …“ steht jetzt dort statt in Zeile 1).
- Details neu geordnet: Überschrift („eBay.de: Wert aus 1 Verkauf“ statt „Durchschnitt der letzten 1 Verkäufe“), Warnungen
  als farbige Kästen, darunter **Rechnung als Kasten** (max. Gebot mit 75-%-Wert, Ankauf bis, Angebot + Versand in % vom
  Marktwert mit „✓ lohnt“/„zu teuer“), dann „Verkäufe“ mit Trennlinien, Hinweise, Links als Knöpfe in einer Reihe.
  Die Rechnung steht in allen Ansichten oben (eBay, 130point, SportsCardsPro, eBay USA, Cardmarket).
- Cardmarket-Link auch bei Slabs: „Cardmarket (ohne Note)“ (Pokémon mit Katalogtreffer: Name + Nummer, One Piece: Code).
  Bisher gab es Cardmarket-Links nur bei RAW-Karten.
- Anleitung und README: Beispiel-Etiketten im neuen Aussehen, Beschreibung der Details.

## 1.0.3 (15.12., F: Prüfungen abgeschlossen)

- TRADER, Topps-Seite (Chrome live): „Eco-Pack“, „Collector Tin“, „Mega Tin“, „Starter Pack“ und „… Trading Cards - Booster“
  bekamen „Topps · Verkaufswert laden ▸“ (Antippen hätte eBay-Abfragen gekostet). Neu als Sealed: Eco-Pack, Starter Pack/Kit,
  Collector/Mega/Mini/Pocket Tin (nicht „Tin Promo“), „- Booster“ am Titelende. „Starter Set/Deck“ bleiben Karten (Set-Namen
  bei Pokémon und One Piece). „Summer Signings“ ist ein Topps-Produkt, kein Spielername. 8 Titel in `test/titel.txt`.
- „Ankauf bis“ unter 20 € mit Cent (Gate to the Games: 6,20–6,62 € stand als „Ankauf bis 6–6 €“), gleiche Werte nur einmal.
- Geprüft ohne Änderung: Gate to the Games zeigt Liste und Artikel mit Etikett, auch ohne Cookie-Zustimmung; TRADER führt bei
  Pokémon/One Piece/Topps nur Sealed (Anleitung ergänzt); SportsCardsPro → 130point in Chrome live (Yamal Sapphire Future
  Stars Auto /75 PSA 10): SCP fand die Karte und sprang zurück, 130point (neue Startseite) las 12 Verkäufe, 9 passend,
  Vergleich „⚠ SCP 1.665 € (−38 %)“, gerechnet mit dem niedrigeren Wert. Keine Cloudflare-Prüfung.

## 1.0.2 (15.12., Live-Test in Chrome nach 1.0.1)

- Pokémon ohne Kartennummer, Karte offen: Mit 1.0.1 zählten bei „151 Glurak SIR PSA 10“ nur noch Karten aus 151, aber im Set gibt es
  Glurak ex #6, #183 und #199 (Seltenheit steht nicht im Katalog), gezählt wurden nur #183-Verkäufe → rot, max. Gebot 139 € für
  die falsche Karte. Neu: Gibt es im genannten Set mehrere passende Karten oder nennen die gezählten Verkäufe verschiedene
  Nummern, wird das Etikett grau „⚠ Nr. fehlt“ mit „gezählt #183“, ohne Vergleich und max. Gebot, mit Erklärung im Panel.
  Bisher galt bei Pokémon „Nr. unklar → höchstens gelb“ (0.8.5); für Topps bleibt das so.
- Testseite `test/itm/versionen.html?fall=nrfehlt`.

## 1.0.1 (15.12., Live-Test in Chrome nach 1.0.0)

- Pokémon mit Set-Namen, aber ohne Kartennummer („Pokémon TCG 151 Glurak SIR PSA 10 Deutsch“): Gezählt hatten Glurak aus
  Paldeas Schicksale (234/091), Celebrations (4/102), Pokémon GO, Fatale Flammen und die UPC-Promo VSTAR → „eBay 400 € ·
  ✓ lohnt, max. Gebot 305 €“. Neu `setHint` (aus `matchPokemon`, wenn kein Treffer): Nummern, Gesamtzahlen und Zusätze
  (VSTAR, GX …) der Karten dieses Pokémon im genannten Set; Verkäufe mit anderer Nummer/Gesamtzahl/Zusatz oder nur mit
  einem anderen Set-Namen zählen nicht. Betrifft keinen der 318 Titel aus `test/titel.txt`. Test: 11 Verkaufstitel.
- „Preise uneinheitlich“: der Hinweis „Wenig Daten: max. Gebot … vom billigsten Verkauf“ entfällt (es gibt dort kein max. Gebot).

## 1.0.0 (15.12., Feinschliff E: Design, Anleitung, README)

- Etikett kompakter (am iPhone vorher bis 4 Zeilen): Werte ab 100 € ohne Cent (Details mit Cent), „wenig Daten“ in der
  2. Zeile, „−77 %“ bricht nicht mehr zwischen Zahl und Prozentzeichen um. Bei „Preise uneinheitlich“ steht „gezählt …“
  vor der Spanne der gezählten Verkäufe. Alle Angaben bleiben (max. Gebot/Preis, ✓ lohnt, Ankauf bis …).
- Details: Zeile „Spanne … neuester Verkauf …“ entfällt (steht im Etikett), Verkaufsliste mit kurzem Datum („12.12.26“),
  Titel höchstens 2 Zeilen, Grund („Ausreißer, nicht gezählt“) in eigener Zeile; „mit Versand …“ entfällt, wenn darunter
  „Angebot + Versand: … % vom Marktwert“ steht; Fußzeile kürzer („eBay-Abfragen letzte Stunde: 3/100“).
- Andere Versionen: „ohne Versionsangabe im Titel, Jubiläum“ heißt nur noch „Jubiläum“, Turnierdruck nicht doppelt.
- Anleitung gestrafft (4.894 → 2.874 Wörter, ohne Aufklappen 4.373 → 1.775): Kern oben, Einzelheiten aufklappbar,
  keine Versionshinweise mehr. README beschreibt das Projekt, die Änderungen stehen hier.

## 0.9.22 (15.12., Live-Test in Chrome: Ace OP13-119 Super Alternate Art PSA 10 zeigte „eBay 6.750 € (1) · ✓ lohnt, max. Gebot 5.393 €“)

- Ursache 1: Ausreißer-Regel bei zwei Preisgruppen (288 / 1.610 / 6.750 / 7.600 €, die hohen vermutlich Red Manga ohne „Red“):
  Median dazwischen, gezählt blieb nur 6.750 €. Neu `stats().spread`: fällt die Mehrheit der neuesten (≤ 10) Verkäufe als
  Ausreißer heraus (ohne Preisfall-Fall), Etikett grau „eBay 288–7.600 € · ⚠ Preise uneinheitlich“, kein Vergleich, kein max. Gebot.
- Ursache 2: „PORTGAS D. ACE PSA 10 …“ galt als Grader ACE (Wort-Grader). `parseGrading`: „ace“ nach „d“/„portgas“ oder direkt
  vor einem anderen Grader ist kein Grader („TCG - ACE 10“ bleibt ACE).
- Versionen-Kopfzeile: höchstens 4 Gruppen, dann „…“.

## 0.9.21 (15.12., iPhone-Bildschirmfotos Mega Meganium ex 018/742 PSA 10)

- eBay.de-Artikelmerkmale heißen im neuen Aufbau (`dl`/`dt`) „Bewertungsexperte“, „Bewertung“ und „Zertifikationsnummer“
  → Grader, Note und Zertifikat werden jetzt auch daraus gelesen (vorher fehlte der Zertifikat-Link).
- Liste „andere Versionen“: Zeile nennt die Version (vorher „Preisvorschlag“ bei Kopfzeile „ohne Reverse“), z. B.
  „(ohne „Reverse“ im Titel, Preisvorschlag, nicht gezählt)“; OP „Normal“ heißt „ohne Versionsangabe im Titel“.

## 0.9.20 (15.12., Nutzer: „Alles aus D bitte optimal umsetzen“)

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

## 0.9.19 (15.12., Nutzer vor D: „One Piece … falsche Zuordnung, weil es sie in mehreren Varianten mit der selben Nummer gibt … nicht nur diese Beispiele, sondern One Piece global“)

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

## 0.9.16–0.9.18 (15.12., Gesamttest vor 1.0, Teil C „Tempo/Datenmenge“, Nutzer: weiter mit C)

- C10 Zwischenwert: `soldValue(r, cacheOnly, fresh, onPartial)` meldet nach der 1. Suche einen Wert (`partial: true`), wenn die 2. Suche
  wirklich bei eBay fragt und schon Verkäufe zählen; Etikett „lädt weiter …“, Hinweis in den Details. Testseite `test/sch/zwischenwert.html`:
  3 Slabs angetippt → Werte nach 0,5 / 8 / 16 s statt 25 / 33 s, Abfragen unverändert (8 s Abstand).
- C11 One-Piece-Daten: `tools/baue_op_daten.mjs` + `.github/workflows/op-daten.yml` legen täglich `onepiece.json` (Katalog + Preise,
  1 MB, 0,26 MB gepackt) in den Zweig `daten` (ein Stand, ohne Verlauf). `opRows()` (Adresse mit 6-h-Zeitstempel gegen alte Zwischenspeicher) nimmt sie bis 3 Tage alt, sonst wie früher Cardmarket
  (5,3 MB). Hinweis: Cardmarket aktualisiert die One-Piece-Preisliste nicht täglich (15.12.: Stand 12.12.).

## 0.9.13–0.9.15 (15.12., Gesamttest vor 1.0, Teil B „fehlende Etiketten“, Nutzer: mit B weitermachen)

- B7 Beobachtungsliste: eBay baut sie ~1–4 s nach dem Laden neu auf. `ebayCards` merkt sich die Blöcke (`__kpcMye`, `L.el`);
  gezeigt, aber Etikett weg und nicht absichtlich entfernt (`__kpcGone` aus `ui.remove`) → `data-kpc` weg, neu bearbeiten.
  Rahmen-Suche ignoriert Links in eigenen Etiketten (verkaufte Angebote in den Details). Live: 14/14 statt 9/17.
- B8 Einzelkarte ohne Nummer/Code in Listen (nicht in Shops/Whatnot): graues „? Nr. fehlt · kein Wert“ / „? Code fehlt“, nur mit
  Pokémon-Name bzw. One Piece + Kartenwort und ohne „Karten“/„Cards“.
- B9: Cardcat-Startseite (Flatsome `.product-small` in `SHOP_CARDS`, 9 Slabs statt 0); Münz-Sets = Sealed; „ST13-003L“ = ST13-003;
  „Slabs“ (Mehrzahl) = Sammelangebot; drei Pokémon mit „und“ bei sicherem Treffer nur Tag Team, wenn die Karte sie im Namen trägt.
- Vinted/Whatnot/Shops: absichtlich entfernte Etiketten werden beim Neuzeichnen nicht neu bewertet (`__kpcGone`).

## 0.9.11–0.9.12 (15.12., Gesamttest vor 1.0, Teil A „falsche Werte“, Nutzer: mit A beginnen und abschließen)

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

## 0.9.9–0.9.10 (15.12., Nutzer: was gilt, wenn SportsCardsPro und 130point übernommen sind?)

- Beide bleiben getrennt gespeichert (`man:` / `p130:`). 130point = Hauptwert, SportsCardsPro als Vergleich im 130point-Zweig
  (`scpBox`). Kein gemeinsamer Durchschnitt (meist dieselben eBay.com-Verkäufe). Abstand ≤ 25 % (max/min ≤ 1,25) = „✓“;
  dann entfällt „wenig Daten“ bei 1–2 130point-Verkäufen nur, wenn SportsCardsPro selbst ≥ 3 Verkäufe/Monat hat (`scpThin`,
  sonst vermutlich dieselben Verkäufe). Abstand > 25 % = „⚠ SCP x € (±y %)“, Bewertung/max. Gebot mit dem niedrigeren Wert.

## 0.9.5–0.9.8 (15.12., Nutzer: auch 130point per Klick übernehmen)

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

## 0.9.0–0.9.4 (14.12., Nutzer: manuelle SportsCardsPro-Abfrage direkt übernehmen)

- Topps ohne eBay-Wert: Link „SportsCardsPro: Preis übernehmen ▸“ (selber Tab, Auftrag `ext_job` im gemeinsamen Speicher).
  Auf sportscardspro.com (neues `@match`) liest `scpStart` nur die vom Nutzer geöffnete Seite: Suchliste → passende Zeile
  über `E.soldFilter` (Note egal, „SSP“ entfernt, Auflage neben dem Link, „/10 #46“-Reihenfolge), eindeutig → öffnen, sonst
  grün markieren; Kartenseite `#full-prices` → Spalte zur Note (`scpColumn`), USD per EZB in Euro, `man:<Suche>` 5 Tage.
  Rücksprung per `history.go` (Ausgangspunkt `base` = erste SportsCardsPro-Seite; keine Adresse öffnen, am iPhone startet
  sonst die eBay-App), `ext_back` lässt Zwischenseiten weiter zurückspringen. Etikett „SportsCardsPro x €“ wie ein eBay-Wert,
  wenig Daten außer bei „per day/week“ bzw. ≥ 3 „per month“; „Übernommenen Wert löschen“.

## 0.8.6–0.8.11 (14.12., Nutzer-Entscheide zu den Verbesserungsideen 1–5 + zweiter, gezielter Chrome-Testlauf über Pokémon Reverse/1st Edition/Vintage, One Piece Alt Art/SP/Manga, Topps Chrome-Parallels/Autos/Serien)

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

## 0.8.4/0.8.5 (14.12., Chrome-Testlauf „wie der Nutzer“: je 3 Pokémon/One Piece/Topps RAW + Slabs mit grünem Etikett auf die Beobachtungsliste, alle Werte von Hand nachgeprüft; Befunde A–NN)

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

## 0.8.2 (14.12., Nutzer: kein Klick in chrome://extensions mehr, Claude kann chrome:// nicht öffnen)

- `src/chrome/background.js`: Alarm `ordner` alle 2 min liest `manifest.json` der entpackt geladenen Erweiterung von der
  Festplatte; neuere Version als die laufende → 10 s warten, nochmal lesen, `chrome.runtime.reload()`.
  Der Bau schreibt `manifest.json` zuletzt.
- `src/chrome/shim.js`: abgehängtes Inhaltsskript (Seite war vor dem Neuladen offen) zeigt oben „Kartenpreis-Check wurde
  aktualisiert“, Antippen lädt die Seite neu. Test: `__kpcAbhaengen()` in `test/chrome_api.js`.
- v0.8.3: reiner Versionssprung; damit im echten Chrome geprüft, dass sich die Erweiterung selbst neu lädt (nach ≤ 2½ min).

## 0.8.1 (14.12., Nutzer: 403 am iPhone war nach dem Neuladen oft weg)

- `ebayFetch`: bei Status 403 genau eine Wiederholung (≥ 5 s, wegen `EBAY_GAP` praktisch 8 s), zählt zum Stundenlimit; erst
  wenn auch sie abgewiesen wird, Pause bzw. `us_off`/`offsite_off` mit Grund „Status 403 (auch beim 2. Versuch)“.
  Captcha, 429, 5xx, Sperrseite: weiter sofort Pause. Test: `test/sperre.html?einmal` (nur Abfrage 3 abgewiesen).
- Artikelseite: automatische Abfrage erst 2,5 s nach `load` (Etikett zeigt bis dahin „wird geladen“).

## 0.8.0 (14.12., erster Testlauf mit der Chrome-Erweiterung am PC, ~240 echte eBay.de-Titel in `test/titel.txt`)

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

## 0.7.9 (15.12., iPhone-Bilder Neuer/Kimmich)

- Topps-Titel ganz in Großbuchstaben: Kürzel-Regel nur noch für 2–3 Buchstaben (vorher waren MANUEL, NEUER, JOSHUA „Kürzel“
  und SIMPLICIDAD bzw. „KIMMICH AUTO-GREEN“ der Spieler); Bindestrich-Wörter mit Fachbegriff („AUTO-GREEN“) sind kein Name.
  Produkte Simplicidad, Gilt, Transcendent, Luminaries. `NO_NAME` (team, set, eng …) nur für die Namenserkennung.
- Filter: Farbe ohne „Refractor“ = mit (außer Stadium Club Papier); Angebot mit Farbe ohne Auflage → Verkäufe derselben Farbe
  mit Auflage zählen, Mehrheitsprüfung „andere Auflage“.
- Links: Jahr, Produkt, Verein (`toppsTeam`, nur ohne Liga), ganzer Name, #Nummer, Farbe …; Link „Verkäufe auf eBay.com (USA)“;
  Abweisung von eBay.com mit Zeitpunkt und Grund (`us_off`).

## 0.7.8 (15.12.)

- **Topps-Ersatz eBay.com (USA):** ohne gezählten eBay.de-Verkauf eine Suche auf ebay.com (gleicher Takt/Limit, GM-Abruf,
  `@connect www.ebay.com`), Dollar per EZB-Kurs → €, Etikett „eBay USA“. Nicht angemeldet → 6 h Ruhe (`us_login`),
  abgewiesen → 24 h (`us_off`), eBay.de wird nicht pausiert. Vor dem Ersatzwert (andere Note).
- **Links** SportsCardsPro (`/search-products?q=…&type=prices`, Format ungeprüft: Cloudflare), 130point (Suchwörter in die
  Zwischenablage) und PSA-Auktionspreise (`/auctionprices/search?q=`, Anmeldung nötig). Kein automatischer Abruf dort.

## 0.7.7 (15.12., iPhone-Bilder Bellingham/Bisasam/Meloetta)

- **Topps** nur noch dieselbe Karte: Produktlinie (Now/Living/Joga Bonito/Chrome/Stadium Club Chrome/Sapphire …),
  Kartennummer, Jahrgang/Saison, Liga, Parallele (Refractor/Farbe/Textur), Nummerierung (/50, 12/50, #/50, 1/1), Auto,
  Patch, Variation, Vorname. Suche ohne Jahr/Liga (Schreibweisen), dafür mit Produkt und Parallele.
- **Pokémon:** gestempelt/Prerelease/Staff/Box-Topper/Fehldruck nur unter sich; „PSA 10 Kandidat/ready/Qualität“ = RAW;
  ohne Katalogtreffer muss die Kartennummer stimmen.
- **Mehrheitsprüfung** (`E.consensus`): fehlt im Angebot Jahr/Nummer/Produkt, zählen abweichende Verkäufe nicht.
- **Ausreißer** schon ab 3 Verkäufen (2,5×/0,4× des Medians).

## 0.7.6 (14.12.)

- **Mein eBay** (Beobachtungsliste, zuletzt angesehen): Etiketten auch dort. Erkennung ohne feste eBay-Klassen über die
  Artikel-Links (`/itm/<Nummer>`): Rahmen = größter Block mit nur diesem Angebot, Titel = längster Text ohne Preis.

## 0.7.5 (14.12.)

- **max. Gebot** (Auktion) bzw. **max. Preis** im Etikett: höchstens so viel bieten/zahlen, dass Preis + Versand
  (Vinted: + Käuferschutz 5 % + 0,70 €) noch ≤ 80 % des Marktwerts; Details mit dem Wert für 75 %. Kostenloser
  Versand in eBay-Listen wird als 0 € gerechnet.

## 0.7.4 (14.12., iPhone-Bilder)

- „Celebi“ galt als „Celebration“ (Nachdruck) → Vivid Voltage 009/185 wurde zur Shining Celebi der Classic Collection.
- Ohne „Pokémon“ im Titel und ohne Suchbegriff: Pokémon-Name (jetzt alle Arten, auch ohne ex/V-Karte) + Kartennummer
  oder Set-Kürzel genügt; „232/SV-P“ allein zeigt schon Pokémon an.
- eBay-Suche mit der Nummer wie im Titel gedruckt („celebi 009“, „009/185“ statt „9/185“).

## 0.7.3 (14.12.)

- **Japanische Sets ohne Kartenliste** bei TCGdex (80 von 204, z. B. S6a Eevee Heroes, S4a Shiny Star V, S7R, S8a, CP6;
  Promo-Reihen S-P/SM-P/XY-P/BW-P fehlen ganz): Set über Kürzel, englischen Set-Namen (Tabelle `JP_SET_EN` in
  engine.js) oder Nummer/Gesamt, Karte über Nummer + Pokémon-Namen aus dem Titel (`emptySetMatch`, „Set ohne
  Kartenliste“), nur eBay-Verkäufe. Japanische Promo-Reihen werden auseinandergehalten (227/S-P ≠ 227/SV-P).
- Englische Namen für japanische Sets (`JP_SET_EN` erkennt sie auch im Titel, `JP_SET_LABEL` nur Anzeige, weil zu
  allgemein oder gleichnamig mit einem englischen Set).
- **One-Piece-Code getrennt** („Luffy #109 | OP07“, „OP01 016“) → OP07-109.
- **Fremdwährung** (¥, $, £, CHF, CA$, A$; Whatnot) → Euro mit dem EZB-Tageskurs (12 h gespeichert), Hinweis in den Details.

## 0.7.2 (14.12.)

- **Sprache aus dem Set**: ohne Sprachangabe, aber Karte nur auf Japanisch (Set nur in JP, Promo-Kürzel SV-P, S-P,
  SM-P …) → Japanisch; Verkäufe ohne Sprachangabe zählen dann mit, ausdrücklich andere Sprachen nicht.
- **Sondernoten**: CGC/SGC/TAG Pristine 10, CGC Perfect 10, BGS Black Label eigene Stufe (Suche mit dem Zusatz,
  Etikett z. B. „CGC 10 Pristine“); beim Ersatzwert ist die normale 10 die nächste Note.

## 0.7.0 (14.12.)

- Zweite Zeile im Etikett: Spanne der gezählten Verkäufe, Alter des neuesten Verkaufs und **Ankauf bis …**
  (75–80 % des Marktwerts); **✓ lohnt**, wenn Angebot + Versand (bei Vinted mit Käuferschutz) darunter liegen.
- **Ersatzwert**: keine Verkäufe mit dieser Note → eine Suche ohne Note, nächstliegende Note desselben Graders,
  gestrichelt orange mit ⚠, ohne Vergleich und ohne Ankauf-Grenze.
- **Set-Prüfung**: Verkäufe mit anderem Jahr (Slab-Etikett, ±1) oder mit dem Namen eines anderen Sets, das dieselbe
  Karte unter derselben Nummer hat, zählen nicht.
- eBay-Werte bleiben **5 Tage** gespeichert, **„Neu laden“** in den Details holt frische.
