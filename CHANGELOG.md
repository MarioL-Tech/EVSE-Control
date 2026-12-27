# Changelog

## 2026-12-27 18:19 (Europe/Vienna)

- Changelog-Konflikt zwischen kompakter Bedienung (PWA v59) und Phase 4 aufgelöst. Beide Eintragsfolgen bleiben erhalten.

## 2026-12-27 18:16 (Europe/Vienna)

- Phase 4 nach unabhängigen Einzelprüfungen und integrierter Schlussprüfung hardwarefrei abgenommen. Keine Freigabe für unbeaufsichtigten Betrieb oder reale Tests.

## 2026-12-27 18:14 (Europe/Vienna)

- Phase 4: Fünf simulierte Wochen, Reader-Neustart und 33 Minuten Echtzeit mit 20 Regelzyklen ausgewertet. Sieben Messfenster mit CPU, RSS, Deskriptoren, Polls, Reaktionszeiten und gezielten Hausausfällen dokumentiert.

## 2026-12-27 18:11 (Europe/Vienna)

- Phase 4: Vergleichsmaßstab des Readers präzisiert und den abgebrochenen Vorlauf mit nicht geklärter Telegrammabweichung aus der Messreihe ausgeschlossen.

## 2026-12-27 17:57 (Europe/Vienna)

- Phase 4: Betriebswechsel nach unabhängiger Prüfung hardwarefrei bestätigt und Grenzen der beiden Sichtprüfungen dokumentiert. Störfälle und Dauerlauf bleiben offen.

## 2026-12-27 17:41 (Europe/Vienna)

- Reproduktion der nach Uhrkorrektur verworfenen Aktivierung mit unverändertem Ausgangscode und bestandene Gegenproben der korrigierten Engine gegenübergestellt.

## 2026-12-27 17:34 (Europe/Vienna)

- Prüfvertrag und Vergleichsgrenzen für Phase 4 dokumentiert. Echte Prozesslaufzeit bleibt von simulierten Wochen und der separaten Anlagenabnahme getrennt.

## 2026-12-27 17:32 (Europe/Vienna)

- Zeitbeobachtung auch beim Uhrschutz-Stop berücksichtigt. Manuelle Übernahme während einer Stromreduktion darf durch ein spätes ACK keine alte Startfreigabe zurückholen. Nach abgelaufenem Stop das beobachtete Fahrzeugende getrennt von einer Stop-Bestätigung prüfen.

## 2026-12-27 17:29 (Europe/Vienna)

- Uhrfehler im letzten I/O-Schritt und Übergabe einer ausstehenden Startfreigabe an Manuell abgesichert. Im Test die Ergebnisanmeldung bestätigen, Hauswerte vor Aktivierung stabilisieren, Startvorprüfungen vom Polltakt trennen und Ressourcen auch gegen den Leerlauf prüfen.

## 2026-12-27 17:26 (Europe/Vienna)

- Uhrkorrektur gegen die jüngste Beobachtung prüfen, auch bei Rückkehr zur alten Zeitachse. Ein verworfenes Uhrschutz-Ticket bleibt gesperrt; nur eine neue, zum Guard passende manuelle Wahl erhält Vorrang vor diesem Stop.

## 2026-12-27 17:25 (Europe/Vienna)

- Fristfälle für exakte, verspätete Modbus-Echos und fehlendes Empfangsbudget sowie Regressionstests zur Uhrkorrektur und zum einmaligen Schutz-Stop ergänzt.

## 2026-12-27 17:23 (Europe/Vienna)

- Phase 4: gemeinsame Reader-Fixture für Prozessneustart und MQTT-Wiederverbindung, 35 simulierte Tage sowie 30 Minuten Echtzeit-Regelbetrieb mit Leerlaufvergleich in isolierter Docker-CI ergänzt.

## 2026-12-27 17:11 (Europe/Vienna)

- Übersicht gekürzt: Entwurf und Sperrgrund nur einmal, kürzere Links und weniger doppelte Modushinweise. Bei fehlender Verbindung verweisen die Bedienelemente direkt auf den konkreten Status. PWA v59.

## 2026-12-27 17:00 (Europe/Vienna)

- Betreiberprüfung am lokalen Tunnelende ergänzt: vier erfolgreiche Bedienabfragen mit freigegebener Webadresse, alle drei Bedientasten wieder aktiv angezeigt. Keine reale Schreibabnahme.

## 2026-12-27 16:54 (Europe/Vienna)

- Gleiche Browseradresse im LAN und über einen lokalen SSH-Forward beschrieben, inklusive Kontrolle des tatsächlichen TCP-Ziels und Abbruchbedingungen. Keine zusätzliche Freigabe am Pi.

## 2026-12-27 16:53 (Europe/Vienna)

- 3E.1 nach unabhängiger Prüfung des Browserbefunds und des lokalen Origin-Vergleichs bestätigt. Die Ablehnung der Bedienprüfung ist geklärt; ein erfolgreicher Zugriff am Standort bleibt separat nachzuweisen.

## 2026-12-27 16:52 (Europe/Vienna)

- Im isolierten Tastaturtest denselben lokalen TCP-Endpunkt unter Loopback und unter der freigegebenen Browseradresse prüfen. Keine zusätzliche Origin, Freigabe oder Änderung an der Wallbox-Steuerung.

## 2026-12-27 16:29 (Europe/Vienna)

- Nach Zeitüberschreitungen im älteren Weblauf die Wartezeit für stabile Profilaufnahmen begrenzt und den Mauszeiger vor dem Tastatur-Fokustest außerhalb der Hilfetasten positioniert. Keine Änderung der Produktoberfläche.

## 2026-12-27 16:24 (Europe/Vienna)

- Übertragung des Dial-Entwurfs nach zwei unabhängigen Sichtprüfungen bestätigt. Abweichende Darstellung der gesperrten Speichertaste dokumentiert. Die Tunneldiagnose bleibt offen.

## 2026-12-27 16:20 (Europe/Vienna)

- Beide v58-Bildsätze und den Eingabenachweis verlinkt. Die Profilbeschriftungen sind in beiden Läufen sichtbar, das geprüfte mobile Auswahlfeld erreicht rund 11,8:1 Kontrast.

## 2026-12-27 15:57 (Europe/Vienna)

- In Settings wechseln Auswahlfelder und Schaltflächen Text- und Hintergrundfarbe ohne kontrastarmen Übergang. Die Druckbewegung bleibt erhalten. Browserprüfung der Übergangsregeln ergänzt, PWA v58.

## 2026-12-27 15:55 (Europe/Vienna)

- In der Einrichtung beide Stop-Tasten und den rein lesenden Vergleich von localhost und IPv4-Loopback am selben SSH-Tunnel erklärt.

## 2026-12-27 15:52 (Europe/Vienna)

- Profilaufnahmen nach dem Themewechsel stabilisieren. Fünf Beschriftungen im benutzerdefinierten Profil zusätzlich im gescrollten Browserfenster prüfen und abbilden.

## 2026-12-27 15:50 (Europe/Vienna)

- Hardwarefreie Cockpit-Prüfung mit beiden Stop-Tasten, Mischversionen und drei Eingabearten dokumentiert. Die HTTP-Ablehnung am Tunnel ist vom noch offenen Browserbefund getrennt.

## 2026-12-27 01:57 (Europe/Vienna)

- Stop neben Start erst mit passender Bedienlogik anzeigen. Gemeinsame Sofortsperre, beide Stop-Ziele bei Prüffehlern und einen simulierten älteren Controller testen. Erwarteten Chromium-403 mit der URL des abgewiesenen GET abgleichen. PWA v57.

## 2026-12-27 01:54 (Europe/Vienna)

- Stop direkt rechts neben Start ergänzt, Übernehmen darüber. Der feste Stop im Kopf bleibt erreichbar. Beide nutzen denselben Steuerpfad. Layout-, Sperr-, Mischversions- und PTY-Tests angepasst, PWA v56.

## 2026-12-27 01:42 (Europe/Vienna)

- Die absichtliche 403-Antwort im Browser-Negativtest erzeugt eine Chromium-Konsolenmeldung. Jetzt genau diesen GET und genau eine zugehörige Meldung im Sperrfall verlangen; alle übrigen Fehler bleiben Testfehler.

## 2026-12-27 01:31 (Europe/Vienna)

- Prüfumfang von Phase 3E in der technischen Dokumentation abgegrenzt: Entwurfsauswahl, Übertragung, ältere HTML-Editoren und Aussagegrenzen des Tunneltests.

## 2026-12-27 01:24 (Europe/Vienna)

- Ältere HTML-Editoren mit Hinweis außerhalb des Stromstellers abfangen. Rückmeldung vor der Busy-Sperre platzieren, damit Stop nach Übernehmen oder Start nicht durch einen DOM-Fehler gesperrt bleibt. Mischversionstest mit und ohne Plus/Minus ergänzt. PWA v55.

## 2026-12-27 01:19 (Europe/Vienna)

- Dial-Sichtprüfung: unbestätigte Moduswechsel bereits am Instrument kennzeichnen, Sperrgrund und Grenzen direkt beim Entwurf zeigen. Zusätzliche Viewport-Prüfung mit bedienbaren Aktionen und HTTP 403 bei 320, 390 und 1440 px in Hell und Dunkel. PWA v54.

## 2026-12-27 01:17 (Europe/Vienna)

- Tunnel-Diagnose präzisiert: Testrechner, Loopback- und LAN-Bindung, curl-Anzeige 000 und wirksame Browserfreigabe getrennt erklären.

## 2026-12-27 01:12 (Europe/Vienna)

- Nach Sichtprüfung der ersten Dial-Ansichten Stromsteller und Aktionen vor Modus- und Fahrzeugdetails platziert. Mobil kompaktere Messwerte; Moduslink springt direkt zur Auswahl. Geometrie und Navigation in den Browsertests nachgezogen. PWA v53.

## 2026-12-27 01:09 (Europe/Vienna)

- Die drei Eingabewege bis zur simulierten Wallbox und nach Brokerverlust prüfen. Bei abgewiesenem POST ohne Versand Zugriff/Sitzung (403) und fehlende Bedienverbindung (503) unterscheiden. PWA v52.

## 2026-12-27 01:07 (Europe/Vienna)

- Phase 3E: Auswahl A (Dial) auf alle vier Ansichten übertragen. Messbogen nur bei frischen Daten, Plus/Minus bearbeiten ausschließlich den lokalen Strom-Entwurf. Tests für Skala, Frische, Bedienung und die präzise 503-Meldung nach Brokerverlust angepasst. PWA v51.

## 2026-12-27 00:53 (Europe/Vienna)

- Nach einem fehlgeschlagenen Stack-Build prüft die isolierte Smartmeter-Fixture den Abruf je Fehlerfall und den genauen Rückkehrwert. Fehlerdiagnose trennt Quellenstatus, Redirect-Prüfung, Liveness und Wallbox-API ohne Antwortinhalte. Ursache des ursprünglichen Ausfalls offen.

## 2026-12-27 00:49 (Europe/Vienna)

- Die Layoutprüfung testet auch nach einem simulierten Verbindungsverlust alle drei gesperrten Trefferflächen, die Fokussperre und das Ausbleiben von POSTs bis zur Wiederkehr.

## 2026-12-27 00:46 (Europe/Vienna)

- Die isolierte Layoutprüfung betätigt Übernehmen, Start und Stop zusätzlich per Touch, Maus und Tastatur und vergleicht jeden simulierten HTTP-Auftrag mit dem erwarteten Wert.

## 2026-12-27 00:44 (Europe/Vienna)

- Die drei Cockpit-Studien sind unabhängig als Auswahlvorlage bestätigt. Bei HTTP 200 unterscheidet die Übersicht nun fehlende Bediensitzung, ausgelasteten Reader und fehlgeschlagene Wallbox-Abfrage. Zugriffsschutz unverändert, PWA v50.

## 2026-12-27 00:40 (Europe/Vienna)

- Cockpit-Entwürfe: Skala vom letzten Teilstrich abgesetzt und manuelle Aktionen auch bei laufendem Ladevorgang wie im Bestand verfügbar. Test für Stop bei fehlender Messung im Demoablauf ergänzt.

## 2026-12-27 00:39 (Europe/Vienna)

- Die Bedienprüfung unterscheidet gesperrten Zugriff (403) von fehlender Verfügbarkeit (503). Tunnelhinweise und Tests für Host, Port und gesperrte Aktionen ergänzt. Keine Freigabe geändert. PWA v49.

## 2026-12-27 00:38 (Europe/Vienna)

- Phase 3E: Drei getrennt gestaltete, lokal bedienbare Cockpit-Studien mit simulierten Zuständen und eigenem Docker-Browsertest ergänzt. Keine Änderung der laufenden Website oder ihrer Zugriffsregeln.

## 2026-12-27 00:34 (Europe/Vienna)

- Phase 3E „Cockpit“ vor Phase 4 eingeplant: gesperrte Bedienung untersuchen und drei Entwürfe für Desktop und Smartphone vor der Umsetzung zur Auswahl stellen.

## 2026-12-26 23:54 (Europe/Vienna)

- Prüfmatrix präzisiert: Der HTTP-Formattest verwendet Start, der durchgängige Bedienlauf prüft auch Stop.

## 2026-12-26 23:52 (Europe/Vienna)

- Hardwarefreie Abnahme von Regleranzeige und Weboverlay in Roadmap und Prüfmatrix belegt. Beide GUI-Nachprüfungen umfassen die schmalen Zeitachsen, getrennte Bedien- und Messdaten sowie den PWA-Wechsel. Reale Abnahmen bleiben offen.

## 2026-12-26 07:47 (Europe/Vienna)

- Die Übersicht benennt die geprüfte Bedienverbindung ausdrücklich und erklärt, dass Messwerte getrennt abgerufen werden. Beide GUI-Durchgänge prüfen die Rückmeldung zusammen mit „Live“ bzw. „Offline“ und erreichbarem Stop. PWA v48.

## 2026-12-26 07:41 (Europe/Vienna)

- Alte Tabs behalten bei aktiver Automatik die vertraute Schlüsselliste. Nur kompatible Anzeige-GETs fordern die Entscheidung an; HTTP-/MQTT-Test für Versionswechsel und Schreibvorprüfung ergänzt. Schmale Zeitachsen nutzen den freien Rand, der Browsertest wartet beim Wechsel auf 320 px auf das Resize-Ereignis. PWA v47.

## 2026-12-26 07:26 (Europe/Vienna)

- Unabhängige Abnahme der schreibfreien Vorschau mit Referenzwerten,
  Quellenverlust und Wiederkehr belegt. Den geprüften mobilen Vergleich
  mit Kurzfassung der Reglerentscheidung verlinkt.

## 2026-12-26 07:22 (Europe/Vienna)

- In der einspaltigen Übersicht Reglerziel, Pausengrund und laufende
  Frist direkt an der Leistung anzeigen. Dieselbe Beobachtung und Ablaufzeit
  wie im Detail, kein zusätzlicher Abruf. Sichtbereich, Ausfall und Wechsel
  zur historischen Anzeige in der Browsermatrix prüfen. PWA v46.

## 2026-12-26 07:16 (Europe/Vienna)

- Die Kalenderansicht nennt die erfasste Dauer einmal für den
  Wallbox-Datenstrom, nicht bei jedem Feld mit fehlenden Werten. NULL-Fall
  und unverdeckte Vorschau-Ergebnisse im sichtbaren Bereich prüfen. PWA v45.

## 2026-12-26 07:13 (Europe/Vienna)

- Anleitungen für untere Navigation, Stop-Rückmeldung, Messwertauswahl,
  Schloss und Diagnose an die tatsächlichen Ansichten angepasst. Prüfmatrix
  um Bedienwege, durchgängigen Reglerpfad und Offlinegrenzen ergänzt.

## 2026-12-26 07:08 (Europe/Vienna)

- Verspätetes ESP32-Skript im Test asynchron zulassen, simulierten
  unbekannten Ausgang vor dem Stop-ACK zurücksetzen und Vertrag für die
  Moduswahl präzisieren. Gesamtprüfung schließt den Entwurfsvergleich ein.

## 2026-12-26 07:06 (Europe/Vienna)

- Reglerfristen bei bekanntem Messausfall verwerfen. Am Moduswechsel
  Start und Übernehmen sperren, Stop unabhängig halten. Spät geladene
  Schlossbedienung mit der Modusanzeige abgleichen. Reale Testkette bis
  zur PV-Anzeige, Gegenproben und Bildnachweise erweitern. PWA v44.

## 2026-12-26 07:00 (Europe/Vienna)

- Asynchrone Browser-Gegenprobe für verzögerte Messquellen korrigiert;
  Fehler erst beim nächsten vollständigen Anfragenpaar einspeisen.

## 2026-12-26 06:59 (Europe/Vienna)

- Die Live-Vorschau verwirft Ausfälle sofort und stoppt bei Uhrfehlern,
  auch bei hängender zweiter Quelle. Modusbeobachtung vor Inspect registrieren,
  inaktive Korrekturfelder nach Fokuswechsel ausblenden und Farbwechsel bei
  reduzierter Bewegung ohne Zwischenfarben prüfen. PWA v43.

## 2026-12-26 06:48 (Europe/Vienna)

- 3A-Reglerpunkte 3 und 4 nach Korrektur der Inspect-Priorität
  unabhängig hardwarefrei bestätigt. Reader-Matrix und PTY-Nachweise zugeordnet.

## 2026-12-26 06:46 (Europe/Vienna)

- Stack-Prüfung wählt die PV-Grenze vor der Eingabe. Zweiphasige
  8-A-Vorschau vor dem PHP-Speichern sowie Lifecycle, erneute Verbindung
  und Neuladen während der Wiederaufnahmefrist gesondert absichern.

## 2026-12-26 06:42 (Europe/Vienna)

- Fällige Stromsenkungen und Budgetpausen gegenüber passiven Inspects
  schützen. PTY-Überlagerungen mit 230/260 V, unabhängige Sollstufen und
  Fristen für alle Vergleichsverläufe sowie HOUSE-Anlauf in der Browseruhr prüfen.

## 2026-12-26 06:36 (Europe/Vienna)

- 3C mit Original-Logo unabhängig bestätigt. Unklaren Auftragsausgang oben
  zeigen und Rücklesung statt Start hervorheben. Palettenprüfungen aktualisiert,
  GUI-Nachweise auch bei separatem Testfehler sammeln; PWA v42.

## 2026-12-26 06:33 (Europe/Vienna)

- Fälligen Schutz-Stop bei Messausfall nicht durch Anzeige-Inspect
  verdrängen lassen. PTY-Fall: Inspect während ausgefallener Spannungsmessung.

## 2026-12-26 06:30 (Europe/Vienna)

- Stop-Rückmeldung direkt beim Knopf, Pausengründe aus dem Reader und
  Moduswahl-Sprungziel. Manuelle Ansicht und Minuteninspektion korrigiert.
  Hausfluss bei Ablauf zurücksetzen. Browser-Matrix aus Engine-Vektoren, PWA v41.

## 2026-12-26 06:25 (Europe/Vienna)

- Phase 3: Neue Übersicht mit getrennten Messpfaden und Stop im Kopfbereich,
  mobile Navigation, Diagnose, Diagramminspektion und Wochenplanung. PWA v40.
  Regleranzeige nur auf Anforderung, alte Inspect-Antwort erhalten. Frischeprüfung
  der Vorschau und Vergleichsvektoren für Zeitfenster und Messlücken erweitert.

## 2026-12-26 06:14 (Europe/Vienna)

- Die Entwürfe verwenden auf Desktop und Mobilgeräten das vorhandene
  blau-grüne EVSE-Schild. Logo, Favicons und PWA-Symbole bleiben unverändert.

## 2026-12-26 06:10 (Europe/Vienna)

- Die Vergleichsserie prüft den manuellen 10-A-Entwurf sowie Netzleistung
  und Richtung vor der Aufnahme. Vorschau, Datenquellen und Gestaltungsentscheidung dokumentiert.

## 2026-12-26 06:08 (Europe/Vienna)

- Im Designvergleich vor jeder Aufnahme auch auf die unabhängige
  Hausmessung, Moduswahl und gegebenenfalls Reglerbeobachtung warten.

## 2026-12-26 06:06 (Europe/Vienna)

- Vergleich der bisherigen Übersicht mit beiden Entwürfen für dieselben
  vier Zustände ergänzt. Modusgrenzen, Fehlerhinweise und Erreichbarkeit
  beim Scrollen in der Entwurfsansicht nachgeschärft.

## 2026-12-26 06:04 (Europe/Vienna)

- Regelvorschau im Browser mit lokalen Testwerten oder optionalen Messwerten,
  zeitlich begrenzte Reglerbeobachtung und Vergleich mit synthetischen
  Tagesverläufen und dem nativen Reader ergänzt. PWA v39.

## 2026-12-26 06:01 (Europe/Vienna)

- Zwei statische Webentwürfe mit identischen Beispieldaten, vier Seiten
  und vier Betriebszuständen für die unabhängige Designbewertung ergänzt.

## 2026-12-26 05:56 (Europe/Vienna)

- Roadmap: schreibfreie Simulation und Regleranzeige vor Entwurf und
  Umsetzung des Weboverlay-Redesigns eingeplant. Reale Abnahmen getrennt.

## 2026-12-26 04:50 (Europe/Vienna)

- Die Layoutprüfung erwartet den Ausleseknopf ausschließlich auf der Diagnoseseite.

## 2026-12-26 04:31 (Europe/Vienna)

- Frontend-Test mit klickfähigem Diagnoseelement ergänzt und Grenzen der
  einmaligen Abfrage bei langen Reader-Timeouts dokumentiert.

## 2026-12-26 04:25 (Europe/Vienna)

- Die Diagnose lässt den Bedienplatz für Inspect und Stop frei. Jeder Leseblock
  benötigt das volle Antwortbudget. Die Anzeige nennt ausdrücklich den Sendeversuch.

## 2026-12-26 04:22 (Europe/Vienna)

- Diagnose → Stromlimit prüfen: Momentaufnahme mit Differenz zur letzten
  Stromvorgabe des Readers, Herkunft, Alter und ACK. PWA v38, Browser-
  und PTY-Prüfungen ergänzt.


## 2026-12-26 04:21 (Europe/Vienna)

- Reader und Web-API: separaten, rein lesenden Diagnoseabruf für Firmware,
  Geräteobergrenze, wirksames Limit und Kommunikations-Timeout vorbereitet.
  Der letzte Stromvorgabeversuch stammt aus dem laufenden Reader, nicht
  aus einem Rücklesen des nur schreibbaren Registers 0x4100.

## 2026-12-26 03:23 (Europe/Vienna)

- Alle vier Punkte von Phase 1 nach unabhängiger Prüfung auf `1351d92`
  abgehakt. Beide Webjobs mit jeweils 13 erwarteten PTY-Schreibtelegrammen,
  Desktop- und Mobilansicht geprüft. Keine Freigabe für Phase 2.

## 2026-12-26 03:04 (Europe/Vienna)

- Prüfmatrix der manuellen Bedienung den jeweiligen Browser-, HTTP-, MQTT-
  und Modbus-Tests zugeordnet. Simulierte Zustände von Standortnachweisen getrennt.

## 2026-12-26 03:02 (Europe/Vienna)

- Phase 1: Ausfall des isolierten MQTT-Brokers nach einem im Simulator
  ausgeführten Start bis zur Browseranzeige prüfen. Technischen Vertrag
  zur zeitlichen Zuordnung von Rückmeldung und Livewerten ergänzt.

## 2026-12-26 02:57 (Europe/Vienna)

- Phase 1: Manuelle Aufträge zeigen die angeforderte Stromgrenze, getrennte
  Rücklesewerte und fehlende oder abweichende Bestätigungen. Live-Messwerte
  bleiben unabhängig. PWA-Shell v37 und erweiterte Browser-/PTY-Prüfungen.

## 2026-12-26 02:54 (Europe/Vienna)

- Wallboxsteuerung in der Roadmap priorisiert: hardwarefreie Handbedienung,
  gesondert freizugebende reale Abnahme, automatische Regelung und gemeinsamer
  Dauerbetrieb. Für jede Phase sind Prüfschritte und Abnahmekriterien festgelegt.

## 2026-12-26 02:51 (Europe/Vienna)

- Roadmap um priorisierte Prüfungen für Wiederanlauf, Regelung, Leistung,
  Codequalität, Bedienung und Docker-Verwaltung erweitert. Dauerhafte Regeln
  für Sicherung, Regressionstests und unabhängige Abnahmen in `AGENTS.md` präzisiert.

## 2026-12-26 02:44 (Europe/Vienna)

- `ROADMAP.md` ergänzt: Softwarestand, offene Standort- und Hardwareprüfungen
  sowie Abnahmekriterien für Wiederanlauf, Weboberfläche, Laden und ESP32.
- READMEs, Einrichtung, technische Dokumentation, MQTT-/UART-Referenzen und
  Übergabestatus nach dem Merge von PR #75 abgeglichen. Keine Änderung an
  Software, Konfiguration oder Freigaben.

## 2026-12-01 10:52 (Europe/Vienna)

- Installationsanleitung in `SETUP.md` umbenannt; Stack-Betrieb und Settings-Feldmatrix
  ergänzt. Technische Verträge und bisherige Prüfberichte in `documentation.md`
  zusammengeführt. Aufgabencheckliste sowie Pin-, UART- und MQTT-Referenzen bleiben
  unter `docs/`. Verweise, Stack-Hilfe und CI-Eingaben an die neuen Pfade angepasst.
- Projektregel präzisiert: Code auf Branches im bestehenden Checkout testen,
  keine neuen Testordner oder Worktrees anlegen.

## 2026-12-01 05:14 (Europe/Vienna)

- G5 unabhängig bestätigt: genau ein offener, nicht als Draft markierter
  Gesamt-PR #75 nach G4. 77 erwartete Dateien und 13 erfolgreiche PR-Checks
  auf `80dae36`. Die Checkliste dokumentiert damit alle 28 Abnahmen im
  hardwarefreien Umfang. Kein Merge, Flash oder Deployment.

## 2026-12-01 04:49 (Europe/Vienna)

- Unabhängige Gesamtprüfung nach der Textkorrektur auf `fc9c6bd` bestanden.
  Anforderungsmatrix, überprüfte Logik und Grenzen in
  `docs/abschlusspruefung.md`. Die Bereitstellung und getrennte Verifikation
  des Gesamt-PR sind der nachgelagerte Übergabeschritt.

## 2026-12-01 04:45 (Europe/Vienna)

- Gesamttest auf `1314cf2`: alle 13 Jobs der sechs Workflows bestanden,
  einschließlich beider Browser-/PTY-Tests mit einmaliger POST-Beobachtung.
  Beide Screenshot-ZIPs und der Startplan wurden heruntergeladen und geprüft.
  Unabhängige Paketabnahmen mit Fundstellen in der Aufgabencheckliste.
- Der Kaltstart mit beiden SQL-Kalenderkurven und die zwei unabhängigen
  16-Zellen-Sichtprüfungen liefen auf `397e697`; seitdem sind Produktcode,
  Stack, Bilderzeugung und Kaltstartfixture unverändert. Kein Hardwaretest.

## 2026-12-01 04:20 (Europe/Vienna)

- CI: Chromium lieferte dem Test den Antwortkörper eines Modus-POST über das
  Debugprotokoll nicht mehr. Die Fixture liest jetzt im Browser einen Klon
  der originalen Antwort und übernimmt nur die geprüften Felder. Kein zweiter
  HTTP-Aufruf, kein Mock der Antwort; Status, IDs, UI-Beobachtungen und die
  exakte PTY-Schreibfolge bleiben Pflicht. Positive/negative Streamprobe mit
  echtem Chromium und lokalem HTTP im isolierten Container bestanden. Keine
  Produktionsänderung.

## 2026-12-01 04:08 (Europe/Vienna)

- Zweite Sichtprüfung: Der Readerstatus war gekürzt, aber die getrennte
  Rückmeldung des Profilabrufs enthielt weiterhin technische Einrichtungsdetails.
  Sie nennt jetzt nur den Profilstatus und verlinkt weiterhin die Profile.
  Browserregression für deaktivierte/nicht verfügbare Profile, Verlinkung
  und ausbleibende POSTs. Theme-Test erwartet den kurzen Status, prüft aber
  weiter den echten Settings-Sprung sowie Start-/Stop-Freigaben. Shell v36.

## 2026-12-01 03:58 (Europe/Vienna)

- Unabhängige Schlussprüfung: technische Einrichtungsschritte standen noch
  direkt auf der Übersicht. Jetzt zeigen kurze Statusmeldungen die fehlende
  Voraussetzung; die vorhandenen Links führen weiterhin zum richtigen
  Settings-Bereich. Einrichtungsdetails bleiben in der Installationsanleitung.
  Keine Änderung an Bedienfreigaben, Regler, Schnittstellen oder Aufträgen.
  PWA-Shell v35. Betroffene Abnahmen werden erneut geprüft.

## 2026-12-01 03:51 (Europe/Vienna)

- B2/B3 unabhängig auf `e1da064` bestätigt: beide Webrunner prüften auch
  den Quellenverlust, den Schutz-Stop und die manuelle Übernahme bis zu den
  neun erwarteten PTY-Schreibframes. Zeitumstellung separat im Reader getestet.
- F1/F3 unabhängig nachgeprüft. Alle 13 Jobs der sechs Workflows bestanden
  auf demselben Softwarestand. Beide Screenshot-Archive und das auslieferbare
  Startplan-TAR gegen Prüfsummen, Inhalt und Revision geprüft. Kein Flash,
  keine produktive Konfigurationsänderung und kein Pi-Test.

## 2026-12-01 03:38 (Europe/Vienna)

- Unabhängige aktuelle Abnahmen D1/D3/E3/G2/G3 in der Aufgabencheckliste
  zusammengeführt. Zwei visuelle Prüfdurchgänge mit je 16 Zellbögen und
  Originalbildern, ergänzt um Chromiumprüfungen in sechs Breiten und 37
  Themefällen. Synthetische Daten; keine Hardwareabnahme.
