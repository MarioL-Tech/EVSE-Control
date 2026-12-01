# EVSE-Control – Aufgabencheckliste

## Überarbeiteter Originalprompt (wortgetreu)

```text
In dieser Aufgabenstellung gilt es für dich soweit als möglich selbstständig zu arbeiten. Es sollten soweit als möglich keine Rückfragen gestellt werden.
Sollten wichtige Rückfragen bestehen, darfst du fragen, aber sollte es nicht dringlich sein, dann verschiebe die Frage bis zum Schluss.
Bei Rückfragen alle Fragen gesammelt stellen. Es sollen PRs erstellt werden, aber du sollst nicht darauf warten, dass diese reviewt werden. Reviewt wird sobald deine Aufgabenstellungen fertig sind.
Es soll zum Schluss nur 1 PR zur Review bereitstehen, der alles beinhält. Sollte es vor beginn noch Fragen geben, dürfen diese noch gestellt werden, danach nur noch sehr wichtige Fragen,
die nicht weiters warten können. Teste soviele Funktionen wie möglich, ohne die reale Hardware, sodass der reale Test so gut wie möglich ausfällt.
Kreiere soviele Subagents, wie du brauchst, bzw. so viele, sodass am effizientesten und schnellsten gearbeitet wird. Hierbei sollen Modelle herangezogen werden, die fuer die Aufgabenstellung deiner Meinung nach am effektivsten sind
WICHTIG: Die Aufgabenstellung darf bei Compaction des Kontexts NICHT verloren gehen!! Nutze bei den Commits den Username, der mittels des SSH keys zur Verfügung steht.
Falls Fehler auftreten, sollen diese instantan behoben werden.
Aufgabenstellungen:
- Problembehebung der Diagramme bei Neustart der Hardware. (bekanntes Problem)
- Unnötigen Text auf der Website entfernen.
- Entfernen von Informationen wie "Abrufsalter"

- Startseite (Übersicht-Tab):
  + Fertigstellen der Steuerelemente auf der Startseite. Diese sollen auch bereits freigegeben sein!
  + Fertigstellung der Regelungselemente auf der Startseite (aktuell nicht auswählbar).
  + Fertigstellung des Regelungssystems. Prüfen der Logik, Design und Anwendung
  + Vereinfachung der Steuerelemente
  + Auftragsdetails und Grenzen entfernen
  + Ändern des Steuerelements der Diebstahlsicherung: Nur 1 Knopf zum Umschalten (Schloss-Symbol) + entfernen von "ESP32 nicht verfügbar / veraltet"

- Überarbeiten des Settingstabs:
  + Übersichtlichkeit anpassen (aktuell unübersichtlich)
  + hinzufügen eines Informationfeldes (i-symbol). Beim Hovern über das I-Symbol soll in wenigen Worten erklärt werden, was genau diese Einstellung bewirkt. Das i-Symbol soll ein kleins i in einem Kreis sein!
    Die Informationen des i-Symbols soll nur angezeigt werden, wenn man über das i-Symbol hovert.
  + Hinzufügen von grau hinterlegten Texten bei Einstellungsfelder als Beispieltext, der verschwindet, sobald Text eingefügt wurde.ext eingefügt wurde.
  + Verbesserung des Feedbacks nach eingabe oder tippen eines Feldes, um dynamischere Steuerung zu erhalten.
  + Vereinfachung des Settingstabs
  + Freigeben der .env Variablen
  + Toggle Lists erstellen aus den einzelnen Überkategorien der Settings.
  + Dienstkonfigurationen sollen jeweils einzelne Bulletlists der Setting sein, nicht gesammelt in einem Dropdown-Menü auswählbar sein. Diese sollen alle aufgelistet sein, aber zugeklappt.
  + Redesign des Schiebereglers (+Animation)

- Diagramm-Tab:
  + Verbessern der Auswahl der Verlaufsauswahl (Tag/Woche/Monat/...). Redesign!
  + Entfernen des Fensters "Aktuelle Wallbox-Messdaten". Diagnosedaten sollen nur im Tab Diagnose vorhanden sein!
  + Entfernen der Anzahl der angezeigten Messwerte
  + Entfernen von "Aktueller HTTP-Abruf  unabhängig vom gewählten Verlauf", "Aktuelle Netzaustauschleistung"

- Ändern, sodass nur noch 1 Docker-Container zum Starten und Stoppen benötigt wird. (Wie zuvor besprochen))
- Optimieren der Mobile-Website. Optimieren der Diagramme in der Mobile-Website!
- Diagnose-Felder in einen eigenen Diagnose-Tab verschieben. Der Diagnose-Tab soll über dem Settingstab liegen.
- Alle Felder sollen freigegeben sein.
- Diebstahlsicherung-Design ändern. Redesign!
- Redesign der Website, sodass diese dynamischer aussieht. Gerne kreatives Design gesehen! Professionelles Design! WICHTIG!
  Auch gerne Animationen hinzufügen, wie zum Beispiel eine Animation beim Laden des E-Autos. Bei klicken von knöpfen passende, subtile Animationen für dynamischere Nutzung.
  kreative Animation und Redesign!
- Nach Redesign begutachten von Dark- und White-Mode. Bei Grafikfehler, die Fehler beheben.
- Optimieren und vereinfachen des gesamten Codes. (Stelle zuerst sicher, dass der vorherige Code wiederherstellbar ist, falls Probleme auftreten!)

- Zum Schluss erneuten Test des GESAMTEN Codes und doppeltes Prüfen des Weboverlays und graphischer Oberfläche + Überprüfen der Logik des Codes!
```

## Arbeitsstand und Abnahmeregeln

