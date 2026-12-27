# Installation, Hardware und Wiederinbetriebnahme

Diese Anleitung dokumentiert den **aktuellen, nachvollziehbaren Ablauf** für
EVSE-Control. Neue Einrichtungsschritte werden hier ergänzt, sobald sie umgesetzt
werden. Die Betriebsschritte setzen einen vorbereiteten Pi voraus. Hardware-
und Erstvorbereitungsreferenz stehen in Abschnitt 8; eine vollständige OS-,
Docker- oder Broker-Neuinstallation ist damit noch nicht beschrieben.

**Softwarestand und Standort unterscheiden:** Der Projektinhaber hat am Pi
Einmal-Lesen, kurzen zyklischen Betrieb, MQTT-Empfang und die Live-Übersicht
bestätigt. Das ist kein Nachweis für die aktuell installierte Version.
Die [Softwareabnahme](docs/aufgaben-checkliste.md) umfasst auch Regelung,
Webgateway und den Wiederanlauf beider Archive in einer Testumgebung.
Offene Standort- und Hardwareprüfungen stehen in der [Roadmap](ROADMAP.md).

**Vor dem Start:** Der Mess- und Archivzugriff ist lesend, die Website insgesamt
aber nicht. Über sie sind Bedienaufträge, Profilaktivierung und bei entsprechender
Einrichtung Änderungen an Dienstkonfiguration und RFID-Verwaltung möglich.
Nur im vertrauenswürdigen LAN/VPN betreiben. Ein Update ist weder eine
Schreibfreigabe noch ein Firmwareauftrag.

Kein eigenes Home-Assistant-Modul. Die **installierbare PWA** arbeitet mit
optionalem lokalem HTTPS (eigene CA, zunächst ohne Domain). Einrichtung und
Sicherheitsgrenzen stehen im PWA-Abschnitt; Docker-geprüft, Pi-/Handyabnahme offen.
Keine native Handy-App und kein automatisches Pi-/Netzwerkdeployment.

## Inhalt