- Kaltstart auf `e1da064` bestätigt beide historischen SQL-Kurven bei
  unveränderten Web-/DB-Identitäten vor und nach dem Neustart. Fehler in der
  äußeren Aufräumhülle und die separat bestätigte Abschaltung sind dokumentiert.

## 2026-12-01 03:26 (Europe/Vienna)

- CI-Fehler im neuen Quellenverlusttest eingegrenzt: Die simulierte
  Offlineantwort gab fälschlich noch zehn Sekunden Frische an und wurde von
  der Website als Lesefehler statt als Offline erkannt. Dieselbe PHP-Fixture
  durch den echten JS-Parser geschickt: vorher **Lesefehler**, jetzt
  **Offline** bei null verbleibender Frische. Produktionsparser, Schutz-Stop,
  Zeitgrenzen und PTY-Assertions unverändert. Kein behaupteter End-to-End-
  Erfolg allein aus dieser gezielten Gegenprobe.

## 2026-12-01 03:24 (Europe/Vienna)

- PHP-Router lädt Composer nicht mehr für statische Dokumente, Assets und
  Liveness; APIs behalten den Loader. Vier frische PHP-Aufrufe und ein
  netzloser HTTP-Test prüfen Antwortbytes, Typen, Header und Weiterleitung.
- PHP-Quellprüfung in drei Bereichen dokumentiert. Die vermutete Einsparung
  im Smartmeter-Cache wurde **nicht** übernommen: Ein gezielter Gegenversuch
  verlor sonst den Zeitrücksprung zwischen zwei Lesern (82 Prüffälle mit
  Originalcode bestanden).
- Diagnose zeigt keine doppelte Altersangabe mehr; Messzeit, Restgültigkeit
  und Frischeprüfung bleiben. 58 Kalender-/Frontendfälle und separater
  PWA-Generationswechsel auf Shell v34 im Testcontainer bestanden.

## 2026-12-01 03:16 (Europe/Vienna)

- Unabhängige Sichtprüfung fand im Stundenarchiv zwei mehrdeutige numerische
  Datumsformate: Der native Picker richtet sich nach dem Gerät. Die geladene
  Zeitspanne schreibt den Monat jetzt aus und behält beide UTC-Offsets bei.
  Keine Änderung an Auswahlwert, Abfragegrenzen oder Verdichtung. PWA v33.
- 34 Kalenderfälle, PWA-Generationswechsel und zwei Browserläufe mit je
  16 Zellen auf dem Kandidaten bestanden; mobile befüllte Archivansicht
  tatsächlich angesehen. Unabhängige Nachsicht der Änderung steht separat aus.
- Gehosteter Vorstand `1f50a06`: beide Webjobs vollständig grün, zwei
  GUI-Archivdownloads und Startplan per SHA-256 bestätigt. Beide Manifeste
  enthalten alle 16 Zellen und ihre referenzierten Bilder. Startplan: genau
  eine `bin/.env` (0600), Inhalt identisch zum Git-Beispielblob. Kein Deployment.

## 2026-12-01 03:11 (Europe/Vienna)

- B2/B3-Fixture beginnt mit unvollständigem PV-Entwurf. Auswahl darf
  bis zur echten Bearbeitung in Settings nichts aktivieren. Custom nutzt
  Zeitfenster; Wiener Zeitumstellungen bleiben deterministisch im Engine-Test.
- Nach dem am PTY beobachteten PV-Sollwert fällt die simulierte Hausquelle
  aus. Die Browserprüfung verlangt Schutz-Stop, passende Reader-Rückmeldung
  und manuellen Vorrang, auch nach Wiederkehr. Kein Fehlerschalter im Produkt.
  Neun Frames und die beiden Quellenwechsel separat am lokalen Test-PTY
  geprüft; der gehostete Gesamtlauf wird getrennt bewertet.

## 2026-12-01 03:06 (Europe/Vienna)

- Browser prüft den Service-Worker-Wechsel mit einem tatsächlich offenen,
  kontrollierten Altclient: Die neue Generation wartet, bis der letzte alte
  Client schließt; danach ist nur der neue Cache mit der aktuellen CSS belegt.
  Zwei erfolgreiche Läufe in Chromium im netzlosen Testcontainer. Eigene
  synthetische Altgeneration; vertrauenswürdiges HTTPS, echte Offline-Navigation
  und API-Grenzen bleiben Aufgaben des separaten TLS-Tests.
- Veraltete Bedienhinweise in README und Installation berichtigt. Beide
  16-Zellen-GUI-Fixtures prüfen sichtbare Texte auch nach Fehler, Erholung
  und Reload; beide im Wegwerfgast bestanden. Erster Sichtdurchgang und
  Stackpakete unabhängig bestätigt; keine Hardwareabnahme.
- Die durchgängige Browser-/PTY-Kette auf `1f50a06` bestand in beiden
  Webjobs (142333755428 und 142333756089). Der frühere Lauf auf
  `f2d8cbd` meldete einen Timeout beim Warten auf die Modusantwort;
  dessen Ursache ist nicht zweifelsfrei belegt.

## 2026-12-01 02:50 (Europe/Vienna)

- Manuelle Vorlage und Apply/Stop/Start im selben realen Browser-/Readerpfad
  wie die Moduswahl prüfen. Die simulierte Station lehnt einen konkreten
  Stromwert ab und verliert beim zweiten Stop das Echo; die Fixture verlangt
  genau acht erwartete Frames, kein Nachholen beim Neuladen.
- Separater lokaler PTY-Test prüfte beide Fehlerreaktionen der Teststation;
  kein Ersatz für die vollständige gehostete Browserkette. Kein Hardwarezugriff.
- Kaltstart mit beiden SQL-Kalenderkurven auf `f2d8cbd` wiederholt. Beide
  erweiterte GUI-Matrizen auf diesem Stand erzeugt; 32 Vergleichsbilder
  aus getrennten Baseline-/Ziel-Checkouts. Die unabhängigen Sichturteile
  werden separat geprüft, kein Haken allein für erzeugte Bilder.

## 2026-12-01 02:43 (Europe/Vienna)

- Tastatur-Sprunglink bei Fokus oberhalb der Marke statt über der Navigation.
  Settings-Dienstkategorie bei 390 px per Touch geöffnet und geschlossen.
  Layout- und Settings-Browser bestanden. Shell v32.
- Zwei GUI-Fixtures um tatsächliches Neuladen und sechs aufeinanderfolgende
  Fahrzeugkartenbilder je Modus/Viewport ergänzt. Beide lokalen 16-Zellen-Läufe
  prüfen sichtbare Bewegung, Reduced Motion und Ende bei offline.
- In der separaten Modusfixture wechseln zwei echte Browser-Aktivierungen
  den Reader-Regelplan. Neuer CI-Schritt verlangt frische zurückgelesene
  Limits und genau die zugehörigen PTY-Schreibframes. Profilstore,
  JS/Python-Syntax lokal im Container geprüft; voller Durchlauf noch offen.
- Gemeinsamer expliziter CI-Auslöser für Gesamtprüfstände ohne Änderung am
  Stack-Einstieg. Unabhängige Paketbefunde in der Aufgabencheckliste.

## 2026-12-01 02:29 (Europe/Vienna)

- Settings-Schiebeschalter neu gestaltet, per Maus, Tastatur und Touch in
  Hell/Dunkel geprüft; bei reduzierter Bewegung ohne Übergang. Shell v31.
- Entfallene Haus-Abrufzeit/Abrufalter nicht mehr für die Darstellung
  formatieren; Frischeprüfung und Datenmodell bleiben unverändert.
- Profilfelder und browserlokales Theme zur Feldmatrix und zur echten
  PHP-/Browserfixture ergänzt; keine Modusaktivierung beim Speichern.
- `bash bin/stack.sh --help` erklärt Build und Betrieb ohne Docker-Zugriff
  oder Erzeugen eines Plans. Reiner Build und Betriebsfreigaben unverändert.

## 2026-12-01 02:22 (Europe/Vienna)

- Vier aufklappbare Settings-Kategorien; jede Dienstliste startet zugeklappt.
  Leere Zeitfelder zeigen Beispiele ohne vorbelegten Wert. Im Docker-Browser
  Eingabe, Konflikte, Kategoriebedienung und 37 Themefälle geprüft.
- Ein Schlossauftrag sperrt den nächsten Klick bis zu einer neuen Inspektion.
  Die vor dem Schreiben ermittelte Zielrichtung gilt nicht als Wirkung.
  Beide Richtungen im Browser mit simuliertem Gateway geprüft, ohne Hardware.
- A2: Der unabhängige Prüfer bestätigt den Kaltstartnachweis für beide
  Kalenderkurven auf `20e4e6d`. Begründete Nichtänderungen im Reader,
  Storage, Gateway, Firmware und Stack gesondert dokumentiert.

## 2026-12-01 02:10 (Europe/Vienna)

- Alle 71 bearbeitbaren Dienstfelder über echten Browser und PHP gespeichert,
  neu geladen und im Compose-Modell nachgewiesen. Geräte, Netze, Portbindung,
  History-Overlay und Fallbacks am jeweiligen tatsächlichen Ziel geprüft.
- Kalender-Kaltstartfixture misst gerenderte Auf-/Abwärtssegmente und liest
  beide SQL-Antworten separat gegen. Neuer Wegwerfgast-Lauf bestanden.
- Auf der Diagrammseite unsichtbare Wallbox-/Frischefelder nicht formatieren
  oder suchen; Warnungswechsel, Ablauf und Chart-Takt bleiben erhalten.
  Statische PWA-Shell v29.

## 2026-12-01 02:02 (Europe/Vienna)

- Unfreigegebenen Startplan als eigenes Übergabeartefakt vorbereitet. Das
  Archiv enthält die editierbare `bin/.env` aus dem Git-Stand, nie die
  Betreiberdatei. Frische Installation und Ablehnung bei Bestand getestet.
- Paketprüfung: Diagnosetrennung bestanden; vollständiger Settings-Rundlauf
  und unabhängig belegter SQL-Browser-Kaltstart weiterhin offen.

## 2026-12-01 01:54 (Europe/Vienna)

- Browserprüfungen an das einzelne Schloss, Hover-Hilfe und die Trennung von
  Diagrammen und Diagnose angepasst. Lücken, Frische, Tastaturbedienung und
  verspätete Archivantworten bleiben geprüft. Installationsanleitung korrigiert.
- C4-Feldmatrix und isolierten Abgleich von PHP-Katalog, Compose-Quellen und
  vier tatsächlich gespeicherten Testwerten ergänzt. Keine Produktivkonfiguration.

## 2026-12-01 01:19 (Europe/Vienna)

- Überarbeiteten Auftrag begonnen, Ausgangsstand lokal gesichert und separat
  geprüft. Erste Arbeiten an manueller Stromvorlage, Schlossbedienung,
  Settings, Gestaltung, Diagnose-Trennung und sichtbaren Kalenderkurven beim
  Kaltstart. Die Aufgabencheckliste unterscheidet Arbeitsstand und Abnahme.

## 2026-12-01 00:56 (Europe/Vienna)

- `docs/aufgaben-checkliste.md` für den überarbeiteten Auftrag neu erstellt:
  vollständiger Originalprompt, parallelisierbare Arbeitspakete und separate
  Subagent-Abnahme vor jedem Haken. Hinzu kommen die unabhängige Schlussprüfung
  am integrierten Stand und die Übergabe in genau einem Gesamt-PR. Die frühere
  Checkliste bleibt in Git nachvollziehbar. Noch keine Umsetzung begonnen.

## 2026-12-01 00:11 (Europe/Vienna)