**Status:** Mit „prüfe die ckeck liste und fang dann an“ gestartet. Originalauftrag mit den 28 Paketen abgeglichen. Die [vorherige Checkliste](https://github.com/MarioL-Tech/EVSE-Control/blob/430504693b6a56c716d005e17d1478c22b80e439/docs/aufgaben-checkliste.md) ist historisch; ihre Haken und Tests zählen nicht als Abnahme des neuen Auftrags.

**G4-Nacharbeit:** Der unabhängige Prüfer auf `f4aa118` fand noch technische
Einrichtungsschritte direkt zwischen Moduswahl und Ladestrom auf der Übersicht.
Erster Korrekturstand `d02c5eb`: Readertexte gekürzt; 6/6 Unitfälle und beide
Kaltstartphasen inklusive Gastabschaltung bestanden. Der zweite Sichtprüfer
fand in der separaten Rückmeldung des Profilabrufs noch Einrichtungstexte.
In v36 sind auch diese entfernt. Konkrete Sperrgründe, passende Settings-Links
und die Unterscheidung zwischen keiner und ungewisser Aktivierung bleiben.
Der aktualisierte Standalone-/Dashboard-Browsertest prüft auch deaktivierte
und nicht verfügbare Profile, Verlinkung und ausbleibende Schreibaufträge.
Betroffene Paketabnahmen, beide Sichtprüfungen und G4 werden erneuert.
Bis dahin kein Gesamt-PR.

**Vorherige Abnahmerunde:** `e1da064` korrigiert die simulierte Offline-Antwort
des Hauszählers (gezielter PHP→JS-Nachweis: Lesefehler → Offline). Der erweiterte
Browser→Reader→PTY-Test mit Quellenverlust, manuellem Vorrang und neun exakten
Schreibframes bestand auf `e1da064` in beiden Webjobs; B2/B3 sind unabhängig
abgenommen. PWA v34 und
GUI-Provenienz: Router, statische Dateien und GUI-Fixture in den beiden
16-Zellen-Läufen aus `git archive 0a3b257`, identisch zu `e1da064`.
PHP-Pfadreview und Gegenproben: [Optimierungsprüfung](optimierungspruefung.md).
Gehosteter Web-Prüflauf: [46561004699](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46561004699).
Einzelne Zwischenergebnisse unten sind keine vorweggenommene Gesamtfreigabe.

Die beiden gehosteten Screenshot-ZIPs (Artefakte `15445809653` und
`15446986842`) wurden heruntergeladen und gegen ihren GitHub-SHA256 geprüft.
Jedes Manifest nennt den vollständigen SHA von `e1da064` und 16 verschiedene
bestandene Zellen. Alle 108 bzw. 124 referenzierten PNGs sind enthalten.
Das separat geprüfte Startplan-Artefakt `15446456164` enthält genau eine
`bin/.env` mit Modus 0600, bytegleich zum Git-Beispiel; SHA256 des TAR:
`cddd0b0293325536796d6888f2cc785730b2629b5eb9c73126e12ebf0287ee18`.

Der lokale Kaltstart wurde auf `e1da064` in einer frischen persistenten
Gastkopie mit vollendetem Webimage-Build wiederholt. Beide Phasen bestätigen
die historischen SQL-Werte und beide gerichteten SVG-Kurven; neue Boot-ID,
dieselben Web-/DB-Container, kein manueller Netzwerk-Connect. Nach dem
erfolgreichen Verify hatte die äußere Aufräumhülle einen Here-Doc-Fehler;
der Rückgabewert dieser Hülle ist kein sauberer Gesamtexit. Die beiden
Phasenbelege sind getrennt erhalten; nur der eigene, identitätsgeprüfte Gast
wurde anschließend in einem separaten erfolgreichen Aufräumschritt ausgeschaltet.
Kein Pi-/Spannungsausfalltest.

Erste Arbeitsrunde auf `feat/web-und-betrieb-neu`: separate Bearbeiter für die Kaltstartfixture (A2), den manuellen Entwurf (B1), das Schloss (B4), die Settings-Oberfläche (C1–C3) sowie das gemeinsame Design (E1/E2). Integration, Webrouter, Compose-/Workflow-Dateien und Seitenbereinigung (D2/D3) beim Hauptagenten. Vor der Übernahme die Änderungen prüfen; noch keine Produktabnahme.

**Zwischenstand, erste hardwarefreie Prüfrunde (kein Paketabschluss):**

| Paket | Tatsächlich geprüft | Für den Haken fehlt insbesondere |
| --- | --- | --- |
| A2 | Browser an PHP und echter Wegwerf-MariaDB: Am 02.06.2024 liefern zwei benachbarte Intervalle 1729/2201 W (Wallbox) sowie −251/−401 W (Haus). Beide SVG-Linien waren verbunden. Keine gemockten Archivantworten. | Die neue Prüfung vor und nach vollständigem Gast-Kaltstart im selben Ablauf ausführen; isolierter Browsererfolg allein genügt nicht. |
| B1/B4 | Manuelle Vorlage als Entwurf, Abrundung auf ganze Ampere, Priorität einer Nutzereingabe; bestehende Control-Browsersuite mit synthetischen Aufträgen bestanden. Ein Schlossknopf statt zwei; explizite Zielrichtung nur bei frischer, bekannter Inspektion. | Integrierter Nachweis mit realen Softwarediensten, Fehlerfällen und separater Abnahme. Keine mechanische Bestätigung. |
| C1–C3/C5 | Vier geschlossene Dienstlisten; Formular beim ausgewählten Dienst, getrennte Entwürfe. Der Settings-Browsertest prüfte Wechsel, Hover-Hilfe, Validierung und Konflikte. Konkret identifiziert: `/einstellungen#theme-toggle` (Theme-Schiebeschalter). | Überkategorien, vollständige Feld-/Beispielmatrix, verzögerte Dienstantworten, Schaltergestaltung sowie separate Abnahme. |
| D/E/F1 | Docker: 213 JS-Tests bestanden. Neuer Browsertest prüfte Desktop/Mobil, exklusive Diagnosekarte, entfernte Texte und beide Grundfarben nach Reload. Zwei Zwischenbilder der Übersicht angesehen, keine finale Sichtprüfung. | Gesamte UI einschließlich PWA, Negativfällen und alten Browser-Suiten am integrierten Stand prüfen. Zwei unabhängige Abschlussdurchgänge bleiben offen. |

Prüfumgebung: isolierter Docker-Daemon im lokalen KVM-Testgast, vorhandene Testimages mit eingebundenen aktuellen UI-Dateien. Kein vollständiger Neubau aller Images und keine gehostete CI für diesen Zwischenstand. Nächste Schritte: A1/A2-Kaltstart, übrige Browser-Suiten gegen die geänderten Seiten, C4-Feldmatrix und Geräte-/Reglerpfade. Keine alten CI-Ergebnisse übernommen.

**Zweite Prüfrunde auf Produktstand `24f8cea`, nachgeführte Tests:** Übersicht-/Frische-, Charts-, History-, Smartmeter-, HOUSE-History-, ESP32-, Modus-, Layout- und Theme-Browser im Wegwerfgast bestanden. Theme: 37 Fälle. Layout: 320 bis 2560 px, inklusive Tastaturfokus nach simuliertem Stop. Beim HOUSE-Jahreswechsel wird jetzt die sichtbare Kurve statt einer nicht mehr angezeigten Samplezahl auf eine verspätete Antwort geprüft. Keine Freigabe für echte Schreibvorgänge.

- Beide GUI-Fixtureprofile: je 16 Seiten-/Theme-/Gerätezellen und 68 Bilder. Eigene Stichprobe: helle mobile Übersicht (Schlossziel unbekannt, ein Knopf, Haus beim ersten Bild noch „Warten“); dunkles Desktop-Stundenarchiv mit Hauskurve und allen vier Wallboxdiagrammen. Zwei vollständige unabhängige Sichtprüfungen stehen aus.
- C4: [Feldmatrix](settings-feldmatrix.md) gegen realen PHP-Katalog und Compose-Quellen geprüft, dabei unter anderem die falsche ursprüngliche Einstufung des editierbaren DB-Netznamens korrigiert. 94 Dienst-/Variablenpaare geprüft; vier synthetische Speicherungen separat zurückgelesen und in den aufgelösten Compose-Modellen nachgewiesen. Kein Neustart, keine privaten Konfigurationsdateien. Noch keine Paketabnahme. Unabhängiger Paketprüfer auf `30fb070`: C4 **Nacharbeit** (jede bearbeitbare Variable von der Eingabe bis ins Modell prüfen).
- A2-Vorlauf meldete erfolgreiche `prepare`/`verify` auf `24f8cea`, aber der unabhängige Prüfer konnte die zwei Browser-Sentinels nicht anhand erhaltener Ausgaben bestätigen. A2 bleibt offen; neuer Lauf mit getrennten Belegen.
- A4: Paketierungsprobe im Wegwerf-Docker liefert reproduzierbar `evse-plan.tar` mit genau einer editierbaren `bin/.env` (0600, keine Startfreigabe). Abweichende synthetische Bestandsdatei weder ins Paket gelesen noch beim Auspacken mit `-k` ersetzt. Kein Hochladen bzw. gehosteter Artefaktnachweis in dieser Runde.

**Dritte Prüfrunde (noch kein Gesamtnachweis):**

- **A2:** Erneuter eigener vollständiger Lauf auf privaten persistenten Kopien zweier Gastdisks. `prepare` und `verify` aus `73fb70b`, in beiden Phasen identischer Browserprüfer (LF-SHA256 `bf96d6eede8c3ef5929e3ebc1e6b469891aa391895bcc0745edfdf1fe3847ca2`). Nach bestätigter Netztrennung Gast wirklich ausgeschaltet; neuer QEMU-Prozess mit denselben Disks, kein manueller Unitstart. Zwei getrennte Prozessabschlüsse mit Exit 0. Vorher **und** nachher: `wallbox=M317.34,73.44L318.84,34.52; house=M647.07,156.67L650.54,226.97`; Datenreadback 1729/2201 W und −251/−401 W. Der Verify-Sentinel bestätigt neue Boot-ID, gleiche Container-IDs und Unit-Reparatur. Keine Aussage über die reale Neustartursache. Kein unabhängiger Haken auf Basis dieses neuen Laufs.
- **C4:** Auf dem UI-/PHP-Stand von `73fb70b` alle 71 bearbeitbaren Env-Felder über die echte Settingsseite im isolierten Chromium ausgefüllt (9 UART, 15 Wallbox, 22 Storage, 25 Web). Vier echte HTTP-Speicherungen ohne Mocks; Reload und Revision, Secretredaktion und für jeden Schlüssel der Sollwert im effektiven Compose-Modell aus derselben Datei geprüft. Bisherige Vier-Felder-Stichprobe damit erweitert. Kein Deployment/Hardwareeffekt; nicht-env-bezogene Settings und unabhängige Abnahme separat.
- **F1:** Unveränderte Frischetickfolge auf Diagrammseite (Live→Stale inkl. Warnungswechsel): vorher 227 unnötige DOM-Abfragen nach dem ersten Rendern; nach Routenprüfung 0 bei weiterhin 101 Chart-/Loaderaufrufen. 24 Frontend-Fälle und Desktop-/Mobil-Seitenzuordnung im Test-Docker bestanden. Kein CPU-Benchmark, kein Nachweis auf dem Pi. Der Kaltstartbeleg davor betrifft noch nicht diese Renderingoptimierung.

- Die Checkliste und der Originalprompt in dieser Datei sind nach jedem Kontextwechsel erneut zu lesen. Arbeitsstand, offene Blocker, Zuständigkeiten und Nachweise hier festhalten, nicht in `AGENTS.md` oder nur im Chat. Fehler beim Auftreten bearbeiten; unabhängige Pakete weiterlaufen lassen. Rückfragen bündeln und nicht dringende Fragen bis zum Schluss zurückstellen.
- **Vor jedem Haken:** Der umsetzende Agent liefert Code-/Teststand und Nachweise pro Paket. Ein separater, nicht an der Umsetzung des Pakets beteiligter Subagent gleicht anschließend Originalanforderung, tatsächlichen Code sowie Tests oder Bilder ab. Er meldet **bestanden**, **Nacharbeit** oder **blockiert** mit Begründung. Erst nach „bestanden“ abhaken und Prüfer, Commit, Prüfumfang und Nachweise am Punkt vermerken. Keine Selbstabnahme; ohne unabhängiges Ergebnis bleibt der Haken offen.
- Bei Befund oder Änderungen an geprüftem Verhalten betroffene Haken wieder öffnen, Fehler beheben, Tests wiederholen und unabhängig erneut prüfen. Blockierte Punkte mit Ursache, bisherigem Nachweis und fehlender Voraussetzung offen halten; keinen Abschluss melden, solange ein Auftragskriterium offen ist. Bekannte Grenzen und nicht ausgeführte Prüfungen nennen. Den Gesamtcheck nach allen Arbeits- und Testpaketen erneut separat durchführen.
- [Arbeits- und Freigabegrenzen](../AGENTS.md) gelten weiter: Docker/CI statt Host-Projekttests; Simulatoren und synthetische Daten statt Hardware. Kein Pi-/Produktionszugriff, kein realer Wallbox-Schreibauftrag, kein ESP-Flash und kein Deployment ohne gesonderte Freigabe. „Freigegeben“ meint eine tatsächlich nutzbare Funktion bei erfüllten technischen Voraussetzungen, **keinen** Bypass von Schutzgrenzen oder Offenlegen privater Daten. Exportierte Konfigurationen und Artefakte dürfen keine Secrets oder echten RFID-UIDs enthalten.

## Arbeitspakete

**Vierte Prüfrunde:** Vier native aufklappbare Settings-Kategorien, Zeitbeispiele
ohne Startwerte, Keyboard/Touch/Maus und Themewechsel mit/ohne Übergang im
Docker-Browser geprüft. C4: Zusätzlich zu allen 71 editierbaren Dienstfeldern
wurden auf dem echten PHP-Stand `e0651e2` die Profilfelder gespeichert und per
GET zurückgelesen; der Themewechsel blieb browserlokal, kein Steuer-POST.
Für diesen lokalen Lauf wurden PHP/HTML/JS aus dem Checkout auf die bereits
vorhandenen Laufzeitabhängigkeiten gelegt; kein neuer Online-Dependencybuild.
Der Schlossknopf verlangt nach einem Auftrag eine neue GET-Inspektion; beide
Richtungen und der gesperrte Zwischenzustand mit simuliertem Gateway geprüft.
F1: Alter/Zeitstempel des Hausabrufs werden intern weiter geprüft, aber nicht mehr
für nicht vorhandene Anzeigefelder formatiert (19 Unitfälle und Browserlauf).
A1/A3/A4: unabhängige Prüfung meldet weiterhin offenen Bestands-/Einrichtungslauf.
B3: getrennte Mode-Browser- und Reader-Tests belegen allein noch keinen
Browser→Regler→PTY-Durchlauf. Keine Haken für diese offenen Punkte.

### P – Ausgangspunkt

- [x] **P01 · Ausgangscode und Wiederherstellung.** `main`/`origin/main` nach Fast-forward-Pull auf `d16c158`. Sicherungsbranch `backup/vor-neuauftrag-d16c158` und separater sauberer, detached Worktree vor Produktänderungen angelegt. Unabhängiger P01-Prüfer: PASS; gleicher Commit und Tree `f269f23cf4f0190924019911cd3066d91e3e87d9` in beiden Checkouts. Repository-Key über GitHub-Begrüßung und Git-Namen lokal abgeglichen; vor jedem Commit erneut prüfen.

### A – Archive und Docker-Betrieb

- [x] **A1 · Neustartfehler reproduzieren und beheben (Boot, DB-Netz, Archiv-API).** Fehlenden Archivanschluss, verspätete DB-Bereitschaft und echten Docker-/VM-Kaltstart isoliert prüfen. Korrektur samt normalem Start- und Einrichtungspfad liefern; ein optionaler Helfer ohne belegte Einrichtung ist kein betriebsbereiter Fix. Keine Neuinitialisierung, Datenänderung oder Seiteneffekte an Broker/DB. Ursprünglichen Pi-Befund, simulierte Ursache und gegebenenfalls offene reale Abnahme auseinanderhalten. **AR32-Prüfer: bestanden auf `f2d8cbd`.** Unveränderte Stack-Prüfung 46553881771, installierte Unit im Wegwerfgast und nachgewiesene Archivwiederkehr. Die tatsächliche Neustartursache am Pi ist nicht belegt.
- [x] **A2 · Kaltstart bis zur sichtbaren Kurve nachweisen.** Bekannte Wallbox- und Hausdaten vor dem Ausfall in echten Test-SQL-Archiven bereitstellen und nach Neustart/Netz- oder DB-Ausfall wiederfinden. Im Browser beide Kalenderarchive mit einem historischen Zeitraum öffnen und Inhalt der gerenderten Kurven gegen die vorherigen Werte prüfen. Liveness, Livewerte, erfolgreich leeres und nicht erreichbares Archiv unterscheiden. Ein `200` der Kurzzeit-API allein genügt nicht. Baut auf A1 auf; auf dem integrierten Diagrammstand aus D1 nachtesten. **Unabhängige Belegprüfung A2 (Prüfer A2-Zeuge), bestanden auf `20e4e6d`:** Skript-Gates, LF-Prüferhash und getrennte Prepare-/Verify-Ausgaben geprüft. Beide historischen SQL-Wertpaare und zwei gerichtete verbundene SVG-Segmente vor und nach ausgeschaltetem Gast, neue Boot-ID und dieselben Web-/DB-IDs nach Unit-Reparatur. Keine Aussage über die reale Pi-Ursache; bei Änderungen am Archivpfad neu prüfen.
- [x] **A3 · Gemeinsamer Docker-Einstieg.** Gemäß bisheriger Absprache **ein Docker-/Compose-Einstieg** mit je einem Aufruf für Start und Stop, keine getrennten manuellen Aufrufe pro Dienst. Die Dienste bleiben intern getrennt; kein Monolith und kein privilegierter Verwaltungscontainer. Den bisherigen Wrapper nicht ungeprüft als erfüllt zählen. Im Docker-Bestandstest belegte Projekte, Auth-/History-Overlays, Profile, getrennte Portbesitzer und Volumes erhalten; externer Broker/MariaDB bleiben beim Stop unberührt. Installations- und Bedienbefehle dokumentieren. **AR32-Prüfer: bestanden auf `f2d8cbd`.** Stack-Quellen gegen `9267a97` abgeglichen; Bestandslauf, separate Projekte, externe Dienste und Archive im Job 142323919306 geprüft.
- [x] **A4 · Bisherige Zusatzanforderung: reiner Build und vorbereitete `bin/.env`.** Ein Befehl für den reinen Build aller erforderlichen Laufzeitimages, ohne Projektdienste zu starten, zu stoppen oder neu zu erstellen. Einen tatsächlich vorhandenen, editierbaren, geheimnisfreien `bin/.env`-Plan als Teil der Übergabe vorbereiten; eine Beispielvorlage oder erstmalige Erzeugung beim Start allein genügt nicht. Bestehende Pläne nie überschreiben; keine Standort- oder Overlay-Auswahl raten. Frischen Checkout und Bestandsinstallation mit synthetischen Plänen testen. **AR32-Prüfer: bestanden auf `f2d8cbd`.** Frischer und bestehender Aufbau in Stack-Job 142323919306, deterministisches Ein-Datei-Archiv und Schutz bestehender Pläne. Gehostetes Artefakt `evse-startplan` über die API bestätigt.

### B – Übersicht, Bedienung und Regler

- [x] **B1 · Manuelle Steuerung fertig, einfacher und freigegeben.** Ladestrom, Übernehmen, Start und Stop auf der Übersicht bei gültiger Verbindung und passenden Voraussetzungen bedienbar machen; keine zusätzliche pauschale Sperre. Gespeicherte manuelle Vorlage als Entwurf nutzbar machen, ohne beim Laden oder Verschieben zu senden. HTTP→MQTT→Reader→PTY mit Erfolgs-, Fehler- und unklarem Ausgang, ohne blindes Wiederholen. Stop bleibt unabhängig von Modus, ESP32 und Installationsmaximum, braucht aber eine frische Bedienverbindung. **Unabhängiger BE33-Prüfer: bestanden auf `1f50a06`.** Chromium übernimmt die gespeicherte 9,5-A-Vorlage als 9-A-Entwurf. Zwei gehostete Läufe (142333755428/142333756089) prüfen bewusste Aufträge über PHP/MQTT und den echten Reader bis zur PTY-Station; acht Frames insgesamt in fester Reihenfolge. Geräteablehnung und Stop mit verlorenem Echo, kein erneutes Senden beim Reload.
- [ ] **B2 · Regelmodi tatsächlich auswählbar.** Manuell, PV und Benutzerdefiniert auf der Übersicht mit vollständiger synthetischer Einrichtung auswählbar und vom Reader nachvollziehbar übernommen. Fehlende Voraussetzungen kurz und konkret anzeigen; Speichern, Reload und Reconnect aktivieren nichts. Gewählt, angefordert und aktiv nicht gleichsetzen. Erfolg, unvollständiges Profil und Ausfall jeweils im Browser prüfen. **Unabhängige Paketabnahme auf `e1da064`: bestanden.** Reale Übersicht meldet die fehlende PV-Netzbezugsgrenze ohne Aktivierung. Erst Entwurf in Settings speichern, dann bewusst Custom/PV wählen und die vom Reader zurückgemeldeten Limits prüfen. Beide Browser-/PTY-Schritte in [46561004699](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46561004699) erfolgreich. Nach G4-Befund für die geänderten Reglertexte, Shell v35 und betroffenen Tests erneut zu bestätigen. **V35-Nachabnahme: bestanden auf `d02c5eb`.** Unabhängig geprüft: Textdelta, keine Änderung der Guards, Einrichtung in der Installationsanleitung. Modus-Unitprüfung 6/6, Standalone- und Dashboard-Chromiumlauf; fünf Readerzustände bei 320/1440 px, Linkziele, Sperren, kein Überlauf oder POST. Frühere PTY-Belege getrennt vom neuen Texttest. Profil-API-Meldungen in Shell v36 nochmals gekürzt; gezielte Prüfung erneut offen.
- [x] **B3 · Regler vollständig: Logik, Design und Anwendung.** Policy, Aktivierung und Reader-Integration prüfen und konkrete Lücken beheben. PV-Budget, Phasenzahl/Zählereinschluss, Geräte-/Installationslimits, Zeitfenster (inkl. Wiener Zeitumstellung), Verzögerungen, Ausfall, Timeout, manuelle Priorität und Schutz-Stop in realistischer Simulation prüfen. Regelstatus aus B2 mit dem tatsächlich ausgeführten Pfad vergleichen, nicht nur UI-/API-Status. Keine Standortwerte raten und keinen produktiven Modus aktivieren. **Unabhängige Paketabnahme auf `e1da064`: bestanden.** Beide Webrunner: neun exakte PTY-Schreibframes, 10/8-A-Sollwerte, beobachteter HOUSE-Ausfall, Schutz-Stop, separater manueller Stop, Vorrang bei Wiederkehr, Geräteablehnung und verlorenes Echo ohne Retry. Budget, Limits, konkurrierende Aktionen, Verzögerungen und Wiener 23-/25-Stunden-Tage zusätzlich durch [Reader-Matrix](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46561004642) geprüft. Keine simulierte Browser-Zeitumstellung und keine Hardwareabnahme.
- [x] **B4 · Diebstahlsicherung als eigener Umschaltknopf.** Auf der Startseite genau **ein** Schloss-Symbol als Schaltfläche für beide Zielrichtungen. Text „ESP32 nicht verfügbar / veraltet“ entfernen. Zustand, ausstehender Auftrag und Nichtverfügbarkeit weiterhin knapp und zugänglich unterscheidbar; bei unbekanntem Zustand keine Zielrichtung raten. Frische, Sperren, beide Richtungen, Timeout/kein Retry und unabhängig nutzbare Wallbox-Bedienung prüfen. Kein ACK als mechanische Bestätigung, keine Änderung an RFID-Datenschutz oder Portbesitz. **Paketprüfer UI31, bestanden auf `9267a97`:** Beide Zielrichtungen, kein Raten und keine erneute Freigabe mit der Inspektion vor dem POST im ESP-Browser geprüft.

### C – Settings

- [x] **C1 · Struktur, Toggle-Listen und Dienstgruppen.** Oberkategorien als übersichtliche aufklappbare Listen neu gliedern. Jede Dienstkonfiguration als eigener Listenpunkt im Settings-Tab, alle Dienstnamen gleichzeitig sichtbar und beim Erstaufruf zugeklappt; kein gemeinsames Dienst-Dropdown. Gleichzeitige Entwürfe sauber pro Dienst halten. Startzustand, Öffnen und Mobilbedienung prüfen. **G333-Prüfer: bestanden auf `1f50a06`.** Vier gleichzeitig sichtbare, einzeln geschlossene Dienste und getrennte Entwürfe. Mobile Bedienung durch tatsächliches Tap auf die Überkategorie und Browser-/Sichtbelege geprüft.
- [x] **C2 · Kreis-i und Beispiele.** An den Einstellungen kurze, feldspezifische Hilfe am kleinen eingekreisten `i`; der sichtbare Hilfetext erscheint **nur beim Hover auf diesem Symbol**, nicht bei Hover über das Eingabefeld, Tippen, Tastaturfokus oder Antippen. Zugängliche Feldbeschreibung für assistive Technik erhalten. Graue echte Beispiele bei geeigneten Eingabefeldern (auch Uhrzeiten prüfen), die bei Eingabe verschwinden; keine vorgetäuschten Defaults oder Secrets. Hover, Verlassen, Fokus, Touch und Eingabe testen. **Paketprüfer UI31, bestanden auf `9267a97`:** Rund-i bei Maus-Hover; Fokus, Touch, beschriebene Felder und verschwindende Zeit-/Zahlbeispiele gegen die Browserfälle geprüft.
- [x] **C3 · Eingabefeedback und vereinfachter Speichervorgang.** Änderungen und Validierungsfehler unmittelbar am richtigen Feld anzeigen; gültige Korrektur entfernt den Fehler. Ungespeichert, gespeichert, Konflikt und unklarer Ausgang klar unterscheiden. Leere/ungültige Werte, Rückgängig und unabhängige Entwürfe pro Dienst testen. Speichern aktiviert weder Regler noch neue Laufzeit-`.env`. **Paketprüfer UI31, bestanden auf `9267a97`:** Validierung, Dienstentwürfe, Konflikt und ungewisser Speicherausgang im Browser sowie echter PHP-Rundlauf geprüft.
- [x] **C4 · `.env`-Variablen und Felder freigeben.** Alle Settings-Felder und verwendeten Projekt-`.env`-Variablen in einer Feldmatrix als **bearbeitbar** oder **begründet geschützt** erfassen; jedes unberechtigt gesperrte Feld freigeben. Bei jedem bearbeitbaren `.env`-Feld mit synthetischen Werten Eingabe, Speichern, Neuladen und Übernahme ins wirksame Compose-Modell prüfen; übrige Settings-Felder bis zu ihrem jeweiligen Speicher-/Anwendungsziel prüfen. Secrets nur über geschützte Pfade behandeln, niemals ausgeben. Keine Rohvariablen, Pfad-/Containerfreigaben oder Produktionsänderungen. Unabhängiger C4-Prüfer: **bestanden auf `9267a97`**. Redigierte 71-Feld-/Profil-/Theme-Laufausgabe mit Matrix und Stack-Job [142323919306](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46553881771/job/142323919306) verglichen; separater RFID-Schritt im Webjob 142323918610 bis zu nativen Firmwarekernen, kein NVS-/Hardwarebeleg.
- [x] **C5 · Schieberegler neu gestalten und animieren.** Den unter Settings beauftragten Schieberegler vor der Umsetzung im UI inventarisieren und das konkrete Element mit Ansicht/ID hier benennen; anschließend sichtbar neu gestalten. Den Ladestrom-Slider auf der Übersicht mit B1 abstimmen; eine Änderung nur dort erfüllt C5 nicht. In Hell/Dunkel mit Tastatur, Maus und Touch probieren; Animation bei reduzierter Bewegung abschalten. Schieben oder Themewechsel darf keinen Hardwareauftrag auslösen. **Paketprüfer UI31, bestanden auf `9267a97`:** Settings-Element `#theme-toggle`: Bewegung/Reduced Motion und Bedienarten gegen 37 Themefälle und beide Settings-Vollbilder geprüft.

### D – Diagramme, Diagnose und Texte

- [x] **D1 · Verlaufsauswahl und mobile Charts.** Zeitraumwahl sichtbar neu gestalten (Live, Tag, Woche, Monat und übrige unterstützte Zeiträume). Auf kleinen Displays Auswahl, Bereichswechsel, Achsen und Einheiten lesbar und bedienbar halten. Wallbox- und Hauskurve, Live/Archiv, leere Daten, Lücken und gespeicherte Anzeigepräferenzen testen; keine erfundenen Daten. **Unabhängige D1-Abnahme: bestanden auf `e1da064`.** Fünf Browser-Suiten zu Perioden, Achsen/Einheiten, Lücken, getrennten Archiven und Präferenzen gegen den Auftrag geprüft; befüllte, leere und gestörte Ansichten tatsächlich auf Mobil/Desktop angesehen. Bilder aus `0a3b257` (gleiche UI und GUI-Fixture). Beide Jobs von [46556782491](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46556782491) erfolgreich auf dem früheren `1f50a06`, kein gehosteter Nachweis allein für den Endstand.
- [x] **D2 · Diagnose an genau einer Stelle.** Unabhängiger D2/C4-Paketprüfer: **bestanden** auf `30fb070`, Seiten und Navigationsreihenfolge gegen `layout-browser.cjs`, `browser.cjs` und protokollierten Dockerlauf einschließlich Mobilansichten geprüft (kein neuer Lauf durch den Prüfer). Nur im eigenen lesenden Diagnose-Tab Diagnosefelder zeigen; im Menü direkt vor Settings, auch in DOM-/Tastaturreihenfolge und mobil. Das Fenster „Aktuelle Wallbox-Messdaten“ im Diagramm-Tab entfernen und andere doppelte Diagnosefelder außerhalb von Diagnose beseitigen. Notwendige manuelle Auftragsresultate oder Warnungen nicht als Rohdiagnose wiederholen; Übersichtsmesswerte bleiben. Navigation und tatsächlichen Seiteninhalt prüfen.
- [ ] **D3 · Text und Zusatzanzeigen entfernen.** Websiteweit unnötige Texte und „Abrufsalter“/„Abrufalter“ aus der Anzeige entfernen, nicht die interne Frischeprüfung. „Auftragsdetails und Grenzen“ auf der Übersicht ganz entfernen, nicht nur einklappen; notwendige Guards und knappe Rückmeldung bleiben. Im Diagramm-Tab Messwertanzahl sowie „Aktueller HTTP-Abruf  unabhängig vom gewählten Verlauf“ und „Aktuelle Netzaustauschleistung“ in allen Zuständen ausblenden bzw. aus dem UI entfernen, inklusive dynamisch erzeugter Varianten. Die Textentfernungen in echten Browserzuständen prüfen. **G333-Prüfer: bestanden auf `1f50a06`.** Gegen sichtbare Texte der beiden GUI-Durchgänge und Seiten-/Smartmeter-/Control-Assertions geprüft; Frischeprüfung und notwendige Auftragsrückmeldung erhalten. Die Änderung am Archivzeitraum machte eine erneute Prüfung erforderlich. **V34-Zweitprüfer: bestanden für die Nacharbeit auf `0a3b257`, kein UI-Diff zu `e1da064`.** Alle 16 zweiten Zellbögen und Originalansichten geprüft: kein sichtbares Messwertalter und kein `#age`, Messzeit und Restgültigkeit bleiben. Zum bewusst gestörten Pass 2 die erfolgreiche Zeitraumdarstellung am befüllten Pass-1-Original gesondert gegengeprüft. Nach G4-Befund für die geänderten Reglertexte, Shell v35 und betroffenen Tests erneut zu bestätigen.

### E – Gestaltung, Mobil und Grafikabnahme

- [x] **E1 · Sichtbares Profi-Redesign für alle vier Tabs.** Zusammenhängendes neues Layout, Typografie, Hierarchie, Farben und Komponenten für Übersicht, Diagramme, Diagnose und Settings entwickeln; Diebstahlsicherung aus B4 gestalterisch integrieren. Vorher/Nachher in Hell/Dunkel visuell vergleichen; keine rein kosmetische Umbenennung. Frischen und wiederkehrenden Browser beim Neuladen prüfen: keine falsche Palette, keine Überlagerung durch alte Assets und keine störenden Layout- oder Farbsprünge zwischen Lade- und Endzustand. **Unabhängiger CMP33-Prüfer: bestanden auf `db28ea0`.** Vier gepaarte Tafeln aus bewahrter Vorher-Basis `d16c158` und Produktstand `f2d8cbd`, beide Geräteklassen und Themes geöffnet. Archiveinzelbefund bei D1/E3 separat nachverfolgt.
- [x] **E2 · Kreative, subtile Animationen.** Ladeanimation am tatsächlichen, frischen Ladezustand ausrichten; aus/offline/unbekannt bleibt eindeutig. Passende kleine Klickrückmeldungen und Schalteranimationen ohne Layoutsprung, ohne falsches Erfolgsfeedback und mit `prefers-reduced-motion` prüfen. **Unabhängiger CMP33-Prüfer: bestanden auf `db28ea0`.** Aktive Bewegungsframes und Browserassertions abgeglichen: Ladeanimation an frisches Laden gebunden, offline und bei reduzierter Bewegung aus; separate Interaktionsprüfungen. Kein Mechanik-/Hardwarebeleg.
- [ ] **E3 · Mobile Gesamtseite und Darstellung in Dark-/White-Mode.** Alle Tabs auf engem Viewport und am Desktop in beiden Modi nach dem Redesign ansehen. Fokus, Touchflächen, Kontrast, Überläufe, abgeschnittene Inhalte, Überlagerungen und Ladezustände prüfen. Grafikfehler beheben und betroffene Ansichten erneut prüfen. Diese Gestaltungsprüfung ersetzt nicht die zwei unabhängigen Schlussdurchgänge. **V34-Grafikprüfung: bestanden auf `0a3b257`, UI identisch zu `e1da064`.** Alle vier Tabs in beiden Themes auf Desktop/Mobil angesehen. Geometrie, Kontrast, Fokus, Touch und Bewegung zusätzlich im Chromium geprüft: Layoutsuite bei 320/390/768/1440/1920/2560 px, 37 Themefälle. Nach G4-Befund für die geänderten Reglertexte, Shell v35 und betroffenen Tests erneut zu bestätigen.

### F – Gesamten Code optimieren und vereinfachen (erst nach P01)

- [ ] **F1 · Weboverlay, Rendering, PHP und PWA.** Quellbereiche vollständig sichten, unnötige Arbeit/Doppelungen beheben und mit konkretem Vorher/Nachher (z. B. Requests, Renderdurchläufe, Layoutsprünge) prüfen. Funktions- und Offlinegrenzen erhalten; alte Shell-Assets/PWA-Aktualisierung mitprüfen. **Unabhängige Paketabnahme auf `e1da064`: bestanden.** PHP-Pfadreview, Router-Includes, Clock-Gegenprobe, Renderingmessung sowie wartenden Altclient und Shellbytes geprüft. Die Schritte für Trusted HTTPS/PWA, Offline- und API-Grenzen bestanden in beiden Webjobs (142348157400/142348157974). Aussage zur definierten Tickfolge, kein Pi-Leistungsbenchmark. Nach G4-Befund für die geänderten Reglertexte, Shell v35 und betroffenen Tests erneut zu bestätigen.
- [x] **F2 · Reader und Speicherpipeline.** Zwei getrennte Reviews: Reader außerhalb der Reglerarbeit und Storage/SQL. Verbesserungen mit belegtem Nutzen umsetzen oder je Bereich anhand des Codes begründen, warum kein Eingriff sinnvoll ist. Vergleich und Regressionstests für Telemetrie, Persistenz, Datenintegrität, Fristen und keine ungewollten Schreib- oder Archivänderungen liefern. Unabhängiger Komponentenprüfer RG31: **bestanden auf `9267a97`**. Gegen [Quellprüfung](optimierungspruefung.md) und tatsächliche Reader-/Storage-Regressionsläufe 46553881799/46553881765 geprüft. Keine geänderte Produktlogik.
- [ ] **F3 · UART, Firmware und Infrastruktur.** Getrennte Reviews von UART/Gateway, ESP32/Firmware sowie Docker/CI/Testcode. Nachvollziehbare Vereinfachungen und deren Tests oder begründete Nichtänderung je Bereich; kein Umbau allein für die Zahl geänderter Zeilen. Keine Abschwächung von Assertions; Artefakte ohne Upload bauen. Unabhängiger Komponentenprüfer RG31: **bestanden auf `9267a97`**. Getrennte Gateway-/Firmware-/Infrastrukturpfade und zusätzliche Stack-Assertion abgeglichen; UART 46553881694, Firmware 46553881681. Kein Flash. Wegen geändertem CI-Auslöser und neuem Browser-/PTY-Harness nach diesem Verdict zur gezielten Nachprüfung erneut offen. **Erneute unabhängige F3-Paketabnahme auf `e1da064`: bestanden.** Änderungen seit `9267a97` am CI-Auslöser und Browser-/PTY-/PWA-Harness gegengeprüft, keine bestätigte Abschwächung. UART: begrenztes RPC/PTY, Broker und Shutdown. Firmware: Sanitizer, Targetcompile, CI-Artefaktextraktion und Flash-CLI ohne Geräte-Upload. Gehostete Prüfläufe 46561004628 und 46561004487 erfolgreich. Nach G4-Befund für die geänderten Reglertexte, Shell v35 und betroffenen Tests erneut zu bestätigen.

### G – Integrierte Schlussabnahme und Übergabe

- [ ] **G1 · Gesamten Code hardwarefrei erneut testen.** Integrierten Commit in der vollständigen Docker-/GitHub-Matrix laufen lassen: Stack/Kaltstart, Web/PHP/JS/Browser/SQL/PWA, Storage mit den unterstützten MariaDB-Versionen, Reader samt Regler/WriteCore und Sanitizern, UART sowie native Firmware/ESP32-Build ohne Flash. Testpfade mit realen isolierten Broker-/SQL-Diensten und PTYs nutzen. Abweichungen beheben und die betroffenen Nachweise am finalen Stand erneuern. **Unabhängige Gesamttestabnahme auf `e1da064`: bestanden.** Alle 13 vollständigen Jobs erfolgreich: [Web](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46561004699) (2), [Reader](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46561004642) (4), [Storage](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46561004545) (3), [Stack](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46561004547) (2), [UART](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46561004628) und [ESP32](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46561004487). Kaltstart mit beiden SQL-Kurven und denselben Web-/DB-IDs; separater erfolgreicher Gast-Shutdown nach Fehler der äußeren Aufräumhülle, siehe oben. Hardwarefrei. Nach G4-Befund für die geänderten Reglertexte, Shell v35 und betroffenen Tests erneut zu bestätigen.
- [ ] **G2 · Weboverlay/GUI, Durchgang 1.** Separater Prüfer begutachtet den integrierten Stand tatsächlich im Browser bzw. an vollständigen Screenshots: alle vier Tabs, Desktop/Mobil, Hell/Dunkel, normaler Datenfluss, Bedienung und Animationen. Nicht nur das Vorhandensein der Bilder prüfen. **G2-Prüfer: bestanden für `f2d8cbd`, UI unverändert auf `1f50a06`.** 16 Pass-1-Zellbögen und Originalbilder zu Skiplink, Reload, befülltem Archiv und laufender Ladeanimation tatsächlich angesehen. Sechs zeitlich getrennte Schatten-/Bildhashes je Übersichtszelle; keine auffälligen Überläufe. Browser mit simulierten APIs, kein Hardwarebeleg. Die Änderung am Archivzeitraum machte eine erneute Prüfung erforderlich. **V34-Pass 1 und unabhängige Belegprüfung: bestanden auf `0a3b257` (gleiche UI wie `e1da064`).** 16 Zellbögen, 16 Live-Originale und vier befüllte Archivansichten angesehen. Kein offener Grafikbefund nach Abgleich mit den ergänzenden Laufzeit-, Touch- und Kontrasttests und sechs zeitlich getrennten Bewegungsframes pro Übersichtszelle. Nach G4-Befund für die geänderten Reglertexte, Shell v35 und betroffenen Tests erneut zu bestätigen.
- [ ] **G3 · Weboverlay/GUI, Durchgang 2.** Zweiter, vom ersten Durchgang unabhängiger Prüfer prüft dieselbe Matrix gesondert, mit Schwerpunkt auf Reload, Darstellungsfehlern, Hover/Touch/Fokus, Ausfall/Offline und Rückmeldung. Grafikfehler beheben und beide betroffenen Durchgänge erneuern. Beide Sichtprüfer sind von den überprüften UI-Änderungen unabhängig; die Prüfberichte vor dem Abhaken abgleichen. **Zweiter Sichtprüfer auf `f2d8cbd`, unabhängiger Abgleich G333 auf `1f50a06`: bestanden.** 16 Pass-2-Zellbögen und Originalbilder zu Touch, Hover, Fokus, Fehler und Bewegung; Reload und Rückkehr zum Normalfluss in allen Zellen. Mit G2 abgeglichen, keine offenen Grafikfehler in diesen synthetischen Ansichten. Die Änderung am Archivzeitraum machte eine erneute Prüfung erforderlich. **V34-Pass 2: bestanden auf `0a3b257`, UI unverändert auf `e1da064`.** Zweiter, vom ersten Durchgang unabhängiger Prüfer sah alle 16 Bögen und gezielte Originale für Fehler, Reload, Hover/Touch/Fokus, Rückkehr und Bewegung. Mit dem ersten Sichtbericht abgeglichen: kein offener Grafikfehler. Synthetische Daten, keine Geräteabnahme. Nach G4-Befund für die geänderten Reglertexte, Shell v35 und betroffenen Tests erneut zu bestätigen.
- [ ] **G4 · Finaler unabhängiger Abgleich von Auftrag und Logik.** Erst nach allen bestätigten Haken bis G3 einen neuen, nicht an der Umsetzung beteiligten Subagent einsetzen. Jede Zeile des Originalprompts und die fortgeltenden Zusatzanforderungen gegen den finalen Code und die Nachweise abgleichen. Regler-, Steuerungs-, Settings-, Archiv- und Neustartlogik gesondert auf Fehler prüfen. Nicht erfüllte Punkte wieder öffnen, reparieren, testen und G4 wiederholen. Offene reale Hardwareabnahmen als solche benennen; kein „fertig“ durch bloße Haken oder grüne CI.
- [ ] **G5 · Genau einen Gesamt-PR übergeben.** Nach G4 alle Änderungen in einem einzigen nicht als Draft markierten PR zur Review zusammenführen. Falls Teil-PRs nur für CI nötig waren, bleibt keiner davon zur Review offen. Finalen Stand, Prüfnachweise und getrennte Hardwaregrenzen dokumentieren. Nicht auf eine menschliche Review warten und nicht selbst mergen oder deployen. Abhaken erst nach separater Verifikation von PR, Inhalt und Prüfstand.

## Parallelisierung und Dateiverantwortung

| Parallel möglich | Zuständigkeit und Übergabe |
| --- | --- |
| A1/A2 und A3/A4 | Boot-/Archivpfad sowie unabhängige Kaltstartfixture getrennt vom Stack-Einstieg. Ein Owner koordiniert Compose und `bin/stack.sh`; A2 verwendet dessen vereinbarten Ablauf. |
| B1, B2, B3, B4 | Je ein Owner für Manual-Client, Mode-Client/API, Reader-Regler und ESP-/Schloss-Client. Gemeinsames Übersichts-Markup integriert nur ein Owner; B1/B2/B3 sprechen Entwurf, Modusstatus und Events vorher ab. |
| C1–C5 | Settings-Markup/Formulardisposition, Feldhilfe, Validierung, `.env`-Backend und Slider-/Schalterkomponente separat. Je ein Integrationsowner für `env-settings.js` und gemeinsame Settings-Dateien; sichtbare Gruppen und getrennte Entwürfe gemeinsam testen. |
| D1–D3 und E1–E3 | Kalender/Renderer und Diagnose separat; Text-Inventar, Mobile-Review und visuelle Entwicklung parallel. Owner pro HTML-Seite und für die gemeinsamen Styles; E2 koordiniert Zustandsanzeige mit B2/B4. PWA-Shell und gemeinsame Browserfixtures je einem Owner geben. |
| F1–F3 | Nach P01 sofort lesend parallel starten; Änderungen an schon vergebenen Dateien an deren Owner übergeben. Je nach Umfang Reader/Storage sowie UART/Firmware/Infra weiter aufteilen. |
| G1–G3 | Auf dem integrierten Stand parallel ausführen; G4 erst nach allen Abnahmen, G5 erst nach G4. |

Der Hauptagent wählt Zahl und Modell der Subagents nach Aufwand und Fachgebiet. Übergaben enthalten Paket-ID, Dateibereich, Abhängigkeiten, Tests und Befund. Für den gemeinsamen Webrouter (`rasppi/weboverlay/public/index.php`), jedes Compose-Overlay und jede Workflow-Datei (`.github/workflows/`) vorab genau einen Schreib-Owner benennen: Änderungen anderer Pakete gehen an diesen Owner. Keine parallelen Schreibzugriffe auf dieselbe Datei; unabhängige Prüfungen pro fertigem Paket laufen sofort und gebündelt nur dann, wenn ihr gemeinsamer Integrationsstand es erfordert.
