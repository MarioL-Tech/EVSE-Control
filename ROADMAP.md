# EVSE-Control – Roadmap

**Stand: 27. Dezember 2026.** Die Software für manuelle Bedienung, Regelung,
Archivierung und Diebstahlsicherung ist integriert. **Phase 1 ist hardwarefrei
abgenommen** – vom Klick im Browser bis zum Modbus-Telegramm und zurück.
**Phase 3: Simulation, Regleranzeige und Redesign sind hardwarefrei geprüft.**
Die reale manuelle Abnahme (Phase 2) bleibt davon unabhängig offen.

Die Reihenfolge ist ein Vorschlag für die Abnahme, **keine Freigabe** für
Zugriff auf den Pi, Deployment, Netzwerkänderungen, Flashen oder Hardwaretests.
Eine erfolgreiche Simulation ersetzt keinen Test an der Anlage.

## Wo wir stehen

| Bereich | Bereits vorhanden | Noch nicht damit belegt |
| --- | --- | --- |
| Betrieb | Gemeinsamer Einstieg für getrennte Compose-Projekte, reiner Build, Archivprüfung und optionaler Boot-Helfer | Passende Auswahl und Boot-Freigabe auf der Zielinstallation |
| Messung | ABB-Reader, MQTT, optionale Hausmessung und zwei SQL-Archive; beide Kurven nach simuliertem Kaltstart geprüft | Ursache des früheren Pi-Netzausfalls und dauerhafte Wiederkehr am Standort |
| Web | Übersicht, Diagramme, Diagnose und Settings; Hell/Dunkel, Mobilansicht und installierbare PWA | Bedienung auf den tatsächlichen Endgeräten mit der ausgelieferten Version |
| Laden | Manueller und automatischer Betrieb über denselben Reader; isolierte Tests mit simuliertem Modbus-Gerät | Tatsächliche Stromübernahme, Ladebeginn, Stop und sichere Regelung am Fahrzeug |
| Diebstahlsicherung | Kabelgebundenes ESP32-Gateway, Schlossknopf, RFID-Verwaltung und persistentes Servoziel | Mechanische Wirkung und Verhalten der realen Hardware bei Neustart |