- `AGENTS.md` auf dauerhafte Arbeitsregeln, Freigabegrenzen und technische
  Vorgaben gekürzt. Verlauf und datierte Nachweise gehören ins Changelog,
  Auftragsstand und Abnahmenachweise in die Aufgabencheckliste. Die
  [bisherige Fassung](https://github.com/MarioL-Tech/EVSE-Control/blob/1686ff055da5e24729bfd410c9122313f8474818/AGENTS.md)
  bleibt in Git nachvollziehbar. Keine Änderung an der Projektsoftware.

## 2026-11-27 01:02 (Europe/Vienna)

- Nach unabhängig bestandenem E3 genau einen nicht-Draft-Gesamt-PR
  [#74](https://github.com/MarioL-Tech/EVSE-Control/pull/74) bereitgestellt:
  `feat/gesamtabschluss` → `main`, Erstellungshead `f789adc`, Basis `cbf15d4`.
  E4 mit URL und Versionszuordnung dokumentiert; dieser Nachtrag wird zur
  selben PR gepusht. Abschließende PR-Checks getrennt von den bereits grünen
  Komponenten-/Webläufen prüfen. Kein Merge oder Deployment.

## 2026-11-27 01:01 (Europe/Vienna)

- E3 durch einen erst nach vollständigem P00–E2-Abhaken neu gestarteten,
  unabhängigen lesenden Prüfer bestanden: `openai/gpt-6.1-sol`, Prüfhead
  `c3aa32a`. Originalpunkte und Ergänzungen gegen tatsächliche Quellen,
  Testpfade, selbst abgefragte GitHub-Daten und 15 geöffnete lokale/gehostete
  Bilder geprüft. Keine konkrete Code-/Nachweislücke im hardwarefreien Umfang;
  keine Hardware- oder Deploymentfreigabe. E4 bleibt bis zur PR-Bereitstellung offen.

## 2026-11-27 00:54 (Europe/Vienna)

- E1/E2 am finalen Web-Teststand `ac48c20` belegt: GitHub-Lauf
  45911719752 mit beiden unabhängigen Webjobs vollständig grün; beide
  Artefakte mit je 16 erfolgreichen Zellen und 68 PNGs abgeglichen.
  Zwei unabhängige Sichtprüfer sahen jeweils beide finalen lokalen Matrizen.
  Vollständiges gehostetes Desktop-Archiv (1440×2057, alle fünf Kurvengruppen)
  und mobiles Fehlerarchiv zusätzlich angesehen. Frühere abgeschnittene
  Aufnahme ausgeschlossen; E3 noch nicht abgenommen. Kein Produktcodeumbau.

## 2026-11-27 00:34 (Europe/Vienna)

- Visuelle Nachprüfung fand ein lokales helles Desktop-Archivbild mit 1541
  statt 2057 Pixeln Höhe. Die getrennten Datenquellen müssen vor dem Bild
  alle fünf Kurvengruppen gefüllt haben. Bei Fullpage-PNGs außerdem die
  tatsächlich gespeicherte Höhe gegen das Dokument prüfen – kein Wiederholen
  der Bedienaktion. Keine Produktcodeänderung.

## 2026-11-27 00:30 (Europe/Vienna)

- Ergänzender isolierter Betriebsfall: Website bei gestoppter DB gestartet.
  Liveness blieb positiv, beide Archivprüfungen lehnten ab. Nach spätem Start
  derselben DB beide vorher gespeicherten Werte gelesen, ohne zweite
  Stack-Aktivierung oder Webneustart. Historische und aktuelle Prüfstände
  im Arbeitskontext getrennt.

## 2026-11-27 00:26 (Europe/Vienna)

- Nachweise auf Aufgabenebene zugeordnet: Storage-Matrix, vier native
  Readerjobs, UART, ESP32 und beide Webjobs auf dem Produktstand `c60bcad`.
  KVM-Kaltstart mit unveränderten Archivwerten und beide Vier-Rollen-Start-/
  Stop-Zyklen wiederholt. Ergänzender 20-px-Texttest auf allen vier Routen.
  Kaltstart-/Stack- und GUI-Nachtests gesondert verfolgen; keine Hardwareabnahme.

## 2026-11-27 00:22 (Europe/Vienna)

- Beide Bildprüfer fanden eine Nachweislücke: der Skiplink war nach Stop
  korrekt verborgen, aber beim tatsächlichen Tastaturfokus nicht abgebildet.
  Beide GUI-Matrizen erhalten diesen Zustand sowie einen simulierten
  Diagnoselesefehler ohne weitergeführten Gerätefehlercode. Nur Prüffälle.

## 2026-11-27 00:20 (Europe/Vienna)

- Stack-Prüflauf: Fehler nach abgezogenem Archivnetz erneut geöffnet. Exakte
  Fehlerzeile/Phase ohne Payload protokollieren und ausschließlich in der
  Testkopie die Weiterleitung fehlender synthetischer DNS-Namen an externe
  Resolver verhindern. Die Prüfung verlangt weiterhin beide HTTP-503-Antworten,
  funktionierende Liveness und identische gespeicherte Werte nach Wiederkehr.

## 2026-11-27 00:09 (Europe/Vienna)

- Gegenprüfung des Kaltstarttests: Auf einem frischen GitHub-Runner stieß
  der zweite absichtliche Docker-Start auf systemds Startlimit. Nur in der
  leeren Test-VM die Zähler nach belegtem sauberem Stop zurücksetzen; jeder
  Start muss beim ersten Versuch gelingen. Kein Umgehen eines Produktfehlers
  oder Ändern der installierten Unit.

## 2026-11-27 00:01 (Europe/Vienna)

- Mobiler Sichttest: Angetippte Feldhilfe konnte unterhalb des Viewports liegen.
  Bei bewusster Aktivierung oder Tastaturfokus die Erklärung in Sicht scrollen,
  nicht bei passivem Maus-Hover. Eigene Viewportprüfung, Shell v27. Erfolgreicher
  reiner Build meldet ausdrücklich, dass kein Projektdienst gestartet wurde.

## 2026-11-26 23:55 (Europe/Vienna)

- Visuelle Befunde bearbeitet: Skip-Link nur im Tastaturfokus sichtbar,
  ungültige Regelentwürfe ohne aktive Speichertaste, UID-Hilfe ohne verdeckte
  RFID-Aktionen, fokussierte Eingabe mit Fehlermeldung im Sichtbereich.
  Touch-Ziele bleiben auch bei gemischter Eingabemethode groß. Shell v26.
- Bei fehlendem Kalenderarchiv zeigen Diagramme keinen Live-Zeitmaßstab für
  das gewählte historische Datum. Haus-Livewert und Archivkurve beschriftet.
  Bestehende Archivwerte bei Abruffehlern und alle Datenlücken bleiben erhalten.
- Gemeinsame Overlay-/Profilauswahl für Build, Start und Prüfung; keine
  Änderung der getrennten Compose-Identitäten oder produktiver Dateien.

## 2026-11-26 23:47 (Europe/Vienna)

- KVM-Kaltstart mit neuer Boot-ID, automatischem Anschluss und beiden vorher
  gespeicherten SQL-Werten bestätigt. Stack-Build und Betrieb nutzen dieselbe
  Overlayauswahl. Test vergleicht alle Mounts unabhängig von der nachweislich
  wechselnden Reihenfolge in `docker inspect` und prüft die echte TLS-Bindung.
- Zwei unabhängige lokale Sichtprüfungen ergaben konkrete mobile UI-Befunde;
  keine vorzeitige GUI-Freigabe.

## 2026-11-26 23:39 (Europe/Vienna)

- Bootfehler im Ubuntu-KVM-Gast reproduziert und mit dem Runner-Journal
  abgeglichen: `setpriv: setresuid failed`. Explizites `User=root` nahm der
  sandboxed Unit effektiv CAP_SETUID. System-Unit mit Standard-Root und enger
  Capability-Liste übernimmt den Privilegwechsel; die Konfiguration wird
  weiterhin ausschließlich mit Betreiberrechten gehasht. Keine PATH-Erweiterung.
- TLS-Netztest entfernt nur die zusätzliche leere Formatzeile von `docker inspect`
  vor dem Vergleich der beiden erwarteten Netzwerkmitglieder.

## 2026-11-26 23:35 (Europe/Vienna)

- Stack: rein alle fünf Images bauen, privaten Plan vollständig und ohne
  Überschreiben bereitstellen, `up`/`build-up` nur nach Planbestätigung. Der
  UART-Buildkontext schließt benachbarte Standortdateien auf allen Buildwegen aus.
- Web: inaktive Ansichten stoppen Renderuhren; Formatter und Chartgeometrie
  wiederverwenden. Feedback beim Speichern, Touch-Feldhilfen, 6-A-Festbereich
  und Löschen ungesendeter RFID-Eingaben beim Verlassen. PWA-Shell v25.
- UART: EOF blockiert den Empfang nicht; nach einem blockierenden Read Frist,
  Verbindung und Shutdown erneut prüfen. Neue Regressionen für UART und ESP32,
  SQL-Wiederkehr und zwei GUI-Matrizen. Abschlussprüfung separat.

## 2026-11-26 23:31 (Europe/Vienna)

- Isolierte KVM-Prüfung für zwei SQL-Messwerte über einen echten Gast-Kaltstart
  ergänzt. Boot-Unit berücksichtigt Docker im administrierten `/usr/local/bin`
  nach den Distributionspfaden; CI meldet den Prozess-Exitcode bei Fehlern.
  Reiner Image-Build im Schnellstart und Installationsguide ergänzt.

## 2026-11-26 23:25 (Europe/Vienna)

- Gesamtauftrag nach „Start“ fortgesetzt. Reguläre State-Abfragen ersetzen
  die IPC-Datei nicht mehr; neu erkannte Uhrfehler werden weiterhin ohne
  Heartbeatverlängerung persistiert. Redigierte IPC-Fehlerklassen und Inodetest.
- Opt-in-HTTPS: eigene Veröffentlichungsbridge zusätzlich zum privaten Upstream;
  Docker-Test prüft TLS über den gebundenen Loopback-Port mit der Fixture-CA.
  Keine Änderung einer laufenden Installation.

## 2026-11-26 21:55 (Europe/Vienna)

- Begonnenen Arbeitsstand zu Stack-Build und Plan, Archiv-Boothelfer,
  Regler und Settings-Feldhilfe auf dem Feature-Branch für den Rechnerwechsel
  gesichert. Kein vollständiger Testlauf und keine Freigabe zur Fortsetzung.

## 2026-11-26 21:49 (Europe/Vienna)

- Gesamtauftrag in delegierbare Arbeitspakete mit Prüfkriterien, Abhängigkeiten
  und Zuordnung zur Originalaufgabe gegliedert. Unabhängige Schlusskontrolle
  nach dem vollständigen Abhaken und vor dem Gesamt-PR festgelegt. Nur Planung,
  keine Freigabe zur Fortsetzung der Umsetzung.

## 2026-11-26 21:36 (Europe/Vienna)

- Markdown-Checkliste für den nächsten Gesamtauftrag angelegt. Aufgaben und
  Prüfnachweise werden dort laufend festgehalten und erst danach abgehakt.

## 2026-11-26 21:11 (Europe/Vienna)

- Lokale Docker-Abnahme von Bedienung, Regler, Storage, UART, ESP32, Web und
  Stack in `docs/integration-checklist.md` zusammengeführt. Kaltstartprüfung
  der opt-in Archivnetzreparatur von SQL-Bestandstest, Browser-TLS und echter
  Host-Portveröffentlichung unterschieden. Kein Merge, Deployment oder Flash.

## 2026-11-26 21:09 (Europe/Vienna)

- Alle 17 Web-Workflow-Schritte lokal im isolierten AMD64-Docker-Gast auf
  korrigiertem Stand bestanden. 207 JS-Tests im Kaltbuild, 18+18+10 SQL-Fälle,
  34 HOUSE-API-Prüfungen, TLS/PWA und elf integrierte Chromium-Suiten. Elf
  simulierte Desktop-/Mobilbilder tatsächlich angesehen. Der vollständige
  Wiederholungslauf nutzte den Buildcache und neue Laufzeitfixtures; kein
  gehosteter CI-, Pi- oder Hardwaretest.

## 2026-11-26 20:24 (Europe/Vienna)

- Git checkt `rasppi/storage/migrations/*.sql` auch unter Windows mit LF aus.
  CRLF-Kopien ließen die isolierten HOUSE-/Minutenarchivtests beim Vergleich
  mit den hinterlegten SHA-256-Werten abbrechen. Die SQL-Anweisungen, die
  gespeicherten Prüfsummen und die Prüfungen selbst bleiben unverändert.

## 2026-11-26 19:51 (Europe/Vienna)

- README, Installationsanleitung und Projektkontext an die vier Web-Seiten
  angepasst: Profilentwurf, bewusste Modusaktivierung und Reader-Rückmeldung
  getrennt; Feldhilfe, Diagnose-Reihenfolge und mobiles Servoziel beschrieben.
- Schnellstart für vorhandene Compose-Projekte mit `plan`, `up`, `check` und
  `stop`; optionale Archivnetz-Reparatur beim Boot vom normalen Start und von
  SQL-Bereitschaft abgegrenzt. Frühere Prüfnachweise bleiben den jeweiligen
  Ständen zugeordnet. Keine neuen Laufzeit- oder Hardwaretests für diese Doku.

## 2026-11-26 19:16 (Europe/Vienna)

- Stack-Einstieg aktiviert die vorhandenen Komponentenprüfungen gemeinsam.
  Zwei unabhängige vollständige Web-/GUI-Jobs mit getrennten Screenshotarchiven;
  ESP32-Webintegration aus dem PR-Checkout und PWA-Shellvergleich mit den
  statischen Dateien. Historische Laufzeiten/Timeouts in der Integrationsliste.
  CI konfiguriert, noch kein neuer Lauf oder Hardwaretest bestätigt.

## 2026-11-26 19:08 (Europe/Vienna)

- Gemeinsamer Stack-Einstieg für bestehende Compose-Projekte mit explizitem
  Plan, Bestands-/Profilabgleich und getrennten Archivnetz-/API-Prüfungen.
  Opt-in Host-Oneshot bindet eine vorher geprüfte Webcontainer-/Netzidentität,
  repariert höchstens den fehlenden Archivanschluss und übernimmt keine Ersatz-
  oder gestoppten Container. Installation und Deaktivierung in `docs/stack.md`.
- Synthetische Docker-CI für Betreiberablauf, SQL-Bestand und installierte
  Boot-Unit einschließlich Zustandswechsel/Rennen ergänzt; keine lokale
  Laufzeit-, Neustart- oder Hardwareabnahme daraus ableiten.

## 2026-10-30 23:18 (Europe/Vienna)

- Abschluss-Codehead d4d60ef besteht Web41135320070, native Reader-Matrix
  41135320145 (Bookworm/Trixie, AMD64/ARM64, zehn Suiten plus Sanitizer-Core),
  UART41135320067 und Firmware41135320025/41135313126 mit Targetcompile,
  Artefaktextraktion und Flash-CLI ohne USB/Upload. Neuer Regler-/Mode-/ESP-Vollpfad
  und bestehende SQL/HOUSE/TLS/PWA/Provisioning/Runtime-/Browserprüfungen grün.
- Finale simulierte Desktopübersicht, geschlossene Settings/Topologie und mobile
  RFID-Karte visuell geprüft, keine horizontale Überbreite/UID-Ausgabe. Kein
  physischer Servo-/NVS-/RFID-/Wallbox-/Pi-/Dauerbetrieb aus CI abgeleitet.
- Gesamt-PR#72 enthält Teilstände69–71; Merge allein beim Projektinhaber.
  Reiner Abschlussdokumentationsnachtrag, Laufzeitcode seit d4d60ef unverändert.
  32A nicht global voreingestellt, reale Env/Container unangetastet. Phasen und
  Hauszähler-Wallbox-Einschluss weiterhin vor Aktivierung zu bestätigen.

## 2026-10-30 23:01 (Europe/Vienna)

- Unveränderten, separat Docker-geprüften Firmwarestand4e5b213 im Gesamtbranch
  zusammengeführt. PR#72 umfasst damit Firmware#69, UI#70, Gateway#71 und neuen
  Regler als gemeinsam prüfbaren Stand; kein Main-Merge/Deployment durch Agenten.
- Grenzen des Ladespiegels präzisiert: Firmware-Watchdog gilt ab MIRROR-Empfang,
  nicht ab ursprünglicher Messzeit. Unterbrochener UART kann die UNKNOWN-Meldung
  verzögern; kein messzeitexakter Ende-zu-Ende-/elektrischer Schutz. ESP steuert
  keine reale Wallbox. Gesamt-CI noch offen.

## 2026-10-30 22:29 (Europe/Vienna)

- Reglercode175e479 besteht native Matrix41130422012 vollständig: Bookworm/
  Trixie auf AMD64/ARM64, zehn Suiten einschließlich realem Owner-/HTTP-/Broker-/
  PTY-Weg, bisheriger manueller RTU-/MQTT-Prüfungen und zusätzlichem Sanitizer-
  Corelauf. Web-Gesamtprüfung noch offen; keine Pi-/Hardwaregarantie.
- Unveränderte ESP32-Zustands-/Ergebnis-Liveregionen und Schalterattribute nicht
  bei jedem200ms-Frischetick erneut setzen. Eigene Browserregression auf null
  unveränderte Statusmutationen; Mode-Liveregion ebenfalls nur bei Änderung.
  Shellv22. Keine Daten-/Regelungs-/Hardwarelogik geändert; neuer Weblauf offen.
- Weblauf41130421584 erreicht nach Backend/HTTP/SQL/TLS/PWA die Browserphase:
  Modustasten folgten bei Pfeilen fälschlich Enum- statt DOMreihenfolge, neue
  Fixturekonstante doppelt benannt. Beides gezielt korrigiert; native exklusive
  Tastaturbedienung und Nichtversandprüfungen erhalten. Syntaxcheck aller CJS-
  Browserfixtures bereits im Dockerbuild, nicht erst am Ende der Gesamtsuite.
- Standalone-Modusbrowser zusätzlich früh vor Backendbuilds ausführen, damit
  Interaktionsfehler nicht erst am Suiteende auffallen. Vollpfad auch bei UART-
  Quelländerungen auslösen. Root-Testbuildkontext schließt Git, private Settings,
  echte Envdateien und lokale Abhängigkeiten explizit aus.

## 2026-10-30 22:10 (Europe/Vienna)

- Weitere Pure-Fixturekorrektur: NaN/Infinity/negative Werte sind nicht als
  UInt32-Wallboxleistung repräsentierbar; solche C++-Zuweisungen testeten nur
  Overflowkonvertierung. Jetzt echte nicht endliche Double-Hauswerte/Spannungen
  injizieren und Ablehnung unverändert verlangen; Telemetrietypen nicht ändern.
- Neue Modusabsicht mit aktuellem Guard als angefordert zeigen, auch solange die
  Readerbeobachtung noch den vorherigen manuellen Override trägt. Ein späterer
  manueller Guardwechsel gewinnt weiterhin. Uhrsprung verwirft den laufenden
  Browserauftrag, eine neue bewusste Wahl kann mit frischer Zeitbasis neu prüfen;
  kein automatischer Retry und keine nachträgliche Gewissheit über alte POSTs.
  Browserregressionen ergänzt, Shellv21. Regler-Gesamt-CI noch offen.
- Gateway-Neustarts sind opt-in per `UART_RESTART_POLICY=unless-stopped`, damit
  bewusst bereitgestellter Betrieb wiederkommt; interaktiver Default bleibtno.
  Keine persistente Befehlsqueue oder Wiederholung bei Containerneustart.
- Finaler unabhängiger Reglerreviewversuch scheitert am Modellkontingent vor
  jeder Toolausführung; keine zusätzliche unabhängige Abschlussprüfung behauptet.

## 2026-10-30 21:57 (Europe/Vienna)

- Erste native Matrix für d499b7c: neuer realer Owner-/HTTP-/Broker-/PTY-Fall und
  bisherige Protokoll-/RTU-/MQTT-Prüfungen bestanden, aber Pure-Core-Tests scheitern
  an der nicht im Engine beobachteten Aktivierungsfixture. Fixture verarbeitet
  die Absicht jetzt tatsächlich und verbucht das erste Ticket ohne I/O, bevor
  spätere Override-/Zeit-/Save-Ereignisse geprüft werden; Schutzassertionen bleiben.
- Weitere eigene statische Gegenprüfung: HTTP-Heartbeat/TTL ist kein neuer
  Befehlskontext. Kanonischen Planinhalt vergleichen, Budget/Zeitfenster direkt vor
  jedem I/O erneut prüfen; unabhängige Hausantworten dürfen Custom ohne PV nicht
  stornieren. Bereits beobachtete Aktivierungs-IDs nicht wiederverwenden,
  begrenzte4096er-Historie ohne Verdrängung, danach sichere Neustartsperre.
  Regressionsfälle ergänzt, neue Docker-CI noch offen; keine reale Schreibaktion.

## 2026-10-30 21:37 (Europe/Vienna)

- Reglerintegration: explizite, revisions-/guardgebundene Moduswahl erfasst
  unveränderliche Settingssnapshots; Speichern/Reload/Neustart aktiviert nichts.
  Read-only interne Plan-API und bestehende Haus-API, Reader bleibt alleiniger
  Modbusowner. Sitephasen/Zählertopologie zwingend explizit,32A kein Globaldefault.
- Browserradioeigenschaft an separaten Modusclient übergeben; manuelle Aktionen
  mit bisherigen Grenzen, Stop bleibt unabhängig. Neues Mode-HTTP-/JS-/Browser-
  und Owner-PTY-/HTTP-/Brokerharness, additive strikte Statusvalidierung,
  zentrale Operatoranleitung und Shellv20. Gemeinsame Docker-CI noch offen.
- Zusätzliche Schutzbarrieren: angenommene manuelle Absicht überlebt Queueexpiry;
  Uhrfehler im zuvor laufenden Regler erlauben höchstens einen monoton befristeten
  Schutz-Stop, danach Freeze und neue bewusste Aktivierung. Stabile korrigierte
  Zeitbasis darf eine Sperre nicht selbst aufheben. Keine Pi-/Hardwareaktion.
- Automatik nicht an manuelle MQTT-Verbindung koppeln: bestehender HTTP-Plan und
  Modbusowner bleiben bei Brokerausfall regelungs-/schutzstopfähig. Eigene
  isolierte Regression ergänzt; unveränderte Monitor-/Hausquellen bleiben getrennt.
- ESP32-Web-CI ba7088e besteht PHP-/HTTP-/JS- und native Vollpfadfixture
  HTTP→PHP→Broker→Python-Gateway→PTY→unveränderte Firmwarekerne. UART-Dockerläufe
  41122141975/41122105792 grün. Keine Hardware-/Flash-/Pi-Aussage.
- Volle Webprüfung41122141913 scheitert am alten exakten Theme-Buttoninventory:
  zwei explizit beauftragte Servotasten fehlten im erwarteten Set. Inventar genau
  um diese zwei IDs ergänzt und disabled bei unavailable-Fixture ausdrücklich
  geprüft; übrige Theme-/NoPOST-/Monitoring-/Frischeprüfungen nicht gelockert.
  Abschlusslauf noch offen.

## 2026-10-30 21:16 (Europe/Vienna)

- Optionalen HTTP-Automationscore in den einzigen Readerowner integriert:
  leeres `WALLBOX_AUTOMATION_WEB_URL` deaktiviert, `--once` bleibt rein lesend
  ohne HTTP-Thread/Zusatzabfragen. Keine geratenen Installations-/Topologiewerte.
- Kausaler CSPRNG-Guard und additive feste Automationsstatusfelder in
  Ownerantworten; manuelle Priorität, Cancellation vor jedem WriteCore-I/O,
  frisches Capabilityread und aggregiertes compound Startoutcome. Unknown
  friert ein; Inspect repariert ausschließlich Transport, kein Auto-Replay.
- Neue isolierte Reader-/Broker-/PTY-/HTTP-CTest-Fixture registriert. Tests/Build
  nicht ausgeführt: Parentreview und Docker-/GitHub-CI noch zwingend offen.
  Kein SSH-/Pi-/Hardwarezugriff, keine Änderungen an PHP/JS oder Corelogik.

## 2026-10-30 19:17 (Europe/Vienna)

- Betreiber bestätigt32A als sein Installationsmaximum; kein universeller
  32-A-Default und keine Agent-Pi-Konfigurationsänderung. Operator muss explizite
  mA-Konfiguration speichern und Reader neu erstellen, technische Schutzprüfungen
  bleiben erhalten. Bisherige16A-Vermutung nicht übernommen.
- Markierte UI-Nachbesserung: drei Settingsprofile native auf-/zuklappbar, max.
  drei Feldspalten, mehr Abstand vor Wochentagen, Boilerplate entfernt und Fehler-
  bzw.unbestätigte Save-Zustände kurz erhalten. Große Moduskarten mit Symbolen,
  doppelter Slidertrack14px/28px-Griff, größere Aktionstasten. Steuerungsdetails
  in bestehende Diagnose, wirkliche Auftragsergebnisse bleiben außen.
- Regressionen für Klappen/ungültiges geschlossenes Profil, große Touchziele,
  Keyboard/Pointer/Nichtversand und vorhandene Schutzfälle angepasst. Shellv18.
  UI-Docker-CI noch offen; Regler-/ESP-/Gatewayerweiterung getrennte Teilstände,
  keine reale Freigabe/Flash-/Pi-Aktion durch den Agenten.

## 2026-10-30 21:16 (Europe/Vienna) — ESP32-Integration

- Webgatewayintegration: separater CSRF-/MQTT-RPC-Endpunkt für explizite
  Servoziele, RFID-Anlernen/Abbrechen und privaten write-only UID-Widerruf.
  Übersicht manuell, Kartenanzahl/Management in Settings; keine UID-Liste,
  keine Log-/URL-/Storagespeicherung. Firmware-ACK ist keine Mechanikbestätigung.
- Neue Firmwarev2 erforderlich, kein Legacyfallback. Unbekannter Wallboxspiegel
  sperrt unabhängiges Servomanagement nicht. Browserinspektion5s/8sFrist ab
  Requestbeginn; kein Retry/Offlinequeue. Shellv19. Config-only-Katalog und
  Operatoranleitung um Gatewaymodus ergänzt, vorhandene Overlays/Secrets erhalten.
- UART-Dockerworkflow, PHP-/HTTP-/JS-/Browserprüfungen und unabhängige unavailable-
  Fixtures vorbereitet; gemeinsame Docker-CI noch offen. Firmware4e5b213 besteht
  separat41103980187 mit Sanitizern/Adaptern/Targetcompile/Artefakten/Flash-CLI.
  Kein Flash, Pi-/SSH-Zugriff oder Hardwaretest. Drei konkrete statische
  Gatewaybefunde gezielt korrigiert: readonly nicht als Write/Unknown ausgeben,
  asynchrone UART-Statuszeilen von Querysequenz trennen, Messzeit-/Clockevidenz
  über Reconnect erhalten. Native Vollpfadfixture mit gepinnten unveränderten
  Firmwarekernen, PTY und echtem Broker vorbereitet; noch kein Laufzeiterfolg.

## 2026-10-30 19:07 (Europe/Vienna)

- UART-Teilscope: bestehenden interaktiven Dienst um opt-in Gatewaymodus mit
  Paho2.1.0/pyserial3.5, einzigem seriellen Owner, korrelierten Firmware-v2-
  Leases, begrenzten Queues/Dedupe, UID-Redaktion und tatsächlichem frischen
  Wallbox-Ladespiegel ergänzt. Keine reale Wallboxsteuerung oder Pi-Aktion.
- MQTT-v1-RPC hat sechs Felder; Firmware4e5b213 read-only abgeglichen,
  SESSION_MISMATCH und acht Cacheplätze einschließlich HELLO/STATUS beachtet.
  Paho-Bodygrenze vor Speicherwachstum, Docker-Teststage mit Fakeclock/PTY/
  Loopbackbroker und verpflichtendem Runtime-Testmarker vorbereitet. Tests hier
  nicht ausgeführt; Docker-/GitHub-CI und Hardwareabnahme bleiben offen.
## 2026-10-30 18:57 (Europe/Vienna)

- ESP32: manueller persistierter Servo-Zielwert ohne Toggle, Gateway-RPC v2 mit
  Bootsession, einmaligen 8-s-Leases und begrenztem 10-s-ID-/ACK-Cache vorbereitet.
  Bestehendes NVS-Format, Bootpolicy, Karten und RFID-Präsentationsregeln erhalten.
- Ladezustand als veraltbarer ON/OFF/UNKNOWN-Spiegel, initial/bei 10-s-Ausfall
  UNKNOWN; Legacy-Charge-Befehle bleiben kompatibel. Gatewayaufnahme ohne UID-Echo.
- Reine Protokoll-/Persistenz-/Watchdog- und simulierte Firmwareadaptertests für
  Docker ergänzt; lokal mangels Docker nicht ausgeführt. Targetcompile/CI offen,
  kein Flash, Pi-/SSH-/Hardwarezugriff und keine physische Entropie-/Servozusage.


## 2026-10-30 18:10 (Europe/Vienna)

- Erste vollständige Konfigurations-CI da7980e besteht191JS-/43neuePHP-/HTTP-
  Prüfungen und neun reguläre Browsersuiten einschließlich Save-Abbruch und
  Mode-Nichtversand. Visuelle Prüfung fand zu kleine native Zahlen-/Zeitfelder:
  an Theme angeglichen und44px-Mindesthöhe für Touchbedienung ergänzt.
- Doppelten Vorlagenhinweis entfernt (Status bleibt), Browserfixture mit
  deutschem Locale und gültigem deaktiviertem Envkatalog für aussagekräftige
  Screenshots. Keine Änderung an Betriebs-/Schreibgrenzen; finalen Stand im PR prüfen.

## 2026-10-30 17:57 (Europe/Vienna)

- Config-only-Schreibpfad gegen Tempnam-Fallback außerhalb des validierten
  Verzeichnisses abgesichert; Dateisystemwarnungen nicht an HTTP durchreichen.
  Später Save nach Pagehide darf weder Erfolg vortäuschen noch erneut senden;
  UI sperrt weiteres Speichern bis bewusstem Neuladen. Browserregression ergänzt.
- Abschlussverweise für Konfigurationsstufe auf PR#68; Regler ausdrücklich noch
  nicht angebunden. Erste Docker-CI besteht PHP-/HTTP-/JS-Konfigurationsprüfungen,
  endgültiger Gesamt-/Browserstand noch offen.

## 2026-10-30 17:51 (Europe/Vienna)

- Bedienbereich gekürzt: wiederholte Hilfs-/Leerauftragstexte entfernt, genaue
  Sperrursache sichtbar. Screenshot belegt fehlende Installationsgrenze trotz
  Gerätemaximum32A; keine Grenze geraten oder Sperre umgangen. Angeforderte/ACK-/
  Live-Details einklappbar; tatsächliche Auftragsergebnisse/Unknown bleiben außen.
- Drei native, gegenseitig ausschließende Modusoptionen ergänzt. PV/Custom
  ausdrücklich noch ohne aktive Automatik, kein Hardwarebefehl beim Wechsel;
  Stop bleibt unabhängig von Auswahl. Manuell/Readerbefehlsweg unverändert.
- Settings speichern strukturierte PV-/Custom-/Manuell-Vorlagen, inklusive
  NetzbezugW, Profilstrom, Wochentagen, bis16Zeitfenstern und Verzögerungen.
  Neue begrenzte CSRF-/Origin-/Revision-/Lock-/atomare Config-only-Dateispeicherung;
  keine neuen Mounts/Container/Worker/DB-Tabellen, keine geratenen Defaults.
  API meldet `automation_available:false`. Automatischer Hintergrundregler ist
  weiterhin ausstehend, kein vorgetäuschter Ladebetrieb.
- PWA-Shellv17, neue PHP-/HTTP-/JS-/Browserregressionen samt bestehenden Schutz-
  prüfungen für Docker-CI eingebunden. Noch kein Test-/Pi-/Hardwareerfolg dieses
  Stands. Modellplanung scheitert vor Toolausführung am Kontingent.

## 2026-10-30 16:18 (Europe/Vienna)

- Aktuelle Bedienungs-/Prüfstandverweise auf Folge-PR#67 ausgerichtet;
  PR#65/66 bleiben Grundlagen, keine aktuelle Hardwareabnahme. Keine weitere
  Funktionsänderung oder Pi-Aktion.

## 2026-10-30 16:17 (Europe/Vienna)

- Docker-CI besteht neue lokalen Entwurfs-/Maus-/6-A-/Nichtversandfälle und
  Altlink-/API-/SQL-/PWA-Prüfungen. Layoutsuite hatte noch den früheren vierten
  Navigationsindex für Settings verwendet; auf dritten Link nach Diagramme
  korrigiert, Anordnung/Viewportprüfung ausdrücklich erhalten. Finale CI offen.

## 2026-10-30 16:07 (Europe/Vienna)

- Controlbrowsertest prüft zusätzlich die gültige6-A-Einzelgrenze ausdrücklich:
  Hinweis auf unverstellbaren Ganzamperebereich, weiterhin gültige technische
  Übernehmen-Voraussetzung und kein POST durch Metadaten-/Entwurfsanpassung.
  Ausführung ausschließlich über Docker-CI, noch offen.

## 2026-10-30 16:04 (Europe/Vienna)

- Auf Betreiberwunsch redundanten Wallbox-Tab samt doppelter Seite entfernt;
  Bedienung und einklappbare Details bleiben auf Übersicht. Alte GET-/HEAD-URL
  leitet302 nach `/`, POST405 ohne Redirect. Dreiernavigation wiederhergestellt,
  PWA-Shellv16, APIs weiterhin network-only.
- Reinen lokalen Sliderentwurf nicht mehr bei fehlenden technischen Grenzen
  deaktivieren. Entwurfsbereich ohne Freigabe klar markiert; Start/Übernehmen
  verlangen unverändert gültige explizite Grenzen/Verbindung/CSRF. Keine
  geratenen16-/32-A-Installationswerte, kein automatischer Versand. Hinweis für
  unverstellbaren6-A-Einzelbereich. Maus-/Tastatur-/Nichtversand-/Altlinkfälle
  ergänzt; Backend und Reader unverändert. Docker-CI noch offen.

## 2026-10-30 14:46 (Europe/Vienna)

- ARM64-Ladekorrektur besteht Reader41064617992/41064740474 nativ auf ARM64 und
  AMD64, je Bookworm/Trixie und sieben Suiten. Web-CI findet zusätzlich eine
  Reconnect-Race in derselben Wegwerf-Probe: Nach absichtlich abgewiesenem Header
  erneut verbundene Clients wurden fälschlich als weitere Messsockets behandelt.
- Fixture reserviert nur den ersten Socket je Clienttyp, weist spätere Verbindungen
  ab und lässt sie ursprüngliche Belege weder ersetzen noch als Erfolg zählen.
  Beide ursprünglichen positiven 4096-/negativen Headerfälle sowie Zeit-/RSS-/
  Pollinggrenzen bleiben zwingend. Drei vollständige Zyklen und genauere feste
  Typ-/Phasendiagnose ergänzt. Keine Produktionsänderung; neue Gesamt-CI offen.

## 2026-10-30 14:35 (Europe/Vienna)

- Betreiber meldet ARM64-Buildabbruch nach PR#65: Kompilierung und sechs von
  sieben Readersuiten bestanden, aber der Python-Empfangsschutz-Probe lud per
  generischer Bibliothekssuche die ungepatchte Multiarch-Systemkopie. Probe
  verlangt jetzt ausdrücklich `/usr/local/lib/libmosquitto.so.1`, ohne Fallback.
  Marker-/Versionsprüfung, tatsächliche Reader-Mappings, Header-only-Abweisung,
  4096-Byte-Positivfall, fortgesetzte PTY-Abfragen und RSS-Grenze bleiben erhalten.
- Reader-CI um native ARM64-Runner auf Bookworm/Trixie ergänzt, neben bestehenden
  AMD64-Fällen. Runtime-Smoke erzwingt mit `LD_BIND_NOW=1` sofortige Symbolauflösung
  und prüft die Containerarchitektur. Kein Testskip oder gelockerter Grenzwert,
  keine Produktionscode-/Brokeränderung und keine Agent-Pi-Aktion. Neue CI offen.

## 2026-10-30 14:13 (Europe/Vienna)

- Betriebs-/Bedienvertrag und READMEs verweisen für den endgültigen isolierten
  Prüfstand auf PR#65 statt einen laufenden CI-Zwischenstand dauerhaft als aktuell
  auszugeben. Sechs synthetische Controlansichten der bisherigen Suite angesehen:
  Übersicht1440dunkel/390hell und Wallbox1440dunkel/390hell/320hell/320dunkel.
  Der bestehende mobile feste Theme-Schalter bleibt unverändert; Fullpage-
  Aufnahmen zeigen ihn an der anfänglichen Viewportunterkante über dem Inhalt.
  Keine Pi-/Hardwareaussage daraus.

## 2026-10-30 14:09 (Europe/Vienna)

- Reader-Matrix und echter isolierter HTTP-/MQTT-/PTY-Controlpfad bestehen auf
  Codehead5ac3ff3. Vollständige Website-CI erreicht alle neuen Controlbrowserfälle,
  scheitert allein an alter Dreier-Navigationsannahme im Historienbrowser:
  Erwartung ausdrücklich um Wallbox ergänzt, nicht entfernt. Archivtest isoliert
  Controlmetadaten und verbietet dort weiterhin jeden POST.
- Vertrags-/Testnachweis präzisiert: Retained-/Stale-Fall prüft kombinierte
  Session-/Lease-/Neustartbarriere, keinen eigenständigen RETAIN-Bit-Nachweis.
  Noch keine Gesamtfreigabe, echte Hardware weiterhin ungetestet.

## 2026-10-30 13:57 (Europe/Vienna)

- Docker-CI deckt echten Readerabsturz bei abgewiesenen MQTT-Zugangsdaten auf:
  erzwungenes Threadcancel konnte einen `noexcept`-Controlcallback während der
  Entropieabfrage abbrechen. ControlChannel fordert jetzt normales Disconnect
  an und joint außerhalb seines Mutex, ohne `pthread_cancel`. Authfehlerfall
  dreimal mit unveränderter Mindestanzahl Modbusabfragen geprüft.
- Neuer Serializer-Test hatte die nicht geheime Request-ID fälschlich als
  Fehlernummernausgabe erkannt; prüft jetzt das numerische JSON-Feldmuster.
  READMEs trennen inzwischen manuelle Befehle von unverändert lesenden Daten-APIs
  und weiterhin geplanter RFID-/Automatisierungsbedienung. Gesamt-CI noch offen.

## 2026-10-30 13:42 (Europe/Vienna)

- Manuelle Bedienung nach statischer Gegenprüfung nachgebessert: explizite
  HTTP-400/403-Ablehnungen bleiben „nicht versendet“, nicht „Ausgang unbekannt“;
  ACK-/Versandangaben werden auf Widersprüche geprüft. Neue UI-Regressionen
  unterscheiden 400/403/503 vor Versand von 504 nach möglichem Versand und
  prüfen Frischeablauf bei hängenden/ungültigen Telemetrieantworten.
- Zusätzliche Wegwerf-End-to-End-Fälle für doppelte logische Befehle,
  Readerneustart mit neuer Session und Stop ohne Installationsstromgrenze.
  Die erste CI ist noch nicht bestanden; keine Pi-/Hardwarefreigabe.
- Readerlibmosquitto jetzt als SHA256-gepinnte2.0.21 mit kleinem lokalem
  4096-Byte-Preallocation-Patch statt nachträglicher alleiniger Callbackgrenze.
  Upstreamframing/TLS/Threading bleiben; Link-/Laufzeitmarker verhindert stillen
  ungepatchten Ersatz. Docker-TCP-/PTY-Regression mit 4096/4097 und körperlosem
  64-MiB-Header hinzugefügt; Quelllizenzen im Runtime-/E2E-Image erhalten.

All notable changes to the EVSE-Control project. This file is **actively maintained** — every code, docs or infrastructure change is logged here with a timestamp. New entries are added at the top of the current day's section.

Format: `YYYY-MM-DD HH:MM` (Europe/Vienna)

## 2026-10-30

- **13:31** — **Manuelle Webbedienung ohne Login anbinden** — Nach Merge von PR#64 ausdrücklich ohne Passwort/zusätzlichen Freischalter weitergeführt: kompakte Übersicht und neuer Wallbox-Detailtab mit Start/Stop, Slider und Übernehmen; Sliderbewegung sendet nicht. Gesonderter CSRF-/Host-/Origin-geprüfter PHP-Endpunkt mit kurzlebiger MQTT-Verbindung, bestehender Broker und eigener begrenzter ControlChannel im vorhandenen C++-Portbesitzer; keine zusätzlichen Produktionscontainer oder SQL-/Telemetrieänderungen. Typisierte nicht-retained QoS0-Aufträge, IDs/Dedupe, Sitzungswechsel und einmalige monotone Inspect-Leases; Start mit expliziter Stromvorbereitung, ACK/Readback/echtes Laden getrennt und keine Timeout-/Offline-Replays. Vermutete16A nicht als Installationsfreigabe übernommen: separates explizites WALLBOX_INSTALLATION_MAX_MA, ausgelesenes Hardwaremaximum und konservative Softwaregrenze; Stop ohne Installationsmaximum möglich. PWA v15; neue PHP-/UI-/Protokoll-/durchgängige Docker-PTY-Regressionen, bestehende Read-/Historien-/MQTT-Tests erhalten und Navigationsannahmen gezielt erweitert. Nach Codex-Kontingentabbruch Agents auf Nutzerwunsch mit openai/gpt-6.1-sol neu gestartet; Änderungen vom Hauptagent geprüft, unabhängige Gegenprüfung/Dockerabschluss noch offen. Keine echten Writes, Pi-/SSH-Aktion oder Hosttests; erster realer Test später über Weboverlay nach Information der Leitung und gesonderter Freigabe.

- **12:47** — **Schreibkern auf zwei libmodbus-Versionen Docker-grün** — Codehead ed32b18 besteht Push41050330438 und PR41050371128 vollständig. Bookworm/libmodbus3.1.6-2.1+deb12u1 und Trixie/3.1.11-2 bestehen jeweils alle fünf Decoder-/No-I/O-/Schreib-PTY-/Reader-PTY-/MQTT-Suiten plus Runtime-Smoke und Ablehnung sämtlicher Test-Schreiboptionen bei fehlendem Probe im Runtimeimage. Bestehende drei Suiten unverändert erhalten. Zusätzliche Gegenprüfung bestätigt beide korrigierten Startvorbereitungsbefunde ohne neue konkrete Regression. Kein Hosttest, ARM-/Firmware-/Pi- oder echtes Schreiben; produktive Aktivierung bleibt unmöglich. Finaler Dokumentations-/Freigabestand in PR#64, Merge beim Projektinhaber.

- **12:44** — **Schreibkern ausschließlich für isolierte Simulation vorbereiten** — Ausdrückliches Stufe-1-Go: C++17/libmodbus, typisierte Start/Stop/SetCurrent-Operationen mit unveränderlich deaktivierter Produktionspolicy und ohne Aktivierungs-/Auftragsquelle. Feste FC06-/FC16-Register, explizites Installationslimit plus frisches Hardwaremaximum, monotone Fristen, einmalige Startvorbereitung und klare Trennung ACK/Beobachtung. Öffentliche libmodbus-Raw-APIs mit Library-Framing/CRC und zusätzlichem vollständigem Echoprüfen schließen die High-level-Echoprüflücke von3.1.6; keine blinden Wiederholungen, unklare Ausgänge sperren die Sitzung. Release-aktive No-I/O-Tests und separater devpts-only-Testprobe prüfen Wireframes, Grenzen, manipulierte Bestätigungen, Fehler-/Recovery-/Shutdownfälle; Probe fehlt im Runtimeimage. Bestehende drei Reader-Suiten bleiben unverändert, CI-Matrix Bookworm/Trixie bei gleichem Produktionsdefault. Unabhängige statische Gegenprüfung fand Ablauf während Startvorabfragen und alte Freigabe nach abgelehntem Ersatz: beides korrigiert/regressionsabgedeckt und gezielt erneut geprüft. Dockerabschluss noch offen; kein Hosttest, Pi-Zugriff oder echtes Schreiben. Leitung vor späterem separat freigegebenem Hardwaretest informieren; Slider/Bedienanbindung und Automatik weiterhin Folgeaufträge. Vertrag/Installation/README/Agentkontext aktualisiert, historische mbpoll-Notizen als ungeprüfte Testanleitung gekennzeichnet.

- **11:31** — **Diagnose-Abnahme zentral verfolgen** — Aktuellen Kontext nach Auswertung des bereitgestellten JSONs auf beobachtete letzte Intervallwerte aktualisiert; finaler Docker-/Bild-/Freigabestand zentral in PR#63. Keine neue API-Evidenz oder lückenlose Zustandsbelegung behaupten, keine Produktions-/Hardwareabnahme.

- **11:27** — **Diagnose-Punktreihen anhand echter API-Struktur korrigieren** — Privat lokal gelieferter Tagesauszug belegt136 belegte/288 Intervalle mit20120 Messwerten: alle sieben Diagnosefelder haben bekannte, nicht gemischte letzte Werte;16 wurden trotzdem isoliert (13 einzelne frühere NULLs,3 grobe Qualitätsflags). Kalenderdiagnose zeigt jetzt explizit letzte beobachtete Intervallwerte als schematische Stufen, keine dauerhafte Zustandsbelegung/behauptete Übergangszeit. Bekannter letzter Wert wird nicht wegen früherer Teil-NULLs gelöscht. Letzter Wert NULL, komplett unbekannte/leere/fehlende Intervalle und Mixed trennen weiterhin; Qualitätsindikator unter der Hauptkurve bleibt. Keine Bool-/Codemittel, keine NULL=0/Nein-Füllung. Neue synthetische136-Bin-Strukturregression (kein privates JSON im Repo), Tagesbrowser prüft tatsächliche Stufen aller sieben Felder und sichtbare/zugängliche Bedeutung. Statische Gegenprüfung ohne konkreten Datenpfadfehler; Beobachtungstitel in Tastaturinspektion erhalten. API/SQL/Live/Raw/Frische unverändert, Shell v14; Dockerabschluss offen, PR#63. Keine Produktion/Neuverdichtung/Hardwareaktion.

- **11:11** — **Haus-zuerst-Code Docker-grün und visuell geprüft** — Head4577675 besteht41037745303/41037726231 vollständig:180 JS-Fälle, bestehende Backend-/SQL-/HTTP-/MQTT-/TLS-/PWA-/acht Chromium-/Runtime-/Provisioningprüfungen. DOM-/Geometrie-Reihenfolge320..2560px geprüft; simulierte dunkle Desktop-Liveansicht und helle mobile Hauswochenansicht angesehen. Keine neuen Diagrammverbindungen/DB-/Produktionsänderungen. Separat gemeldeter Diagnosefehler bleibt ausdrücklich offen bis konkreter Screenshot/Zeitraum vorliegt; finalen Layoutstand über PR#63 prüfen.

- **11:00** — **Haus-Netzleistung vor alle Wallboxdiagramme stellen** — Echte DOM-Reihenfolge: gemeinsame Zeitraumwahl, unabhängige Hauskarte mit Netzleistungsdiagramm, Wallboxkurven, Diagnose und aktueller Status. Keine zweite Hausinstanz, unveränderte Daten-/Frischelogik und Kartendimensionen. Layoutregression prüft Reihenfolge bei320..2560px, PWA-Shell v13; Dockerabschluss offen. Erneut gemeldete Diagnose-Punktreihen separat untersucht: has_gap/complete vermischen nachgewiesene Lücken und Verarbeitungsqualität, blindes Verbinden daher nicht vorgenommen. Konkreten Diagnosescreenshot samt Zeitraum angefragt; kein neuer Diagnosefix behauptet, keine Produktions- oder Hardwareaktion.

- **00:22** — **Lazy-Diagnoseassertion nach bewusstem Öffnen erhalten** — Erweiterter Kalenderbrowsertest prüft Diagnose-SVGs zunächst leer, öffnet sie gezielt für Unknown/Mixed und hält nach erneutem Schließen ihren exakten SVG-Inhalt fest. Spätere Monats-/Jahreswechsel dürfen diesen nicht verändern; dies ersetzt die danach nicht mehr passende „noch nie gezeichnet“-Annahme durch eine stärkere No-redraw-Prüfung. Keine Produkt-/Zeitgrenze geändert.

- **00:21** — **Retained-Historienstatus im Browsertest an gekürzten Text anpassen** — Lauf40971515425 besteht neue Live-/UInt32-/Bool-Geometrie, breite/mobilen Layouts, Theme und Smartmeter, wartet dann noch auf die entfernte Formulierung „bleiben erhalten“. Assertion verwendet jetzt die gleichbedeutende kurze Kennzeichnung „bisherige Archivdaten“; vorhandene Kurve, unabhängiges Live und Abruffehler bleiben separat geprüft. Keine Wartefrist oder Produktgrenze gelockert; Abnahme weiter in PR#62.

- **00:16** — **Gezielte Diagnose-Bildartefakte ergänzen** — CI erzeugt zusätzlich geöffnete Live-Diagnosen bei1920/320px und gesonderte UInt32-Rohcodebilder zur Prüfung vollständiger Achsen/Diagramme. Kalenderdiagnose zeigt unbekannte und gemischte Buckets ohne erfundene Zustände. Prüf-/Freigabestand des gesamten Darstellungsauftrags über PR#62; keine Produktionsausführung.

- **00:14** — **Dichte Diagnosemarken bleiben isoliert** — Auch separate unsichere Letztzustandsmarken nach Pixelabstand reduzieren, damit512 dichte Buckets keine scheinbar konstante Ja-/Nein-Linie aus überlappenden Markern bilden. Qualitätslane und sämtliche Inspektionslabels bleiben vollständig; Regression prüft räumliche Trennung. Keine Zustände interpoliert oder Daten verändert; finaler Dockerabschluss offen.

- **00:12** — **Reviewbefund zum Randkontext korrigieren** — Unabhängige statische Gegenprüfung des ersten Darstellungsfixes fand, dass ein korrekt nicht verbundener alter Vorgänger die sichtbare Y-Skala trotzdem verändern konnte. Achsen verwenden jetzt nur sichtbare Messungen und den tatsächlich dargestellten Schnittwert eines zulässigen Randsegments, nie den ausgeblendeten Endwert. Regression mit Spannungsausreißer prüft unveränderte Skala über Rawtimeout, explizite Barriere und Produktwechsel; zulässiger Rand nimmt nur seinen Schnittwert auf. Keine Daten-/Lückenregeln gelockert; Dockerabschluss offen.

- **00:07** — **Livefenster, Diagnosezustände und volle Seitenbreite nachbessern** — Übersicht/Diagramme nutzen wie Settings die gesamte verfügbare Breite, Phasenspannungen auch Live solide statt gestrichelt. Wiederholte Archiv-/Ram-/Lückenhinweise gekürzt, relevante Status-/Frische-/Fehlerinformation erhalten. Sichtbarer Fensterrand wird nur anhand eines vorhandenen und nach unveränderten Raw-/NULL-/Lifecycle-/Produktregeln verbundenen Vorgängers geschnitten, ohne Samples zu erzeugen oder SQL-/Live-Lücken zu heilen. Diagnosecodes erhalten ganzzahlige Achsen und ausreichend Labelplatz; gemischte/unknown Archivzustände separate Qualitätslane und bekannte letzte Werte isolierte Marken, keine erfundenen Zustandslinien oder NULL=Nein. Subagents für vollständige Datenpfadanalyse und gezielte Test-/Diagnoseänderungen, Hauptagent integriert/prüft. Neue 1920-/2560-/320px-Browsergrenzen, UInt32-/Bool-/Archiv-/Fensterrandregressionen. PWA-Shell v12; Dockerabschluss offen. Wallboxschreiben, Laden/Stop/max.Ladestrom und Netzbezugsautomationen bleiben ausdrücklich bis weiterem Go gesperrt, keine Produktionsaktion.

## 2026-10-29

- **23:35** — **Kalender-/Editorcode vollständig Docker-grün** — Head531c8f9 besteht40965775294/40965769367:173 JS-Fälle,80 HOUSE- und bestehende PHP-/SQL-/HTTP-/TLS-/PWA-/acht Chromium-/Runtimeprüfungen.20 reine Provisioningfälle plus realer Wegwerfablauf mit privater fremder Operatorgruppe, Backups/Links, atomarem cap-drop-UID10001-Speichern, Compose-Lesezugriff auf exakt dieselbe Datei und unverändertem Wiederaufruf. SQL-Schaltjahr aus8784 materialisierten Stunden liefert53 Wochen/15.811.200 künstliche Readcounter in beobachteten1206ms; kein Pi-/ARM-Beweis. Simulierte Tages-/mobile Jahreslinien, dunkles Hausjahr, größere Richtungsanzeige und volle Settingsbreite visuell geprüft. Screenshot23:30 gehört noch zum bisherigen Produktivstand; neue Korrektur noch nicht installiert. Keine Agent-Produktionsaktion; aktuellen finalen Freigabestand in PR#61 prüfen.

- **23:24** — **Setuprechte und Wochenfixture absichern** — Isolierter Provisioningtest40965182351 entdeckt, dass Linux dem Roothelfer nach cap-drop bei fremder Operatorgruppe das setgid-Bit trotz erfolgreichem chmod still entfernt. Ausschließlich der einmalige Helper erhält zusätzlich FSETID; PHP prüft tatsächliche UID/GID/2750 nach chmod. Runtime bleibt unverändert cap-drop/non-root. Älterer SQL-Lauf40964825566 fand noch eine Tagesfixture im Jahresbereitschaftstest: nun die gesamte erste Randwoche befüllen und Invalidierungsgrenze an deren Ende setzen; dieselben Dirty-Stunden-/Minutenbarrieren bleiben geprüft. Keine Produktgrenze gelockert, keine Produktion; Dockerabschluss offen.

- **23:20** — **Operator-Dateiverknüpfung in Wegwerf-Docker prüfen** — Zusätzlicher CI-Schritt richtet ausschließlich synthetische Envdateien über denselben Setupwrapper ein, prüft Backups/Links, schreibt als UID10001/cap-drop atomar und lässt den unprivilegierten Operator Compose aus exakt derselben geänderten Datei lesen; erneuter Setupaufruf darf Änderungen nicht überschreiben. HOUSE-Jahresbrowserfixture jetzt echte begrenzte ISO-Wochen statt Tagesfixture, zusätzliche signierte Tages-/Wochenprojektion mit ungleichen Counts (kein Mittelwert von Mittelwerten). Keine Produktion oder echten Secrets. Abschluss über PR#61 offen.

- **23:15** — **Kalenderlinien, Tages-/Wochenmittel und freigegebene LAN-Settings** — Auf ausdrücklichen Folgeauftrag: Monat projiziert vorhandene Stundensummen/Counts auf lokale Tage (inkl.DST), Jahr auf lokale ISO-Wochen, an Jahresgrenzen gekürzt. Keine DB-Neuberechnung/Migration, keine Datenänderung. Stunde bis Jahr numerische Aggregatlinien statt Intervallglyphen; bekannte Mittel bleiben auch bei teilweisen NULL-Beobachtungen verbunden, vollständig unbekannte/leere/fehlende Intervalle bleiben Lücken. Achsen nach sichtbaren Aggregaten statt versteckter Rawspitzen; Custom-Spannen, Raw-/Livefrische und Bool-/Codebarrieren erhalten. Größere Netzbezug-/Einspeisungsbeschriftung. Settingskarten/Inputs nutzen volle verfügbare Breite. Ohne Admin-Login ausdrücklich freigegebener Env-Editor: Compose-Konfiguration, dedizierter Config-only-Mount und bewusster Docker-Setuphelfer mit bytegenauen Kopien, privaten Backups und Links auf dieselben Compose-Dateien; setgid/0640 bewahrt Operator-Lesezugriff bei atomarem Rename. Kein Docker-Socket, automatischer Neustart oder Produktionszugriff. Origin/CSRF ist kein Login, nur vertrauenswürdiges LAN. Neue Kalender-/Provisioning-/Darstellungsregressionen; PWA-Shell v11, Dockerabschluss offen. Zusätzliche gewünschte Modellrecherche wegen Kontingent ohne Ergebnis.

- **21:29** — **HOUSE-Browserfixture zählt echte NULL korrekt** — Linienfix489be09 besteht PHP/173 JS-/SQL-/TLS-/PWA- und Wallbox-History-Browserprüfung; Lauf40948176260 stoppte zuletzt an der HOUSE-Fixture: Die bewusst eingefügte feldlokale NULL reduziert valide Leistungswerte von5040 auf5039, der alte Textwait verlangte weiter5040. Erwartung auf5039 korrigiert; echter NULL trennt weiterhin beide Nachbarkanten. Keine Produktionslogik oder Grenzen gelockert; finaler Dockerstand über PR#60.

- **21:19** — **Bestehende HOUSE-Spezifikation an Aggregatlinien anpassen** — Erster Fixlauf40947434403 scheiterte ausschließlich an einer älteren Charts-Fixture, die bereits eine Coverage-/Complete-/Gapänderung ohne Wertänderung als drei getrennte Punkte verlangte. Neue Assertion fordert für diese unveränderten numerischen Mittel exakt denselben Linienpfad; eigener NULL bleibt Barriere und Raw10s-Prüfungen bleiben bestehen. NULL-Fixture count/nulls konsistent gehalten. Nullreferenz-PR#59 vollständig Docker-grün40945782058 und anhand simulierter Artefakte visuell geprüft/bereit; separater Linien-PR#60 weiter in Prüfung. Keine weiteren Produktgrenzen oder Daten geändert.

- **21:13** — **Wechselnde Punkt-/Linienanzeige durch reine Aggregatdarstellung beheben** — Nutzer meldet Stundenansicht21:05 mit119 Messwerten nur als Punkte,21:07 mit208 Werten teilweise Linien ohne Update. Kurzarchivrenderer für Stunde/Tag/Woche verbindet jetzt vorhandene benachbarte Mittel-/zulässige letzte Werte unabhängig von groben Coverage-/Gap-/Verarbeitungsflags. Die Linie ist Aggregatinterpolation, kein Beweis lückenloser Rawaufnahme; Flags und Inspektionslabels bleiben erhalten. Echte fehlende/leere Intervalle, feldlokale NULL, unbekannte/gemischte Zustände bleiben getrennt. Live-/Raw-/Langzeit-Spannen, DB, Aufzeichnung und Verdichtung unverändert; kein Refresh. Regressionen bilden119 Reads in vier unsicheren Minuten, nachlaufende Flagänderungen, echte Fehlintervalle/NULL und unabhängige Hauskurven ab. PWA-Shell v10; neuer Dockerabschluss offen. Separater Fix baut auf Nullreferenz-PR#59 auf.

- **21:04** — **Nullreferenz-Prüfstand zentral referenzieren** — PR#59 eröffnet; aktiver Agentkontext verweist auf dessen aktuellen Docker-/Freigabestand statt einen vorläufigen Offenstatus als dauerhaft gültig stehenzulassen. Keine weitere Code-/Daten-/Konfigurationsänderung.

- **21:00** — **Dezente Nullreferenz für Haus-Netzleistung** — Separate neutrale1px-Null-Linie mit4/5-Strichelung und55% Deckkraft plus kleinem0-Achsenlabel hinter der Messkurve, gemeinsam für Live und Kalenderarchiv. Vorhandene kombinierte Achsen-/Nullreferenz getrennt, keine zusätzliche Datenkurve oder Nullfüllung. Messwerte, Skalierung, Lücken und Backend unverändert. Statische PWA-Shell v9; Hell-/Dunkel-/Mobil-/Archiv-Browserregressionen ergänzt, Dockerabschluss offen. Nutzer bestätigt vorherigen Websiteupdate nach Merge von PR#58; kein Agent-Deployment.

- **20:43** — **PR#58 zur Freigabe vorbereiten; Refresh-Fehlinterpretation zurücknehmen** — Nutzer präzisiert reine Diagrammdarstellung, keine erneute Komprimierung/Verdichtung. Neuer Screenshot20:40 zeigt bereits Linien für neuere Intervalle neben älteren Punkten; Ursache durch letzte Änderung vermutet, weder Refresh noch lückenlose Altwerte bewiesen. Begonnene lokale, uncommittete Lockerung der Renderer-Gapprüfung/Erweiterung aller Kalenderperioden vollständig zurückgenommen; vorhandene Renderer bleiben unverändert. Frühere Refresh-Empfehlung ausdrücklich zurückgenommen; Wartungsbefehl bleibt separat optional und ist keine Diagrammvoraussetzung. Codehead1ad27a7 besteht Web40940945771/40940936832 und Storage40940945815:171 JS-,83 PHP-Kalender-,18 Archiv-SQL-/HTTP-,35 Theme-/Settings- und181 Storagefälle je DB-Version10.11/11.8.8/11.8. Nur Dokumentationsabschluss; kein Agent-Merge, Deployment, Datenbankzugriff oder Datenänderung.

- **20:31** — **Unabhängige HOUSE-Antwort im Kalender-Browsertest tatsächlich zeichnen lassen** — Dokumentationslauf40938733178 scheiterte nach bestandenen Backend-/SQL-/TLS-Suiten am bestehenden History-Browsertest: Virtuelle Uhr pausiert, HOUSE-Antwort kann ihren RAF erst nach der einmaligen32ms-Barriere vormerken; anschließendes Warten zeichnet dann nie. Test gibt Frames ausschließlich bis zum erwarteten unabhängigen Hausstatus frei und friert danach wieder für Assertions ein; Wartegrenze auf5s statt30s, unveränderte erwartete Status und Produktgrenzen. Keine künstlichen Hausdaten, kein Eingriff in Anwendungs-RAF/Frische/Timeouts. Finalen Dockerstand über PR#58 prüfen.

- **20:27** — **UTC-Zusatzfixture an bestehenden UI-Vertrag anpassen** — Web40939553287 scheiterte ausschließlich an der neuen Restore-Annahme: Die vorhandene Oberfläche akzeptiert bewusst nur Europe/Vienna, obwohl Parser/API UTC unterstützen. Keine unautorisierte UTC-Oberfläche öffnen; redundante aktive-Zone-Abzweigung entfernt und Fixture prüft stattdessen Live-Fallback ohne UTC-Request sowie unterschiedliche Tagesgrenzen beider API-Helferzonen. Native Wien-Maxima und strikte Server-/Fetch-Sperren unverändert. Neuer vollständiger Dockerabschluss über PR#58 offen; kein falscher Grünnachweis für c6eb2f0.

- **20:21** — **Picker-Maxima auch bei gespeicherter UTC-Auswahl korrekt setzen** — Native Eingabegrenzen folgen der aktiven Kalender-Zeitzone statt immer Wien; Regression für23:30UTC bei bereits folgendem Wiener Kalendertag ergänzt. Server-/Fetch-Sperre war bereits zonenkorrekt. Codehead69d24e0 besteht Web40937549402/40937540696 und Storage40937549415:170 JS-Fälle,83 PHP-Kalenderfälle,18 echte Archiv-SQL-/HTTP-Szenarien,35 Theme-/Settingsfälle und181 Storagefälle je DB-Version. Verbundene Desktop-Woche und mobile echte Lücken aus simulierter CI visuell geprüft; keine produktive Refresh-/Kurvenbestätigung. Finalen Zusatzcheck über PR#58 prüfen.

- **20:12** — **Zukunftssperre im vollständigen Dockerlauf bestätigt** — Codehead23ef0d2 besteht Web40936744288 und Storage40936744498 auf drei MariaDB-Versionen, einschließlich Zukunfts-Picker-/API-/DST-/Customprüfungen und realistischer SQL-Refreshrekonstruktion. Nachfolgende Zusatzfixtures sichern zukünftige SQL-Zeilen und den Wechsel von Coverage0-Punktcache zu belegten Linien ab; deren finaler Stand über PR#58. Betriebs-/Vertragsdokumentation trennt diese Codefreigabe weiterhin von ausstehender produktiver Refresh-/Pi-Kurvenabnahme. Keine Agent-Produktionsänderung oder erzwungene Gapüberbrückung.

- **20:09** — **Refresh-Darstellung gegen stale Punktcache absichern** — Browser-Store-/Plotregression übernimmt zunächst fünf alte Coverage0-Intervalle als getrennte Punkte. Erst eine explizit neu berechnete API-Antwort darf daraus zwei verbundene Spannungsabschnitte machen; reale mittlere Lücke und unbekannter Ladezustand bleiben erhalten. Revision und gecachter Pfad müssen trotz unveränderter Messwertanzahl aktualisieren. Nur Docker-Testfixture, keine Umdeutung alter Daten im Renderer; neuer CI-Abschluss offen.

- **20:07** — **Echten SQL-Nachweis für ausgeschlossene Zukunftsdaten ergänzen** — Neue Wegwerf-MariaDB-Fixture enthält eine zukünftige Stundenverdichtung innerhalb des laufenden Jahres: API muss weiterhin200/ok mit null gelesenen Messwerten und Next=null liefern, statt Zukunftszeilen erst nach dem Lesen als Fehler zu behandeln. Storage40936638289 für23ef0d2 erfolgreich einschließlich realistischer expliziter Coverage-Rekonstruktion; Webprüfung besteht PHP/JS-Build, TLS-/Gesamtabschluss noch offen. Nur Fixture ergänzt, keine Produktion oder andere Daten geändert.

- **20:02** — **Zukunftsauswahl sperren und Punktreihen auf gespeicherte Gap-Evidenz eingrenzen** — Betreiberdiagnose:239 belegte Tagesintervalle,237 has_gap,3 incomplete,erste6 Coverage0; passt zu erhaltenen Altverdichtungen, kein Nachweis kontinuierlicher Rawdaten. Bestehenden expliziten Refresh empfohlen und isolierte SQL-Regression um reale State→Online-Refreshfolgen bei unbekanntem Laden erweitert. Neue Zukunftsprüfung in UI und gemeinsamem API-Parser: keine künftigen Perioden/UTC-Anker oder eigenen Enden, Next am aktuellen Zeitraum null, Picker-Maxima einschließlich ISO-Jahr/DST und kein Fetch/Persist für künftige Auswahlen. Kalender-SELECTs auf abgeschlossene Summaries bis jetzt begrenzt; aktuelle Perioden weiter erlaubt. Statische PWA-Shell v8. Neue PHP-/JS-/HTTP-/Browserregressionen und Dockerabschluss offen. Keine Produktionsabfrage, Migration, Raw-/Preis-/Provideränderung oder blanket Gapüberbrückung durch Agent.

- **19:22** — **Minuten-Minimalrechte unter echten MariaDB-Grants bestätigt** — Storage40929786439 für4a35f26 besteht181 Tests je MariaDB10.11/11.8.8/11.8. Neues eingeschränktes Wegwerfkonto migriert erstmalig/wiederholt, publiziert Minuten und verbindet erneut ohne UPDATE an Registry/Cutover; eigener UPDATE-Versuch bleibt1142. Vorheriger vollständiger Webabschluss979b148 bleibt Referenz für unveränderten Frontendcode; neue Gesamtchecks laufen. Nur Prüf-/Betriebsdokumentation aktualisiert, kein weiterer Runtimecode oder produktive Grants geändert.

- **19:19** — **Dokumentierte Minuten-Minimalrechte wirklich einhalten** — Eigener abschließender Rechteabgleich findet zwei No-op-UPDATEs an Registry/Cutover, die MariaDB trotz unverändertem Inhalt UPDATE-Rechte verlangen lassen. Bestehende Schema-/Quellen-Advisorylocks erlauben stattdessen SELECT und nur bei fehlendem Eintrag INSERT; immutable Umschaltzeitpunkte unverändert. Echter Wegwerf-SQL-Fall verwendet ausschließlich CREATE/SELECT/INSERT für die neuen Tabellen und prüft Erst-/Wiederholungsmigration, Minutenpublikation, Reconnect und weiterhin abgewiesenes UPDATE. Vorheriger Codehead979b148 vollständig grün; neue Rechtekorrektur braucht erneuten Dockerabschluss. Keine Änderung produktiver Grants oder Accounts.

- **19:17** — **Minuten-/Retention-/Env-Ausbau vollständig Docker-geprüft** — Codehead979b148 besteht Web40927845891/40927833069 und Storage40927845966 auf MariaDB10.11/11.8.8/11.8. 168 JS-Fälle,182 PHP-Minuten-/209 Envprüfungen,zehn neue Schema3-SQL-/HTTP-Szenarien,35 Theme-/Settingsfälle einschließlich aktiviertem synthetischem Editor sowie bestehende SQL-/TLS-/PWA-/Chromium-/Runtimeprüfungen erfolgreich. Simulierte Desktop-Dunkel-/Mobil-Hell-Wochenlinien, unabhängige Hauskurve und deaktivierte320-px-Settings visuell geprüft. Frühere unabhängige Reviews korrigiert; zusätzlicher Abschlussreview wegen Modellkontingent nicht gestartet, eigene statische Nachprüfung ohne weiteren bestätigten Befund. Dokumentation trennt Dockerfreigabe von ausstehender Betreiber-/Pi-Abnahme und präzisiert Website-/Worker-Reihenfolge vor Minuten-Cutover. Keine produktive Migration, Löschung, Editorfreigabe, Adminimplementierung oder Agent-Deployment. Gemeinsamer Compose-Einstieg weiterhin nächster separater Schritt.

- **19:02** — **Settings-Browservertrag um statischen Katalogzugriff präzisieren** — Vollständiger Lauf40925601371 fürbdd5a9d besteht PHP-/JS-/Env-/Schema3-SQL-/HTTP-/TLS-/PWA-/kombinierte Storageprüfung und sechs weitere Chromium-Suiten; alte Settingsassertion verbot noch jeden API-Aufruf. Jetzt exakt einen GET auf den deaktivierten Konfigurationskatalog erlauben und weiterhin jeden Messdaten-/SQL-/Schreibzugriff verbieten. Storage für104cb64 besteht bereits40926593174; neuer aktivierter UI-Fixturefall benötigt noch vollständigen Browserabschluss. Keine Produktionslogik oder Sicherheitsgrenze gelockert.

- **18:58** — **Env-Oberfläche auch im aktivierten Testzustand abdecken** — Docker-Browserregression mit ausschließlich synthetischem Settingsbackend prüft feldgenaues Speichern, unveränderte geheime Felder, bewusstes Secret-Leeren, schreibgeschützte Mounts, Konflikterhalt und explizites Verwerfen/Neuladen; keine Envwerte im localStorage und keine sonstigen Schreibendpunkte. Echte Datei-/Origin-/CSRF-Prüfungen bleiben in der getrennten Wegwerf-PHP-Suite. Storage fürbdd5a9d auf allen drei MariaDB-Versionen bereits erfolgreich; Weblauf40925601371 hat neue Schema3-SQL-/HTTP-Abnahme bestanden, Gesamt-/neuer Browserabschluss noch offen. Keine produktive Editorfreigabe oder Adminimplementierung.

- **18:51** — **Echte Schema3-SQL-/HTTP-Abnahme ergänzen und Fixtures präzisieren** — Neue dritte Wegwerf-MariaDB-Phase prüft Minutenmittel/-zustände, unabhängige Hauswerte, Sourcefilter, fehlende Minuten, Digest-/Baselinefehler, Leserrechte und HTTP-Reload ohne Bestandszeilenänderung. Nur Test-Compose erhält003/004-Fixturemounts. Weblauf40924535109 besteht PHP-/Env-/HTTP-Fälle, scheitert an einer neuen Schema1-Fehlerfixture mit gegenüber der simulierten Zeit veraltetem Fenster; Fixturezeit synchronisiert, Frischegrenzen unverändert. Raw-Cutoverprüfung verlangt den tatsächlich booleschen Registryzustand, statt uninitialisierte MagicMock-Attribute als aktive Migration zu behandeln und Runtimefixtures endlos zurückzusetzen. Keine Änderung der echten Registry-/Zugriffsschranke; erneute Dockerprüfung erforderlich.

- **18:45** — **Fortsetzung nach redigierter Secretscanningklärung** — GitHub meldet UUID-Beispiele als OpenVSX-Tokenformat: aktuelle Warnung2 verweist auf deterministische Testfixture in69caa0c und wurde direkt ohne Secretwertausgabe verglichen; ältere Warnung1 auf Dokumentationsbeispiel eingegrenzt. Keine echte lokale `.env`-/Passwortdatei committed, keine Warnung geschlossen oder Zugangsdaten geändert. Minutentest erzeugt seine synthetische UUID nun ausdrücklich aus fixer UUID-Testidentität. Fortsetzung nach Zustimmung, Schema3-/Reviewkorrekturen und neuer Dockerabschluss folgen; keine Produktionsaktion.

- **18:42** — **Kurze SQL-Fenster versioniert auf Minutenprodukte erweitern und Reviewbefunde korrigieren** — Schema3 mit Intervallmitte/-abschluss, eigenen NULL-/Zustandsbarrieren und ausschließlich validierten Minutenanschlüssen ergänzt; Schema1-Rawgrenze10s und Schema2-Kalender erhalten, SQL-/Live-Seam bleibt getrennt. Bounded SELECT-only-Lesen mit Registry-/Digest-/Statistikprüfung, keine gefälschten Rawpunkte oder Archive-Livefrische. Storage-Matrizen40923140703/40923130796 für69caa0c bestehen auf10.11/11.8.8/11.8. Unabhängiger Review findet versteckte Rawaufnahme nach Minuten-Cutover und fehlende vorherige Lifecycle-Baseline: Raw-Rückwechsel nun vor Intake verweigern, Late-Offline-/Unknown-Baseline auch für Captures und Kurzfenster prüfen, Regressionen ergänzt. Env-Review findet Retentiontests vor Fixtureinitialisierung und vermeidbares externes Editfenster vor Rename; Tests verschoben, erneuter Byteabgleich nach fsync, keine behauptete CAS-Garantie für fremde Editoren ohne Lock. Neue vollständige Dockerabnahme für diesen Stand noch offen; kein Admin-Login/Deployment.

- **18:37** — **Minutenaufnahme und begrenzte Aufbewahrung integriert, Dockerabschluss offen** — Eigene additive Minutenregistry/Cutover-/Capturetabellen mit explizitem `--migrate-minutes`, begrenztem RAM-Akkumulator, immutable Retry/Dedupe und bestehenden Coverage-/Decimalrollups für Wallbox/Haus. Raw-Default bestehender Deployments erhalten; bewusste Aktivierung `STORAGE_RECORDING_MODE=minute`, Live weiter zwei Sekunden. Minutenhealth trennt dauerhafte `written` von `admitted_ram`. Konfigurierbare Minuten-/Stunden-/Tagesfristen default0, quellgebundene Bereinigung maximal128 Zeilen/Transaktion mit kooperativem250-ms-Budget; keine Preise/Provider/fremden Quellen, behaltene Eltern werden nicht aus abgelaufenen Kindern neu geschrieben. Kurzfenster-API/Browserintegration noch in Arbeit. Neue Docker-/MariaDB-Fälle vorbereitet, nicht lokal ausgeführt. Weblauf40921585761 besteht Backend einschließlich Env-/HTTP-/SQL-/TLS-/PWA-Prüfungen und sechs andere Chromium-Suiten, scheitert an `isDisabled()` auf Fieldset im Theme-Test; Test prüft jetzt native disabled-Eigenschaft und weiterhin tatsächlich deaktivierte Eingaben. Keine Lockerung der Schreibgrenze, kein Admin-Login/Produktionszugriff.

- **18:27** — **Settings-Dockerprüfung: Dateirechte korrigieren und Fehler redigieren** — Erster Weblauf 40921106949 besteht bestehende PHP-/IPC-/MQTT-/Historienprüfungen und scheitert in der neuen Env-Suite. Statische Nachprüfung findet nicht verfügbare `fchmod`-Aufrufe; ersetzt durch PHP-`chmod` auf zuvor geprüfte feste Lock-/Temporärpfade, keine unkontrollierten Browserpfade. Neue Suite meldet bei Fehlern nur Prüfzähler/Exceptionklasse/Quellzeile. Automatische EVSE-Aufbewahrungsbereinigung mittlerweile ausdrücklich autorisiert, getrennte konfigurierbare Fristen in Arbeit; noch keine Löschung und weiterhin keine Preise-/Provideränderung. Keine behauptete bestandene Env-/Browserabnahme.

- **18:22** — **Neue Umsetzung: Minutenmittel, Live-Linien und echte Env-Konfiguration** — Nutzer konkretisiert Minutenmittel für W/A/V bei unveränderter Zwei-Sekunden-Liveerfassung, Linienoptik für Stunde/Tag/Woche und echte `.env`-Dateibearbeitung. Admin-Login ausdrücklich erst nach neuer Freigabe, nicht jetzt. Renderer verwendet konservative bestehende Segmentgrenzen mit einfacher Linien-/Punktdarstellung; Settings-Dateistore mit festem Katalog, Secretredaktion, bounded Lock, atomarer Veröffentlichung und Konfliktprüfung ergänzt. Editor bleibt standardmäßig deaktiviert; keine produktive Schreibfreigabe, kein Docker-Socket, keine Containerneuerstellung durch Website. Minutenaufzeichnung/Editorintegration und Docker-Abnahme noch in Arbeit, keine behauptete Fertigstellung. Hausworker laut Betreiber nach Ergänzung der zuvor fehlenden URL gestartet, sechs Schreibvorgänge bei bereit gemeldeter DB/Verdichtung; keine unabhängige Messwert- oder Diagrammabnahme. Gemeinsamer Ein-Befehl-Compose-Einstieg als nächster Architekturauftrag, noch nicht umgesetzt.

- **17:32** — **Abschluss: verbundene Kalenderkurven und entlastete Aufbereitung Docker-geprüft** — Codehead 7452be0 besteht vollständige Webläufe 40911077845/40911066582 und Storage-Matrix 40911077779 auf MariaDB 10.11/11.8.8/11.8. 150 JS-Fälle, bestehende PHP-/SQL-/TLS-/acht Chromium-/Runtimeprüfungen sowie direkte Haus-HTTP-/Wallbox-MQTT-Aufnahme mit getrennten Ausfällen, echter Broker-Recovery, exakter Healthcheck-Prozessabgrenzung und Shutdown erfolgreich. Wochenfixture mit 168 Intervallen/81.478 künstlichen Read-Countern prüft verbundene elektrische Kurven trotz unbekanntem Laden, echte Lücke sowie null zusätzliche Archivplotaufbauten/Wallbox-Layoutmessungen/SVG-Mutationen bei 100 Frischeticks. Finale simulierte Desktop-Dunkel-/Mobil-Hell-Wochenbilder, Hausjahreskurve und erhaltene Hauskurve mit Fehlerstatus visuell geprüft. Abschluss-/Freigabehead in PR #56; Merge beim Projektinhaber. Keine Pi-Migration, Agent-Produktionsabfrage oder echte Hausarchiv-/ARM-/Dauerlastabnahme; produktive Hausdatenursache noch offen, Diagnose angefragt.

- **17:23** — **Visuelle Wochenregression: echte Desktop-/Mobilgrößen und drei Spannungsphasen** — Erstes Artefakt der neuen 168-Intervall-Woche zeigt verbundene Linien, war wegen übernommener Vorgänger-Viewportgröße aber mobil trotz Desktopdateiname. Aufnahme setzt jetzt explizit 1440 px dunkel beziehungsweise 390 px hell; künstliche Fixture enthält drei plausible Spannungsreihen und einen klaren Leistungshügel statt unbeabsichtigter 0-V-Testphasen. Keine Anwendung oder produktive Daten geändert; null zusätzliche Archivaufbauten/Layoutmessungen/Mutationen bei 100 Frischeticks bereits im ersten Dockerlauf bestanden. Abschließende neue Bilder/CI noch offen.

- **17:21** — **Docker-Prüfung: Bestands-Hausfixture an getrennten Archivstatus anpassen** — Beide Storage-Matrizen sowie Backend-/SQL-/TLS-/PWA-/kombinierte Storage-E2E-Prüfung für d82eef3 erfolgreich. Sechs übrige Chromium-Suiten einschließlich neuer Wochen-/Arbeitszählung und Hausstatusfällen bestehen. Ältere Smartmeter-Browsersuite liefert im Kalenderfall noch ein Schema-1-DTO und erwartet den entfernten allgemeinen Leertext; jetzt explizit deaktiviertes Schema-2-Archiv und dessen abgeschlossenen Loaderstatus prüfen. Keine Produktionslogik, TTL oder Gapanforderung gelockert; neuer vollständiger Abschlusslauf folgt.

- **17:12** — **Unabhängiger Review: Invalidierungsgrenzen vor Floatkonvertierung prüfen** — Zwei gpt-6.1-sol-Reviews prüfen Frontendcaches und Backendabdeckung getrennt. Frontend ohne konkreten Befund; Backend findet weggerundete Mikrosekunde bei ungültiger Minutengrenze im SQL-Epochjahr 1000. Exakter Textabgleich vor Floatkonvertierung sowie Negativfälle für beide Grenzfelder ergänzt, ohne daraus eine belegte Freigabe falscher heutiger Archivdaten abzuleiten. Range-lokale Sperre und Pending-Grenzen unverändert. Docker-Abschluss weiterhin offen; keine Produktionsaktion.

- **17:06** — **Diagramm-Nachbesserung: metrikspezifische Lücken und wiederholte Aufbereitung** — Nutzer bestätigt Website wieder erreichbar, meldet weiterhin Punktreihen, Renderlast und leeres Hausarchiv. PHP-Projektion hebt unabhängige NULL-Felder nicht mehr zu globalen Lücken an; links angrenzende schlechte Readkanten ohne Überlappung sperren keine neue Minute. Globale Coverage-/Offline-/Clock-/Dirty-Barrieren bleiben erhalten. Archivrenderer bereitet nur gewählte Gruppen auf, formatiert Inspektionslabels erst bei Bedarf, nutzt unveränderliche Ansichten und unterlässt unveränderte Archivframes; statische Liveanzeige/Formatter wiederverwendet, Frische-/Clock-/Retryprüfung unverändert aktiv. Hausdiagramm zeigt Loaderstatus in bestehender Beschreibung, unterscheidet deaktiviert/unverfügbar/leer/unvollständig und kennzeichnet erhaltene Altdaten; produktive Ursache der fehlenden Hausdaten noch offen, redigierte Diagnose angefragt. Docker-E2E-Prozessprüfung zählt ausschließlich exakte Healthcheck-Aufrufe nicht als zweite Runtime, mit Regressionen gegen echte Duplikate/Legacydienste. Spätere zentrale Settings-Verwaltung aller `.env`-Projektkonfigurationen als noch nicht implementierte Anforderung dokumentiert. Neue Docker-Abnahme offen; keine Host-Projekttests, Produktions-/SSH-/Netzwerk-/Datenänderung oder automatischer Archivrefresh.

- **16:22** — **Docker-E2E: Importpfad des isolierten Prüfclients ergänzen** — Beide Storage-Matrizen für 37d5594 erfolgreich, einschließlich strikter HTTP-/kombinierter Laufzeitfälle. Weblauf 40899538702 startet den kombinierten Storage gesund; allein der neue SQL-Prüfclient scheitert vor seinen Assertions am fehlenden Pythonmodulpfad. Nur dessen Testcontainer bekommt `PYTHONPATH=/app`, damit der bereits vorhandene Wallbox-Payloadhelper seine Projektimporte auflösen kann. Keine Runtime-/Timeout-/Semantikänderung; vollständiger E2E-/Browserabschluss bleibt erneut zu prüfen.
- **16:15** — **Vereinfachung zur Docker-Abnahme bereit** — Gezielter unabhängiger Read-only-Review von neuem HTTP-Client, kombinierter Laufzeit und Tests ohne reproduzierbaren High-Impact-Befund; kein Ersatz für Tests. Migrationsdispatch von redundantem Zweig bereinigt. Freigabehead und neue vollständige Docker-Abschlussnachweise werden zentral in PR #55 geführt, damit alte Publisher-CIs nicht als Nachweis der vereinfachten Aufnahme gelten. Keine Produktionsaktionen.
- **16:08** — **Hausarchiv vereinfacht: direkt im bestehenden Storage** — Auf ausdrücklichen Wunsch entfallen `house-publisher` und `house-storage` samt Hausprofil, Publisher-PHP-Code und internem MQTT-Transport. Bestehender Storageprozess übernimmt konfigurierbare HTTP-Abfrage, atomare SQL-Aufzeichnung und Hausverdichtung in einem internen Thread mit eigener DB-/Retryverwaltung; MQTT-/HTTP-Ausfälle blockieren die jeweils andere Aufnahme nicht. Leere Storage-`SMARTMETER_URL` deaktiviert den Zusatz. Keine neuen Abhängigkeiten, Server oder Container. Schema/Prüfsumme, bestehende Haus-/Wallbox-/Preis-/Providerdaten und lesende Website-APIs bleiben erhalten. Source-Schlüssel mit Legacyfallback, begrenzte HTTP-/TLS-/Header-/Body-/Zeitprüfungen, stabile Commit-Retries und Shutdown/Liveness integriert. Dockerprüfungen für direkten HTTP→Storage→SQL-Pfad, gleichzeitige Wallboxaufnahme und getrennte Ausfälle vorbereitet; Abschluss offen. Installationsguide verkürzt und optionalen Umstieg von bereits gestarteter alter Aufteilung dokumentiert. Keine Hosttests, SSH-/Produktionszugriffe oder Migration durch Agent.
- **14:03** — **Nachprüfung der HOUSE-Nachbarinvalidierung** — Gezielter unabhängiger Review von a682f7c bestätigt vorhandenen Folgeschlüssel, Elterninvalidierung über Tageswechsel, Generations-/Retrygrenzen und unveränderte Begrenzung zukünftiger Arbeit ohne weiteren konkreten Befund. Beide Docker-Storage-Matrizen 40877155840/40877144752 bestehen einschließlich der zwei neuen echten SQL-Fälle auf MariaDB 10.11/11.8.8/11.8. Erneute Web-/E2E-Abschlussläufe laufen; deren finalen Status und Freigabehead dokumentiert PR #54. Danach ausschließlich Kontext-/Changelognachtrag; keine neuen Produktionsänderungen.
- **13:54** — **Abschlussreview: verspäteten HOUSE-Kontext vollständig invalidieren** — Alle CIs für a21b359 grün und zwei unabhängige Reviews ohne konkrete Befunde. Drittes Review fand: ein nachträglicher Clockfehler/Retainedwert vor einer Minutengrenze konnte die Coverage einer schon gespeicherten Folgeminute unverändert lassen. Intake sperrt/prüft jetzt deren bereits vorhandenen Workschlüssel und markiert Folgeminute samt Stunde/Tag atomar erneut dirty; keine künstliche Zukunftsarbeit oder Rawänderung. Unitfall über Tagesgrenze und zwei echte SQL-Regressionsfälle prüfen 58s/62s-Verbindung, nachträgliche 59s-Barriere, Neuberechnung bis Tag und abgearbeitete Generationen. Neue Docker-CI offen; PR bleibt Entwurf, kein Produktionszugriff.
- **13:41** — **Abschluss: kompletter Quell-/Bildstand grün** — Webläufe 40872083844/40872078880 und beide Storage-Matrizen 40872083855/40872078806 für 9aea000 erfolgreich. Alle vier abschließenden Hausjahresbilder bei 320/1440 px in Hell/Dunkel angesehen; vollständige mobile Dokumenthöhe, unveränderte Platzierung oberhalb Diagnose, verbundene signierte Stresskurve und erhaltene Unterbrechung bestätigt. Dokumentation aktualisiert; danach ausschließlich Dokumentationsänderungen. Kein Pi-Zugriff, keine Migration, HTTPS-Aktivierung oder Produktionseinrichtung. Merge weiterhin ausschließlich durch Projektinhaber.
- **13:22** — **Betriebsdokumentation: optionale Archive in Sicherungen einschließen** — Schema-1-Beispieldump bleibt für bestehende Basisinstallationen gültig; Anleitung verlangt nach HOUSE-/Kalenderaktivierung ausdrücklich die fünf neuen HOUSE- beziehungsweise drei Historytabellen im bestehenden konsistenten privaten Backup. Kein automatischer Dump, keine Produktionswiederherstellung und keine Credentials-/Serveränderung.
- **13:22** — **Hausarchiv-/Diagrammquellstand vollständig Docker-geprüft** — Für 3f3257f bestehen beide Web-CIs 40870615802/40870609085 und Storage-Matrix 40870615878 auf MariaDB 10.11/11.8.8/11.8. Bestehende plus neue PHP-/JS-/SQL-/Auth-/ACL-/Runtimeprüfungen, echte PHP→MQTT→Python→SQL-Aufzeichnung mit Vorzeichen/0/NULL/Replay und fortschreitenden drei Verdichtungsebenen sowie acht Browsersuiten inklusive PWA erfolgreich. Hausjahreslinien mit erhaltener Unterbrechung, begrenzter SVG-DOM, eigener Reload-/Kalender-/Late-Reply-/Offlinepfad und Hell/Dunkel bei 320/390/768/1440 px geprüft. Kontext/READMEs/Installationsguide unterscheiden Quellnachweis, letzte reine Screenshotfixture-Nacharbeit und noch fehlende Pi-/ARM-/Dauerbetriebsabnahme. Keine Produktion migriert oder bereitgestellt; PR #54 bleibt bis Abschluss der letzten Bildfixture-CI Entwurf.
- **13:15** — **Bildabnahme: responsive RAF-Geometrie vor Capture abwarten** — Stabile Theme-Endbilder aus 40869114064 visuell geprüft; das erste mobile Fullpagebild maß jedoch die Dokumenthöhe noch vor den responsiven SVG-Zeichenframes und wurde dadurch unten abgeschnitten. Nur Docker-Screenshotfixture wartet nach Viewport-/Themewechsel zwei echte Browserframes ab. Keine Produktionswartezeit oder künstliche Messwertglättung; dichtes Jahres-Stressmuster bleibt unverändert.
- **13:06** — **Lazy-Diagnose: tatsächliche Open-Änderung unmittelbar beobachten** — Für 48bb2f6 bestehen alle Backend-/Datenfluss-, Layout-, Theme-, Smartmeter-, Historien- und HOUSE-Browserfälle; einzig die verzögerte Erstzeichnung bereits angewählter Diagnosekurven scheitert weiter. Der native `toggle`-Task kann später als der erste RAF eintreffen. Enger MutationObserver nur am `open`-Attribut plant jetzt denselben begrenzten Zeichenpfad sofort; geschlossene Gruppen bleiben ungezeichnet. Browserfall bestätigt zusätzlich den tatsächlich geöffneten nativen Disclosurezustand.
- **12:55** — **Haus-Jahresbilder: stabilen Theme-Endzustand aufnehmen** — Vier simulierte Desktop-/Mobilbilder aus 40866732368 angesehen: verbundene signierte Hauskurve und Platzierung oberhalb Diagnose bestätigt, bewusst dichtes Jahres-Stressmuster und erhaltene Unterbrechung sichtbar. Neue Bildaufnahme beendet Theme-/Schiebertransitionen vor dem Screenshot, statt deren grauen Zwischenzustand samt halb verschobenem Symbol als Enddarstellung zu dokumentieren. Kein Pi-/Handynachweis; laufende Browser-CI bleibt maßgeblich.
- **12:48** — **Browser-Sammellauf: Auswahl und neue Darstellungsgrenzen nachziehen** — Vollständiger Sammellauf 40866732368 findet fünf Abnahmen in einem Lauf: Haus-Kurvenauswahl/Periodenwechsel wendet Sichtbarkeit nun synchron an statt erst im nächsten RAF; automatische Daten-/Resizeupdates bleiben gebündelt. Lazy-Diagnosetest wählt nach absichtlichem All-off eine Diagnosekurve wirklich an, Layout-GET-Allowlist kennt nun den HOUSE-Endpunkt, SVG-Titel werden über textContent statt HTMLElement-innerText gelesen. Keine aufgeweichte Grenz-/Lückenprüfung; erneute vollständige Docker-CI offen. Vier simulierte HOUSE-Jahresbilder wurden bereits erzeugt, visuelle Prüfung folgt.
- **12:36** — **Browserabnahme: unabhängige Suiten vollständig ausführen** — Wegwerf-Browserimage führt nach einer fehlgeschlagenen Suite auch die weiteren unabhängigen Suiten aus und sammelt deren Fehler/Bildartefakte; Gesamtexit bleibt bei jedem einzelnen Fehler strikt ungleich null. Keine Retry-/Timeoutlockerung und keine Produktionsänderung, verkürzt das schrittweise Auffinden von Integrationsfehlern in den neu gebündelten Diagrammen.
- **12:34** — **Diagrammrenderer: Inspektion an ihren Figure-Eintrag binden** — Erneute Docker-Browserprüfung erreicht die ersten echten Zeichenframes und findet einen weiteren Scopefehler: der rendernde Sammelpfad rief die nur im Figure-Aufbau sichtbare Inspektionsfunktion direkt auf. Funktion nun explizit am zugehörigen Figure-Eintrag hinterlegt und darüber aufgerufen; Pointer/Tastatur und verzögertes Rendering verwenden dieselbe Instanz. Backend-/SQL-/E2E-Prüfungen bestanden erneut, Browserabschluss weiterhin offen.
- **12:25** — **Diagrammstart: RAF-Zustand vor synchroner Kalenderpublikation initialisieren** — Docker-CI für 358c0c9 erreicht nach Backend-/SQL-/HOUSE-/E2E-Prüfungen die ursprünglichen Browsersuiten und scheitert beim Diagrammstart. Kalendermount publiziert seine Auswahl synchron, bevor der nach unten verschobene RAF-Zustand initialisiert war; Deklaration nun vor dem Callback, zusätzlicher früher Browserfehler-Check statt erst indirektem Live-Timeout. HOUSE-Browsersuite prüft ausdrücklich verbundene Jahreslinien mit einer erhaltenen echten Unterbrechung und erzeugt simulierte 320-/1440-px-Artefakte in Hell/Dunkel zur visuellen Abnahme. Vollständige Docker-/Bildabnahme weiter offen.
- **12:12** — **Haus-Rohkurve: Clock-/Retained-Ausreißer kantenbezogen begrenzen** — Ein einzelner verspäteter Retainedwert konnte das gesamte nächste 15-Minuten-Fenster als unvollständig markieren und dadurch auch alle späteren unabhängig belegten Nachbarn isolieren. Betroffene Clock-IDs und ihre Nachbarkanten nun separat sperren; Qualitätsangabe bleibt unvollständig, strukturell fehlender/trunkierter Kontext bleibt global konservativ. Regression mit altem Retainedwert und anschließend wieder belegter neuer Sequenz ergänzt, keine falsche Verbindung durch den Ausfall.
- **12:08** — **Haus-Loader: zeitabhängige Backoff-Fixture korrigieren** — Docker-CI für aec92ef besteht PHP-/Publisherintegration und alle übrigen JS-Fälle, trifft beim Erfolgsfall nach 100 s virtueller Backoffzeit jedoch ein altes 15-Minuten-Fenster: nur `generated_at` war vorgerückt. Fixture verschiebt jetzt Range und Samples gemeinsam mit der simulierten Serverzeit, statt die korrekte 15-Minuten-/Spätantwortprüfung aufzuweichen. Isolierte HOUSE-API-/E2E-Aufrufe im zentralen Guide ergänzt. Storage-Matrix weiterhin erfolgreich, vollständige Web-/Browser-/E2E-Abnahme offen.
- **12:03** — **Haus-Rohkurve: gleichzeitige Ereignisse per Zeitpunkt vergleichen** — Redigierte Docker-Fixture lokalisiert die noch fehlschlagende Zeitgleichheitsprüfung: `===` verglich zwei verschiedene DateTime-Objektinstanzen statt denselben Mikrosekundenzeitpunkt. Wertvergleich erhält die beabsichtigte konservative Unterbrechung auch bei einem ansonsten harmlosen Online-Refresh exakt gleichzeitig mit einem Sample; keine Aufweichung der Regression oder Produktfristen.
- **11:59** — **Docker-Nachprüfung: Storage-Matrix grün, Webprüfung weiter eingrenzen** — Für 82f7676 bestehen 40860844294/40860835361 mit sämtlichen Storage-/SQL-/HOUSE-/Refresh-Fällen und Runtime auf allen drei MariaDB-Versionen. Websitebuild beendet sich in der reinen PHP-Fixture unter absichtlich unterdrückten PHP-Diagnosen; Fixture gibt nun nur feste Assertions beziehungsweise Exceptionklasse/Quellzeile aus, keine Werte/Zugangsdaten. Theme-Netzwerkallowlist um den neuen weiterhin ausschließlich GET-lesenden HOUSE-Endpunkt ergänzt. Keine Freigabe der noch unvollständigen Web-/Browserprüfung daraus ableiten.
- **11:46** — **Hausarchiv: Rohverbindungen und Mikrosekundengrenzen korrigieren** — Unabhängige statische Nachprüfung findet zwei Integrationsfehler: Rohabfragegrenzen verloren in der Antwort ihre Mikrosekunden, wodurch aktuelle gültige Samples außerhalb der deklarierten Range lagen; jede wiederholte Online-Meldung erzeugte zudem eine falsche Verbindungsbarriere. Grenzen jetzt exakt wie SQL, eindeutiger Online-Refresh bei bereits bekanntem Onlinezustand ohne künstliche Unterbrechung; echte Reconnect-/Gap-/Retained-/Zeitgleichheitsgrenzen unverändert konservativ. Regressionen ergänzt. Erste Feature-Docker-CI findet außerdem eine falsch als Stundeninneres bezeichnete Midnight-Testzeit und eine case-sensitive/gepufferte Mosquitto-Debug-Readiness; Testfixtures präzisiert, keine Anwendungsfristen gelockert. Weitere Docker-CI offen.
  Abrufzeitfenster grenzt nicht zusätzlich die unabhängige Empfangszeit ein; sonst
  verwandelte schon ein kleiner Empfangsversatz am Fensterrand alle Werte in
  getrennte Punkte. Bestehende 10-s-Clock-/Transportgrenze beibehalten und getestet.
  Ereignisfenster einschließlich Baseline um denselben maximalen 10-s-Versatz
  erweitern, damit auch dort ein bekannter Offlinezustand eine echte Lücke bleibt.
- **11:31** — **Hausarchiv und verbundene, begrenzt gerenderte Diagramme (Docker-Abnahme offen)** — Separater optionaler PHP-Hauspublisher und eigener Python-Collector im bestehenden Compose, gemeinsame Broker-/MariaDB-Infrastruktur, eigene HOUSE-Namensräume/Registry und explizite additive Fünf-Tabellen-Migration. Vorzeichen/echte 0/NULL, UUID-/Sequenz-Dedupe, transaktionale Dirtyarbeit vor ACK und materialisierte Minute/Stunde/Tag; Website mit unabhängigem SELECT-only-Endpunkt, strengem Kalender-/Frische-/Generationenschutz und Hausdiagramm oberhalb Diagnose. SVG-Pfade je Serie gebündelt, geschlossene Diagnosen verzögert und redundante Aktualisierungen vermieden. Numerische Min/Max-Variation darf Mittelwertlinien nicht zerreißen; unbekannter Ladestatus unterbricht nicht sämtliche bekannten Spannungen. Bekannte Online-Refreshnachrichten sind keine Ausfälle; tatsächliche Lücken/NULLs/Offline-/Retained-/Zeitbarrieren bleiben. Bewusster bereichsbegrenzter Neuverdichtungsauftrag für bestehende Minutenbuckets, keine Rohdatenänderung/automatische Historienumschreibung. Konfiguration, ACL-/Rechtegrenzen, Aktivierung und Tests dokumentiert. Frühere Implementierungsagenten zweimal an Nutzungslimit beendet; Teilcode übernommen, keine Abschluss-/Testbehauptung daraus. Keine Host-/Produktions-/SSH-Zugriffe oder Migration; neue Docker-CI und visuelle Abnahme noch offen.
- **11:31** — **Hotfix #53 erfolgreich verifiziert** — Für 6d976fc bestehen beide vollständigen Docker-CIs 40846713475/40846704139, einschließlich aller 17 Smartmeterszenarien und sieben Browsersuiten. Separat begrenztes Warten auf echten Live-Offlinezustand nach Archivabschluss behebt die zusätzliche unabhängige Test-Readiness-Race. PR reviewbereit, nicht durch Agent gemergt; kein Pi-Deployment.
- **10:03** — **Test: Unabhängige Live-/Archiv-Readiness getrennt abwarten** — Hotfix-CI 40785742965 besteht alle 17 Haus-Smartmeter-Szenarien, erreicht danach die letzte Browsersuite und trifft eine unabhängige Erwartung „Offline“ unmittelbar nach Archivabschluss, während die Live-Abfrage vorübergehend „Lesefehler“ meldet. Archiv- und Liveantwort sind keine gegenseitigen Synchronisationsbarrieren. Test wartet begrenzt auf den weiterhin exakt geforderten Offlinezustand, bevor er historische Linien bestätigt. Keine Produktionslogik oder TTL-/Lückenanforderung geändert; erneute Docker-CI offen.
- **00:05** — **Test: Haus-Smartmeter-/MQTT-Unabhängigkeit robust beobachten** — Main-CI 40782985667 für 9eb4a17 besteht PHP-/Historien-/MQTT-Prüfungen und drei signierte Hauswerte, scheitert danach vor Abschluss der Unabhängigkeitsprüfung. Der Test verlangte unmittelbar nach einer Live-Beobachtung eine weitere Live-Antwort ohne Readiness-Barriere, obwohl IPC-/Heartbeat-Grenzen unter Schedulinglast absichtlich fail-closed sind. Dieselben Bedingungen nun begrenzt gemeinsam beobachten, zusätzlich Wallbox tatsächlich offline/keine Werte und echte Haus-0 prüfen; keine TTL-/Lock-/Timeoutgrenzen der Anwendung verändert. Nur statische Phasenkennung im Fehlerfall, keine URLs/Bodys/Secrets. Docker-Verifikation noch offen.

## 2026-10-28

- **23:41** — **Test: Navigation bis zum Status-DOM abwarten** — Push-CI 40780960848 für c2a2558 vollständig erfolgreich, parallele PR-CI trifft eine Layout-Test-Race beim Seitenwechsel: Ready-Prädikat dereferenzierte den noch nicht geparsten Statusknoten. Nullsicheres Warten bis tatsächlich „Live“ erscheint; keine Produktions-/UI-Änderung oder gelockerte Statusanforderung. Erneute Abschluss-CI folgt.
- **23:34** — **Test: Theme-Bedienbereitschaft explizit abwarten** — Abschlussläufe für b40c4b5 bestehen Backend-/SQL-/TLS-, Übersicht-, Charts- und Layoutprüfungen, treffen danach eine Theme-Test-Race: Livewerte können bereits vor DOMContentLoaded erscheinen, während der Schalter absichtlich noch deaktiviert ist. Gemeinsamer Ready-Helper wartet nun auf dessen tatsächliche Aktivierung und behält die Enabled-Assertion; der separate First-Paint-Test prüft weiterhin ausdrücklich den noch deaktivierten Zustand. Keine Produktionslogik oder UI-Texte geändert, erneute vollständige CI offen.
- **23:24** — **Nachweis: Website und Fahrzeuganschluss-Fix Docker-geprüft** — Web-CI 40777926455/40777919496 für 296074c erfolgreich: 125 JS-Fälle, 17 PHP-Zustandsfälle, bestehende Backend-/SQL-/TLS-/Runtimeprüfungen und sieben Chromium-Suiten inklusive 34 Themefällen. Reader-CI 40777926278/40777919514 besteht C++-Decoder/JSON, simuliertes RTU und MQTT einschließlich positiver Socket-Enums bei unklarem Ladezustand. Simulierte mobile Stundenansicht mit realen Leerintervallen, Jahresansicht und dunkle Hausanzeige visuell geprüft; zusätzliche getrennte Desktop-Stunden-/Hauskurvenbilder in Browsertests ergänzt. Kontext/Einstieg referenzieren Nachweis und aktuelle PR-Checks; weiterhin kein Pi-Neubau, Firmware-/Hardware- oder produktiver Fix-Nachweis durch Agent.
- **23:10** — **Fahrzeuganschluss: unabhängigen ABB-Buchsenstatus auswerten** — Nutzerscreenshot zeigt frischen Zustand 5/Rohwert 34048 und Buchsenwert 257; bisher leitete der Reader beide Fahrzeugflags nur aus dem unbestimmten Ladezustand ab. Hersteller-PDF v1.7 Seite 7/Abschnitt 5.5 unabhängig geprüft: nur exakte Werte 0x0101/0x0111 belegen auch dann Fahrzeuganschluss. Decoder setzt dafür plugged_in=true, charging bleibt null; bekannte Zustände 0–4 behalten Priorität, andere Buchsenwerte bleiben konservativ. Keine Ableitung aus 0 W/Entriegelung, keine neuen Registerabfragen/-schreibbefehle, keine historischen Daten ändern. C++-/JSON-, PHP- und Browsergrenzen regressionsgeprüft vorbereitet; Readerupdate im zentralen Guide dokumentiert. Auf Wunsch keine zusätzliche Erklärung in Fahrzeugkarte; Haus-Archivhinweis gekürzt. Separate Layoutsuite an die autorisierte Auswahlstruktur angepasst; Chartstest mit expliziter virtueller Zeit und unverändertem Offline-Verlaufsschutz, Stundenfixture mit 60 Minuten/zwei belegten Clustern und echten Leerintervallen für visuelle Abnahme ergänzt. Erneuter Docker-Abschluss offen. API-Leseversuch endete mit Timeout, Diagnose beruht auf Nutzerscreenshots und Herstellerquelle, kein Agent-Deployment oder Produktionsschreiben.
- **22:47** — **Diagramme: Browser-Testimage ergänzen und Fahrzeugdiagnose abgrenzen** — Erster UI-Lauf 40741105163 bestand Backend-/JS-/TLS-/SQL-Prüfungen und die Übersichtssuite, stoppte anschließend am im Testimage fehlenden charts.js für den neuen Metrikkatalogimport; nur wegwerfbares Browserimage ergänzt. Kompakte Archivachseneinheiten gegen überlappende mobile Datums-/Zonenlabels ergänzt, volle Zeit-/Zoneninformation bleibt im ausgewählten Zeitraum und Tooltip. Fahrzeugmeldung aufgenommen: bisher kein belegter Reader-/PHP-Defekt, aktuelle produktive /api/state-Ausgabe angefordert; unabhängige Boolean-/NULL-/Stale- und echte DOM-Transitionsfälle ergänzt, keine falsche Ja-/Nein-Rückfalllogik. Vollständige UI-/Browserabnahme weiterhin offen. Prüfweg präzisiert: die unabhängige Codeprüfung nutzte zusätzlich isolierte Projekt-JS-/DOM-Proben in einem Playwright-about:blank außerhalb des Docker-Testcontainers; keine Installation/Produktionszugriffe, nicht als Docker-CI-Nachweis behandeln. Der frühere pauschale Vermerk ohne Host-Projektprüfung gilt dafür nicht; weitere Projektprüfungen ausschließlich Docker-CI.
- **18:58** — **Weboberfläche: Diagrammauswahl, Archivdarstellung und Haus-Livekurve überarbeiten** — Datenstatus „Aktuelle Wallbox-Messdaten“ auf Übersicht/Diagrammen ans Ende verschoben, aktive Fehlerwarnung zusätzlich oben belassen. Übersicht ohne Auswahlfenster und ohne durch Diagrammpräferenzen ausgeblendete Messwerte; unveränderte 16 Wallboxpräferenzen nun direkt pro Diagramm mit stets erreichbaren Checkboxen. Große Verlaufshinweiskarte durch kompakte Statuszeile, Modusmenü durch Periodentasten und passende Datumseingabe ersetzt. Archiv zeigt getrennte solide Mittelwert-/Lastmarken und dezente Min/Max-Spannen ohne unbelegte Intervallverbindungen; SVG-Geometrie für lesbare mobile Achsen angepasst. Eigene signierte Hauskurve nur im Browser-RAM (15 Minuten/1200 echte Abrufe), keine SQL-/MQTT-Hausspeicherung und keine erfundenen Kalenderdaten; Frische-/NULL-/Clock-/Lifecycle-Lücken bleiben erhalten. WebApp-Karte in Settings entfernt, Theme-Schalter schon vor erstem Render konsistent; optionale PWA-Grundfunktion/HTTPS-Infrastruktur erhalten, deren Einrichtung auf Wunsch zurückgestellt. Statischen Shellcache versioniert und eng erlaubtes Haus-Modul ergänzt. Regressionen/Dokumentation aktualisiert; Docker-Abschluss und visuelle Abnahme noch offen, kein Pi-/Produktions-/Netzwerk-/Datenbankzugriff oder Host-Projekttest.
- **18:02** — **PWA: Vollständigen Docker-Nachweis dokumentieren und ältere Charts-Prüfung synchronisieren** — Push-CI 40730086578 für 6c72193 erfolgreich: 108 JS-Fälle, bestehende Backend-/SQL-/sechs Chromium-/Lock-/Runtimeprüfungen plus vertrauenswürdige PWA-Suite mit echter Proxyunterbrechung, API-Cache-/POST-Ablehnung, Ablauf und neuer MQTT-Telemetrie nach Recovery. Paralleler PR-Lauf bestand diese neuen Prüfungen, traf danach die ältere Charts-Readiness-Race: Live-Label ist noch kein neuer plottbarer Zeitstempel. Test wartet nun auf denselben weiterhin geforderten getrennten SVG-Pfad; keine Diagrammlogik geändert. Kontext/READMEs/zentralen Guide inklusive HTTPS-Variablentabelle aktualisiert; aktuellen Abschluss über PR #51 prüfen. Simulierte dunkle mobile Settings visuell geprüft, weiterhin kein Pi-/ARM-Laufzeit-/Android-/iOS-Installationsnachweis oder Produktionszugriff.
- **17:50** — **PWA-CI: Transportausfall auch für Service Worker real prüfen** — Folgeprüfung 40728394734 kam durch echtes Zertifikatsvertrauen, Manifest/PNG und Shellcache; der CDP-Offline-Schalter ließ jedoch Worker-eigene Netzwerkrequests weiterlaufen. Isolierten CI-Harness ergänzt: Testhost stoppt/startet ausschließlich den wegwerfbaren HTTPS-Testproxy, Browser wartet auf begrenzte Phasensignale ohne Docker-Socket, MQTT/Backend bleiben für echte neue Daten aktiv. API-Proben begrenzt/parallel und Vordergrundrückkehr explizit, Messwertablauf/Cache-/POST-Anforderungen unverändert. Caddy-Digest unabhängig als OCI-Index mit amd64/arm64-v8-Angebot verifiziert, keine ARM-Laufzeitprüfung; Profil-Abschalten ohne CA-Löschung im Guide erklärt. Noch kein vollständiger Abschlusslauf oder Pi-/Handynachweis.
- **17:40** — **PWA: HTTP-Homescreen von sicheren Offlinefunktionen unterscheiden, CI-Artefaktrechte korrigieren** — Auf Rückfrage präzisiert: einfache HTTP-Verknüpfungen/App-Fenster können browserabhängig installierbar sein; für die vorgesehenen Service-Worker-Funktionen an der Pi-LAN-IP wird weiterhin ausdrücklich lokales vertrauenswürdiges HTTPS umgesetzt. Controller/Settings/Guide/Kontext entsprechend formuliert. Erster vollständiger Lauf 40727258779 bestand App-Build und TLS-/CA-/IPv4-/Persistenzprüfungen, stoppte dann an Schreibrechten des gehärteten Testbrowsers im Screenshot-Bindmount. Nur dessen wegwerfbares CI-Ausgabeverzeichnis schreibbar gesetzt; Cleanup schließt nun ausdrücklich das zusätzliche IP-Testprofil ein. Keine Produktions-/CA-Vertrauens-/Hoständerung; komplette Browser-/Folgeprüfungen noch offen.
- **17:33** — **PWA: Produkticons übernehmen und hängende Offline-Ressourcen begrenzen** — Vier aus unverändertem freigegebenem SVG im Docker-Renderer 40725917549 erzeugte PNG-Produktassets übernommen; 512er Maskable-Icon mit sicherem Inhaltsabstand visuell geprüft. Dieser Bootstraplauf endete danach am beabsichtigten Provenienzcheck für noch nicht committed PNGs, nicht als App-/TLS-Testnachweis verwenden. Unabhängige statische Prüfung fand unbeschränktes Network-first für blockierende Offline-Scripts/CSS; nun 3-s-Abort/Race mit streng statischem Cachefallback und gezieltem Regressionstest. Test-Compose-tmpfs-Flowstrings mit Kommata korrekt quotiert. Vollständige Docker-/TLS-/PWA-CI und reale Handyabnahme weiterhin offen; keine Produktionsänderung.
- **17:24** — **Weboverlay: PWA und optionales lokales Docker-HTTPS implementieren** — Nach Fortsetzungsauftrag Manifest/HTTPS-only-Installationscontroller, Root-Service-Worker mit streng statischem Shellcache, explizite Offline-Seite und Settings-Installationshilfe ergänzt. API/Health bleiben network-only/no-store, keine Messwert-/Dashboardcaches oder Offline-Befehle. Optionaler gehärteter Caddy-Dienst im bestehenden Compose-Profil https, eigene persistente CA, LAN-IP-/DNS-Identität konfigurierbar, kein neuer Betriebs-Overlay; HTTP-Verhalten bleibt kompatibel. Isolierte TLS-/CA-/IPv4-ohne-SNI-/Persistenz- und PWA-Tests vorbereitet, Produkticons aus unverändertem SVG werden in Docker-CI erzeugt; Abschlussnachweise/PNG-Übernahme noch offen. Zentralen Guide/READMEs/Kontext ergänzen, keine Pi-/Host-/Router-/DB-/Broker-/Hardwareänderung, kein produktiver CA-/Handy-Nachweis.
- **15:33** — **Planung: HTTPS zunächst nur lokal, Domain später optional** — Projektinhaber schließt eine aktuell nutzbare Domain aus und fordert spätere Anbindbarkeit. PWA-Plan präzisiert: geplanter Docker-HTTPS-Proxy mit eigener lokaler CA, explizites Zertifikatsvertrauen pro Handy, geschützte persistente CA-Daten und niemals privaten CA-Schlüssel verteilen. Spätere Domain über konfigurierbare Proxy-/Zertifikatsgrenze ohne Backend-/DB-/MQTT-Umbau; Browser-Origin-Wechsel kann PWA-Neuinstallation/lokale Präferenzen betreffen, nicht gespeicherte Servermessdaten. Ausschließlich Planung/Dokumentation, kein Proxy/Manifest/Service Worker implementiert, keine Zertifikate erzeugt/installiert und keine Pi-/Port-/Router-/Datenänderung vorgenommen.
- **15:15** — **Anforderung: Handy-Oberfläche als installierbare PWA festlegen** — Projektinhaber konkretisiert die Smartphone-WebApp als auf dem Handy installierbare Progressive Web App statt nativer Handy-App. Projektkontext, Einstieg und Installationsplanung aktualisiert: Homescreen/App-Symbol/appartiger Start als Ziel, vertrauenswürdiges HTTPS auch im LAN notwendig, Zielbrowser/Zertifikats-/Installations-/Offlinekonzept noch offen. PHP/MariaDB/MQTT und Hardwaredienste bleiben bestehen; keine Übernahme anderer Projekt-Stacks. Aktuelle responsive HTTP-Website ausdrücklich nicht als bereits installierbare PWA behandeln; Live/API-Caches dürfen Frische-/Unknown-Semantik nicht aushebeln. Ausschließlich Planung/Dokumentation, kein Manifest-/Service-Worker-Code, HTTPS-Deployment, Netzwerk-/Account-/Datenänderung oder Handy-Installationsnachweis. Ursprüngliche Nutzerlogo-Dateien unberührt.
- **15:11** — **Docs: Direkter LAN-Websitezugriff laut Projektinhaber bestätigt** — Nach Merge von PR #49 und vereinfachter WEB_BIND_ADDRESS-Anleitung meldet der Projektinhaber „funktioniert“. Aktiven Kontext und zentralen Installationsguide auf diesen gemeldeten Stand aktualisiert, ohne unabhängige Runtime-/API-/Zugriffsschutz-/Langzeitprüfung, Schema-2-Migrations-/Backfillnachweis oder Agent-Deployment abzuleiten. Ausschließlich Dokumentation; kein Pull/Neubau/Neustart auf dem Pi nötig. Keine Programm-, Netzwerk-, Account- oder Datenänderung, keine privaten Adressen/Secrets übernommen und ursprüngliche Nutzerlogo-Dateien unberührt.
- **14:59** — **Docs: Freigabestand der einfachen LAN-Einstellung referenzieren** — Kontext verweist auf die konkreten Checks/Freigabe von PR #49 statt einen später veraltenden pauschalen Offenstatus; expandierter Compose-Test und tatsächliche Pi-LAN-Erreichbarkeit bleiben ausdrücklich getrennte Nachweise. Keine weitere Programm-/Netzwerk-/Produktionsänderung.
- **14:48** — **Weboverlay: LAN-Zugriff auf eine lokale Einstellung vereinfachen** — Nach ausdrücklich gewünschtem direkten LAN-Zugang und bestätigter gesunder localhost-Bindung `WEB_BIND_ADDRESS` für den Hostport ergänzt. Default bleibt sicher auf 127.0.0.1; gewählte Pi-LAN-Adresse nur in bestehender lokaler .env, keine zusätzliche LAN-Datei oder Dateilisten-/Array-Skripte. Bisherige Auth-/History-Auswahl beibehalten und nur Website neu erstellen, ohne Neubau/Migration/Reader-/Collector-/DB-/Brokerstop. Beispielkonfiguration, zentralen Guide, READMEs und Kontext konsistent aktualisiert; CI prüft expandierten Default und ausdrücklich gesetzte Testbindung mit Overlaykombinationen ohne tatsächliche Testportfreigabe. Noch keine neue Docker-CI/Pi-LAN-Bestätigung. Keine Produktions-, Firewall-, SSH-/Routeränderungen oder Nutzerlogo-Änderungen.
- **12:55** — **Test: Kalenderdarstellung auf fertigen DOM-Zustand synchronisieren** — Abschluss-PR-CI 40682040939 und Storage-Matrix 40682040863 für 5240a4f erfolgreich. Zeitgleiche Push-CI 40682034821 scheitert sporadisch im Kalender-Browserfall, der zwischen mehreren asynchronen Assertions nur den Fetchstatus statt fertiger Grafik beobachtet. Kalenderauswahltests pausieren nun explizit die virtuelle Live-Uhr und warten begrenzt auf SVG-Intervalle; reale Tick-/Mutations- und Spätantwortprüfungen werden danach weiterhin ausdrücklich durch Zeitfortschritt geprüft. Fehlerfall liefert nur begrenzte künstliche Modus-/Request-/Renderdiagnostik. Keine Produktionslogik oder Prüfanforderung gelockert; erneute Abschlussläufe offen.
- **12:41** — **Nachweis: Kalender-/Jahresarchiv vollständig Docker-geprüft** — Web-CI 40678971209 und 40678962039 für c83b1cc erfolgreich: 132 PHP-Rohhistorien-/59 Kalenderfälle, 93 JS-Tests, 18 bisherige + 14 neue isolierte SQL-/HTTP-Szenarien, alle sechs Chromium-Suiten, Lockvergleich und Runtime-Smoke. Volljahr mit 8.784 echten SQL-Stundensummaries repräsentiert 15.811.200 künstliche Read-Counter, ergibt 366 lokale Tagesbuckets in beobachteten 1.278 ms; keine 15 Millionen eingefügten Rawzeilen und keine Pi-/ARM-Zusage. Storage-Matrix 40678971216 besteht 75 Fälle und Runtime je MariaDB 10.11/11.8.8/11.8. Simulierte 320-px-Jahresansicht und Desktop-Roharchiv visuell geprüft; Kontext/Verträge/READMEs/Installationsreihenfolge aktualisiert. Irrelevante Minutenwahl im Kalenderarchiv nun verborgen, per Browserassertion abgesichert; erneute Abschluss-CI folgt. Pi-Migration/Backfill/echte Browser- und Ausfallprüfung weiter offen, keine Produktionsdaten oder Infrastruktur verändert.
- **12:17** — **Test/Fix: Volljahr und begrenzte SQL-Keysetseiten** — Storage-CI 40677327491 erneut vollständig erfolgreich; Web-CI 40677327501 erreicht den neuen Volljahresfall, der noch fehlschlägt. Summary-Lesen auf 256-Zeilen-Keysetseiten innerhalb desselben Read-only-Snapshots begrenzt, damit keine einzelne Serverabfrage während der gesamten Jahresvalidierung offen bleibt; Gesamtzeilen-/Byte-/Zeitgrenzen unverändert. Volljahr-Fixture protokolliert ausschließlich künstliche Status-/Count-/Laufzeitwerte zur gezielten Ursachenprüfung. Keine Produktionsdiagnosen oder Credentials ausgegeben. Kontext präzisiert kantenbezogene Lücken und die bereits gemeldete funktionierende `smart`-Zwischenlösung; neue CI offen.
- **12:05** — **Fix/Test: Kalender zeichnet unabhängig vom Live-Takt** — Storage-CI 40675411887 für f724969 besteht alle 75 Tests und Runtime auf 10.11/11.8.8/11.8. Web-CI 40675411995 besteht Backend-/SQL-/93 JS-Prüfungen und fünf Bestandssuiten; Kalender-Browserfall zeigt fehlendes unmittelbares Rendering bei pausierter Live-Uhr. Archivabschluss zeichnet nun eigenständig. Vollständiges Schaltjahr mit 8.784 Stundenverdichtungen entsprechend 15.811.200 Reads als echter MariaDB-/API-Budgettest ergänzt; native kanonische JSON-Rundprüfung erhält Duplicate-/Typ-/NULL-Schutz ohne PHP-level Tokenisierung aller Jahresdaten. Service-READMEs und API-Vertrag an Kalender/gezielte Lückenevidenz angepasst; erneut vollständige Docker-CI offen. Keine Pi-Migration oder Produktionsänderung.
- **11:50** — **Fix: MariaDB-11.8-Generationskonflikt sicher wiederholen** — Erste Kalender-CI 40674682514 besteht 75 Storagefälle und Runtime unter 10.11; 11.8.8/11.8 melden beim gezielt gleichzeitigen Dirtyupdate ER_CHECKREAD 1020. Worker verwirft die Transaktion wie bei Locktimeout/Deadlock und wiederholt das weiterhin ausstehende Work, ohne alte Statistik zu publizieren. Web-CI 40674682422 besteht PHP-/Archiv-/HTTP-Prüfungen und 92 von 93 JS-Fällen; Fixture für explizite Gerätefehler trägt jetzt wie die reale API einen Envelope und ist damit vom separat geprüften Browser-Transportfehler unterscheidbar. Prüfungen nicht gelockert. Zentralen optionalen Schema-2-Aktivierungsablauf mit zwingendem Collector-Neustart, Backup-/Rechte-/Lückengrenzen ergänzt. Neue CI noch offen, keine Produktionsoperation.
- **11:41** — **In Arbeit: Kalenderarchiv bis ein Jahr und kantenbezogene Diagrammlücken** — Additive optionale Schema-2-Verdichtung mit eigenem Storage-Worker und begrenztem Backfill, read-only Kalender-API mit Zeitzonen-/Sommerzeitprüfung und Stunde/Tag/ISO-Woche/Monat/Jahr/eigenem Zeitraum sowie unabhängiger begrenzter Browserarchivstore implementiert. Globale SQL-Lückensperre durch kantenbezogene Evidenz ersetzt, dichte Einzelmarker ausgedünnt ohne echte Messlücken zu verbinden. Integration korrigiert: tatsächliches Kalenderscript in Static-Allowlist, neue Tests in Docker eingebunden, NULL-Endpunkte statt letzter Nichtnullwerte, keine Coverage aus abgeschnittenem Ereigniskontext, Offline getrennt von Materialisierungsfortschritt. Erste Gesamt-Docker-CI noch offen, kein Pi-Deployment/Migration. Bestehende Roh-, Preis-/Providerdaten, Benutzerrechte und Infrastruktur bleiben unberührt; Aktivierung erfordert ausdrücklich koordinierten Collector-Neustart vor Workerstart.

## 2026-10-27

- **23:02** — **Nachweis: Logo-Docker-CI erfolgreich** — Läufe 40590551938 und 40590543291 für e839bb2 bestehen bestehende Backend-/SQL-/JS-/sechs Chromium-/Runtimeprüfungen einschließlich geladenem SVG/Favicon auf Übersicht, Diagrammen und Settings. Simulierte Dark-Desktop-/Light-Mobilbilder visuell geprüft; Wortmarke und übriges Layout erhalten. Kein Pi-Deployment. Zusätzlich beauftragte Kalender-/Jahreshistorie und Punktmarker-Korrektur als in Arbeit festgehalten, nicht als umgesetzt; ausschließlich dieser Betriebs-/Anforderungsnachweis, keine Produktionsänderung.
- **22:51** — **Weboverlay: Vorhandenes Vektoremblem in Website und Favicon** — Die sechs bereitgestellten SVG-Pfade in unverändertem Blau/Grün ersetzen das bisherige E-Pfeil-Symbol auf Übersicht, Diagrammen und Settings. Helle Trägerfläche hält das Emblem auch in dunkler Website und dunklen Browser-Tabs erkennbar; Wortmarke, Sidebar-/Mobilkopfgrößen und Seitenaufteilung erhalten. Browserprüfungen berücksichtigen genau ein legitimes statisches Logobild, prüfen weiterhin HTML-Injektionen und zusätzlich geladenes SVG/Favicon auf allen Seiten. Originale Nutzerdateien unter docs bleiben unangetastet. Docker-CI und visuelle Prüfung noch offen; keine Änderung an Pi, Datenbank oder Messwerten.
- **22:25** — **Docs: Positive Pi-Rückmeldung nach Aktivierung der SQL-Historie** — Projektinhaber meldet nach Merge von PR #46 und Aktivierungsanleitung „funktioniert“. Kontext, Projekteinstieg, Historienvertrag und zentralen Installationsguide auf diesen gemeldeten Betriebsstand aktualisiert; keine eigene API-Ausgabe, kein gezielter Reload-/SQL-Ausfall-/Langzeittest und kein Agent-Deployment daraus abgeleitet. Autorisierte `smart`-Zwischenlösung mit unveränderten zusätzlichen Rechten bleibt bekannt, `smartReader`-Login weiter ungeklärt. Ausschließlich Dokumentationsänderung; Pi, Datenbank, Accounts, Netzwerke, Backups und lokale Nutzerlogos nicht verändert.
- **22:06** — **Test/Docs: SQL-Historienanbindung vollständig in Docker bestätigt** — PR-CI 40583180183 für 5daff27 erfolgreich: 130 PHP-Historienfälle, insgesamt 74 JS-Tests, 18 echte isolierte MariaDB-11.8.8-/MQTT-/HTTP-/Auth-/Grant-Szenarien sowie alle sechs Chromium-Suiten und bisherige Backend-/IPC-/Transport-/Haus-/Runtimeprüfungen. Read-only-Testaccount und ausdrücklich gewählter überprivilegierter Testaccount bei identischem lesenden HTTP-Vertrag geprüft; Default-disabled inklusive Uhrenkorrektur, Reload/Archiv bei MQTT offline, SQL-Ausfall bei weiterem Livebetrieb, Grenzen, Spätantworten, Hidden/Pageshow und unveränderte Anzeigepräferenzen/Layout bestätigt. Finale simulierte Desktop-/Mobil-Artefakte visuell angesehen; keine neue Pi-/Produktions-/Langzeitprüfung. Composer-Lock unverändert und Installation/Bytevergleich weiterhin erfolgreich. Kontext und API-Nachweis aktualisiert; ausschließlich Dokumentation nach diesem geprüften Funktionsstand, keine Änderung produktiver Daten/Accounts/Netze oder der lokalen Nutzerlogos.
- **22:00** — **Fix: Deaktivierte SQL-Historie bleibt bei Uhrkorrektur deaktiviert** — Lauf 40581850644 für d2438b4 besteht erneut Backend/SQL und fünf Bestandssuiten; neue Browserprüfung beobachtet trotz bestätigtem Disabled weiterhin zusätzliche Abrufe beim virtuellen Zeitlauf. Loader setzte bei jedem Uhrenrücksprung nicht nur Messwerte, sondern auch die bereits bestätigte Server-Deaktivierung zurück. Disabled-Konfiguration über Uhrkorrekturen erhalten; nur explizite Sichtbarkeits-/Seitencache-Rückkehr prüft sie erneut. Regression für Wall-/Monotonrücksprünge ergänzt; Browser-Statusdiagnostik auf zwölf nicht sensible Status-/Clockeinträge begrenzt. Strikte Refresh-/Hidden-/Live-Assertions nicht gelockert, neue CI offen. Keine Produktionsänderung.
- **21:48** — **Test: Disabled-Historie erst nach Serverantwort bestätigen** — PR-CI 40580239204 für b3d3ed5 besteht Backend-/SQL-/Runtime-Prüfungen und alle fünf bestehenden Chromium-Suiten. Neue Historien-Browsersuite erreicht bis zum abschließenden Disabled-Test; deren Fixture verwechselt den sofortigen Browser-RAM-Resettext bei Pageshow mit einer bereits verarbeiteten Disabled-Antwort und lässt anschließend 65 s virtuelle Zeit während ausstehender Netzwerkantwort vergehen. Nichtvisuellen Historienstatus am vorhandenen Hinweis gesetzt und auf tatsächliche Disabled-Bestätigung gewartet; automatischer Refresh/Hidden-/Live-/Spätantwortschutz bleibt geprüft. Warten auf gehaltene Fixture-Anfrage zusätzlich zeitlich begrenzt. Desktop-/Mobil-Artefakte mit simulierter SQL-Historie visuell geprüft: Archiv trotz MQTT offline sowie erhaltene Historie bei SQL-Fehler/weiteren Live-Werten; vorhandenes Layout/Theme erhalten. Missverständliches „nur Browser-RAM“ im aktivierten Archivhinweis entfernt, deaktivierter Modus unverändert. Abschließende CI noch offen, kein Pi-Nachweis oder Produktions-/Layoutänderung.
- **21:40** — **Test/Fix: Vollständige Historien-Browserregression vorbereiten** — Zweiter PR-Lauf 40578837025 für 89e171f bestätigt erneut Backend/SQL sowie die ersten drei Chromium-Suiten; Theme-Suite hat ebenfalls noch die frühere Ressourcen-Whitelist und lehnt den erwarteten Historien-GET ab. Dieselbe eng begrenzte Freigabe ergänzt, ohne Fremdressourcen/Schreibmethoden zu erlauben. Desktop-/Mobil-Artefakte für geladene SQL-Historie ergänzt. Zusätzlich UTC-Formatierung für negative Unix-Mikrosekunden korrigiert: ungültige alte Empfangsuhren bleiben konservativ getrennt, ihre UTC-Metadaten aber syntaktisch korrekt; Regression für 1960 mit Nachkommastellen. Hinweis zum Website-Neuerstellen bei atomarem Secretwechsel ergänzt. Vollständige neue CI/visuelle Prüfung offen; kein Pi-Eingriff.
- **21:30** — **Test/Docs: Historienfortsetzung mit bewusst gewähltem DB-Konto** — Fortsetzung nach Pause: ausdrücklich freigegebene `smart`-Zwischenlösung mit eigener Website-Passwortkopie und unveränderten überflüssigen Accountrechten in Anleitung/Kontext präzisiert. Isolierte SQL-Integration prüft zusätzlich Writer-Zugang bei unverändert lesender HTTP-Schnittstelle; Layout-Ressourcenprüfung erlaubt nur den neuen erwarteten Historien-GET. Produktiver Reader-Login bleibt ungeklärt, kein automatischer Fallback/Reset/Grant-/Schemaeingriff. Erneute vollständige Docker-CI noch offen; keine Pi-Aktivierung oder Datenbankänderung.
- **19:30** — **Test: SQL-Historienbackend und echte Read-only-Integration bestätigt** — Erste PR-Docker-CI 40560070116 für ea2058e besteht PHP-/IPC-/MQTT-/Haus-/Historienprüfungen, JS-Tests, Composer-Lockvergleich und neue isolierte MariaDB-11.8.8-/HTTP-/Auth-/Grant-Integration; erste beiden Browser-Suiten ebenfalls erfolgreich. Layout-Browserprüfung lehnt den neuen erwarteten GET `/api/history?minutes=15` in ihrer bisherigen Ressourcen-Whitelist ab. Nur diesen Endpoint mit exakter Query ergänzt; externe Ressourcen/Schreibmethoden bleiben verboten. Zusätzlichen Test für ausdrücklich gewählten überprivilegierten Testaccount ohne veränderte SELECT-only-HTTP-Semantik und Default-disabled Runtime-Smoke ergänzt. Vollständige neue CI und Historien-/Theme-Browsersuiten noch offen; keine Pi-Aktivierung.
- **19:28** — **Konfiguration: Bewusstes Bestandskonto für SQL-Historie freigegeben** — Projektinhaber autorisiert nach 1045 beim Readerzugang vorübergehend `smart` auch für die PHP-Historie. Lokale Zuordnung und eigene geschützte Passwortkopie dokumentiert; generischer Reader-Default unverändert, kein automatischer Writer-Fallback. Vorbereitete SELECTs/Read-only-Transaktion bleiben identisch; zusätzliche Accountrechte als Risiko transparent, keine Rechte-/Passwort-/Schemaänderung. Pi-Aktivierung bleibt bis tatsächlichem Deployment unbestätigt, Docker-CI läuft.
- **19:25** — **Feature: Optionale lesende SQL-Historie in bestehenden Diagrammen** — Separat beauftragte PHP/PDO/mysqlnd-Anbindung an vorhandenes MariaDB-Schema 1 implementiert: eigener Read-only-Endpoint `/api/history`, feste 1/5/15-Minuten-Abfragen, exakte Quelle, typisierte nullable Wallboxwerte, stringbasierte UInt64-IDs, begrenzte Daten-/Ereignis-/Bytezahlen und konservative Unterbrechungen. Snapshot-SELECTs in Read-only-Transaktion, Verbindungs-/Statement-/Lesefristen und monotones Gesamtbudget; keine DML/DDL/Preisdaten/Rohpayloads/Zugangsdaten im API. Default deaktiviert, optionales `compose.history.yaml` mit bestehendem externem DB-Netz und eigenem readonly Reader-Secret; keine neue Produktionsinfrastruktur, Composer-Abhängigkeit oder Supervisorprozesse. Diagramme ergänzen bestehende 15-Minuten-/1.200-Punkte-Puffer per eigenem abbrechbarem SQL-Loader, Live-MQTT/Freshness/Anzeigepräferenzen/Theme/Layout unverändert. Live gewinnt bei identischer präziser Zeitmarke; SQL-/Live-Nähte, Unknown-, Retained-, Event-, Clock- und lokale Ausfallgrenzen bleiben konservativ. Codeprüfung ergänzt Mikrosekunden-Deduplizierung, Abbruch früh verworfener HTTP-Transfers und unbekannte Reihenfolge gleichzeitiger Baseline-Ereignisse. PHP-/JS-/Chromium-Regressionen und isolierte MariaDB-11.8.8-/MQTT-/HTTP-Integration mit echten SELECT-only-Grants ergänzt; Docker-CI noch offen. Installationsguide, Historienvertrag und Kontext/READMEs aktualisiert. Produktiver Readerzugang über Socket und Docker-TCP mit 1045 abgewiesen; kein Writer-Fallback, Passwortversuch/Reset/Grantänderung, Agent-Produktionszugriff oder Pi-Deployment. Nutzerlogos unberührt; tatsächliche Zugangsdaten/Ziele/Pfade nicht übernommen.
- **18:48** — **Betrieb/Docs: Wallbox-Telemetrie in bestehender MariaDB bestätigt** — Vom Projektinhaber ausgeführte Sicherung des vorhandenen `energyControl` vor Migration, SHA256-geprüfte Pi-/PC-Kopien und isolierter Restore mit 274.804 Preisen/2 Anbietern dokumentiert. Schema 1 auf vorhandenem Server produktiv angelegt, fünf Tabellen/Version 1 und unveränderte Preis-/Anbieterzahlen per SQL bestätigt; zusätzliches externes `evse-data` mit Alias `evse-database`, bisheriges Netzwerk erhalten. Projektinhaber hat für Migration und Runtime bewusst die dafür vorgesehenen Bestandskonten gewählt (`smart` schreibend, `smartReader` lesend vorgesehen); separate Minimalrechte-Accounts bleiben Empfehlung statt Startpflicht. Bekannte überflüssige ALTER-/DROP-/DELETE-Rechte und ungeprüfter Reader-Login transparent; keine Account-/Grantänderung. Falsches lokales `DB_NAME=energy_control` statt `energyControl` korrigiert und nur Collector neu erstellt; anschließend SQL-Nachweis von 207 Samples, Messzeit 17:44:23 UTC, 0 W, 6-A-Limit und 233,7/233,2/234,8 V. Aufnahme belegt, keine Langzeit-/Ausfall-/Messkalibrierungs- oder abschließende Healthcheckbestätigung. Fehlende Pi-Kernel-RAM-Limitdurchsetzung und bewusst behaltenen Migrationscontainer/Orphan-Hinweis dokumentiert; keine Bereinigung oder Host-/Kerneländerung. Installationsguide, AGENTS und READMEs konsistent aktualisiert. Neuer Backupstand für nachträgliche EVSE-Daten, regelmäßige Sicherung/Retention, Rechtehärtung/TLS und SQL-Websitehistorie bleiben offen. Nur Dokumentation geändert; keine Produktionszugriffe durch Agent, keine privaten Ziele/Pfade/Passwörter oder Nutzerlogos übernommen.
- **16:30** — **Docs: Datenbankaufbau und Einrichtung im freigegebenen energyControl** — Zentralen Installationsguide auf authentifiziert bestätigten SQL-Stand aktualisiert: MariaDB 11.8.8, `smart@%` mit Schema-Rechten auf `energyControl`, keine weitergebbaren/globalen Verwaltungsrechte, zwei vorhandene Preis-/Providertabellen und ausdrückliche Freigabe eigener EVSE-Tabellen. Aufbau von Versions-, Sample- und Ereignistabelle mit Typen/Einheiten/Identitäten beschrieben; Migration mit lokalem Einrichtungskonto von eingeschränktem Dauercollector getrennt. Backup-/UTF8-/Netzwerk-/TCP-/TLS-Voraussetzungen, sichere lokale Konfiguration/Secretdateien, explizite Migration/SQL-Prüfung, Betreiber-Grants ausschließlich auf EVSE-Tabellen sowie EVSE-Teildump ergänzt/präzisiert. Keine Rootpflicht für Migration, keine Neuinitialisierung oder Änderung bestehender Tabellen; Defaults und Programmcode unverändert. AGENTS und Storage-Einstieg konsistent aktualisiert; unabhängiger Abgleich der Anleitung mit Config/Compose/SQL/Verifikation ohne weiteren belegten Defekt. Keine Migration, Pi-/Netz-/Accountänderung oder Produktionsabfrage durch Agent ausgeführt. Nutzerseitige Logoänderungen bleiben unberührt und außerhalb des Commits.
- **12:56** — **Test/Docs: Graphit-Design bei unverändertem Layout bestätigt** — PR-CI 40499228102 für acce554 vollständig erfolgreich: 49 JS-Tests, alle fünf Chromium-Suiten mit 30 Theme-/Settings-Fällen sowie Backend-/Runtime-Prüfungen. Palettensignatur, gefüllte Live-Badges, mindestens 4,5:1 Textkontrast auf geprüften Flächen/Verlauf-Endpunkten und unveränderte Layoutparameter bei 320/390/768/1440 px in Hell/Dunkel bestätigt. Simulierte Desktop-/Mobilbilder von Übersicht, Diagrammen und Settings angesehen. Parallele Push-CI 40499220507 scheitert im bestehenden Diagrammtest an der Historienlinien-Annahme; Fixture wartet beim Sammeln ihrer 25 Samples künftig jeweils auf eine geänderte angezeigte Zeitmarke statt nur auf einen möglicherweise bereits vorhandenen Live-Status. Historien-/Offline-/Recovery-Assertions bleiben vollständig erhalten, produktives Diagramm-JS unverändert. Dokumentation abgeglichen; kein neues Pi-Deployment, echter Quellenabruf oder Änderung privater Konfiguration.
- **12:48** — **Test: Auto-fit-Layoutprüfung zählt nur sichtbare Spalten** — CI 40498532438 bestätigt erneut Backend-/Image-Prüfungen und die ersten beiden Browsersuiten. Neue Layoutfreeze-Prüfung zählt am Desktop zusätzlich einen bereits vorhandenen, auf 0 px kollabierten Auto-fit-Track als dritte Spalte. Prüfung zählt jetzt nur belegte Spalten; produktive Griddefinition und gesamtes CSS-Layout unverändert. Keine Abschaltung der Paletten-/Kontrast-/Layoutchecks; vollständiger Lauf weiter offen, kein Pi-Zugriff.
- **12:43** — **Test: Palettenprüfung auf stabile Endzustände begrenzt** — Erste Design-CI 40497305044 besteht Backend-/Runtime-Image-Build, bleibt aber im Browserabschnitt ohne Abschluss; eigene Push-/PR-Verifikation zur Vermeidung weiterer Wartezeit abgebrochen. Unbegrenztes Warten auf globale Animation-finished-Promises aus der neuen Palettenprüfung entfernt. Palette/Kontrast werden nun explizit unter reduzierter Bewegung geprüft, CSS-/Modus-Endzustand weiterhin abgewartet; Schieberbewegung und Standardbewegung bleiben in der getrennten Themesuite getestet. Websiteanimation und übrige Prüfungen unverändert. Vollständige neue CI/Sichtprüfung weiter offen; kein Pi-Zugriff.
- **12:34** — **Design: Nr. 8 enger nach Referenz, aktuelles Layout unverändert** — Ausschließlich CSS-Designwerte der Website präzisiert: dunklere Graphitflächen, feine blau-graue Rahmen mit 6-px-Kartenecken, ruhige Verläufe/Schatten, cyanfarbene Leistung, gefüllte mintfarbene Live-Badges und kräftigere Schriftgewichte; helles Gegenstück neutral-kühl. Referenz nur Stilvorlage, keine Demoansicht/-werte übernommen. HTML/JS, Inhalte, Kartenanzahl/-positionen, Grid/Abstände/Größen/Breakpoints, Settings-Navigation, nativer Schiebeschalter und sämtliche Backend-/Messwertfunktionen unverändert. Browserprüfungen um feste Palettensignatur, Badge-/Verlaufskontraste und strukturelle Layout-Invarianten erweitert; neue Docker-CI/visuelle Prüfung offen. Projektinhaber meldet nach Einrichtungs-/Updatebefehlen „funktioniert“, ohne einzelne Hauswerte/API-Ausgabe oder neue gezielte Hardwaretests. Kein Agent-Deployment oder echter Quellenabruf; private Konfiguration nicht ausgelesen/geändert.
- **12:00** — **Test/Docs: Sidebar-Settings und nativer Theme-Schieber bestätigt** — Docker-CI 40491901055 für 13b8a20 vollständig erfolgreich: 49 JS-Tests, alle fünf Chromium-Suiten einschließlich 30 Theme-/Settings-Fällen sowie PHP-/IPC-/MQTT-/HTTP-/Auth-/ACL-/Runtime-Prüfungen. Native Checkbox mit sichtbarer Schieberbewegung, Leertaste/Fokus/Screenreader, Systemmodus/Persistenz/Storagefehler, Settings-Reihenfolge und Links-unten-Position bei 320/390/768/1440 px geprüft. Alle 16 Messwerte/Präferenzen samt „Unter Sollstrom“ in Diagnose und geschützten Status-/Zeit-/Warnungsfeldern erhalten. Desktop-/Mobilbilder in Hell/Dunkel mit simulierten Daten visuell angesehen. House-Screenshots warten künftig durch deaktivierte Aufnahmeanimationen auf den Endzustand der Theme-Transition; tatsächliche Websiteanimation und separate Bewegungsprüfung unverändert. Dokumentation abgeglichen; kein neues Pi-Deployment, echter Smartmeterabruf oder bestätigte Fehlerursache der Hausanzeige.
- **11:49** — **UI: Settings in Sidebar, nativer Schiebeschalter und weniger Text** — Auf allen drei Seiten „Settings“ mit Zahnrad in der Hauptnavigation unter „Diagramme“ eingeordnet. Iconknopf rechts unten durch nativen Checkbox-Schalter links unten ersetzt: 160×52-px-Pille, beweglicher 42-px-Sonne-/Mond-Schieber, LIGHT/DARK MODE, Leertaste/Fokus/Screenreader, Desktop im Sidebar-Fuß und mobil unten links. Systemmodus und browserlokale Persistenz bleiben erhalten. Wiederholte Untertitel, Kartenhinweise und Footertexte gekürzt; Phasen und Haus-Netzleistung nebeneinander angeordnet. Infokarte „Leistungsrahmen“ entfernt; „Unter Sollstrom“ unverändert in die einklappbare Diagnose verschoben und bei den 16 Messwertpräferenzen erhalten. Status, Mess-/Abrufzeiten, Frische, aktive Warnung und Unknown-Semantik unverändert. Browser-/HTTP-Regressionen angepasst/erweitert, neue Docker-CI und Sichtprüfung noch offen. Kein Backend-/Polling-/Hardware-/Netzwerkumbau. Projektinhaber meldet fehlende Hauswerte; lokale SMARTMETER_URL-/Erreichbarkeitskonfiguration und API-Status noch ungeklärt, Einrichtung/Container-Neuerstellung erläutert. Kein echter Smartmeterabruf durch Agent.
- **11:16** — **Test/Docs: Symbolschalter und Haus-Smartmeter vollständig verifiziert** — Docker-CI 40486476429 für 3c92398 erfolgreich: bestehende PHP-/IPC-/MQTT-/HTTP-/Auth-/ACL-Prüfungen, 80 neue PHP-Prüfungen, 17 isolierte Smartmeter-HTTP-/Cache-/Shutdown-Szenarien, 49 JS-Tests, alle fünf Chromium-Suiten und gehärtete Runtime ohne Broker/Python. 30 Theme-/Einstellungsfälle sowie unabhängige Smartmeter-Anzeige, Frische-/Fehlerfälle und 320/390/768/1440 px geprüft. Simulierte Desktop-/Mobilbilder von Übersicht und Platzhalter in Hell/Dunkel angesehen. Parallele PR-CI 40486481885 scheitert im bestehenden Diagrammtest beim Zugriff auf ein noch nicht geparstes Statusfeld während Navigation; nun explizit DOMContentLoaded der Zielroute abwarten und nullsicher prüfen. Haus-Pollzählung ebenfalls erst nach abgeschlossener Navigation verankert. Unabhängige Codeprüfung führte zusätzlich zur bereits enthaltenen getesteten Rücksprungerkennung gegenüber der letzten Uhrenbeobachtung. Dokumentation abgeglichen; kein Produktionsabruf, Pi-Deployment oder unabhängiger Nachweis der Geräte-Messfrische.
- **11:09** — **Test: Haus-Smartmeter-Backend in Docker bestätigt** — CI 40485758329 für 88d8779 besteht PHP-/IPC-/Transport-/HTTP-/MQTT-Prüfungen, 80 neue Smartmeter-Prüfungen, 17 isolierte HTTP-/Cache-/Shutdown-Szenarien und alle 49 JS-Tests. Die ersten beiden Chromium-Suiten bestehen; die Layout-Suite scheitert an der bisherigen Annahme, alle Navigationslinks seien ausschließlich Übersicht/Diagramme. Prüfung nun präzise auf Hauptnavigation bezogen, Zahnradziel separat geprüft; Regressionen der neuen Einstellungsseite für Hell/Dunkel und vier Breiten ergänzt. Gesamte Browser-CI weiter offen; keine Produktionsabfrage oder Pi-Änderung.
- **11:00** — **Web: Kompakte Schnellzugriffe und Haus-Smartmeter** — Großen Theme-Selektor durch einen 44-px-Sonne-/Mondschalter rechts unten ersetzt; Zahnrad führt zu `/einstellungen` mit klarer Platzhalterkennzeichnung und rein browserlokalem Systemfarben-Reset. Neuer unabhängiger PHP-CLI-Worker fragt optional eine lokal konfigurierte HTTP(S)-Quelle ab; ausschließlich der siebte numerische Wert wird als vorzeichenbehaftete Netzaustauschleistung in W übernommen und auf der Übersicht in kW angezeigt. Begrenzte cURL-Antworten/Timeouts, keine Redirects, privater atomarer Cache, Workerheartbeat und unabhängige Browser-Frischeprüfung; `/api/smartmeter` bleibt lesend und ruft selbst keine Hardware ab. Unbekannt/Ausfall/Veraltung bleibt ohne Leistungswert, echte Null ist erlaubt. Kein verfügbarer Ladestrom, DTSU666, Ladeautomation, MQTT-Publish oder SQL-/Diagrammverlauf für den Hauszähler. Installationsschritte und Tests ergänzt; Docker-CI und neue visuelle Prüfung noch offen, keine Produktionsabfrage oder Pi-Änderung. Frühere Live-Pi-Übersicht und vom Projektinhaber bestätigter Websitezugriff getrennt festgehalten.
- **10:18** — **Test/Docs: Manuellen Hell-/Dunkelumschalter abschließend geprüft** — Docker-CI 40375388768 für 53ce565 erfolgreich: 37 JS-Tests einschließlich neun Theme-Unitfällen, vier Chromium-Suiten mit 22 Theme-Browserfällen sowie vollständige PHP-/IPC-/MQTT-/HTTP-/Auth-/ACL-/Runtime-Prüfungen. Manuelle Wahl gegen OS-Präferenz, Systemmodus, Navigation/Neuladen, Pageshow-/Storage-Ereignisse und blockierter Speicher geprüft. Desktop-/Mobilbilder mit simulierten Werten in erzwungener Hell-/Dunkelansicht visuell angesehen. AGENTS, Dienst-README und Installationsguide auf bestätigten Stand gebracht; keine neue Pi-Ausführung oder Hardwareprüfung. Vorherige Bestätigung der Live-Pi-Übersicht bleibt davon getrennt, tatsächliche Broker-Authentifizierung weiter ungeklärt. PR-Abschluss vorbereitet, Merge durch Projektinhaber.

## 2026-10-26

- **19:09** — **Test: Storage-Fehlersimulation auf echte HTTP-Dokumente begrenzt** — CI 40374717101 bestätigt Backend-/IPC-/Transport-/HTTP-/MQTT-Prüfungen, 37 JS-Unit-Tests und die drei bestehenden Chromium-Suiten. Neue Themesuite scheitert an ihrem vorab auf about:blank ausgeführten Storage-Setup (opaker Origin), nicht an einem ausgegebenen Theme-Scriptfehler. Simulation nun erst im HTTP(S)-Anwendungsdokument installieren; strenge Prüfung auf JavaScript-/CSP-Fehler beibehalten. Vollständiger neuer Themelauf noch ausstehend; kein Pi-Update ausgeführt.
- **19:01** — **UI: Manueller Farbumschalter zusätzlich zum Systemmodus** — Auf Übersicht und Diagrammen ein natives Feld „Darstellung“ mit System/Hell/Dunkel ergänzt. System bleibt Default und folgt prefers-color-scheme; manuelle Wahl browserlokal unter evse-theme-v1, unabhängig von Messwertpräferenzen. Guarded Storage, Session-Fallback bei Schreibfehler, Pageshow-/Storage-Neuladen und frühes selbst gehostetes Script ohne CSP-Lockerung. PHP ergänzt nur die statische Assetfreigabe, Messwert-/MQTT-/Hardwarelogik unverändert. Unit-/Browser-Regressionen ergänzt, neue CI noch offen. Gleichzeitig bestätigten Pi-Start und Live-Dark-Übersicht des Projektinhabers (Messzeit 18:52:39, Limit 6 A, angeschlossen/nicht ladend) dokumentiert; keine Bestätigung neuer Umschalter-/Diagramm-/Ausfalltests, kein Agent-Deployment.
- **18:32** — **Test/Docs: Theme Nr. 8 in Hell/Dunkel bestätigt** — Docker-CI 40369056814 für ff496f2 vollständig erfolgreich einschließlich PHP-/IPC-/MQTT-/HTTP-/Auth-/ACL-Tests, 28 JS-Tests und drei Chromium-Suiten. Beide Seiten bei 320/390/768/1440 px geprüft; zusätzliche Regressionen für Systemfarbwechsel, 320-px-Screenshots und mindestens 4,5:1 Textkontrast auf ausgewählten Flächen erfolgreich. Desktop-/Mobilbilder in Hell/Dunkel mit simulierten Daten visuell geprüft. Bestehende Seitenstruktur und sämtliche Funktionen erhalten; Referenzbilder nur Theme-Vorlage, keine Übernahme von Demoansicht/-werten. Dokumentation abgeglichen, kein Pi-Deployment/Hardwarezugriff.
- **18:27** — **UI: Theme „Compact / Dense“ nach Entwurf Nr. 8** — Dark-/Light-Paletten mit kühlen Blau-/Grautönen, dezenten Kartenverläufen, feinen Rahmen/Schatten, kompakterer Typografie und dekorativen Inline-SVG-Symbolen umgesetzt. Auf Klarstellung des Projektinhabers die Vorlagen ausschließlich als Theme-Referenz behandelt: bestehende Sidebar, vier Übersichtskarten, IDs, Inhalte, Seitenaufteilung und Navigation unverändert; keine Beispielwerte übernommen. PHP/MQTT/API, JavaScript-Frischelogik, Präferenzen, Diagrammdaten und Hardwaredienste unverändert. Browser-Regressionen um Systemfarbwechsel, Textkontrast und 320-px-Screenshots ergänzt. Theme-CI/visuelle Prüfung noch ausstehend, kein Deployment. Referenzbilder bleiben außerhalb des Repositorys.
- **18:11** — **Test/Docs: PHP-Abschlussprüfung mit committed Lockfile erfolgreich** — Push-CI 40365814190 und PR-CI 40365837026 für 06a3626 vollständig erfolgreich einschließlich Composer-Validierung, Installation aus Sperrdatei und Bytevergleich des Artefakts; sämtliche PHP-/IPC-/Transport-/HTTP-/MQTT-/Auth-/ACL-/JS-/Chromium- und gehärteten Runtime-Prüfungen erneut bestanden. Desktop-/Mobil-Screenshots der vorherigen erfolgreichen PHP-CI mit simulierten Werten geprüft, kein echtes Pi-Deployment. AGENTS und Installations-/Dienst-Dokumentation auf bestätigten Stand gebracht. PR #38 offen; Merge durch Projektinhaber. Smartmeterintegration, Hardwarezugriff und visuelle Neugestaltung bleiben außerhalb dieses Schritts.
- **18:06** — **Test: PHP-Migration vollständig in Docker bestätigt, Abhängigkeiten gesperrt** — CI 40364677345 für 3b40302 erfolgreich: 16 PHP-Zustands-/Config-Fälle, IPC-Suite, 21 isolierte Transportfälle, vier echte MQTT-/HTTP-/Auth-/ACL-Szenarien, 28 unveränderte JS-Tests und drei Chromium-Suiten sowie non-root/readonly Runtime ohne Broker/Python. Generierte Composer-Sperrdatei byteidentisch aus dem CI-Artefakt übernommen; SHA-256 90add76391ec47088f869ffaaf73f8600db839e72f55f5c42c84f87025578df7. Docker-Build verlangt nun das Lockfile und validiert es; CI vergleicht die extrahierte Datei. Unabhängige Prüfung ohne weitere belegte Defekte nach Healthcheck-Portkorrektur. Dokumentation auf bestätigten PHP-Stand aktualisiert, erneuter Build mit committed Lockfile folgt. Linux-amd64, kein Pi-/Hardware-/Produktionsnachweis und keine Smartmeterabfrage.
- **18:00** — **Test: Apache-Logtransport im isolierten HTTP-Test korrigiert** — CI 40364251141 bestätigt erneut PHP-/Apache-Syntax sowie alle Kern-, IPC- und Transportprüfungen. HTTP-Start scheitert an Nodes als Unix-Socket angelegter stderr-Pipe, die Apache über `/proc/self/fd/2` nicht wieder öffnen kann. Der Testserver verwendet nun eine eigene private Logdatei mit begrenzter/redigierter Fehlerausgabe; der unveränderte Runtime-Docker-Smoke prüft die echten Container-Logpipes. Vollständiger Lauf weiterhin ausstehend; keine Produktionsänderung ausgeführt.
- **17:58** — **Test/Fix: PHP-Kern bestätigt, HTTP-Startdiagnose ergänzt** — Erster Docker-CI-Lauf 40363838739 bestätigt PHP-Syntax, 16 Zustands-/Config-Fälle, IPC-Prüfungen und 21 isolierte MQTT-Transportfälle einschließlich SUBACK-Ablehnung und Größen-/Timeoutgrenzen. HTTP-Integration bricht beim Start ab; noch kein vollständiger PHP-Testnachweis. Begrenzte, redigierte Testdiagnose und Apache-Konfigurationsprüfung ergänzt. Unabhängige Codeprüfung weist auf festen Healthcheck-Port hin: nun validierten internen HTTP-Port übernehmen und in der HTTP-Suite prüfen. Kein Deployment oder Hardwarezugriff.
- **17:52** — **Migration/Test/Docs in Arbeit: Websitebackend auf PHP umstellen** — Nur `rasppi/weboverlay` ersetzt Flask/Paho durch PHP 8.4/Apache und einen PHP-CLI-Subscriber mit exakt `php-mqtt/client` 2.3.2; Docker-Builds verwenden `composer.lock`. Bash-Supervision, privater atomarer tmpfs-Snapshot mit begrenztem flock, Workerheartbeat und fail-closed API sowie PHP-/Node-Backendtests vorgesehen/implementiert, Verifikation noch ausstehend. Neue PHP-Docker-CI noch nicht ausgeführt, kein neuer Testerfolg behauptet; bestehende 28 JS-Tests und drei Chromium-Suiten sowie HTML/CSS/JS, Seiten, Diagramme, API/CSP und Haupt-Compose-Dienst bleiben unverändert. Dokumentation/Diagnose auf PHP abgeglichen; ältere Python-CI ausdrücklich historisch. C++-Reader, UART-Brücke, Storage und externe Infrastruktur unverändert; kein Produktions-/Hardwarezugriff und kein echter Pi-Test. Haus-Smartmeterangaben als unbestätigten Kontext für spätere Integration nach der Migration ohne Deployment-IP festgehalten, keine Abfrage oder Stromberechnung implementiert. Keine Modbus-Schreibbefehle, DB-/Historienoberfläche, Home-Assistant-Integration, visuelle Neugestaltung oder Compose-Zusammenführung.
- **17:08** — **Merge/Docs: PR-Konflikte ohne Inhaltsverlust aufgelöst** — Aktuellen main einschließlich der über PR #37 präzisierten Commit-Identität in den Website-/WebApp-Dokumentationsbranch übernommen. Standdaten vereinheitlicht, Changelog chronologisch zusammengeführt und entfallenes Home-Assistant-Modul mit den drei weiterhin geplanten Lademodi konsistent abgeglichen. Logo und vorhandene udev-Ergänzung bleiben erhalten. Keine Laufzeit-, Compose-, Hardware- oder Deploymentänderung; historische Commitidentitäten unverändert. Zusammenführung auf ausdrücklichen Auftrag des Projektinhabers.
- **17:07** — **Docs: Commitnamen auf GitHub-Benutzernamen präzisiert** — Auf ausdrücklichen Wunsch für neue Commits den GitHub-Benutzernamen des Projektinhabers als Autor- und Committername statt Klar-/Kurzname festgelegt. Repositorylokale Einstellung entsprechend korrigiert, vorhandene Commit-E-Mail und globale Konfiguration unverändert. Bestehende Commits nicht umgeschrieben; keine Laufzeitänderung.

## 2026-10-24

- **15:35** — **Docs: Persönliche Commit-Identität verbindlich festgelegt** — Neue Commits einschließlich agentunterstützter Änderungen und Bereinigungen verwenden die persönliche Git-Identität des Projektinhabers statt Projekt-/Agent-Ersatzautoren. Widersprüchliche Anonymisierungsvorgabe in AGENTS entfernt; Autor und Committer vor jedem Commit prüfen, globale Git-Konfiguration unverändert lassen. Repositorylokale Identität auf die bereits verwendeten persönlichen Angaben gesetzt. Bestehende Commitidentitäten und Historie unverändert; keine Laufzeit-, Hardware- oder Deploymentänderung.

## 2026-10-15

- **15:25** — **Docs: Drei spätere Lademodi als Anforderungen ergänzt** — „Laden wenn Solarstrom“, „Laden ohne Solarstrom“ und „Benutzerdefiniert“ in AGENTS, README und Installationsguide als noch nicht implementiert festgehalten. Solar-Messquelle, PV-Überschussregel, Schwellwerte, Ausfallverhalten, benutzerdefinierte Vorgaben und Moduswechsel bleiben zu klären. Keine Ladesteuerung, Bedienfunktion, Compose-/Hardware- oder Deploymentänderung.

## 2026-10-09

- **19:07** — **Docs: Oberflächenplanung aktualisiert** — Eigene Home-Assistant-Integration/Modul aus dem Projektumfang genommen; späteren Websiteumbau und anschließend eine Smartphone-WebApp als noch nicht umgesetzte Ziele mit offenen Details aufgenommen. AGENTS, Projekteinstieg, Dienst-Dokumentation, Installationsguide und Protokollverweise abgeglichen. Bestehende responsive Browseranzeige ist nicht als fertige WebApp zu behandeln. Keine Änderungen an Laufzeitcode, Compose, Hardware, Netzwerk oder laufenden Diensten; Umsetzung erst mit gesondertem Auftrag. Historische Changelog-Einträge bleiben unverändert.

## 2026-10-04

- **23:22** — **Docs: ESP32-Abschlussprüfung und Buildformulierung präzisiert** — Push-/PR-CI 37235712619/37235716130 für 0b1aab7 erneut vollständig erfolgreich. Rein sprachliche Korrektur im Docker-Buildabschnitt des Installationsguides; Laufzeitcode unverändert. PR #35 bleibt offen, Firmware ungeflasht und Hardwaretest ausstehend.
- **23:18** — **Test: ESP32-Docker-Build vollständig bestätigt** — CI 37235418853 für 8f98c41 erfolgreich: 41 portable C++-Fälle und fünf simulierte Firmware-Suiten unter ASAN/UBSAN, kompletter gepinnter Xtensa-/Arduino-Zielcompile, vier konsistente Firmwareartefakte sowie opt-in Flash-CLI-Hilfe ohne USB/Upload. Linux-amd64-Prüfhost, keine Pi-ARM64-/realen NVS-/SPI-/Servo-/Mechanik-/Powerloss-Tests. Unabhängige Codeprüfung ohne weitere belegte Defekte; Kontext/Installationsguide abgeglichen. Neue Firmware bleibt ungeflasht, PR #35 offen und Merge durch Projektinhaber.
- **23:15** — **Fix/Test: ESP32-Adaptertests grün, Newlib-Makrokollision korrigiert** — Docker-CI 37235078249 bestätigt 41 Core-/UART-Fälle plus fünf simulierte Firmware-Suiten unter Sanitizern. Echter Xtensa-Zielcompile deckt Kollision von `LINE_MAX` mit Newlib auf; Konstante eindeutig umbenannt. NVS-Readback-Länge zusätzlich geprüft/getestet, OTA-Initialisierungsartefakt `boot_app0.bin` ergänzt und opt-in Flash-CLI ohne USB/Upload in CI aufgenommen. Abschließender Target-Build folgt; Firmware weiter ungeflasht.
- **23:11** — **Fix/Test: ESP32-Kerntests grün, fehlendes Stubfeld ergänzt** — Erster Docker-CI-Lauf 37234880982 bestätigt alle 41 portablen Sanitizer-Testfälle; Adapter-Testcompile scheitert ausschließlich am fehlenden `label_`-Member des simulierten Serialports. Stub korrigiert, erneuter kompletter Docker-/Target-Build folgt; kein Firmware-/Hardwareerfolg aus dem Teilergebnis abgeleitet.
- **23:06** — **Feat: Autorisierte ESP32-RFID-Sicherung mit persistiertem Startmodus** — UART-Testprototyp durch portable C++-Zustandsmaschine mit 16 lokalen UID-Freigaben, 30-s-/Ein-Karten-Anlernen, Widerruf und RESTORE/LOCKED/UNLOCKED ersetzt. Version-/CRC-geprüfter einzelner Blob in dedizierter NVS-Partition, Normalaktionen erst nach Persistenz, Fehlerfall fordert LOCKED ohne falsche Speicherbestätigung. WUPA-/Abwesenheitsgate und bounded UART mit Timeout/Resynchronisierung; keine gewöhnlichen UID-Logs. Nativer LEDC-Adapter setzt Zielduty vor Pinanbindung; Arduino/MFRC-Toolchain gepinnt. Native Sanitizer-/simulierte Adaptertests, vollständiger Docker-PlatformIO-Build/CI, opt-in USB-Flash-Target sowie Protokoll/Installationsguide/AGENTS ergänzt. CI-Bestätigung ausstehend; neue Firmware ungeflasht, keine Hardware-/Mechanik-/Powerloss-Garantie. Erstupgrade verändert Bootziel/Partitionstabelle; keine Wallbox-, MQTT-, HA-, Overlay-, Pi- oder Zugangsumstellung.
- **20:49** — **Privacy: Entbehrliche Personenangaben in Dokumentation anonymisiert** — Namensnennungen durch Rollen ersetzt, konkrete SSH-Beispielziele in Haupt-/Dienst-README und Installationsguide durch klar markierte Platzhalter ersetzt; Bindungen, Befehlsstruktur, Verantwortlichkeiten und Bestandsnachweise bleiben erhalten. Aktuelle getrackte Textdateien, erreichbare historische Codeblobs sowie Dokument-/Bildmetadaten geprüft; keine Produktionscredentials festgestellt, keine vollständige Geheimnisfreiheit zugesichert. Funktionsrelevanter persönlicher Editor-Compilerpfad, Git-Provenienz/Altstände, öffentliche Repository-/CI-Links und Deploymentinformationen ausdrücklich nicht bereinigt; gesonderte Entscheidung nötig. Keine Hardware-/Laufzeit-/Berechtigungsänderung oder Historienumschreibung. Neue Bereinigungscommits verwenden projektbezogene Autorenfelder, globale Git-Konfiguration unverändert.
- **20:23** — **Fix/Docs: PR #32 mit aktuellem main zusammengeführt** — Dokumentationskonflikte nach Dashboard-Merge in AGENTS/CHANGELOG manuell aufgelöst; vollständige MariaDB-Bestandsaufnahme und neuer UI-Stand bleiben erhalten, Historie chronologisch vereinigt. Bereits vereinbarte spätere Compose-Zielbeschreibung übernommen, ohne Laufzeitumstellung; fehlenden Guide-Inhaltspunkt ergänzt und DB-Login-Diagnose bei fehlender Berechtigung ausdrücklich ausgesetzt. Tests/Produktions-Compose bleiben unverändert; erneute Docker-CI folgt. Kein Force-Push, Merge des PR weiterhin durch den Projektinhaber; Pi/MariaDB/Hardware nicht verändert.
- **20:17** — **Docs: Späteren gemeinsamen Compose-Betrieb festgelegt** — Der Projektinhaber entscheidet sich für mehrere spezialisierte Pi-Projektcontainer mit einer gemeinsamen Compose-Datei und einem Start-/Stop-Befehl, nicht für einen All-in-one-/Verwaltungscontainer. Fachlicher Ladecontroller bleibt von Docker-Orchestrierung getrennt; vorhandener Broker/MariaDB bleiben externe Infrastruktur. Umsetzung ausdrücklich erst später; heutige Compose-Dateien, laufende Dienste und Hardware unverändert. AGENTS/README/Installationsguide als Zielbeschreibung aktualisiert und bestätigten Merge von PR #33 vermerkt; keine Laufzeittests für diese reine Dokumentationsänderung nötig.
- **19:35** — **Test: Dashboard und eigene Diagrammseite abschließend bestätigt** — Docker-CI 37220843434 für 154e7f2 und PR-CI 37221004357 erfolgreich: 21 Python-/MQTT-/HTTP-, 28 JS-Tests sowie drei Chromium-Suiten und gehärteter Runtime-Smoke. Zusätzliche Seitencache-Präferenzsynchronisierung und temporäre Auswahl ohne Speicher abgesichert. Simulierte helle/dunkle Desktop-/Mobilansichten geprüft, AGENTS/Installationsguide abgeglichen; PR #33 erstellt, Merge durch den Projektinhaber. Kein Pi-Deployment/realer Browserempfang und keine Änderung an bestehenden Diensten/MariaDB behauptet.
- **19:27** — **Fix/Test: Dashboard-CI grün, Seitencache-Präferenzen synchronisieren** — CI 37220017350 für 30c1179 bestätigt 21 Python-/MQTT-/HTTP- und 28 JS-Tests plus drei Chromium-Suiten mit beiden Seiten, vier Bildschirmbreiten, hell/dunkel, Tastatur/CSP und blockiertem Speicher. Simulierte Dashboard-/Diagrammbilder geprüft. Unabhängige Codeprüfung fand alte Auswahl bei Browser-Zurück aus dem Seitencache; gespeicherte Auswahl/Zeitraum werden nun neu geladen, ohne lesbaren Speicher bleibt die temporäre Auswahl erhalten. Regressionen ergänzt, abschließende Docker-CI folgt; keine Änderungen an Pi/MariaDB/Hardware.
- **19:18** — **Test: Browserassertion an einklappbare Diagnose angepasst** — Erster Dashboard-CI-Lauf 37219867664 baute und testete Backend/JavaScript erfolgreich; die alte Browserassertion erwartete gerenderten Diagnosetext trotz jetzt geschlossenem Bereich. Test öffnet/schließt die Diagnose explizit und prüft die jederzeit sichtbare Fehlerwarnung separat. Erneuter Docker-/Layoutlauf folgt; kein Pi-Test oder erfolgreicher Gesamtlauf behauptet.
- **19:09** — **Feat: Professionelles Weboverlay mit eigener Diagrammseite** — Responsives Dashboard mit gemeinsamer Navigation, kompakten Übersichtskarten, Phasenmessung und einklappbarer Diagnose; separate `/diagramme` mit vier elektrischen und fünf Diagnosegruppen. Helles/dunkles Farbschema, Tastaturfokus/Skiplink und gemeinsam gespeicherte 16 Anzeigeoptionen. Status, Messzeit, Frische und aktive Fehlerwarnungen bleiben sichtbar. Browser-RAM-Verlauf nur auf Diagrammseite; Seitenwechsel/Seitencache-Rückkehr startet neu. HTTP-, Browser-/Layoutregressionen und reproduzierbare Updateanleitung ergänzt; Docker-CI und visuelle Prüfung stehen noch aus. Kein SQL-/Hardware-/Netzwerkzugriff; Datenbankdeployment bleibt unabhängig pausiert.
- **17:33** — **Docs: Fremd eingerichtete MariaDB und minimale Provisionierungsrechte klargestellt** — Der Projektinhaber hat die vorhandene DB nicht selbst angelegt. Einrichter/berechtigten Betreiber um separates EVSE-Schema und App-Accounts bitten; Root ist kein Pflichtlogin und SSH-/Dockerzugang ersetzt SQL-Rechte nicht. Runtime SELECT/INSERT, separate Migration CREATE/SELECT/INSERT nur im eigenen Schema oder Durchführung durch Betreiber. Keine fremden Credentials auslesen, keine Auth-/Volumeänderung; Pi-Deployment blockiert, isolierte Entwicklung unabhängig möglich.
- **17:27** — **Docs: Fehlenden MariaDB-Adminzugang als Pi-Blocker festgehalten** — Der Projektinhaber hat keinen Adminzugang; EVSE-Provisionierung/Migration bleibt ausgesetzt. Berechtigter bestehender Betreiber kann eigenes Schema/Accounts bereitstellen, ohne Root-Passwort weiterzugeben. Originale geschützte Einrichtung nur lokal prüfen; keine Secret-Ausgaben, weiteren Passwortversuche, neue Produktions-DB oder unaufgeforderte Recovery/Reset. Vorhandenes Datenvolume und Nutzer bleiben unverändert.
- **17:22** — **Test: Konkrete MariaDB-11.8.8-Kompatibilität in Docker bestätigt** — Run 37212624186 für d30f00f bestätigt unabhängig je 32 Unit-/7 SQL/MQTT-Integrationstests und gehärtete Runtime unter 10.11.19, exakt 11.8.8 und 11.8.9. Neue Matrix und bestätigte Container-/Bridge-/Volume-/Binary-Diagnose in AGENTS/Guide abgeglichen. Linux-amd64-Softwaretests sind kein echter Pi-ARM64- oder Adminzugangsnachweis; produktive Datenbank und Volume unverändert, Zugang weiter ungeklärt.
- **17:19** — **Test: MariaDB-Familien grün, exakte Pi-Binary-Version ergänzt** — CI 37212431818 für 52ee052 bestätigt je 32 Unit-/7 Integrationstests und Runtime-Smoke unter 10.11.19 und 11.8.9. Der rollende `11.8`-Tag ist bereits neuer als die bestätigte 11.8.8; deshalb unabhängige exakte 11.8.8-Matrix ergänzt, Lauf folgt. Keinen Familien-/amd64-Test als konkreten Pi-ARM64-Deploymentnachweis ausgeben, vorhandenen Server unverändert belassen.
- **17:14** — **Test/Docs: Bestätigte MariaDB-11.8-Binary und Datenvolume berücksichtigt** — Screenshot meldet 11.8.8-MariaDB-ubu2404 auf aarch64 und lokales RW-Volume nach `/var/lib/mysql`; tatsächlicher SQL-Adminzugang und Backups weiter ungeklärt. Docker-CI/Test-Compose um unabhängige 10.11-/11.8-Matrix ergänzt, Backup-Clientbeispiel an bekannte Version angepasst; Prüfung noch ausstehend. Kein Serverupgrade, Volume-Reset oder Pi-Eingriff; nächste Diagnose bleibt lesender Socket-Login.
- **17:06** — **Docs: MariaDB-Netz und abgewiesenen Adminlogin festgehalten** — Screenshot bestätigt `maria_uno` ausschließlich im Standardnetz `bridge` ohne Alias; `root@localhost`-Login mit Passwort meldet 1045. Keine eindeutige Fehlerursache oder Serverversion ableiten; Mount-Abfrage steht wegen wiederholter Netzwerkabfrage aus. Sichere loginunabhängige Folgediagnose und Grenze gegen Reset/Container-/Volumelöschung dokumentiert. Keine Pi-Änderung ausgeführt.
- **16:58** — **Docs: Vorhandenen Pi-MariaDB-Container identifiziert** — Der Projektinhaber bestätigt per `docker ps` den laufenden `maria_uno` mit `mariadb:lts` und IPv4/IPv6-Hostbindung 3306. Netzwerk, Datenvolume, genaue Serverversion/Accounts/Backup bleiben offen; rein lesende Folgediagnose in Installationsguide/AGENTS ergänzt. Ebenfalls laufende Reader-/Overlay-/Broker-/Grafana-Container nicht mit End-to-End-Readiness gleichgesetzt; `deb-mbpoll` allein beweist keinen aktiven Parallelmaster. Keine Änderungen am Pi oder Serverzugang durchgeführt.
- **16:39** — **Test: MQTT-MariaDB-Grundlage in Docker bestätigt** — CI 37209898185 für 50794db erfolgreich: 32 Unit- und 7 isolierte MariaDB-10.11-/MQTT-Integrationstests plus gehärteter Runtime-Smoke. Schema-/Grant-Grenzen, UTC/null/Parameterbindung, Duplikate/Same-Second/Retained/Restart, DB-Recovery, Commit-Retry und ACK-Delivery-Eigentum abgesichert. README/AGENTS/Installationsguide abgeglichen. Vorhandene Pi-MariaDB wurde nicht verändert; deren Version/Netze/Accounts und echte Aufnahme muss der Projektinhaber noch bestätigen. Browserdiagramme bleiben RAM-basiert, SQL-Abfrage/Anbindung folgt separat.
- **16:36** — **Fix/Test: Speicher-Schemaregression grün; Gap-Zählertyp präzisiert** — CI 37209628892 für 9323f58 erfolgreich, auch registrierte defekte Schemas werden abgelehnt. Queue-Verwerfungen zählen sowohl MQTT-Datensätze als auch Collectorereignisse und heißen deshalb `queue_rejected_records`, nicht fälschlich Zustellungen. Regression/Guide entsprechend präzisiert; abschließende CI folgt.
- **16:29** — **Test/Fix: 39 Speichertests bestanden; registrierte Schemas ebenfalls strikt prüfen** — CI 37209152572 für 2b05c78 bestätigt 32 Unit- und 7 SQL/MQTT-Integrationstests sowie non-root/readonly-Runtime ohne DB. Schema-Validierung auch direkt beim Wiederholen bereits registrierter Migration ergänzt, einschließlich Regression für defekte Unique-/Source-Identitäten. Passwortprompts erhalten führende/folgende Leerzeichen; Guide grenzt unbekannten Host-/Containerbetrieb der bestehenden DB ab. Abschließender Lauf folgt, Pi-Deployment weiterhin offen.
- **16:22** — **Fix/Test: Datenbank-CI erfolgreich, optionale Secretdateien fail-closed** — Run 37208830988 für ab7f656 bestätigt erste isolierte MariaDB-/MQTT-Integration und gehärtete Runtime. Passwortdateien sind jetzt begrenzt eingelesene reguläre Dateien; explizit konfigurierte leere/zu große MQTT-Dateien dürfen nicht auf passwortlosen Zugriff zurückfallen. Zusätzliche Regression und finaler Lauf folgen. Schema-/Unique-/Engine-Prüfung verhindert Übernahme inkompatibler Tabellen; keine Änderungen an vorhandener Pi-Infrastruktur ausgeführt.
- **16:18** — **Fix: Datenbank-Build-Syntax korrigiert** — Docker-CI 37208484310 erkannte eine fehlende schließende Liste der SQL-Sampleparameter; Klammer ergänzt, erneuter Build/Testlauf folgt. Keine Tests oder Pi-Datenübernahme als erfolgreich ausgegeben.
- **16:01** — **Feat: MQTT-Wallbox-Historie für vorhandene MariaDB begonnen** — Separater Subscribe-only-Speicherdienst mit typisiertem Schema, expliziter Migration, getrennten Runtime-Grants/Datei-Secrets, begrenzter RAM-Queue, Commit-Retry und konservativen Gap-/Startupgrenzen. Hash-Deduplizierung erhält geänderte Same-Second-Samples, manuelle ACKs mit Session-/Delivery-Token vermeiden MID-Verwechslung. Isolierte MariaDB/MQTT-Tests, Docker-CI und Installations-/Betriebsdokumentation angelegt; Ausführung/Pi-Konfiguration noch ausstehend. Kein Ersatz bestehender Infrastruktur oder Hardware-/Weboverlay-Live-Anbindung.
- **15:07** — **Test: Diagramme und Anzeigeauswahl vollständig in Docker geprüft** — Run 37204010318 für 70b21d7 bestätigt 21 Python-/MQTT-/HTTP-Tests, 27 JS-Tests und beide Chromium-Browsersuiten. Desktop-/Mobil-Diagramme mit simulierten Daten geprüft; Auswahl, Persistenz, Spalten/Legenden, Ausfalllücken, Same-Second-Unknowns und Einzelpunktmarker abgesichert. Installationsguide/AGENTS abgeglichen; lokale Playwright-MCP-Artefakte ignoriert und nicht übernommen. Echte Pi-Anzeige weiterhin offen.
- **14:57** — **Fix: Einzelpunkte und kleine Diagrammskalen sichtbar erhalten** — Isolierte Messpunkte vor/nach Ausfall werden explizit markiert, statt als unsichtbare SVG-Move-Kommandos verloren zu gehen. Kleine kWh-/A-Skalen nutzen signifikante Stellen; Rohwert-Tooltips bleiben präzise. Regressionen ergänzt. Same-Second-Gap-CI 37203627509 erfolgreich; abschließende Diagramm-CI folgt.
- **14:52** — **Fix/Test: Same-Second-Unknown-Lücken in Diagrammen erhalten** — Codeprüfung zeigte, dass ein unbekannter Boolwert beim Ersetzen innerhalb derselben Sekunden-Zeitmarke verloren gehen konnte. Unterbrechungen werden jetzt pro Kurve bewahrt, inklusive beider Nachbarsegmente; Regression für Anschluss/Laden ergänzt. Erste Diagramm-Docker-CI 37203503188 erfolgreich; erneuter Lauf für diesen Grenzfall folgt.
- **14:45** — **Feat: Weboverlay-Diagramme und wählbare Messwerte ergänzt** — Native SVG-Zeitverläufe und 16 einzelne Anzeigeoptionen, persistierte Browser-Auswahl/Zeitraum (1/5/15 Minuten), lokale begrenzte RAM-Historie ohne DB/Backendänderung. Zeitmarken-Deduplizierung, Ausfall-/Unknown-Lücken, stabile Phasenfarben, unverdeckbarer Status/Fehlerwarnung; Diagnosecodes als Stufen. Docker-/Chromium-Regressionstests und reproduzierbare Update-/Bedienanleitung ergänzt; CI- und Pi-Prüfung noch ausstehend.
- **13:58** — **Test: Erweiterte Weboverlay-Docker-CI erfolgreich** — Run 37200290345 für cf7184f bestätigt 21 Python-/MQTT-/HTTP-Tests, 13 Frontendtests und Chromium-Regressionen für Frische, Timeout/Spätantwort, Visibility/Pageshow, nichtüberlappende Requests und stabile Live-Regionen. Compose-Validierung und gehärtetes Runtime-Image ebenfalls erfolgreich. Keine Tests am Produktionsbroker oder Pi; dessen Browser-/Deploymentprüfung bleibt offen.
- **13:53** — **Test/Fix: Weboverlay geprüft und Browser-Ausfälle abgesichert** — Docker-CI 37199530223 erfolgreich: 19 Python-/MQTT-/HTTP-Tests, 13 Frontendtests, Chromium und gehärtetes Runtime-Image ohne Broker. Desktop-/Mobilansicht mit simulierten Werten geprüft. Unveränderte Live-Region-Texte werden nicht ständig ersetzt; echte Browserverkabelung um Timeout-/Spätantwort-, Visibility-/Pageshow-, Parallelitäts- und Accessibility-Regressionstests erweitert. API prüft UTF-8 strikt; zusätzliche Feld-Whitelist-/Parallel-Leser-Tests und dokumentierte DNS-Shutdown-Grenze. Erweiterter CI-Lauf folgt; Pi-Browserprüfung weiterhin offen.
- **13:39** — **Fix: Weboverlay-CI nach Prototyp-Commit fortgesetzt** — Main-Commit des Projektinhabers 80f2808 übernommen; fehlendes schließendes Anführungszeichen im CSP-Header korrigiert, das den ersten Docker-Build verhinderte. Keine Änderungen am Reader, Broker oder Netzwerk; erneute Docker-/Browserprüfung noch ausstehend.

## 2026-10-03

- **23:11** — **Feat: Lesendes MQTT-Weboverlay und Empfangsnachweis ergänzt** — Eigenständiger Docker-Dienst mit Flask/Gunicorn/Paho, validiertem flüchtigem Snapshot, Frische-/Offline-Prüfung und deutscher Browseranzeige. Kein Hardwarezugriff oder Steuerkanal; Localhost-Bindung/SSH-Tunnel, optionale Passwortdatei und reproduzierbare Schritte im Installationsguide. Die 15 gemeldeten erfolgreichen realen MQTT-Samples von 23:03:18–23:03:46 Wien dokumentiert; kein Langzeitnachweis. Neue isolierte Docker-/Frontendtests und CI ergänzt; Ausführung und Pi-Browserprüfung noch offen.
- **22:57** — **Fix: MQTT-Diagnosen gegen volle Logpipes abgesichert** — Codeprüfung zeigte blockierende stderr-Ausgabe unter dem gemeinsamen Sample-Mutex. Bei aktivem Publisher sind Diagnosen jetzt nichtblockierend/best-effort; Regressionstest prüft Polling und Shutdown mit gefüllter stderr-Pipe. Bekannte DNS-/Shutdown-Fristgrenze im MQTT-Vertrag offengelegt.
- **22:54** — **Test: Erweiterte MQTT-Docker-CI erfolgreich** — Run 37153110560 für Commit 1b6f868 bestätigt alle drei Tests einschließlich Datei-Authentifizierung, abgelehnter Credentials, Reconnect und begrenzter Queue bei fehlenden ACKs; Runtime-Smoke-Test ebenfalls erfolgreich. PR #28 erstellt, Merge durch den Projektinhaber; Empfang am Pi weiterhin offen.
- **22:48** — **Docs/Tests: MQTT-Vertrag und reproduzierbaren Empfangstest ergänzt** — Installationsguide/READMEs mit Netzwerkvoraussetzung, Updates, Topics, Frische/Availability, Subscriber-Test und optionaler Auth-Datei abgeglichen. Erste Docker-CI mit drei Tests und Runtime-Smoke-Test erfolgreich; Integrationstests um Datei-Authentifizierung, Ablehnung und begrenzte Queue bei fehlenden ACKs erweitert. Signalflag/UTC-Zeitformatierung für parallelen Publisher abgesichert; nächste Docker-CI noch ausstehend.
- **22:20** — **Feat: MQTT-Publisher im lesenden Wallbox-Reader ergänzt** — libmosquitto veröffentlicht retained/QoS-1-Samples und Verfügbarkeit mit Last Will, frischen Zuständen, begrenzter Nachrichtenwarteschlange und separatem Reconnect-Worker. Bestehendes evse-mqtt-Netzwerk/Broker wird verwendet; optionale lokale Auth-Konfiguration und isolierte Docker-Broker-/PTY-Tests samt GitHub-Docker-CI ergänzt. Noch kein Pi-Deployment-/Empfangstest; Docker-CI-Ergebnis ausstehend. Keine Wallbox-Schreibbefehle.
- **22:10** — **Docs: Setup und Installation zu einer zentralen Anleitung vereint** — Hardware-/OS-Referenz, Verdrahtung, ESP32-Flashen, UART-Meldungen/Diagnose und RS485-/mbpoll-Hinweise in docs/installation.md übernommen; doppelte Docker-Startabläufe vermieden und docs/setup.md entfernt. README, Pin-/Protokollreferenzen und AGENTS.md aktualisiert; realer Reader bleibt ausschließlich lesend. Keine Programmänderungen.
- **21:58** — **Docs: wiederholbarer Docker-Installationsguide ergänzt** — docs/installation.md dokumentiert Repositorystand, Wallbox-Build/Test/Betrieb, vorhandenen Mosquitto-Broker, evse-mqtt/Alias, bestätigten Publish-Test, UART-Brücke und Aufrufprobleme; bekannte Voraussetzungen und offene Neuinstallations-/MQTT-Schritte klar abgegrenzt. Kurzes Polling mit Timeout-Recovery im Projektkontext festgehalten und fortlaufende Pflege des Guides vorgeschrieben; keine Programm-/Containeränderungen.
- **21:33** — **Docs: erster realer Docker-Wallbox-Read bestätigt** — Der Screenshot des Projektinhabers dokumentiert erfolgreichen FC03-Read des gesamten Blocks mit status=ok und Fehlercode 0. Projektstand aktualisiert, Einmaltests auf nicht-interaktives Compose-Run umgestellt und Shell-Exitcode-Abfrage erläutert. Der Projektinhaber ordnet das vorherige Aufrufproblem Windows zu; genaue Ursache nicht unabhängig untersucht. Dauerbetriebs-/Fehlerfall- und unabhängige Messwertvalidierung bleiben offen. Keine Programmänderungen.
- **19:15** — **Docs: Wallbox-Startanleitung gekürzt** — kompakte Docker-Befehlsfolge in Haupt- und Dienst-README; Dauerbetrieb startet nur nach erfolgreichem Einmal-Test. Ausführliche Dienst-Konfiguration/Tests/Betriebshinweise einklappbar gemacht, Docker-only- und Port-Exklusivitätshinweise beibehalten; AGENTS.md abgeglichen. Keine Programmänderungen.
- **19:09** — **Docs: Haupt-README als deutscher Projekteinstieg überarbeitet** — unbelegte SmartCharge-Featureversprechen durch Projektziele und tatsächlichen Stand ersetzt; Architektur, Docker-only-Schnellstart, UART-Test, Konfiguration, Grenzen, Repositorystruktur und Dokumentationslinks ergänzt. AGENTS.md abgeglichen; keine Laufzeit-/Containeränderungen und keine unbestätigten Hardwaretestergebnisse übernommen.
- **18:59** — **Fix: Pi-Build, Tests und Betrieb strikt Docker-only** — native Installations-/Startanweisungen entfernt, Wallbox-Entrypoint für konsistente Compose-Einstellungen bei Einmal-Test und Dauerbetrieb ergänzt; UART-Testbrücke containerisiert, Docker-Build auf zwei Compilerjobs begrenzt, Docker-Kontextfilter und LF-Regeln für Shellskripte/Dockerfiles ergänzt. Setup, README und AGENTS.md auf keine Projektpakete am Pi-Host umgestellt; MQTT bleibt geplant. Compose-YAML und Entrypoint-Syntax/Parameterweitergabe geprüft; Docker-/Pi-/Hardwaretests weiterhin offen.
- **18:28** — **Fix: Reader-Robustheit nach unabhängiger Prüfung verbessert** — Port-Freigabe/Wiederherstellung auch bei Ausnahmen, unterbrechbare und zeitbegrenzte stdout-Ausgabe sowie konsistente Gerätepfad-Konfiguration in der Docker-Anleitung ergänzt; Tests für Teilantworten, Shutdown während einer Abfrage und blockierte Ausgabe einschließlich Port-Einstellungen erweitert. Builds und beide Tests mit libmodbus 3.1.6 und 3.1.11 erneut erfolgreich; Hardware-/Dockerprüfung weiterhin offen.
- **18:23** — **Feat: rein lesender Pi-Wallbox-Dienst mit libmodbus** — C++17-Reader unter rasppi/wallbox mit konfigurierbarem FC03-Polling, Register-/Bitdekodierung, skalierten Messwerten, JSON-Zeilen, Timeout-/Reconnect-Behandlung und sauberem Shutdown; CMake, Decoder- und simulierte RTU-/CLI-Tests sowie Pi-/Docker-Compose-Anleitung ergänzt. Linux/WSL-Builds mit libmodbus 3.1.6 und 3.1.11 und jeweils beide Tests erfolgreich; Decoder-only-Build ebenfalls geprüft. Docker, Pi und reale Wallbox noch nicht getestet. README und AGENTS.md aktualisiert; keine Schreibbefehle oder MQTT-Anbindung.
- **17:53** — **Docs: Pi-Betrieb und Remote-Zugriff dokumentiert** — WireGuard-/SSH-Zugriff des Projektinhabers, Ausführung auf dem Pi mit lokalen Hardwareanbindungen sowie Remote-Test- und Deploymentgrenzen in AGENTS.md festgehalten; keine Dienste installiert oder Netzwerkänderungen vorgenommen.
- **17:47** — **Docs: neue Registerquelle und libmodbus-Option eingeordnet** — AGENTS.md um v1.11-Register-/Testnotizen, widersprüchliche Start-/Stop- und Timeout-Angaben, Registerbreiten, Ladezustandsdekodierung und FC03/FC04-Abgrenzung ergänzt; libmodbus als noch nicht entschiedene Bibliotheksoption dokumentiert. Die neue Registerdatei selbst blieb unverändert.
- **17:37** — **Docs: konkretisierte Systemziele in AGENTS.md aufgenommen** — zyklische Ladezustandsabfragen, gemeinsamer MQTT-Broker, modularer Docker-Compose-Aufbau, Bedienung/Anzeigen/Automationen für Home Assistant und Weboverlay sowie modulare Wallbox-Befehlseinrichtung als Anforderungen dokumentiert; offene Detailentscheidungen und bestehende UART-/Modbus-Anbindungen abgegrenzt.
- **16:05** — **Docs: AGENTS.md als gepflegter Projektkontext ergänzt** — Ziele, aktueller Implementierungsstand, Architektur, Hardware-/Modbus-Grenzen, offene Aufgaben und Branch-/PR-Arbeitsweise dokumentiert; regelmäßige Aktualisierung und Abgleich mit Code und Dokumentation vorgeschrieben.

## 2026-08-07

- **16:30** — **Docs: setup.md + uart-protocol.md brought to current state** — setup.md §3 (RFID = anti-theft toggle, servo independent of charging, boot 0°), §4 (current firmware description instead of old counter sketch), §5 (UART bridge expected output, boot diagnostics incl. `0x82` = PN512, anti-theft toggle test, troubleshooting); uart-protocol.md: version-line meanings extended with `0x82`, wallbox section wording updated.
- **16:24** — **Fix: servo boots at 0° (released)** — anti-theft lock starts `INACTIVE` (servo 0°) at boot; first RFID tap activates the lock (90°), next tap releases it (0°). Supersedes the 16:19 boot-90° change.
- **16:19** — **Feat: anti-theft lock starts ENGAGED at boot** — servo initializes to 90° (SERVO_LOCK_DEG) and the anti-theft state boots as `ACTIVE` (fail-safe: lock closed on power-up); first RFID tap now unlocks, next tap locks. *(reverted by 16:24)*
- **15:50** — **Docs: pin-connection.md synced to new behavior** — MFRC522 note + servo section now describe the RFID-toggled anti-theft lock (independent of charging) instead of the old charging-coupled behavior.
- **15:42** — **Feat: RFID toggles anti-theft lock (independent of charging)** — card tap now toggles the Diebstahlsicherung (first tap locks, next tap unlocks) instead of the charging state; charging stays Pi-controlled (`CMD:CHARGE:ON/OFF`); `CMD:STATUS` now reports both states; boot diagnostic prints MFRC522 firmware version (0x91/0x92 = OK) to spot wiring problems.
- **15:24** — **Docs: wallbox interface (ABB Terra AC, Modbus RTU)** — charging-station interface decided: Pi acts as Modbus RTU master over USB-RS485 (`/dev/ttyUSBEVSEcontrol`, 57600 8E1, ID 9); new `docs/setup.md` §6 (wiring, Terra Config, `mbpoll` tests, polling-timeout + <6 A pause warnings), `docs/uart-protocol.md` charging-station section updated, `docs/pin-connection.md` note; wallbox datasheet + `mbpoll` cheat sheet + smart meter docs added by the project owner (commits `docwallbox*`, `docmeterschematic`).
- **10:32** — **Feat: anti-theft servo** — model servo (GPIO 13) acts as anti-theft lock: 90° while charging is active, 0° when charging stops; new `EVSE:STATUS:ANTITHEFT:...` messages; ESP32Servo library added (PR #12).

## 2026-08-06

- **19:51** — **Feat: RFID manual override (MFRC522)** — ESP32 reads RFID cards as manual override (tap = toggle charging), reports status to the Pi and accepts Pi commands over UART; new line protocol in `docs/uart-protocol.md`; `rasppi/src/main.py` is now an interactive UART bridge (PR #9).
- **19:38** — Docs: rework `docs/pin-connection.md` (proper markdown table, signal column, GND ↔ GND) and sync wiring section in `docs/setup.md` (PR #7).
- **19:35** — Docs: the project owner created `docs/pin-connection.md` (pin wiring reference).
- **19:33** — Docs: add `docs/setup.md` — full setup guide (Pi preparation, wiring, ESP32 flash, connection test, MQTT) (PR #6).
- **19:29** — Docs: initial `pin-connection` notes.
- **19:24** — Chore: document `pyserial` in `rasppi/requirements.txt` (PR #5).
- **18:29** — **Feat: UART connection test** (PR #4): rewrite `esp32/src/main.cpp` (heartbeat counter + echo via Serial2) and `rasppi/src/main.py` (serial listener + PING every 3 s).
- **17:40–17:51** — Chore: remove `desktop.ini`, add root `.gitignore` (PR #3).
- **~17:30** — **Milestone: UART connection between Pi and ESP32 verified in both directions** (`EVSE_TEST` lines + `ECHO:PING`). Fixes along the way: serial console disabled via raspi-config (login shell off), `python3-serial` installed.
- **14:26–16:00** — Infra: repo cloned to custos server; GitHub access via SSH key (account key) + fine-grained PAT (PR creation via API); branch+PR workflow established.
- **12:07–12:25** — Hardware setup: Raspberry Pi on WiFi ("Leeb"), SSH enabled, keyboard layout set to German (raspi-config).

## 2026-02-02

- **23:31** — Trial reading data ESP32 ↔ Raspi (initial UART attempt).
- **21:46** — Repo repaired, cleanup of initial commits
