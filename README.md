# EVSE-Control

Diplomarbeitsprojekt zur **Steuerung und Überwachung einer Elektrofahrzeug-
Ladestation** mit Raspberry Pi, ESP32 und RFID-basierter Diebstahlsicherung.

Der Pi liest und steuert die ABB Terra AC über einen einzigen RS485-Reader. Die
Website zeigt Messwerte, bedient die Wallbox und kann über ein separates UART-Gateway
das Verriegelungsziel des ESP32-Modellservos setzen. Ein bestätigter Auftrag ist
kein Messwert. Die bisher bestätigten Pi-Lesetests sind keine Freigabe für reale
Schreibtests, Firmware-Flashen oder unbeaufsichtigten Betrieb.

**[Roadmap und offene Abnahmen](ROADMAP.md)** · [Einrichtung](SETUP.md) ·
[Technische Dokumentation](documentation.md)

## Schnellstart für eine bestehende Installation

1. Im bisherigen Checkout auf dem Pi den [Stack-Plan einrichten](SETUP.md#stack):
   bisherige Dienste, Projektnamen, Auth-/History-Overlays und Profile beibehalten.
   Erst `bash bin/stack.sh plan` prüfen, dann `ready yes` in `bin/.env` setzen.
   Der Plan enthält keine Zugangsdaten.
2. **Start:** `bash bin/stack.sh up` aus dem Repository-Hauptverzeichnis.
   **Kontrolle:** `bash bin/stack.sh check`. **Stop:** `bash bin/stack.sh stop`.
   Die einzelnen Compose-Projekte behalten ihre `.env`, Volumes und Portbesitzer;
   Broker und MariaDB laufen separat weiter. Der Stack führt keine Migration aus.
   **Nur bauen, nichts starten:** `bash bin/stack.sh build`. Eine vorhandene
   `bin/.env` bleibt erhalten. Vor dem ersten Start die vorbereitete Auswahl
   mit den tatsächlich genutzten Diensten und Overlays abgleichen.
   Bei einem **Softwareupdate** nach Prüfung des Plans `bash bin/stack.sh build-up`
   statt `up` verwenden, wenn die ausgewählten Images neu gebaut werden sollen.
3. Bei der Standardbindung den [SSH-Tunnel](SETUP.md#browserzugriff-über-vorhandenes-sshwireguard)
   öffnen, dann **http://127.0.0.1:8080/**. Ohne Login: nur im vertrauenswürdigen LAN/VPN betreiben.

Bei einer **Erstinstallation** zuerst [Geräte, Netze und Dienste vorbereiten](SETUP.md).
Bei nach dem Boot fehlendem Archivnetz gibt es eine [optionale systemd-Reparatur](SETUP.md#stack)
für genau den freigegebenen Webcontainer. Sie startet keine Container, ersetzt
kein Backup und prüft keine SQL-Daten. Nach einem Recreate ist eine neue Freigabe nötig.

## Bedienoberfläche

| Seite | Wofür? |
|---|---|
| Übersicht `/` | Ladestatus und Messwerte, Moduswahl und Handbedienung. Die Rückmeldung zum letzten Auftrag ist kein gemessener Ladezustand. Ein Schlossknopf wählt das Gegenziel erst nach frischer Inspektion. `/wallbox` leitet hierher um. |
| Diagramme `/diagramme` | Zeitraum wählen; zuerst Netzleistung Haus, dann die elektrischen Wallbox-Kurven. SQL-Verlauf ist optional. |
| Diagnose `/diagnose` | Nur lesen: zuerst Datenstatus und Frische, dann Wallbox-Rohwerte und Datenprotokoll, danach Zustandsverläufe. Keine Bedienaufträge. |
| Settings `/einstellungen` | Ladeprofile, RFID-Karten, Dienstkonfiguration und Darstellung aufklappen. Jeder Dienst hat seine eigene zunächst geschlossene Liste. Die sichtbare Feldhilfe erscheint beim Hover über **ⓘ**; Screenreader erhalten die Beschreibung am Feld. Beispiele sind keine gespeicherten Werte. |

**Manuell:** Schieben ändert nur den Entwurf. Erst **Übernehmen** oder **Start**
sendet nach Prüfung von Verbindung, Geräte- und Installationsmaximum. **Stop**
braucht kein Strommaximum, aber einen erreichbaren Reader. In der Handbedienung
steht die Diebstahlsicherung mobil unter den Wallbox-Aktionen, auf breiten
Bildschirmen daneben. Aktivieren/Deaktivieren setzt das **Servoziel**; es gibt
keinen Sensor für die mechanische Position. Der mobile Themeschalter sitzt im Kopf.

**Ohne Schalten ausprobieren:** Unter Settings → Ladeprofile lässt sich der
[aktuelle Entwurf simulieren](SETUP.md#ladeprofil-ohne-steuerung-ausprobieren).
Eigene Testwerte oder frische Messungen zeigen das rechnerische Potenzial
auch ohne Fahrzeug. Die Vorschau verändert keinen bereits laufenden Modus.

**PV-Regelung** nutzt die frische Haus-Netzleistung und die erlaubte Bezugsgrenze;
**Benutzerdefiniert** verwendet das konfigurierte Profil, optional Zeitfenster und PV.
[Ladeprofile und technische Voraussetzungen](SETUP.md#optionalen-hintergrundregler-vorbereiten)
zuerst einrichten: **Regeln speichern** ändert nur den Entwurf. Erst die bewusste
Moduswahl auf `/` fordert beim Reader die Aktivierung dieser Version an. Die
Rückmeldung zur Wahl ist nicht der beobachtete Reglerstatus. Nach Readerneustart
oder manuellem Eingriff nicht automatisch wieder anlaufen lassen. Phasenzahl
und Zählereinschluss nicht raten; 32 A sind ausschließlich für die bestätigte
Installation freigegeben, kein allgemeiner Vorgabewert. Ein unklarer Schreibausgang
wird nicht automatisch wiederholt. Der Regler ersetzt keinen elektrischen Schutz.

<details><summary>Historische Implementierungs- und Prüfnachweise (bis PR #72)</summary>

Der Raspberry Pi liest eine ABB Terra AC über Modbus RTU aus. Der ESP32
übernimmt RFID und einen separaten Servo als Modell der Diebstahlsicherung.
Ein optionaler PV-/Zeitregler ist im vorhandenen Reader angebunden und als
Gesamtstand Docker-geprüft; reale Schreib-/Dauerbetriebsabnahme steht aus.
Weboverlay und MQTT-Wallbox-Zustandsspeicherung
für MariaDB sind implementiert. Manuelle Webbedienung ist separat angebunden;
aktueller Gesamt-Prüf-/Freigabestand über [PR#72](https://github.com/MarioL-Tech/EVSE-Control/pull/72) (Grundbefehlsweg PR#65),
reale Schreibabnahme steht aus. Der separat beauftragte ESP32-Gatewaymodus
erweitert die bestehende UART-Brücke um Web-Servoziele/RFID-Verwaltung und
frische Ladezustandsspiegelung. Docker-Vollpfad mit nativen Firmwarekernen und
UART-PTY geprüft; echter Pi-/Firmware-/Servo-/RFID-Hardwaretest bleibt offen.
Neue Firmwarev2 erforderlich, Flashen nur nach gesonderter Freigabe.
Ein eigenes Home-Assistant-Modul wird nicht entwickelt. Die Website soll später
inhaltlich umgebaut werden. Davon separat erhält sie eine **installierbare
Progressive Web App (PWA)** mit optionalem lokalem HTTPS/eigener CA ohne Domain.
Manifest, Installations-/Offlinefunktionen und Proxy implementiert und Docker-
geprüft; Pi-/Handyinstallation noch offen. Spätere Domainanbindung
über konfigurierbaren Namen, kein Backendwechsel.
Die HTTPS-/Handyeinrichtung ist auf Wunsch vorerst zurückgestellt; HTTP im LAN
bleibt nutzbar. Settings enthält keine WebApp-Karte mehr. Die aktuelle
Oberflächenüberarbeitung verlagert Datenstatus nach unten, bietet Kurvenauswahl
direkt am Diagramm und einen gesonderten Haus-Liveverlauf. Neu implementiertes
opt-in ergänzt ein dauerhaftes Haus-SQL-Archiv im bestehenden MariaDB-System,
verbundene belegte Mittelwertlinien und begrenztes SVG-Rendering. Auf Wunsch
vereinfacht: Erfassung und Archivierung direkt im vorhandenen Storagecontainer,
keine eigenen Hauscontainer oder Haus-MQTT-Topics. Freigabehead und neue
Docker-Prüfnachweise: PR #55. Pi-Abnahme offen; explizite additive Aktivierung erforderlich.
Docker-CI 40777926455/40777919496 für 296074c ist erfolgreich; Pi-Prüfung steht
noch aus, aktuellen Freigabestand über PR #52 prüfen. Der Fahrzeuganschluss-Fix
benötigt zusätzlich das aktualisierte Readerimage, keine Datenbankmigration.
Das Websitebackend ist separat
auf PHP 8.4/Apache mit einem PHP-MQTT-Worker umgestellt;
bestehende Wallbox-Anzeigen und Diagramme bleiben erhalten. Separat ergänzt sind
kompakte Theme-/Einstellungszugriffe und die optionale Haus-Smartmeter-Anzeige.

> **Entwicklungsstand:** Manuelle Webbedienung für Start/Stop/Stromlimit ist jetzt
> ohne Login/zusätzlichen Freischalter angebunden, im vertrauenswürdigen LAN/VPN.
> Explizites geprüftes Installationsmaximum nötig; vermutete16A sind kein Nachweis.
> Read-only-Mess-/History-APIs bleiben unabhängig. Echte Schreibtests brauchen nach
> Information der Leitung eine gesonderte Freigabe; Hardwareabnahme noch offen.
> MQTT-Empfang echter Wallboxdaten am Pi ist bestätigt. Das neue lesende
> PHP-Weboverlay ist implementiert und Docker-getestet;
> Pi-Start und Live-Übersicht am 26.10.2026 vom Projektinhaber bestätigt;
> Websitezugriff danach erneut bestätigt. Neue Symbolschalter und Haus-Smartmeter
> sind implementiert und Docker-getestet; deren Pi-Prüfung bleibt offen.
> MariaDB-Speicherdienst auf dem Pi bestätigt: Schema 1 in `energyControl`,
> 207 gespeicherte Wallbox-Samples am 2026-10-27. Kein Langzeit-/Ausfallnachweis.
> Reale Schreib-/Bedienabnahme der implementierten Laderegeln fehlt noch.
> Theme „Compact / Dense“ in Hell/Dunkel umgesetzt; weitergehender Websiteumbau
> bleibt offen. PWA-/HTTPS-Ausbau implementiert und Docker-geprüft, echte Pi-/
> Handyabnahme noch offen; responsive Darstellung allein ist kein PWA-Nachweis.
> ESP32-Whitelist und persistierter Startmodus ersetzen den bisherigen
> UART-Kommunikationstest; neue Firmware noch ungeflasht und hardwareunverifiziert.
> Ein Docker-Einmaltest mit FC03 an der realen Wallbox wurde
> bestätigt; Dauerbetrieb und weitere Hardwarevalidierung stehen noch aus.

</details>

## Projektziele

- Ladezustand durch zyklische Abfragen erkennen („Repeating Request“).
- Laden starten/stoppen und nach verfügbarem Strom sowie Dringlichkeit regeln.
- System- und Ladezustände in einer Datenbank speichern.
- Website mit AN/AUS, verfügbarem Strom,
  Ladestrom, Fahrzeuganschluss und tatsächlichem Ladestatus bereitstellen.
- Manuelle Bedienung und optionale PV-/Zeitregelung über denselben Reader führen.
- Die installierbare Smartphone-PWA auf echten Handys abnehmen (lokale
  HTTPS-CA, Homescreen, Offlineanzeige und Wiederverbindung).
- Übergeordnete Softwarekommunikation über MQTT mit **einem gemeinsamen Broker**.
- Pi-Dienste modular und ausschließlich in Docker betreiben, mit einem
  gemeinsamen Einstieg für die vorhandenen Compose-Projekte.

## Was bereits implementiert ist

| Komponente | Aktueller Umfang |
|---|---|
| ESP32-Firmware | MFRC522-RFID, Servo, UART-Befehle und Zustandsmeldungen |
| Diebstahlsicherungsmodell | Erlaubte RFID-UID toggelt 0°/90°; NVS-Allowlist und Bootpolicy; neuer Erststart verriegelt, Hardwareprüfung offen |
| UART-Brücke | Interaktiver Default; opt-in MQTT-Webgateway im selben Dienst |
| Wallbox-Reader | C++17/libmodbus, zyklische FC03-Abfragen, dekodierte Messwerte als JSON |
| Manuelle Bedienung | Start/Stop/Slider auf der Übersicht; PHP→MQTT→bestehender libmodbus-Portbesitzer, ohne Login; Hardwareabnahme offen |
| Regelung | Optional im Reader; bewusste Aktivierung eines gespeicherten Profils, manuelle Priorität |
| MQTT-Publisher | Retained State und Verfügbarkeit mit libmosquitto; vorhandener Broker wird wiederverwendet |
| Weboverlay | Vier Tabs für Bedienung, Diagramme, Diagnose und Einstellungen; Mess- und Archivzugriff lesend |
| Haus-Smartmeter | Optionaler separater PHP-HTTP-Worker: Wert 7 als Netzleistung mit Vorzeichen und eigenem Datenstatus; Docker-getestet, Pi-Prüfung offen |
| Zustandsspeicherung | MQTT-Collector für vorhandene MariaDB; Schema 1 und gespeicherte Wallbox-Telemetrie am Pi bestätigt |
| Fehlerbehandlung | Timeouts, erneute Verbindung, ungültige Messwerte als `null`, sauberer Shutdown |
| Softwaretests | Decoder-/JSON-Tests und simulierte RTU-Kommunikation einschließlich Fehlerfällen |
| Containerbetrieb | Dockerfiles, Compose-Konfigurationen und Startanleitungen vorhanden |

Die Softwaretests bestanden zuvor unter Linux/WSL mit libmodbus 3.1.6 und
3.1.11. Beim Wallbox-Image-Build werden sie automatisch im Container ausgeführt.
Das ersetzt keinen Test mit der tatsächlichen Wallbox-Firmware.

**Wichtige Abgrenzungen:**

- `CMD:CHARGE:ON/OFF` an den ESP32 ändert aktuell nur seinen gespiegelten
  Ladezustand, nicht den realen Ladevorgang.
- Nur aufgenommene UIDs dürfen den Modellservo toggeln. Erststart mit leerem NVS:
  90°, leere Allowlist, Bootpolicy `RESTORE`. UIDs sind klonbar, kein
  kryptografischer Berechtigungsnachweis; kein mechanischer Positionssensor
  oder zugesicherter Schutz bei Stromausfall. SG90 ist keine zertifizierte
  physische Diebstahlsicherung. Details: [ESP32](esp32/README.md).
- Das ausgelesene Wallbox-Stromlimit ist nicht der im Gebäude verfügbare Strom.
  Die HTTP-Hausmessung zeigt Netzbezug/Einspeisung in W, keinen verfügbaren
  Ladestrom in A. DTSU666-Erfassung und Ladeleistungsberechnung bleiben geplant.

## Architektur

```text
ESP32 (RFID + Servo)
        |
        | UART: 115200 Baud, 8N1
        v
Raspberry Pi — lokale Hardwareanbindung, Dienste in Docker
        |
        +-- USB-RS485 / Modbus RTU --> ABB Terra AC
        |   57600 Baud, 8E1, Slave-ID 9
        |
        +-- DTSU666-Messwerterfassung                    [geplant]
        +-- Haus-Smartmeter HTTP(S) --> Weboverlay      [optional, lesend]
        |
        +-- Wallbox-MQTT --> vorhandener gemeinsamer Message Broker
                              |-- Weboverlay (Telemetrie und Bedienaufträge)
                              +-- Speicherdienst --> vorhandene MariaDB
        +-- ESP32-UART-MQTT-Gateway                    [opt-in; Abnahme offen]

Remote-Zugriff: Rechner --> WireGuard/SSH-Tunnel --> Pi-Weboverlay
```

Der Pi ist Modbus-Master; **Adresse 9 gehört zur Wallbox**. UART bleibt die
direkte ESP32-Pi-Verbindung, ohne WiFi. Der Reader veröffentlicht Modbus-Daten
auf MQTT; die UART-MQTT-Brücke ist opt-in ergänzt. MQTT ersetzt keine Hardwareleitungen.

Der Hintergrundregler läuft im Reader und liest seinen aktivierten Plan über
HTTP vom Weboverlay. Kein zweiter Modbus-Master, kein Verwaltungscontainer und
kein Docker-Socket in der Website.

## Einzelbetrieb: Wallbox lesen (ohne zweiten Portbesitzer)

Beispiel für das Basisprojekt ohne zusätzliche Overlays; beim Bestand die
bisherige Projektauswahl beibehalten. Voraussetzung: Repository, Docker/Compose, Wallbox und das vorbereitete
Netzwerk `evse-mqtt` mit Broker-Alias `mqtt-broker` ([Anleitung](SETUP.md#5-vorhandenen-mqtt-broker-wiederverwenden)).
**Nur Docker verwenden; andere Prozesse am RS485-Port vorher stoppen.**

```bash
cd rasppi/wallbox
docker compose build
docker compose stop wallbox-reader
docker compose run --rm --no-deps -T --interactive=false wallbox-reader --once && docker compose up -d
docker compose logs --tail 20 -f wallbox-reader
```

Standard: `/dev/ttyUSBEVSEcontrol`, 57600 Baud, 8E1, ID 9. Anderer Gerätepfad:
vorher z. B. `export WALLBOX_DEVICE=/dev/ttyUSB0` setzen.
`Ctrl+C` beendet nur die Logansicht; `docker compose down` stoppt den Dienst.
Details: [Wallbox-Anleitung](rasppi/wallbox/README.md).

## Einzelbetrieb: Weboverlay

Nur für ein Basisprojekt ohne Auth-/History-Overlay, bei laufendem Reader
und vorhandenem Broker, aus dem Repository-Verzeichnis:

```bash
cd rasppi/weboverlay
docker compose up -d --build
```

Auf deinem Rechner: `ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:8080:127.0.0.1:8080 'BENUTZER@PI-ADRESSE'`
(`BENUTZER@PI-ADRESSE` durch dein vorhandenes SSH-Ziel oder deinen SSH-Alias ersetzen),
dann **http://127.0.0.1:8080** öffnen.
Pi-Port bleibt standardmäßig lokal gebunden. Für direkten Zugang im vertrauenswürdigen
LAN genügt `WEB_BIND_ADDRESS` in der vorhandenen Website-`.env`; keine zusätzliche
LAN-Compose-Datei und kein Hilfsskript nötig. [LAN-Einrichtung](SETUP.md#direkter-zugriff-im-vertrauenswürdigen-lan).
Keine öffentliche Freigabe: kein Login, HTTP ohne TLS; optional lokales HTTPS.
[Konfiguration und Diagnose](SETUP.md#9-lesendes-weboverlay).
PHP/Composer und Abhängigkeiten werden ausschließlich im Docker-Build verwendet,
nicht auf dem Host installiert. Bestehende Netze/Broker und die getrennten
Compose-Dienste werden nicht ersetzt; die ausdrücklich gewählte LAN-Bindung
betrifft nur den Websiteport. Reader, UART-Brücke und Speichercollector bleiben.

**Übersicht** zeigt aktuelle Werte; **Diagramme** ist eine eigene Seite
(`/diagramme`). Default: bis zu 15 Minuten seit Öffnen der Diagrammseite im RAM;
optional lädt SQL gespeicherte Rohdaten oder explizite Minutenprodukte nach Neuladen nach. Zusätzlich implementiert:
Kalenderarchiv für Stunde, Tag, ISO-Woche,
Monat, Jahr und eigenen Zeitraum bis ein Jahr, mit additiver Speicherverdichtung.
Kurvenauswahl auf Diagramme und Diagnose gilt nur für die jeweilige Darstellung;
Übersichtswerte und aktuelle Diagnose-Rohwerte bleiben unabhängig.
Nur Präferenzen werden lokal gespeichert. Codehead979b148 besteht Web40927845891
und Storage40927845966; neue Minuten-/Retention-Pi-Abnahme offen.

<details><summary>Frühere UI-Stände und Designprüfungen (kein Nachweis für das heutige Layout)</summary>

Das Theme folgt Entwurf Nr. 8 „Compact / Dense“: dunkle Graphitflächen, feine
blau-graue Rahmen, dezente Verläufe/Schatten, cyanfarbene Leistung und gefüllte
mintfarbene Live-Badges. Hell entsprechend neutral-kühl; Design-CI 40499228102
für acce554 erfolgreich, simulierte Desktop-/Mobilansichten geprüft.
Das bestehende Layout bleibt unverändert. **Schiebeschalter links unten** mit
Sonne/Mond wechselt Hell/Dunkel. **Settings mit Zahnrad** steht links unter
„Diagramme“ und öffnet `/einstellungen` mit breiten Konfigurationskarten und
dem Env-Dateieditor (PR#61, Docker-geprüft; Pi-Einrichtung durch Betreiber offen).
Dort stellt „Systemdarstellung verwenden“ die automatische Browserpräferenz wieder her.
Echte Env-Dateibearbeitung ist beauftragt; der Editor erhält validierte
dienstbezogene Felder einschließlich Aufbewahrungsfristen. Admin-Login erst nach
neuer Freigabe; separat ausdrücklich freigegeben ist jetzt der Editor **ohne
Anmeldung im vertrauenswürdigen LAN**. Jeder erreichbare Client kann nach
Einrichtung schreiben, CSRF ist kein Zugriffsschutz. Dedizierte Konfigurations-
verzeichnisse mit privaten Backups/Links statt schreibbarem Repository; Einrichtung
im [Installationsguide](SETUP.md#settings-echte-env-dateibearbeitung-ohne-anmeldung-im-vertrauenswürdigen-lan).
Speichern allein
verändert noch keine laufenden Container. SQL-/Messdatenzugriff bleibt lesend.
Archivlinien zeigen in Monat lokale Tagesmittel, in Jahr lokale ISO-Wochenmittel
aus vorhandenen Summen/Counts, ohne DB-Neuverdichtung. Einzelne NULL-Beobachtungen
löschen bekannte numerische Aggregate nicht; fehlende Intervalle bleiben Lücken.
Neue optionale Minutenmittelaufzeichnung bei weiterhin zwei Sekunden Live und
begrenzte, ausdrücklich konfigurierte EVSE-Bereinigung siehe
[Installationsguide](SETUP.md#minutenaufzeichnung-und-aufbewahrung).
Die Theme-Wahl bleibt browserlokal, ohne Messwerte oder Zugangsdaten.
Die Vorlagen bestimmen nur den Stil, nicht Inhalt oder Anordnung der Website.

Wiederholte Hilfstexte sind reduziert; die reine Infokarte „Leistungsrahmen“
entfällt. „Unter Sollstrom“ bleibt in der Diagnose, alle Messwerte/Frischewarnungen
bleiben erhalten. Schiebeschalter-/Textbereinigungs-CI 40491901055 für 13b8a20
erfolgreich; Desktop-/Mobilbilder mit simulierten Daten geprüft, neuer Pi-Test offen.

</details>

Optional zeigt **Netzleistung Haus** den siebten HTTP-Smartmeterwert:
positiv Netzbezug, negativ Einspeisung. Die private Quelle nur lokal über
`SMARTMETER_URL` konfigurieren; ohne URL bleibt sie deaktiviert.
[Einrichtung und Ausfallverhalten](SETUP.md#haus-smartmeter-optional-einrichten).
Das ist kein verfügbarer Ladestrom in A. Ein dauerhaftes optionales
[Hausarchiv](SETUP.md#haus-netzleistung-dauerhaft-aufzeichnen-separates-house-schema)
ergänzt Stunde/Tag/Woche/Monat/Jahr und bleibt ohne Einrichtung deaktiviert.

## ESP32-UART-Verbindung testen

Die geflashte ESP32-Firmware, UART-Verdrahtung und verfügbare Gerätedatei werden
vorausgesetzt. Aus dem Repository-Hauptverzeichnis auf dem Pi:

```bash
docker compose -f rasppi/compose.yaml run --rm --build uart-bridge
```

Die interaktive Brücke verwendet `/dev/serial0` und nimmt `status`, `on`, `off`
oder rohe UART-Nachrichten entgegen. Nur ein Prozess darf den UART-Port verwenden.
`Ctrl+C` beendet die Brücke. Verdrahtung und erwartete Meldungen stehen im
[Installationsguide](SETUP.md#6-optionale-esp32-uart-testbrücke).
**Vor dem Firmwareupgrade:** Erststart wechselt von früher 0° auf 90°;
Flashen und sicheren Bewegungsraum vor Ort koordinieren. Aufnahme/Bootpolicy
über vertrauenswürdigen Pi-UART; für die webbasierte RFID-Verwaltung ist das
[Gateway mit Firmware v2](SETUP.md#opt-in-webgateway-für-diebstahlsicherung-und-rfid) erforderlich.

## Repositorystruktur

```text
esp32/                   PlatformIO-Firmware: RFID, Servo, UART
bin/stack.sh             Gemeinsamer Betreiber-Einstieg
rasppi/src/              Interaktive UART-Brücke / optionales ESP32-Gateway
rasppi/compose.yaml      Docker-Start des gewählten UART-Modus
rasppi/wallbox/          libmodbus-Reader, Bedienung und optionaler Regler
rasppi/storage/          MQTT-Collector, Hausarchiv, Migrationen und Verdichtung
rasppi/weboverlay/       Weboberfläche, PHP-APIs, Tests, Docker Compose
tests/stack/             Gemeinsamer Betrieb, Neustart- und Konfigurationsprüfungen
ROADMAP.md               Meilensteine und noch offene Abnahmen
SETUP.md                 Einrichtung, Docker-Betrieb und Wiederinbetriebnahme
documentation.md         Technische Verträge und Prüfnachweise
docs/                    Checkliste, Pinbelegung, Protokolle und Hardwarehandbücher
AGENTS.md                Gepflegter Projektkontext und Entwicklungsregeln
CHANGELOG.md             Änderungsverlauf
```

## Dokumentation und nächste Schritte

- [Installation, Hardware und Wiederinbetriebnahme](SETUP.md)
- [Technische Dokumentation](documentation.md) und [Aufgabencheckliste](docs/aufgaben-checkliste.md)
- [Pinbelegung](docs/pin-connection.md)
- [ESP32-Pi-UART-Protokoll](docs/uart-protocol.md)
- [ESP32-Firmware, Persistenz und Prüfgrenzen](esp32/README.md)
- [MQTT-Topics, Payloads und Verfügbarkeit](docs/mqtt-protocol.md)
- [Wallbox-Dienst und Docker-Betrieb](rasppi/wallbox/README.md)
- [Weboverlay](rasppi/weboverlay/README.md)
- [MQTT-MariaDB-Speicherung](rasppi/storage/README.md)
- [Wallbox-Handbücher und Registerreferenzen](docs/wallbox/)
- [DTSU666-Handbuch](docs/smartmeter/)
- [Projektkontext für Agents](AGENTS.md) und [Changelog](CHANGELOG.md)

Die [Roadmap](ROADMAP.md) trennt Softwarestand, Standortprüfung und Hardwareabnahme.
Die [manuelle Bedienung](documentation.md#phase-1-pruefmatrix) ist hardwarefrei
geprüft, nicht an der realen Wallbox abgenommen. Für den
Wiederanlauf mit beiden Archiven bleibt der Datenbankzugriff zu klären. Die
dokumentierte [Übergangslösung beim Datenbankzugriff](documentation.md#history-api)
ersetzt kein Konto mit minimalen Leserechten.

**Sicherheit:** Widersprüchliche Register-/Steuernotizen nicht ungeprüft
übernehmen. Manuelle Steuerbefehle laufen über denselben Portbesitzer; `--once`
bleibt read-only. Keine öffentliche Bedienfreigabe ohne Login. Arbeiten an
Netzspannung und der Zählerinstallation gehören in die Hände qualifizierter
Fachkräfte; keine SSH-/WireGuard-/Netzwerkänderungen für die Tests erforderlich.