- [Projektdienste gemeinsam starten, stoppen und das Archiv prüfen](#stack)
- [Settings-Feldmatrix und Prüfnachweis (C4)](#settings-feldmatrix)
- [Technische Referenz und Prüfnachweise](documentation.md)

1. [Voraussetzungen und Regeln](#1-voraussetzungen-und-regeln)
2. [Repository bereitstellen](#2-repository-bereitstellen-und-stand-notieren)
3. [Wallbox bauen und testen](#3-wallbox-reader-bauen-und-einmal-testen)
4. [Reader betreiben](#4-reader-starten-beobachten-und-stoppen)
5. [MQTT-Broker wiederverwenden](#5-vorhandenen-mqtt-broker-wiederverwenden)
6. [ESP32-UART testen](#6-optionale-esp32-uart-testbrücke)
7. [Wiederinstallation vorbereiten](#7-was-für-eine-spätere-wiederholung-gesichert-werden-muss)
8. [Hardware und Erstvorbereitung](#8-hardware-und-erstvorbereitung)
9. [Weboberfläche: Zugriff, Anzeige und Settings](#9-lesendes-weboverlay)
10. [MQTT-Zustandsspeicherung](#10-mqtt-zustandsspeicherung-in-der-vorhandenen-mariadb)

## 1. Voraussetzungen und Regeln

- Raspberry Pi mit bestehendem Docker Engine-/Compose-Zugriff.
- SSH-Zugriff, im aktuellen Aufbau über WireGuard. Kein direkter Hardwarezugang
  erforderlich, sofern Geräte und Verdrahtung bereits eingerichtet sind.
- Repositoryzugriff über vorhandenes Git oder Übertragung vom Entwicklungsrechner.
- USB-RS485-Gerät und Wallbox: 57600 Baud, 8E1, Slave-ID 9.
- Für den Image-Build Netzwerkzugriff auf Image-/Paketquellen.
- Für Abschnitt 5 ein bereits eingerichteter Mosquitto-Container.

**Vor dem neuen Reader-Start Abschnitt 5 zur Broker-/Netzwerkvorbereitung
ausführen.** Compose verwendet jetzt das externe Netzwerk `evse-mqtt` und
erzeugt es nicht selbst. Danach mit Abschnitt 3 fortfahren. Es wird kein zweiter
Produktionsbroker benötigt.

**Alles an Projektsoftware bleibt in Docker:** keine Compiler, libmodbus,
Python-/pip-Pakete, PHP/Composer, mbpoll oder Mosquitto auf dem Pi-Host installieren.
Dockerfiles installieren Pakete nur innerhalb der Images.

**Ein Prozess pro Hardwareport:** Reader und mbpoll dürfen nicht gleichzeitig
Modbus-Anfragen über denselben Adapter senden. UART hat einen eigenen Port.
Keine Netzspannungsarbeiten, Netzwerk-/WireGuard-Änderungen oder Reboots für
diese Betriebsschritte durchführen. Hardwaredetails:
[Abschnitt 8](#8-hardware-und-erstvorbereitung) und [Pinbelegung](docs/pin-connection.md).

### Befehle korrekt eingeben

Die Betriebsbefehle laufen **in der SSH-Shell auf dem Pi**, nicht in einem
Windows-Terminal ohne SSH. Abschnitt 8 kennzeichnet separate Schritte auf dem
Entwicklungsrechner ausdrücklich. Befehle einzeln einfügen; sichtbarer Zeilenumbruch
im Terminal darf nicht als zusätzliches Enter übernommen werden. Es gab beim
Test ein vom Projektinhaber Windows zugeordnetes Aufrufproblem.

### Gemeinsamer Start/Stop und optionale Archiv-Bootreparatur

Nach Einrichtung der **einzelnen** Dienste einmalig die bisherige Auswahl
(Projektnamen, Overlay-Dateien und Profile) nach [Stack-Betriebsablauf](#stack)
in `bin/.env` übernehmen. Im Stack-Artefakt `evse-startplan` ist diese Datei
vorbereitet; nur im neuen Checkout mit `tar -xkf /pfad/zu/evse-plan.tar bin/.env`
übernehmen. Ohne Artefakt bereitet der erste Aufruf die Datei vor, ohne einen
vorhandenen Plan zu ersetzen. `build` baut alle fünf Laufzeitimages, startet
aber nichts. Auch einen vorhandenen Plan vor dem ersten `up`/`build-up` mit
dieser Version prüfen und bewusst `ready yes` setzen. Bestehende Archivpins
nach einer Planänderung bei unverändertem Sollzustand neu freigeben.
Im bisherigen Repository-Hauptverzeichnis:

| Aktion | Befehl |
|---|---|
| Plan gegen den Bestand prüfen, ohne Dienste zu starten | `bash bin/stack.sh plan` |
| Images ohne Start, Stop oder Neuerstellung von Projektdiensten bauen | `bash bin/stack.sh build` |
| Stack-Befehle anzeigen, ohne Dateien anzulegen oder Docker zu benutzen | `bash bin/stack.sh --help` |
| Geplante Dienste gemeinsam starten | `bash bin/stack.sh up` |
| Geplante Dienste mit Build aktualisieren und starten | `bash bin/stack.sh build-up` |
| Archivkonfiguration, tatsächlichen Netzanschluss und Archivantwort unterscheiden | `bash bin/stack.sh check` |
| Geplante Dienste stoppen, ohne Volumes zu löschen | `bash bin/stack.sh stop` |

Kein Root-Compose-Projekt: Schlägt ein späterer Teilschritt fehl, können frühere
Dienste bereits laufen. Keine Migration; externer Broker und MariaDB bleiben
unberührt. Für den **einmaligen Anschlussversuch beim Boot** ist die optionale
Host-systemd-Unit gesondert einzurichten. Nur ein verlorenes Archivnetz des
freigegebenen laufenden Webcontainers wird verbunden; keine Ersatzcontainer,
kein Neustart, keine SQL-Reparatur. Nach Recreate/ID-Wechsel erneut freigeben.
Installation, Deaktivierung und Identitätsprüfung: [Bootreparatur](#stack).

### Lademodi und Freigabegrenzen

Die implementierte Auswahl heißt **PV-Regelung**, **Manuell** und
**Benutzerdefiniert**. Ihre bewusste opt-in-Einrichtung steht bei
[Bedienung und Hintergrundregler](#manuelle-bedienung-vorbereiten-operator-später-separat-freigeben).
Softwarestand ist kein realer Schreib-/Hardwaretest. Tatsächliche Ladephasen und
Hauszähler-Wallbox-Einschluss bleiben bis zur Betreiberklärung ungesetzt;
32A-Installationsbestätigung ersetzt diese Angaben nicht. Alte Installationen
werden nicht automatisch auf schreibende Automatik umgestellt.

## 2. Repository bereitstellen und Stand notieren

Die SQL-Migrationen unter `rasppi/storage/migrations/` müssen auch beim Build
aus einem Windows-Checkout LF-Zeilenenden behalten. Die Archivprüfung vergleicht
ihre Bytes, nicht nur die SQL-Anweisungen. Einen bestehenden Checkout mit
`git ls-files --eol -- 'rasppi/storage/migrations/*.sql'` prüfen: Erwartet sind
`i/lf` und `w/lf`. Bei einer abweichenden Prüfsumme auch das verwendete Image
prüfen; weder Registry noch Bestandsdaten ändern und keine Migration allein
wegen dieser Meldung wiederholen.

Für eine neue Arbeitskopie mit bereits vorhandenem Git:

```bash
git clone https://github.com/MarioL-Tech/EVSE-Control.git
cd EVSE-Control
```

Für eine bestehende Arbeitskopie zuerst lokale Änderungen und Branch prüfen:

```bash
git status -sb
git branch --show-current
```

Nur auf dem gewünschten Branch und mit geklärten lokalen Änderungen aktualisieren:

```bash
git pull --ff-only
git rev-parse HEAD
```

Commit-ID im eigenen Installationsprotokoll notieren. Bei einem noch nicht
gemergten Feature dessen Branch verwenden, statt neue Funktionen auf `main`
vorauszusetzen. Keine lokalen Änderungen mit Reset/Force überschreiben.

## 3. Wallbox-Reader bauen und einmal testen

Die frühere reine Schreibkern-Simulation ist jetzt durch ausdrücklich gewünschte
**manuelle Webbedienung ohne Login/Freischalter** ergänzt. Der Reader bleibt
einziger RS485-Besitzer; MQTT-Befehle werden zwischen seinen Polls verarbeitet.
`--once` bleibt ausschließlich lesend und abonniert keine Steuerbefehle. Die
folgenden Pi-Befehle sind weiterhin reine Lesetests, keine Agent-Schreibtestfreigabe.
Vor echten Schreibtests muss der Projektinhaber seine Leitung informieren und den
Test gesondert freigeben. [Bedienvertrag](documentation.md#web-control-contract).

### Manuelle Bedienung vorbereiten (Operator, später separat freigeben)

Die Übersicht bietet PV-Regelung/Manuell/Benutzerdefiniert. Einstellungen speichern
bleibt ein Entwurf, kein Hardwareauftrag und keine Änderung einer bereits aktiven
Regelung. Die spätere bewusste Moduswahl erfasst diesen Entwurf als unveränderlichen
Snapshot. Die Modusauswahl zeigt den Bedienstand. Für die tatsächliche
Regelung auf die Reader-Rückmeldung achten, für den Ladevorgang auf
„Lädt tatsächlich“ und die Phasenströme. **Stop** steht rechts neben
**Start** und bleibt beim Scrollen auch im Kopf der Übersicht erreichbar.
Beide Tasten lösen denselben Auftrag aus. Bei unbekanntem Ausgang
auch nicht mit der anderen Taste erneut senden. Unter **Diagnose →
Stromlimit prüfen** den letzten Sendeversuch mit dem wirksamen Limit
vergleichen. Einzelheiten: [Modusvertrag](documentation.md#charging-profiles).

#### Ladeprofil ohne Steuerung ausprobieren

1. Unter **Settings → Ladeprofile** die Grundlage und die gewünschten Grenzen
   und Wartezeiten eintragen. Platzhalter zählen nicht. Für die Vorschau ist
   weder Speichern noch eine Reader-URL für die Automatik erforderlich.
2. Für einen Zeitplan im benutzerdefinierten Profil die Zeitfenster einschalten
   und die **Starttage** wählen. Beispiel: Montag 22:30 bis 06:00 reicht bis
   Dienstag früh. Die Wochenansicht zeigt die beiden Abschnitte in Wiener
   Ortszeit. Das Abschalten des Zeitplans löscht die Fenster nicht.
3. Unter **Vorschau des Entwurfs** PV oder Benutzerdefiniert wählen. Als Eingang
   **Eigene Testwerte** auswählen. Geräte- und Installationsstrom sind hier
   lokale Annahmen, keine ermittelten Freigaben. Spannung und gegebenenfalls
   Netzleistung (Bezug positiv, Einspeisung negativ) sowie den tatsächlich darin
   enthaltenen Wallboxanteil angeben.
4. **Rechenbeispiel, keine Standortvorgabe:** Drei Phasen à 230 V,
   500 W erlaubter Bezug, 6.400 W Einspeisung, Wallboxanteil 0 W und alle
   Stromgrenzen mindestens 10 A ergeben 6.900 W Budget und 10 A Ziel.
   Die simulierte Wiederaufnahme wartet die eingestellte Frist ab.
5. **Livewerte lesen** verwendet stattdessen die vorhandenen Messungen, bei
   Bedarf auch den Hauszähler. Das geht ohne Fahrzeug, wenn z. B. die nötigen
   Spannungen vorliegen. Die Vorschau unterstellt ein ladebereites Fahrzeug,
   keine real beobachtete Aufnahme. Mit **Aus** beenden.

Die Vorschau steuert nichts und hält auch keine schon laufende Regelung an.
Tabwechsel in den Hintergrund oder Neuladen beendet die Vorschau. Die echte
Moduswahl erfolgt ausschließlich auf der Übersicht. Bei einem Update zuerst
das Weboverlay und dann den Reader aktualisieren. Die Regleranzeige benötigt
beide neuen Versionen. Eine alte Gegenstelle verwendet weiterhin den
[klassischen Inspect](docs/mqtt-protocol.md) ohne die Zusatzdaten.
Bereits geöffnete alte Tabs erhalten weiter das bisherige Antwortformat.
Für die neue Anzeige alle Tabs und PWA-Fenster schließen und neu öffnen.

#### Optionalen Hintergrundregler vorbereiten

**Erst nach erfolgreicher Softwareprüfung und eigener Schreibfreigabe aktivieren.**
Keine automatische Anwendung auf dem Pi durch Agenten. Im bestehenden Reader-
`.env` braucht die hier ausdrücklich mit32A bestätigte Installation
`WALLBOX_INSTALLATION_MAX_MA=32000`; andere Installationen übernehmen diesen Wert
nicht ungeprüft. Zusätzlich `WALLBOX_AUTOMATION_WEB_URL=http://weboverlay:8080`
setzen. Das ist die interne Website-Origin über das vorhandene `evse-mqtt`, keine
neue Hausquelle. Leer bleibt deaktiviert. Kein Pfad/Query/Credentials in der URL.
Unter **Settings → Dienstkonfiguration (.env) → Wallbox** speichern oder die
bestehende Reader-`.env` pflegen. Danach als Betreiber den Reader mit der
bisherigen Compose-Auswahl neu erstellen; ein bloßer Restart übernimmt keine
neue Umgebung. Für ein Softwareupdate die passenden Images bauen und bisherige
Auth-/History-/HTTPS-Auswahl beibehalten. Website und Reader bleiben getrennt.
Unter **Settings → Ladeprofile** die tatsächliche Ladephasenzahl und, bei PV,
den Hauszähler-Wallbox-Einschluss angeben. Die eingestellte Phasenzahl anhand
der Phasenströme bestätigen. W/A-Grenzen und Anpassungs-/Pause-/Wiederaufnahmeverzögerungen
bewusst eintragen. Fehlende Pflichtwerte verhindern die jeweilige Aktivierung.
Custom benötigt zusätzlich explizite Zeit-/PV-Schalter und bei Zeitsteuerung
Wochentage, Zeitfenster und Verhalten außerhalb. Erst danach bewusst die
entsprechende Übersichtskarte wählen. Die Übersicht unterscheidet Meldungen
zu **Moduswahl** von **Reader** (zuletzt beobachteter Reglerzustand); je nach
Sperrgrund verweist sie auf `/einstellungen#charging-heading` (Profil) oder
`/einstellungen#env-heading` (Dienstkonfiguration). Eine Auswahl allein beweist
keine Ausführung. Ohne erreichbaren Regler ist die Wahl Manuell keine bestätigte
Umschaltung: erst ein angenommener manueller Auftrag hat Vorrang.

Der vorhandene Reader regelt browserunabhängig, verwendet den bestehenden
Haus-API-Wert und besitzt weiterhin allein RS485. Nach Readerneustart vorhandene
Aktivierung nicht automatisch fortsetzen: bewusst erneut wählen. Manuelle
Start/Stromvorgabe/Stop unterbrechen Automatik bis zu einer neuen Aktivierung;
alte unterwegs befindliche Moduswahlen können Stop nicht zurücknehmen.
Unbekannter Writeausgang friert ein, ohne Retry; Inspektion repariert nur den
Transport. Quellenausfall bei zuvor laufender Automatik erlaubt höchstens einen
begrenzt versuchten Stop, kein Start-/Stop-Pendeln. Bei Uhrfehler ist ebenfalls
nur ein monoton befristeter Schutz-Stop erlaubt. Danach neue stabile Zeitbasis
und neue bewusste Aktivierung erforderlich. ACK ist keine tatsächliche Ladung.
Kein Ersatz für elektrische Schutzorgane oder eine sofortige Netzlastbegrenzung.

Die vorhandene Settings-Dateibereitstellung (`setup-settings.sh`, Abschnitt zum
Konfigurationseditor) stellt bereits das benötigte `weboverlay`-Verzeichnis im
privaten `.evse-settings`-Baum bereit. Kein zusätzlicher Mount nötig. Erst
bewusstes „Regeln speichern“ erzeugt dort `charging.json` (nicht geheim,0640),
neben separatem `charging.lock` (0600). Diese Datei zusätzlich zu vorhandenen
.env-Dateien in die private Konfigurationssicherung aufnehmen; kein Kopieren in
öffentliche Beispiel-/Repositorydateien. Keine Verzeichnisse durch HTTP anlegen.
Speichern aktiviert keine Automatik. Erst die bewusste Wahl bindet die
gespeicherte Profilversion an den aktuellen Reader-Guard (Kennung des gültigen
Bedienzustands, kein Login). Ohne Standortmaximum bleiben Start und Übernehmen gesperrt.

- Nur vertrauenswürdiges LAN/VPN, **jeder erreichbare Nutzer kann ohne Passwort
  bedienen**. Keine öffentliche Freigabe. Login folgt separat; CSRF ist kein Login.
- Hardwaremaximum wird ausgelesen, ist aber keine Installationsfreigabe. Die
  früher vermuteten16A wurden nicht als Default übernommen. Der Projektinhaber
  hat für seine Installation inzwischen32A bestätigt; das ist kein allgemeiner
  Installationsdefault. Fachlich freigegebenes Maximum zuerst
  klären und im Wallbox-`.env` als `WALLBOX_INSTALLATION_MAX_MA` in mA eintragen
  (6000..32000, leer = keine Start-/Stromvorgabe). Dasselbe Feld ist im Settings-
  editor für Wallbox verfügbar. Speichern allein ändert keine laufende Runtime.
- Reader und Website benötigen passende Images dieses Stands, denselben Broker
  und `MQTT_TOPIC_PREFIX`. Bestehende Broker-Authentifizierung/Overlays beibehalten.
  Zusätzlich zu State/Availability brauchen ihre Accounts Request-Publish/Subscribe
  und Result-Publish/Subscribe auf `<prefix>/control/request` sowie
  `<prefix>/control/result/+`; vorhandene ACLs nicht ungefragt verändern.
- `WEB_CONTROL_ORIGIN` erbt die Settings-Origin bzw. vorhandene Compose-Bindung.
  Bei anderem Browserhostname oder HTTPS ausdrücklich die exakte Browser-Origin
  ohne Pfad verwenden; kein Proxyheader-/Host-Vertrauen. Kein pauschales 0.0.0.0.
- Bewusstes späteres Recreate (kein bloßes Restart) nach Freigabe: bisherige
  Wallbox-/Website-Compose-Auswahl inklusive benötigter Auth-/History-Overlays
  beibehalten und nur deren Dienste mit `up -d --build` erneuern. Keine Migration,
  kein Refresh, keine Storage-/Broker-/DB-Änderung oder zusätzlicher Modbusmaster.
- Übersicht (kein zusätzlicher Wallbox-Tab): zunächst nur Grenzen/Firmware/Livewerte ansehen;
  **erst nach Testfreigabe** Übernehmen/Start/Stop betätigen. Start bereitet die
  ausgewählte Stromobergrenze vor und startet nur nach bestätigter Vorbereitung.
  Stop braucht keine Installationsgrenze, aber eine erreichbare frische Verbindung.
  Bei unbekanntem Ausgang nicht blind erneut drücken, sondern Istzustand prüfen.
- Der Slider kann ohne Stromfreigabe als **lokaler Entwurf** bewegt werden;
  Start/Übernehmen bleiben bei fehlenden technischen Grenzen gesperrt. Ein
  Entwurfsbereich bis 32 A ist keine zulässige Installationsbelastung.
  Eine gespeicherte manuelle Vorlage befüllt nur den Entwurf; sie sendet nichts.
  Die Übersicht zeigt den Sperrgrund bei fehlenden Grenzen. Fachlich bestätigtes Maximum
  über Settings → Wallbox konfigurieren und Reader bewusst neu erstellen;
  für die hier bestätigte32-A-Installation lautet der Eintrag32000mA, nicht32.
  Bei anderen Installationen keine32A aus diesem Beispiel übernehmen.
  Bei geprüftem Maximum6A gibt es keinen
  verstellbaren Ganzamperebereich. Alte `/wallbox`-Links führen zur Übersicht.

Das Dockerimage baut libmosquitto2.0.21 aus gepinnter Quelle mit einem lokalen
4096-Byte-Empfangsschutz vor Speicherallokation; es benötigt dafür beim Imagebau
neben Debianpaketen den öffentlichen Upstreamdownload. Keine zusätzliche
Hostinstallation oder Brokerkonfiguration. Die passende Bibliothek ist im Image;
kein Austausch gegen eine ungepatchte Systembibliothek. [Technischer Vertrag](documentation.md#web-control-contract).

Bekannter ARM64-Buildfehler im ersten PR#65-Stand: Die Python-Probe konnte die
Systemkopie statt des gepatchten Artefakts laden (`undefined symbol:
evse_mosquitto_incoming_limit`). Nicht den Test überspringen oder Marker entfernen;
die Korrektur lädt explizit das Docker-Artefakt und prüft weiterhin unabhängig
den echten Reader. Ein Buildabbruch ist kein erfolgreicher Containerwechsel;
mit `&&` verkettete Websiteupdates werden dann nicht ausgeführt.

Vollständig isolierter End-to-End-Test (kein Produktionsgerät/-netz):

```bash
docker build -t evse-wallbox:control-test rasppi/wallbox
docker build -t evse-weboverlay:test rasppi/weboverlay
docker build -f rasppi/weboverlay/Dockerfile.control-test -t evse-control-e2e:test rasppi/weboverlay
docker run --rm --network none --cap-drop ALL --security-opt no-new-privileges:true evse-control-e2e:test
```

Diese vier Befehle vom Repository-Hauptverzeichnis ausführen; kein `--device`,
keine Secrets und kein externer Broker. Nur ein wegwerfbarer Testcontainer,
kein zusätzlicher Produktionsdienst. Kein Hardware-/ARM-Funktionsversprechen.

Vom Repository-Hauptverzeichnis:

```bash
cd rasppi/wallbox
```

Standardgerät ist `/dev/ttyUSBEVSEcontrol`. Falls der eingerichtete Host-Pfad
abweicht, vor allen folgenden Starts setzen, beispielsweise:

```bash
export WALLBOX_DEVICE=/dev/ttyUSB0
```

Weitere nicht geheime Parameter bei Abweichungen: `WALLBOX_BAUD`,
`WALLBOX_PARITY`, `WALLBOX_SLAVE`, `WALLBOX_INTERVAL_MS`, `WALLBOX_TIMEOUT_MS`.
Defaults: 57600, E, 9, 2000 ms, 1000 ms. Die Einstellungen für spätere Sitzungen
im persönlichen Installationsprotokoll festhalten; ein `export` gilt nur für
die aktuelle Shell. Nicht standardmäßig eine unbekannte Gerätekonfiguration ändern.

**Diagnose → Stromlimit prüfen → Werte auslesen** benötigt den aktualisierten
Reader und das Weboverlay. Die Abfrage hat drei Sekunden Zeit und nutzt nur
freie Zeit vor dem nächsten Poll. Bei `WALLBOX_TIMEOUT_MS` ab 3000 ms ist die
Abfrage deshalb nicht verfügbar. Der angezeigte Kommunikations-Timeout
stammt dagegen aus der Wallbox (0x4020), nicht aus der Reader-Konfiguration.

Für dauerhafte lokale Einstellungen kann die Vorlage übernommen werden, ohne
eine vorhandene Datei zu überschreiben:

```bash
test -e .env || cp .env.example .env
```

`.env` wird nicht committed oder in den Docker-Build kopiert. Reader-Konfiguration
und optionale MQTT-Authentifizierung siehe Abschnitt 5. Defaults: MQTT aktiviert,
Host `mqtt-broker`, Port 1883, Präfix `evse/wallbox`, Client-ID `evse-wallbox-reader`.

```bash
docker compose build
docker compose stop wallbox-reader
```

Der Build kompiliert und testet im Container. Bei Buildfehlern nicht mit einem
alten Image fortfahren. Vor dem Read zusätzlich andere Master/mbpoll-Prozesse
am selben Port stoppen. Ein vorhandener Diagnosecontainer ist nicht automatisch
ein aktiver Master; entscheidend sind seine laufenden Programme.

```bash
docker compose run --rm --no-deps -T --interactive=false wallbox-reader --once
```

`-T --interactive=false` deaktiviert TTY und Containereingabe. Die Startmeldung
allein ist kein erfolgreicher Read: Es muss eine JSON-Zeile folgen.

- `status="ok"`: Register wurden gelesen; `values` enthält Messwerte.
- `values.error_code=0`: Zusätzlich meldet die Wallbox keinen Fehlercode.
- `status="error"`, `values=null`: Keine aktuellen Messwerte verfügbar.
- Exitcode 0: erfolgreicher Read; 1: Kommunikationsfehler; 2: Konfigurations-
  oder fataler Laufzeitfehler. `ok` ist keine Bestätigung der Messwertgenauigkeit.
- Exitcode 0 bestätigt **nicht MQTT-Empfang**. Einmalmodus wartet kurz auf ACKs;
  ohne Broker kann Modbus trotzdem erfolgreich sein. Subscriber-Test aus Abschnitt 5 nutzen.

Bei Bedarf den Exitcode **direkt danach** als eigenen Befehl abfragen, ohne
dazwischen einen anderen Befehl auszuführen:

```bash
echo $?
```

Nicht `"$?"` als eigenen Befehl eingeben: Dann versucht die Shell beispielsweise,
ein Programm namens `0` auszuführen. Alternativ Read und Exitcode-Abfrage mit
Semikolon auf derselben Shellzeile kombinieren.

## 4. Reader starten, beobachten und stoppen

Nach erfolgreichem Test, weiterhin in `rasppi/wallbox/`:

```bash
docker compose up -d
docker compose ps
docker compose logs --tail 20 -f wallbox-reader
```

`up -d` startet im Hintergrund; der Dienst läuft ohne offene SSH-Sitzung weiter.
`Ctrl+C` beendet **nur die Logansicht**, nicht den Dienst. Explizit stoppen:

```bash
docker compose down
```

Im bisherigen kurzen Test (etwa 25 s) waren 12 Reads erfolgreich, einer hatte
Timeout. Beim folgenden Read wurden automatisch wieder Messwerte geliefert.
Das bestätigt kurzfristiges Polling und Recovery, aber keinen stabilen
Langzeitbetrieb. Mindestens 10–15 Minuten beobachten und Häufigkeit der Fehler
notieren; reale Zustandswechsel und Messwertvergleich sind noch zu validieren.

Ausgelesenes Stromlimit und tatsächlicher Strom sind unterschiedliche Werte:
6 A Limit bei 0 A Messstrom bedeutet nicht, dass geladen wird. Der Reader
setzt keine Limits und startet/stoppt keine Session.

## 5. Vorhandenen MQTT-Broker wiederverwenden

**Keinen zweiten Broker starten.** Im aktuellen Aufbau existiert:

| Parameter | Beobachteter Wert |
|---|---|
| Containername | `elastic_lumiere` (deploymentabhängig) |
| Image | `eclipse-mosquitto:alpine` |
| veröffentlichter Host-Port | 1883 auf allen Host-Schnittstellen |
| ursprüngliches Docker-Netzwerk | `bridge` |
| Reader-Netzwerk vor MQTT-Anbindung | `wallbox_default` |

Bei Wiederinstallation Containername zuerst ermitteln:

```bash
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Ports}}'
```

Den tatsächlichen Namen für diese Shell setzen:

```bash
export BROKER_CONTAINER=elastic_lumiere
```

### Gemeinsames Netzwerk vorbereiten

```bash
docker network ls
```

Nur wenn `evse-mqtt` noch nicht existiert:

```bash
docker network create evse-mqtt
```

Broker verbinden, sofern er dort noch nicht mit dem Alias angeschlossen ist:

```bash
docker network connect --alias mqtt-broker evse-mqtt "$BROKER_CONTAINER"
```

Prüfen:

```bash
docker network inspect evse-mqtt
```

Broker-Netzwerke und Alias prüfen:

```bash
docker inspect -f '{{json .NetworkSettings.Networks}}' "$BROKER_CONTAINER"
```

`evse-mqtt` ist ein benutzerdefiniertes Docker-Netzwerk; darin ist der Broker
unter `mqtt-broker:1883` erreichbar. Es wird von verschiedenen Diensten geteilt,
nicht durch einen einzelnen Reader verwaltet. Ein „already exists“ bei Netz-
oder Endpoint-Erstellung bedeutet hier nicht, dass ein neues Netzwerk nötig ist;
vorhandene Zuordnung prüfen, keine laufenden Netze löschen.

Das Verbinden bleibt bei einem Neustart desselben Broker-Containers erhalten.
Wird der Broker **neu erstellt**, muss seine externe Netzwerkzuordnung mit
Alias in seiner eigenen Start-/Compose-Konfiguration dauerhaft hinterlegt oder
dieser Schritt wiederholt werden. Die unbekannte Broker-Konfiguration nicht
ersetzen; ursprüngliche Compose-/Startparameter, Konfiguration und Datenvolumes
vor einem vollständigen Neuaufbau sichern. Keine Secrets ins Repository kopieren.

### Verbindung aus einem Testcontainer prüfen

Den folgenden Befehl auf **einer Shellzeile** ausführen:

```bash
docker run --rm --network evse-mqtt eclipse-mosquitto:alpine mosquitto_pub -h mqtt-broker -t evse/test -m test -q 1 -d
```

Der Client läuft nur kurz in Docker und sendet keine Wallbox-Befehle.
Erwartete Ausgabe enthält `CONNACK (0)` und `PUBACK ... RC:0`.
Der Projektinhaber hat diese Ausgabe am 2026-10-03 bestätigt: Eine Verbindung und Veröffentlichung
auf `evse/test` ohne Zugangsdaten funktionieren über dieses Netzwerk.

Das bestätigt weder Berechtigungen auf allen Topics noch die Zustellung an einen
Subscriber. Anonymer Zugriff ist keine Sicherheitsempfehlung: Wegen des an alle
Host-Schnittstellen gebundenen Ports vor produktiver Verwendung Authentifizierung,
ACLs und erforderliche Erreichbarkeit klären. Keine Zugangsdaten hier posten.

### Reader auf die MQTT-Version aktualisieren

**Fahrzeuganschluss bei Zustand 5:** Der Decoder verwendet nun zusätzlich die
bereits gelesenen Buchsenwerte `0x0101`/`0x0111` (ABB v1.7, Abschnitt 5.5) als
positiven Anschlussnachweis. Der Ladezustand bleibt bei „Others“ unbekannt.
Nach Merge und Git-Aktualisierung braucht dieser Fix auch ein neues Readerimage,
nicht nur einen Website-Neustart. Im Verzeichnis `rasppi/wallbox`, mit derselben
bisherigen Compose-/Auth-Dateiauswahl:

```bash
docker compose up -d --build wallbox-reader
docker compose ps
```

Keine Migration oder Änderung an Broker/DB/Collector nötig. Der vorhandene
Readercontainer wird ersetzt, nicht parallel ein zweiter Master gestartet.
Kurze MQTT-Offlinephase bis zum ersten frischen Read ist erwartbar. Alte
Historien-NULLs werden nicht umgeschrieben; Anschluss ist keine Ladeaktivität.

Nach Merge der MQTT-PR auf `main`, oder bewusst auf dem gewünschten Feature-
Branch, den Stand gemäß Abschnitt 2 aktualisieren. Dann aus `rasppi/wallbox/`:

```bash
docker compose build
docker compose stop wallbox-reader
docker compose run --rm --no-deps -T --interactive=false wallbox-reader --once
```

Nur nach erfolgreichem Modbus-Test:

```bash
docker compose up -d --force-recreate
docker compose logs --tail 20 -f wallbox-reader
```

Der neue Reader hängt damit dauerhaft am **externen** `evse-mqtt`, auch nach
Neuerstellung durch Compose. `docker compose down` entfernt dieses gemeinsame
Netzwerk oder den Broker nicht. Während des Builds kann die alte Reader-Version
weiterlaufen; zum Einmal-Test muss sie gestoppt sein. Pollingpausen bei aktivem
Laden vorab koordinieren, da die Wallbox einen Kommunikationstimeout hat.

### Wallboxdaten empfangen

In einer zweiten SSH-Sitzung den folgenden einzelnen Befehl ausführen:

```bash
docker run --rm --network evse-mqtt eclipse-mosquitto:alpine mosquitto_sub -h mqtt-broker -t 'evse/wallbox/#' -v
```

Erwartet werden:

```text
evse/wallbox/state {"schema_version":1,...}
evse/wallbox/availability online
```

`...` ist hier nur ein gekürztes JSON-Beispiel. Beide Topics sind retained: ein
später gestarteter Subscriber erhält den letzten Stand. Er muss trotzdem
Timestamp und Availability prüfen, nicht alte Daten als frisch behandeln.
`online` bedeutet erfolgreicher frischer Read, nicht aktives Laden.
Die vollständige Definition steht im [MQTT-Vertrag](docs/mqtt-protocol.md).

Bei gestopptem Reader wird `offline` erwartet. `Ctrl+C` beendet nur den
Testsubscriber; der Hintergrund-Reader läuft weiter. Bei abweichendem Präfix
das Topic entsprechend ändern. Authentifizierte Broker brauchen auch auf der
Subscriber-Seite gültige Zugangskonfiguration; keine Secrets in Chat/CLI posten.

### MQTT-Konfiguration und optionale Authentifizierung

Lokale `.env` in `rasppi/wallbox/`, keine Geheimnisse in Git:

| Variable | Default / Funktion |
|---|---|
| `MQTT_ENABLED` | `true` in Compose; `false` deaktiviert Publishing |
| `MQTT_HOST`, `MQTT_PORT` | `mqtt-broker`, `1883` |
| `MQTT_TOPIC_PREFIX` | `evse/wallbox`, keine Wildcards |
| `MQTT_CLIENT_ID` | `evse-wallbox-reader`, eindeutig pro aktivem Reader |
| `MQTT_USERNAME` | leer für bisherigen anonymen Test |
| `MQTT_PASSWORD` | optional; sichtbar in Container-Umgebung, Datei bevorzugen |
| `MQTT_PASSWORD_FILE` | Containerpfad zu einer read-only gemounteten Datei |

Nur ein Publisher pro Topic-Präfix, sonst überschreiben Reader sich gegenseitig.
`MQTT_ENABLED=false` benötigt weiterhin das existierende Compose-Netzwerk, aber
keine erreichbare Broker-Verbindung. Bei Brokerausfall liest der Reader weiter
und gibt JSON aus; das ist kein Ausschalter für den separat aktivierten HTTP-Regler.
Beim Reconnect wird nur der neueste Snapshot übertragen,
kein Verlauf; State-/Availability-Topics sind keine Steuerkanäle.

Wenn der vorhandene Broker Benutzer/Passwort verlangt, vorhandene sichere
Passwortdatei **außerhalb des Repositorys** verwenden. In lokaler `.env`
`MQTT_USERNAME` und `MQTT_PASSWORD_HOST_FILE` (absoluter Host-Dateipfad) setzen.
Datei enthält Passwort in der ersten Zeile. Nicht beide Passwortmethoden kombinieren.
Start mit der mitgelieferten Override-Datei:

```bash
docker compose -f compose.yaml -f compose.auth.yaml up -d --build
```

Sie mountet das Passwort read-only nach `/run/secrets/mqtt-password` und leert
die Passwort-Umgebung. Bei dieser Betriebsart dieselben `-f`-Optionen für spätere
Run-/Stop-/Log-Befehle verwenden. Keine Zugangsdaten veröffentlichen oder aus dem
aktuellen anonymen Test eine produktive Sicherheitseinstellung ableiten.
TLS ist noch nicht implementiert; MQTT nur im vertrauenswürdigen Docker-Netz nutzen.

### Automatische Tests und aktuelle Grenze

`docker compose build` führt Decoder-/RTU-Tests und isolierte MQTT-Integrationstests
im Build-Container aus. Der temporäre Testbroker lauscht nur auf Loopback und
kontaktiert weder eure Wallbox noch den Produktionsbroker. Geprüft werden retained
State, Readfehler/Availability, Brokerneustart, Polling ohne Broker, Shutdown und Will.
Zusätzlich Authentifizierung per Datei, abgelehnte Test-Zugangsdaten und die
begrenzte Warteschlange bei ausbleibenden Publish-ACKs.
Eine volle stderr-Pipe darf ebenfalls weder Polling noch Shutdown blockieren;
bei aktivem MQTT sind Diagnosen deshalb best-effort/nichtblockierend.
Die GitHub-Docker-CI baut ebenfalls ausschließlich in Docker.
Bestätigter Lauf [37153110560](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/37153110560):
alle drei Tests und Runtime-Smoke-Test erfolgreich; dies ersetzt keinen Pi-Empfangstest.

**Realer Empfang bestätigt:** Subscriber-Auszug des Projektinhabers vom 2026-10-03,
21:03:18–21:03:46 UTC (23:03:18–23:03:46 Europe/Vienna), zeigt 15 erfolgreiche
Reader-Samples im 2-Sekunden-Takt plus `availability online`. Zustand B1,
angeschlossen/nicht ladend, Fehlercode 0, Limit 6 A, Ströme/Leistung 0 und
Spannungen ungefähr 233–236 V. Das bestätigt Wallbox → Reader → vorhandener
Broker → Subscriber, nicht Langzeitstabilität oder Ausfallverhalten am Pi.
Weboverlay siehe Abschnitt 9, MariaDB-Speicherung Abschnitt 10;
Die bisherige UART-Testbrücke erhält den separat freigegebenen opt-in-
Gatewaymodus (Abschnitt6); reale Hardwareabnahme weiterhin offen.

## 6. Optionale ESP32-UART-Testbrücke

In einer neuen SSH-Sitzung aus dem Repository-Hauptverzeichnis, ohne anderen
Prozess am UART-Port:

```bash
docker compose -f rasppi/compose.yaml run --rm --build uart-bridge
```

Die Brücke ist bewusst interaktiv: `status`, `on`, `off` oder rohe Nachrichten
eingeben; `Ctrl+C` beendet sie. Standard ist `/dev/serial0`; einen abweichenden
Host-Pfad vorab mit `UART_DEVICE` setzen. Firmware, Verdrahtung und UART-
Hardwarefreigabe müssen vorhanden sein. `on`/`off` ändern nur den ESP32-Spiegel,
nicht die reale Wallbox. Details: [UART-Protokoll](docs/uart-protocol.md).

### Opt-in Webgateway für Diebstahlsicherung und RFID

**Separater Umstieg, nicht ungefragt ausführen:** neue Gateway-Firmwarev2 aus
PR#69 erforderlich. Firmwarehead4e5b213 besteht Dockerlauf41103980187 einschließlich
Targetcompile; das ist kein Flash-/Servo-/UART-/Pi-Nachweis. Ältere Firmware
wird nicht über Legacybefehle umgangen. Erst nach gesonderter Flashfreigabe und
sicherer Koordination des Servos den dokumentierten Flashablauf verwenden.

Danach jeden interaktiven UART-Container stoppen: nur **ein** Prozess darf den
Port besitzen. In der lokalen `rasppi/.env` setzen (vorhandene Werte/Secrets
erhalten, nach Settings-Provisionierung dem bestehenden Dateilink folgen):

```dotenv
UART_MODE=gateway
UART_RESTART_POLICY=unless-stopped
UART_DEVICE=/dev/serial0
UART_NETWORK_MODE=evse-mqtt
MQTT_HOST=mqtt-broker
MQTT_PORT=1883
ESP32_MQTT_CLIENT_ID=evse-uart-gateway
ESP32_MQTT_TOPIC_PREFIX=evse/esp32
WALLBOX_MQTT_TOPIC_PREFIX=evse/wallbox
```

```sh
git pull --ff-only &&
docker compose -f rasppi/compose.yaml --profile tools up -d --build uart-bridge &&
docker compose -f rasppi/compose.yaml --profile tools ps
```

Vorhandenes `evse-mqtt` und derselbe Broker werden wiederverwendet; keine
Netzneuanlage. Abweichende echte Topicpräfixe weiterverwenden. Weboverlay muss
denselben `ESP32_MQTT_TOPIC_PREFIX` erhalten und nach dem Webupdate neu erstellt
werden; vorhandene History-/Auth-Overlays unverändert mitnehmen. Bei Broker-
Authentifizierung eigene passende MQTT-Zugangsdaten/ACL verwenden; Passwortdatei
nur über bewussten read-only-Einzelmount aus
[UART-Anleitung](rasppi/README.uart.md) einbinden. Keine vorhandenen Secrets
kopieren/anzeigen, keinen anonymen zweiten Broker oder öffentlichen Zugriff.

Übersicht → Manuell → **Diebstahlsicherung** unter den Wallbox-Aktionen:
Der **Schlossknopf** fordert das entgegengesetzte
Servoziel an; ohne frisches bekanntes Ziel ist er gesperrt.
Die Zustandsanzeige stammt von der frischen Gateway-Rückmeldung, nicht vom Antippen.
Settings: 30-s-Anlernfenster/eine frische Karte, Abbrechen, Kartenanzahl und
Widerruf über private write-only UID. Keine UID-Liste, URL-/Storage-/Logausgabe.
Firmware-ACK bedeutet Ziel/Persistierung, keine mechanische Endposition.
Die tatsächliche frische Wallbox-Ladeaussage wird browserunabhängig über den
bestehenden Gatewayprozess gespiegelt; fehlend/veraltet wird UNKNOWN, niemals
aus Start-ACK oder0W erraten. Daraus folgt kein automatisches Verriegeln.
Wallbox-/Haus-/Archivpfade bleiben unabhängig; Gatewayausfall darf Stop und
Monitoring nicht sperren. Mehr Details im
[Gatewayvertrag](documentation.md#esp32-gateway-contract); Gesamt-Codeheadd4d60ef Docker-geprüft,
keine reale Gateway-/Servo-/Pi-Abnahme.

### Historische Allowlist-Basis und unveränderte Hardwaregrenzen

Die frühere Firmware war ein **UART-Kommunikationstest**, startete bei 0° und
ließ jede lesbare Karte toggeln. Die neue Allowlist-/Persistenzimplementierung
ist **noch ungeflasht und nicht am realen ESP32 verifiziert**. Docker-CI
[37235418853](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/37235418853)
für `8f98c41` bestätigt 41 native Sanitizer-Fälle, fünf simulierte Adapter-Suiten,
kompletten Xtensa-Zielcompile, vier Artefakte und Flash-CLI-Hilfe ohne USB/Upload.
Prüfhost Linux-amd64, kein Pi-ARM64- oder Hardwaretest; folgende Hardwareprüfung
ist ein Plan, kein Erfolg.
Vor dem Upgrade [Flash-/Sicherheitsablauf](#esp32-bauen-und-flashen) beachten:
mit leerem NVS wechselt der Start von **0° auf 90°**.

UART bleibt115200/8N1 mit denselben Pins. Der interaktive Default bleibt erhalten;
Managementbefehle unten dort als rohe Zeilen eingeben, niemals parallel zum
Gateway. Physischer UART und Pi bilden die Vertrauensgrenze; ein bösartiger Pi
kann Karten aufnehmen/Bootpolicy ändern. Neu separat freigegeben ist das obige
Webgateway **ohne Login im vertrauenswürdigen LAN/VPN**. CSRF/Host-/Originprüfung
und Einmalleases sind keine Authentifizierung: erreichbare Nutzer können bedienen.
Keine öffentliche Freigabe. Brokerrechte müssen die Managementtopics begrenzen.

Bei neuem Erststart mit leerem NVS und bereits lauschender Brücke erwartet:

```text
RX <- ESP32: EVSE:STATUS:CHARGING:OFF:SRC:boot
RX <- ESP32: EVSE:STATUS:ANTITHEFT:ACTIVE:SRC:boot
RX <- ESP32: EVSE:STATUS:SECURITY:STORE:READY:FAULT:NONE:BOOT:RESTORE:CARDS:0:ENROLL:OFF:READER:SPI_OK:SERVO:PWM_OK
```

Ein laufender ESP32 wiederholt beim Start der Brücke keine Bootmeldungen;
`status` fragt Lade-/Servoziel und Security-Status ab. Eine vorhandene gültige
NVS-Konfiguration bleibt erhalten, dann sind Kartenanzahl/Bootziel nicht
zwangsläufig wie oben. **Nicht zum Erzwingen dieses Beispiels NVS löschen.**
`ACTIVE`/`INACTIVE` melden nur angeforderte 90°/0°, keine mechanische Messung.
`SPI_OK`/`PWM_OK` bestätigen keine vollständige Karten-/Servo-/Schlossfunktion.
Die früher beobachtete MFRC522-Kennung `0x82` ist ebenfalls nur SPI-Diagnose;
`0x91`/`0x92` sind üblich, `0x00`/`0xFF` deuten auf Anschluss-/Versorgungsprobleme.

### Geplanter Hardwaretest nach abgestimmtem Flashen

Nur mit gesichertem Bewegungsraum, koordinierter Betreuung vor Ort und ohne
reale Wallboxsteuerung durchführen. Ergebnisse privat notieren, keine echten
UIDs in Git, Scripts, Chat oder geteilte Screenshots/Logs übernehmen.

1. `status`: bei neuem leerem NVS `CARDS:0`, `RESTORE`, `ACTIVE`, Store READY
   erwarten. Bei `FAULT` stoppen und Ursache prüfen; nicht automatisch löschen.
2. Karte aus dem Lesefeld entfernen, `CMD:RFID:ENROLL:START` senden und
   `EVSE:RESULT:ENROLL:ENROLL_STARTED` abwarten. **Nach diesem START** Lesefeld
   mindestens 500 ms sauber leer lassen, praktisch **1 s warten**; erst dann
   innerhalb der 30 s genau eine bewusst gewählte 13,56-MHz-Karte auflegen.
   Ein echter START setzt das Presence-Gate erneut auf requireRemoval, auch
   wenn zuvor Leere beobachtet wurde. Bereits gehaltene Karten werden nicht
   durch START zum Kandidaten. Wiederholtes START im aktiven Fenster verändert
   weder Gate noch Frist (`ENROLL_ACTIVE`).
3. `EVSE:RESULT:ENROLL:ENROLLED:UID:<uid>` und Kartenanzahl 1 prüfen; UID nur
   privat lokal für den Widerruf festhalten. Aufnahme bewegt den Servo nicht.
   Bereits erlaubte Karte ergibt `ALREADY_ALLOWED` und schließt ebenfalls das
   Fenster ohne Toggle. USB-Ausgabe redigiert die UID; Pi-Brücke zeigt sie.
4. Karte mindestens 500 ms sauber entfernen (praktisch 1 s), erneut auflegen:
   zuerst 0°/`UNLOCKED`, nach erneutem Entfernen/Auflegen 90°/`LOCKED` erwarten.
   Zwischen erfolgreichen Toggles mindestens 800 ms; kein künstlicher
   800-ms-Startaufschub. Gehaltene Karte darf keine Wiederholung erzeugen.
   Auch bei Boot gehaltene Karte muss erst sauber entfernt werden. Selectfehler,
   Kollision oder SPI-Fehler sind keine Entfernungsnachweise.
5. Andere, nicht erlaubte Karte frisch präsentieren: `DENIED`, kein Toggle,
   keine UID-Ausgabe. Cancel (`CMD:RFID:ENROLL:CANCEL`) und Ablauf des Fensters
   nach 30 s ebenfalls prüfen. Jeder echte neue START verlangt erneut Leere.
6. `CMD:RFID:REVOKE:<uid>` mit der **nur lokal** erfassten UID senden
   (`<uid>` ersetzen; 4/7/10 Bytes, zwei Hexzeichen je Byte, Doppelpunkttrenner).
   `REVOKED`, Kartenanzahl und anschließend `DENIED` ohne Bewegung prüfen.
7. Für jede Policy `CMD:ANTITHEFT:BOOT:RESTORE`, `...:LOCKED`, `...:UNLOCKED`
   einzeln senden: Einstellung darf **jetzt nicht bewegen**. Jeweils einen
   abgestimmten **ESP32-Neustart** auslösen, nicht ungefragt den Remote-Pi rebooten.
   RESTORE: letzter gespeicherter angeforderter Zielwert; LOCKED: 90°;
   UNLOCKED: 0°. Vorher Zielwert/Policy notieren, NVS-Erhalt prüfen. Zum Test
   beider RESTORE-Ziele kann die private Testkarte erneut aufgenommen werden.
   Gewünschte endgültige Policy und Kartenbestand bewusst festlegen.

Persistenz: maximal 16 UIDs mit 4/7/10 Bytes in einem version-/CRC-geprüften
NVS-Blob, Namespace `evse-lock`, Schlüssel `state`, über direkte ESP-IDF-NVS-API
in eigener Partition `evse_nvs`, nicht Preferences; **keine zugesicherte
Verschlüsselung**, kein automatisches Erase/Factoryreset. Startupfehler
(`UNAVAILABLE`, `CORRUPT`, `WRITE`) fordern verriegelt an und verweigern
Management-/Kartenänderungen. Runtime-Schreibfehler fordern **LOCKED/90°** an,
brechen Aufnahme ab und sperren Änderungen bis Neustart. Das Fallback kann bei
Schreibfehler nicht gespeichert werden; RESTORE beim nächsten Start liest den
letzten tatsächlich gültigen dauerhaften Blob, dessen Ziel abweichen kann.
Speichern erfolgt vor Erfolg/normalem Servotoggle; ein ungewisser Schreibausgang
kann nach Neustart dennoch angewendet werden. Keine absichtlichen
Stromunterbrechungen ohne eigenen,
sicher abgestimmten Testplan.

UIDs sind klonbar, keine kryptografische Authentifizierung. SG90 ist keine
zertifizierte physische Diebstahlsicherung; kein mechanischer Sensor oder
Sicherheitsversprechen bei Stromverlust. Die neue Gateway-v2-Schnittstelle ergänzt
explizite idempotente LOCK-/UNLOCK-Zielbefehle; keine Bootpolicy als Ersatz benutzen.
Vollständige Frames/Fehler/Antworten: [UART-Vertrag](docs/uart-protocol.md),
Firmwareübersicht: [ESP32-README](esp32/README.md).

| Symptom | Prüfen |
|---|---|
| `raspberrypi login:`/`Password:` statt Protokoll | Serielle Login-Konsole noch aktiv; Hardwarefreigabe gemäß Abschnitt 8 prüfen |
| Keine Bootmeldungen | `status` versuchen, TX/RX/Masse, Gerätepfad und Firmware prüfen; USB-Monitor zum Vergleich |
| SPI-Kennung vorhanden, keine Kartenreaktion | 13,56 MHz statt 125 kHz, Position/Abstand zur Antenne und Reader-Verdrahtung prüfen |
| Auch USB-Monitor ohne Ausgabe | Monitorbaudrate, ESP32-Versorgung und Flash prüfen |

## 7. Was für eine spätere Wiederholung gesichert werden muss

- Verwendeter Git-Commit/Branch und Imageversionen bzw. Digests.
- Eigene Wallbox-Gerätepfade, Baudrate/Parität/Slave-ID und Pollingparameter.
- Brokername, ursprüngliche Broker-Start-/Compose-Konfiguration und Volumes.
- Netzwerk `evse-mqtt` und Broker-Alias `mqtt-broker`.
- Testergebnisse: Read/Timeouts, beobachtete Zustände und MQTT-Bestätigungen.
- Secrets separat sichern; keine Passwörter, Schlüssel oder VPN-Konfiguration
  in Git einchecken. Grafana/MariaDB und andere bestehende Dienste nicht ersetzen.

Der Guide deckt Projektbetrieb, MQTT-Anbindung und Hardware-/Setup-Referenz
ab. Eine komplette Neuinstallation benötigt zusätzlich OS-/Docker-Installation,
SSH/WireGuard, die konkrete udev-Gerätezuordnung und ursprüngliche Broker-
Einrichtung. Diese Voraussetzungen nicht als erledigt behaupten.
**Bei jedem neuen Einrichtungsschritt diesen Guide aktualisieren.**

## 8. Hardware und Erstvorbereitung

Dieser Abschnitt übernimmt die Hardware-/Setup-Inhalte der früheren separaten
Anleitung. **Referenz für einen neu vorbereiteten Aufbau, nicht ungeprüft auf
dem funktionierenden Remote-Pi ausführen.** Änderungen an Zugang, UART-Freigabe
oder Reboots vorher abstimmen; Netzspannungsarbeiten nur durch Fachkräfte.

### Benötigte Hardware

- Raspberry Pi 3/4 mit Raspberry Pi OS (z. B. Bookworm) und microSD.
- ESP32 DevKit (z. B. WROOM-32), MFRC522 und passende 13,56-MHz-Karten.
- Modellservo (z. B. SG90), geeignete 5-V-Versorgung und gemeinsame Masse.
- Drei Leitungen für Pi-ESP32-UART (TX, RX, GND).
- USB-RS485-Adapter mit RS485-Transceiver und ABB Terra AC.

### Raspberry-Pi-Erstvorbereitung

Docker-only betrifft Projektsoftware. OS-Gerätefreigaben sind davon getrennt.
WiFi/SSH/WireGuard müssen vorhanden sein; hier keine Projektpakete nachinstallieren.
Die früher verwendeten WiFi-/SSH-Schritte sind nur Referenz für einen neuen Pi:

```bash
nmcli device wifi list
nmcli device wifi connect "SSID" password "PASSWORD"
sudo systemctl enable --now ssh
```

`SSID`/`PASSWORD` sind Platzhalter; reale Zugangsdaten nicht in Git oder Chat
speichern. Aktuelle Remote-Netzwerkverbindung nicht mit diesen Befehlen ersetzen.
WireGuard-Einrichtung ist noch keine vollständig dokumentierte Neuinstallation.

UART-Freigabe bei einem neuen Aufbau:

```bash
sudo raspi-config
```

Unter **Interface Options → Serial Port**:

- Serielle Login-Shell: **No**.
- UART-Hardware aktivieren: **Yes**.

Falls dafür erforderlich, einen abgestimmten Neustart durchführen. Anschließend:

```bash
ls -l /dev/serial*
```

Optionales Tastaturlayout: **Localisation Options → Keyboard → German**.
Keinen Neustart des Remote-Pi ohne gesicherten Wiederzugriff veranlassen.

### UART-Verdrahtung: Pi und ESP32

Beide Seiten verwenden 3,3-V-Logik. TX/RX kreuzen, gemeinsame Masse verbinden:

| Raspberry Pi | ESP32 | Signal |
|---|---|---|
| GPIO14/TXD, Pin 8 | GPIO16/Serial2 RX | Pi → ESP32 |
| GPIO15/RXD, Pin 10 | GPIO17/Serial2 TX | ESP32 → Pi |
| GND, Pin 6 | GND | gemeinsame Masse |

**Keine 5 V an ESP32-GPIOs.** Ausführliche [Pinbelegung](docs/pin-connection.md).

### MFRC522 über SPI

| MFRC522 | ESP32 |
|---|---|
| SDA/SS | GPIO5 |
| SCK | GPIO18 |
| MOSI | GPIO23 |
| MISO | GPIO19 |
| RST | GPIO22 |
| 3.3V | 3.3V |
| GND | GND |

IRQ bleibt unverbunden; Firmware fragt den Reader zyklisch ab. Mit 3,3 V
versorgen, nicht 5 V. Karten müssen 13,56 MHz verwenden, keine 125-kHz-Tags.

### Anti-Theft-Servo

| Servo | Verbindung |
|---|---|
| Signal | ESP32 GPIO13 |
| VCC | geeignete 5-V-Versorgung |
| GND | gemeinsame Masse mit ESP32/Pi |

Nicht aus der ESP32-3,3-V-Schiene versorgen. 0° bedeutet entriegelt/inaktiv,
90° verriegelt/aktiv; erlaubte RFID-Karten toggeln unabhängig vom Laden.
Neuer Erststart mit leerem NVS: 90°, keine Karten, RESTORE. Sonst konfigurierte
Bootpolicy gemäß Abschnitt 6. Status ist ein angeforderter Zielwert, kein
mechanischer Nachweis. Vor Upgrade/Bewegung sichere Freigängigkeit koordinieren.

### ESP32 bauen und flashen

**Upgrade vor Ort koordinieren:** Die alte UART-Testfirmware startete bei 0°;
neue Firmware startet bei leerem NVS mit 90°. Servo/Mechanik müssen sich sicher
bewegen können. USB-Zugang/Versorgung und Flashen mit einer Person vor Ort
abstimmen; kein vorhandener Agentzugang zum ESP32 oder bestätigter Remote-Flashweg.
Keine Hardwareprüfung/Deployment als bereits erfolgt behandeln.

**Board-/Partitionsvoraussetzung:** 4-MB-ESP32; eigene Tabelle
`esp32/partitions.csv` mit `evse_nvs` bei `0x290000`, Größe `0x6000`.
Direkte ESP-IDF-NVS-API isoliert Securitydaten vom Arduino-Default-NVS und
dessen möglichem Autoerase. Nur genau `ESP_ERR_NVS_NOT_FOUND` bedeutet fehlender
Eintrag; Initialisierungs-/Open-/Korruptionsfehler nicht durch Löschen beheben.
Die alte Stock-SPIFFS-Region überlappt die neue Securitypartition:
**keinen SPIFFS-Zugriff und kein Stock-Partitionsimage verwenden**.
Der geprüfte frühere UART-Testcode persistierte keine Kartenfreigaben;
dies ist keine Freigabe zum Löschen unbekannter Daten anderer Geräte.

Beim ersten Deployment muss die **neue Partitionstabelle zusammen mit passender
Firmware und Bootloader** aus demselben Build-/Toolchainstand geflasht werden.
Nur `firmware.bin` über einer alten Tabelle reicht nicht. Vor Upload Boardgröße,
aktive Tabelle und vollständige Uploadliste/-Offsets des geprüften PlatformIO-
Builds lokal kontrollieren; nicht Binärdateien verschiedener Stände mischen.
Kein `erase-all`/Erase-Flash-Befehl, kein automatisches Reset des Kartenstores.
Ohne bestätigte 4-MB-/USB-/Partitionsvoraussetzungen nicht flashen.

Toolchain gepinnt: `espressif32@6.9.0`, Framework `3.20017.0` (Arduino 2.0.17),
MFRC522 `1.4.11`. ESP32Servo entfernt; native Arduino-2-LEDC-PWM auf GPIO13:
Baseline 544 µs für 0°, 1472 µs für 90°, Bereich 544–2400 µs
(Referenz: Defaultmapping ESP32Servo 1.1.2; reale Mechanik ungeprüft).
Timer/Duty werden vor GPIO-Anbindung gesetzt. Diese Startreihenfolge ersetzt
keine sichere mechanische Kalibrierung vor Ort; `PWM_OK` ist kein Positionsbeweis.

Vorgesehener reproduzierbarer Build aus dem Repository-Hauptverzeichnis, mit
Docker auf dem Entwicklungsrechner oder Pi (keine Hostpakete auf dem Pi):

```bash
docker build -f esp32/Dockerfile -t evse-esp32:test esp32
```

Der Image-Build führt native Security-/Protokoll- und simulierte Adaptertests
unter ASAN/UBSAN sowie den vollständigen
PlatformIO-Zielcompile aus. Bei Fehler abbrechen, kein altes Artefakt
flashen. CI-Lauf oben bestätigt den Build/Softwaretest, nicht reale
ESP32-Funktion. Das finale Image ist **artefakt-only**, kein PlatformIO-Runtime
zum Flashen. Artefakte lokal entnehmen (Zielordner vorher auf Kollision prüfen):

```bash
docker create --name evse-esp32-artifacts evse-esp32:test
docker cp evse-esp32-artifacts:/firmware ./esp32-firmware
docker rm evse-esp32-artifacts
```

Nur der eigens erstellte temporäre Artefaktcontainer wird entfernt, keine
Volumes; wenn sein Name schon belegt ist, erst Eigentum klären/anderen Namen
verwenden, nicht fremden Container löschen. `firmware.bin`, `bootloader.bin`,
`partitions.bin` und `boot_app0.bin` (OTA-Initialisierung) aus demselben Build
bleiben **nur lokal, nicht Git**. Commit/Buildquelle privat notieren.
Das finale Image unterstützt **keinen `pio`-Upload**. Ein gesonderter,
ausdrücklich gewählter Docker-Flash-Target enthält Toolchain, bestandene native
Buildtests und Firmware. Erst nach bestätigter Hardware-/Partitionsfreigabe
auf einem Linux-Rechner mit lokalem ESP32-USB-Zugang verwenden:

```bash
docker build --target flash -t evse-esp32:flash esp32
# Platzhalter ersetzen: ESP32-USB-Geraet vorher eindeutig identifizieren!
ESP32_USB_DEVICE=/dev/DEIN_ESP32_USB_GERAET
docker run --rm --network none --cap-drop ALL --security-opt no-new-privileges \
  --device "${ESP32_USB_DEVICE}:/dev/ttyESP32" \
  evse-esp32:flash --upload-port /dev/ttyESP32
```

Der Target-Build und `--help` wurden in Docker-CI ohne USB geprüft;
das ist **kein ausgeführter oder hardwarebestätigter Upload**. Kein
`--privileged`, keine Hostpakete, keine Docker-Socket-Freigabe. Nicht den
Wallbox-RS485-Port `/dev/ttyUSBEVSEcontrol` oder die UART-Headerverbindung
`/dev/serial0` auswählen. Kein automatisches Ermitteln/Öffnen fremder Ports.
Windows-USB-Passthrough zu Docker ist hier nicht eingerichtet; Docker ohne
USB-Zugang kann nur bauen/Artefakte liefern. Gerät und freien Zugriff vorab
bestätigen; Upload übernimmt die projektbezogene Partitionstabelle, kein Erase-All.

Auf dem Entwicklungsrechner mit vorhandenem PlatformIO/VS Code das Verzeichnis
`esp32/` am gleichen geprüften Commit öffnen; Flashen setzt Zugang zum
USB-Anschluss des ESP32 voraus. Dieser Weg baut mit der lokalen Dev-Toolchain
und lädt deren Firmware hoch, nicht automatisch das Docker-Artefakt:

```bash
pio run -t upload
```

Dies ist keine Anleitung zur PlatformIO-Installation auf dem Pi-Host und kein
bereits eingerichteter Remote-Flashweg. Firmware initialisiert RFID/Servo und
UART mit 115200 Baud, 8N1. Kein automatisches NVS-Erase/Factoryreset vornehmen;
bei Storagefehler Ursache prüfen. Funktionstest siehe
[Abschnitt 6](#6-optionale-esp32-uart-testbrücke).

### RS485 zur Wallbox

Pi USB → USB-RS485-Adapter → ABB Terra AC. Keine ESP32-GPIOs beteiligt.
Ein reiner USB-UART-Adapter ohne RS485-Transceiver reicht nicht aus.

| USB-RS485-Adapter | Wallbox |
|---|---|
| A/D+ | RS485 A |
| B/D− | RS485 B |
| GND | gemäß Hersteller-Vorgaben, sofern entsprechender Anschluss vorhanden |

Klemmen/Verdrahtung mit dem Terra-AC-Installationshandbuch abgleichen. In
**Terra Config → Communication Settings**: Modbus RTU, Wallbox als Secondary,
57600 Baud, Even-Parität, 8 Datenbits, 1 Stoppbit, Slave-ID 9.

`/dev/ttyUSBEVSEcontrol` ist der bestehende udev-Symlink; Rohgerät häufig
`/dev/ttyUSB0`. Ein Symlink kann über eine udev-Regel erzeugt werden. Die 
USB-Ports sind am RP physisch eindeutig mit einer USB-ID zuordenbar:

```bash
cat << EOF >> /etc/udev/rules.d/99-setUSBNames.rules
ACTION=="add", SUBSYSTEMS=="usb", KERNELS=="1-1", SYMLINK+="ttyUSBEVSEcontrol"
EOF
```

Docker-Test und Betrieb stehen einmalig in [Abschnitt 3](#3-wallbox-reader-bauen-und-einmal-testen).

### Optionale Einzelabfrage mit mbpoll im Diagnosecontainer

Nur wenn der vorhandene `deb-mbpoll`-Container den Adapter durchgereicht bekommt.
Reader und andere Master zuerst stoppen; vom Repository-Hauptverzeichnis:

```bash
docker compose -f rasppi/wallbox/compose.yaml stop wallbox-reader
docker exec -it deb-mbpoll mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -c 2 -0 -1 -b 57600 -P even -s 1 -r 16396 -t 4
```

Das liest zwei 16-Bit-Rohregister des Ladezustands per FC03. `-t 3` in älteren
Beispielen bedeutet FC04; es ist nicht dieselbe Funktion. FC03 wurde an der
vorhandenen Wallbox für den Reader-Block bestätigt. Kein mbpoll auf dem Host
installieren, keinen parallelen Read starten. Mehr [Registerreferenzen](docs/wallbox/).

### Wallbox-Grenzen

- Kommunikations-Timeout laut Handbuch standardmäßig 60 s; Reader-Intervall
  2 s sicher darunter halten. Fehlgeschlagene Reads beweisen keinen Watchdog-Reset.
- Stromlimits unter 6 A pausieren das Laden; tatsächliches Limit separat
  auslesen. 6 A Limit bedeutet nicht automatisch tatsächliches Laden.
- Wallbox-Socket-Lock existiert nur bei passenden Modellen; unabhängig vom
  ESP32-Modellservo. Entriegelungsbedingungen im Herstellerhandbuch beachten.
- Start-/Stop-Notizen sind widersprüchlich. Handbuch v1.7 nennt 0=Start, 1=Stop;
  nur das Einmal-Lesen (`--once`) ist ein reiner Lesetest. Im Dauerbetrieb
  verarbeitet der Reader validierte Aufträge. Keine Rohbefehle ausprobieren.
- ABB-Handbuch: [Modbus v1.7](docs/wallbox/ABB_Terra_AC_Charger_ModbusCommunication_v1.7.pdf).

<a id="9-lesendes-weboverlay"></a>

## 9. Weboberfläche: Zugriff, Anzeige und Settings

### Aufbau und Voraussetzungen

`rasppi/weboverlay/` ist ein eigener Docker-Dienst. Lese-APIs greifen nicht
auf die Hardware zu; Bedienaufträge gehen über MQTT an Reader oder UART-Gateway.

**Historischer Stand der PHP-Migration:** Die Migration ersetzte
nur sein Websitebackend durch PHP 8.4/Apache und genau einen PHP-CLI-MQTT-
Subscriber mit `php-mqtt/client` exakt 2.3.2 im selben Container. HTML/CSS/JS,
Seiten, Diagramme, API-Schema, deutsche Statusgründe, Frische-/Read-only-Semantik,
CSP und sonstige Sicherheitsheader bleiben erhalten; keine visuelle Neugestaltung.
**PHP-Docker-CI 40365837026 für 06a3626 erfolgreich; Pi-Übersicht bestätigt.**
Die Software-CI läuft auf Linux-amd64, nicht auf dem Pi/ARM64. Den tatsächlichen
Pi-Start und die Live-Übersicht bestätigt der Projektinhaber (Details unten).
Websitezugriff und bisheriger großer Theme-Selektor wurden danach erneut
bestätigt. Neue Symbolschalter und Haus-Smartmeter müssen nach Merge/Update
noch auf dem Pi geprüft werden. Docker-CI 40486476429 für 3c92398 erfolgreich:
80 neue PHP-Prüfungen, 17 isolierte HTTP-Szenarien, insgesamt 49 JS-Tests und
fünf Chromium-Suiten einschließlich 30 Theme-/Einstellungsfällen sowie bisherige
Backend-/Runtime-Prüfungen. Simulierte Desktop-/Mobilbilder in Hell/Dunkel angesehen.
**Kein zusätzlicher Broker, kein direkter Zugriff des Webcontainers auf RS485/UART.**

Voraussetzungen: Abschnitt 5 eingerichtet (`evse-mqtt`, `mqtt-broker`), laufender
Reader und aktueller Repository-Stand nach Merge der Weboverlay-PR. Build und
Tests benötigen keine Wallbox, Tests verwenden nur einen isolierten Loopback-Broker.

Apache läuft non-root als UID 10001, intern auf Port 8080. Bash überwacht HTTP,
MQTT-Worker und den unabhängigen Haus-Smartmeter-Worker: stirbt ein Prozess
unerwartet, beendet der Entrypoint die übrigen und den Container mit Fehler;
SIGTERM stoppt alle drei. HTTP bleibt bei Brokerausfall erreichbar,
der Worker versucht Reconnect mit 1–30 s Abstand. Erst beide SUBACKs erlauben
die Datenfreigabe, Reconnect verwirft Sample und Availability. Die MQTT-Restlänge
ist auf 32768 Bytes (ohne Festheader), Statepayloads auf 16384 Bytes begrenzt.

Privater Snapshot unter `/tmp/evse-weboverlay` im vorhandenen tmpfs: stabile
flock-Datei mit maximal 200 ms Wartezeit, atomarer Austausch bis 64 KiB.
Workerheartbeat alle 250 ms, niemals durch HTTP erneuert. Bei fehlendem/defektem
Snapshot oder 3 s Worker-Stillstand liefert die API fail-closed offline/keine Werte.
Interne Defaults `WEB_STATE_DIR=/tmp/evse-weboverlay` und `EVSE_HTTP_PORT=8080`
brauchen im unveränderten Compose-Dienst keine Anpassung. Bestehendes externes
`evse-mqtt`, Broker/Client-ID, Umgebungsvariablen, Passwortoverride, readonly,
tmpfs, cap-drop und Localhost-Bindung bleiben unverändert. C++-Reader,
Python-UART-Brücke und Python-Speichercollector werden nicht ersetzt.

**Separat ergänzter HTTP-Haus-Smartmeter:** Laut Projektinhaber
liefert ein konfigurierbarer privater HTTP-Host unter `/dev/powerValue.txt`
whitespace-getrennte Werte, schematisch `U1 U2 U3 Feld4 Feld5 Feld6 1549.40 …`.
Wert 7 ist Netzaustauschleistung in W: positiv Bezug, negativ Einspeisung;
die ersten drei Phasenspannungen vorerst ignorieren, übrige Felder unbekannt.
Nach der PHP-Migration separat autorisiert und implementiert; echte Quelle
nicht unabhängig abgerufen/verifiziert. Einrichtung optional über lokale URL
(siehe unten), keine Deployment-IP dokumentieren. Beziehung zur geplanten
DTSU666-Erfassung offen, daraus keinen verfügbaren Strom in A ableiten.
Keine Modbus-Schreibbefehle, DB-/Historienoberfläche, Home-Assistant-Integration
oder gemeinsame Compose-Datei in diesem Arbeitsschritt.

### Auf dem Pi starten

Für das Web-Basisprojekt ohne zusätzliche Overlays, aus dem Repository-Verzeichnis.
Im Bestand die bisherigen Dateien/Profile verwenden, vorzugsweise den geprüften
Stack-Plan; ein Aufruf nur mit der Basisdatei kann den Archivanschluss verlieren.

```bash
git switch main
git pull --ff-only
cd rasppi/weboverlay
test -e .env || cp .env.example .env
docker compose up -d --build
docker compose logs --tail 30 -f weboverlay
```

`Ctrl+C` beendet nur die Logansicht. Das Image führt beim Build automatisch
PHP-/Node-Unit-/HTTP-/MQTT- und JavaScript-Tests aus; ein Testfehler bricht den
Build ab. Abhängigkeiten werden exakt aus `composer.lock` installiert.
Kein Python in Websitebackend, Runtime, Healthcheck oder Backendtests.
Weder PHP/Composer noch Compiler oder Node-Pakete auf dem Pi-Host installieren.
PHP-CI 40365837026 bestätigt 16 Zustands-/Config-Fälle, IPC-Suite,
21 Transportfälle, vier MQTT-/HTTP-/Auth-/ACL-Szenarien, 28 JS-Tests und drei
Chromium-Suiten sowie non-root/readonly Runtime ohne Broker/Python. Installation
aus committed Lockfile und Bytevergleich des extrahierten Locks sind bestätigt.

Der Dienst bindet den Hostport standardmäßig **nur an `127.0.0.1:8080`**. Es werden
keine Firewall-, SSH-, WireGuard- oder Routereinstellungen verändert. Kein
HTTP-Login und kein TLS in dieser ersten Version: nicht ins Internet freigeben.

### Browserzugriff über vorhandenes SSH/WireGuard

Auf **deinem Rechner**, in einem separaten Terminal, nicht auf dem Pi:

```bash
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:8080:127.0.0.1:8080 'BENUTZER@PI-ADRESSE'
```

`BENUTZER@PI-ADRESSE` ist ein Platzhalter: denselben Benutzer und dieselbe
Pi-Adresse oder deinen vorhandenen SSH-Alias wie bei deiner üblichen
SSH-Verbindung über WireGuard einsetzen. Das tatsächliche Ziel nur lokal in
deiner SSH-Konfiguration/privaten Einrichtungsnotiz aufbewahren, nicht im Repository.
Keine neue öffentliche IP/Freigabe
einrichten. Terminal offen lassen und im Browser **http://127.0.0.1:8080** öffnen.
`Ctrl+C` beendet den Tunnel, nicht den Pi-Webdienst oder Reader.

Ist Port 8080 **auf deinem Rechner** belegt, links 8081 wählen:

```bash
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:8081:127.0.0.1:8080 'BENUTZER@PI-ADRESSE'
```

Dann http://127.0.0.1:8081 öffnen. Ist Port 8080 hingegen **auf dem Pi** belegt,
`WEB_PORT=8081` in der lokalen Weboverlay-`.env` setzen, Compose erneut starten
und auch das rechte Tunnelziel auf `127.0.0.1:8081` ändern. Vorhandene Dienste
nicht stoppen/ersetzen, um den Port frei zu machen.

**Anzeige erreichbar, Bedienung gesperrt?** Das rechte Tunnelziel muss der
tatsächlichen Docker-Bindung entsprechen. SSH leitet TCP weiter, ändert aber
nicht die Webadresse im Browser. `localhost`, `127.0.0.1`, ein anderer Port
oder ein Wechsel von HTTPS zu HTTP sind unterschiedliche Origins.
Die Beispiele oben zeigen den Anzeigezugriff, nicht automatisch die Bedienfreigabe.
Bei einer LAN-Bindung statt Loopback ist rechts im Tunnel die gebundene
LAN-Adresse nötig. Links bleibt der Tunnel auf Loopback beschränkt.

Für einen reinen Verbindungstest **auf dem Rechner mit dem Browser** bei
offenem Tunnel (Beispieladresse durch die tatsächlich genutzte Adresse ersetzen):

```bash
curl -q --noproxy '*' --silent --max-time 15 --output /dev/null --write-out 'HTTP %{http_code}\n' \
  http://127.0.0.1:8080/api/wallbox-control
```

`HTTP 000` ist kein HTTP-Status: curl hat keine HTTP-Antwort erhalten.
Auf dem Pi meint `localhost` den Pi selbst, nicht das lokale Ende des Tunnels.
Ein Aufruf dort prüft also weder den Tunnel noch die Browserfreigabe.
Auch ein erfolgreicher curl-Aufruf prüft nicht die Sitzung des Browsers.

Öffnest du die Übersicht als `http://localhost:8080`, kannst du genau diesen
Namen am selben IPv4-Tunnel prüfen, ohne dass die Namensauflösung auf IPv6
ausweicht. Der Vergleich ändert weder die Browseradresse noch die Freigabe:

```bash
curl -q --noproxy '*' --silent --max-time 15 --output /dev/null --write-out 'HTTP %{http_code}\n' \
  --resolve localhost:8080:127.0.0.1 http://localhost:8080/api/wallbox-control
```

Kommt bei einem Namen 403 und beim anderen 200, ist die Gegenstelle
erreichbar, akzeptiert aber nicht beide Namen. Das ist keine Aufforderung,
über die andere Adresse einen Befehl zu senden.

In den Browser-Entwicklertools unter Netzwerk die Übersicht neu laden und
nur den Status des GET auf `/api/wallbox-control` prüfen. Bei 403 die genutzte
Adresse samt Protokoll und Port lokal mit der freigegebenen
`WEB_CONTROL_ORIGIN` vergleichen (ohne explizite Vorgabe erbt Compose
`SETTINGS_EDITOR_ORIGIN`, sonst HTTP mit Bindeadresse und Port). Maßgeblich
ist der laufende Container, nicht ein noch nicht übernommener Entwurf.
Bei 503 ist die Bedienprüfung nicht verfügbar;
das allein beweist keinen Reader-Ausfall. Fehlt der GET, den Ladestatus von
`wallbox-control.js` prüfen. Bei 200 den sichtbaren Bedienhinweis beachten.
Keine Antwortinhalte, Cookies oder Header weitergeben. Keine Testbefehle senden,
keine Origin-Prüfung abschalten und keine zusätzlichen Ports freigeben.

#### Gleiche Webadresse im LAN und durch den SSH-Tunnel

Im vertrauenswürdigen LAN direkt die bereits freigegebene Webadresse
öffnen. Auch beim Tunnel muss **dieselbe Adresse in der Adressleiste**
stehen. Nur das TCP-Ziel auf dem Browserrechner wird umgeleitet. Dafür
weder die Container neu bauen noch eine zweite Origin erlauben.

Beispiel mit Dokumentationsadresse: Für `http://192.0.2.1:18080` und einen
bereits eingerichteten, nur lokal gebundenen SSH-Forward von `127.0.0.1:8080`
zum passenden HTTP-Endpunkt auf dem Pi. **Beide** Vorkommen der
Beispieladresse und die Ports an die eigene Konfiguration anpassen.
Nicht verwenden, wenn ein vorgeschriebener Proxy, PAC oder eine
Browserrichtlinie die Verbindung vermittelt. Keine Richtlinie abschalten.

1. Zuerst den SSH-Forward mit `ExitOnForwardFailure=yes` starten. Bei einem
   Bindefehler abbrechen, keinen fremden lokalen Dienst verwenden.
2. In einem zweiten Terminal auf dem Browserrechner nur für diese Seite ein
   separates Chromium-Profil öffnen (ggf. `helium` statt `chromium`):

   ```bash
   profil=$(mktemp -d) && chromium --user-data-dir="$profil" \
     --host-resolver-rules="MAP 192.0.2.1:18080 127.0.0.1:8080" \
     'http://192.0.2.1:18080/'
   ```

3. Unter **Network** beim Neuladen die Spalte **Remote address** einblenden.
   Für den Dokumentabruf und den GET `/api/wallbox-control` muss dort das
   lokale Tunnelende stehen, im Beispiel `127.0.0.1:8080`. Bei anderem
   Ziel, fehlendem Nachweis oder Zertifikatswarnung abbrechen. Ein 200
   allein beweist weder den Tunnelweg noch die Bedienbereitschaft.
   Bedienhinweis prüfen, **keinen Testbefehl senden**.
4. Das separate Browserfenster vollständig schließen, erst dann den
   Tunnel beenden. Nur das neu erzeugte Profil anschließend verwerfen.

Die Regel ist keine Netzwerksperre: Ein Browser, der sie ignoriert, kann
die Adresse direkt ansprechen. Nur in einem vertrauenswürdigen Netz ohne
Gefahr einer Adressverwechslung verwenden. Bei HTTPS muss der Tunnel zum
HTTPS-Endpunkt führen, das Zertifikat für den freigegebenen Namen im
separaten Profil vertrauenswürdig sein und die Regel den wirksamen Port
(normalerweise 443) enthalten. Kein Wechsel auf HTTP. SSH schützt nur
bis zum SSH-Server. Keine Host-, Origin- oder CSRF-Header umschreiben.

### Direkter Zugriff im vertrauenswürdigen LAN

Separat autorisierter Zugang ohne SSH-/WireGuard-Tunnel: **eine Einstellung in
der bestehenden Website-`.env`**, keine zusätzliche Compose-Datei oder Hilfsskripte.
Der Default bleibt localhost, damit ein Update nicht ungefragt andere Netze öffnet.
Kein HTTP-Login/TLS; andere erreichende LAN-Geräte können die Anzeige lesen.
Nicht für öffentliche/unvertrauenswürdige Netze verwenden, keine Router-
Portweiterleitung einrichten. Docker-Portfreigaben können UFW umgehen; eine
UFW-Regel allein ist keine verlässliche Zugriffsbeschränkung für Containerports.

Nach Repositoryupdate, aus `rasppi/weboverlay`, die vorhandene `.env` bearbeiten:

```bash
nano .env
```

Nur folgenden Wert ergänzen/anpassen; `PI-LAN-IP` durch die tatsächlich dem Pi
zugewiesene LAN-IPv4-Adresse ersetzen, nicht durch eine Docker-/VPN-Adresse:

```dotenv
WEB_BIND_ADDRESS=PI-LAN-IP
```

Bestehende MQTT-/DB-/Smartmeterwerte und Passwortdateien behalten. Adresse nur
lokal speichern, nie committen. `0.0.0.0` würde alle IPv4-Schnittstellen öffnen,
nicht nur LAN. Die konkrete LAN-Adresse muss beim Containerstart vorhanden sein;
ändert sie sich, `.env` aktualisieren. Die frühere Empfehlung mit separater
`compose.lan.yaml` und dynamischem Dateiliste-/Array-Skript ist nicht mehr nötig.
Eine eventuell vorhandene solche Datei nicht weiter mit `-f` einbeziehen; sie
muss nicht gelöscht werden. Keine fremden Konfigurationsdateien überschreiben.

Danach Website mit **derselben bisher genutzten History-/Auth-Auswahl** neu erstellen.
Bei der bereits eingerichteten SQL-Historie ohne MQTT-Auth-Datei:

```bash
docker compose -f compose.yaml -f compose.history.yaml up -d weboverlay
docker compose -f compose.yaml ps weboverlay
```

Mit bisher genutztem `compose.auth.yaml` dieses wie zuvor zusätzlich einbeziehen;
ohne SQL-Historie genügt der normale Basisaufruf. Keine Images neu bauen und
keine Datenbankmigration nötig: ausschließlich Docker-Portbindung. Kein Pi-
Neustart, kein Stoppen von Reader/Collector/DB/Broker, keine Hostpakete installieren.

Unter `PORTS` muss `PI-LAN-IP:8080->8080/tcp` stehen (beziehungsweise `WEB_PORT`).
Dann im LAN-Browser `http://PI-LAN-IP:8080` öffnen. Firewallfreigabe und Router-
Erreichbarkeit bei Bedarf gezielt prüfen, nicht wahllos weitere Ports öffnen.
Die localhost-Bindung wird damit ersetzt; für den bisherigen Tunnelbetrieb
`WEB_BIND_ADDRESS=127.0.0.1` setzen und denselben Compose-Aufruf wiederholen.
HTTP-Healthcheck im Container und MQTT-/SQL-/Hausdienste bleiben unverändert.
Ein Hostport-Eintrag allein ist noch kein bestätigter Browser-/LAN-Erreichbarkeitstest.

Projektinhaber meldet nach Merge von PR #49 und dieser vereinfachten Anleitung
am 2026-10-28 „funktioniert“. Damit ist direkter LAN-Websitezugriff laut Rückmeldung
bestätigt; keine unabhängig geprüfte Runtime-/API-/Zugriffsschutz-/Langzeitprüfung
und kein Agent-Deployment. Diese Rückmeldung bestätigt nicht zusätzlich die
gesonderte Schema-2-Migration oder abgeschlossene Kalenderverdichtung.

### Installierbare Handy-WebApp: lokales HTTPS und PWA

**Aktuell zurückgestellt:** Der Projektinhaber möchte die HTTPS-/Handyeinrichtung
vorerst nicht durchführen. Es ist kein Agent-Deployment erfolgt. HTTP bleibt
unverändert; die folgenden optionalen Schritte nur bei später gewünschter
Aktivierung verwenden. Die WebApp-Karte in Settings wurde auf Wunsch entfernt.
Manifest, Installationsicons und begrenzter Service Worker bleiben implementiert.
Android-/iOS-Installation und Zertifikatsvertrauen müssen anschließend auf den
tatsächlichen Handys bestätigt werden; Browser-CI ersetzt keinen Gerätetest.
PHP/Apache, MQTT-/Haus-Worker und MariaDB bleiben bestehen. Der weitergehende
inhaltliche Websiteumbau und Ladesteuerung sind davon getrennte Vorhaben.

**Voraussetzung für eine reguläre PWA mit Service Worker ist vertrauenswürdiges
HTTPS.** Der bisherige HTTP-LAN-Zugriff allein genügt nicht. Zunächst läuft alles
**nur lokal ohne Domain**: optionaler Caddy-Container im Profil `https`, eigene
lokale CA, Port 443/TCP → intern 8443 → Apache 8080. Keine Internet-Portweiterleitung,
kein zusätzlicher Broker/DB/VPN-/Clouddienst, keine Hostinstallation von Caddy oder
OpenSSL. Caddy ist non-root/readonly/cap-drop. Sein Upstream liegt im internen
Webnetz; nur Caddy verwendet zusätzlich die projektspezifische Bridge `https-bind`
ohne IP-Masquerading für die Veröffentlichung am konfigurierten Host. Eine
ausschließlich interne Docker-Verbindung veröffentlichte den Port unter Engine
29.1.3 nicht zuverlässig. Kein Anschluss des Proxys an MQTT oder DB. Nach einer
bewussten Neuerstellung `docker compose port https 8443` und den HTTPS-Abruf
von einem Client mit vertrauter CA prüfen. IPv4 ohne SNI wird durch explizites
`default_sni` unterstützt.

Das heißt nicht, dass jeder Homescreen-Eintrag HTTPS benötigt: Je nach Browser
kann auch eine HTTP-Seite als Verknüpfung/App-Fenster hinzugefügt werden. Das allein
beweist keine Service-Worker-/Offline-Unterstützung. Diese WebApp aktiviert ihre
PWA-Funktionen ausdrücklich nur über HTTPS. Die Browserausnahme für `localhost`
bezieht sich auf das Gerät selbst, nicht auf eine entfernte Pi-LAN-IP.

#### 1. Bestehende Websitekonfiguration beibehalten und HTTPS aktivieren

Nach Feature-Merge und Repositoryupdate aus `rasppi/weboverlay` die vorhandene
`.env` bearbeiten, nicht überschreiben. Für das bereits freigegebene LAN:

```dotenv
WEB_BIND_ADDRESS=PI-LAN-IP
COMPOSE_PROFILES=https
```

`PI-LAN-IP` durch die echte lokale IPv4-Adresse ersetzen. Bestehende MQTT-/DB-/
Smartmeterwerte und Passwortdateien behalten. `WEB_HTTPS_PORT=443` ist Default.
`WEB_TLS_HOST` darf leer bleiben: Die Zertifikatsidentität übernimmt dann
`WEB_BIND_ADDRESS`. Bei Bindung an `0.0.0.0` muss `WEB_TLS_HOST` ausdrücklich eine
erreichbare konkrete IP/ein DNS-Name sein; `0.0.0.0` ist keine Zertifikatsidentität.
Keine URLs, Ports, Pfade, Wildcards oder IPv6-Literale als `WEB_TLS_HOST` verwenden.

Mit bisheriger History-Auswahl den **gesamten Website-Stack ohne Dienstsuffix**
starten; dadurch startet das aktivierte HTTPS-Profil mit, ohne dritte Betriebsdatei:

```bash
docker compose -f compose.yaml -f compose.history.yaml up -d --build
docker compose -f compose.yaml -f compose.history.yaml ps
```

Falls bisher `compose.auth.yaml` verwendet wird, diese Datei wie bisher zusätzlich
einbeziehen. Ohne SQL-Historie den History-Schalter weglassen. Ein explizites
`up -d weboverlay` startet den unabhängigen HTTPS-Proxy **nicht** mit. Nur die
Websitekomponenten ändern sich; Reader/Collector/DB/Broker weiterlaufen lassen,
keine Migration oder Pi-Neustart nötig. Port 443 muss lokal frei/erreichbar sein;
Firewall nur bei Bedarf gezielt prüfen, keine pauschalen Netzwerkänderungen.
Docker-Portveröffentlichungen können UFW umgehen.

**Kompatibilität:** Die vorhandene HTTP-Veröffentlichung auf `WEB_PORT` bleibt
unverändert erreichbar. Es gibt keinen erzwungenen Redirect und kein HSTS;
die PWA ausschließlich über HTTPS verwenden. HTTPS ist kein Login/Zugriffsschutz.
Es ist keine öffentliche ACME-Ausstellung aktiviert, auch nicht bei einem DNS-Namen.
Das spätere Entfernen des Profilwerts beendet einen bereits laufenden Proxy nicht
automatisch. Zum Abschalten nur `https` mit derselben Compose-Dateiauswahl und
`--profile https stop https` stoppen; vorhandenen CA-Store behalten. Keine anderen
Dienste/Volumes herunterfahren oder löschen.

#### 2. Öffentliches CA-Zertifikat vertrauenswürdig zum Handy übertragen

Erst nach gesundem HTTPS-Container aus der bestehenden vertrauenswürdigen
SSH-/Docker-Verwaltung **nur das öffentliche Root-Zertifikat** exportieren:

```bash
umask 077
mkdir -p pwa-public-ca
docker compose -f compose.yaml -f compose.history.yaml cp \
  https:/data/caddy/pki/authorities/local/root.crt pwa-public-ca/evse-local-ca.crt
docker compose -f compose.yaml -f compose.history.yaml exec -T https \
  openssl x509 -in /data/caddy/pki/authorities/local/root.crt -noout -fingerprint -sha256
```

Für diese Verwaltungsaufrufe dieselbe bisherige Auth-/History-Dateiauswahl
beibehalten. Die ausgegebene SHA256-**Zertifikats**fingerprint ist nicht die
Prüfsumme der PEM-Datei. Das `.crt` über einen vertrauenswürdigen Weg vom Pi/PC
auf das Handy kopieren und Fingerprint vergleichen. Nicht aus einer ungeprüften
Browserwarnung oder einem fremden HTTP-Download eine CA übernehmen. Die Website
bietet absichtlich keinen CA-/Schlüsseldownload an.

- **Android:** Je nach Version unter Sicherheit/Datenschutz → Verschlüsselung/
  Anmeldedaten → Zertifikat installieren → **CA-Zertifikat** installieren.
  Nicht mit einem WLAN-/Clientzertifikat verwechseln. Danach aktuellen Chrome/
  geeigneten Browser öffnen. Menübezeichnungen und Installationsangebot variieren.
- **iPhone/iPad:** Zertifikat als Profil installieren (Einstellungen → Allgemein →
  VPN und Geräteverwaltung/geladenes Profil). Anschließend unter Allgemein → Info →
  **Zertifikatsvertrauenseinstellungen** das volle Vertrauen für diese Root-CA
  ausdrücklich aktivieren. Eine Profilinstallation allein genügt nicht immer.

Eine weggeklickte Browserwarnung ist **kein** verlässlicher PWA-Installationsweg.
Nur das öffentliche Zertifikat verteilen, **niemals `root.key` oder andere private
CA-Schlüssel**. Das persistente Volume `https-data` gehört zu diesem HTTPS-Dienst:
nicht löschen/neu initialisieren. Ein Containerneubau behält es; Verlust/Ersetzung
der CA erfordert eine neue Vertrauensinstallation auf allen Geräten. Eine Sicherung
dieses privaten CA-Stores ist vertraulich aufzubewahren, nicht ins Repository kopieren.

#### 3. HTTPS und Handyinstallation prüfen

Im Handy-Browser `https://PI-LAN-IP` öffnen (bei anderem HTTPS-Port mit `:PORT`).
Es darf keine Zertifikatswarnung bleiben. Das Installationsangebot des
Browsermenüs nutzen. Auf iOS in Safari Teilen → Zum Home-Bildschirm bzw.
Als Web-App öffnen. Android kann je nach Browser/Version/Vertrauensart eine
Installation oder einen Homescreen-Eintrag anbieten; eine native WebAPK-Erstellung
durch einen externen Browserdienst wird für private CA/LAN-Adressen nicht zugesichert.
App-Symbol, eigenständigen Start, Navigation, Theme und Live-Frische tatsächlich prüfen.

Der Service Worker registriert nur auf HTTPS in sicherem Kontext. Er speichert
ausschließlich freigegebene statische App-Dateien; `/api/*` und `/healthz` sind
network-only/no-store. Offline-Navigation zeigt eine ausdrücklich benannte
Offline-Seite statt eines zwischengespeicherten Dashboards. Bereits angezeigte
Livewerte müssen durch die bestehende Frischelogik verfallen, keine 0/Nein-Werte
erfinden. Keine Offline-Befehlsqueue, kein MQTT-/Hardwarezugriff im Browser.
Neue Worker warten regulär auf den Abschluss alter Clients statt laufende Seiten
mit `skipWaiting` ungefragt auf gemischte Scriptversionen umzuschalten.

#### Spätere Domainanbindung

`WEB_TLS_HOST` nimmt auch einen ASCII-DNS-Namen an; DNS auf den Pi dann gesondert
einrichten. Dieselbe lokale CA funktioniert dafür weiter, ohne Backend-/DB-/MQTT-
Umbau. Ein öffentlich vertrauenswürdiges Zertifikat/anderes Ausstellungsverfahren
ist eine spätere gesonderte Proxykonfiguration, **kein** bereits automatisierter
Domain-/ACME-Assistent. Eine Domain erteilt keine automatische Internetfreigabe.
Adresswechsel von IP/lokalem Namen zur
Domain ändert die Browser-Origin: eventuell PWA neu installieren und browserlokale
Präferenzen neu wählen; gespeicherte Messdaten auf dem Server bleiben erhalten.

Installation macht den Server außerhalb des LAN nicht automatisch erreichbar.
Kein Agent-Pi-Deployment, produktives Zertifikat oder echte Android-/iOS-Installation
als bewiesen behandeln; hierfür sind die Rückmeldungen des Betreibers erforderlich.
Docker-CI 40730086578 für 6c72193 besteht die bestehenden und neuen Prüfungen
einschließlich echter CA-Verifikation ohne Zertifikatsbypass, IPv4 ohne SNI,
Root-Persistenz, sicherem Kontext und PWA-Offline-/MQTT-Wiederkehr. Testsystem
Linux-amd64, kein Pi-ARM-/Handy-Installationsnachweis. Aktuelle Freigabe über PR #51.

### Haus-Smartmeter optional einrichten

Die Quelle muss vom vorhandenen Websitecontainer aus über das bestehende Netz
erreichbar sein. Keine neue Portfreigabe, kein Hostnetworking, keine Änderung an
WireGuard/Firewall oder dem MQTT-Broker. Ohne konfigurierte URL erfolgt keine
Smartmeterabfrage; die Übersicht zeigt **Nicht eingerichtet**, keine 0 W.

Im Verzeichnis `rasppi/weboverlay` eine vorhandene `.env` **beibehalten**;
falls noch keine existiert: `test -e .env || cp .env.example .env`.
Nur diese Zeilen lokal ergänzen/anpassen, MQTT-Credentials nicht überschreiben:

```dotenv
SMARTMETER_URL=http://SMARTMETER-ADRESSE/dev/powerValue.txt
SMARTMETER_POLL_SECONDS=2
SMARTMETER_TIMEOUT_SECONDS=2
SMARTMETER_STALE_SECONDS=10
```

`SMARTMETER-ADRESSE` durch die eigene bekannte Quelle ersetzen. Die tatsächliche
URL nur in der lokalen `.env` aufbewahren, nicht committen oder in Screenshots
der Konfiguration veröffentlichen. HTTP/HTTPS sind erlaubt; keine eingebetteten
Zugangsdaten, Fragmente oder Redirects. HTTPS-Zertifikatsprüfung bleibt aktiv.
Abfrageintervall 1–60 s, gesamter HTTP-Timeout 1–5 s, Frische 3–120 s;
Defaults 2/2/10 s. Frische sinnvoll größer als Intervall plus Timeout wählen.

Nach Merge/Pull mit vorhandenen Docker-Voraussetzungen neu bauen/starten:

```bash
docker compose -f compose.yaml up -d --build weboverlay
docker compose -f compose.yaml ps
docker compose -f compose.yaml exec -T weboverlay php -r 'echo file_get_contents("http://127.0.0.1:8080/api/smartmeter"), PHP_EOL;'
```

Der letzte Befehl liest nur den bereinigten API-Cache, keine Secrets oder
Deployment-URL. Ein eventuell bereits korrekt eingerichtetes Auth-Override wie
bisher beibehalten; ohne echte Passwortdatei nicht neu hinzufügen. `.env`
allein wird ohne Compose-Neuerstellung nicht an laufende Prozesse übernommen.

**Datenvertrag:** ASCII-Whitespace-Zahlenliste, mindestens sieben endliche
Zahlen, höchstens 4 KiB Body und 8 KiB Header. Genau **Index 6 / Wert 7** ist
Netzaustauschleistung in W: positiv Netzbezug, negativ Einspeisung; die ersten
drei Spannungen und weitere Felder werden nicht als Messgrößen übernommen.
Kein HTML-/Komma-/NaN-/Inf-Fallback, keine Ersatznull. Die Übersicht zeigt kW
und Richtung, getrennt von Wallboxleistung und verfügbarem Ladestrom.

`GET /api/smartmeter` liefert `schema_version`, `read_only`, `status`, `reason`,
`power_w`, `fetched_at`, `age_seconds`, `fresh_for_seconds` — nie die URL,
Rohantwort oder Credentials. Nur `live` enthält Leistung; `disabled`, `waiting`,
`stale`, `offline`, `read_error`, `clock_error` liefern `power_w=null`.
Die API-Zeitfelder beschreiben den HTTP-Abruf, nicht eine Gerätemesszeit.
Der Browser nutzt sie für den Frischeablauf, zeigt aber kein Abrufalter an.
Wiederholte gültige Antworten belegen Abruffrische, nicht
zwingend einen neuen Messwert im Gerät.

Der zweite PHP-Worker liest die Quelle unabhängig von MQTT und HTTP-Anfragen.
Privater Cache bis 8 KiB, separate stabile Lockdatei (max. 200 ms), atomarer
Austausch. Heartbeat alle 250 ms zwischen Abfragen, Auslauf nach max(3 s,
Timeout+1 s). Browser pollt auf Übersicht und Diagrammseite jede Sekunde und lässt Werte
auch ohne weitere API-Antworten auslaufen. Störungen blenden nur Hausleistung
aus; MQTT-/Wallboxanzeige bleibt unabhängig. Quelle nicht erreichbar: lokale
URL und bestehende Erreichbarkeit durch berechtigten Betreiber prüfen lassen,
keine ungefragten Netzwerkänderungen. DNS kann OS-bedingt verzögern; der
Supervisor erzwingt nach etwa 2 s das Ende verbliebener Kinder, Compose 10 s.

Kein Hauswert-Publish, keine SQL-/Diagrammaufzeichnung, DTSU666-Integration oder
Ladeautomation. Die bestehenden 16 Wallbox-Präferenzen ändern den Hausbereich
nicht. Docker-/Browsernachweis siehe oben; echter Pi-/Smartmeternachweis offen.

### Erwartete Anzeige und Frische

Die vier Navigationseinträge erscheinen in dieser Reihenfolge:

1. **Übersicht `/`**: Wirkleistung, Fahrzeug, Sessionenergie, Limit, Moduswahl,
   Wallbox-Bedienung und in Manuell das ESP32-Servoziel. Anforderung, ACK und
   tatsächliche Ladung unterscheiden: Stop-Rückmeldungen und unklare Ausgänge
   stehen oben bei **Stop**, andere Ergebnisse bei der Bedienung. Die Fahrzeugkarte
   zeigt den beobachteten Ladezustand. Phasen und Haus-Netzleistung
   folgen unter den Bedienelementen.
2. **Diagramme `/diagramme`**: Zeitraum wählen, dann Haus-Netzleistung und
   elektrische Wallbox-Kurven (Leistung, Ströme/Limit, Spannungen, Sessionenergie).
   Auf die Kurve tippen oder das Diagramm mit Tab fokussieren und mit ←/→
   erkunden. Pos1/Ende springen an die Ränder, Esc schließt die Wertanzeige.
3. **Diagnose `/diagnose`**: Frische, Verbindung, Zeitstempel und Lesefehler,
   dann **Wallbox-Diagnose**, **Phasenmessung** und **Stromlimit prüfen**.
   Darunter folgen Zeitwahl und Zustandskurven.
   Rein lesend: kein Start/Stop, RFID-Auftrag oder zusätzlicher Steuer-Inspect.
4. **Settings `/einstellungen`**: Ladeprofile, RFID-Karten, Dienstkonfiguration
   und Darstellung. Die vier Dienste stehen einzeln in geschlossenen Listen.
   Das kleine **ⓘ** zeigt die Feldhilfe nur, solange der Mauszeiger darauf steht;
   für Screenreader ist die Beschreibung dem Feld zugeordnet. Platzhalter sind
   Beispiele, keine Vorgaben. [Feldmatrix](#settings-feldmatrix). „Regeln speichern“
   sichert den Profilentwurf; „.env speichern“ ändert nur die gewählte Dienstdatei.
   RFID-Anlernen und Widerrufen sind dagegen ausdrückliche Geräteaktionen.

Auf schmalen Bildschirmen bis 740 CSS-Pixel sitzt die Navigation am unteren
Bildrand, der Themeschalter bleibt oben. **Systemdarstellung verwenden** in
Settings löscht nur die lokale Hell-/Dunkelwahl. Der alte GET-Link
`/wallbox` führt auf die Übersicht.

<details><summary>Historische Design- und Browserprüfungen (nicht das heutige Layout)</summary>

Das Theme entspricht „Compact / Dense“ nach Entwurf Nr. 8 in Hell/Dunkel:
kühle Graphitflächen, feine blau-graue Rahmen, 6-px-Kartenecken, zurückhaltende Verläufe/
Schatten, cyanfarbene Leistung, gefüllte mintfarbene Live-Badges und kräftigere
Schriftgewichte. Hell neutral-kühl. Die aktuelle Präzisierung ändert nur CSS-
Designwerte, keine Abstände/Größen/Grids/Breakpoints, HTML/JS oder Funktionen.
Design-CI 40499228102 für acce554 erfolgreich: 49 JS-Tests, alle fünf Chromium-
Suiten mit 30 Theme-/Settings-Fällen und vollständige Backend-/Runtime-Prüfungen.
Palette, unveränderte Layoutgeometrie und mindestens 4,5:1 Textkontrast auf
geprüften Flächen/Verlauf-Endpunkten bei 320/390/768/1440 px in Hell/Dunkel geprüft;
simulierte Bilder von Übersicht, Diagrammen und Settings angesehen. Kein neues
Pi-Deployment. Die Entwürfe sind nur Stilvorlagen;
keine Änderung von Sidebar,
vier Übersichtskarten, Messwerten oder Seitenaufteilung. PHP/API/MQTT und
Wallbox-Frischelogik unverändert, keine neuen Ports. Die Smartmeterkonfiguration
ist ein separat beauftragter Schritt (oben). Ein nativer **Schiebeschalter links
unten** wechselt Hell/Dunkel auf allen drei Seiten: beweglicher Sonne-/Mond-
Schieber mit LIGHT/DARK MODE (160×52 px, 42-px-Schieber). Am Desktop im Sidebar-
Fuß, mobil unten links fixiert; Leertaste schaltet, Fokusrahmen bleibt sichtbar.
**Settings mit Zahnrad unter Diagramme** führt zu `/einstellungen`, weiterhin
ein Platzhalter ohne Hardware-/Ladefunktionen. Wiederholte Untertitel und
Erklärblöcke sind reduziert, Messwerte/Status/Frische/aktive Warnungen bleiben.
Dort stellt **Systemdarstellung verwenden** den Standard wieder her.
**System** (Default) folgt weiterhin `prefers-color-scheme` einschließlich
späterer OS-Änderungen. Auswahl gilt beim Seitenwechsel/Neuladen browserlokal über
`evse-theme-v1` (nur light/dark, System entfernt den Schlüssel); keine Messwerte,
Zugangsdaten oder neuen Servereinstellungen. Bei blockiertem Speicher gilt die Wahl
für die aktuelle Seite und bleibt bei Pageshow erhalten, wenn Speichern scheiterte.
Ohne JavaScript bleiben Theme-Schalter/Reset deaktiviert; Systemfarben wirken.
Schiebeschalter-/Textbereinigungs-CI 40491901055 für 13b8a20 erfolgreich:
49 JS-Tests und alle fünf Chromium-Suiten mit 30 Theme-/Settings-Fällen,
nativer Checkbox, Schieberbewegung, Tastatur, Sidebar-Reihenfolge/Links-unten-
Position und geschützten Messwerten/Warnungen; Backend-/Runtime-Prüfungen ebenfalls
bestanden. 320/390/768/1440 px in Hell/Dunkel geprüft, simulierte Desktop-/Mobilbilder
angesehen; neue Pi-/Browserprüfung und Hauszählerkonfiguration offen. Historische
Symbolschalter-/Smartmeter-CI 40486476429 für 3c92398 erfolgreich (oben).
Historische Auswahlfeld-
CI 40375388768 für 53ce565 erfolgreich: 37 JS-Tests, vier Chromium-
Suiten einschließlich 22 Theme-Browserfällen sowie Backend-/Runtime-Prüfungen.
Erzwungene Hell-/Dunkelansicht mit simulierten Werten visuell geprüft;
kein Pi-Nachweis für die jetzigen Symbolschalter.
Update wie unten mit `docker compose up -d --build`, bei altem CSS Strg+F5.
Theme-CI 40369056814 für ff496f2 erfolgreich: beide Seiten in Hell/Dunkel bei
320/390/768/1440 px, Systemfarbwechsel, geprüfte Textkontraste und weiterhin
geschützte Status-/Warnungsanzeige. Desktop-/Mobilbilder mit simulierten Werten
visuell geprüft; kein tatsächlicher Pi-Nachweis.

</details>

**Diagramme** über die Navigation oder direkt **http://127.0.0.1:8080/diagramme**
öffnen (bei abweichendem Tunnelport entsprechend anpassen). Separate Seite,
gleicher Container/SSH-Tunnel, keine neue Freigabe. Zustandskurven separat auf
**http://127.0.0.1:8080/diagnose** öffnen.

Die Oberfläche zeigt Fahrzeuganschluss und tatsächliches Laden getrennt,
Phasenströme/-spannungen, Wirkleistung, Sessionenergie, Wallbox-Limit, Fehlercode
und Messzeit. Zusätzlich eigene **Netzleistung Haus** bei eingerichteter URL.
**Verfügbarer Gebäudestrom ist noch nicht berechnet**; die neue HTTP-Netzleistung
in W ist kein Ladestrom in A und keine DTSU666-Anbindung.
Die Wallbox-Verriegelung ist nicht der ESP32-Servo.
Diagramme und Diagnose senden keine Steuerbefehle. Start/Stop und Stromvorgabe
gibt es nur auf der Übersicht; eine freie Wallbox-Befehlseingabe gibt es nicht.

Messwerte erscheinen nur, wenn Brokerverbindung, `availability online`, ein
gültiges `status=ok`-Sample und dessen Frische zusammenpassen. Default maximal
10 s Samplealter, mehr als 5 s Zukunftsabweichung wird abgelehnt. Pi-/Reader-Uhr
müssen stimmen; große Zeitfehler nicht durch eine großzügige Frist kaschieren.
Readfehler, ungültige Payloads, fehlende Verfügbarkeit, Brokerverlust oder zu alte
Daten blenden die Messwerte aus. Unbekannte Anschluss-/Ladezustände sind nicht
`false`, sondern „Unbekannt“. Ein Wallbox-Fehlercode wird separat angezeigt;
eine funktionierende Datenverbindung bedeutet nicht fehlerfreie Hardware.

Der Browser fragt `/api/state` ungefähr jede Sekunde ab, verwirft Werte auch
bei API-Ausfall und lässt sie unabhängig von weiteren HTTP-Antworten ablaufen.
Eine unterbrochene Verbindung wird nicht zwingend sofort erkannt, aber alte
Messwerte bleiben nicht unbegrenzt als „aktuell“ sichtbar. Retained MQTT-Werte
werden nach Backend-Reconnect erst mit beiden Topics und gültiger Frische gezeigt.

### Diagramme und Messwerte auswählen

Die **Checkboxen direkt am jeweiligen Diagramm** schalten dessen Kurven ein/aus.
Die 16 Wallbox-Präferenzen gelten für die Kurven auf Diagramme und Diagnose,
nicht für aktuelle Messwerte. Auch bei vollständig abgewählten Kurven bleiben
Karte und Checkboxen zum Wiedereinschalten sichtbar. Die Diagnose zeigt oben
Verbindung, Restgültigkeit und Messzeit; ein zusätzlicher Alterszähler entfällt.
Aktive Fehlerwarnungen bleiben sichtbar. Periodentasten wählen Live/Stunde/Tag/Woche/Monat/Jahr/
Zeitraum, der Datumswähler passt sich an. Die große Verlaufshinweiskarte entfällt;
kurze Lade-/Fehler-/Unvollständigkeitsmeldungen bleiben erhalten.

**Haus-Netzleistung:** unabhängiger Live-Verlauf seit Öffnen der Diagrammseite,
signed kW (Bezug + / Einspeisung −), maximal 15 Minuten/1200 HTTP-Abrufe im RAM.
Neuladen leert ohne die zusätzliche Einrichtung unten diesen Verlauf. Optional
ergänzt ein getrenntes HOUSE-Archiv dauerhafte SQL-Daten und dieselben Kalenderperioden.
Eigene Checkbox, keine Erweiterung der 16 Wallbox-Präferenzen. Hausdiagramm vor
den elektrischen Wallbox-Kurven; ohne eingerichtetes Archiv keine erfundene Kalenderkurve.
Ausfälle/Nullwerte/Veraltung/Lifecycle-/Zeitbrüche erzeugen Lücken, keine Nullen.

**„Alle Kurven anzeigen“** bzw. **„Alle Diagnosekurven anzeigen“** schaltet nur
die Wallbox-Kurven der geöffneten Seite ein; andere Seite und Zeitfenster bleiben
erhalten. Auswahl/Live-Zeitfenster werden in diesem Browser im localStorage unter
`evse-display-v1` gespeichert, weder auf dem Pi noch kontoübergreifend.
Blockierter/defekter Browserspeicher darf die Anzeige nicht verhindern; dann
gelten Defaults beziehungsweise die Auswahl der geöffneten Seite. Zum vollständigen
Zurücksetzen ggf. nur diesen Eintrag in den Browser-Websitedaten löschen.
Keine Zugangsdaten oder Messwertverläufe werden im localStorage gespeichert.
Bei Rückkehr über Browser-Zurück/Vorwärts werden gespeicherte Einstellungen
erneut gelesen; ohne lesbaren Speicher bleiben temporäre Einstellungen erhalten.

Zeitverläufe nutzen native SVG, keine zusätzlichen Pakete/CDNs. Zeitfenster
**1, 5 oder 15 Minuten**, Default 5. Leistung kW, Strom A, Spannung V,
Sessionenergie kWh; Bool-Zustände zeigen Nein/Ja, unbekannte Zustände Lücken.
Codes/Rohwerte sind separate Stufendiagramme, keine physikalischen Messgrößen.
Skalierung erfolgt je Diagramm; Spannungen sind automatisch skaliert, die
Achsenwerte stehen links. Phasenkurven werden mit Farben und Linienstilen unterschieden.

Der Verlauf beginnt erst mit Öffnen der **Diagrammseite** und liegt ausschließlich
im RAM des Tabs (maximal 15 Minuten/1200 Zeitpunkte). Die Übersicht sammelt keinen
Diagrammverlauf. **Neuladen und Seitenwechsel leeren die Daten**, nicht die
Anzeigeauswahl; auch Rückkehr aus dem Browser-Seitencache startet neu.
Erste Messung: einzelner Punkt; eine Linie entsteht erst
mit weiteren verschiedenen Zeitmarken. Doppelte API-Antworten erzeugen keine
zusätzlichen Punkte; gleiche Sekunden-Zeitmarken behalten den zuletzt beobachteten
Wert, da Schema 1 keine Subsekunden unterscheidet. Kurze Zwischenwerte/Fehler
zwischen Browserabfragen können fehlen; dies ist kein lückenloses Datenarchiv.

Offline, Lesefehler, ungültige/veraltete Daten, Tabwechsel und unbekannte Werte
unterbrechen Kurven. Zeitabstände >10 s werden ebenfalls nicht verbunden;
eine rückwärts springende Browseruhr leert den Verlauf. Nach Wiederverbindung
werden keine Messungen rückwirkend nachgeladen oder Nullwerte erfunden.
**Historische Linien bleiben bei Offline sichtbar** und sind ausdrücklich als
historisch markiert; aktuelle Werte bleiben dann ausgeblendet. Maus über den
letzten Punkt zeigt dessen Wert/Zeit. Sessionenergie ist je Ladesitzung und
kann zurückgesetzt werden, nicht der Gesamtverbrauch.

Update des Basisprojekts ohne Zusatz-Overlays nach Merge, auf dem Pi. Im Bestand
stattdessen die vorhandene Datei-/Profilauswahl beibehalten (siehe Stack-Plan):

```bash
cd ~/EVSE-Control
git switch main
git pull --ff-only
cd rasppi/weboverlay
docker compose up -d --build
```

Reader/Broker weiterlaufen lassen. Bestehenden SSH-Tunnel wie oben nutzen und
die Seite neu laden; bei altem Browsercode notfalls mit Strg+F5 aktualisieren.
Keine neue Netzwerk-/SSH-Freigabe oder Host-Pakete erforderlich.

Nach dem Update auf `/` aktuelle Werte/Status prüfen, dann über **Diagramme**
wechseln: `/diagramme`, gleiches Status-/Warnungsband, Verlauf ab Seitenöffnung.
Dann **Diagnose** öffnen und die Zustandskurven prüfen. Eine Anzeigeoption ändern und zurück zur Übersicht
wechseln: die Auswahl bleibt, der Diagrammverlauf nicht. Mobilansicht ebenfalls
prüfen; unbekannte/offline Werte dürfen nicht als Null oder „Nein“ erscheinen.
Diese vollständige Prüffolge bleibt nach Updates sinnvoll; bestätigt ist bisher
die Live-Übersicht, nicht jeder hier beschriebene Fehler-/Bedienfall.

Historische Diagramm-CI der Python-Version [37204010318](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/37204010318)
bestätigt 21 Python-/MQTT-/HTTP-Tests, 27 JavaScript-Tests und beide Chromium-
Browsersuiten (Auswahl, Persistenz, Phasenspalten, mobile SVGs, Ausfalllücken).
Desktop-/Mobilbilder verwenden simulierte Werte; echten Pi-Empfang/Browserverlauf
separat prüfen, nicht aus diesen Screenshots ableiten.

Historische abschließende Dashboard-CI der Python-Version [37220843434](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/37220843434)
bestätigt 21 Python-/MQTT-/HTTP- und 28 JavaScript-Tests plus drei Chromium-Suiten:
beide Seiten in hell/dunkel bei 320/390/768/1440 px, Navigation/Tastatur, Auswahl,
geschützte Warnungen/Frische, CSP und blockierter Browserspeicher. Simulierte
Desktop-/Mobilbilder wurden geprüft; Seitencache-Rückkehr lädt gemeinsame
Einstellungen neu beziehungsweise bewahrt temporäre Auswahl bei blockiertem
Speicher. PR-CI `37221004357` ebenfalls erfolgreich. Zum damaligen Stand war die
echte Pi-Browserprüfung noch offen; die aktuelle Bestätigung steht unten.
PR #33 wurde durch den Projektinhaber gemergt; obige Updatefolge verwenden.

### Lokale Konfiguration und optionale Zugangsdaten

Die lokale Einrichtung bleibt möglich. Der [Settings-Editor](#settings-echte-env-dateibearbeitung-ohne-anmeldung-im-vertrauenswürdigen-lan)
bearbeitet nach Provisionierung freigegebene Felder der echten Dienstdateien.
Er zeigt keine Secretdateien an und startet keinen Container. Geänderte
Compose-Umgebungswerte brauchen eine bewusste Neuerstellung durch den Betreiber.

Eigene `.env` unter `rasppi/weboverlay/`, unabhängig von `rasppi/wallbox/.env`:

| Variable | Default / Bedeutung |
|---|---|
| `WEB_PORT` | `8080`, veröffentlichter Hostport |
| `WEB_BIND_ADDRESS` | `127.0.0.1`; für ausdrücklich gewünschten vertrauenswürdigen LAN-Zugriff lokale Pi-LAN-IPv4-Adresse, ohne zusätzliche Datei |
| `COMPOSE_PROFILES` | leer = HTTP wie bisher; `https` aktiviert zusätzlich den lokalen TLS-Proxy beim Start des gesamten Website-Stacks |
| `WEB_HTTPS_PORT` | `443`/TCP, nur bei HTTPS-Profil; kein öffentlicher Router-Port nötig |
| `WEB_TLS_HOST` | leer = Bindungs-IP; einzelne IPv4/DNS-Identität für interne CA, keine URL/Ports/Wildcards; DNS gegebenenfalls gesondert einrichten |
| `WEB_STALE_SECONDS` | `10`, zulässig 3–120 s; an Reader-Intervall anpassen |
| `MQTT_HOST`, `MQTT_PORT` | `mqtt-broker`, `1883` |
| `MQTT_TOPIC_PREFIX` | `evse/wallbox`, muss zum Reader passen |
| `MQTT_CLIENT_ID` | `evse-weboverlay`, **nicht** die Reader-Client-ID verwenden |
| `MQTT_USERNAME`, `MQTT_PASSWORD` | optional, lokal; Passwortdatei bevorzugen |
| `MQTT_PASSWORD_FILE` | gemounteter Containerpfad, mit Auth-Override gesetzt |

Nur Leserechte auf `<Präfix>/state` und `<Präfix>/availability` sind erforderlich;
der Dienst veröffentlicht selbst nichts. MQTT-Zugangsdaten bleiben im Backend
und gelangen nicht zum Browser. Ein Broker ohne diese Abonnementrechte liefert
keine aktuelle Anzeige. Bei Änderungen `docker compose up -d --force-recreate`.

Wenn euer Broker Authentifizierung benötigt: vorhandene Passwortdatei außerhalb
des Repositorys mit Passwort in der ersten Zeile verwenden. In der lokalen
`.env` `MQTT_USERNAME` und `MQTT_PASSWORD_HOST_FILE=/absoluter/host/pfad` setzen.
Die Datei muss für Container-UID **10001** lesbar sein (z. B. gezielt Eigentümer
10001 und Modus 0400 für eine eigens dafür angelegte Kopie setzen; nicht die
Broker-Datei ändern oder pauschal weltlesbar machen). Beispiel für diese Kopie:

```bash
sudo chown 10001:10001 /absoluter/host/pfad
sudo chmod 0400 /absoluter/host/pfad
docker compose -f compose.yaml -f compose.auth.yaml up -d --build
```

Platzhalter durch den echten Pfad ersetzen. Der Override mountet read-only nach
`/run/secrets/mqtt-password`; nicht beide Passwortmethoden kombinieren. Bei dieser
Betriebsart dieselben `-f`-Optionen auch für Updates/Logs/Stop verwenden. Keine
Secrets committen, in Chat posten oder als CLI-Argumente weitergeben.

### Diagnose, Tests und Update

Bei einem leeren Hausdiagramm zuerst zwischen Livequelle und SQL-Archiv
unterscheiden: Ein Livewert aus `/api/smartmeter` bestätigt keine Speicherung.
`/api/house-history` unterscheidet `disabled`, `unavailable` und `ok`; eine
erfolgreich leere Abfrage ist kein belegter Nullleistungsverlauf. Bei Bedarf
nur Status, `complete`, `progress` und Sample-/Bucketanzahlen weitergeben,
niemals `.env`, vollständige Containerkonfiguration oder private Quellen.
Aktivierung, übereinstimmende SQL-Quellkennung und getrennte Storagekonfiguration
stehen unter „Haus-Netzleistung dauerhaft aufzeichnen“. Bei Fehlern nach einem
erfolgreichen Abruf bleiben historische Kurven erhalten, werden aber als zuvor
geladen gekennzeichnet; die unabhängige Livekarte wird nicht dadurch aufgefrischt.

Im Verzeichnis `rasppi/weboverlay/`:

```bash
docker compose ps
docker compose logs --tail 50 weboverlay
docker compose exec -T weboverlay php -r '$ctx = stream_context_create(["http" => ["timeout" => 3]]); $body = file_get_contents("http://127.0.0.1:8080/api/state", false, $ctx); if ($body === false) { exit(1); } print($body . PHP_EOL);'
```

`/healthz` prüft nur die Webserver-Erreichbarkeit, nicht MQTT-/Wallbox-Verfügbarkeit.
Container „healthy“ und Oberfläche „offline“ widersprechen sich deshalb nicht.
Ein Broker-Ausfall darf den Webserver nicht in eine Neustartschleife treiben.
Bei „Warte auf Daten“ Präfix, Reader-Publishing, Broker-Abonnementrechte und Uhrzeit
prüfen. Für MQTT-Diagnose weiterhin den Subscriber aus Abschnitt 5 verwenden.

Tests unabhängig von Hardware wiederholen, vollständig in Docker:

```bash
docker build --target test -t evse-weboverlay-tests .
docker run --rm --entrypoint php evse-weboverlay-tests tests/unit.php
docker run --rm --entrypoint php evse-weboverlay-tests tests/shared.php
docker run --rm --entrypoint php evse-weboverlay-tests tests/transport.php
docker run --rm --entrypoint node evse-weboverlay-tests tests/integration.cjs
docker run --rm evse-weboverlay-tests node --test tests/frontend.test.cjs tests/charts.test.cjs
```

Update nach Git-Aktualisierung: `docker compose up -d --build`.
Stoppen: `docker compose down`. Das betrifft nur das Weboverlay, nicht Reader
oder vorhandenen Broker. Der Dienst speichert keinen serverseitigen Verlauf; nach Neustart
werden neue/retained Nachrichten erneut geprüft. Kein Datenbankdienst enthalten.
HTTP-Anfragen bauen keine MQTT-Verbindung auf; nur der eine PHP-CLI-Worker
verwendet die MQTT-Client-ID und schreibt Snapshot/Heartbeat. Prozess-/Compose-
Stopfristen begrenzen das Beenden, nicht eine erfolgreiche MQTT-Abmeldung.
Das Overlay veröffentlicht selbst nichts und
besitzt keinen Hardwareport, auch ein erzwungenes Beenden stoppt den Reader nicht.

Historische Docker-CI der Python-Version [37200290345](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/37200290345)
bestätigt 21 Python-/MQTT-/HTTP-Tests, 13 JavaScript-Tests und Chromium-Browsertests sowie das
gehärtete Laufzeit-Image ohne Broker. Desktop-/Mobil-Screenshots mit simulierten
Messwerten wurden geprüft; das ist kein Nachweis der Browseranzeige am echten Pi.
Browser-Regressionen prüfen auch Ablauf ohne Antwort, hängende/verspätete Requests,
Abort-Verhalten, simulierte Visibility-/Pageshow-Ereignisse, fehlende Fetch-
Parallelität und unveränderte Live-Region-Texte. Simulatorereignisse sind kein
vollständiger Nachweis aller Bfcache-/Suspend-Varianten jedes Browsers.

**Am 2026-10-26 vom Projektinhaber bestätigt:** Dienst läuft und zeigt Messwerte
im Browser; Screenshot der Live-Übersicht im Dark-Theme mit Messzeit 18:52:39,
MQTT online, Alter 1 s, 0 kW, Limit 6 A, angeschlossen/nicht ladend und
234,8/235,0/235,2 V. Bestätigte Momentaufnahme, keine unabhängige Messvalidierung.
Websitezugriff und bisheriges großes Auswahlfeld am 2026-10-27 erneut bestätigt.
**Weiter offen:** neue Symbolschalter/Haus-Smartmeter, weitere Diagramm-/Hellansicht-
und gezielte Ausfall-/Frischeprüfungen am Pi. Kein Agent-Deployment; automatische Tests
ersetzen diese Bedien-/Fehlerfallprüfung nicht.

### SQL-Verlauf optional einrichten

Separat beauftragt: PHP/PDO kann die letzten 15 Minuten gespeicherter Wallbox-
Telemetrie für die vorhandenen Diagramme lesen. Zeitfenster 1/5/15 Minuten,
Layout, Theme und Live-MQTT bleiben unverändert. Default deaktiviert; keine
Preise/Hausdaten, SQL-Schreibbefehle, Migration, neuen Worker oder Hostports.

**Reader-Status:** `smartReader` wurde über Socket und Docker-TCP
mit 1045 abgewiesen. Das ist ein Anmeldefehler vor der Tabellenabfrage, kein
Nachweis fehlender SELECT-Rechte. Einrichter muss exakten Namen, Passwortzuordnung
und Hostfreigabe klären. Keine Passwortversuche/Resets, Grantänderung durch `smart`
oder automatischer Writer-Fallback. **Danach ausdrücklich freigegebene Zwischenlösung:**
Der Projektinhaber erlaubt für den Anfang `smart` auch für die Historie. Das Konto
selbst bleibt überprivilegiert; nur die Websiteabfragen sind lesend und zusätzlich
durch eine Read-only-Transaktion begrenzt. Kein Least-Privilege-Nachweis behaupten.

Benötigt: vorhandene MariaDB/Schema 1 mit allen drei `evse_*`-Tabellen und den
Indizes `source_measurement`/`source_receipt`, laufender Collector für neue Daten,
bestehendes externes `evse-data` mit DB-Alias und ein freigegebenes Konto.
Empfohlen sind nur **SELECT auf diesen drei Tabellen**; Preis-/Provider-,
Schreib-, DDL-, globale oder weitergebbare Rechte sind nicht nötig. Die
Zwischenlösung mit `smart` hat mehr Rechte, die nicht ungefragt geändert werden.
Keine zweite DB,
Port-/Firewalländerung oder neue Hostabhängigkeit; PDO/mysqlnd nur im Docker-Build.

In `rasppi/weboverlay` vorhandene `.env` erhalten und nur lokal ergänzen:

```dotenv
HISTORY_DB_HOST=evse-database
HISTORY_DB_PORT=3306
HISTORY_DB_NAME=energyControl
HISTORY_DB_USERNAME=smart
DB_NETWORK=evse-data
HISTORY_DB_PASSWORD_HOST_FILE=/ABSOLUTER/PRIVATER/PFAD/history-reader-password.txt
```

Das Beispiel nutzt die bewusst gewählte Zwischenlösung. Zur späteren Härtung
den tatsächlich funktionierenden Leseaccount eintragen; `smartReader` bleibt
generischer Default, kein automatisch bestätigter Login. Name exakt
`energyControl`, nicht `energy_control`. Eigene Passwortdatei für Website-UID
10001 neu anlegen: Writer-Datei nicht direkt in die Website mounten, keine
vorhandenen fremden Secrets überschreiben.
Interaktive Bash; bei Rootless/Usernamespace vorher Host-UID-Mapping abgleichen:

```bash
(
  set +x
  set -e
  umask 077
  mkdir -p secrets
  chmod 700 secrets
  test ! -e secrets/history-reader-password.txt
  unset SECRET
  IFS= read -r -s -p 'Passwort des bewusst gewählten DB-Kontos: ' SECRET
  printf '\n'
  test -n "$SECRET"
  temporary="$(mktemp secrets/.history-reader.XXXXXXXX)"
  printf '%s\n' "$SECRET" > "$temporary"
  unset SECRET
  sudo chown 10001:10001 "$temporary"
  sudo chmod 0400 "$temporary"
  mv -n "$temporary" secrets/history-reader-password.txt
)
```

Alternativ darf für die ausdrücklich gewählte `smart`-Zwischenlösung eine eigene
geschützte Kopie der schon berechtigt eingerichteten Projektdatei erzeugt werden
(statt des obigen Eingabeblocks, nur ohne abweichendes UID-Mapping):

```bash
(
  set -e
  umask 077
  mkdir -p secrets
  chmod 700 secrets
  test ! -e secrets/history-reader-password.txt
  sudo install -o 10001 -g 10001 -m 0400 \
    ../storage/secrets/migration-password.txt \
    secrets/history-reader-password.txt
)
```

Dateiname bezeichnet den Lesezweck, nicht eingeschränkte Accountrechte. Kein
Auslesen anderer Infrastruktur-Secrets. Den absoluten lokalen Dateipfad in
`.env` eintragen, nicht posten. Dann
explizit mit zusätzlichem Overlay bauen/starten:

```bash
docker compose -f compose.yaml -f compose.history.yaml up -d --build weboverlay
docker compose -f compose.yaml -f compose.history.yaml ps
```

Bei bereits konfigurierter MQTT-Dateiauthentifizierung immer **beide** Overlays
nutzen und funktionierende MQTT-Secrets erhalten:

```bash
docker compose -f compose.yaml -f compose.auth.yaml -f compose.history.yaml \
  up -d --build weboverlay
```

`compose.history.yaml` aktiviert die Option, ergänzt nur den Websitebeitritt zum
bestehenden DB-Netz und den eigenen readonly Secretmount. Nur den Flag
`WEB_HISTORY_ENABLED` umzuschalten ersetzt Netzwerk/Mount nicht. Bei späteren
Aufrufen dieselbe Overlay-Auswahl verwenden. Apache/MQTT-/Haus-Worker bleiben
drei Prozesse; DB-Ausfall ist kein Livenessfehler und ändert `/api/state` nicht.
Bei späterem atomarem Austausch der Passwortdatei den Websitecontainer mit
derselben Overlay-Auswahl und `up -d --force-recreate weboverlay` neu erstellen:
Ein bestehender Einzeldatei-Bind-Mount kann sonst noch die alte Datei verwenden.
Dies betrifft nur die Website, nicht MariaDB/Collector oder deren gespeicherte Daten.

Unter `/diagramme` unterscheidet der vorhandene Hinweis geladene, unvollständige,
nicht verfügbare oder rein lokale Historie. Neuladen kann gespeicherte Punkte
wieder anzeigen; sie sind historisch, **nicht live**. Leerer Zeitraum bedeutet
nicht Nullleistung. API im Browser über den bestehenden Tunnel prüfen:
`/api/history?minutes=15` liefert `ok`/200, `disabled`/200 oder `unavailable`/503.
Keine Passwort-/Env-Dumps posten. Vertrag, Limits/Timeouts und konservative Lücken:
[Historien-API](documentation.md#history-api). Nach Merge von PR #46 und dieser Anleitung meldet
der Projektinhaber am 2026-10-27 „funktioniert“. Eine gezielte API-Ausgabe,
Reload-/Ausfallprüfung und Langzeitvalidierung wurden noch nicht vorgelegt;
keinen weitergehenden Produktionsnachweis oder Agent-Deployment behaupten.

Isolierte Tests, ausschließlich mit eigener Testdatei/Dummy-Accounts:

```bash
docker compose -f compose.history-test.yaml build history-tests
docker compose -f compose.history-test.yaml up --abort-on-container-exit \
  --exit-code-from history-tests
docker compose -f compose.history-test.yaml down --volumes
```

Diese reine Testdatei enthält einen flüchtigen MariaDB-11.8.8-Testserver, internes Netz
und keine Hostports/Produktivnetze. `down --volumes` nie gegen bestehende Infrastruktur
verwenden. Docker-CI und echte Pi-/Accounttests getrennt berichten.

HOUSE ergänzt zwei **ausschließlich isolierte Testdateien**, keine neuen
Produktions-Overlays. Sie verwenden temporäre Server, interne Netze ohne Hostports,
fest begrenzte Dummy-Accounts und niemals die echte `SMARTMETER_URL`/Produktionsdaten:

```bash
# Aus rasppi/weboverlay, nur für die oben beschriebenen Wegwerftests:
docker compose -f compose.house-api-test.yaml up --build --abort-on-container-exit --exit-code-from house-api-tests
docker compose -f compose.house-api-test.yaml down --volumes
docker compose -f compose.house-e2e-test.yaml build
docker compose -f compose.house-e2e-test.yaml up -d --wait --wait-timeout 90 collector
docker compose -f compose.house-e2e-test.yaml up --no-deps --abort-on-container-exit --exit-code-from assertions assertions
docker compose -f compose.house-e2e-test.yaml down --volumes
```

E2E prüft den direkten HTTP→Storage→SQL-Pfad mit HTTP-Simulator sowie die
gleichzeitige unabhängige Wallbox-MQTT-Aufzeichnung im selben Storageprozess.
Vorzeichen, 0/Fehler-NULL, Rollupfortschritt, getrennte Ausfälle/Recovery und
Shutdown prüfen; kein separater Hauspublisher. Die ursprünglichen Tests sowie
HOUSE-API/JS-/acht Browsersuiten und drei MariaDB-Matrixversionen bleiben erhalten.

### Haus-Netzleistung dauerhaft aufzeichnen (separates HOUSE-Schema)

**Vereinfachte Implementierung: ein vorhandener `storage`-Container übernimmt
HTTP-Erfassung, SQL-Speicherung und Hausverdichtung. Freigabehead und neue
Docker-Prüfnachweise: PR #55. Pi-Abnahme offen; keine Agent-Aktivierung.** Kein Hausprofil, kein Hauspublisher oder neuer
Brokerclient. Bestehende fünf `evse_house_*`-Tabellen und ihre Prüfsumme bleiben
unverändert; keine Wallbox-/Preis-/Provider-/Rawdaten ändern oder löschen.
Website weiterhin SELECT-only, frühere Hausmessungen werden nicht erfunden.

Voraussetzungen sind eine aktuelle geprüfte EVSE-Sicherung und vorhandene Netze,
DB-Secrets und Rechte. Migration: CREATE/SELECT/INSERT auf den neuen Tabellen.
Storage: SELECT auf HOUSE-Registry, SELECT/INSERT auf Samples/Events,
SELECT/INSERT/UPDATE auf Buckets/Work. Website: SELECT auf alle fünf Tabellen.
Keine zusätzliche MQTT-ACL oder neuen Accounts nötig. Vorhandene ausreichende
Rechte genügen; erlaubtes temporäres `smart` bleibt möglich, `smartReader`-1045
wird nicht repariert. Keine Credentials/Quelladresse in Git/Chat/Logs übernehmen.

**1. Lokal konfigurieren:** In `rasppi/storage/.env` dieselbe autorisierte
`SMARTMETER_URL` wie in der Website eintragen. Leer = keine Hausarchivierung.
Optional `SMARTMETER_POLL_SECONDS=2` (1–60) und
`SMARTMETER_TIMEOUT_SECONDS=2` (1–5). In der vorhandenen Website-`.env`
`WEB_HOUSE_HISTORY_ENABLED=1` setzen und deren bestehende `HISTORY_DB_*`-/Secret-
und `compose.history.yaml`-Auswahl behalten. Kein neues Compose-Profil.

Nur bei abweichender bisheriger Quellenkennung auf beiden Seiten
`HOUSE_HISTORY_SOURCE` identisch setzen. Default `evse/house`; bisheriges
`HOUSE_MQTT_TOPIC_PREFIX` bleibt Fallback für denselben SQL-Schlüssel, ohne
MQTT-Transport. Den Schlüssel nicht ändern, um bestehende Daten zu erhalten.

**Umstieg von bereits aktivierter PR-54-Aufteilung:** Noch **vor dem Update**
mit den alten Compose-Dateien und der bisherigen Dateiauswahl nur
`house-storage` im Storageverzeichnis und `house-publisher` im Websiteverzeichnis
mit `docker compose ... stop DIENST` stoppen. Andernfalls können zwei unabhängige
Schreiber dieselbe Quelle aufzeichnen beziehungsweise um den Workerlock konkurrieren.
Keine Volumes löschen, keine Broker-/Datenbankdienste stoppen. Nach dem Update
das nicht mehr benötigte `house-history` aus `COMPOSE_PROFILES` entfernen,
andere Profile wie `history`/`https` unverändert lassen. Wer die alte Aufteilung
nie gestartet hat, überspringt diesen Schritt.

**2. Bauen, Schema einmal explizit anlegen und bestehenden Storage aktualisieren:**
Vom Repositoryhauptverzeichnis, bei bisherigem Auth-Override dieselbe vorhandene
`-f`-Auswahl für **alle** Befehle erhalten:

```bash
cd rasppi/storage &&
docker compose build storage migrate &&
docker compose run --no-deps -T --interactive=false migrate --migrate-house &&
docker compose up -d storage
```

Bei bereits angelegtem HOUSE-Schema ist die Migration nur eine idempotente
Prüfung; keine neue Migration/Prüfsumme oder globale Schemaänderung. Sie ersetzt
**nicht** die koordinierte Wallbox-Schema-2-Aktivierung unten. Die normale
Storageneuerstellung unterbricht kurz die Aufnahme; retained ist kein Replay.

**3. Bestehende Website aktualisieren** (anschließend aus dem Storageverzeichnis):

```bash
cd ../weboverlay &&
docker compose -f compose.yaml -f compose.history.yaml build weboverlay &&
docker compose -f compose.yaml -f compose.history.yaml up -d weboverlay
```

Bisheriges `compose.auth.yaml` weiter mit angeben; kein `down` oder
`--remove-orphans`. Es entstehen keine weiteren Hauscontainer. Der bisherige
Website-Livepoller und der Storagepoller lesen unabhängig; ihre Zeitpunkte nicht
als dieselbe Messung zusammenführen. HTTPS bleibt zurückgestellt.

**4. Abnahme:** Bestehenden Storage gesund, neue SQL-Samples mit echtem Vorzeichen
und Zeitstempel sowie fortschreitende Minuten-/Stunden-/Tagesverdichtung prüfen.
`/api/house-history?minutes=15` und
`/api/house-history?period=day&date=2026-10-29&tz=Europe%2FVienna` enthalten nur
Hausdaten, keine Credentials/Quelladresse. Browser neu laden, Stunde/Tag/Woche/
Monat/Jahr wählen und MQTT-/Hausausfälle getrennt prüfen. Hausarchiv darf auch
bei nicht verfügbarem Wallboxarchiv laden. Historie ersetzt niemals Live-Frische.
NULL/Fehler/Ausfall/Retained/Neustart/Zeit- oder Sequenzbrüche bleiben Lücken;
echte 0 ist gültig. Keine Verbrauchsenergie aus Leistungs-Mittelwerten behaupten.

Materialisierte Jahresdaten vermeiden Jahres-Rohscans. Rawdaten und Verdichtungen
werden ohne automatische Löschfrist gespeichert. Quellenwechsel nicht still unter
demselben Präfix zusammenführen. Details: [HOUSE-Vertrag](documentation.md#house-history-contract).

**Sicherung nach HOUSE-Aktivierung:** Der spätere Schema-1-Beispieldump mit drei
EVSE-Tabellen enthält noch keine Hausdaten. Im bestehenden privaten Backupablauf
zusätzlich `evse_house_schema_versions`, `evse_house_samples`, `evse_house_events`,
`evse_house_buckets` und `evse_house_work` in denselben konsistenten Dump aufnehmen;
bei aktivem Wallboxschema 2 auch dessen drei `evse_history_*`-Tabellen erhalten.
Ein bereits schemaweiter Dump schließt diese Tabellen automatisch ein. Nicht
existierende optionale Tabellen nicht blind an den Schema-1-Befehl anhängen.
Dump privat aufbewahren, Kopie verifizieren und Restore ausschließlich in einem
isolierten Wegwerfserver testen; keine Produktionswiederherstellung oder Löschung.

### Minutenaufzeichnung und Aufbewahrung

**PR #57: Codehead979b148 Docker-geprüft, nicht produktiv aktiviert.**
Web40927845891/40927833069 und Storage40927845966 erfolgreich; Merge beim
Projektinhaber, Pi-Abnahme offen. Bestehende Daten und Quellen erhalten. Details zum neuen Daten- und
Verlustvertrag: [Minutenaufzeichnung und Aufbewahrung](documentation.md#minute-recording).
Nachfolgende Minimalrechtekorrektur4a35f26 bestätigt durch Storage40929786439
(181 Tests je MariaDB-Version, ausdrücklich ohne UPDATE an neuen Registry-/
Cutovertabellen). Aktuellen Gesamt-/Freigabestand über PR#57 prüfen.

Der bestehende Compose-Default bleibt für Updates `STORAGE_RECORDING_MODE=raw`,
damit ein Imageupdate nicht heimlich eine noch fehlende Migration voraussetzt.
Für die neue Minutenaufzeichnung bewusst `STORAGE_RECORDING_MODE=minute` in der
Storage-`.env` setzen. Die Beispielkonfiguration neuer Installationen verwendet
minute. Web-Liveerfassung und Readerintervall nicht auf 60 Sekunden verstellen.

Vor Aktivierung aktuelle Sicherung einschließlich aller vorhandenen EVSE-/HOUSE-
und Historytabellen erstellen und Rechte prüfen. Minutenmigration braucht
CREATE/SELECT/INSERT nur im freigegebenen EVSE-Bereich. Laufender Minutenwriter
braucht SELECT/INSERT an den drei neuen Tabellen, zusätzlich bestehende Workrechte;
Website SELECT an den neuen Tabellen. Für ausdrücklich konfigurierte Bereinigung
zusätzlich DELETE ausschließlich an betroffenen eigenen Mess-/Ereignis-/Bucket-/
Worktabellen. Keine Accountreparatur oder Erweiterung auf Preise/Provider.

Vor der Storage-Umschaltung zuerst die kompatible Website aktualisieren, damit
sie Schema3 versteht. Falls `history-rollup` bereits läuft, ihn vor der
Umschaltung stoppen und anschließend aus dem neuen Image neu erstellen;
keinen alten Rawworker über den Cutover weiterlaufen lassen.

Nach Merge/Freigabe, aus dem Repository-Hauptverzeichnis und mit
**derselben bisherigen Auth-/Compose-Dateiauswahl**:

```bash
cd rasppi/storage
docker compose build storage migrate
docker compose stop storage
docker compose run --no-deps -T --interactive=false migrate --migrate-minutes
# Erst nach erfolgreicher Migration und geänderter .env:
docker compose up -d --no-deps storage
```

Vorhandenen `history-rollup` ebenfalls aus dem neuen Image neu erstellen, wenn
die Wallbox-Kalenderhistorie bereits aktiviert ist; nicht ungefragt aktivieren:

```bash
docker compose up -d --no-deps history-rollup
```

Die zuvor aktualisierte Website muss sowohl Kalender- als auch kurze SQL-
Historienfenster verstehen. Nachlauf und einen vollständigen
Minutenabschluss abwarten. Geprüfte Minuten-/Stundenwerte, echte Unterbrechungen,
Reload, zwei unabhängige Quellen und unveränderte Livefrische abnehmen. Die
Stopphase kann Records verlieren; retained ersetzt keinen Verlauf. Keine
automatische Wiederholung einer fehlgeschlagenen Migration oder Datenlöschung.

Aufbewahrung in Storage-`.env` beziehungsweise später im freigegebenen Settings-
Editor: `STORAGE_RETENTION_MINUTE_DAYS`, `STORAGE_RETENTION_HOUR_DAYS`,
`STORAGE_RETENTION_DAY_DAYS`; jeweils `0` = unbegrenzt. Default ist ausdrücklich
keine automatische Löschung. Eine endliche Stundenfrist muss mindestens der
Minutenfrist entsprechen, eine endliche Tagesfrist mindestens der Stundenfrist;
bei unbegrenzter feinerer Stufe muss auch die gröbere unbegrenzt sein.
Fristverkürzung ist ein Löschauftrag für alte Werte der konfigurierten Quelle.
Backups und Anfangsbestand vorher prüfen, Wirkung nach Containerneuerstellung
kontrollieren. Bereinigung entfernt nicht die Datenbank und schrumpft keine
InnoDB-Datei zwangsweise; Platz wird intern wiederverwendet. Kein DROP/TRUNCATE,
kein `OPTIMIZE TABLE` oder Produktionsvolumeaustausch.

### Settings: echte Env-Dateibearbeitung ohne Anmeldung im vertrauenswürdigen LAN

Der neue Editor schreibt echte `.env`-Dateien, kein Browserstorage und kein
Konfigurationsdownload. **Am29.10.2026 ausdrücklich ohne Admin-Login freigegeben.**
Jeder Client, der die Website erreicht, kann nach Einrichtung Konfiguration
ändern; Origin-/CSRF-Prüfung ist keine Authentifizierung. Nur im vertrauenswürdigen
LAN/VPN, niemals öffentlich freigeben. HTTP schützt Konfigurationsübertragung
nicht vor Mitlesen im Netz. Keine neue Firewall-/Port-/TLS-Änderung impliziert.
Compose reicht `SETTINGS_EDITOR_ENABLED=1` und eine exakte Origin durch; ohne
sichere Dateibereitstellung bleibt der Zugriff fail-closed. Mit
`SETTINGS_EDITOR_ENABLED=0` in der Website-`.env` und Neuerstellung deaktivieren.
`/api/settings-env` verändert bei deaktiviertem Editor nichts und erlaubt nur
GET/HEAD. Bestehende Messdaten-/Historienendpunkte bleiben SELECT-only.

Implementierungsgrenze: Backend verwendet ausschließlich
`/run/evse-settings/{uart,wallbox,storage,weboverlay}/.env`. Dort dürfen nur vorab
bereitgestellte, von UID 10001 besessene Konfigurationsverzeichnisse liegen,
keine Repository- oder Secretverzeichnisse. Atomarer Dateiaustausch braucht
einen Verzeichnismount; ein einzelner `.env`-Bindmount ist dafür ungeeignet.
Die Einrichtung verbindet die bearbeiteten Dateien mit den tatsächlich durch
Compose verwendeten `.env`-Pfaden, keine unabhängigen Scheinkopien.

**Einmalig durch den Betreiber auf dem Pi** (vorher aktuelle lokale `.env`-Dateien
privat sichern, nicht ausgeben/committen; vorhandene Compose-/Auth-/Historyauswahl
beibehalten):

```bash
cd ~/EVSE-Control
git pull --ff-only
bash rasppi/weboverlay/docker/setup-settings.sh
cd rasppi/weboverlay
docker compose -f compose.yaml -f compose.history.yaml up -d --build weboverlay
```

Das Script baut das bestehende Websiteimage samt Docker-Tests und startet genau
einen beendeten Docker-Einrichtungsprozess ohne Netzwerk/Docker-Socket; es startet
oder stoppt keine Projektdienste. Nur dieser ausdrücklich aufgerufene Helfer läuft
als Containerroot mit CHOWN/FOWNER/DAC_OVERRIDE/FSETID, niemals `privileged`. Repository
ist darin read-only, ausschließlich `.evse-settings` schreibbar. Der Website-
Runtimecontainer bleibt UID10001, read-only/cap-drop, ohne Docker-Socket.

Bestehende Envdateien werden bytegenau nach
`.evse-settings/{uart,wallbox,storage,weboverlay}/.env` kopiert, Originale als
`.env.before-settings` mit0600 behalten und bisherige `.env`-Pfade auf diese Dateien
verlinkt. Fehlende Dateien beginnen leer (bestehende Compose-Defaults gelten).
Keine Secretdatei wird gelesen/kopiert, keine Werte ausgegeben. Abweichende bereits
vorhandene Zieldateien/unerwartete Links werden abgewiesen statt überschrieben;
wiederholter Aufruf erhält bearbeitete Daten. Konkurrierende manuelle Envänderungen
während Einrichtung vermeiden. Wrapper bei Konflikt stoppen lassen, keine Backups löschen.

Verzeichnisse gehören UID10001 und der **primären lokalen Gruppe des ausführenden
Betreibers**, Modus2750/setgid; Envdateien0640, Lock0600. Diese Gruppe darf
Konfiguration (auch Secrets) lesen, nicht schreiben. Nur eine vertrauenswürdige
Operatorgruppe verwenden. Der atomare Webeditor erhält die Gruppe bei Austausch,
sodass spätere Compose-Aufrufe dieselben Dateien lesen können. Keine Freigabe
ganzer Dienst-/Repository-/Secretverzeichnisse an die laufende Website.

Standardorigin ist exakt `http://WEB_BIND_ADDRESS:WEB_PORT`, nicht der Request-Host.
Bei Zugang über anderen Namen/HTTPS `SETTINGS_EDITOR_ORIGIN` explizit auf die
Browserorigin ohne abschließenden Slash setzen, danach nur Website neu erstellen.
Bei falscher Origin ist der Editor nicht verfügbar/403; das ist kein Anlass,
CSRF/Hostprüfungen auszubauen. Mit anderem SSH-Tunnel-/Originzugang vorher dessen
exakte Origin konfigurieren. Keine automatische Host-/Proxyvertrauensableitung.
Tests verwenden ausschließlich Wegwerfdateien im Docker-Testimage.

Bekannte Schlüssel werden typisiert validiert; unbekannte bestehende Zeilen und
Kommentare bleiben erhalten. Mehrzeiler, uneindeutige Duplikate, nicht unterstützte
Interpolation und Escapes werden abgewiesen statt verändert. Passwort-/URL-
Inhalte werden nicht an den Browser zurückgeliefert; leeres Passwortfeld behält
den bisherigen Wert, bewusstes Leeren ist separat. Mount-/Secretpfade und Profile
sind vorerst schreibgeschützt. Secretdateien werden weder gelesen noch ersetzt.
Revision und Lock verhindern überschreibende parallele Speichervorgänge.

**Speichern ist nicht Anwenden:** Neue Containerumgebung entsteht erst durch
Neuerstellung des betroffenen Containers, nicht `restart`. Es gibt keinen
Docker-Socket, automatischen Docker-Befehl oder Verwaltungscontainer in der
Website. Für den geprüften Betreiberplan gibt es einen [gemeinsamen Einstieg](#stack)
für Start und Stop. Broker und MariaDB bleiben extern.

### Kalender-/Jahresverlauf zusätzlich einrichten (optionales Schema 2)

Die Kalenderoberfläche begrenzt Datum/Stunde/ISO-Woche/Monat/Jahr und eigene
Zeiträume auf die Gegenwart. Beide Historien-APIs weisen zukünftige Perioden,
UTC-Anker oder eigene Endzeitpunkte nach jetzt mit400 ab. Der laufende Kalender-
zeitraum bleibt auswählbar; Weiter ist dort deaktiviert. Sein noch zukünftiger
Achsenrest enthält keine Messwerte und wird nicht als Datenbereich abgefragt.

**Bereits gespeicherte Wallbox-Intervalle bewusst neu verdichten:** Die aktuelle
Korrektur verhindert unnötige Lücken durch Online-Refreshnachrichten, numerische
Min/Max-Variation oder unbekannte andere Felder. Alte gespeicherte Gap-Metadaten
werden nicht vom Browser ignoriert oder beim Start still überschrieben.
Diese optionale Wartung ist **keine Voraussetzung für Liniendiagramme** und
wird nicht allein wegen sichtbarer Punkte empfohlen. Der Diagrammauftrag ändert
weder Aufzeichnung noch gespeicherte Verdichtung. Bekannte Ausfälle oder
fehlende Rohdaten dürfen nicht künstlich verbunden werden.
Nach Update des Storageimages und nur bei bereits aktivem Schema 2 kann der
Betreiber einen konkreten UTC-Bereich erneut vormerken (max. ein Kalenderjahr):

```bash
cd rasppi/storage
# Bisherige Auth-/Dateiauswahl auch hier erhalten, UTC-Grenzen bewusst anpassen.
docker compose run --no-deps -T --interactive=false storage --refresh-history \
  --history-from 2026-10-28T00:00:00Z --history-to 2026-10-30T00:00:00Z
docker compose up -d history-rollup
```

Dies markiert ausschließlich vorhandene Minutenbuckets des konfigurierten
Wallboxpräfixes in 256er-Seiten erneut dirty, ohne Raw-/Preis-/Provideränderung,
DDL oder Versionswechsel. Der reguläre Worker berechnet danach daraus Minute/
Stunde/Tag neu; neue Daten werden nicht erfunden. Wiederholung ist fachlich
idempotent; Abbruch lässt bereits abgeschlossene Seiten vorgemerkt, aktive Seite
wird zurückgerollt (Exitcode 130). Bis zum Abschluss bleiben vorhandene Lücken-
und Fortschrittsanzeigen konservativ. Kein HOUSE-Refresh und keine produktiv
ausgeführte Anweisung; erst mit freigegebenem, Docker-geprüftem Image anwenden.

**Neue optionale Erweiterung:** Docker-CI 40678971209 für c83b1cc erfolgreich,
reale Pi-Aktivierung noch offen. Erst nach Merge und Prüfung des freigegebenen
Standes aktivieren. Der bestehende Minutenverlauf
benötigt weiterhin nur Schema 1. Kalenderansichten für Stunde, Tag, ISO-Woche,
Monat, Jahr und eigenen Zeitraum lesen ausschließlich vorverdichtete Daten.
Ein Jahr ist die maximale **Anzeigespanne**, keine Aufbewahrungs-/Löschfrist.
Vor Beginn der Aufzeichnung existieren keine nachträglich erzeugten Messwerte;
vorhandene Strompreise sind keine Wallboxmessungen und werden nicht umgedeutet.

Voraussetzungen: funktionierender Schema-1-Collector, aktuelle Sicherung auch der
inzwischen aufgezeichneten EVSE-Rohdaten, ausdrücklich freigegebene additive
Migration und kompatible Website. Die alten Sicherungen vor Schema 1 enthalten
noch keine EVSE-Messungen. Bestehende `.env`, Netzwerkzuordnungen und geschützte
Passwortdateien **behalten**; keine neuen Accounts oder Grants automatisch ändern.
Ein eingeschränkter Website-Reader braucht zusätzlich SELECT auf den drei neuen
Tabellen; die ausdrücklich erlaubte temporäre `smart`-Konfiguration bleibt möglich.
Collector/Worker brauchen zusätzlich SELECT/INSERT/UPDATE ausschließlich an den
neuen eigenen Historytabellen. Original-Samples/Events bleiben append-only.

Die explizite `--migrate-history`-Migration erstellt ausschließlich
`evse_history_buckets`, `evse_history_work`, `evse_history_state` und registriert
Version 2 **zusätzlich** zu Version 1. Keine Umwandlung/Löschung der bestehenden
Mess-, Preis-/Providertabellen. Default-`--migrate` bleibt Schema 1; Laufzeit startet
keine DDL. Minuten-/Stunden-/Tagesverdichtung und resumierbarer Backfill laufen in
einem eigenen `history-rollup`-Container aus demselben Storageimage. Keine neue DB,
kein Broker, kein Hostport/Hardwarezugriff und kein vierter Websiteprozess.

**Reihenfolge ist zwingend:** Eine bereits mit Schema 1 verbundene alte
Collectorinstanz kennt die neuen Dirtymeldungen nicht. Deshalb erst die kompatible
Website bereitstellen, dann den Collector vor der Migration stoppen und aus dem
aktualisierten Image starten; den Worker niemals zuerst gegen den alten weiter-
laufenden Collector aktivieren. Die kurze Collectorpause kann eine Aufzeichnungslücke
verursachen, MQTT-retained ist kein Replay. Reader/Broker/MariaDB bleiben aktiv.

Nach Merge und sauberem Repositoryupdate, aus `rasppi/weboverlay`, zunächst nur
die aktualisierte Website mit **derselben bisherigen Overlayauswahl** bauen:

```bash
docker compose -f compose.yaml -f compose.history.yaml up -d --build weboverlay
```

Bei bereits genutzter MQTT-Dateiauthentifizierung wie bisher zusätzlich
`-f compose.auth.yaml` vor dem Historyoverlay verwenden. Nicht neu hinzufügen,
wenn keine passende lokale Konfiguration vorliegt. Die neue Website versteht
die Versionsmengen `{1}` und `{1,2}`; der alte Websitecode nur Schema 1.

Dann nach `rasppi/storage` wechseln. Auch dort vorhandene Auth-Overlays bei
Build/Start unverändert beibehalten. Jeden Block einzeln ausführen:

```bash
docker compose -f compose.yaml build storage
docker compose -f compose.yaml stop storage
```

Nur den Migrationsclient mit vorhandenem, berechtigtem Projektzugang starten;
bewusst **ohne `--rm`**, damit der Container prüfbar erhalten bleibt:

```bash
docker compose -f compose.yaml --profile tools run \
  --no-deps -T --interactive=false migrate --migrate-history
```

Nur bei erfolgreichem Abschluss und `storage: schema version 2 ready` fortfahren.
Bei Fehlern keine Version manuell registrieren, keine Tabellen/Volumes löschen;
erst die nicht geheimen Fehlermeldungen und die konkrete Schemaform prüfen.
Additive DDL ist nicht vollständig transaktional; erneuter Lauf prüft vorhandene
Teiltabellen statt sie zu ersetzen. Keine Host-Pakete installieren.

```bash
docker compose -f compose.yaml up -d storage
docker compose -f compose.yaml --profile history up -d history-rollup
docker compose -f compose.yaml --profile history ps
docker compose -f compose.yaml --profile history logs --tail 30 storage history-rollup
```

Das aktualisierte `storage` wird dabei neu gestartet und erkennt Schema 2, bevor
es neue Reads schreibt; neue Daten und Dirtymeldungen committen zusammen vor ACK.
Workerfehler pausieren keine Modbusabfragen und blockieren keine Collector-ACKs.
Orphan-Warnungen zu erhaltenen Migrationscontainern sind kein Aufräumauftrag;
**kein `--remove-orphans`, kein `down --volumes` gegen den Produktivstack.**

Website über den vorhandenen Tunnel öffnen, neu laden und unter `/diagramme`
die Ansicht und das Kalenderdatum wählen. „Jetzt“ springt in die aktuelle
gewählte Periode, Pfeile wechseln die Periode. Zeitzone ist ausdrücklich
`Europe/Vienna`; Sommerzeit-/Schalttage haben ihre tatsächlichen Grenzen.
Archivdaten verändern keine Live-Frische. Bei laufendem Backfill/Dirtyarbeit
bleiben unvollständige Intervalle als solche gekennzeichnet. `healthy` des Workers
bedeutet laufende DB-Verarbeitung, nicht abgeschlossenen Jahresbackfill.

Für größere Intervalle sind W/A/V stichprobengewichtete Mittel mit Min/Max-Spannen,
keine zugesicherten zeitgewichteten Energieintegrale. Sessionenergie ist der
letzte Sessionzähler, **kein Tages-/Jahresverbrauch**. Gemischte/fehlende Zustände
werden nicht zu konstantem „Nein“ oder Null. API und Grenzen:
[Kalendervertrag](documentation.md#history-range-contract). Reale Aktivierung/API-/Browser-
und Ausfallnachweise erst nach tatsächlicher Prüfung dokumentieren.

## 10. MQTT-Zustandsspeicherung in der vorhandenen MariaDB

**Erster Datenbankabschnitt:** Wallbox-Samples (auch Lesefehler) und Availability-
Beobachtungen speichern. Keine Ladesteuerung, SQL-Diagrammabfrage, RFID-/UART-
oder Zählerdaten. Haus-HTTP-Anzeige und Live-MQTT bleiben unabhängig; die separat
beauftragte optionale PHP-Historienabfrage der Website schreibt keine SQL-Daten.
Die Produktions-Compose startet **keinen DB-Server und keinen Broker**.

### Bestehende Datenbank prüfen, nicht ersetzen

**Bestätigter Stand vom 2026-10-27, anhand der vom Projektinhaber ausgeführten SQL-Abfragen:**

- Vorhandener Container **`maria_uno`**, Image `mariadb:lts`; SQL-Serverversion
  **11.8.8-MariaDB-ubu2404**, authentifizierter Account **`smart@%`**.
- Ziel ist ausdrücklich die vorhandene Datenbank **`energyControl`**. Der
  Projektinhaber hat eigene EVSE-Tabellen darin freigegeben. Die bisherigen
  Tabellen **`T_ELECTRICITYPRICE`** und **`T_ELECTRICITYPROVIDER`** samt Daten
  bleiben unverändert; keine Preis-/Providerintegration im Collector.
- `smart` besitzt `CREATE`, `SELECT`, `INSERT` und weitere Schema-Rechte in
  `energyControl`, aber global nur `USAGE`; keine weitergebbaren Rechte
  (`IS_GRANTABLE=NO`). Damit ist er für die freigegebene Initialmigration geeignet,
  nicht für die Benutzerprovisionierung. Als Collector-Login ist er stärker
  privilegiert als nötig; siehe bewusste Bestandskonto-Nutzung unten.
- Zugriff auf `mysql.global_priv` wurde abgewiesen; passwortloser Root-Socket-
  Zugang ebenfalls. Es gibt keinen bestätigten Adminzugang. `evse_control` war
  für `smart` nicht sichtbar, seine Nichtexistenz ist damit **nicht** bewiesen.
- Schema-default `utf8mb4` / `utf8mb4_uca1400_ai_ci` bestätigt. Bestand umfasst
  274.804 Preise für Hofer Strom/Awattar und 2 Anbieter; nicht als leere DB behandeln.
  Zeitformat/Preisskalierung und laufende Aktualisierung sind noch nicht geklärt.
- Bestandssicherung vor Migration auf Pi und PC mit SHA256 geprüft, isolierter
  Restore desselben MariaDB-Images ohne Netzwerk/Ports/Produktivvolume erfolgreich:
  274.804 Preise, 2 Anbieter. Testcontainer danach gestoppt. Dieser Snapshot enthält
  noch keine erst danach angelegten EVSE-Tabellen, keine Serveraccounts/-konfiguration.
- `evse-data` angelegt und vorhandene MariaDB zusätzlich mit Alias `evse-database`
  verbunden; bisheriges `bridge` beibehalten. Schema 1 angelegt, SQL zeigt alle fünf
  Tabellen und `applied_at=2026-10-27 17:13:09.298160` UTC. Preis-/Anbieterzahlen
  nach Migration unverändert.
- Collector mit bewusst gewähltem Bestandskonto `smart` produktiv: SQL zeigt
  207 Samples, Messzeit 17:44:23 UTC, 0 W, Limit 6,000 A und Phasenspannungen
  233,7/233,2/234,8 V. Das ist ein Empfangs-/Speichernachweis, kein Langzeit-,
  Ausfall-, unabhängiger Messvergleichs- oder abschließender Healthchecknachweis.
  `smartReader` ist laut Projektinhaber das Lesekonto; dessen Login/Grants wurden
  hier nicht geprüft, die gezeigten Kontrollen verwendeten `smart`.
- Offen: regelmäßige aktuelle Backups, ggf. Rechtehärtung und TLS-Nachweis.
  Alle genannten Pi-Schritte wurden vom Projektinhaber ausgeführt, nicht vom Agent.

**Für eine Wiederinstallation sind Container-, Account- und Schemanamen lokal
zu verifizieren.** `energyControl`/`smart` sind die bestätigte aktuelle Zuordnung,
keine fest eingebauten Namen: Compose/Code bleiben konfigurierbar. Der
unveränderte `.env.example`-Default `DB_NAME=evse_control` muss für diesen Ablauf
lokal auf **`energyControl`** geändert werden; Groß-/Kleinschreibung beibehalten.

Historisch wurde ein persistentes Volume nach `/var/lib/mysql` und das Standard-
netz `bridge` ohne Alias beobachtet. **Volume ist kein Backup.** Ursprüngliche
Startdefinition/Volumes erhalten, nicht ersetzen, neu initialisieren oder löschen.
Port 3306 war am Host gebunden; das belegt weder öffentliche Erreichbarkeit noch
Absicherung. Keine Änderung an Ports, Firewall oder WireGuard als Nebenwirkung.
Vor Einrichtung lokal auf dem Pi prüfen (keine vollständigen Inspect-/Env-Dumps):

```bash
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}'
docker inspect --format '{{.Config.Image}}' maria_uno
docker inspect --format '{{range $name, $network := .NetworkSettings.Networks}}{{printf "%s " $name}}{{json $network.Aliases}}{{println}}{{end}}' maria_uno
docker inspect --format '{{range .Mounts}}{{println .Type "->" .Destination}}{{end}}' maria_uno
```

Mit dem **berechtigt übergebenen** Passwort anmelden; `-p` fragt verdeckt ab.
Kein Passwort im Befehl, Chat, Repository oder Log; kein SSH-Passwort annehmen:

```bash
docker exec -e MYSQL_HISTFILE=/dev/null -it maria_uno \
  mariadb --no-defaults --protocol=socket -u smart -p
```

In dieser Konsole zunächst nur lesen:

```sql
SELECT CURRENT_USER() AS account, VERSION() AS version;
SELECT SCHEMA_NAME, DEFAULT_CHARACTER_SET_NAME, DEFAULT_COLLATION_NAME
FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = 'energyControl';
SHOW TABLES FROM energyControl;
SELECT GRANTEE, PRIVILEGE_TYPE, IS_GRANTABLE
FROM information_schema.USER_PRIVILEGES;
SELECT GRANTEE, TABLE_SCHEMA, PRIVILEGE_TYPE, IS_GRANTABLE
FROM information_schema.SCHEMA_PRIVILEGES;
```

**Vor Migration stoppen, wenn** Sicherung/Restore bzw. ausdrückliche Risikoakzeptanz
nicht geklärt ist, Ziel-/Rechte-
zuordnung abweicht, unerwartete `evse_*`-Tabellen existieren oder der Default-
Zeichensatz nicht **`utf8mb4`** ist. Die aktuelle SQL-Migration übernimmt für
Enums/Fehlertext den Datenbankdefault, die Verifikation verlangt UTF-8.
In einem geteilten Schema deshalb **kein pauschales `ALTER DATABASE` und kein
Ändern fremder Tabellen**; passende Einrichtung der neuen EVSE-Tabellen bzw.
ein eigenes UTF-8-Schema erst gesondert abstimmen. Ein bloßes `SET NAMES` löst
eine abweichende Tabellencodierung nicht.

`smart` braucht für diese Migration keinen Zugriff auf `mysql.global_priv`,
kein `CREATE USER` und kein `GRANT`. Die Benutzerprovisionierung bleibt Aufgabe
eines berechtigten Betreibers. Weder `SHOW CREATE USER` noch ungefilterte Grants/
Inspect-/Env-/Secret-Ausgaben in Chat oder Repository übernehmen; sie können
Passwort-Hashes oder andere Secrets enthalten. Keine weiteren Root-Passwort-
versuche, neue Root-Freigabe oder Recovery/Reset ohne separaten Auftrag.

Der `lts`-Tag ist keine feste Versionsangabe: bestehenden Server nicht zum Prüfen
neu erstellen/upgraden. SQL-Version ist jetzt authentifiziert bestätigt.
CI [37212624186](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/37212624186)
bestätigt je 39 Tests + Runtime unter 10.11.19, exakt **11.8.8** und 11.8.9.
Der rollende `11.8`-Tag bezeichnet nicht zwingend die bestätigte installierte 11.8.8;
CI ist amd64 und kein echter Pi-ARM64-/Migrationsnachweis. Andere Versionen erst
prüfen, niemals bestehenden Server/Volumes zum Erfüllen der Versionsangabe ersetzen.
Keine globalen SQL-Settings, WireGuard/SSH, Portfreigaben oder fremden Tabellen ändern.
Dieser Schritt bietet kein DB-/MQTT-TLS; falls vorhandene DB TLS verlangt,
Unterstützung vor Deployment ergänzen, nicht die Serverpflicht deaktivieren.

### Docker-Netzwerk und Alias

Collector benötigt das vorhandene `evse-mqtt` für `mqtt-broker` und ein **externes
DB-Netzwerk**. MariaDB muss nicht im MQTT-Netz stehen. Entweder geeignetes bestehendes
DB-Netz als `DB_NETWORK` verwenden oder nach Prüfung ein eigenes `evse-data`
vorbereiten. Beispiel für die bewusste manuelle Vorbereitung, nicht automatisch
von Compose ausgeführt:

```bash
docker network inspect evse-data
# Nur wenn es noch nicht existiert und dieses Netzwerk gewünscht ist:
docker network create evse-data
# Nur wenn MariaDB noch nicht dort mit passendem Alias verbunden ist:
docker network connect --alias evse-database evse-data maria_uno
```

`DB_HOST=evse-database` gilt nur nach dieser tatsächlichen Aliaszuordnung;
alternativ vorhandenen erreichbaren DB-Alias eintragen. `127.0.0.1` im Collector
ist nicht MariaDB/Pi-Localhost. Kein neues Host-Portmapping erforderlich.
Manuelle Netzwerkzuordnung überlebt Containerneustart, nicht dessen Neuerstellung.
Die ursprüngliche MariaDB-Compose muss später dasselbe externe Netz/Alias pflegen;
deren bisher unbekannte Definition/Volumes keinesfalls durch Beispiel-Compose ersetzen.
Netzwerk und Alias wurden auf diesem Pi inzwischen wie oben eingerichtet.
Bei Wiederinstallation zuerst aktuellen Stand prüfen, nicht doppelt verbinden;
ein Socket-Login allein bestätigt keinen SQL-Zugang aus dem Clientnetzwerk.

### Aufbau innerhalb von energyControl

Die vorhandenen Preis-/Providertabellen werden **weder umgebaut noch gelöscht**.
Schema-Version 1 ergänzt genau drei unabhängig benannte Tabellen:

| Tabelle | Zweck und wesentliche Struktur |
|---|---|
| `energyControl.evse_schema_versions` | `version INT` als Primärschlüssel und `applied_at DATETIME(6)` in UTC; nach erfolgreicher Initialmigration genau Version `1`. |
| `energyControl.evse_wallbox_samples` | Wallbox-Sample, `id BIGINT UNSIGNED AUTO_INCREMENT`, Quellpräfix `VARBINARY(240)`, normalisierter Payload-Hash `BINARY(32)`; UNIQUE auf `(source, payload_sha256)`. |
| `energyControl.evse_ingest_events` | Collector-/Broker-/Availability-/Lückenereignisse mit UUID `BINARY(16)` als Primärschlüssel, Quelle, UTC-Empfangszeit, Typ, nullable Availability, Retained-Flag und bereinigtem JSON. |

Die Sample-Tabelle enthält getrennte `measured_at`, `received_at` und nullable
`last_success_at` (`DATETIME(6)`, UTC), Retained-Flag, `status=ok|error` und nullable
`communication_error`. Die 16 Wallbox-Messwerte bleiben typisiert und nullable:

- Stromlimit und drei Phasenströme: `DECIMAL(14,3)` in **A**.
- Drei Phasenspannungen: `DECIMAL(14,1)` in **V**.
- Wirkleistung und Sessionenergie: `INT UNSIGNED` in **W / Wh**.
- Anschluss, tatsächliches Laden und Unter-Sollstrom-Flag: nullable Booleans.
- Fehler-/Ladezustands-/Roh-/Buchsenverriegelungscodes: nullable `INT UNSIGNED`.
- `payload_json` bzw. `details_json`: `LONGTEXT utf8mb4_bin` mit `JSON_VALID`-
  Prüfung. Quelle/Hashes bleiben binär; keine sprachabhängige Deduplizierung.

Alle drei Tabellen sind **InnoDB**. Indizes unterstützen Quell-/Messzeit- und
Empfangszeitabfragen. Keine Fremdschlüssel zu den Preis-/Providertabellen,
keine Ladefreigabe-/RFID-/Ladesessiontabellen und keine HTTP-Haus-Smartmeterdaten.
Die kanonischen Definitionen liegen in `rasppi/storage/migrations/001_initial.sql`
und `storage/database.py` (Versionstabelle/Verifikation); nicht per Hand eine
abweichende zweite SQL-Definition pflegen oder nur eine Versionszeile eintragen.

### Einrichtungskonto und späterer Collector-Account

Für die aktuelle Initialmigration **`DB_MIGRATION_USERNAME=smart`** und
**`DB_NAME=energyControl`** setzen. Sein berechtigtes Passwort bleibt lokal.
Die Migration nutzt ausschließlich `CREATE`, `SELECT`, `INSERT` an den eigenen
`evse_*`-Tabellen; sie erteilt keine Rechte und erstellt keine Datenbank/Accounts.
`smart` besitzt zusätzliche ALTER-/DROP-/DELETE-Rechte. **Empfohlen** sind nur
die unten genannten Minimalrechte. Der Projektinhaber hat klargestellt, dass
`smart`/`smartReader` für dieses Projekt eingerichtet wurden und bewusst die
vorhandenen Konten gewählt: aktuell `DB_USERNAME=smart`, Lesen vorgesehen über
`smartReader`. Ein neuer Account ist keine technische Voraussetzung. Bestehende
Rechte nicht ungefragt ändern, da andere Dienste/Migration sie benötigen können.
Der Collector führt zur Laufzeit nur SELECT/INSERT aus, verhindert mit diesem
überprivilegierten Account aber nicht jeden denkbaren Lösch-/DDL-Missbrauch.
Ein reiner Leseaccount reicht zum Speichern nicht.

Für einen separaten minimal berechtigten Collector-Account kann ein berechtigter
Betreiber beispielsweise `evse_storage` bereitstellen. Dafür reichen nach Migration
SELECT auf `evse_schema_versions` und SELECT/INSERT auf den beiden Datentabellen;
keine Rechte auf `T_ELECTRICITYPRICE`/`T_ELECTRICITYPROVIDER` oder andere Daten.
Die SQL-Beispiele stehen nach dem Migrationsschritt. `smart` hat kein GRANT-Recht
und darf diesen Schritt nicht stellvertretend durch Passwort-/Root-Versuche lösen.

Für eine andere Installation bleibt ein eigenes Schema `evse_control` möglich:
ein berechtigter Betreiber legt es in `utf8mb4` an und provisioniert einen
Migrationsaccount mit SELECT/INSERT/CREATE sowie den eingeschränkten Collector-
Account. Diese alternative Admin-Einrichtung ist **kein** erforderlicher oder
bereits erfolgreicher Schritt für den aktuell freigegebenen `energyControl`-Weg.

### Konfiguration und Passwortdateien

Auf dem Pi nach Merge im Repository-Hauptverzeichnis; vorhandene `.env` erhalten:

```bash
git switch main
git pull --ff-only
cd rasppi/storage
test -e .env || cp .env.example .env
umask 077
mkdir -p secrets
chmod 700 secrets
```

`.env` lokal editieren: verifizierte `DB_HOST`, `DB_NETWORK`, `DB_PORT`, `DB_NAME`,
Accounts und ggf. MQTT-Benutzer. Für den aktuellen Zielaufbau (Host/Alias erst
nach tatsächlicher Netzwerkprüfung übernehmen):

```dotenv
DB_HOST=evse-database
DB_NETWORK=evse-data
DB_PORT=3306
DB_NAME=energyControl
DB_MIGRATION_USERNAME=smart
DB_USERNAME=smart
```

Das Beispiel folgt der bewussten Nutzung des Bestandskontos. Für Minimalrechte
stattdessen den tatsächlich bereitgestellten eigenen Writer eintragen;
`evse_storage` ist bisher kein bestätigter Login. Compose-/Code-Defaults bleiben
`evse_control`/`evse_storage`/`evse_migrator`; nur lokale Konfiguration anpassen.
Keine Passwörter in `.env` erforderlich, keine bestehenden MQTT-Werte überschreiben.
`MQTT_CLIENT_ID=evse-storage` muss sich vom Reader/Overlay und jedem anderen
laufenden Client unterscheiden. Präfix muss dem Reader entsprechen; keine Wildcards.

**Für die reine Migration zunächst nur** die eigene Migrations-Passwortdatei
mit dem berechtigt übergebenen Passwort für `smart` anlegen. Noch keine Runtime-
Datei mit demselben Passwort erzeugen und `storage` noch nicht starten.
Vor den `chown`-Beispielen die Host-UID-Zuordnung prüfen: `10001:10001` gilt für
den unveränderten Dockerbetrieb ohne abweichendes Rootless-/Usernamespace-Mapping.
Interaktive Bash, ohne Passwort in Shell-Argumenten/History oder Debug-Ausgabe:

```bash
set +x
umask 077
IFS= read -r -s -p 'Passwort des Einrichtungskontos: ' SECRET; printf '\n'
printf '%s\n' "$SECRET" > secrets/migration-password.new
unset SECRET
sudo chown 10001:10001 secrets/migration-password.new
sudo chmod 0400 secrets/migration-password.new
mv -f secrets/migration-password.new secrets/migration-password.txt
```

Bei Rootless-/Usernamespace-Docker die entsprechende Host-UID-Zuordnung prüfen.
Dateien werden einzeln readonly gemountet und müssen für Container-UID **10001**
lesbar sein. Nie bestehende Broker-/DB-Passwortdateien chmod/chownen oder Secrets
weltlesbar machen. Zum späteren Ersetzen ggf. eine neue Datei im geschützten
Verzeichnis schreiben, berechtigen und austauschen, nicht fremde Dateien verändern.
Leere/zu große Dateien, mehrzeilige Passwörter und parallele ENV-/FILE-Angabe
werden abgelehnt. `secrets/`, `.env`, `backups/` sind ausgeschlossen aus Git/Build.
Wurde eine Secretdatei durch Umbenennen ausgetauscht, den betroffenen **EVSE-
Clientcontainer** neu erstellen, damit sein Bind-Mount die neue Datei verwendet;
kein Neustart/Neuanlegen von MariaDB nötig. Keine Dateiinhalte zur Diagnose ausgeben.

Bei MQTT-Passwort ebenfalls eine **eigene** `secrets/mqtt-password.txt` mit diesen
Berechtigungen vorbereiten und `MQTT_USERNAME` setzen. Ab dann alle Runtime-
Aufrufe mit `docker compose -f compose.yaml -f compose.auth.yaml …` ausführen.
Ohne Passwortdatei Basis-Compose verwenden; anonymous Brokerzugang bleibt nur
eine bestehende Konfiguration, kein Sicherheitsnachweis.

### Explizite Migration, anschließend SQL-Prüfung

```bash
docker compose -f compose.yaml build storage
docker compose -f compose.yaml --profile tools run \
  --no-deps -T --interactive=false migrate
```

Migration muss erfolgreich `schema version 1 ready` melden (stderr), Exitcode 0.
Sie erstellt nur `evse_schema_versions`, `evse_wallbox_samples`, `evse_ingest_events`
im konfigurierten Schema; keine Datenbank/Accounts und keine fremden Tabellen.
Ein DB-Lock verhindert parallele Migration. Wiederholung von Version 1 ist
idempotent. MariaDB-DDL ist nicht komplett transaktional: nach Teilabbruch dieselbe
Version kontrolliert erneut ausführen, keine fremden Tabellen manuell löschen.
Andere registrierte Versionen werden abgelehnt, nicht automatisch überschrieben.
Engine, Spaltentypen, Nullability und Unique-Identitäten werden vor Bestätigung
geprüft; bereits bestehende inkompatible Tabellen führen zum Abbruch. Nicht einfach
die Versionszeile manuell eintragen. Während Schemaänderungen Collector stoppen,
Reader/Broker können weiterlaufen; spätere Versionen verlangen eigene Migrationen.
Die **Migrations-Passwortdatei** kann danach geschützt/offline verwahrt werden;
der laufende Collector mountet sie nicht. Die SQL-Migrationsdatei bleibt im Image.

Mit dem Einrichtungskonto in der vorhandenen MariaDB prüfen:

```sql
SHOW TABLES FROM energyControl;
SELECT version, applied_at FROM energyControl.evse_schema_versions;
SELECT COUNT(*) AS samples FROM energyControl.evse_wallbox_samples;
SELECT COUNT(*) AS events FROM energyControl.evse_ingest_events;
```

Erwartet nach erster erfolgreicher Einrichtung: die beiden alten Tabellen plus
die drei `evse_*`-Tabellen, Schema-Version 1. Leere Sample-/Eventtabellen vor dem
ersten Collector-Start sind normal. Die alten Tabellen bleiben bestehen; ihre
Daten werden nicht als Nachweis einer erfolgreichen EVSE-Aufzeichnung verwendet.
Dieser Aufbau wurde auf dem Pi wie oben bestätigt. Der einmalige
Migrationscontainer bleibt absichtlich zur Kontrolle erhalten: kein `--rm`.
Spätere Orphan-Warnung bezeichnet diesen behaltenen Einmalcontainer; nicht
ungefragt `--remove-orphans`/`down --volumes` zur Bereinigung verwenden.

### Writer wählen, dann Collector starten

Für den **aktuell gewählten Bestandsaccount `smart`** kann dessen bereits
funktionierende Migrations-Passwortdatei in eine eigene Runtime-Datei kopiert
werden. Das ist kein Lesen/Übernehmen fremder Einrichtungs-Secrets. Nur im
Standard-Docker ohne abweichendes UID-Mapping, mit den oben geprüften Rechten:

```bash
(
  set -e
  if [ -e secrets/db-password.txt ]; then
    echo 'Datei existiert bereits; nicht überschreiben, zuerst Zuordnung prüfen.'
    exit 1
  fi
  sudo install -o 10001 -g 10001 -m 0400 \
    secrets/migration-password.txt secrets/db-password.txt
)
```

Wenn diese Bestandskonto-Option gewählt wurde, **keinen neuen Account anlegen**
und direkt zum Startblock unten gehen. Die nächste Option samt neuer
Passworteingabe gilt nur für einen gesondert beauftragten Minimalrechte-Account:

<details>
<summary>Optional: eigener Writer mit minimalen Tabellenrechten</summary>

**Nur ein dazu berechtigter Betreiber**, nicht `smart`, legt den separaten
Collector-Account über sein geschütztes Adminverfahren an. Vorhandene gleichnamige
Accounts zuerst prüfen, keine fremden Passwörter ändern. Beispiel-SQL erst nach
erfolgreicher Migration; Hostbereich und Passwortplatzhalter nur lokal ersetzen:

Langes, eigenes Passwort wählen, keine öffentlichen Beispielpasswörter übernehmen.
Bei Fehlern (insbesondere bereits vorhandenem Account) stoppen und nicht blind
mit den nachfolgenden GRANTs fortfahren. SQL-History/Debug-Ausgaben wie beim
geschützten Adminverfahren deaktivieren; keine Authentifizierungsdaten teilen.

```sql
CREATE USER 'evse_storage'@'ERLAUBTER_CLIENTHOST' IDENTIFIED BY 'LOKAL_GEWAHLTES_WRITER_PASSWORT';
GRANT SELECT ON energyControl.evse_schema_versions TO 'evse_storage'@'ERLAUBTER_CLIENTHOST';
GRANT SELECT, INSERT ON energyControl.evse_wallbox_samples TO 'evse_storage'@'ERLAUBTER_CLIENTHOST';
GRANT SELECT, INSERT ON energyControl.evse_ingest_events TO 'evse_storage'@'ERLAUBTER_CLIENTHOST';
```

Für `ERLAUBTER_CLIENTHOST` die geprüfte Herkunft im DB-Docker-Netz wählen;
`%` nicht blind als öffentliche Freigabe übernehmen. Keine zusätzlichen globalen/
Schema-/Rollenrechte, UPDATE, DELETE, DDL oder GRANT OPTION für Runtime. Der
bereitgestellte Account muss über den **Container-Netzwerkweg** funktionieren;
ein erfolgreicher lokaler Socket-Login allein beweist diesen TCP-Zugang nicht.
Keine Root-/Account-/Grant-Ausgaben mit Authentifizierungsdaten weitergeben.

Erst mit dem neuen berechtigt übergebenen Writer-Passwort die eigene Runtime-
Datei anlegen (vorhandene fremde Secretdateien nicht verändern):

```bash
set +x
umask 077
IFS= read -r -s -p 'DB-Writer-Passwort: ' SECRET; printf '\n'
printf '%s\n' "$SECRET" > secrets/db-password.new
unset SECRET
sudo chown 10001:10001 secrets/db-password.new
sudo chmod 0400 secrets/db-password.new
mv -f secrets/db-password.new secrets/db-password.txt
```

</details>

**Nur mit dem ausdrücklich gewählten, geprüften Writer starten**; weder einen
reinen Lesebenutzer noch Root verwenden. Bei Bestandskonto-Nutzung dessen
zusätzliche Rechte als Risiko behalten, nicht als Least Privilege ausgeben.
Danach (ggf. mit eigener MQTT-Passwortdatei und Auth-Overlay wie oben):

```bash
docker compose -f compose.yaml up -d storage
docker compose -f compose.yaml ps
docker compose -f compose.yaml logs --tail 100 storage
```

**Bekannter Pi-Konfigurationsfehler:** `energy_control` ist nicht `energyControl`.
Ein falsches `DB_NAME` führte zu `database unavailable or schema not initialized;
intake paused`. Die Migration war bereits erfolgreich; keine Neumigration oder
neue Datenbank nötig. Nur lokale `.env` korrigieren, ggf. gleichnamige alte Shell-
Exports mit `unset DB_NAME` entfernen und **nur Storage** mit obigem `up -d`
neu erstellen. Kein MariaDB-Neustart und kein Eingriff in Preis-/Backupdaten.
Die wirksamen nicht geheimen Zielwerte lassen sich ohne kompletten Env-Dump prüfen:

```bash
docker compose -f compose.yaml exec -T storage \
  printenv DB_HOST DB_PORT DB_NAME DB_USERNAME
```

Auf dem geprüften Pi meldet Docker fehlende Speicherlimitfähigkeit und verwirft
RAM-Limits. `mem_limit` in Compose bedeutet dort **kein durchgesetztes Limit**.
Keine Kernel-/cgroup-/Bootänderung ohne eigenen Auftrag. `health: starting`
direkt nach Start und fehlende erste Logs sind noch kein Fehler-/Erfolgsnachweis;
SQL-Empfang separat prüfen.

Ohne Schema/DB-Zugang bleibt MQTT-Intake pausiert und der Container unready;
Runtime führt nie automatische DDL aus. Healthcheck prüft DB/MQTT-Readiness,
nicht vollständige Aufzeichnung oder fehlerfreie Wallbox. DB-Ping etwa alle 5 s,
MQTT-ACKs erst nach SQL-Commit/bestätigtem Duplikat. Logs enthalten Zähler,
keine kompletten Samples oder Zugangsdaten; volle Logpipes dürfen nicht blockieren.

### Datenmodell, Lücken und Betriebsgrenzen

- Sample-Tabelle: `source` ist das MQTT-Präfix als exakte UTF-8-Bytes, getrennte
  UTC-`measured_at`/`received_at`, `last_success_at`, erster Retained-Status,
  `status=ok|error`, nullable Flags und Messwerte; A/V/W/Wh bleiben dokumentierte
  Einheiten. Readfehler speichern Messwerte **NULL**, nicht 0. Kein Ladestatus aus
  bloßer Ladefreigabe/Online oder Stromlimit ableiten.
- Pro Source normalisierte Payload-SHA256: gleiche Samples nur einmal, neue Werte
  mit derselben Sekunde bleiben eigene Zeilen. Immutable Daten, kein Update der
  Empfangszeit beim retained Reconnect. Schema 1 unterscheidet identische Reads
  derselben Sekunde nicht; kein impliziter Sequenz-/Ladesessionzähler.
- Alte und zukünftige formal gültige Samples werden archiviert, nicht live
  ausgegeben. Eine spätere Historien-API muss Geräte-/Empfangszeit, Lücken und
  Clock-Anomalien unterscheiden. Dies übernimmt jetzt optional die oben beschriebene
  PHP-Historienabfrage; der aktuelle `/api/state`-Vertrag bleibt unverändert.
- Events: Availability-Beobachtungen mit Empfangszeit, aber ohne Gerätezeit;
  Start-/Stop-/Broker-/Gap-Grenzen. Wiederholtes `online` ist normal, kein Nachweis
  einer neuen Session. State/Availability sind nicht atomar zugestellt.
- RAM-Queue default 256 + ein ausstehender Record und aggregierte Gap-Zähler,
  `STORAGE_QUEUE_SIZE=8..4096`. DB-Ausfall disconnectet nur den Collector und
  hält bereits angenommene Records im RAM. Identischer Hash/UUID wird nach ungewissem
  Commit wiederholt, keine blind duplizierte Zeile. Backoff bis 30 s.
- Retained stellt nach Recovery nur den neuesten Snapshot bereit. Dazwischen
  fehlen Reads; **kein Disk-Spool/Replay und keine Verlustfreiheitsgarantie**.
  Überlauf verwirft Zustellungen, Invalid-Payloads werden bewusst abgelehnt.
  Gap-Zähler kennen nur lokal verworfene Zustellungen, nicht alle fehlenden Reads.
  `queue_rejected_records`/`dropped` enthält auch verworfene System-/Collector-
  Ereignisse; `rejected_deliveries`/`invalid` nur abgelehnte MQTT-Payloads.
  Restart verliert RAM und setzt eine neue Grenze unbekannter Abdeckung.
- SIGTERM stoppt Intake und versucht 8 s zu drainen. SQL-/OS-DNS kann darüber
  hinaus dauern; Compose-20-s-Frist beendet nötigenfalls den Prozess, dann können
  Records verloren gehen. Reader/Broker/Hardware werden nicht gestoppt.
- Kein automatisches Löschen/Aggregieren: etwa **43.200 Samples pro Tag** bei 2 s,
  zusätzlich viele Availability-Zeilen/Indizes. Speicherplatz, Datenwachstum und
  Backupzustand regelmäßig prüfen; Aufbewahrungsfrist ist noch abzustimmen.

### Backup und unabhängiger Empfangsnachweis

Bestehendes Backupverfahren bevorzugen. Die oben bestätigte erste Sicherung war
ein schemaweiter Dump **vor** der EVSE-Migration; neue Samples brauchen neue
Sicherungen. Ein kompatibler, im vorhandenen MariaDB-Container enthaltener
`mariadb-dump` kann mit `--no-defaults --protocol=socket -u smart -p`,
`--single-transaction --quick --skip-lock-tables`, `--routines --events --triggers`,
`--hex-blob --no-tablespaces --skip-add-drop-table --skip-add-locks`,
`--default-character-set=utf8mb4 --databases energyControl` sichern. **Mit
`--result-file` in eine neue Datei in einem privaten Container-Tempordner schreiben**,
nicht `docker exec -it ... > dump.sql`: TTY/Passwortprompt dürfen den Dump nicht
verunreinigen. Vorher freien Platz prüfen; `umask 077` und `mktemp -d` verwenden,
Passwort nur verdeckt am nativen Prompt, kein Passwortargument/-Env-Dump.
Nur InnoDB und keine parallelen Schemaänderungen erlauben diesen konsistenten
Datendump ohne explizite Tabellensperren. Bei Fehler stoppen, kein `--force`.

Exitcode und Abschlussmarker `-- Dump completed on` prüfen, SHA256 im Quellordner
erzeugen, SQL/Prüfsumme mit `docker cp` in ein neues privates Verzeichnis außerhalb
Git kopieren und mit `sha256sum -c SHA256SUMS` vergleichen. Eine zweite Kopie auf
anderem Gerät ebenfalls per SHA256 prüfen; Pi-/Containerkopie allein liegen auf
demselben Medium. Dumpinhalte nicht in Chat/Git/öffentliche Logs übernehmen.
Restore nur im isolierten Testcontainer desselben Images, ohne Netzwerk/Ports/
Produktivvolumes, mit eigenem privatem Testpasswort, separatem Datenverzeichnis
(beim bestätigten Test tmpfs) und `event_scheduler=DISABLED`. Root dort ist nur
Testadministrator, kein Produktionszugang. Größen/RAM prüfen; gegebenenfalls
fehlende Kernel-Limitdurchsetzung beachten. Import per `docker exec -i` ohne TTY,
danach Tabellen/Zahlen vergleichen. Nur den verifizierten Testcontainer stoppen,
niemals den Produktionsserver als Restore-Ziel verwenden. Dies prüft Restore/
Datensatzanzahlen, nicht jede fachliche Bedeutung oder zukünftige Restorefähigkeit.

Falls ein eigenes logisches Backup **nur der drei EVSE-Tabellen** nötig ist:
geschützte `secrets/backup.cnf` mit lokalem
Host/User/Passwort für deren leseberechtigten Account anlegen (`[client]`, `host`, `user`, `password`; Client-Options-
Escaping bei Sonderzeichen beachten), UID 10001 lesbar, nicht committen. Schema 1
hat keine Trigger/Views/Routinen; der folgende Dump überspringt Trigger ausdrücklich.
Bei späteren Schemaerweiterungen Backupoptionen anpassen, nicht unbemerkt ausschließen.

```bash
umask 077
mkdir -p backups
docker run --rm --network evse-data --user 10001:10001 \
  --mount type=bind,src="$PWD/secrets/backup.cnf",dst=/run/secrets/client.cnf,readonly \
  mariadb:11.8.8 mariadb-dump --defaults-extra-file=/run/secrets/client.cnf \
  --single-transaction --skip-lock-tables --skip-triggers --no-tablespaces \
  --skip-add-drop-table --skip-add-locks \
  energyControl evse_schema_versions evse_wallbox_samples evse_ingest_events \
  > "backups/evse-$(date -u +%Y%m%dT%H%M%SZ).sql"
```

Dies ist **kein Vollbackup von `energyControl` oder des DB-Servers**: Preis-/
Providertabellen, Accounts/Grants und sonstige Betreiberobjekte sind nicht enthalten.
Das erforderliche Betreiberbackup **vor** der Initialmigration ist davon getrennt;
dieser EVSE-Dump ist erst nach erfolgreicher Tabellenanlage möglich. Keine fremden
Tabellen durch eine ungeprüfte Vollschema-Dump-/Restore-Anleitung gefährden.
Netz/Schema/Clientversion an bestätigte Einrichtung anpassen. Exitcode/Dumpgröße
prüfen, Backup außerhalb dieses Pi geschützt kopieren und Restore nur in isolierter
Testdatenbank prüfen. Nie blind einen Dump auf vorhandene Produktivschemas anwenden.

Im lokalen DB-Client mit SELECT-Rechten unabhängig prüfen:

```sql
USE energyControl;
SELECT COUNT(*) FROM evse_wallbox_samples;
SELECT CONVERT(source USING utf8mb4) AS source, measured_at, received_at, status,
       plugged_in, charging, current_limit_a, active_power_w
FROM evse_wallbox_samples ORDER BY id DESC LIMIT 5;
SELECT kind, availability, received_at FROM evse_ingest_events
ORDER BY received_at DESC LIMIT 10;
```

Wachsende Samples/korrekte UTC-Werte mit laufendem Reader/Subscriber vergleichen;
nicht nur Containerstatus oder Logs als End-to-End-Nachweis werten. Keine reale
Wallbox-/Broker-/DB-Abschaltung für Tests ohne separaten Auftrag. Stoppen mit
`docker compose down` in `rasppi/storage` betrifft nur diese Clients, nicht
MariaDB/Grafana/Broker. **Kein `down --volumes` auf bestehender Infrastruktur.**

### Isolierte Tests (Docker-only)

```bash
docker compose -f compose.test.yaml build tests
docker compose -f compose.test.yaml up --abort-on-container-exit --exit-code-from tests
docker compose -f compose.test.yaml down --volumes
```

Nur diese Testdatei startet einen flüchtigen MariaDB-Server und Testbroker
im isolierten Netz ohne Hostports/Produktionsnetze, mit bekannten Dummy-Credentials.
Tests prüfen typed SQL/null, Schema-/Grant-Grenzen, Duplikate/Same-Second/Retained,
Restart/DB-Recovery und Parameterbindung. Runtime-Image-Build führt Unit-Tests aus;
GitHub-CI ergänzt diese Integration und non-root/readonly/No-Network-Smoke-Test.
Default 10.11, weitere Matrixversionen exakt 11.8.8 und rollend 11.8. Lokal für
11.8.8 jedem Compose-Aufruf `MARIADB_TEST_VERSION=11.8.8` voranstellen; keine Produktiv-Image-/Server-
änderung. CI nutzt Linux amd64, das ist kein Pi-ARM64-Deploymentnachweis.
CI [37209898185](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/37209898185)
für `50794db` bestanden: **32 Unit- und 7 SQL/MQTT-Integrationstests**, eingeschränkte
Grants/Schemaverifikation, Retained-/Restart-Deduplizierung, DB-Recovery und
gehärteter Runtime-Smoke. Keine Produktionsverbindung durch CI. Pi-Migration/
SQL-Empfang wurden inzwischen separat durch den Projektinhaber wie oben bestätigt;
Langzeit-/Fehlerfallprüfung, Rechtehärtung und regelmäßige Backups bleiben offen.

<a id="stack"></a>

## Projektdienste gemeinsam starten, stoppen und das Archiv prüfen

Vom Repository-Hauptverzeichnis auf dem Linux-Docker-Host: **`bash bin/stack.sh up`** startet die im lokalen Plan gewählten Dienste; **`bash bin/stack.sh stop`** stoppt sie. Das ist ein gemeinsamer *Bedieneinstieg*, kein neues Compose-Projekt. Ein Root-`docker compose up` würde unter anderem Projekt-/Volumenidentitäten und die Auflösung gleichnamiger `.env`-Schlüssel verändern. Deshalb ruft der Einstieg Compose für jedes bisherige Projekt in dessen eigenem Verzeichnis auf.

### Einmalige Übernahme durch den Betreiber

`bash bin/stack.sh --help` zeigt die Befehle, ohne einen Plan anzulegen oder
Docker anzusprechen.

Für eine **neue** Installation enthält das Stack-CI-Artefakt
`evse-startplan` die Datei `evse-plan.tar` mit einem bereits vorbereiteten,
editierbaren `bin/.env`. Nach dem Entpacken des Artefakt-ZIP im frischen
Repository: `tar -xkf /pfad/zu/evse-plan.tar bin/.env`. Das `-k` ist
wichtig: Ein bestehender Plan wird nicht ersetzt. Im Bestandscheckout ist der
Schritt unnötig. Das Archiv enthält ausschließlich den unfreigegebenen
Standardplan aus der versionierten Vorlage, keine Standortauswahl. Vor
Start die bisherigen Dienste und Overlays abgleichen; kein pauschales
`ready yes`. Bei einem reinen Git-Checkout bleibt der folgende Fallback erhalten.

1. Bisherige Projektnamen, Verzeichnisse, `-f`-Dateien und aktive Dienste/Profile mit dem tatsächlichen Bestand vergleichen. Dasselbe Checkout am bisherigen Pfad benutzen. Bestehende Symlinks, `.env`, Secretdateien und Volumes belassen. Ein früheres manuelles `-p` **vorher identisch** als `COMPOSE_PROJECT_NAME` in der zugehörigen Dienst-`.env` hinterlegen. Nicht bloß Verzeichnisse kopieren oder Port-/Gerätenamen ändern. Bei einem Pfad-/Projektkonflikt nicht durch einen Zweitstart „reparieren“.
2. Beim ersten Aufruf legt der Einstieg die **ignorierte** Datei `bin/.env` aus `bin/stack-plan.example` an, falls sie fehlt; eine vorhandene Datei wird nie überschrieben, auch keine leere oder ungültige. Der unfreigegebene Standard enthält nur `web base`; **`up` und `build-up` verweigern den Start**, bis der Betreiber die Auswahl gegen den Bestand geprüft, angepasst und ausdrücklich `ready yes` eingetragen hat. Das gilt auch für alte Pläne ohne diese Bestätigung. `plan` darf zur Prüfung vorher laufen, bestätigt aber selbst nichts. `build`, `check`, `stop` und `archive-pin` benötigen diese Startbestätigung nicht; ihre sonstigen Prüfungen bleiben bestehen. Die Datei ist *nur* ein Plan, kein Shellskript. Pro Komponente genau eine Zeile, `#`-Kommentar auf eigener Zeile. Nur bereits eingerichtete/gewünschte Dienste eintragen. Beispiel: `web auth+history` ersetzt die Zeile `web base`, steht nicht zusätzlich dazu. SQL und MQTT-Dateiauthentifizierung sind unabhängig; ein zuvor fehlendes MQTT-Passwortfile nicht durch Aktivieren des Auth-Overlays erzwingen. Keine privaten Werte, Passwörter, Gerätepfade oder neuen Grenzwerte hier eintragen.

   | Planeintrag | Wirkung |
   |---|---|
   | `ready yes` | Bewusste Betreiberbestätigung der Betriebswahl; keine automatische Erkennung, technische Readiness oder Hardwarefreigabe. Bei Auswahländerungen erneut prüfen. |
   | `web base`, `web auth`, `web history` oder `web auth+history` | `rasppi/weboverlay`: `weboverlay`, mit vorhandener Kombination der Auth-/History-Overlays; bei aktivem HTTPS-Profil auch `https` und das **bisherige** Projektvolume `https-data`. |
   | `reader base` oder `reader auth` | `rasppi/wallbox`: bestehender `wallbox-reader`. Vorher Gerätefreigabe/Portbesitzer klären. |
   | `storage base` oder `storage auth` | `rasppi/storage`: `storage`; aktives Profil `history` nimmt `history-rollup` dazu. **Nie** `migrate`, auch nicht mit aktivem Tools-Profil. |
   | `https on` / `rollup on` | Nur wenn `web` / `storage` ausgewählt: entspricht dem früheren expliziten `--profile https` / `--profile history`. Nicht nötig bei entsprechendem `COMPOSE_PROFILES` in der jeweiligen `.env`. |
   | `uart gateway` | `rasppi`: ausschließlich dauerhaftes, bereits eingerichtetes `uart-bridge`-Gateway (`UART_MODE=gateway`, `UART_NETWORK_MODE=evse-mqtt`, `UART_RESTART_POLICY=unless-stopped`). Kein interaktiver Default/keine Firmwareaktion. |

   Fehlt eine Komponente, fasst der Einstieg deren Projekt nicht an. Der Plan ersetzt die bisherigen **CLI-Datei-/Profilauswahlen**, nicht die `.env`-Dateien. Unterstützt sind die tabellierten Produktionsdateien, keine zusätzlichen `COMPOSE_FILE`-/CLI-Sonderoverlays. Bei einer abweichenden Einrichtung **vorher stoppen und prüfen, nicht mit `base` improvisieren**. Dienst-`.env` bleibt am bisherigen Ort; die getrennten Prozesse erhalten keine global exportierten App-/Compose-Variablen. Werte, die bisher nur im Shell-Environment standen, zuerst gesichert in die zugehörige lokale Dienstkonfiguration übernehmen. Der Wrapper akzeptiert keinen Remote-Docker-Kontext. Er benötigt Bash, Linux-Standardwerkzeuge (`flock`, `timeout`, `realpath`), Docker Engine und Compose V2; keine Host-Projektpakete.
3. `bash bin/stack.sh plan` prüft das tatsächlich von Compose aufgelöste Modell (inkl. Profilen), bestehende Compose-Labels und erkennbare Portkonflikte, ohne Projektdienste zu starten. Für die Modellprüfung läuft `python:3.12-slim-bookworm` **digestgepinnt** als kurzlebiger, unprivilegierter Container ohne Netzwerk, Docker-Socket oder Secretmount. Beim ersten Mal muss Docker das Image beziehen können. Die Compose-JSON kann sensible Werte enthalten; sie fließt nur über stdin, wird weder gedruckt noch als Datei gespeichert. Nicht `set -x`, `compose config`-Dumps oder vollständiges `docker inspect` teilen. Externe Broker/DB, Netze/Aliase, erforderliche Mounts, Rollen/Schemata und das private Backup müssen bereits nach [Installation](SETUP.md) vorbereitet sein. Keine Migration, Änderung der Site-Freigaben, Flash- oder Hardwaretests durch den Wrapper.

### Betrieb

**Eine Konfiguration pro Aufruf.** Den Einstieg als normalen Betreiber mit lokalem Docker-Zugriff aufrufen, nicht mit `sudo`. Er öffnet jede ausgewählte Dienst-`.env` einmal und hält ihre Interpolationswerte für diesen Aufruf in einem privaten Linux-tmpfs (`/dev/shm`, Verzeichnis 0700, Dateien 0400). Unterstützt: fehlende Datei (leere Eingabe), reguläre lokale Datei bis 64 KiB oder der genaue absolute Link des Settings-Setups. Compose bekommt **bei jedem** Aufruf denselben rolleneigenen Snapshot per `--env-file`; `-f`, Projektverzeichnis, relative Secretmounts, Profile und Volumen bleiben projektspezifisch. Ein paralleles atomares Speichern im Webeditor ändert damit nicht nach der Geräteprüfung die Eingabe für `up`. Verschiedene Rollen werden nacheinander erfasst, nicht in einer gemeinsamen Transaktion. Änderungen erscheinen im nächsten Aufruf. Währenddessen weder Compose-Dateien, Secretmounts und Gerätelinks austauschen noch die Dienstdatei manuell *in place* überschreiben. Keine private Datei auf stdout oder in ein Image kopieren.

Der Snapshotpfad in einem Compose-Label ist kein dauerhaftes Konfigurationsfile. Nach normalem Ende löscht der Wrapper seine Snapshots. Bleibt das Verzeichnis nach Prozessabbruch belegt, stoppt er, statt fremde Inhalte zu verwenden. Betreiber prüft, dass kein Aufruf mehr läuft, und entfernt ausschließlich seine verwaisten vier benannten Rollen-Dateien und das leere Verzeichnis; nicht ausgeben. Den bestehenden Einzelprojektaufruf weiterhin mit der ursprünglichen Dienst-`.env` verwenden. Für diesen Checkout denselben Betreiber verwenden.

```bash
bash bin/stack.sh plan       # Plan/Bestandskonflikte vorab prüfen
bash bin/stack.sh build      # alle fünf Stack-Laufzeitimages, unabhängig von der Betriebswahl
bash bin/stack.sh up         # Start/Abgleich; mit vorhandenen Images, fehlende baut Compose
bash bin/stack.sh check      # separat nach Docker-/Hostneustart und nach Konfigurationsänderungen
bash bin/stack.sh stop       # stop statt down: Container/Volumes bleiben bestehen
```

`build` baut ohne Start, Stop oder Recreate von Projektdiensten **immer alle fünf Stack-Laufzeitimages**: Storage (auch für Rollup/Migration), Website, HTTPS, Reader und UART. Dafür muss der Betriebsplan weder erweitert noch freigegeben werden; der frische Standardplan genügt. HTTPS wird ausdrücklich als Buildziel gewählt, auch ohne `https on`. Der Build verwendet für im Plan enthaltene Rollen deren gewählte Compose-Overlays, für ausgelassene Rollen die Basisdatei, und ausschließlich synthetische Interpolationswerte statt Dienst-`.env` und Secrets. Geräte, private Mountquellen und externe Netze müssen nicht existieren. Er aktiviert keine Tools-/Migrationsdienste; Dockerfile-Buildprüfungen laufen im Build. Firmware ist kein Stack-Laufzeitdienst: ESP32-Targetcompile und Artefakte bleiben im getrennten Firmware-Dockerworkflow, ohne Upload.

Dienst-`.env`-Profile und Produktionsprojektnamen werden beim reinen Build nicht eingelesen. Die Images tragen die Compose-Standardtags. Bei abweichenden lokalen Projektnamen baut `build-up` die ausgewählten Dienste unter den wirksamen Namen und startet sie. Für alle UART-Buildwege begrenzt `rasppi/.dockerignore` den Kontext auf Dockerfile, Requirements, beide Programme und die Gateway-Tests. Keine Standortdateien im Kontext. Vor dem Start: `plan`, Bestandsabgleich und `ready yes`.

`build-up` statt `up` erzwingt den Imagebuild für die ausgewählten Dienste vor deren jeweiligem Start. Reihenfolge beim Start: Storage, Website, Reader, UART; Stop in umgekehrter Reihenfolge. Nicht atomar: Schlägt ein Projekt oder die nachgeschaltete Prüfung fehl, bleiben zuvor gestartete Dienste laufen. Keine stillen Rollbacks, Zwangsneustarts, Orphanentfernung, Volumeoperationen oder Wiederholung von Ladebefehlen. Start/Stop kann die laufende Erfassung/Regelung unterbrechen; nur koordiniert bedienen. Der Wrapper prüft keine elektrische Sicherheit, keine Firmware und keine mechanische Verriegelung. `check` ist kein Ladevorgang und lauscht nicht dauerhaft. Für eine wiederholte Kontrolle den lesenden Aufruf z. B. aus der **bestehenden** Betriebsüberwachung nach Neustarts ausführen und dessen Exitcode auswerten. Docker-Zugriff bleibt ein privilegiertes **Betreiberrecht**; keine Docker-Socketfreigabe an die Website oder einen neuen Dienst.

Ein Verzeichnislock verhindert parallele Wrapperaufrufe dieses Checkouts. Vorhandene gleichnamige Compose-Dienste mit anderem Projekt/Pfad, aktive Einmalcontainer und erkannte kollidierende Docker-Gerätezuordnungen blockieren den Start. Das ersetzt keine Kontrolle von Hostprozessen (z. B. `mbpoll`), privilegierten Containern, ungewöhnlichen Geräte-Bindmounts oder konkurrierenden manuellen Starts: den seriellen Port immer genau einem Prozess überlassen. Der Wrapper übernimmt keine Fremdcontainer. Bei einer nicht mehr auflösbaren Projektkonfiguration den bekannten Einzelprojektablauf für einen koordinierten manuellen Stop nutzen; nie pauschal andere Projekte oder den externen Broker/DB-Server herunterfahren.

### Isolierte Betriebsprüfungen

Für die **physische Startfolge einer virtuellen Maschine** gibt es zusätzlich
`tests/stack/kvm-cold-boot.sh prepare|verify`: nur in einem leeren, eigens
erzeugten QEMU/KVM-Gast mit Docker/Compose, systemd, ausreichend Platz für
Docker und Bootjournal, Betreiber `qa`, eigenem Home und einem sauberen
`git archive`. Den Marker `/etc/evse-disposable-cold-boot` nur dort als
reguläre Root-Datei (0:0, Modus 0600) anlegen. `prepare` erzeugt zwei synthetische
SQL-Werte, installiert die Test-Unit, prüft die Archive und trennt gezielt
den Archivanschluss. **Nur den Gast** ausschalten, innerhalb des 15-Minuten-
Abfragefensters mit unveränderter Disk neu starten und `verify` aufrufen.
Bootjournal behalten. Erwartet werden neue Boot-ID, dieselben Container-IDs,
der erfolgreiche Anschluss im Bootjournal und dieselben Werte über beide APIs.
Der Gast ist danach zu verwerfen; kein Wiederherstellungsablauf für den Pi.

Der gemeinsame Einstieg ist im [Installationsguide](SETUP.md) beschrieben. Eine Änderung am Plan invalidiert den Archivpin: erst die Auswahl bestätigen, danach bei vollständigem Sollzustand neu freigeben.

`tests/stack/isolated-ci.sh` verwendet ausschließlich getrackte **Arbeitsbaumdateien**, keine ignorierten privaten Dateien und nicht einen möglicherweise veralteten `HEAD`. Der dedizierte GitHub-Linuxrunner muss anfangs containerleer sein. Er prüft den frischen unfreigegebenen Plan, alle fünf Buildimages, explizite Overlays, unveränderte/ungültige/leere Bestandspläne, Startverweigerung ohne Bestätigung und später einen reinen Build bei laufender synthetischer Installation. Dabei müssen Container-IDs, Startzeitpunkte, Restartzähler, Mounts, Netzendpunkte und Portbindungen unverändert bleiben; eine absichtlich unbrauchbare Dienst-Dateiauswahl darf den Build nicht beeinflussen. Die bestehenden Start-/Stop-/Wiederkehr-, Overlay-, Geräte- und SQL-Assertions bleiben bestehen. Nicht auf einem Produktionsdaemon oder durch gefälschte Runnerkennungen ausführen.

**Historischer Lauf 45901462425 (`cbf15d4`):** Der Stackjob bestand, der erste Start des installierten Boothelfers schlug fehl. Der Diagnoselauf `45904974635` meldete für den Hauptprozess Exitcode 127. Die Abschlussnachweise stehen bei A1/E1 der [Aufgabencheckliste](docs/aufgaben-checkliste.md).

### Wenn das Archiv nach einem Neustart fehlt

`check` unterscheidet folgende Nachweise. Ein Widerspruch führt zu Exitcode ungleich null, **nicht** zu automatischer Netzwerkreparatur:

1. **Gewünschtes Modell:** Aktiviertes Webarchiv benötigt das History-Overlay mit eigenem readonly Passwortmount und separatem externem DB-Netz. MQTT samt Alias `weboverlay` und internes Webnetz bleiben erhalten. Bei ausgewähltem Storage und Webarchiv müssen beide denselben wirksamen externen DB-Netznamen verwenden.
2. **Realer Zustand:** Container muss laufen. Bei Reader/UART müssen gewünschtes und tatsächlich gemapptes Hostgerät dieselbe Zeichengerätekennung haben, das Ziel muss `/dev/ttyWallbox` bzw. `/dev/serial0` sein, und `stat` **im Container** muss dort dieselbe Major-/Minor-Kennung ergeben. Das öffnet den Port nicht und prüft weder Verkabelung noch Kommunikation. Für Website mit Archiv, Storage und ausgewählten Rollup vergleicht der Check die tatsächlichen Netzwerk-Endpoint-IDs mit der aktuellen ID des konfigurierten DB-Netzes. Ein gleich lautender Name im YAML reicht nicht.
3. **Lesende API:** Im laufenden Websitecontainer je ein lokaler HTTP-GET auf `/api/history?minutes=1` und `/api/house-history?minutes=1`: HTTP 200, passender Status `ok` bzw. absichtlich `disabled`, Lese-Kennzeichen und Schema 1/3. Drei begrenzte Versuche pro Endpunkt, maximal 1 MiB pro Antwort, 4,5 s HTTP-Timeout plus äußere `docker exec`-Frist. Nur der Status wird gemeldet. Ein `ok` mit leerem Zeitfenster ist gültig, beweist aber weder vorhandene ältere Messwerte, fertige Kalenderaggregation noch einen gesunden Collector. Die gewöhnliche HTTP-Liveness `/healthz` bleibt DB-unabhängig; der Wrapper ändert keine Healthchecks/Restartpolitik.

`check` belegt nicht die Erreichbarkeit vom Browser. Unter Engine 29.1.3 fehlte die Hostveröffentlichung beim früher ausschließlich intern vernetzten HTTPS-Proxy. Der optionale Proxy nutzt dafür jetzt zusätzlich seine eigene Projektbridge `https-bind` ohne IP-Masquerading; er bleibt vom DB-/MQTT-Netz getrennt. Nach bewusster Neuerstellung `docker compose port https 8443` und `/healthz` über die vorgesehene Adresse vom Client mit vertrauter CA prüfen. Die Bindadresse nicht pauschal erweitern.

**Konfigurationsfehler:** ursprüngliche Overlay-Auswahl, `DB_NETWORK`, bestehende Web-/Storage-`.env` und Dateibereitstellung überprüfen; `WEB_HISTORY_ENABLED=1` allein stellt keine Netzwerkverbindung her. **Reale Mitgliedschaft fehlt:** gültigen Plan, Netzexistenz und die konfigurierte externe MariaDB-Zuordnung samt Alias beim Betreiber prüfen. Nach Freigabe nur den betroffenen Projektclient mit **derselben** Produktionsdateiauswahl neu erstellen, z. B. bei `web auth+history`:

```bash
(cd rasppi/weboverlay && docker compose -f compose.yaml -f compose.auth.yaml -f compose.history.yaml up -d --no-deps --force-recreate weboverlay)
bash bin/stack.sh check
```

Ohne Dateiauth das `-f compose.auth.yaml` weglassen. `up` ohne `--force-recreate` muss eine extern getrennte Mitgliedschaft bei unverändertem Modell nicht reparieren. **Netz bestätigt, API nicht bereit:** separat DB-Verfügbarkeit, Aliasauflösung aus dem Webnetzkontext, Grants, Schemata und Secretmount prüfen; der Check diagnostiziert daraus kein bestimmtes Passwortproblem. Keine Migrations-/Restore-/Löschaktion als vermeintliche Netzwerkreparatur. Externe Infrastruktur niemals ungefragt verschieben oder neu erstellen.

### Optional: Nur den verlorenen Website-Archivanschluss beim Boot wiederherstellen

Ohne Einrichtung passiert nichts. Diese **Host-systemd-Oneshot-Unit** dient nur einem bereits korrekt laufenden und vollständig verbundenen Webarchiv auf lokalem, rootful Docker (`unix:///var/run/docker.sock`, lokale Bridge-Netze). Der Betreiber gibt **diesen einen Container und diese drei bestehenden Netze** frei, nicht einen wechselnden Dienstnamen. Docker startet die eingerichteten Container wie bisher; die Unit startet weder Docker noch einen Projektdienst. Kein Docker-Socket im Webcontainer, kein neuer Controllercontainer, keine Installation von Projektpaketen auf dem Host.

**Einmal einrichten:** Nur einen vertrauenswürdigen, geprüften Stand übernehmen. `sudo` ist hier nötig, weil Zugriff auf die Docker-API Root-Rechten gleichkommt. Checkout, Compose-Dateien und private `.env` müssen bei jedem Boot unter denselben kanonischen Pfaden verfügbar sein. Der einfache Pfadvertrag der Unit erlaubt ASCII-Buchstaben, Ziffern, Leerzeichen, `._-/`. Kein Root- oder Remote-Docker-Kontextwechsel. Ungewöhnliche Netze, Mounts, Projektnamen, parallele/alte Projektcontainer oder abweichende Labels nicht durch Aufweichen der Prüfung übernehmen.

Freigabeformat **EVSE-ARCHIVE-2** bindet außerdem die Nicht-Root-UID und primäre Nicht-Root-GID des Betreibers. V1-Freigaben vor der Verwendung neu erstellen. Der Hash-Leser am Boot startet über `/usr/bin/setpriv` (util-linux) unter diesen Kennungen, **ohne Zusatzgruppen, Capabilities oder Checkout-Code**. Der Betreiber muss die regulären Konfigurationsdateien auch ohne Zusatzgruppen lesen können (beim offiziellen Settings-Setup dient die primäre Betreibergruppe dafür). Nur der genaue Web-Settings-Link oder die reguläre bisherige Web-`.env` bzw. ihr Fehlen sind zulässig; Compose-Dateien und Plan müssen regulär sein, keine beliebigen Symlinks/Hardlinks, maximal 64 KiB pro Datei. Keine Dateien für andere Benutzer lesbar machen, um diese Prüfung zu umgehen. Die Unit und `/usr/local/libexec/evse-archive-link` sowie deren Installationsverzeichnisse müssen root-kontrolliert bleiben.

```bash
# Aus dem bestehenden Checkout, im Wartungsfenster. Bei Fehler NICHT installieren.
(
  set -eu
  umask 077
  candidate=$(mktemp); trap 'rm -f -- "$candidate"' EXIT
  bash bin/stack.sh check
  bash bin/stack.sh archive-pin > "$candidate"
  sudo install -d -m 0755 /usr/local/libexec
  sudo install -d -m 0700 /etc/evse-archive-link /etc/evse-archive-link/docker-config
  sudo install -o root -g root -m 0755 bin/archive-link.sh /usr/local/libexec/evse-archive-link
  sudo install -o root -g root -m 0600 "$candidate" /etc/evse-archive-link/expected.new
  sudo mv -T /etc/evse-archive-link/expected.new /etc/evse-archive-link/expected
  sudo install -o root -g root -m 0644 bin/evse-archive-link.service /etc/systemd/system/
  sudo systemctl daemon-reload
  sudo systemctl enable --now evse-archive-link.service
)
sudo journalctl -u evse-archive-link.service -b --no-pager
```

`archive-pin` ändert **keinen** Projektcontainer. Es prüft das aufgelöste Modell, den aktuellen Compose-Servicehash gegen das Containerlabel, die genaue Dateiauswahl, laufende Container-ID, Mounts sowie die beidseitigen Endpunkte und Website-Aliase. Die private Freigabedatei enthält lokale Pfade, IDs und Hashes, keine Passwörter oder `.env`-Inhalte. Nicht teilen oder einchecken. Bei jeder Änderung am Plan, an Web-`.env` oder einer der drei Web-Compose-Dateien sowie nach Container-/Netzneuerstellung gilt die alte Freigabe nicht mehr. Vor Wartung deaktivieren; korrekt bereitstellen, `check` und Einrichtung erneut durchführen. Der Projekt-/Hashvergleich ist **keine** kryptografische Herkunftsbestätigung des Containerimages. Voraussetzung sind ein vertrauenswürdiger Docker-Host und vertrauenswürdige Administratoren.

**Beim Boot:** Nach `docker.service` läuft die installierte Kopie einmal; kein `ExecStart` aus einem beschreibbaren Checkout, kein Compose, kein Lesen der Passwortdateiinhalte. Stimmen IDs, Freigabe, Labels, Zustand und alle Anschlüsse bereits, erfolgt kein Schreibzugriff. Fehlt ausschließlich der Archivanschluss bei sonst stimmiger beidseitiger Prüfung, versucht die Unit einmal `network connect` zwischen den **vollen freigegebenen IDs** mit den Website-Aliasnamen und liest anschließend erneut. Kein Trennen, Recreate, Neustart, Secret-/Datenbankzugriff oder Hardwarebefehl. Bei nicht rechtzeitig laufendem, pausiertem, nicht gefundenem, neu erstelltem oder mehrdeutigem Container, fremdem Netz, widersprüchlichem Befund oder geändertem Plan wird nicht auf einen Namensnachfolger ausgewichen. Wird das Archiv absichtlich getrennt, **vorher die Bootreparatur deaktivieren**.

Verzeichnislock mit `stack.sh`, zwei Beobachtungen vor dem Eingriff sowie Bestätigung von Laufzeitinstanz und übrigen Endpunkten danach schützen vor üblichen Rennen. Docker bietet aber **kein atomisches „connect nur wenn noch laufend“**: Externe Docker-/Dateieingriffe während des Aufrufs können einen unklaren Ausgang hinterlassen. Ein parallel korrekt wiederhergestellter Anschluss darf als vorhanden gemeldet werden, ohne den Erfolg der Unit zuzuschreiben. Kein Retry/Rollback, auch bei 180-s-systemd-Timeout. Nur im Bootmodus wartet der Helfer bis zu 120 s auf den freigegebenen Container im Zustand `created`, `exited` oder `restarting`; er startet ihn nicht selbst und verbindet vorher kein Netz. Pausierte oder ersetzte Container bleiben gesperrt. Der manuelle `--reconcile`-Aufruf wartet nicht auf einen gestoppten Container. Bei Fehler, zu frühem Bootzeitpunkt oder noch nicht laufender Website Journal und `stack.sh check` prüfen. Nach Klärung ggf. einzeln `sudo systemctl start evse-archive-link.service`. Es gibt **keinen Timer** und keine automatische SQL-Reparatur. Erfolg betrifft das Netz, nicht Datenbestand oder DB-Bereitschaft; nach Boot weiterhin `bash bin/stack.sh check` verwenden. Eine erfolgreiche Oneshot-Unit kann anschließend `inactive (dead)` anzeigen.

Die isolierten CI-Skripte unter `tests/stack/` verwenden ausschließlich versionierte Dateien mit ihren aktuellen Arbeitsbaumbytes, keine privaten/ignorierten Dateien. Der Bootjob enthält zusätzlich zwei echte Docker-Daemon-Stop-/Startzyklen mit unverändertem bzw. absichtlich fehlendem Archivanschluss. Das ist kein VM-/Hostneustart und kein Nachweis der ursprünglichen produktiven Fehlerursache. **Nur auf dem ausdrücklich geprüften, leeren GitHub-Wegwerfhost ausführen**, niemals auf einem gemeinsam genutzten oder produktiven Docker-Host. Der SQL-Job vergleicht feste synthetische Wallbox- und HOUSE-Beobachtungen über Netz-/DB-Ausfall und Wiederanlauf; erfolgreich leer, deaktiviert und nicht verfügbar bleiben unterschiedliche Ergebnisse. Die Existenz dieser Regressionen ersetzt keinen erfolgreichen Lauf am jeweiligen Arbeitsstand.

Auch wenn der Endpunkt bereits vorhanden ist oder zwischen den Beobachtungen wieder auftaucht, werden Konfigurationsfingerabdruck und Laufzeitinstanz vor der Erfolgsmeldung erneut geprüft. Das verkleinert das Beobachtungsfenster, ersetzt aber keine atomare Docker-Operation.

**Deaktivieren:** `sudo systemctl disable --now evse-archive-link.service`. Das verhindert weitere Bootaufrufe, trennt kein Netz und stoppt keinen Projektcontainer. Zur vollständigen Entfernung anschließend nur die installierten Dateien entfernen und `sudo systemctl daemon-reload` ausführen:

```bash
sudo rm -f /etc/systemd/system/evse-archive-link.service /usr/local/libexec/evse-archive-link /etc/evse-archive-link/expected
sudo rmdir /etc/evse-archive-link/docker-config /etc/evse-archive-link   # nur wenn leer
sudo systemctl daemon-reload
```

<a id="settings-feldmatrix"></a>

## Settings-Feldmatrix und Prüfnachweis (C4)

**Stand:** 2026-12-01. Inventar aus produktiven Compose-Basisdateien und
Betriebs-Overlays; `.env`, `.env.*`, private Mounts und Secretdateien wurden
nicht gelesen. Test-Compose-Dateien und deren synthetische Variablen sind nicht
Betriebsvariablen und daher nicht Teil der Freigabematrix.

### Verhalten des Editors

Der Editor deckt die Compose-Interpolationen ab, die als Dienstkonfiguration
vorgesehen sind. „Bearbeitbar“ heißt: typgeprüfter Wert kann in der zugehörigen
Dienst-`.env` gespeichert werden, **nicht**, dass er sofort wirksam wird.
„Write-only“ bezeichnet geheime Werte, die eingegeben/ersetzt oder ausdrücklich
geleert, aber weder zurückgelesen noch angezeigt werden. „Geschützt“ heißt
read-only im Katalog oder bewusst nicht Bestandteil des Editors.

Speichern ersetzt atomar nur die betroffene `.env`; andere Schlüssel/Zeilen
bleiben erhalten. Die Dienstdatei wird dadurch nicht angewendet. Für Werte, die
Compose-Umgebung, Ports, Geräte, Netzwerke, Mounts oder Profile beeinflussen,
ist eine vom Betreiber veranlasste Compose-Neuerstellung nötig (typisch
`docker compose up -d --force-recreate` im richtigen Projekt und mit dessen
gewählten Overlays). Die Änderung kann Dienste neu starten und damit
Betriebsunterbrechung verursachen. Retention kann bei Anwendung alte Daten
bereinigen; `STORAGE_RECORDING_MODE` erfordert separat die dokumentierte
Migration. Settings-Speichern führt weder Migration noch Compose-Aufruf aus.

| Dienst / Variable(n) | Einstufung | Speichern und Wirkung / Begründung |
|---|---|---|
| `uart`: `UART_DEVICE`, `UART_MODE`, `ESP32_MQTT_CLIENT_ID`, `ESP32_MQTT_TOPIC_PREFIX`, `WALLBOX_MQTT_TOPIC_PREFIX` | Bearbeitbar | Datei speichern; betrifft Gerätemount, Betriebsart oder Gateway-Themen/Kennung. Wirksam erst nach Compose-Neuerstellung des UART-Dienstes. |
| `uart`: `MQTT_HOST`, `MQTT_PORT`, `MQTT_USERNAME` | Bearbeitbar | Datei speichern; MQTT-Verbindungsparameter, nach Compose-Neuerstellung wirksam. |
| `uart`: `MQTT_PASSWORD` | Write-only, bedingt bearbeitbar | Datei speichert Geheimnis, Antwort enthält keinen Wert; nur wenn die Kombination mit Benutzer/Datei im Backend zulässig ist. Neue Umgebung erst nach Neuerstellung. |
| `uart`: `MQTT_PASSWORD_FILE`, `MQTT_PASSWORD_HOST_FILE` | Geschützt | Secret-/Hostpfad muss außerhalb des Browsers eingerichtet werden; verhindert Pfad-/Mountsteuerung. |
| `uart`: `MQTT_TOPIC_PREFIX`, `MQTT_CLIENT_ID` | Geschützt (read-only) | `MQTT_TOPIC_PREFIX` ist nur Fallback für `WALLBOX_MQTT_TOPIC_PREFIX`; die Gateway-ID kommt aus `ESP32_MQTT_CLIENT_ID`; nicht als editierbare effektive Einstellungen anbieten. |
| `uart`: `UART_RESTART_POLICY`, `UART_NETWORK_MODE` | Geschützt (read-only) | Neustartpolitik und Netzwerkmodus beeinflussen Lebenszyklus/Netzwerkanbindung; explizite Betriebsplanung statt Web-Editor. |
| `wallbox`: `WALLBOX_DEVICE`, `WALLBOX_BAUD`, `WALLBOX_PARITY`, `WALLBOX_SLAVE`, `WALLBOX_INTERVAL_MS`, `WALLBOX_TIMEOUT_MS` | Bearbeitbar | Datei speichern; Geräte-/Protokoll-/Pollingparameter. Compose-Neuerstellung erforderlich. Geräteänderung ist keine Gerätefreigabe und Settings-Test kein Hardwaretest. |
| `wallbox`: `WALLBOX_INSTALLATION_MAX_MA` | Bearbeitbar, nur explizit belegten Installationswert eintragen | Speichern/Neuerstellung; wirkt als Softwaregrenze, nicht als Auftrag. Niemals Gerätegrenze oder Standortwert ableiten. |
| `wallbox`: `MQTT_ENABLED`, `MQTT_HOST`, `MQTT_PORT`, `MQTT_TOPIC_PREFIX`, `MQTT_CLIENT_ID`, `MQTT_USERNAME` | Bearbeitbar | Speichern; MQTT-Readerkonfiguration wird mit Compose-Neuerstellung übernommen. |
| `wallbox`: `MQTT_PASSWORD` | Write-only, bedingt bearbeitbar | Geheimnis wird nicht zurückgegeben; Passwort-/Benutzer-/Dateikombination backendvalidiert. Neuerstellung nötig. |
| `wallbox`: `WALLBOX_AUTOMATION_WEB_URL` | Write-only (Katalog markiert secret) | Wert wird nicht zurückgegeben; URL kann private Betriebsinformation enthalten. Speicherung ohne Anzeige, Neuerstellung nötig. |
| `wallbox`: `WALLBOX_PORT` | Geschützt (read-only) | Innerer Container-Gerätepfad ist fest `/dev/ttyWallbox`; nur Hostgerät `WALLBOX_DEVICE` ist wählbar. |
| `wallbox`: `MQTT_PASSWORD_FILE`, `MQTT_PASSWORD_HOST_FILE` | Geschützt | Secretpfade/Mounts müssen separat eingerichtet werden; keine Browser-Pfadfreigabe. |
| `storage`: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_MIGRATION_USERNAME`, `DB_TIMEOUT_SECONDS` | Bearbeitbar | Beide Storage-/Migrationscontainer beziehen gemeinsame DB-Parameter aus derselben Datei; Migration bleibt ausdrücklich separat auszulösen. Compose-Neuerstellung übernimmt Laufzeitwerte, nicht Schemaänderungen. |
| `storage`: `MQTT_HOST`, `MQTT_PORT`, `MQTT_USERNAME`, `MQTT_CLIENT_ID`, `MQTT_TOPIC_PREFIX` | Bearbeitbar | Compose-Neuerstellung übernimmt Broker-/Consumerkonfiguration. |
| `storage`: `STORAGE_QUEUE_SIZE`, `STORAGE_RECORDING_MODE`, `STORAGE_RETENTION_MINUTE_DAYS`, `STORAGE_RETENTION_HOUR_DAYS`, `STORAGE_RETENTION_DAY_DAYS` | Bearbeitbar | Neuerstellung nötig. Aufnahmeart braucht dokumentierte Migration; endliche/verkürzte Retention kann Datenbereinigung bewirken. Validierung erzwingt Aufbewahrungshierarchie. |
| `storage`: `SMARTMETER_URL` | Write-only | URL nicht an Browser zurückgegeben; nach Neuerstellung aktiv. |
| `storage`: `SMARTMETER_POLL_SECONDS`, `SMARTMETER_TIMEOUT_SECONDS`, `HOUSE_HISTORY_SOURCE`, `HOUSE_MQTT_TOPIC_PREFIX` | Bearbeitbar | Neuerstellung nötig; Polling-/Zuordnungsparameter. `HOUSE_MQTT_TOPIC_PREFIX` ist nur der Fallback zur Legacy-Quellenkennung; keine automatische Archivmigration. |
| `storage`: `DB_PASSWORD`, `DB_PASSWORD_FILE`, `MQTT_PASSWORD`, `MQTT_PASSWORD_FILE`, `MQTT_PASSWORD_HOST_FILE` | Geschützt | Storage-Compose verwendet DB-Dateimount statt Inline-`DB_PASSWORD`; `MQTT_PASSWORD` wird nicht weitergereicht. Keine Passwortdatei lesen/schreiben. |
| `storage`: `DB_NETWORK` | Bearbeitbar | Name des bereits vorhandenen externen DB-Netzes; nach Neuerstellung (Web: mit History-Overlay). Speichern legt kein Netz an. |
| `storage`: `COMPOSE_PROFILES` | Geschützt | Profilwahl ändert den Dienstumfang; expliziter Betreiberschritt. |
| `weboverlay`: `MQTT_HOST`, `MQTT_PORT`, `MQTT_TOPIC_PREFIX`, `ESP32_MQTT_TOPIC_PREFIX`, `MQTT_CLIENT_ID`, `MQTT_USERNAME`, `WEB_STALE_SECONDS`, `WEB_HISTORY_ENABLED`, `WEB_HOUSE_HISTORY_ENABLED`, `HOUSE_HISTORY_SOURCE`, `HOUSE_MQTT_TOPIC_PREFIX`, `SMARTMETER_POLL_SECONDS`, `SMARTMETER_TIMEOUT_SECONDS`, `SMARTMETER_STALE_SECONDS` | Bearbeitbar | Datei speichern, Compose-Neuerstellung des Webdienstes übernimmt Werte. Archivschalter bleiben rein lesende Funktionen; kein Cache-/Archivschreibrecht. `HOUSE_MQTT_TOPIC_PREFIX` ist nur der Fallback zur Legacy-Quellenkennung. |
| `weboverlay`: `MQTT_PASSWORD`, `SMARTMETER_URL` | Write-only | Geheimnis/URL wird nicht an Browser zurückgegeben; Neuerstellung nötig. |
| `weboverlay`: `WEB_PORT`, `WEB_BIND_ADDRESS`, `WEB_HTTPS_PORT`, `WEB_TLS_HOST` | Bearbeitbar | Werte wirken auf Portbindung/Zertifikatsnamen; Compose-Neuerstellung nötig. Nur vorhandenes HTTPS-Profil konfigurieren, keine Firewall-/TLS-Freigabe impliziert. |
| `weboverlay`: `HISTORY_DB_HOST`, `HISTORY_DB_PORT`, `HISTORY_DB_NAME`, `HISTORY_DB_USERNAME` | Bearbeitbar | History-Overlay/Serviceumgebung wird erst nach Compose-Neuerstellung aktualisiert; SQL-HTTP bleibt lesend. |
| `weboverlay`: `HISTORY_DB_PASSWORD_FILE`, `HISTORY_DB_PASSWORD_HOST_FILE`, `MQTT_PASSWORD_FILE`, `MQTT_PASSWORD_HOST_FILE` | Geschützt | Geheimnisdateien/Mountpfade werden separat provisioniert; bleiben außerhalb des Editors. |
| `weboverlay`: `DB_NETWORK` | Bearbeitbar | Name des bereits vorhandenen externen DB-Netzes; nach Neuerstellung (Web: mit History-Overlay). Speichern legt kein Netz an. |
| `weboverlay`: `COMPOSE_PROFILES` | Geschützt | Profilwahl ändert den Dienstumfang; expliziter Betreiberschritt. |
| `weboverlay`: `SETTINGS_EDITOR_ENABLED`, `SETTINGS_EDITOR_ORIGIN`, `WEB_CONTROL_ORIGIN` | Geschützt / nicht katalogisiert | Sicherheitsbootstrap-/Originwerte aus Compose-Interpolation; nicht über den Editor selbst änderbar. Änderung muss über Betreiberdatei erfolgen und verlangt Website-Neuerstellung. Origin-/CSRF-Schutz ist keine Authentifizierung. |
| `weboverlay`: `EVSE_TLS_HOST` (aus `WEB_TLS_HOST` bzw. `WEB_BIND_ADDRESS`) | Durch `WEB_TLS_HOST` abgedeckt | Interne HTTPS-Containerumgebung, kein separater `.env`-Schlüssel; Profil-/Zertifikatsbetrieb erfordert Betreiberprüfung und Neuerstellung. |

### Nicht-Env-Einstellungen

Diese Felder gehören nicht zu einer Dienst-`.env`; ihre Ziele und Wirkungen
sind deshalb separat ausgewiesen. Leere/NULL-Werte bleiben bewusst unbekannt.
Speichern von Regelprofilen ist keine Moduswahl und aktiviert keine Automatik.

| Bereich / Feld | Eingabe / Ziel | Wirkung und Grenze |
|---|---|---|
| Regelgrundlage `installation.phases` | Geprüfte Ladephasen (1–3 oder nicht festgelegt); `weboverlay/charging.json` im Settings-only-Mount | Stammdatum für spätere Regelung, keine automatische Erkennung oder Freigabe. |
| Regelgrundlage `installation.meter_includes_wallbox` | Hauszähler enthält Wallbox (Ja/Nein/nicht festgelegt); gleicher Speicher | Quellenzuordnung, keine Messung oder Topologieannahme. |
| Profil Manuell `manual.current_ma` | Vorlage 6–32 A, gespeichert als Integer mA | Nur Regelvorlage; startet/ändert keinen Ladevorgang. |
| Profil PV `pv.max_import_w` | Netzbezugsgrenze 0–100000 W | Entwurf; kein Messwert oder aktivierter Regler. |
| Profil PV `pv.max_current_ma` | Profilmaximum 6–32 A, Integer mA | Zusätzlich zu Geräte-/Installationsgrenzen; keine Freigabe. |
| Profil PV `pv.adjust_seconds` | Verzögerung 0–3600 s | Nicht angewendet, solange kein Regler ausdrücklich aktiviert ist. |
| Profil PV `pv.pause_seconds` | Pausenverzögerung 0–3600 s | Nicht angewendet; kein Laufzeitbefehl. |
| Profil PV `pv.resume_seconds` | Wiederaufnahmeverzögerung 0–3600 s | Nicht angewendet; kein Laufzeitbefehl. |
| Profil Benutzerdefiniert `custom.max_import_w` | Netzbezugsgrenze 0–100000 W | Eigenständige Entwurfsvorlage. |
| Profil Benutzerdefiniert `custom.max_current_ma` | Profilmaximum 6–32 A, Integer mA | Keine Installation-/Gerätegrenze und keine Freigabe. |
| Profil Benutzerdefiniert `custom.adjust_seconds` | Verzögerung 0–3600 s | Entwurf, nicht ausgeführte Regel. |
| Profil Benutzerdefiniert `custom.pause_seconds` | Pausenverzögerung 0–3600 s | Entwurf, nicht ausgeführte Regel. |
| Profil Benutzerdefiniert `custom.resume_seconds` | Wiederaufnahmeverzögerung 0–3600 s | Entwurf, nicht ausgeführte Regel. |
| Profil Benutzerdefiniert `custom.pv_enabled` | PV-Grenze berücksichtigen: Ja/Nein/nicht festgelegt | Boolean-Vorlage; allein kein Aktivierungsauftrag. |
| Profil Benutzerdefiniert `custom.use_schedule` | Zeitfenster anwenden: Ja/Nein/nicht festgelegt | Boolean-Vorlage; es läuft keine Zeitsteuerung. |
| Profil Benutzerdefiniert `custom.weekdays[]` | Bis 7 eindeutige ISO-Wochentage 1–7 | Array der Tage, an denen Fenster beginnen. |
| Profil Benutzerdefiniert `custom.windows[]` | Bis 16 eindeutige `{from,to}`-Paare HH:MM | Im selben JSON-Objekt; Ende vor Beginn bedeutet Folgetag. Keine Uhrzeitregelung in der Settings-Stufe. |
| Profil Benutzerdefiniert `custom.outside_window` | `pause`, `manual` oder nicht festgelegt | Verhalten außerhalb der Fenster als Entwurf, keine Startfreigabe. |
| Regelprofile `schema_version`, `timezone` | Fest `1` und `Europe/Vienna`; nicht editierbare Vertragsfelder | Mit den Profilen gespeichert; Versions-/Zeitbasis, keine eigenen Eingabefelder. |
| Darstellung `evse-theme-v1` | Auswahl Hell/Dunkel; `localStorage` dieses Browsers | Browserlokal, kein Server-/`.env`-Speicher. Systemdarstellung entfernt den gespeicherten Override. Bleibt nach Reload im selben Browser erhalten. |
| RFID-Karten: UID-Widerruf | UID nur temporär im Passwortfeld; expliziter POST `/api/esp32-control` als `revoke` | Firmware/NVS des ESP32 als Ziel; write-only, nicht in HTML/URL/Storage/Logs ausgeben. Kein `.env`- oder Profilfeld. Anlernen/Abbrechen sind ebenfalls explizite ESP32-Kommandos; Status/Kartenanzahl kommen aus frischer Inspektion. Hardwarewirkung ist nicht durch den PHP-Settings-Test belegt. |

**Prüfzuordnung:** Regelprofile und Theme werden im echten Browsertest
`tests/stack/settings-input-browser.cjs` am isolierten PHP-Testserver gespeichert
und erneut geladen; der Theme-Override wird zusätzlich browserlokal nach Page
Reload geprüft. RFID ist kein Teil dieses PHP-Fixtures. Den bestehenden
synthetischen UI-/Transportnachweis ohne ESP32-/Hardwarezugriff enthält
`rasppi/weboverlay/tests/esp32-browser.cjs` (insbesondere UID-Redaktion,
Widerruf, Anlernen und explizite Kommandogrenzen); dies ist kein realer
Firmware-/NVS-Nachweis.

### Quellen und Audit

- Compose-Quelle: `rasppi/compose.yaml`, `rasppi/wallbox/compose.yaml` und
  `compose.auth.yaml`, `rasppi/storage/compose.yaml` samt `compose.auth.yaml`,
  `rasppi/weboverlay/compose.yaml`, `compose.auth.yaml` und
  `compose.history.yaml`. `compose.*-test.yaml`/Fixture-Dateien sind
  Testdienste, keine freizugebenden Betriebsdienste.
- Schema und Einstufung: `rasppi/weboverlay/php/EnvSettingsCatalog.php`;
  Eingaben/Labels/Beispiele und secret-/readonly-Verhalten:
  `rasppi/weboverlay/static/env-settings.js`;
  HTTP-/Origin-/CSRF-Grenzen: `EnvSettingsHttp.php`;
  Speichern, Revision, Secretredaktion, atomarer Austausch und fehlende
  Laufzeitanwendung: `EnvSettingsStore.php` sowie `SETUP.md`,
  Abschnitt „Settings: echte Env-Dateibearbeitung …“.
- Automatisierte Prüfnachweise im Checkout: `rasppi/weboverlay/tests/env-settings.php`
  prüft Katalog/Dienstgrenzen, Schema- und Related-Validierung, Secretredaktion,
  Schreibschutz, Konflikte/Locks, atomare Dateien, Fehler-/Symlinkfälle und
  Wegwerfdateien. `tests/settings-provision.php` prüft die isolierte
  Einrichtung. `tests/env-settings.php` selbst ist ausdrücklich Docker-only.
  Diese Quellen belegen Testabdeckung, nicht dass diese Prüfung in dieser
  Arbeitsphase ausgeführt wurde.

#### Ausgeführte Modellprüfung und Grenzen

Der Lauf `bash tests/stack/settings-model.sh <Webruntime-Image> <Browser-Image>`
prüft die Matrix anhand des tatsächlichen PHP-Katalogs und der Interpolationen
in acht produktiven Compose-Dateien. Ergebnis: 94 Einstufungen, darunter 71
bearbeitbare Felder (UART 9, Wallbox 15, Storage 22, Web 25). Ein Chromium-Browser
auf einer internen Docker-Bridge ohne Hostport füllte jedes dieser Felder mit
synthetischen Werten und speicherte über das echte PHP-Formular. Die echte
HTTP-Antwort und der erneute GET hatten dieselbe Revision; geheime Werte erschienen
in keiner Antwort und nach dem Laden auch nicht im Eingabefeld.

Geprüft wurde danach für **jeden Schlüssel** der erwartete Wert im aufgelösten
Compose-Modell aus derselben gespeicherten Dienstdatei. Dazu gehören z. B.
Hostport, Gerätezuordnung, TLS-Hostname und DB-Netzname statt nur der gleichnamigen
Umgebungsvariable. Für History-DB-Felder gilt das History-Overlay, für die alte
HOUSE-Quellkennung muss der vorrangige neue Schlüssel leer sein. Die benannte
Fixture prüft keine produktive Neuerstellung oder Hardwarewirkung. Insbesondere setzt das Web-History-
Overlay `WEB_HISTORY_ENABLED=1` unabhängig vom Wert der Dienstdatei; Schalter
allein richten weder externe Netze, Secretmounts noch Datenbankschemas ein.