[PR #75](https://github.com/MarioL-Tech/EVSE-Control/pull/75) wurde in `main`
integriert. Die [28 Arbeitspakete](docs/aufgaben-checkliste.md) dokumentieren
die damalige **hardwarefreie** Abnahme. Die folgenden Punkte sind davon getrennt.

## Prioritäten

| Priorität | Aufgaben |
| --- | --- |
| Aktueller Prüfschritt | [Phase 4 – Zusammenspiel und Dauerbetrieb](#phase-4--zusammenspiel-und-dauerbetrieb) |
| Separat an der Anlage | Phase 2 abschließen; erst danach und mit eigener Freigabe die Automatik erproben |
| Hoch | Neustartursache und Archivzugriff, Regler unter Last und bei Störungen, Leistungsmessung und Codequalität |
| Weitere Aufgaben | Abnahme auf echten Smartphones und einfachere Docker-Verwaltung |

## Wallboxsteuerung in vier Phasen

### Phase 1 – Manuelle Steuerung hardwarefrei prüfen

- [x] Den [Bedienvertrag](documentation.md#web-control-contract) mit Browser,
  PHP-API, MQTT, Reader und Schreibkern abgleichen. Prüfen, dass Schieben und
  Neuladen nichts senden und Start sowie Stromvorgabe gültige Grenzen erfordern.
- [x] Übernehmen, Start und Stop im Browser mit isoliertem Broker und
  simulierter Modbus-Gegenstelle durchspielen. Telegramme, Antwort und
  Rückmeldung im Weboverlay für jede Aktion miteinander vergleichen.
- [x] Fehlende Grenzen, Verbindungsabbruch, Timeout und falsche Bestätigung
  simulieren. Kein automatischer Neuversuch bei unklarem Ausgang. Stop bei
  frischer Bedienverbindung unabhängig von Modus, Stromgrenzen und ESP32 prüfen.
- [x] Bedienung und Rückmeldungen anhand der Befunde verbessern. Angeforderten
  Strom, Protokollbestätigung, zurückgelesenes Limit, gemessenen Strom und
  Ladezustand unterscheiden. Den vollständigen Ablauf anschließend erneut testen.

**Abnahme:** Für alle drei Aktionen sind Erfolgs- und Fehlerfälle bis zur
Browseranzeige unabhängig geprüft. Ein bestätigtes Telegramm allein genügt nicht.

**Nachweis vom 26.12.2026:** Unabhängiger Laufprüfer `c766cdb3` bestätigte
alle vier Punkte auf `1351d92`. [Prüfmatrix](documentation.md#phase-1-pruefmatrix)
und [beide Docker-Webjobs](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51881246765)
belegen je 13 erwartete Schreibtelegramme, einschließlich des Brokerabbruchs
nach simuliertem Start. Die [Reader-Matrix](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51880869472)
lief auf `30a3969` mit identischem Produktcode. Sichtkontrolle der Warnung bei
überhöhter Rücklesung in beiden Durchgängen (1440 px dunkel und 390 px hell,
zweiter Prüfer `f81c60e4`): vollständige Meldung, kein abgeschnittener Inhalt.
Keine reale Wallbox angesprochen.

### Phase 2 – Reale Wallboxabnahme

**Betreiberbeobachtung:** Die [Stromlimit-Diagnose](documentation.md#stromlimit-diagnose)
zeigte nach 11 A Vorgabe ein Protokoll-ACK, aber weiterhin 6 A wirksames Limit.
Beim freigegebenen Vergleich mit angeschlossenem Fahrzeug zuerst ohne neue
Vorgabe auslesen. Ob der Standby die Abweichung erklärt, ist offen.

- [ ] Nach bestandener Phase 1 Testablauf und Abbruchkriterien festlegen,
  Installationsgrenze fachlich bestätigen und Gerätegrenze frisch auslesen.
  Vor dem ersten realen Schreibtest die Projektleitung informieren und
  eine ausdrückliche Freigabe einholen.
- [ ] Ersten freigegebenen Test ausschließlich über das Weboverlay durchführen.
  Stromvorgabe, Start und Stop getrennt bewerten. Unklare Ausgänge nicht wiederholen.

**Abnahme:** Auftrag, Protokollantwort, zurückgelesene Grenze, gemessener Strom
und tatsächlicher Ladezustand sind getrennt dokumentiert. Das ist noch keine
Automatikfreigabe.

### Phase 3 – Automatische Regelung und Weboverlay

#### 3A – Regelung prüfen und Simulation entwickeln

- [x] Den bestehenden Regler mit synthetischen Tagesverläufen in Docker prüfen.
  Einen reinen Vorschaumodus entwickeln, der dieselbe Entscheidungslogik nutzt,
  aber weder die Automatik aktiviert noch Schreibaufträge auslöst oder vormerkt.
  Auch bei Moduswechsel, Verbindungsabbruch und Neustart **null Schreibzugriffe**
  aus der Vorschau nachweisen. Schreibpfadtests nur an der isolierten Gegenstelle.
- [x] Für die Vorschau optional vorhandene Hausmesswerte nur lesend verwenden.
  Auch ohne Fahrzeug mögliche Ladeleistung berechnen, Annahmen kennzeichnen
  und bei fehlenden oder veralteten Eingangswerten die Berechnung aussetzen.
  Eine simulierte Last nicht als gemessenen Verbrauch zurückführen.

- [x] Die [PV-Regelung](documentation.md#automation-contract) mit realistischen
  Lastverläufen simulieren: wechselnde Hauslast, PV-Spitzen und Werte knapp
  ober- und unterhalb des Mindeststroms. Stromanpassung, Verzögerungen,
  Pause und Wiederaufnahme prüfen und bei Abweichungen korrigieren. Netzbezug
  mit 0 W und einstellbaren positiven Grenzen testen. Bei mitgemessener Wallbox
  deren Leistung nur einmal berücksichtigen.
- [x] Benutzerdefinierte Profile mit und ohne PV-Grenze sowie Zeitfenster
  über Mitternacht und bei Zeitumstellung prüfen. Manuelle Priorität und
  Schutz-Stop auch bei ausbleibenden Messwerten simulieren. MQTT-Ausfall,
  ausbleibende Antwort und ACK mit abweichendem Limit getrennt prüfen.

**Abnahme:** Für jeden Lastverlauf Sollwerte, Wartezeiten und Entscheidungen
mit unabhängig berechneten Erwartungen vergleichen. Die Vorschau bleibt
schreibfrei; im getrennten Modbus-Test die tatsächlichen Telegramme prüfen.

Unabhängig hardwarefrei bestätigt: [Vorschau auf cf6483b](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51906378966)
mit 14.976 Vergleichsschritten je Lauf und den beiden getrennt verzögerten
Messquellen sowie [Entwurf vor und nach dem Speichern](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51907157155/job/160483786838).
Reglerpunkte 3 und 4:
[Reader-Matrix auf 23bcdf5](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51904467681).
Die [Prüfmatrix](documentation.md#phase-3--prüfmatrix-ohne-hardware) trennt
Tagesverläufe, serielle Gegenstelle und Browser-Vorschau.

#### 3B – Regelentscheidungen sichtbar machen

- [x] Leistungsbudget, erlaubten Netzbezug und berechneten Zielstrom anzeigen.
  Netzeinspeisung und PV-Erzeugung unterscheiden. Vorschau, aktiven Modus,
  übermittelte Vorgabe, wirksames Limit und gemessenen Strom getrennt darstellen.
- [x] Erklären, warum der Regler wartet, lädt, pausiert oder gesperrt ist.
  Restzeit bis Anpassung, Pause oder Wiederaufnahme nur bei laufender Frist
  zeigen. Bei geänderten Bedingungen oder Datenverlust die Anzeige korrigieren.

**Abnahme:** Dieselben Szenarien wie in 3A auf Desktop und Mobilgerät durchspielen.
Anzeige und Reglerentscheidung stimmen auch an Schwellen und bei Ausfällen überein.

#### 3C – Redesign entwerfen und vergleichen

- [x] Für Übersicht, Diagramme, Diagnose und Einstellungen zusammenhängende
  Desktop- und Mobilentwürfe in Hell und Dunkel erstellen. Gemeinsame Regeln
  für Typografie, Farben, Abstände, Bedienelemente und Bewegung festlegen.
- [x] Entwürfe mit identischen Beispieldaten der aktuellen Oberfläche gegenüberstellen:
  Laden, Pause, fehlende Daten und Fehler. Unabhängig prüfen lassen, ob Modus,
  Ladestatus und nächste Aktion auf Anhieb verständlich sind.

**Abnahme:** Visuelle Entwürfe und begründete Designentscheidung vor der
Umsetzung vorlegen. Technische Diagnose und Stop bleiben leicht erreichbar.

Unabhängig geprüft: [Entwürfe und damalige Oberfläche mit Original-Logo](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51901573833)
auf `4e8c1d3` (Artefakt `17893053841`). [Entscheidung A mit Messwertlisten aus B](documentation.md#weboverlay-entwurfsentscheidung).
Der [Produktvergleich nach dem Umbau](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51908656367)
auf `e76c67c` (Artefakt `17896219901`, mobil mit Reglerziel und Pausengrund)
ersetzt nicht die getrennten Laufzeitprüfungen in 3D.

#### 3D – Weboverlay vollständig neu gestalten

- [x] Übersicht mit zentraler Ladeanzeige, Moduswahl und Regelstatus aufbauen.
  Energiefluss zwischen PV, Haus, Netz und Fahrzeug nur für belegte Werte
  animieren. Fehlende Messpfade nicht erfinden; reduzierte Bewegung respektieren.
- [x] Interaktive Diagramme mit lesbaren Achsen, Kurven und Zeitraumwahl
  gestalten. In der Diagnose Ursachen, Zeitstempel und Messwerte ordnen.
- [x] Ladeprofile mit kontextabhängigen Feldern und visueller Zeitplanung
  vereinfachen. Speichern und Aktivieren klar trennen.
- [x] Mobile Ansicht mit unterer Navigation, Touchbedienung und zugänglicher
  Tastatursteuerung umsetzen. Bestehende Bedien- und Archivverträge erhalten,
  PWA-Cachewechsel und Offlineverhalten prüfen.

**Abnahme:** Zwei unabhängige GUI-Prüfungen mit Vorher-/Nachherbildern und
durchgängigen Bedienabläufen. Die [Abnahme auf Zielgeräten](#bedienung-und-mobile-darstellung)
separat dokumentieren.

3B und 3D sind auf `bd3e003` unabhängig bestätigt. Beide [Web-Durchgänge](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51911324933)
prüften die Reader-Anzeige, Bedienabläufe und PWA v48. Zu den zwei visuellen
Vorher-/Nachherprüfungen und ihren Grenzen siehe [Prüfmatrix](documentation.md#phase-3--prüfmatrix-ohne-hardware).

#### Reale Automatikabnahme – unabhängig vom Redesign

- [ ] Nach manueller Abnahme die tatsächlich genutzten Ladephasen anhand der
  Phasenströme prüfen. Drei Phasen sind eingestellt, aber noch nicht bestätigt.
  Laut Betreiber erfasst der Hauszähler die Wallbox mit. Zählerposition,
  Profile, erlaubten Netzbezug und Betriebsgrenzen vor Ort bestätigen.
- [ ] Erst nach gesonderter Freigabe PV- und Zeitregelung an der Anlage mit
  Messwerten vergleichen. Kritische Fehlerfälle in der Simulation belassen.

**Abnahme:** Erwartete Sollwerte, tatsächlich gesendete Befehle und beobachtete
Reaktionen stimmen für die geprüften Lastverläufe überein. Simulations- und
Standortnachweise getrennt führen.

### Phase 3E – Cockpit

**Ziel:** Auf einen Blick erkennen, ob das Fahrzeug lädt, welcher Modus aktiv
ist und was sich als Nächstes bedienen lässt. Technische Details bleiben
erreichbar, ohne die Übersicht zu dominieren.

- [x] Klären, warum Start, Stop und Übernehmen beim Zugriff über den SSH-Tunnel
  nicht bedienbar waren. Bedienverbindung, freigegebene Browseradresse und
  Klickziele getrennt prüfen. Bei einer Sperre den konkreten Grund knapp
  anzeigen. Origin- und CSRF-Schutz erhalten; Stop bei frischer Bedienverbindung
  nicht an Modus, Stromgrenzen oder ESP32 koppeln.
- [x] Drei deutlich verschiedene, interaktive Entwürfe für Desktop und
  Smartphone mit identischen Beispieldaten gegenüberstellen. Ladeleistung
  und Bedienung priorisieren, Erklärungstexte reduzieren. Laden, Pause,
  fehlende Messwerte und gesperrte Bedienung zeigen – ohne Gerätezugriff.
- [x] Die drei Entwürfe dem Projektinhaber zur Auswahl vorlegen. Erst nach
  seiner Entscheidung die gewählte Gestaltung auf Übersicht, Diagramme,
  Diagnose und Settings übertragen. Originales blau-grünes EVSE-Schild,
  alle Funktionen, Tabs und Unteransichten beibehalten.

[Entwürfe öffnen](docs/web-entwuerfe-cockpit.html): A Instrument, B Studio,
C Puls. Zwei unabhängige Sichtprüfungen bestätigen die Auswahlvorlage auf
`62115e2` ([Docker-CI](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/52026395359), Artefakt `cockpit`).
Die 72 Ansichten zeigen simulierte Daten. Gewählt wurde **A – Instrument
(Dial)**. Zwei unabhängige Sichtprüfungen bestätigen die Umsetzung auf
allen vier Seiten einschließlich Stop neben Start und im Seitenkopf.

**Hardwarefrei bestätigt:** Desktop und Mobilansicht in Hell und Dunkel;
Start, Stop und Übernehmen per Touch, Maus und Tastatur gegen eine simulierte
Wallbox, einschließlich gesperrter Zustände. [Prüfnachweise zu `c110b07`](documentation.md#phase-3e--cockpit-prüfumfang-ohne-hardware).
**Betreiberbefund:** Die Bedienprüfung im Browser wurde wiederholt mit 403
abgewiesen. Die lokale Tunneladresse entspricht nicht der im laufenden
Webcontainer freigegebenen Origin. Mit der freigegebenen Webadresse über
das lokale Tunnelende lieferte die Prüfung viermal 200. Der Betreiber
bestätigte, dass Start, Stop und Übernehmen wieder aktiv angezeigt wurden.
Das ist kein Schreibtest und keine reale Hardwareabnahme.

### Phase 4 – Zusammenspiel und Dauerbetrieb

**Hardwarefrei unabhängig bestätigt.** [Prüfvertrag und Messwerte](documentation.md#phase-4--zusammenspiel-und-dauerbetrieb):
Reader-Neustart und Störungen, fünf simulierte Wochen und getrennte
Echtzeitmessung mit zwei Leerlaufvergleichen. Kein Eingriff an der Anlage.

- [x] Wechsel zwischen manueller und automatischer Steuerung in beide Richtungen
  prüfen. Nach manuellem Eingriff darf die Automatik erst nach erneuter
  bewusster Aktivierung übernehmen.
- [x] Neustart, Verbindungsverlust, veraltete Messwerte, verspätete Antworten
  und Uhrfehler simulieren. Keine selbstständige Reaktivierung nach Neustart
  oder Uhrfehler und keine Wiederholung unklarer Schreibaufträge.
- [x] Einen hardwarefreien Langzeittest mit wechselnden Betriebsarten durchführen.
  Laufzeit, CPU, RAM, Reaktionszeiten und Fehlerverlauf dokumentieren und mit
  den Messungen unter „Leistung und Codequalität“ vergleichen.

**Abnahme:** Übergänge und Wiederanlauf sind nachvollziehbar, Fristen bleiben
eingehalten und der Ressourcenverbrauch ist über die Testdauer stabil.
Unbeaufsichtigter Betrieb bleibt eine eigene Entscheidung.

## Weitere Meilensteine

### Installation und Wiederanlauf

- [ ] Vor einer Änderung die tatsächlich eingesetzten Versionen, Compose-Projekte,
  Profile, Netze und Sicherungen abgleichen. Rückweg für Code, Einstellungen
  und Daten dokumentieren. Keine bestehende `bin/.env` ersetzen.
- [ ] Archivzugriff mit einem auf die benötigten Leserechte beschränkten
  Datenbankkonto klären. Die dokumentierte Übergangslösung hat weitergehende
  Rechte. Berechtigungen nur nach gesonderter Freigabe ändern.
- [ ] Ursache des früheren Archivfehlers eingrenzen. Bei einem erneuten
  Ausfall vor der Reparatur Startreihenfolge, tatsächliche Netzwerkzuordnung,
  Erreichbarkeit der Datenbank und Antworten beider Archiv-APIs vergleichen.
  Fehlendes Netz und verspätete Datenbank getrennt simulieren. Ein erfolgreicher
  Wiederanschluss belegt nicht, warum die Verbindung verloren ging.
- [ ] Bei freigegebenem Wartungstermin vor und nach einem Neustart denselben
  historischen Zeitraum öffnen. Haus- und Wallboxkurven mit bekannten Werten
  vergleichen, Livewerte separat prüfen. Falls der Boot-Helfer eingesetzt wird,
  seine Bindung an den aktuellen Container nachweisen.

**Abnahme:** Beide Archive sind nach wiederholten Neustarts des Raspberry Pi
ohne manuellen Netzanschluss wieder sichtbar. Bleibt die Ursache unklar,
den Punkt zur Ursachenanalyse unabhängig vom Wiederanlauftest offen lassen.
Ein grüner HTTP-Status allein genügt nicht. Bei Abweichungen zuerst den Zustand
dokumentieren, nicht Daten neu erzeugen.

### Bedienung und mobile Darstellung

- [ ] Das Redesign unabhängig von der Umsetzung beurteilen lassen. Bei
  identischen Daten prüfen, ob Ladestatus, Modus und nächste Aktion auf
  Anhieb erkennbar sind. Lesbarkeit, einheitliche Gestaltung und Animationen
  auch bei reduzierter Bewegung bewerten. Befunde mit Vorher-/Nachherbildern prüfen.
- [ ] Auf Desktop und Smartphone alle vier Tabs in Hell und Dunkel prüfen:
  erster Aufruf, Neuladen, Themewechsel, Zeitraumwahl und schmale Diagramme.
  Auf Farbwechsel, springende Inhalte und alte PWA-Dateien achten.
- [ ] Auf echten Smartphones Hoch- und Querformat testen: Zeitraum per Touch
  wechseln, Kurven auswählen und Felder mit eingeblendeter Tastatur bearbeiten.
  Keine verdeckten Aktionen, abgeschnittenen Achsen oder überlappenden Hinweise.
- [ ] Settings mit Testdaten vereinfachen: Ladeprofil finden, fehlerhafte Eingabe
  korrigieren, speichern und neu laden. Technische Dienstoptionen von alltäglichen
  Aufgaben trennen. Auch ohne Maus muss erkennbar sein, welche Änderung nur
  gespeichert ist und welche eine eigene Aktivierung erfordert.
- [ ] Lokales HTTPS und PWA-Installation auf dem Zielgerät prüfen. Offline dürfen
  weder alte Messwerte als aktuell erscheinen noch Befehle nachgeholt werden.

**Abnahme:** Ausgelieferte Version und beobachtetes Verhalten sind je Gerät
dokumentiert. Keine Hardwareaktion ist für diesen Durchgang erforderlich.

### ESP32 und RFID – unabhängig vom Regler

- [ ] Vor Flash oder Bewegung jeweils Freigabe, Firmwarestand, Versorgung,
  Verdrahtung und sicheren Bewegungsraum klären.
- [ ] Schloss in beiden Richtungen, Anlernen, Widerruf und Neustartverhalten
  prüfen. Keine echten Kartenkennungen in Berichte oder Testartefakte übernehmen.

**Abnahme:** Bestätigtes Servoziel und beobachtete Mechanik getrennt festhalten.
Der Modellservo ist keine zertifizierte Diebstahlsicherung.

### Leistung und Codequalität

[Reader-Vergleich aus Phase 4](documentation.md#phase-4--zusammenspiel-und-dauerbetrieb):
Leerlauf und Regelbetrieb in Docker. Die übrigen Lastfälle, Komponenten
und Messungen am Zielsystem bleiben offen.

- [ ] Vergleichbare Lastfälle für Leerlauf, Liveanzeige, Archivabfragen und
  Regelbetrieb definieren. Version, Datenmenge, Umgebung und Messdauer festhalten.
- [ ] CPU- und RAM-Verbrauch, Datenbanklast, Netzwerkverkehr und Reaktionszeiten
  für Weboverlay, Reader, Storage und UART-Gateway messen. Bei der Firmware
  Speicherbedarf und Antwortzeiten getrennt bewerten. Simulatorwerte nicht als
  Messwerte des ESP32 oder Raspberry Pi ausgeben.
- [ ] Die größten belegten Engpässe zuerst beheben. Unter gleicher Last vor und
  nach der Änderung messen; nur belegte Verbesserungen ohne Funktionsverlust behalten.
- [ ] Doppelte Logik, komplexe Funktionen und ungenutzten Code je Komponente
  prüfen. Vor dem Entfernen auch optionale Betriebsarten und Aufrufer in
  Compose, Tests und CI berücksichtigen. Vereinfachungen durch Regressionstests absichern.

**Abnahme:** Pro Bereich liegen Vergleichswerte und eine begründete Entscheidung
vor. Erfassungstakt, Datenintegrität, Fristen und Sicherheitsprüfungen bleiben erhalten.

### Docker-Verwaltung vereinfachen

- [ ] Ersteinrichtung und Update am gemeinsamen Einstieg `bin/stack.sh` mit
  einer frischen und einer bestehenden Testinstallation durchspielen. Doppelte
  Schritte entfernen, fehlende Voraussetzungen vor dem Start verständlich melden.
- [ ] Planprüfung, reinen Build, Start, Update, Status und Stop dokumentiert
  nachvollziehen. Prüfen, dass ein reiner Build keine Dienste verändert und
  beim Update vorhandene Konfigurationen, Overlays, Profile und Daten erhalten bleiben.

**Abnahme:** Ein gemeinsamer Einstieg genügt für den Regelbetrieb. Die Dienste
bleiben in getrennten Containern; externe Datenbank und Broker laufen unabhängig.

## Offene Entscheidungen

- **DTSU666:** Messaufgabe und Einbauort vor einer zusätzlichen Integration
  klären. Die bestehende HTTP-Hausmessung ist keine bestätigte DTSU666-Anbindung.
- **Zugriffsschutz:** Der Betrieb ist auf ein vertrauenswürdiges LAN/VPN
  beschränkt. Ein Anmelde- und Berechtigungskonzept wäre ein eigener Auftrag.

## Pflege und Nachweise

Die [dauerhaften Qualitätsregeln](AGENTS.md#tests-und-freigaben) gelten auch
für die Roadmap. Bei einer Abnahme Datum, geprüfte Version, Umgebung, unabhängigen
Prüfer und Ergebnis ohne private Daten festhalten. Bei einer Regression
den Punkt wieder öffnen. Historische Softwaretests nicht als Standorttest zählen.

- [Einrichtung, Betrieb und Wiederanlauf](SETUP.md)
- [Technische Verträge und Prüfnachweise](documentation.md)
- [Bisheriger Gesamtauftrag](docs/aufgaben-checkliste.md) · [Änderungsverlauf](CHANGELOG.md)
