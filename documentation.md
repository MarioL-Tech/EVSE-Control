# Technische Dokumentation

[Einrichtung und Betrieb](SETUP.md) · [Roadmap](ROADMAP.md) · [Softwareabnahme](docs/aufgaben-checkliste.md)

Die folgenden Kapitel bündeln technische Verträge, Registerreferenzen und
historische Prüfnachweise. Datierten Zwischenständen folgt jeweils der spätere
Integrationsstand. Keine Softwareprüfung ersetzt eine Hardwarefreigabe.

**Aktuelle Befehlswege:** Manuelle Aufträge erreichen den Reader über
[MQTT](docs/mqtt-protocol.md#bedienkanäle). Die optionale [Regelung](#automation-contract)
liest Plan und Hausdaten über HTTP. Beide nutzen den Schreibkern im selben
RS485-Portbesitzer. Das [ESP32-Gateway](#esp32-gateway-contract) besitzt den
UART-Port und kann keine Wallboxbefehle ausführen.

## Inhalt

- [ABB Terra AC Wallbox – Modbus RTU Befehlsübersicht](#abb-terra-ac-modbus-befehle)
- [Wallbox-Schreibkern – Stufe 1, ausschließlich Simulation](#write-core-contract)
- [Manuelle Webbedienung – Arbeitsvertrag Stufe 2](#web-control-contract)
- [Lademodi, Entwürfe und explizite Aktivierung](#charging-profiles)
- [Ladeautomatisierung: Core- und Owner-Integrationsvertrag](#automation-contract)
- [Lademodus: Frontend-Integrationsvertrag](#charging-mode-ui)
- [ESP32-Gateway-Vertrag, Version 1 / Firmware-Protokoll 2](#esp32-gateway-contract)
- [ESP32-Webbedienung: Integration](#esp32-web-ui)
- [Lesende Wallbox-Historie der Website](#history-api)
- [Kalenderhistorie und Verdichtung](#history-range-contract)
- [Haus-Netzleistung: persistente Historie (implementiert, opt-in)](#house-history-contract)
- [Minutenaufzeichnung und Aufbewahrung](#minute-recording)
- [Integrationsauftrag: Bedienung, Betrieb und Prüfung](#integration-checklist)
- [Prüfung der häufig ausgeführten Pfade](#optimierungspruefung)
- [G4 – unabhängige Gesamtprüfung](#abschlusspruefung)

<a id="abb-terra-ac-modbus-befehle"></a>

## ABB Terra AC Wallbox – Modbus RTU Befehlsübersicht

> **Historische Notizen, keine freigegebene Schreibtestanleitung.** Die folgenden
> `mbpoll`-Beispiele sind bei Funktionscode/Registerbreite nicht durchgehend
> belastbar. Maßgeblich sind das Hersteller-PDF v1.7 und der
> [Schreibkernvertrag](#write-core-contract): Stromlimit braucht FC16/zwei Wörter;
> Start=0, Stop=1 an `0x4105`. Echte Schreibtests erst nach Information der Leitung
> und gesonderter Freigabe; Stufe 1 bleibt reine Docker-PTY-Simulation.

> **Schnittstelle:** Modbus RTU über `/dev/ttyUSBEVSEcontrol`
>
> **Konfiguration:** 57600 Baud | Parität: Even (8E1) | Modbus ID (Address): 9

---

### 1. Auslesbare Parameter (Read-Only)

| Parameter | Register (Dez / Hex) | Auflösung / Einheit | Befehl zum Ausführen (`mbpoll`) |
| :--- | :--- | :--- | :--- |
| **Seriennummer** | `16384` / `0x4000` | Unsigned (4 Reg.) | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -c 4 -B -0 -1 -b 57600 -P even -s 1 -r 16384 -t 3:int` |
| **Firmware-Version** | `16388` / `0x4004` | Unsigned (2 Reg.) | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -c 2 -B -0 -1 -b 57600 -P even -s 1 -r 16388 -t 3:int` |
| **Max. Hardware-Strom** | `16390` / `0x4006` | 0,001 A (mA) | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -c 2 -B -0 -1 -b 57600 -P even -s 1 -r 16390 -t 3:int` |
| **Fehlercode (Error Code)** | `16392` / `0x4008` | 0 = kein Fehler | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -c 2 -B -0 -1 -b 57600 -P even -s 1 -r 16392 -t 3:int` |
| **Kabel-Verriegelungsstatus** | `16394` / `0x400A` | Status-Code | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -c 2 -B -0 -1 -b 57600 -P even -s 1 -r 16394 -t 3:int` |
| **Ladestatus (Charging State)** | `16396` / `0x400C` | IEC 61851-1 Status | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -c 2 -B -0 -1 -b 57600 -P even -s 1 -r 16396 -t 3:int` |
| **Aktuelles Stromlimit** | `16398` / `0x400E` | 0,001 A (mA) | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -c 2 -B -0 -1 -b 57600 -P even -s 1 -r 16398 -t 3:int` |
| **Ladeströme L1, L2, L3** | `16400` / `0x4010` | 0,001 A (mA) (6 Reg.) | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -c 6 -B -0 -1 -b 57600 -P even -s 1 -r 16400 -t 3:int` |
| **Spannungen L1, L2, L3** | `16406` / `0x4016` | 0,1 V (Wert/10) (6 Reg.) | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -c 6 -B -0 -1 -b 57600 -P even -s 1 -r 16406 -t 3:int` |
| **Wirkleistung (Active Power)** | `16412` / `0x401C` | 1 Watt (W) | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -c 2 -B -0 -1 -b 57600 -P even -s 1 -r 16412 -t 3:int` |
| **Gelieferte Energie (Session)** | `16414` / `0x401E` | 1 Wattstunde (Wh) | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -c 2 -B -0 -1 -b 57600 -P even -s 1 -r 16414 -t 3:int` |

---

### 2. Steuerbare Funktionen (Write-Only)

| Funktion | Register (Dez / Hex) | Wertebereich | Befehl zum Ausführen (`mbpoll`) |
| :--- | :--- | :--- | :--- |
| **Ladesession STARTEN** | `16645` / `0x4105` | Wert: `0` | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -B -0 -1 -b 57600 -P even -s 1 -r 16645 -t 3:int 0` |
| **Ladesession STOPPEN** | `16645` / `0x4105` | Wert: `1` | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -B -0 -1 -b 57600 -P even -s 1 -r 16645 -t 3:int 1` |
| **Ladestrom setzen (6 A)** | `16640` / `0x4100` | `6000` mA | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -B -0 -1 -b 57600 -P even -s 1 -r 16640 -t 3:int 6000` |
| **Ladestrom setzen (10 A)** | `16640` / `0x4100` | `10000` mA | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -B -0 -1 -b 57600 -P even -s 1 -r 16640 -t 3:int 10000` |
| **Ladestrom setzen (16 A)** | `16640` / `0x4100` | `16000` mA | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -B -0 -1 -b 57600 -P even -s 1 -r 16640 -t 3:int 16000` |
| **Kabel entriegeln** | `16643` / `0x4103` | Wert: `0` (Dosenmodell) | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -B -0 -1 -b 57600 -P even -s 1 -r 16643 -t 3:int 0` |
| **Kabel verriegeln** | `16643` / `0x4103` | Wert: `1` (Dosenmodell) | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -B -0 -1 -b 57600 -P even -s 1 -r 16643 -t 3:int 1` |
| **Timeout setzen (60s)** | `16646` / `0x4106` | 10–65535 Sek. | `mbpoll /dev/ttyUSBEVSEcontrol -m rtu -a 9 -B -0 -1 -b 57600 -P even -s 1 -r 16646 -t 3:int 60` |

<a id="write-core-contract"></a>

## Wallbox-Schreibkern – Stufe 1, ausschließlich Simulation

> Historischer Stufe-1-Vertrag. Die fehlende produktive Aktivierbarkeit und das
> erforderliche Installationslimit auch für Stop wurden inzwischen ausdrücklich
> durch [manuelle Webbedienung, Stufe2](#web-control-contract) ersetzt: ohne
> Login/Freischalter, Stop ohne Strommaximum. Die Core-Register-/Fristen-/ACK-/
> Unsicherheitsregeln bleiben erhalten. Keine tatsächlichen Hardwaretests erfolgt.

Stand: 2026-10-30. Beauftragt sind ein C++17-/libmodbus-Schreibkern und isolierte
Docker-Tests, **keine echten Wallbox-Schreibtests oder Pi-Aktivierung**. Vor einem
späteren Schreibtest muss der Projektinhaber seine Leitung informieren und den
konkreten Hardwaretest gesondert freigeben. Simulation ist keine Hardwaregarantie.

### Produktionsgrenze

**Historischer Umfang der Stufe 1:** Die folgende Beschreibung der deaktivierten
Runtime gilt nicht für den heutigen Dauerbetrieb. Nur `--once` bleibt ein
reiner Leseaufruf. Für Bedienaufträge gilt der [Webvertrag](#web-control-contract).

`rasppi/wallbox/src/write_core.hpp/.cpp` ist eine interne, synchrone Schnittstelle.
Der bisherige Reader bleibt alleiniger Besitzer seines libmodbus-Kontexts und
RS485-Ports; Polls und mögliche spätere Befehle gehören auf denselben Thread.
Der Core öffnet, schließt oder reconnectet keinen Port und besitzt keine Queue.
Aufrufe von anderen Threads werden vor Buszugriff verweigert.

Im Runtimeprogramm ist ausschließlich `WritePolicy{}` (deaktiviert, ohne
Installationslimit) verdrahtet. **Es gibt keine Auftragsquelle und keinen CLI-,
Env-, Compose-, stdin-, HTTP- oder MQTT-Aktivierungsweg.** Auch ein aktualisiertes
Readerimage bleibt FC03-only. MQTT-/JSON-/Live-Verträge bleiben unverändert.
Nur das separate Build-Testprogramm `wallbox-write-probe` bekommt aktivierte
Testpolicies. Es akzeptiert nur geprüfte Linux-PTYs und wird weder installiert
noch in das Runtimeimage kopiert. Kein neues Produktionsprogramm zum Schreiben.

### Register und Telegramme

Primärquelle: [ABB Terra AC Modbus Communication v1.7](docs/wallbox/ABB_Terra_AC_Charger_ModbusCommunication_v1.7.pdf),
Seiten 6 und 9–11. Registeradressen werden ohne zusätzliche 40001-Verschiebung
verwendet; Slave-ID 9 gehört der Wallbox, nicht dem Pi als Master.

| Typisierter Auftrag | Fester Schreibzugriff |
| --- | --- |
| `SetCurrent` | FC16 (`0x10`), `0x4100`, genau zwei Register, UInt32 in mA, MSW zuerst |
| `Start` | FC06, `0x4105`, ein Register, **0** |
| `Stop` | FC06, `0x4105`, ein Register, **1** |

6/10/16 A entsprechen 6000/10000/16000 mA und den Wortpaaren
`0000 1770` / `0000 2710` / `0000 3E80`. Ein Register ist ein 16-Bit-Wort,
nicht ein Byte. Keine frei wählbaren Register/Funktionscodes/Rohtelegramme in der
Core-Auftragsschnittstelle. Socket-Lock, Fallback-Limit und Kommunikationstimeout
werden in dieser Stufe **nicht geschrieben**. Historische `mbpoll`-Notizen sind
keine freigegebene Testanleitung; insbesondere sind Start/Stop dort widersprüchlich.

Die High-level-Schreibfunktionen von libmodbus 3.1.6 prüfen nicht das vollständige
ACK-Echo: bei FC06 fehlen Adress-/Wertvergleich, bei FC16 der Adressvergleich.
Darum verwendet dieser Core bewusst die öffentlichen libmodbus-Funktionen
[`modbus_send_raw_request`](https://libmodbus.org/reference/modbus_send_raw_request/)
und [`modbus_receive_confirmation`](https://libmodbus.org/reference/modbus_receive_confirmation/):
Framing, CRC und Empfang bleiben in libmodbus. Zusätzlich werden Länge, Slave,
Funktion, Adresse und Wert bzw. Registeranzahl der Antwort exakt geprüft.
Kein eigener serieller Treiber und keine neue Modbus-Bibliothek.

### Freigaben, Stromgrenzen und Startvorbereitung

Vor jedem Core-I/O werden deaktivierte Policy, Thread, Auftragstyp, explizites
Installationsmaximum, Stromwert, monotone Deadline, Shutdown und verbundener
Unicast-RTU-Kontext geprüft. Die Deadline darf höchstens zehn Sekunden nach
Auftragsannahme liegen; Standardaufträge sind abgelaufen. Keine UTC-/Wanduhr-TTL.

- Zulässige Vorgabe mindestens **6000 mA**. Stop ist ein eigener Auftrag mit
  `current_ma=0`, kein versteckter Unter-6-A-Pausenbefehl.
- Das **explizite** Installationsmaximum ist erforderlich; es gibt weder einen
  angenommenen 16-A- noch 32-A-Installationsdefault. Als zusätzliche konservative
  Softwareobergrenze akzeptiert Stufe 1 höchstens 32000 mA. Das ist **keine**
  Aussage über die tatsächlich zulässige Stromstärke einer Installation.
- Vor `SetCurrent` und `Start` wird `0x4006/07` per FC03 neu gelesen. Fehlende,
  fehlerhafte, unter 6 A oder über der Softwaregrenze liegende Angaben sperren
  den Auftrag. Die Vorgabe muss auch innerhalb dieses Hardwaremaximums liegen.
- `SetCurrent` schreibt genau einmal. Nur ein gültiges ACK mit anschließendem
  lesbarem wirksamem Limit `0x400E/0F <= Vorgabe` bereitet einen Start vor.
  Ein niedrigeres wirksames Limit, auch 0, kann internes Lastmanagement sein:
  **kein Setpoint-Echo und kein Nachweis, dass tatsächlich Strom fließt**.
- `Start` benötigt dieselbe frische Vorgabe im selben Core/Bussitzung, vor Ablauf
  der ursprünglichen SetCurrent-Deadline. Es prüft Hardwaremaximum und den
  bestehenden FC03-Telemetrieblock erneut: Fehlercode muss 0, Ladezustand bekannt
  (0–4) und wirksames Limit höchstens die vorbereitete Vorgabe sein.
  Ein Startversuch verbraucht die Vorbereitung, auch bei späterer Ablehnung.
  Kein implizites SetCurrent, kein automatischer Start und kein Wiederanlauf.
- `Stop` hebt die Startvorbereitung auf, schreibt einmal und braucht keine
  erfolgreiche Hardwarelimit-/Fehlerstatus-Vorabfrage. Die grundsätzliche
  Schreibpolicy samt Installationslimit und lebender Verbindung bleibt nötig.
- Jeder neue SetCurrent-Versuch verwirft eine ältere Vorbereitung. Ein Busfehler
  oder explizites `invalidate_session()` sperrt den Core bis zum bewussten
  Neuaufbau der Sitzung/des Cores; kein stilles Entsperren beim nächsten Poll.

Das Handbuch beschreibt Pause unter 6 A und Wiederaufnahme „über 6 A“.
Wiederaufnahme bei exakt 6 A bleibt eine Frage für die spätere Hardwareabnahme.
Eine Vorgabe ist eine **Obergrenze**, keine Anforderung eines garantierten Stroms.

### Ergebnis, Beobachtung und unklarer Ausgang

`WriteResult` trennt Status, festen Fehlergrund, `attempted`, `acknowledged` und
optionale Beobachtungen. `attempted=true` bedeutet Eintritt in den Sendepfad;
auch bei Sendefehler kann eine Wirkung nicht pauschal ausgeschlossen werden.
Ein ACK bestätigt nur das Protokoll, **nicht aktives Laden oder erfolgreiche
physische Abschaltung**. Nach bestätigtem Start/Stop wird `0x400C/0D` gelesen:
Zustand 4 bedeutet beobachtetes Laden; 0–3 beobachtet nicht ladend; andere Werte
bleiben unbekannt. Ein noch ladender Zustand nach Stop bleibt sichtbar und wird
nicht in eine erfundene Abschaltbestätigung umgedeutet.

Nach einem gültigen ACK ändern fehlendes Readback, Shutdown oder Deadline den
Auftrag nicht nachträglich zu „nicht gesendet“. Startvorbereitung entfällt, wenn
die Limitbeobachtung fehlt, zu hoch oder nach Deadline/Shutdown nicht mehr nutzbar
ist. Bei Start ist das zurückgegebene wirksame Limit eine **Vorabbeobachtung**,
der Ladezustand nach ACK eine anschließende Beobachtung; keine Dauerzustandszusage.

**Genau ein Send-Aufruf pro Auftrag, keine automatische Wiederholung:**
libmodbus-Error-Recovery steht ausdrücklich auf `NONE`. Timeout, Teilantwort,
CRC-/Slave-/Funktions-/Echoabweichung führen zu `outcome_unknown` und gesperrtem
Core. Keine automatische Kompensation, kein unmittelbares unsicheres Readback und
kein Reconnect im Core. Der Besitzer muss danach Verbindung/Sitzung bewusst
erneuern, frischen Istzustand lesen und einen etwaigen **neuen** Auftrag gesondert
entscheiden; alte Aufträge werden niemals aufgehoben/nachgeholt. Ein später
passender Istwert kann bereits vorher bestanden haben und beweist keinen Erfolg
des unbestätigten Auftrags.

Gültige Modbus-Ausnahmen 1/2/3 werden als Geräteablehnung klassifiziert.
Andere Ausnahmen bleiben bezüglich Wirkung unklar; insbesondere bedeutet Code 5
„angenommen/in Bearbeitung“, **nicht abgelehnt**. Alle sperren die Sitzung.

Vor jedem I/O wird Deadline/Abbruch erneut geprüft, das Response-Timeout auf das
verbleibende Budget begrenzt und Byte-Timeout deaktiviert. Vor Empfang wird bereits
verbrauchte Sendezeit berücksichtigt. Ursprüngliche Response-/Byte-Timeouts werden
anschließend wiederhergestellt; Error-Recovery bleibt aus. Ein bereits laufender
synchroner libmodbus-/OS-Aufruf kann durch das Abbruchflag nicht rückgängig gemacht
werden. Keine harte Gesamtfrist für sämtliche OS-/Treiberblockaden versprochen.

### Reproduzierbare Tests – ohne Wallbox und Produktionsbroker

Vom Repository-Hauptverzeichnis, ausschließlich Docker:

```bash
docker build --target build -t evse-wallbox-tests rasppi/wallbox
docker run --rm --network none evse-wallbox-tests ctest --test-dir /src/build --output-on-failure
```

Keine `--device`-Freigabe, Produktionsnetzwerke, Pi-Adressen oder Secrets nötig.
Die bestehenden Decoder-, FC03-PTY- und lokalen MQTT-Tests bleiben erhalten und
fordern weiterhin **ausschließlich FC03** für den ausgelieferten Reader. Neu sind
Release-aktive No-I/O-Validierungstests und eine eigene PTY-Schreibsimulation mit
vollständigem Framevergleich, Grenz-/Readback-/Fehler-/Shutdownfällen und Zählern
gegen Wiederholungen. Der Testprobe verweigert reale serielle Gerätepfade.

CI baut/testet Bookworm und Trixie; Bookworm bleibt unveränderter Produktionsdefault.
Die tatsächlichen libmodbus-/libmosquitto-Paketversionen stehen im Buildlog.
Der erste vollständige Codeabgleich besteht beide Distributionen mit allen fünf
Suiten und Runtime-Sperrprüfung. Konkreter Code-/Run-/Freigabestand zentral in
[PR #64](https://github.com/MarioL-Tech/EVSE-Control/pull/64). Kein ARM-, Firmware-,
Dauerbetriebs- oder Hardwarefreigabenachweis durch diese Tests.

### Spätere Hardwareabnahme – noch nicht freigegeben

Vorher Leitung informieren, Termin und verantwortliche Person abstimmen. Modell,
Firmware, erlaubten externen Steuerzugriff und tatsächliches Installationsmaximum
prüfen; einen sicheren Lade-/Fahrzeugzustand und erreichbaren Ansprechpartner
organisieren. Niemals einen zweiten Master neben dem Reader starten.

Ein gesonderter Folgeauftrag muss erst einen ausdrücklich gesperrten/geschützten
Testzugang, Abbruchkriterien und ein konkretes Protokoll bereitstellen. Darin
angeforderte Werte, gültige Protokollantworten, wirkliche Readbacks und beobachtetes
Laden getrennt dokumentieren. Keine testweise Erhöhung über geprüfte Grenzen,
kein automatisches Wiederholen nach Timeout und keine Automationsfreigabe aus
einem einzelnen erfolgreichen Test. Dieses Dokument enthält bewusst **keine
ausführbaren Hardware-Schreibbefehle**.

MQTT-Bedienvertrag, Zugriffsschutz, Slider mit „Übernehmen“ und Solar-/Netzbezugs-
regeln folgen separat. Anonymer LAN-Settingseditor ist keine Freigabe anonymer
Ladebefehle; gewünschte Abschaltschwellen/Zeiten werden nicht geraten.

<a id="web-control-contract"></a>

## Manuelle Webbedienung – Arbeitsvertrag Stufe 2

Stand 2026-10-30; implementiert. Aktuellen Docker-Prüfstand über PR#67 prüfen
(Grundbefehlsweg PR#65, ARM64-Probe PR#66);
kein Hardwareabnahmenachweis.
Ausdrücklich ohne Login oder zusätzlichen Freischalter; jeder erreichbare Nutzer
im vertrauenswürdigen LAN/VPN darf bedienen. Login folgt separat. Keine öffentliche
Freigabe. CSRF/Host-/Originprüfung ist KEINE Authentifizierung. Keine Agent-Pi- oder
Hardwaretests. Erster realer Schreibtest später ausschließlich über das Weboverlay,
nach Information der Leitung und gesonderter Testfreigabe.

### Nicht geratene Stromgrenzen

Die genannten 16 A sind nur eine Vermutung. Die Oberfläche liest das Wallboxmaximum
aus 0x4006/07; das ist KEIN Beleg für eine zulässige Installationsbelastung.
`WALLBOX_INSTALLATION_MAX_MA` muss separat tatsächlich konfiguriert werden, ohne
16-/32-A-Default (6000–32000 mA). Obergrenze = Minimum aus gemeldeter Geräte-,
konfigurierter Installations- und konservativer 32-A-Softwaregrenze. Ausgelesene
Gerätegrenzen außerhalb6000..32000 mA sind nicht nutzbar und werden nicht still
heruntergerechnet. Ohne gültige Grenzen kein Start/keine Stromvorgabe, jedoch kein Login/Freischalter. Stop benötigt
keine Stromerhöhung und daher kein Installationsmaximum; Verbindung/Frische bleiben
nötig. Die Hardwaregrenze und Firmware-Rohwert werden nur gelesen, nicht gesetzt.

### Befehlsweg und Protokoll

Browser → neuer PHP-Endpunkt `/api/wallbox-control` → bestehender MQTT-Broker →
eigener ControlChannel im bestehenden C++-Reader → WriteCore/libmodbus.
Kein zusätzlicher Container/Daemon/DB-Zugriff; kein zweiter Modbusmaster. Vorhandener
MQTT-Telemetriepublisher, PHP-Subscriber, Live-/Archiv-APIs und SQL bleiben unabhängig.

Das Readerimage baut libmosquitto 2.0.21 aus SHA256-gepinnter Upstreamquelle
mit lokalem Empfangspatch. MQTT Remaining Length über 4096 Bytes wird bereits
vor der Payloadallokation abgewiesen, nicht erst im 160-Byte-Anwendungscallback.
TLS/Threading und Upstreamframing bleiben erhalten. Ein exportierter Grenzwert-
marker wird beim Linken und vor Channelstart verlangt; eine ungepatchte System-
bibliothek ist kein still unterstützter Produktionsersatz. Der reine Docker-
TCP/PTY-Test verlangt: 4096-Byte-Paket akzeptiert, 4097-Byte-/64-MiB-Header ohne
Body schnell abgewiesen, Telemetrie läuft weiter. Keine solche Netzprobe an
Produktionsbroker/-reader ausführen. Der Website-End-to-End-Test verwendet
dieselbe Readerbibliothek. Upstreamlizenzen liegen unter
`/usr/share/doc/evse-libmosquitto/` im Image.

Die Docker-Probe lädt dieses Artefakt ausdrücklich über
`/usr/local/lib/libmosquitto.so.1`, ohne generische System-/SONAME-Fallbacksuche.
Das ersetzt nicht den unabhängigen Abgleich der tatsächlich im Reader geladenen
Bibliothek über `/proc/<pid>/maps`, Marker, Version und reale TCP-/PTY-Prüfung.
Native AMD64-/ARM64-Reader-CI deckt Bookworm/Trixie ab; Runtime-Smoke verlangt
sofortige Symbolauflösung (`LD_BIND_NOW=1`). CI-Ergebnis am jeweiligen Commit
prüfen, nicht daraus reale Pi-/Wallboxabnahme ableiten.

MQTT3 liefert RETAIN bei Livezustellung an bereits abonnierte Clients als false.
PHP publiziert deshalb nie retained; der Reader verwirft zusätzlich ankommendes
RETAIN=true. Primärer Schutz gegen Altwiederholungen sind neue Sessions,
einmalige monotone Leases und Dedupe, nicht dieses Bit allein. Der Wegwerf-
End-to-End-Fall kombiniert einen retained gespeicherten Auftrag mit ungültiger
alter Session/Lease; er belegt die kombinierte Ablehnung, keinen eigenständigen
RETAIN-Bit-Nachweis mit ansonsten gültiger unverbrauchter Lease.

Pro HTTP-Anfrage ein kurzlebiger PHP-MQTT-Client mit eindeutiger Client-ID und
denselben Backend-Zugangsdaten. Erfolgreichen SUBACK der eindeutigen Ergebnistopics
abwarten, danach genau einmal QoS0/nicht-retained veröffentlichen; keine Publish-
Wiederholung und keine automatische Verbindungserneuerung. Schleifen/Frames/Antwort
begrenzt, Client im finally schließen. Auch HTTP-/Browserabbruch ist kein Rückruf
eines bereits gesendeten Auftrags: Ausgang bleibt ggf. unbekannt, kein Auto-Retry.

Topics `<prefix>/control/request` und `<prefix>/control/result/<id>`.
Exakter ASCII-Payload, maximal 160 Bytes:

`v1|id|session|lease|operation|milliamps`

- id/session/lease: genau 32 kleine Hexzeichen, id zufällig; Session/Lease bei
  `inspect` und `diagnose` genau `-|-`, Strom 0. Operation exakt `inspect|diagnose|set_current|start|stop`.
- Start/SetCurrent: UInt32-Dezimal ohne Vorzeichen, 6000–32000 mA; Stop 0.
- `inspect` liest Hardwaremaximum/Firmware im Portbesitzerthread und liefert eine
  zufällige, an die Reader-/Bus-/Broker-Sitzung gebundene Lease. Frist acht Sekunden
  auf monotoner Readeruhr, nicht vom Browser oder beim verspäteten Empfang erneuert.
- Jede schreibende Webaktion verbraucht eine solche Lease einmalig. Ein erneuter
  Inspector ist read-only. Vor jedem POST wird serverseitig frisch inspiziert;
  Browser darf keine Topics, Leases, Register, Fristen oder Brokerziele vorgeben.
- Queue höchstens vier, ein aktiver Auftrag. Dedupe-/Ergebniseinträge höchstens128,
  Leases höchstens64; keine noch gültigen Reservierungen bei Überfüllung verdrängen.
  Gleiche id/gleicher Payload: niemals erneut ausführen; gespeichertes Ergebnis
  höchstens erneut melden. Gleiche id/anderer Payload: nicht ausführen.
- Reconnect/Restart/Busfehler: neue Session, alte Leases und wartende Befehle
  verwerfen. Laufende Auftragsschritte vor jedem I/O gegen Sitzung/Shutdown prüfen.
  Callback macht niemals serielles I/O. Telemetriepolls dürfen nicht verhungern.

Start bedeutet im Web **explizit Stromvorgabe vorbereiten, dann Start** im selben
Core/Ownerthread und innerhalb derselben Lease. Kein Start nach fehlender/unklarer
Vorbereitungsbestätigung. Ergebnis hält beide Schritte getrennt fest; eine bereits
übernommene Stromvorgabe wird bei später fehlendem Start nicht verheimlicht.
Kein impliziter Core-Write und kein aufgehobener Auftrag für Reconnect.

### Stromlimit-Diagnose

„Diagnose → Stromlimit prüfen → Werte auslesen“ ruft einmalig
`GET /api/wallbox-diagnostics` ohne Parameter auf, kein POST oder Steuer-Inspect.
Der Reader bedient `diagnose` nachrangig ohne Lease mit FC03 (ABB v1.7):
Firmware und Geräteobergrenze ab 0x4004, wirksames Limit ab 0x400E und
Kommunikations-Timeout 0x4020. Nicht unterstützte optionale Adressen
(Illegal Data Address) bleiben unbekannt. Die Abfrage hebt keine Schreibsperre auf.
Vor jedem Block muss der volle Reader-Antworttimeout bis zum nächsten Poll
und innerhalb der dreisekündigen Auftragsfrist verbleiben. Andernfalls entfällt
die Momentaufnahme zugunsten der regulären Bedienung und Telemetrie.
Die Werte werden nacheinander gelesen und sind kein atomarer Live-Datensatz.

Nur bei dieser Operation enthält die MQTT-Antwort zusätzlich `diagnostics`:
`timeout_s`, `effective_ma` sowie `requested_ma`, `source` (manual/automation),
`acknowledged` und `age_s` (monoton). Die letzten vier Felder sind bis zum
ersten FC16-Versuch im laufenden Reader null. Auch Startvorbereitungen
und unbestätigte Versuche zählen. 0x4100 ist nicht lesbar. Die Differenz ist
wirksames Limit minus letzter Versuch, kein Beweis für eine bestimmte Ursache.
HTTP gibt bei Erfolg diese Felder mit status, firmware_raw und hardware_max_ma
aus, ohne Sitzungsdaten. Bei Fehler keine alten Werte zeigen.


### JSON-Ergebnis

Maximal 4096 Bytes, Schema 1, id/operation/status/reason, session, lease (nur Inspect),
fresh_for_seconds (8 bei gültiger Lease), minimum_ma=6000, software_max_ma=32000,
hardware_max_ma/installation_max_ma/effective_max_ma/firmware_raw nullable.
`write` und `preparation` nullable mit WriteCore-Status, festem reason, attempted,
acknowledged, hardware_max_ma/effective_current_ma/charging_state_raw und
charging_observed nullable. Protokoll-ACK, tatsächlicher Ladezustand und wirksames
Limit sind NICHT gleichbedeutend. Kein Secret/Hostname/Rohpayload in API oder Log.

HTTP GET/HEAD ohne Query: `{status,csrf,inspection,command:null,command_sent:false}`.
POST exakt JSON `{operation:'start'|'stop'|'set_current',current_ma:integer}` plus
Origin/Host/Fetch-Site/CSRF; höchstens1024 Byte, doppelte/unbekannte Schlüssel ablehnen.
GET liest nur, POST publiziert genau einen logischen Schreibauftrag nach Inspect.
Antwort `{status,csrf,inspection,command,command_sent}`: status `ok` bedeutet erhaltene
Antwort, NICHT erfolgreiches Laden. `unavailable` vor Command-Publish bedeutet kein
Schreibauftrag versendet; `outcome_unknown` danach niemals als nicht gesendet
darstellen. Command kann selbst einen ACK/technische Ablehnung/unklaren Ausgang
melden. Alle API-Zugriffe network-only/no-store, keine PWA-/Offline-POST-Queue.

### Oberfläche

Die Bedienkarte steht auf der Übersicht, Diagnosedaten unter `/diagnose`.
Ein Wechsel zu PV oder Benutzerdefiniert fordert die [Regelung](#charging-profiles)
an, belegt aber weder deren Aktivierung noch einen tatsächlichen Ladevorgang.
Die alte URL `/wallbox` leitet GET und HEAD mit 302 nach `/` um; andere Methoden
liefern 405 ohne Weiterleitung. `/api/wallbox-control` bleibt unabhängig.
Start/Stop, Slider (1-A-Schritte), Ampereanzeige und „Übernehmen“;
Ziehen ändert ausschließlich den Entwurf, niemals einen Modbuswert. Kein Speichern
von Befehlen im localStorage und keine Wiederholung bei Reload/Pageshow/Retry.
Ohne gültige Installationsgrenze bleibt der reine lokale Entwurf editierbar:
6..32A als Softwareentwurfsbereich, bei bekannter gültiger Hardware enger.
Das ist ausdrücklich KEINE Installationsfreigabe. Start/Übernehmen bleiben ohne
gültige explizite Grenzen gesperrt, auch nach lokalem Verschieben. Ein einziger
zulässiger Ganzamperewert von 6 A ist nicht verstellbar.
Die gespeicherte manuelle Vorlage wird für den ersten Entwurf auf ganze
Ampere abgerundet und auf den Entwurfsbereich begrenzt. Eine verspätete
Profilantwort überschreibt keine manuelle Änderung. Eine Änderung der Grenzen
kann einen nicht mehr zulässigen Entwurf ungültig machen. Keine Historienaufnahme
auf der Übersicht; die 16 Kurvenpräferenzen bleiben unabhängig.

**Rückmeldung zum letzten manuellen Auftrag:** Die Anzeige nennt die beim Klick
angeforderte Stromgrenze, nicht den späteren Sliderstand. Ein FC16-ACK und das
danach gelesene wirksame Limit sind zwei verschiedene Befunde. Fehlt die
Rücklesung oder liegt das Limit über der Vorgabe, darf die Vorbereitung keinen
Start auslösen. Eine erneute Grenzüberschreitung unmittelbar vor Start wird
ebenfalls ausgewiesen. Ein ausgebliebener Start macht eine bereits gesendete
Stromvorgabe nicht rückgängig.

Nach bestätigtem Start oder Stop bezeichnet „Laden bei Rücklesung“ den Zustand
beim unmittelbar folgenden Leseversuch. „Unbekannt“ ist nicht „Nein“.
Die Phasenströme und der aktuelle Ladezustand kommen weiterhin aus separaten
Telemetrieabfragen. Sie können zeitlich vor dem Auftrag liegen und klären eine
verlorene Antwort nicht nachträglich auf. Kein automatischer Neuversuch.

<a id="phase-1-pruefmatrix"></a>

### Phase 1 – Prüfmatrix der manuellen Bedienung

Die [Web-CI](.github/workflows/weboverlay-docker.yml) startet für den
Browserdurchgang einen eigenen Broker, PHP, den Telemetrie-Subscriber und
den C++-Reader im isolierten Docker-Netzraum. Nur das simulierte Gerät
besitzt die Gegenseite des virtuellen seriellen Ports (PTY). Der Browser
verwendet die echten Steuerungs- und Live-APIs. Die Hausquelle ist simuliert.

| Prüfziel | Konkreter Nachweis |
| --- | --- |
| Entwurf und Grenzen | [Browser mit Testantworten](rasppi/weboverlay/tests/wallbox-control-browser.cjs): verspätete Vorlage, Schieben und Reload ohne Schreibauftrag, fehlende Installations- oder Gerätegrenze bei verfügbarem Stop, ESP32 nicht erreichbar. [Schreibkern](rasppi/wallbox/tests/write_test.py): Grenzwechsel, abgelaufene Vorbereitung und exakte Antwortprüfung. |
| Übernehmen | [Browser bis PTY](rasppi/weboverlay/tests/control-mode-e2e-browser.cjs): 9 A anfordern, ACK und 9 A zurücklesen. Geräteablehnung bei 11 A ändert das Limit nicht. Falsche FC16-Wortzahl trotz gültiger CRC bei 14 A: Ausgang unbekannt, auch wenn die Telemetrie später 14 A zeigt. |
| Start | [PTY-Gegenstelle](rasppi/weboverlay/tests/control-e2e.py): Auf 12 A folgen 13 A Rücklesung, Warnung und kein Starttelegramm. Bei 9 A folgen Vorbereitung und Start; L1 liefert davon unabhängig 4,25 A (Anzeige 4,3 A). Im letzten Fall wird der simulierte Start ausgeführt, aber der Testbroker vor der Antwort beendet. HTTP 504 darf weder Erfolg noch Nichtversand behaupten. |
| Stop | Im PV-Ablauf manueller Stop nach Schutz-Stop mit bestätigter Rücklesung. Beim späteren Stop ohne Antwort bleibt der Ausgang unklar. [HTTP bis PTY](rasppi/weboverlay/tests/control-e2e.py) prüft zusätzlich Stop ohne Installationsgrenze nach Readerneustart. |
| Kein Nachholen | Browser zählt POSTs, die PTY prüft alle Schreibtelegramme in Reihenfolge. [HTTP-/MQTT-Test](rasppi/weboverlay/tests/control-http.cjs) trennt einen Abbruch nach Veröffentlichung vom Ausfall vor Versand. [Darstellungstests](rasppi/weboverlay/tests/wallbox-control.test.cjs) unterscheiden fehlende Werte von Null. |

Die Werte sind ausschließlich Testdaten. Weder die vorgegebenen Zustände noch
die Antwortzeiten des Simulators sind Aussagen über das Verhalten einer Anlage.

<a id="charging-profiles"></a>

## Lademodi, Entwürfe und explizite Aktivierung

Der optionale Hintergrundregler ist im bestehenden Reader integriert.
[Automatisierung](#automation-contract) beschreibt Laufzeit und Sicherheitsgrenzen.
Es gibt keine automatische Aktivierung alter
Vorlagen oder gespeicherter Absicht nach Readerneustart.

### Übersicht

Drei native, gegenseitig ausschließende Optionen: PV-Regelung, Manuell und
Benutzerdefiniert. Eine bewusste Wahl erfasst einen unveränderlichen Snapshot
der gespeicherten Regeln mit neuer Aktivierungs-ID und frischem Readerguard.
Erst der Reader bestätigt seinen Reglerzustand; HTTP-Erfolg heißt angefordert,
nicht tatsächliches Laden. Reload/Pageshow/Settingsspeichern aktivieren nichts.
Alte Reader bleiben manuell bedienbar, Automatik dort nicht auswählbar.
Start/Übernehmen sind nur manuell verfügbar. Stop bleibt bei geprüfter Verbindung
unabhängig von Modus/ESP32/Settings möglich und setzt einen manuellen Override.
Keine automatische Wiederaufnahme bis zu einer neuen bewussten Aktivierung.
Manuell auswählen allein ist kein Stop; bisherige Grenzen/CSRF bleiben erhalten.

Wiederholte Erklärtexte entfallen. Die drei Einstellungsprofile sind einzeln
auf-/zuklappbar, standardmäßig geschlossen. Ungültige Eingaben öffnen beim
Speicherversuch ihr Profil. Zahlen- und Zeitfelder sowie Wochentage sind
für die Bedienung auf kleinen Bildschirmen angeordnet.
Die Rückmeldung zum letzten Bedienauftrag steht direkt bei den Aktionen.
Sie unterscheidet insbesondere Ablehnung, Teilstart und unklaren Ausgang.
Protokollbestätigung, übernommener Strom und gemessener Ladezustand sind
unterschiedliche Informationen. Die Übersicht enthält keinen separaten
Abschnitt „Auftragsdetails und Grenzen“.
Fehlende Installationsgrenze wird direkt als Sperrgrund angezeigt; ein
ausgelesenes 32-A-Gerätemaximum ist niemals Installationsfreigabe.

### Settings

Strukturierte Felder statt freier Regeln/Befehle. Nicht festgelegte Zahlen und
Entscheidungen bleiben NULL, keine geratenen Schwellen oder Verzögerungen.

- Manuell: optionale Ladestromvorlage in A (gespeichert als mA).
- PV: maximaler Netzbezug in W, Profil-Strommaximum, Verzögerungen vor
  Stromanpassung, Pause und Wiederaufnahme.
- Benutzerdefiniert: dieselben Grenz-/Zeitwerte, Entscheidung PV-Grenze beachten,
  Zeitfenster verwenden, bis zu sieben Wochentage und 16 Zeitfenster; außerhalb
  der Zeitfenster „Pausieren“ oder „Manuell bedienen“, zunächst nicht festgelegt.
- Zahlenformate: Strom 6000..32000mA; Netzbezug 0..100000W; Verzögerungen
  0..3600s. Das sind Eingabegrenzen, keine Betriebsdefaults/Hardwarefreigaben.
- Zeitzone fest Europe/Vienna. Format HH:MM, Anfang ungleich Ende; ein über
  Mitternacht eingetragenes Fenster bezeichnet den Folgetag. Doppelte Fenster
  werden abgewiesen. Zeitfenster und Zeitumstellungen bewertet der Reader,
  nicht das Einstellungsformular. Unvollständige Vorlagen bleiben inaktiv.

Die Hausmessquelle liefert im siebten Feld die Netzleistung in Watt:
positiv für Bezug, negativ für Einspeisung. Der Regler arbeitet unabhängig
vom Browser und benötigt eine ausdrücklich konfigurierte Installationsgrenze.
Für die PV-Berechnung müssen Phasenzahl und Zählerposition bekannt sein.

### Speicherung und HTTP

`/api/charging-settings` liest/speichert ausschließlich nicht geheime Regel-
vorlagen. Keine MQTT-Verbindung, SQL-, Hardware-, Shell- oder Dockeroperation.
Die Antwort enthält stets `automation_available:false`. Nur GET/HEAD/POST,
keine Queryparameter, strikte Host/Origin/Fetch-Site/Session-CSRF-Prüfung wie bei
manueller Bedienung. Kein Login; nur vertrauenswürdiges LAN/VPN. Explizites POST
mit `{revision,config}`, maximal16KiB, keine unbekannten/doppelten Schlüssel.
GET/HEAD erzeugen keine Regeldatei. Alle API-Zugriffe network-only/no-store.

Speicherziel ist ausschließlich `weboverlay/charging.json` im bestehenden
Settings-only-Mount (`/run/evse-settings`). Kein neuer Mount, kein vollständiger
beschreibbarer Projektbaum. Verzeichnisse müssen bereits durch den Operator
bereitgestellt sein und UID10001 gehören. Dateien dürfen keine Symlinks oder
Hardlinks sein. Persistenter separater Lock `charging.lock`, maximal200ms,
SHA256-Revision/409-Konflikt, Tempdatei/fsync/Revisionsnachprüfung/atomarer Rename.
Config0640, Lock0600; private lesende Operatorgruppe wie bei .env. Keine perfekte
CAS-Zusage gegen fremde gleichberechtigte Writer ohne gemeinsamen Lock.

„Regeln speichern“ speichert nur Vorlagen – **aktiviert keine Automatik, ändert
keine laufenden .env-Werte und startet keinen Ladevorgang**. Kein Autosave oder
POST-Retry. Konflikt/unklarer Speicherausgang wird angezeigt, Entwurf bleibt
erhalten und muss bewusst neu geladen werden. Die bestehende .env-Konfiguration
und insbesondere `WALLBOX_INSTALLATION_MAX_MA` werden nicht ersetzt.

<a id="automation-contract"></a>

## Ladeautomatisierung: Core- und Owner-Integrationsvertrag

Stand: 2026-11-26. Eigenständige Module auf Basis `c5ac0d7`, jetzt in den einzigen
Reader-Owner integriert; kein Hardwarezugriff und kein neuer Dienst/Container.
HTTP-API, Website-DNS-Alias, Statusanzeige und zentraler Installationsguide werden
vom Parent integriert/geprüft. Gesamt-Codeheadd4d60ef besteht Web41135320070,
native Reader-Matrix41135320145, UART41135320067 und Firmware41135320025/
41135313126. Keine Pi-/Hardware-/Dauerbetriebsabnahme, kein zusätzlicher finaler
unabhängiger Modellreview wegen Kontingent. Finale PR-Checks beachten.
Diese Datei ist zugleich das Änderungsledger dieses eng begrenzten Teilauftrags.

Die Gesamtverdrahtung umfasst inzwischen read-only Plan-API, explizite
Modusaktivierung, Websitealias und Settingsfelder; Docker-Gesamtprüfung bestanden.
Automatik verwendet ihren aktuellen HTTP-Plan/kausalen Guard, keine manuelle
MQTT-Lease: Brokerausfall darf insbesondere einen möglichen Schutz-Stop nicht
sperren. Bereits angenommene manuelle Absicht bleibt als Owner-Marker auch nach
Queueablauf oder MQTT-Verlust wirksam. Bei Uhrfehler während zuvor laufender
Automatik höchstens ein rein monoton befristeter Schutz-Stop, sonst Freeze.
Zwei kohärente Zeitbeobachtungen können nur die Referenz reparieren, niemals
selbst reaktivieren; neue explizite Aktivierung bleibt erforderlich.
Gesunde HTTP-Heartbeats/TTL-Erneuerung sind kein Sitzungswechsel. Nur geänderter
Planinhalt/Gültigkeit/Uhrfehler wechseln dessen Generation; vor jedem I/O werden
aktuelles Budget und Zeitfenster erneut geprüft. Ausreichender neuer Überschuss
oder ein unabhängiger Hausfehler im Custommodus ohne PV stornieren keine Aktion.
Bereits beobachtete Aktivierungs-IDs dürfen nie wieder scharfstellen: maximal4096
je Readerprozess ohne Verdrängung, danach sicher gesperrt bis Neustart und neuer
bewusster Wahl mit neuem Guard. Keine versteckte unbegrenzte Replayliste.

### Öffentliche Schnittstellen (`wallbox::automation`)

- `initialize_vienna_timezone()` **vor Threads** aufrufen: setzt pro Prozess einmal
  `TZ=Europe/Vienna`/`tzset`. UTC-Ausgaben müssen weiter `gmtime_r` verwenden.
- `HttpSource(string base_url)`, `snapshot()` liefern
  `shared_ptr<const Snapshot>`. Der produktive Owner verwendet ausschließlich
  `WALLBOX_AUTOMATION_WEB_URL`, Default leer = deaktiviert. Der ältere reine
  Core-Helper `environment_base_url()` (`WALLBOX_WEB_BASE_URL`/technischer DNS-
  Default) bleibt ABI-unverändert, wird vom Owner ausdrücklich NICHT benutzt.
  Nur HTTP(S)-Origins ohne
  Zugangsdaten, Pfad, Query oder Fragment; angehängt werden ausschließlich
  `/api/charging-plan` und `/api/smartmeter`. Keine Browser-URL, MQTT oder Modbus.
  Ein Thread, Zwei-Sekunden-Zyklus, Abbruch und Join im Destruktor.
- `Input`: `now` monotone Sekunden; `utc` Epochsekunden; kopierte `Sources`;
  `activation_guard` als vom Reader erzeugter kausaler Epochwert (32 kleine
  Hexzeichen), ausdrücklich NICHT aus HTTP übernommen;
  `bus_connected`; optionales bestehendes `Telemetry sample` mit explizitem
  `sample_at` (monotoner erfolgreicher Readzeitpunkt, kein Heartbeat) und
  `sample_expires`; `hardware_max_ma` mit `hardware_expires`; explizite
  `installation_max_ma`. **Kein Standortdefault**; 32 A sind nur Softwareobergrenze.
- `Engine::step(Input)` ergibt null oder genau eine `Action` mit `Operation::Stop`,
  `SetCurrent`, `Start`, Ziel-mA, Seriennummer, Generation, Aktivierungs-ID,
  Konfigurationsrevision, Guard, Ausgabezeit/UTC und gemeinsamer monotoner
  Drei-Sekunden-Deadline.
- Vor **jedem** WriteCore-I/O (auch zwischen SetCurrent und Start)
  `engine.accepts(action, latest_input)` prüfen. Dies prüft auch manuelle Sperren;
  die freie Funktion `action_is_current` prüft nur Quellen/Ticket. `accepts` ist
  jetzt nicht const: auch hier beobachtete neue Nonces werden während offener
  Aktionen quarantänisiert; Zeit-/Busfehler verriegeln die Engine.
  Bei false nichts mehr senden;
  `complete(action,{attempted, acknowledged, set_current_ack_without_verified_limit})`
  melden. Das zweite Feld bestätigt den **gesamten** Aktionsvertrag; das dritte
  gilt nur für eigenständiges SetCurrent mit strikt passendem FC16-ACK, aber
  ohne rechtzeitig validierte Limitbeobachtung ≤ Ziel (`current_limit_checked`).
  Es gilt weder für verlorene Schreib-ACKs noch für die Vorbereitung eines
  zusammengesetzten Starts. Der Owner priorisiert manuelle
  Befehle, hält den einzigen RS485-Port und führt maximal eine Aktion je Poll aus.
  `Start` bedeutet ausdrücklich **SetCurrent, danach Start im selben WriteCore
  und derselben Deadline**. Vor dem automatischen Start muss auch der letzte
  volle Registerblock noch „angesteckt, nicht ladend“ zeigen. Seine Spannungen
  und seine Wallboxleistung ersetzen die älteren Pollwerte für die abschließende
  Budgetprüfung; keine Frist wird verlängert. Die manuelle Startprüfung bleibt
  unverändert. Aggregat-ACK nur bei beiden strikten ACKs. Wenn nur der
  erste Teil versucht wurde und der zweite entfällt, `attempted=true,
  acknowledged=false`: Automatik friert ein. Kein Retry, kein zweiter Master.
- `manual_override()` vor jedem manuellen Start/Stop/SetCurrent: verriegelt die
  Automatik bis neuer Aktivierungs-ID mit passendem Readerguard. Offene Aktionen
  bleiben bis `complete` erhalten, auch nach manuellem Eingriff. Manuelles Stoppen bleibt unabhängig vom
  Enginezustand verfügbar. Doppelte/veraltete `complete`-Meldungen werden ignoriert.
- `status()`/`status_name()`; reine `schedule_contains(Profile, utc)`.

HTTP-Vertrag: Schema 1 aus dem Parentauftrag, inklusive nullable Site-Feldern.
`activation.guard` ist ein erforderlicher String aus exakt 32 kleinen Hexzeichen;
ein Default-Manualplan darf 32 Nullen liefern, aber keinen passenden Bootguard
vortäuschen. HTTP aktualisiert niemals den Guard des Reader-Owners.
Unbekannte/fehlende Pflichtwerte erlauben keinen automatischen Start. Smartmeter
bleibt bestehendes Schema 1: signed `power_w`, `fetched_at` ISO8601 UTC mit optional
bis sechs Nachkommastellen, `age_seconds`, **verbleibende** `fresh_for_seconds`.
TLS-Prüfung/CA bleiben aktiv, Proxy und Redirect aus; Verbindung 500 ms, Gesamt
1500 ms je Request; Header 8 KiB, Body 16 KiB, HTTP 200, endliche Zahlen, keine
doppelten JSON-Schlüssel. Keine URL-/Credential-/Rohdatenlogs. Transportausfall
behält nur ursprüngliche Frist; explizite Unknown-/NULL-/Fehlerantwort sperrt.
Gleiches `fetched_at` kann seine erste Frist niemals verlängern. Generationen
ändern sich bei Publikation und verhindern veraltete Owner-Aktionen.

### Regeln und Sicherheitsgrenzen

Erste gültige Aktivierung nach Boot ist nur Baseline, auch bei persistiertem PV.
Nur neue explizite ID aktiviert; Speichern/GET/Reload nicht. Revision ohne neue ID,
Busverlust, Zeitfehler und nicht bestätigter versuchter Write frieren bis zur
nächsten expliziten Aktivierung ein. ACK ist kein Nachweis tatsächlichen Ladens.
Start wartet auf neues `charging=true`, Stop auf `false` mit einem streng neueren
`sample_at` als vor der Aktion; kein vorliegender Read beweist einen Writeeffekt.
Keine Wiederholung.
Eine neue Aktivierung darf niemals den Zeitfehler derselben Eingabe löschen.
Ungültige UTC/Monotonie/Drift (>2 s) wird nicht als neue Zeitbaseline installiert;
erst eine gültige Uhr plus wirklich neue Aktivierung kann die Sperre lösen.
Während der Sperre darf ein endliches lokales Zeitpaar als Vergleichspunkt
dienen, nicht als Freigabe. Beim nächsten Poll müssen beide Uhren seitdem
kohärent fortgeschritten und der HTTP-Uhrfehler aufgehoben sein. Zurück auf
die alte Zeitachse zu springen kann selbst ein zweiter Uhrfehler sein. Auch
eine nur an der I/O-Grenze beobachtete Abweichung zählt. Eine gleichzeitig
mit einem Fehler gesehene Aktivierungs-ID wird nicht später nachgeholt.
Bei Uhrfehler ist ausschließlich der oben beschriebene einmalige monotone
Schutz-Stop zulässig; bei Busverlust findet kein serieller Auftrag statt. Stop-Tickets
brauchen dagegen ausdrücklich KEIN frisches Sample, keine Hausdaten und keinen
Hardwarecap: zuvor beobachtetes oder per Start-ACK angefordertes Laden genügt
für genau einen Schutz-Stop. Danach bleibt unbekanntes Laden unbekannt und löst
keine Wiederholung aus. Ein versuchter Stop ohne ACK friert ein.
Ein abgelaufenes oder zurückgewiesenes Uhrschutz-Ticket ist endgültig
verbraucht. Ein neuer, frischer manueller Modusauftrag mit passendem Guard
übergibt die Verantwortung auch während laufender I/O. Eine alte ID oder
ein fremder Guard dürfen den Uhrschutz-Stop nicht verdrängen.

Der Owner erzeugt mit begrenztem CSPRNG einen neuen Guard je Boot und rotiert ihn
nach jedem manuellen Start/SetCurrent/Stop sowie unklarem Buskontext. Vor manuellen
Befehlen `manual_override` aufrufen. Guard ist Kausalversion, keine Authentifizierung.
Nur eine neue Aktivierungs-ID mit exakt passendem nichtleerem Guard darf rearmen;
Guardwechsel allein reicht nicht. Verspätete Mode-POSTs mit altem Guard dürfen
keinen manuellen Stop aufheben. Vor jedem laststeigernden I/O gilt erneut die
Guard-/Snapshotprüfung; Schutz-Stop ist vom Guard unabhängig, aber nicht von der
manuellen/Freeze-Sperre. GET/Refresh/Reconnect rotiert den Guard nicht automatisch.
Während einer offenen Aktion beobachtete Nonces (auch aus `accepts`) bleiben
verbraucht; ein später unklarer Ausgang erfordert eine erst danach beobachtete
explizite ID. Bis zu 64 solche IDs bleiben pro Engine quarantänisiert, auch nach
Rearm; Überlauf sperrt bis zum Engine-/Readerneustart statt alte IDs zu vergessen.
Moduswechsel während I/O friert konservativ auch bei späterem ACK ein; keine
aufgeschobene Aktivierung wird nach `complete` automatisch ausgeführt.
Nach beobachtetem Fahrzeugende kein Blindstart bis Ab-/Anstecken oder Aktivierung.

PV: bekannte Phasenzahl und Zählertopologie erforderlich. Mindestens so viele
gültige Spannungen 150–300 V; W/A = Phasenanzahl × größte gültige Spannung.
Budget = erlaubter Bezug − Hausleistung + Wallboxleistung (nur wenn mitgemessen).
Abgerundete ganze Ampere, begrenzt durch Profil, Standort, frisches Hardwaremaximum
und Software32A, Minimum6A. Darunter verzögert pausieren, darüber verzögert starten;
Anpassung nach konfigurierter Verzögerung. Importgrenze 0–100000 W; Hardwaremaximum
6000–32000 mA. Vor der Rückkopplung muss Wallboxleistung endlich und nichtnegativ
sein. Alle fünf PV-Profilparameter sind Pflicht, keine geratenen Defaults. Custom
ohne PV benötigt weder Hausleistung, Importgrenze noch Zählertopologie; Phasenzahl
1–3, Stromgrenzen und Verzögerungen bleiben auch dort Pflicht.
Bestätigtes Sollziel statt wirksamen Limits merken: internes Lastmanagement löst
keine Wiederholungen aus. Quellenablauf während aktiver Automatik löst höchstens
eine noch mögliche Stopaktion aus; Wiederanlauf braucht frische Daten/Verzögerung.
Ein Start-ACK ohne neu beobachtetes Laden ist weiterhin eine erteilte Freigabe.
Eine neue PV-/Custom-Aktivierung setzt die Verzögerungen neu an, verwirft aber
weder diese Freigabe noch ihr letztes bestätigtes Soll oder einen ausstehenden
Stop. Das gilt auch beim erneuten Aktivieren desselben Modus. Ein neueres
`charging=false` allein schließt die Startfreigabe nicht: Erst beobachtetes
Ladeende, Abstecken oder Stop mit nachfolgender Nichtladebeobachtung beenden sie.
Eine bewusste Aktivierung von **Manuell** oder ein angenommener manueller Auftrag
übergibt die Verantwortung ohne impliziten Stop an den Bediener. Erst eine weitere
gültige Aktivierung übergibt sie zurück; sie darf auch nach Fahrzeugende neu starten.
Währenddessen keinen zweiten Start und keine Stromerhöhung senden. Sinkt das
Budget, ist nach Anpassungsverzögerung ein niedrigerer Sollstrom zulässig; unter
6 A oder außerhalb eines Pause-Fensters nach Pausenverzögerung einmal stoppen,
auch wenn noch kein Ladestrom beobachtet wurde. Außerhalb `manual` bleibt
unverändert ohne automatische Aktion.

Ist das angeforderte Limit niedriger als das letzte bestätigte Soll oder das
beobachtete wirksame Limit, genügt ein FC16-ACK ohne passende rechtzeitige
Rücklesung **nicht** als Reduktionsnachweis. Das alte Soll bleibt erhalten,
die Regelung friert ein. Genau bei der nächsten Entscheidung ist bei weiter
offener Freigabe oder beobachtetem Laden ein einziger Schutz-Stop möglich
(normales 3-s-Ticket, intakter Bus/Uhr, kein wartender manueller Schreibauftrag).
Ein bereits wartender, rein lesender Inspect kann diesen einmaligen Stop nicht
verdrängen. Ein wegen Ablauf, Bus- oder Uhrfehler verworfenes Schutzticket
wird nicht wieder zulässig. Kein Wiederholen
von SetCurrent, kein Nachholen des Stops nach Buswiederkehr, kein automatischer
Neustart. Eine neue Auto-ID allein löst die Sperre nicht: Bei ungeklärter
Freigabe bleibt nur die bewusste manuelle Übernahme; nach beobachtetem Ende
oder Abstecken ist eine neue Aktivierung erforderlich. Ein reiner Inspect
repariert allenfalls den Transport und belegt keinen Writeeffekt.
Fehlt dagegen der Schreib-ACK selbst, gibt es keine solche Stop-Ausnahme.
Nach neuer bewusster Aktivierung ist das vor dem unklaren SetCurrent bekannte
Soll keine verlässliche Basis für eine Erhöhung oder Reduktion: Solange der
Start noch auf Ladebeobachtung wartet, bleibt jeder positive Sollauftrag
gesperrt, ein nötiger Stop bei Nullbudget bleibt möglich.

Custom: feste Wiener Ortszeit, Wochentage 1–7, maximal16 Fenster, ODER-Verknüpfung,
Ende exklusiv. Übernachtfenster gehören zum Startwochentag. Gleiche Endpunkte sind
ungültig (kein geratenes 24h-Fenster). Zeitumstellung gilt nach echter Ortszeit;
beide wiederholten Herbststunden werden gleich behandelt. Außerhalb `pause` stoppt,
`manual` lässt bestehendes Laden unverändert und erzeugt keine Automatikaktion.
Ohne manuellen Override kann innen wieder Automatik laufen.

**Keine harte Netzanschluss-Schutzfunktion:** abgetastete Rückkopplung/Verzögerungen
garantieren keine augenblickliche absolute W-Grenze.

Feste Enginestatuscodes: `awaiting_activation`, `manual`, `manual_override`,
`frozen`, `invalid_configuration`, `source_unavailable`, `manual_handling`,
`unplugged`, `adjusting`, `pausing`, `resuming`, `awaiting_start`, `awaiting_stop`,
`charging`, `vehicle_finished`. HTTP: `waiting`, `ok`, `transport_unavailable`,
`invalid_response`, `disabled`, `clock_error`, `invalid_base`.

### Einrichtung und Rückmeldung auf der Übersicht

- Ohne Reader-URL bleibt die Automatik aus. Die Übersicht nennt die interne
  Website-Origin und den erforderlichen Reader-Neustart durch Neuerstellen. Bei
  falscher URL, nicht abrufbarem Plan oder deaktiviertem Settings-Editor zeigt
  sie den jeweiligen Prüfschritt. Weder ein Link noch ein Reload schaltet frei.
- `GET /api/charging-mode` liefert für genau die gelesene Entwurfsrevision
  zusätzlich `missing_by_mode: {pv: [...], custom: [...]}` mit bekannten
  Feldnamen. Die Übersicht benennt fehlende Felder vor dem POST. Der Server
  prüft sie beim tatsächlichen POST unter Lock erneut. Eine leere Liste ist
  **keine** Bestätigung von Gerät, Standortgrenze oder Ausführung.
- Manuelles Starten/Stromsetzen bleibt an die üblichen technischen Grenzen
  gebunden; Stop ist davon und von den Modus-APIs unabhängig. Ein passiver
  Settings-GET blockiert die Handbedienung nicht. Wählt der Betreiber Manuell,
  kann er bei ausgefallenem Regler-/Profilzugang die Handbedienung verwenden.
  Das schaltet nicht still den Reader um: erst ein tatsächlich angenommener
  manueller Auftrag hat beim Owner Vorrang. Die UI kennzeichnet den nicht
  bestätigten Moduswechsel; ein möglicherweise gesendeter POST wird nie wiederholt.
- Der Owner meldet die ausgewertete Plan-ID mit dem zugehörigen Reglerstatus,
  nicht eine zwischenzeitlich eingetroffene, noch nicht verarbeitete HTTP-Absicht.

### Weboverlay: Entwurfsentscheidung

[Die beiden statischen Entwürfe](docs/web-entwuerfe.html) zeigen dieselben
Beispieldaten, keine Livewerte. A priorisiert Ladeleistung und Flussrichtung,
B erleichtert den Vergleich vieler Zahlen. **A für Orientierung und Bedienung,
B für Messwertlisten.** Im bisherigen Dashboard lagen bei 390 px die Aktionen
unter vier Messkarten und drei großen Modusschaltern. Das neue Layout soll
den Weg zu Status und Stop verkürzen, ohne zusätzliche Steuerwege einzubauen.

| Situation | Was erkennbar sein muss | Sichere nächste Aktion |
| --- | --- | --- |
| Laden | Modus, gemessene Leistung und Limit getrennt | Weiter beobachten oder gezielt stoppen |
| Pause | Pausengrund, keine Energie zum Fahrzeug vortäuschen | Frist bzw. ausreichendes Budget abwarten |
| Daten fehlen | Betroffenen Messpfad markieren, keine Nullwerte erfinden | Zu Diagnose wechseln |
| Unklarer Ausgang | Letzter Auftrag und unabhängige Messung, keine Erfolgsmeldung | Rücklesung prüfen, nicht automatisch erneut senden |

**Gestaltungsregeln:** Petrol als Akzent, kontrastreiche Texte auf ruhigen
Flächen, tabellarische Ziffern mit Einheit, eindeutige Titel und wiederkehrende
Abstände. Touchziele mindestens 44 px hoch. Der erreichbare Stop bleibt die
bestehende Aktion der Übersicht, kein Fernbefehl aus den Leseseiten. Nur
frisch belegte Flussrichtungen animieren; bei reduzierter Bewegung statisch
und bei Messlücken keine Richtung. Netzeinspeisung ist kein PV-Ertragswert.
Die untere Mobilnavigation darf weder Tastaturfokus noch das Seitenende verdecken.

Die Docker-Prüfung in `docs/web-entwuerfe.cjs` vergleicht Seiten, Zustände
und Scrollpositionen. `docs/web-entwuerfe-vergleich.cjs` zeigt die jeweilige
Produktübersicht im selben Testaufbau. Es werden ausschließlich synthetische
HTTP-Antworten geliefert. Die statischen Entwürfe sind keine Bedienfreigabe.

### Vorschau und Reglerbeobachtung

**Vorschau:** `static/preview.js` arbeitet im Browser außerhalb des
Speicherformulars. Es gibt keine MQTT-Verbindung, Lease, Aktivierung oder
Schreibschnittstelle. Die Eingaben sind Kopien des lokalen Profilentwurfs und
explizite Testgrenzen. Nur der Live-Eingang liest `/api/state` sowie bei
PV-Bezug `/api/smartmeter`. Die simulierte Aufnahme verändert weder Quelle
noch Budget. Frische, Uhr und eindeutige Beobachtungen begrenzen die Laufzeit
der Daten. Bei einer Messlücke verfällt der simulierte Zustand sofort, auch
wenn die andere Abfrage noch läuft. Ein gemeldeter Uhrfehler beendet die
Vorschau. Nur gemeinsam nochmals geprüfte Antworten führen sie fort.

Die Vorschau bildet die Zielberechnung, Wiener Zeitfenster und Kandidatenfristen
des Readers für ein hypothetisches, sofort folgendes Fahrzeug nach. Sie ist
keine Simulation von Busbestätigung, Fehlerverriegelung oder Fahrzeugladeende.
`tests/preview_vectors.cpp` im Reader erzeugt mit dem produktiven Engine-Code
Eingaben und Erwartungen für `tests/preview-parity.cjs` im Weboverlay. Dazu
kommen unabhängige Tagesverläufe im Engine-Test und Browserprüfungen mit
abgefangenen Anfragen. Ein rechnerischer Zielstrom ist weder ein gesendeter
Auftrag noch eine Messung.

**Aktiver Regler:** Nur bei `inspect` ist in `automation` ein zusätzliches
`decision` zulässig. Fehlend oder null bedeutet: keine aktuelle Berechnung
verfügbar. Felder: `budget_w` (abgerundet) und `max_import_w` (beide null
ohne PV-Grenze), `target_ma` (0 bedeutet Pause), `remaining_ms` (nur während
einer laufenden Frist) und `valid_for_ms`. Gültigkeit höchstens bis zur
nächsten Reglerauswertung, Quellgrenze oder Frist. Die Momentaufnahme ist
an die vorhandene Bedienprüfung gekoppelt, nicht an einen neuen Abfragetakt.
Der Browser zieht die Anfragedauer ab. Weder ein abgelaufener Countdown noch
ein ACK hebt eine Sperre auf. Der Schreibkern bleibt unverändert.
Erst der installierte Anzeige-Listener signalisiert dem GET-Client, dass er
`X-EVSE-Decision: 1` senden darf. Nur dann fordert PHP das Feld über den
[Inspect-Präfix](docs/mqtt-protocol.md) an. Alte Tabs, unbekannte Versionen
und Schreibvorprüfungen behalten die bisherige Schlüsselliste (`control-http.cjs`).
Nach Ablauf verschwindet die Liveansicht samt Countdown. Bis höchstens 15 s
ab Abfrage bleibt eine ausdrücklich nicht mehr aktuelle, datierte Momentaufnahme
ohne Restzeit. Eine neue Beobachtung ersetzt sie, auch bei fehlenden Werten.
Bekannter Wallbox-Messausfall, fehlende benötigte HOUSE-Daten und Offline
verwerfen die Anzeige sofort. Die Rückkehr einer Quelle allein belebt die
Frist nicht wieder. Die Modusmeldung beschreibt den letzten Reader-Stand.
Der aktive Modus bestimmt die Sichtbarkeit der Schlossbedienung auch bei
spät geladenem ESP32-Skript. Während einer Moduswahl bleiben Start und
Übernehmen gesperrt, nicht jedoch Stop. Ein rein lesender Profilabruf hat
diese Sperrwirkung nicht.
Das optionale Feld `decision.reason` unterscheidet `current` (positives Ziel),
`budget` (Budget unter 6 A) und `schedule` (Zeitfenster geschlossen, Vorrang
auch bei gleichzeitig niedrigem Budget). Fehlt das Feld, keinen Grund ableiten.

Auf verbundenem Bus außerhalb einer nötigen Transportwiederherstellung
haben bereits fällige Stops (auch Budgetpause oder Messausfall) und
nachweisliche Stromsenkungen Vorrang vor passiver Bedienprüfung. Diese
behält ihre ursprüngliche Frist. Die
Prüfung darf weder ein Schreibticket erzeugen noch dessen Gültigkeit
verlängern. Manueller Eingriff behält Vorrang, auch im letzten Schreib-Gate.

### Phase 3 – Prüfmatrix ohne Hardware

| Prüfziel | Gegenprobe und Nachweisgrenze |
| --- | --- |
| Tageslast und Grenzen | `rasppi/wallbox/tests/automation_test.cpp`: vier synthetische Tage im 2-s-Takt. Die Tabelle gibt die erwarteten Aktionszeitpunkte und angenommenen tatsächlichen Leistungen getrennt vor. Ein zusätzlicher 720-W-Verbrauch kompensiert im zweiten Fall die erlaubten 720 W Bezug; die Variante ohne Wallboxanteil muss dieselben Entscheidungen treffen. |
| Schutz und Bedienpriorität | [Reader-Docker-CI auf 23bcdf5](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51904467681): Bookworm und Trixie, x86 und ARM64. `automation_owner_test.py` stellt nur HTTP, Broker und serielle Gegenstelle nach. Unter anderem: 16 auf 14 A, Budgetpause und Spannungsverlust jeweils während Inspect, Schutz-Stop vor dessen Antwort, getrennt davon Hausverlust bei Broker-Ausfall. Kein Nachweis an der ABB. |
| Vergleich von Reader und Vorschau | `preview_vectors.cpp` liefert 96 Zweisenkundenschritte je Verlauf. `preview-parity.cjs` prüft zusätzlich anhand von Zeitpunkten und fest berechneten Stufen: 3 × 240 V, 4.319 W reichen nicht für 6 A, 4.320 W genau; 500 W Zuschlag erhöhen die ganzen Ampere auf diesen Stufen um 2/1/0 bei 1/2/3 Phasen. Über Mitternacht zählt der Starttag, beide Herbststunden werden separat geprüft. |
| Sichtbare Entscheidung | `decision-matrix.cjs` nimmt einzelne Punkte aus denselben Engine-Verläufen. Synthetische HTTP-Antworten, kein schnelleres Abfragen der Bedienverbindung. Die Browserprüfung kontrolliert die Anzeige, nicht den MQTT-Transport. Dessen getrennte Gegenproben liegen in `control_channel_test.cpp`, `automation_owner_test.py` und `control.php`. |
| Isolation der Vorschau | `preview-browser.cjs` fängt Anfragen auf der Einstellungsseite ab. Das unbenutzte ESP32-Bedienfeld liest unabhängig seinen Zustand; die Vorschau darf ausschließlich Messwerte lesen. Die Gegenprobe für echte Schreibtelegramme läuft separat an einer PTY. |
| Durchgängiger Reglerpfad | `control-mode-e2e-browser.cjs` und `control-e2e.py`: 10 A im benutzerdefinierten Betrieb, danach PV mit 10.000 W erlaubtem Bezug und 0 W Hauslast ohne Wallbox. Bei 3 × 230 V begrenzt das Profil auf 8 A. Aktivierungs-ID, Anzeige und Restzeit vor der Senkung prüfen. Erst das 8-A-Telegramm löst den Ausfall der simulierten HOUSE-Quelle aus. |
| Einstellungen und Bedienung | `tests/stack/settings-input-browser.cjs`: ungespeicherte Zweiphasen-Vorschau, danach PHP-Speicherung und erneutes Lesen ohne Aktivierung. `charging-settings-browser.cjs`: inaktive Regeln, Korrektur, Nachtfenster und Wochenansicht. `wallbox-control-browser.cjs`: blockierte Moduswahl und weiter erreichbarer Stop. |
| Diagramme und Diagnose | `charts-browser.cjs`, `history-browser.cjs` und `house-history-browser.cjs`: Live- und Archivpunkte, Auswahl per Tastatur und Touch, Lücken und unbekannte Zustände. `gui-evidence-browser.cjs` unterscheidet zwei Bildserien mit getrennten Browserkontexten für vier Seiten, zwei Farbschemata und zwei Breiten je Serie. Die visuelle Prüfung ist ein eigener Schritt. |
| Navigation und Offlinebetrieb | `theme-browser.cjs` und `layout-browser.cjs`: erreichbares Seitenende, Fokus und Bedienung beim Scrollen. `pwa-generation-browser.cjs` und `pwa-browser.cjs`: Shellwechsel, Offline-Seite, Wiederverbindung und Cachegrenzen. Kein Nachweis an einem realen Telefon. |

**Integrierter Nachweis auf `bd3e003` (Docker-CI, simulierte Anlage):**

- **3A/B:** [Reader](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51911325157) und [Web](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51911324933):
  vier Reader-Plattformen mit Owner- und Sanitizer-Tests. Je Weblauf 14.976
  Vergleichsschritte, 26 Anzeigepunkte bei 390 und 1440 px, im durchgängigen
  PV-Fall jeweils 10.000 W Budget und Bezugsgrenze, 8 A Ziel und 9 s Restzeit
  beim Ablesen. 13 erwartete Schreibtelegramme im getrennten Bedienlauf, keine
  Wiederholung nach unklarem Ausgang. `control-http.cjs` prüft das alte Schema,
  die Formatwahl im Anzeige-GET und die unveränderte Vorprüfung beim Start-POST.
  Stop wird separat im durchgängigen Bedienlauf geprüft.
- **3C/D:** [Entwurfsvergleich](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51911325131) und zwei unabhängige
  Sichtprüfungen: [vorher](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51892796179) auf `f48ea21` (gleicher Dateibaum
  wie `ff26815`), nach dem Umbau auf `e76c67c`, mit gezielter Nachprüfung der
  Änderungen auf `bd3e003`. [Durchgang 1](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51911324933/job/160497052343)
  (Artefakt `17898473159`): Live, befülltes Archiv, bestätigter Stop und
  Speicherkonflikt. [Durchgang 2](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51911324933/job/160497052196)
  (`17898582116`): Offline, leeres oder nicht verfügbares Archiv, unklare
  Ergebnisse und Wiederkehr. Je 16 Seiten-/Theme-/Gerätekombinationen,
  ausgewählte Bilder tatsächlich gesichtet. Beide Läufe prüfen Zeitbeschriftungen
  auch bei 320 px und die Erreichbarkeit von Stop nach dem Scrollen.
  Der PWA-Wechseltest ersetzt nicht den HTTP-Test für alte Tabs.
- **Regression:** [Stack](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51911324951) mit Profilen, SQL-Ausfall und
  zwei Docker-Daemon-Kaltstarts (kein Pi-Neustart), [Storage](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51911324937)
  mit je 181 Tests auf drei MariaDB-Versionen, [UART](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51911325218)
  mit 54 Tests und [ESP32](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/51911324949) mit 42 nativen Fällen und Firmware-Build ohne Flash.

### Phase 3E – Cockpit: Prüfumfang ohne Hardware

**Auswahl und Übertragung.** Die [interaktive Auswahlvorlage](docs/web-entwuerfe-cockpit.html)
zeigt Instrument, Studio und Puls mit identischen Beispieldaten, ohne Dienstzugriff.
[Vergleichslauf](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/52026395359)
auf `62115e2`: 3 Varianten × 4 Zustände × 3 Breiten × 2 Farbschemata.
Die Produktumsetzung der gewählten Variante A (Dial) begann mit `01d2c76`.
Die vier Seiten behalten gegenüber `7b21aea` alle 197 vorhandenen IDs,
die bisherigen Bedienelemente und das Originalschild. Der Link am Instrument
springt jetzt direkt zu `#mode-options`; `#wallbox-control` bleibt erreichbar.
Unter Übernehmen stehen Start und Stop nebeneinander. Der zusätzliche Stop
rechts von Start und der beim Scrollen erreichbare Stop im Seitenkopf teilen
sich Freigabe, laufenden Auftrag und Rückmeldung. Beide benötigen weder einen
bestimmten Modus noch eine gültige Stromgrenze.
Die Moduswahl ist keine Bestätigung: Ein noch ausstehender Wechsel, eine
erforderliche Neuwahl und ein unklarer Ausgang sind am Link erkennbar.

**Mischversionen.** Bei den Editorstrukturen aus `7b21aea` und `902ab7a`
steht der Hinweis außerhalb des Editors. `wallbox-control-browser.cjs`
stellt beide Formen vor der Skriptinitialisierung nach (ohne und mit
Schrittregler). Erwartet werden genau Übernehmen und Start mit 9 A sowie
Stop ohne Stromvorgabe. Im Gegenversuch kennt die simulierte ältere
Bedienlogik nur den Stop im Kopf. Dieser bleibt bedienbar, der zweite
Stop bleibt verborgen. Das prüft die Kompatibilität der Bedienlogik,
nicht den Updatezeitpunkt eines installierten Clients.

**Browserfreigabe.** `control-http.cjs` vergleicht dieselbe
TCP-Gegenstelle mit passendem Host, abweichendem Namen und abweichendem
Port. Ein abgelehnter Host darf weder eine Sitzung anlegen noch MQTT erreichen.
`wallbox-control-browser.cjs` prüft die getrennten Hinweise für 403 und 503,
negative Reader-Prüfungen trotz HTTP 200 (Auslastung, fehlende Verbindung,
Lesefehler), gesperrte Aktionen und den Erhalt eines unklaren Auftragsergebnisses.
`layout-browser.cjs` bedient Übernehmen, Start und Stop per Touch (320 und
390 px), Maus und Enter (1440 px). Nach negativer Prüfung werden die
Trefferflächen, die Fokussperre und das Ausbleiben von POSTs bis zur
Wiederkehr geprüft. Die Antworten sind simuliert. Die Aufnahmen
`dial-ready-*.png` und `dial-forbidden-*.png` zeigen den zum Editor gescrollten
Viewport mit der festen Navigation, keine zusammengesetzte Gesamtseite.

**Aussagegrenzen.** Eine Anfrage auf dem Pi gegen dessen eigenes Loopback
ohne HTTP-Antwort ist kein Befund zur Browserfreigabe. Der
[Tunneltest](SETUP.md#browserzugriff-über-vorhandenes-sshwireguard) gehört
auf den Browserrechner. Dort wurde per curl über IPv4-Loopback ein 403
beobachtet. Entscheidend ist der anschließende Betreiberbefund im Browser:
`wallbox-control.js` lud mit 200, sieben von Zeile 185 ausgelöste Fetches
lieferten 403. Auf dem Vergleichsstand `fbf99a8` ist das der GET auf
`/api/wallbox-control`. Der Betreiber verglich im laufenden Webcontainer
die wirksame Origin mit beiden HTTP-Loopback-Varianten am Tunnelport:
keine stimmte überein. Die Adressleiste war im Netzwerkausschnitt nicht
sichtbar. Weitere lokale Vergleiche des Betreibers bestätigten für die
Freigabe HTTP und denselben Port, aber die LAN-Adresse des Pi als Host.

`ControlHttp::checkOrigin()` prüft Host samt Port, gegebenenfalls Origin
und Fetch-Site vor Sitzung und MQTT. Bei Ablehnung verwirft der Browser
Bedienbereitschaft und CSRF-Token. Die Tasten sind dann absichtlich
deaktiviert; ein verdecktes Klickziel ist zur Erklärung nicht nötig.
Die unabhängige Nachprüfung bestätigt diese Ursache.

**Betreiberprüfung nach Adresswechsel:** Im separaten Helium-Profil blieb
die freigegebene Webadresse erhalten. Die Auflösungsregel verwies auf das
lokale Ende des bestehenden SSH-Forwards. Das Netzwerkfenster zeigte vier
Fetches auf `wallbox-control` mit HTTP 200 und IPv4-Loopback am Tunnelport
als Gegenstelle. Der Betreiber bestätigte, dass Start, Stop und Übernehmen
nicht mehr ausgegraut waren. Kein Nachweis eines POST, einer Ladung oder
der Auslieferung der neuen Cockpit-Version auf dem Pi. Weder eine neue
Origin noch ein Container-Neubau waren für diese Prüfung erforderlich.

**Instrument (Dial):** Der Bogen zeigt die frische Wirkleistung in kW.
Die Skalenenden 11, 22 und darüber die nächste 5-kW-Stufe dienen nur der
Anzeige. Sie sind weder Gerätegrenzen noch eine Phasenerkennung. Bei 0 kW
bleibt die Skala sichtbar, bei Messausfall entfallen Skalenmaximum und
Ausschlag. Plus, Minus und Schieberegler ändern denselben lokalen Entwurf.
Ein abgewiesener POST ohne Versand unterscheidet Zugriff bzw. Sitzung
(403) von einer fehlenden Bedienverbindung (503).

Zusätzlich zu den HTTP-Fixtures führt die Web-CI `control-mode-e2e-browser.cjs`
mit Maus und Tastatur (1440 px) sowie Touch (390 px) aus. Jeder Durchlauf
startet eine eigene isolierte Gegenstelle. Pro Lauf fordert `control-e2e.py`
genau 13 PTY-Schreibframes. Nach Brokerverlust prüft der Browser die gesperrten
Trefferflächen bzw. den verweigerten Fokus und das Ausbleiben weiterer POSTs.

**Prüfstand `c7b1214`, PWA v57.** Im [Weblauf](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/52034781874)
bestätigten [Maus und Tastatur](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/52034781874/job/160889494425)
und [Touch](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/52034781874/job/160889494234)
je Eingabeart die 13 erwarteten Schreibtelegramme ohne Wiederholung.
Der Stop neben Start erhielt das simulierte ACK, beim Stop im Kopf blieb
das Ergebnis nach ACK-Verlust unklar. Die zusätzliche 403-Prüfung erfolgt
im Browser mit simuliertem HTTP, nicht durch einen realen Gerätezugriff.
Beide Läufe prüften 14.976 Vergleichswerte, 26 Reglerzustände bei 390 und
1440 px, 38 Theme-Fälle sowie den PWA-Wechsel mit offenem Altclient.

**Nachprüfung der Ladeprofile (PWA v58).** Die vorherige 390-px-Aufnahme
zeigte während des Farbwechsels im ersten Auswahlfeld einen Kontrast von
nur rund 1,1:1. Auf einer von zwei 1440-px-Gesamtaufnahmen fehlten zudem
die fünf Feldbeschriftungen im benutzerdefinierten Profil. Die Ursache des
Unterschieds zwischen diesen beiden Gesamtaufnahmen ist nicht nachgewiesen.
Settings schaltet jetzt Text und Fläche ohne Farbüberblendung um.
`charging-settings-browser.cjs` prüft die CSS-Übergänge sowie Zuordnung,
Lage und Erreichbarkeit aller fünf Beschriftungen. Für die Sichtprüfung
entstehen neben den Gesamtseiten auch gescrollte Ausschnitte bei 320, 390
und 1440 px. [Lauf 1](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/52126474395/artifacts/17983569327)
und [Lauf 2](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/52126474395/artifacts/17984335565)
gehören zum Stand `c110b07`. In beiden Läufen sind alle fünf Beschriftungen in
der Gesamtseite (1440 px, dunkel) und den drei gescrollten Profilansichten
sichtbar. Im ersten Auswahlfeld der 390-px-Aufnahme ergeben die beiden
häufigsten Farben im Textbereich (#112942 auf #e0e7ea) etwa 11,8:1.
Das ist eine Stichprobe, keine Kontrastfreigabe für die gesamte Website.

Die [Web-CI für v58](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/52126474395)
wiederholte die obige Eingabematrix mit 13 exakten PTY-Schreibtelegrammen je
Eingabeart, die Sperr- und Mischversionstests sowie die PWA- und Reglerprüfung.
Je Weblauf zeigen zwölf separate Editoraufnahmen den freigegebenen und den
durch HTTP 403 gesperrten Zustand in beiden Farbschemata.

Zwei voneinander unabhängige Prüfer sichteten 105 bzw. 78 PNGs aus den
beiden Läufen, jeweils alle vier Seiten auf Desktop und Mobilgerät in Hell
und Dunkel. Beide bestätigten die Profilbeschriftungen und die gescrollten
Bedienansichten. In Lauf 2 fehlt in `charging-week-1440-dark.png` die
deaktivierte Taste „Regeln speichern“. In der Gesamtaufnahme und in Lauf 1
ist sie sichtbar. Die Ursache ist ungeklärt. Der Test prüft die Sperre bei
unverändertem Entwurf und das tatsächliche Speichern nach einer Änderung.

### Phase 4 – Zusammenspiel und Dauerbetrieb

**Prüfvertrag.** Nur isolierte Docker-CI, keine Anlagenwerte. Der
[Reader-Workflow](.github/workflows/wallbox-docker.yml) baut den Release-Reader
auf Bookworm und Trixie, jeweils amd64 und arm64. Die beiden zusätzlichen
Schritte auf Bookworm/amd64 nutzen die Build-Stufe ohne Netzwerk, Gerätefreigabe
oder zusätzliche Fähigkeiten. Sie werden nicht beim normalen Imagebau auf
dem Pi ausgeführt. Die Prüfläufe unterscheiden drei Zeitskalen:

1. **Einzelne Grenzen.** [Engine](rasppi/wallbox/tests/automation_test.cpp):
   UTC-Sprung in beide Richtungen, Korrektur bei gesetztem HTTP-Fehler,
   Wechsel zu Manuell und Gate-Prüfung vor I/O. In
   [PTY-Probe](rasppi/wallbox/tests/write_probe.cpp) und
   [Schreibtests](rasppi/wallbox/tests/write_test.py) überschreitet die
   eingespritzte Uhr die Frist nach Versand, exaktem Echo oder Rücklesung.
   Ein gültiges Echo bleibt als ACK erhalten, ein später Grenzwert als
   Beobachtung, aber nicht als Startfreigabe. Ohne bestätigte Antwort:
   unklar, keine Wiederholung. Das ist keine Messung realer Leitungslaufzeit.
2. **Simulierte fünf Wochen.** [Zeitspur](rasppi/wallbox/tests/automation_endurance.cpp):
   dieselbe Engine mit vorgegebenen Erwartungen für jede Sekunde, einschließlich
   manueller Sperre, alter Aktivierungs-ID, Wochenfenstern über Mitternacht,
   auslaufenden Messwerten, Busverlust und verspätetem Ergebnis während eines
   neuen Auftrags. Die Tests trennen Kandidatenfrist und dreisekündige
   Auftragsfrist. Kein Nachweis von fünf Wochen realer Prozesslaufzeit.
3. **Echte Prozesse.** [Reader-Neustart](rasppi/wallbox/tests/automation_recovery_test.py)
   bei unverändertem Plan und simuliert weiterladendem Fahrzeug. Anschließend
   Broker aus und wieder an, alte Sitzung und verspätete Aktivierung ablehnen.
   Neue Freigabe nur nach bewusster Wahl. Der
   [Owner-Test](rasppi/wallbox/tests/automation_owner_test.py) prüft zusätzlich
   unter anderem verlorene ACKs, Ausfall der seriellen Abfrage, abgelaufene
   Hauswerte und manuellen Eingriff zwischen Vorbereitung und Start. Ein
   Prozessneustart ist kein Neustart des Pi.

**Reader-Vergleich für [Leistung und Codequalität](ROADMAP.md#leistung-und-codequalität).**
Der [Echtzeittest](rasppi/wallbox/tests/automation_soak.py) verwendet einen
Reader, PTY, lokalen Mosquitto und simulierte HTTP-Quellen. Vor und nach
der Regelung je 90 s ohne Stellaufträge, durchgehend 2 s Telemetrietakt
und ein Inspect alle 10 s. Dazwischen fünf gleich aufgebaute Fenster zu
360 s: je vier Wechselzyklen mit PV, Stromanpassung, Pause oder Hausausfall,
Wiederaufnahme, manuellem Stop, Custom und manuellem Stromeingriff. Die
Hausleistung ist vorgegeben, die gemessene Fahrzeugleistung in dieser
Fixture null. Die elektrische Last wird nicht physikalisch nachgebildet.

Je Fenster werden die exakte Folge der Schreibtelegramme, die Readerzustände
und die tatsächlichen Pollabstände ohne Startvorprüfung geprüft. Reaktionszeit
für Inspect und manuelle Befehle: ab Start des Testclients einschließlich
Anmeldung bis zur korrelierten MQTT-Antwort (<3 s). Für Automatik: ab Änderung
der Eingabe bis zum letzten erwarteten PTY-Telegramm (<7 s inklusive
Quellenabruf und Poll). Diese Prüfgrenze ersetzt nicht die kürzere Frist
des einzelnen Schreibauftrags.

Messung nur am Reader: CPU-Zeit (User + System aus `/proc/PID/stat`) pro
verstrichener Sekunde in Prozent eines Kerns, RSS aus `smaps_rollup` und
offene Deskriptoren alle 10 s. Testgrenzen, keine Standortvorgaben:
Pollabstand <3 s, CPU <15 %, CPU-Spanne der Lastfenster <3 Prozentpunkte,
RSS-Medianspanne höchstens 4096 KiB und FD-Medianspanne höchstens zwei.
Auch die Spitzen der Stichproben unter Last und im Nachlauf werden gegen
den ersten Leerlaufmedian geprüft. Keine Aussage über kürzere Zwischenpeaks,
andere Dienste, physische Hardware oder einen unbegrenzt leckfreien Betrieb.

**Betriebswechsel auf `a78f40b` (hardwarefrei unabhängig bestätigt).**
Im [Reader-Test](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/52138168906/job/161220588627)
prüft der [simulierte Bus](rasppi/wallbox/tests/automation_owner_test.py)
drei Fälle: Nach manuellem Stop löst eine verspätete Aktivierung mit altem
Guard keinen Schreibzugriff aus. Beim Stop während der Startvorbereitung
folgen auf die Stromvorgabe nur Stop und kein Start. Nach manueller
Übernahme und bewusster Neuaktivierung läuft die Simulation wieder mit 6 A.

Im [Weblauf](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/52138168892)
wechselte der Browser von Manuell über das eigene Profil zur PV-Regelung.
Nach Hausausfall und manuellem Stop blieb die Sperre auch bei Rückkehr
der Hausdaten sichtbar. Maus, Tastatur und Touch ergaben jeweils die
[erwarteten 13 Schreibtelegramme](rasppi/weboverlay/tests/control-e2e.py).
Zwei unabhängige Sichtprüfungen umfassten 45 bzw. 52 synthetische Bilder.
In mobilen Ganzseitenbildern liegt die feste Navigation teils über Inhalt.
Nach Scrollen prüfte der [Layouttest](rasppi/weboverlay/tests/layout-browser.cjs)
die sichtbaren Ziele zwischen Kopf- und Navigationsleiste und bediente sie
bei 320 und 390 px per Touch. Das belegt nicht jede Scrollposition oder
die Bedienung auf einem physischen Telefon.

**Uhrfehler im Vorher/Nachher-Vergleich.** Der HTTP-Worker hält das
Fehlerkennzeichen nach einem Zeitsprung bis zu einer anderen Aktivierungs-ID.
Der alte Regler begann erst nach dem Löschen des Kennzeichens wieder damit,
zwei lokale Zeitbeobachtungen zu vergleichen. So konnte er die erste neue
Wahl nach stabiler Korrektur verbrauchen, ohne sie auszuführen.
Im [Gegenversuch auf `56ce4e5`](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/52137327171)
war der Produktcode unter `rasppi/wallbox/src` identisch mit `0f50092`.
Auf allen vier Reader-Plattformen scheiterte die Prüfung
`first explicit activation after stable HTTP clock recovery must work`.

Die Prüfung bleibt im [korrigierten Stand `a78f40b`](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/52138168906)
erhalten. Sie bestand unter anderem auf
[Bookworm arm64](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/52138168906/job/161220588389)
und [Trixie amd64](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/52138168906/job/161220588653)
zusammen mit den Gegenproben: kein automatisches Wiederanlaufen, kein Start
bei einem zweiten Sprung mit gleichzeitiger Neuwahl, keine Wiederverwendung
dieser Wahl. Der Test setzt Zeit und HTTP-Fehler am Engine-Eingang. Er
verstellt nicht die Systemuhr eines Rechners oder laufenden HTTP-Workers.

**Vergleichsmaßstab.** Beide Leerlauffenster verwenden denselben Prozess,
Telemetrietakt und Inspect-Verkehr wie die Lastfenster. Vorher fehlt eine
neue Aktivierung, nachher gilt die manuelle Sperre. Gegenübergestellt werden
Betriebsarten derselben Version, nicht zwei Codeversionen. Der frühere
[MQTT-Grenztest](rasppi/wallbox/tests/mqtt_limit_test.py) misst `VmRSS`
nur 1,6 s bei einem übergroßen Header. Er liefert ebenso wenig eine
Dauerbetriebsreferenz wie Archivlesezeiten oder DOM-Zugriffe.

**Ausgeschlossener Vorlauf.** Auf [`00237e5`](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/52137126222/job/161217246184)
wich die Telegrammfolge in Lastfenster 2, Slot 18 beim Wechsel auf PV ab.
Die konkrete Abweichung ist nicht protokolliert. Die Testquelle änderte
Plan und Messwert gleichzeitig. Der Reader veröffentlicht den Plan jedoch
vor dem nächsten Hauswert. Er konnte daher den neuen Plan noch mit dem
vorherigen Hauswert auswerten. Ob das hier geschah, ist nicht belegt.
Der neue Test stellt den Hauswert vorab bereit und prüft vor der Aktivierung
den frischen Abruf. Die erwarteten Schreibtelegramme bleiben unverändert.

**Messprotokoll vom 27.12.2026.** [Bookworm/amd64, `a78f40b`](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/52138168906/job/161220588759):
Ubuntu-26.04-Runner, Docker `debian:bookworm-slim` (Digest beginnt mit
`8fc23199a669`), Release mit GCC 12.2.0, libmodbus 3.1.6-2.1+deb12u1,
libmosquitto 2.0.21 mit Projektpatch, Broker 2.0.11-1.2+deb12u2.
Alle vier Reader-Jobs bestanden je zehn Tests und den separaten
Sanitizer-Test. Der beschleunigte Lauf ergab in 35 simulierten Tagen
3.024.000 Schritte, 383 Aufträge, 35 simulierte unklare Antworten und
18 Uhrschutz-Stopps. Der separate Prozessneustart mit erhaltenem PV-Plan
und die MQTT-Neuverbindung erlaubten keinen eigenständigen Start.
Die PTY sah genau zwei vorbereitete Starts, je einen pro bewusster Wahl.

**Echtzeit:** 1.980 s einschließlich beider Leerlauffenster, davon 1.800 s
Regelbetrieb mit 20 Zyklen. RSS und FD: Median / Stichprobenmaximum. Pollabstand: größter gemessener
Abstand innerhalb des Fensters einschließlich der Teilstücke am Rand,
nicht über Fenstergrenzen hinweg. Reaktionszeiten: Median / 95. Perzentil / Maximum
je Fenster. Bei neun oder zwölf Werten entspricht das 95. Perzentil
dem Maximum (aufgerundeter Rang).

| Fenster | s | CPU % | RSS KiB | FD | Polls | Abstand s | Hausausfälle | Schreibtelegramme |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vorher | 90 | 0,244 | 12880 / 12888 | 10 / 10 | 45 | 2,001 | 0 | 0 |
| Last 1 | 360 | 0,253 | 13038 / 13052 | 10 / 10 | 180 | 2,001 | 2 | 44 |
| Last 2 | 360 | 0,253 | 13056 / 13060 | 10 / 10 | 180 | 2,000 | 2 | 44 |
| Last 3 | 360 | 0,253 | 13072 / 13076 | 10 / 10 | 180 | 2,001 | 2 | 44 |
| Last 4 | 360 | 0,253 | 13076 / 13076 | 10 / 10 | 179 | 2,001 | 2 | 44 |
| Last 5 | 360 | 0,253 | 13080 / 13080 | 10 / 10 | 180 | 2,000 | 2 | 44 |
| Nachher | 90 | 0,244 | 13080 / 13080 | 10 / 10 | 45 | 2,001 | 0 | 0 |

| Fenster | Inspect ms | Manuell ms | Eingang → PTY ms |
| --- | ---: | ---: | ---: |
| Vorher | 44,68 / 44,77 / 44,77 | – | – |
| Last 1 | 496,25 / 963,04 / 964,43 | 43,94 / 44,01 / 44,01 | 3955,84 / 3962,90 / 3964,10 |
| Last 2 | 504,81 / 980,04 / 981,13 | 43,96 / 44,89 / 44,89 | 3972,67 / 3979,48 / 3981,05 |
| Last 3 | 513,40 / 998,19 / 998,99 | 43,98 / 44,14 / 44,14 | 3990,18 / 3997,76 / 3998,51 |
| Last 4 | 522,33 / 1014,21 / 1015,71 | 44,25 / 45,17 / 45,17 | 2008,71 / 3999,22 / 3999,49 |
| Last 5 | 530,21 / 1030,63 / 1032,10 | 44,91 / 45,08 / 45,08 | 2023,51 / 2030,07 / 2031,89 |
| Nachher | 44,76 / 46,72 / 46,72 | – | – |

**Bewertung.** Die CPU lag unter Last um 0,009 Prozentpunkte über beiden
Leerlaufwerten. Der RSS-Median stieg innerhalb der Lastfenster um 42 KiB,
im Nachlauf blieb er 200 KiB über dem Vorlauf. FD-Median und -Maximum
lagen in jedem Fenster bei 10. Bei 989 Telemetrieabfragen blieb auch
das Fenster mit 179 statt 180 Polls unter der Abstandsgrenze.

Bei 198 Inspect-Anfragen stieg der Fenstermedian unter Last von 496,25 auf
530,21 ms und fiel danach auf 44,76 ms zurück (vorher 44,68 ms).
Auch der langsamste Inspect blieb unter 3 s. Die 60 manuellen Befehle
benötigten höchstens 45,17 ms. Bei den 100 automatischen Reaktionen
sank der Median ab Last 4 auf rund 2 s; das Maximum lag dort noch bei
knapp 4 s. Aus den Fensterwerten lässt sich keine Ursache ableiten.

Kein unerwarteter Fehler in den geprüften Abläufen: je Lastfenster zwei
gezielt ausgelöste Hausausfälle mit Stop und Wiederaufnahme sowie 44
Schreibtelegramme in der erwarteten Reihenfolge, insgesamt 220. Maßgeblich
sind die Zustands-, Frist- und Telegrammprüfungen samt erfolgreichem
Abschluss, nicht das feste Feld `unexpected_errors` als Logzähler.
Die Ressourcen blieben innerhalb der vereinbarten Grenzen. Kein Anlass,
für diesen Lastfall Takt oder Sicherheitsprüfungen zu ändern.

### Änderungs-/Prüfledger

2026-11-26: Die unten dokumentierte frühere Cap-Erneuerung erst im freien
Aktionsslot nach Ablauf konnte gesunden Ladebetrieb alle zehn Sekunden stoppen.
Der Owner entscheidet **zuerst** mit der tatsächlich verfügbaren Grenze. Nur
wenn die Engine keine Aktion verlangt und kein Bedienauftrag (auch kein Inspect)
übernommen wurde, darf er im freien Slot vorsorglich `0x4004..0x4007` lesen:
passender frischer Plan, Grenze fehlt oder läuft bis zum Ende der nächsten
Pollantwort ab, und das volle Antworttimeout passt noch bis zum nächsten Poll.
Bei bereits fehlender Grenze hat ein nötiger Stop Vorrang. Die optionale Lesung
verbraucht den Slot; bei knapper Zeit entfällt sie statt den Poll zu verzögern.
Nur ein gültiger Read erneuert den Zehn-Sekunden-Wert. Ein fehlgeschlagener
Cap-Read (auch bei explizitem Inspect) verriegelt die Automatik noch vor einem
möglicherweise erfolgreichen Wiederverbinden. WriteCore prüft unabhängig vor
jedem Strom-/Startauftrag frisch. Neue PTY-Fixtures decken den TTL-Wechsel ohne
Browser/Inspect, fehlende bzw. widersprechende Rücklesung, späte Änderungen im
Start-Preflight und langsame Antworten ab. Neue CI-Ausführung ausstehend; keine
Hardware-/Pi-Abnahme.

2026-10-30 18:43 (Europe/Vienna): Ownerverdrahtung mit einem HTTP-Thread und
genau einem seriellen Owner, höchstens einer Aktion je Poll. Manuelle Requests
haben Vorrang; vor jedem WriteCore-I/O werden aktuelle Quelle, Guard, Session und
queued manuelle Requests geprüft. Schutz-/Startaktionen behalten die Core-
Outcomezuordnung; sichere Teilvorbereitung friert ein, ohne einen bereits
wartenden manuellen Stop wegzuwerfen. Echte Unknown-/Transportfehler widerrufen
die Controlsitzung. Inspect repariert nur den Transport, nicht die Engine.
Hardwaremaximum stammt ausschließlich aus höchstens zehn Sekunden altem
`0x4004..0x4007`-Read; autonome Capabfrage verbraucht eine Pollaktion. Telemetrie-
Readzeit ist die Samplezeit; Verfall spätestens zehn Sekunden, bei kurzen
Intervallen konservativ früher. `--once` startet keinen HTTP-Thread und liest
keine zusätzlichen Capabilityregister.

Ownerantworten enthalten optional `automation` mit exakt `schema_version`,
`guard`, `requested_mode`, `activation_id`, `config_revision`, `state`, `plan`,
`house`. Feste Enumlabels und validierte Hexstrings, keine URLs/Rohfehler.
Channelsynthetische Antworten liefern `null`. Guard aus demselben begrenzten
getrandom/urandom-Pfad wie Controlleases; bei Entropiefehler keine Automatik,
Monitoring/manueller Pfad bleiben bestehen. Guardwechsel vor JEDEM manuellen
Owner-Schreibauftrag (auch abgelaufenen/gesperrten), bei Busverlust/Unknown.
Keine Authentifizierungszusage. HTTP-Inspektion der Website sollte höchstens alle
15 Sekunden erfolgen, nicht alle zwei Sekunden, damit sie keine Pollaktionen
verdrängt. Konkrete Phasen/Zählertopologie niemals aus bestätigten32A ableiten.

Neue Docker-CTest-Fixture kombiniert echten Reader, isolierten Broker, PTY und
Loopback-HTTP: Bootbaseline, fehlende Topologie, Ganzampere-PV-Start, Schutzstop,
alte Guards nach manuellem Stop, abgelaufene Hausdaten, ACK-Verlust ohne Retry,
Inspect ohne Enginefreigabe, Custom-Teilvorbereitung und Stop während I/O.
Nicht ausgeführt; auch keine Hostprojektläufe, SSH-/Pi-/Hardwareaktionen.

2026-10-30 19:27 CET (Europe/Vienna): Basis `8b82d7d`, enger Safety-Folgeauftrag:
gleichzeitige Clock-/Noncefehler, Sampleverlust beim Schutz-Stop, ausstehende
Outcomes über Aktivierung/manuellen Override und kausale Readerguards abgesichert.
HTTP-Guardpflicht, konsistente Import-/Hardwaregrenzen und Custom-ohne-PV ergänzt.
Gezielte Engine- und Loopback-HTTP-Regressionen hinzugefügt. Ausschließlich
statisch geprüft; keine Hosttests, Builds, Docker-/CI-Läufe oder Hardwareaktionen.
Parent muss Docker/GitHub-CI und Integrationsprüfung ausführen. Andere Agenten-
und Parentdateien bleiben außerhalb dieses Branchscopes unverändert.

2026-10-30 19:09 CET (Europe/Vienna): Engine, HTTP-Snapshotthread, Release-aktive native Fälle,
Loopback-HTTP-Fixtures, additive CMake-Ziele, Docker-Abhängigkeiten und separater
ASan/UBSan-Enginebuild ergänzt. Bestehende sieben Tests/der Mosquitto-Guard bleiben.
Kein Docker lokal verfügbar: **keine Projektprüfung ausgeführt**, kein Build-/CI-
oder Hardwareerfolg behauptet. Nur statische Prüfung und `git diff --check`.
Parent muss vor Integration Docker/GitHub-CI ausführen und Änderungen prüfen.

<a id="charging-mode-ui"></a>

## Lademodus: Frontend-Integrationsvertrag

`rasppi/weboverlay/static/charging-mode.js` besitzt ausschließlich die drei
nativen Radios und die kompakte Statuszeile. Keine Hardwarezugriffe, Styles,
Settingsspeicherung, weiteren Worker oder Ladezustandsableitungen.

### Markup und Eigentümer

Auf der Übersicht innerhalb `#wallbox-control`:

```html
<input type="radio" name="charging-mode" id="control-mode-pv">
<input type="radio" name="charging-mode" id="control-mode-manual">
<input type="radio" name="charging-mode" id="control-mode-custom">
<p id="automation-status" role="status"></p>
```

Bestehende Labels/Karten verwenden. Script nach dem Markup laden. Bisherige
Radiohandler und Checked-/Disabled-Schleifen des Wallboxclients entfernen.
Kein zweiter Besitzer dieser Radios; keine zusätzliche Freischalttaste.

### Ereignisse auf `window`

* Eingang `evse:automation-observation`, Detail `{automation: object|null, started, limitIssue}`:
  `started` enthält nur bei einer erfolgreichen Leseprüfung den lokalen
  Anfragestart (Systemzeit und monotone Zeit); `limitIssue` trennt fehlende
  Installations- und Hardwaregrenzen.
  Wallboxclient liefert bevorzugt `command.automation`, sonst
  `inspection.automation`. Exakt validierte Readerdaten; nicht das PHP-Flag
  `automation_available`. Fehlende/ungültige Erweiterung bedeutet Legacyreader:
  Manuell anzeigen, PV/Custom sperren, bestehende manuelle Bedienung erhalten.
* Eingang `evse:wallbox-busy`, Detail `{busy:boolean}`: manueller Auftrag sperrt
  Karten und bricht eine laufende Modusanfrage lokal ab. Stop bleibt immer
  unabhängig bedienbar und erhält durch den Reader einen neuen kausalen Guard.
* Ausgang `evse:automation-mode`, Detail `{mode,supported,pending,activating}`:
  `pending` umfasst auch passive Abrufe, `activating` nur die explizite
  Moduswahl. Start und Übernehmen nur bei `mode === 'manual' && !activating`
  UND bisherigen technischen
  Grenzen freigeben. Stop niemals an diese Bedingung koppeln. Parent erzeugt
  `evse:manual-mode` für ESP32-Sichtbarkeit; ESP32-Ausfälle sperren Stop nicht.
* Ausgang `evse:refresh-control`: nach einer expliziten Anfrage einmalige
  Read-only-Inspektion durch den Parent. Kein zusätzlicher Inspektionspoller;
  bestehende Beobachtungen kommen über dessen 15-Sekunden-Pfad.

### Ablauf und Bedeutung

Nur expliziter Klick (auch erneut auf dieselbe Karte) oder Pfeiltaste aktiviert:
frisches `GET /api/wallbox-control` (12 s), dann
`GET /api/charging-mode` (4 s), exakt ein POST (5 s):
`{mode,revision,config_revision,guard}` und `X-CSRF-Token` der eigenen Modus-Session.
Gesamt maximal 21 s an Requestfristen. Same-origin-Credentials, keine Caches,
keine Wiederholung, Warteschlange oder Browserpersistenz. Antwortkörper strikt
auf 16 KiB begrenzt, ungültiges UTF-8/JSON, doppelte Schlüssel und unbekannte
Statuscodes der Automation werden abgelehnt. Readerguard ist kein Auth-Token.

POST-Erfolg heißt **angefordert**, nicht aktiv/lädt. Erst passende Reader-ID,
Guard und Konfigurationsrevision erlauben dessen festen Zustandslabel.
`manual_override` zeigt stets Manuell; `awaiting_activation` verlangt erneute
Wahl; `frozen` bleibt gesperrt gemeldet. Manuell auswählen ist kein Stop.
Settings speichern aktiviert nichts; der Backend-POST erfasst das Profil.
HTTP 400 mit bekannten Pflichtfeldern zeigt ausschließlich feste deutsche Labels
und Settingshinweis; 403/409 werden nicht wiederholt. Bei möglichem POST-Versand
bleibt „Ausgang unbekannt“ über Vordergrundwechsel und Beobachtungen erhalten,
bis eine neue bewusste Wahl erfolgt. Browserabbruch ist kein Serverstorno.
Lebenszyklus-/Uhrsprünge verwerfen Antworten, niemals Aktivierungen wiederholen.

CommonJS-Exporte: `MODES`, `STATES`, `HTTP`, `REQUIRED`, `automation`,
`strictJSON`, `modeResponse`, `controlResponse`, `readBody`, `mount`.

### Prüfungen

Parent registriert ausschließlich Dockerläufe für
`tests/charging-mode.test.cjs` (Node-Test-Runner) und
`tests/charging-mode-browser.cjs` (gepinntes Playwright-Image).
Browserprüfung nutzt eigenständiges Minimalmarkup und simulierte APIs; sie
ersetzt keine integrierte Seitenprüfung oder Pi-/Hardware-/Produktionsabnahme.
Bei Erstellung nicht ausgeführt; keine Hostausführung oder Installation.

<a id="esp32-gateway-contract"></a>

## ESP32-Gateway-Vertrag, Version 1 / Firmware-Protokoll 2

### MQTT-RPC

MQTT 3.1.1, Clean Session, vorhandener Broker, eigener Gatewayclient.
Defaultpräfix `evse/esp32`. Anfrage auf `<prefix>/control/request`: nicht-retained,
QoS 0, höchstens 192 ASCII-Bytes, **genau sechs** Felder:

```text
v1|<id32>|<gateway_session32 oder ->|<gateway_lease32 oder ->|<operation>|<uid oder ->
```

Alle IDs/Sitzungen/Leases sind 32 kleingeschriebene Hexzeichen, kryptographisch
zufällig. Operation: `inspect`, `lock`, `unlock`, `enroll`, `cancel`, `revoke`.
`inspect` verlangt Sitzung und Lease `-`. Jede Mutation verlangt die zuletzt
inspizierte Gatewaysitzung und eine noch gültige einmalige Lease. UID nur bei
`revoke`, als 4/7/10 Hexbytes mit Doppelpunkten; sonst letztes Feld `-`.
Keine Callerpfade, Register, Zeitlimits oder Rohbefehle. Falsche/zu große,
retained, QoS>0 oder überzählige Anfragen werden ohne Wirkung verworfen.

Ergebnis nicht-retained, QoS 1 auf `<prefix>/control/result/<id32>`, maximal
4096 Bytes. Feste JSON-Schlüssel:

```text
schema_version=1
id, operation, status, reason, session
lease: null | 32hex
fresh_for_seconds: 0 | 8
firmware_version: null | 2
state: {charging, antitheft, store_ready, cards, enrolling, reader_ready, servo_ready}
command_sent: bool
result_code: null | fester Firmwarecode
```

Statuswerte: `ok`, `disabled`, `busy`, `rejected`, `outcome_unknown`, `unavailable`,
`acknowledged`. Gründe ausschließlich:
`inspection_complete`, `gateway_unavailable`, `firmware_unsupported`,
`serial_timeout`, `invalid_session`, `invalid_lease`, `queue_full`, `busy`,
`deadline_elapsed`, `protocol_ack_only`, `rejected_by_device`, `outcome_unknown`,
`invalid_request`, `not_ready`, `gateway_session_changed`, `uart_unavailable`.
Nicht jeder zulässige Status/Grund wird vom Gateway selbst erzeugt.

Statewerte sind nullable bool; `cards` nullable int 0..16. `antitheft=true`
bezeichnet den angeforderten aktiven Servozustand, keine mechanische Rückmeldung.
`charging=null` bleibt UNKNOWN und sperrt unabhängige Managementaktionen nicht.
`command_sent=true` bedeutet einen versuchten **Management**-UART-Write
(einschließlich partiellem Write), nicht nachgewiesenen Empfang oder reale Wirkung.
HELLO/STATUS sind ausschließlich lesend: `inspect` hat immer
`command_sent=false`, niemals `outcome_unknown`. Ein Lesetimeout ergibt
`unavailable/serial_timeout`; HELLO/STATUS-Fehler vor einer Mutation sind kein
Managementversuch. Transportversuch und Mutationsversuch werden separat geführt.
Nach Management-ACK sind Statefelder wieder null bis zur nächsten Inspektion.
`acknowledged/protocol_ack_only` beweist nur die Firmwareantwort. Bei verlorener
Antwort nach einem Writeversuch `outcome_unknown`, nie automatische Wiederholung.
Explizites Legacy-UNKNOWN_CMD auf HELLO ergibt `unavailable/firmware_unsupported`;
keine Legacy-Managementbefehle als Fallback.

Ergebniscode: `OK NOT_READY STORAGE_ERROR INVALID_UID INVALID_ARGUMENT FULL
ALREADY_ALLOWED ENROLL_STARTED ENROLL_ACTIVE ENROLL_CANCELLED ENROLL_INACTIVE
ENROLL_EXPIRED ENROLLED REVOKED NOT_FOUND DENIED DEBOUNCED LOCKED UNLOCKED
MODE_CHANGED INVALID_SESSION INVALID_LEASE BUSY DUPLICATE_MISMATCH
SESSION_MISMATCH GATEWAY_UNAVAILABLE`.
Das tatsächliche Firmware-Sessionfehlerwort ist `SESSION_MISMATCH` und wird auf
den festen Gatewaygrund `invalid_session` abgebildet; kein ungeprüfter Freitext.
Keine zusätzlichen Freitextfehler, RFID-Zeilen, UIDs, Payloads oder Credentials.

Gatewaysitzung ist nicht Firmwarebootsitzung. Nur korreliertes STATUS-ACK nach
allen drei kohärenten Statuszeilen erzeugt eine Clientlease, intern auf die
Firmwarelease abgebildet. Acht Sekunden beginnen beim STATUS-ACK, **nicht** bei
späterem MQTT-Empfang. Vor Ausführung konsumiert; Firmware prüft unabhängig.
Abgelaufene oder bereits wiederholte Inspektionsergebnisse enthalten keine neue
Lease und `fresh_for_seconds=0`. Wiederholte Ergebnisse sind keine Frischebeweise.

Limits: Anfragequeue 4 / Empfangsfrist 3 Sekunden monoton; Ergebnisqueue 8 plus
ein QoS1-inflight mit 3 Sekunden ACK-Frist; IDledger 128 für 30 Sekunden ohne
Verdrängen gültiger IDs; Clientleases 64 / 8 Sekunden. Gleiche ID+Digest liefert
nur gecachtes Ergebnis ohne neue Lease/Ausführung, abweichender Digest wird
abgewiesen. Bei voller Queue keine Ausführung. Keine Persistenz/Offlinequeue.
Bei Reconnect wird ein neuer Paho-Client ohne alte QoS1-Replaydaten erstellt.
UID wird im Ledger nur indirekt als Bestandteil des Anfragedigests gebunden.

Paho **2.1.0** bleibt MQTT-Framingimplementierung. Eine kleine Unterklasse prüft
`_in_packet.remaining_length` in `_sock_recv` **vor** dem Bodyread/-append:
maximal 32768 Bytes einschließlich variablem Header (Wallboxpayload maximal
16384). Version/Initialstruktur werden geprüft, bei Abweichung Abbruch. Da alle
Subscriptions QoS0 verlangen, werden eingehende QoS1/2-PUBLISH-Frames vor dem
Body verworfen; keine unbeschränkte Paho-QoS2-Eingangssammlung. Broker müssen
diese QoS0-Subscriptions bestätigen, bevor Anfragen angenommen werden.

### UART

ASCII, maximal 192 Zeichen vor LF, LF/CRLF, absolute 2-Sekunden-Framefrist;
Fehler/Overflow bis LF verwerfen. UART ausschließlich im Ownerloop, begrenzter
Write-Timeout 200 ms, keine Callbacks oder zweite Prozesse am Port.

```text
CMD:GATEWAY:HELLO:<id32>
EVSE:GATEWAY:HELLO:<id32>:<boot_session32>:2

CMD:GATEWAY:<id32>:<boot_session32>:STATUS
EVSE:STATUS:CHARGING:ON|OFF|UNKNOWN:SRC:query
EVSE:STATUS:ANTITHEFT:ACTIVE|INACTIVE:SRC:query
EVSE:STATUS:SECURITY:STORE:READY|FAULT:FAULT:<enum>:BOOT:<enum>:CARDS:<0..16>:ENROLL:ON|OFF:READER:SPI_OK|FAULT:SERVO:PWM_OK|FAULT
EVSE:GATEWAY:RESULT:<id32>:<boot_session32>:STATUS:OK:<firmware_lease32>:8

CMD:GATEWAY:<id32>:<boot_session32>:<firmware_lease32>:LOCK
CMD:GATEWAY:<id32>:<boot_session32>:<firmware_lease32>:UNLOCK
CMD:GATEWAY:<id32>:<boot_session32>:<firmware_lease32>:ENROLL
CMD:GATEWAY:<id32>:<boot_session32>:<firmware_lease32>:CANCEL
CMD:GATEWAY:<id32>:<boot_session32>:<firmware_lease32>:REVOKE:<uid>
CMD:GATEWAY:<id32>:<boot_session32>:<firmware_lease32>:MIRROR:ON|OFF|UNKNOWN
EVSE:GATEWAY:RESULT:<id32>:<boot_session32>:<OP>:<fester Ergebniscode>
```

`|` oben bezeichnet Alternativen, nicht wörtliche UART-Zeichen. Faultenum:
`NONE/UNAVAILABLE/CORRUPT/WRITE`, Bootenum `RESTORE/LOCKED/UNLOCKED`.
Die Statusabfrage verlangt exakt die Firmware-Quellkennung `query`. Alle drei
Statuszeilen müssen in obiger Reihenfolge zum korrelierten ACK vollständig
eingehen. SECURITY hat tatsächlich **keine** SRC-Kennung. Vor dem UART-Write
werden bereits gepufferte Eingabe und Framefragmente verworfen. Die neue Sequenz
beginnt nur mit CHARGING/SRC:query, danach ANTITHEFT/SRC:query und SECURITY.
Eindeutig nicht-query CHARGING-/ANTITHEFT-Zeilen (etwa RFID oder Watchdog) werden
auch dazwischen ignoriert, SECURITY vor Sequenzbeginn ebenfalls. Innerhalb der
Sequenz ist SECURITY nur an dritter Stelle zulässig. Doppelte, fehlende oder
vertauschte Queryzeilen und fremde Gateway-Ergebnis-IDs sind Barrieren, kein
Anlass zum Zusammensetzen mehrerer Snapshots. Höchstens 64 Antwortzeilen in
zwei Sekunden; keine Verlängerung durch asynchrone Ereignisse. Die Firmware
emittiert die drei Snapshotzeilen synchron im einzigen UART-Ownerpfad.
Unkorrelierte Legacyzeilen werden nicht weitergereicht.
Firmwarelease: einmalig, bootgebunden, monotone acht Sekunden, vor Versuch
verbraucht. Firmware-IDcache: acht Einträge, mindestens Lease-TTL+2 Sekunden,
kein Verdrängen lebender IDs, gleicher Inhalt nur ACK, anderer Inhalt ablehnen.
Diese Firmwarepflichten wurden gegen `esp32/src/gateway.cpp` und
`esp32/include/gateway.h` aus Firmwarecommit `4e5b213` read-only abgeglichen.
HELLO/STATUS belegen ebenfalls die acht Cacheplätze; der Gateway-Owner lässt
daher lokal höchstens acht UART-Transaktionen pro konservativem
10,2-Sekunden-Fenster zu. Ein MIRROR-Zyklus benötigt STATUS+MIRROR (beim ersten
Boot zusätzlich HELLO). Viersekündliches Spiegeln benötigt ungefähr fünf Plätze
je zehn Sekunden; zweisekündliche UI-Inspektion würde weitere fünf verlangen
und damit die acht Firmwareplätze überschreiten. Der Parent stellt das UI auf
fünf Sekunden um (ungefähr zwei weitere Plätze); diese Datei ändert kein UI.
Idle-Spiegelung wird nur als vollständiges Zwei-/Dreierbudget zugelassen, wenn
danach höchstens sechs Plätze belegt sind. Damit bleiben zwei Plätze für eine
frische HTTP-Inspektion plus bewusste Managementaktion. HTTP-Inspektion darf
höchstens sieben Plätze belegen, Management den achten. Eine dringende
UNKNOWN-Übermittlung darf die Reserve zum Widerruf eines vorherigen ON/OFF
nutzen; gelingt das nicht, läuft der Firmware-Watchdog unabhängig ab.
Boot-/Bedienbursts können weiterhin temporär `busy` ergeben; weder alte
MIRROR-ON-Werte noch Mutationen werden automatisch erneut gesendet. Der Nutzer
muss einen neuen Bedienversuch ausdrücklich auslösen. Es gibt keine Garantie
unter dauernder konkurrierender Bedienung. Status-/HELLO-BUSY wird als feste Ablehnung erkannt, nicht als
verlorenes ACK. Gatewaytests simulieren Firmware und beweisen keine echte
ESP32-Laufzeit.

### Tatsächlichen Ladezustand spiegeln

Separate QoS0-Abos des vorhandenen Wallboxpräfixes `/state` und `/availability`.
Schema1 `abb_terra_ac`, valide Messwerte einschließlich endlicher W/A/V-Werte,
`status=ok`, `last_success_at=timestamp` in UTC, 0..10 Sekunden alt,
`values.charging` exakt bool/null. Nur neue nicht-retained Messzeitpunkte plus
nicht-retained `online` erlauben ON/OFF. Initial/Retained/Reconnect/Fehler/Clock-
sprung/Offline/Ablauf => UNKNOWN. Unveränderte Payload verlängert niemals die
monotone Frische. Transportinvalidierung/Reconnect löschen nur Autorisierung,
aktuellen Zustand und Onlinefrische, **nicht** Messzeit-Wasserzeichen, Digest,
ursprünglichen Ablauf oder Wall-/Monotonic-Anker. Derselbe Messzeitpunkt darf
auch mit anderen Bytes, nach Retainedzustellung oder bei zurückgesetzter
Wanduhr keine neue Autorisierung erhalten. Uhrsprünge werden vor Deduplizierung
geprüft; erneute Autorisierung verlangt einen echt neueren, aktuell gültigen
Messzeitpunkt. Diese Historie besteht nur im RAM, nicht über Prozessneustarts;
UTC-Altersprüfung bleibt auch beim Neustart erforderlich.
Spiegelung viersekündlich über eigene STATUS-Lease, Management
hat Vorrang. Firmware-Watchdog: nach zehn Sekunden ohne ausgeführtes MIRROR-Update
UNKNOWN. Diese zehn Sekunden beginnen beim Firmwareempfang, nicht am ursprünglichen
Modbus-Messzeitpunkt. Der Gateway sendet bei Quellenablauf UNKNOWN; bei unterbrochenem
UART bleibt nur der Empfangswatchdog. Deshalb keine harte messzeitbezogene
Ende-zu-Ende-Frische oder elektrische Schutzfunktion aus diesem Spiegel ableiten.
Kein automatischer Servo-Lock, keine reale Wallboxsteuerung durch den ESP32.

<a id="esp32-web-ui"></a>

## ESP32-Webbedienung: Integration

Nur simulierte Browserprüfungen, kein Hardware-/Flashnachweis. Das Modul
`rasppi/weboverlay/static/esp32.js` wird auf Übersicht und Settings als externes
Script mit `defer` geladen. Kein Modul auf Diagrammen erforderlich. Pro Seite
genau eine der folgenden Wurzeln bereitstellen. Klassen/Layout kommen vom
bestehenden Theme; Buttons initial deaktivieren und unbedingt `type="button"`.

Übersicht: innerhalb der manuellen Wallboxbedienung, unabhängig von deren
Fehlerstatus. Das Gateway darf deren Bedienelemente niemals sperren.

```html
<section id="esp32-control" aria-labelledby="esp32-heading">
  <h3 id="esp32-heading">Diebstahlsicherung</h3>
  <p id="esp32-status" role="status"></p>
  <p id="esp32-state">Verriegelungsziel unbekannt</p>
  <button type="button" id="esp32-toggle" disabled>Umschalten</button>
  <p id="esp32-result" role="status" hidden></p>
</section>
```

Der Schlossknopf sendet ein **explizites Ziel** (lock oder unlock), kein
„invertiere den Zustand beim Empfang“. Ein anderer Bediener kann das Ziel
inzwischen geändert haben; es gibt keine atomare Umschaltgarantie. Nach POST
bleibt der Knopf bis zur nächsten frischen GET-Inspektion gesperrt: Die im POST
mitgelieferte Inspektion stammt **vor** dem Befehl und belegt dessen Wirkung nicht.

Settings: außerhalb des Konfigurationseditor-Formulars. Keine UID-Liste,
kein gespeicherter UID-Wert, kein Bestätigungsdialog mit UID-Echo.

```html
<section id="esp32-rfid" aria-labelledby="esp32-rfid-heading">
  <h3 id="esp32-rfid-heading">RFID-Karten</h3>
  <p id="esp32-rfid-status" role="status">ESP32 noch nicht geprüft.</p>
  <p>Karten: <span id="esp32-rfid-count">Unbekannt</span></p>
  <p id="esp32-rfid-enrolling">Unbekannt</p>
  <p>Anlernen: 30 Sekunden, eine frisch aufgelegte Karte.</p>
  <button type="button" id="esp32-enroll" disabled>Anlernen starten</button>
  <button type="button" id="esp32-cancel" disabled>Abbrechen</button>
  <label for="esp32-uid">Private Karten-UID zum Widerrufen</label>
  <input id="esp32-uid" type="password" autocomplete="off"
         autocapitalize="off" spellcheck="false" maxlength="29">
  <button type="button" id="esp32-revoke" disabled>Karte widerrufen</button>
  <p id="esp32-rfid-result" role="status" hidden></p>
</section>
```

Die Modusauswahl meldet am `window` das Ereignis `evse:manual-mode` mit
`detail: {manual: boolean}`. Default ist manuell. PV und Custom melden `false`:
Übersichtswurzel ausblenden, Abfragen abbrechen, laufenden Schreibausgang als
unbekannt erhalten. Settings bleibt unabhängig. Rückkehr/Seitenaktivierung
führt ausschließlich eine neue Inspektion aus, niemals einen Schreibauftrag.

API: `/api/esp32-control`, GET alle fünf Sekunden bei sichtbarer erlaubter
Seite, 4-s-Timeout. POST ausschließlich explizite Aktionen, 12-s-Timeout,
`X-CSRF-Token` aus der Inspektion. Maximal eine aktive Anfrage pro Seite.
Keine Wiederholung/Offlinequeue. Anzeigen laufen nach maximal acht Sekunden
ab Requestbeginn ab (inklusive Roundtrip), beide Uhren werden geprüft.
Abbruch ist kein Hardware-Storno. Ein späteres GET löst einen unbekannten
Schreibausgang nicht nachträglich auf. UID wird nur beim Widerruf kopiert und
das Passwortfeld sofort geleert; keine URL-/Storage-/Logübernahme.

Bestätigung bedeutet Firmwareziel/Persistierung, keine tatsächliche mechanische
Endposition. Kein Bootpolicy-Workaround und kein Legacy-Firmwarefallback.
Der Ladezustand ist nur eine weitergeleitete Hardware-Spiegelung und kein
Nachweis einer Wallboxsteuerung; die Oberfläche zeigt ihn hier nicht an.

HTML/CSS, Routing/Static-Serving, Shellgeneration und Docker-CI sind integriert;
Gesamt-Codeheadd4d60ef besteht die vollständigen Prüfungen. Die bestehenden
Browserfixtures verwenden unabhängige unavailable-Antworten dieses neuen
API-Endpunkts. Prüfungen ausschließlich im bestehenden Docker-Harness:
`node --test tests/esp32.test.cjs` und `node tests/esp32-browser.cjs`.
Browser nutzt `TEST_URL`/`WEB_TEST_URL`, `ARTIFACT_DIR` und bestehendes Playwright.
Erzeugte Bilder: `ESP32manual1440dark.png`, `ESP32manual390light.png`,
`RFIDsettings320light.png`. Keine Tests auf dem Host ausführen.

<a id="history-api"></a>

## Lesende Wallbox-Historie der Website

Erweiterung PR #57 (Abnahme offen): Nach bewusstem Minuten-Cutover liefern die
kurzen Fenster Schema 3 mit expliziter Intervallevidenz statt falscher Rawpunkte.
Legacyantworten bleiben Schema 1, Kalender Schema 2. Neuer Vertrag in
[Minutenaufzeichnung und Aufbewahrung](#minute-recording); die folgenden Rohregeln gelten
unverändert für echte schnelle Legacy-/Livewerte.

Die SQL-Historie ergänzt ausschließlich die vorhandene Diagrammseite. Sie ist
kein Live-Snapshot, keine Steuerung und keine Preis-/Hauszähler-API. `/api/state`
und seine MQTT-/Frischelogik bleiben unabhängig. Einrichtung ausschließlich im
[Installationsguide](SETUP.md#sql-verlauf-optional-einrichten).

### Anfrage und Grenzen

`GET` und `HEAD /api/history`, optional exakt `?minutes=1`, `5` oder `15`;
Default 15. Keine weiteren, wiederholten, Array- oder kodierten Parameter,
freien Zeitbereiche, Quellen, Tabellen oder Limits. Ungültige Query: HTTP 400;
andere Methoden: 405. `Cache-Control: no-store`, bestehende CSP/HTTP-Sicherheitsheader.

PHP verwendet PDO/mysqlnd, eine eigene Backend-Passwortdatei und ausschließlich
explizite SELECT-Projektionen in einer konsistenten Read-only-Transaktion.
Schema-Version muss genau 1 sein. Exakte binäre Herkunft ist der konfigurierte
`MQTT_TOPIC_PREFIX` selbst, ohne `/state`-Suffix. Keine Abfrage der Preistabellen,
keine Rohpayloads, Fehlertexte, Hashes, Zugangsdaten oder SQL-Diagnosen im HTTP.

Maximal 1.200 Samples, 2.400 Ereignisse plus zwei vorangehende Baseline-Ereignisse
(Zeitgleichheit bedeutet unbekannte Reihenfolge),
maximal 1 MiB JSON. Eine zusätzliche Zeile erkennt Überschreitung. Die bestehenden
Indizes `source_measurement` und `source_receipt` begrenzen die Zeit-/Quellensuche.
Verbindungstimeout 2 s, serverseitiges Statementlimit 1 s, monotones Gesamtbudget
3 s zwischen Treiberaufrufen und mysqlnd-Lesetimeout 2 s. Laufende Treiberaufrufe/
OS-DNS sind dadurch nicht sofort abbrechbar; kein garantiertes hartes HTTP-Limit.

### Antwort

Immer `schema_version=1`, `read_only=true` und:

| Feld | Bedeutung |
|---|---|
| `status` | `ok`, `disabled` oder `unavailable` |
| `reason` | Fester, sicherer deutscher Hinweis, keine DB-Fehlermeldung |
| `generated_at` | UTC-Referenz der Antwort; bei Erfolg Datenbankzeit |
| `minutes` | Gewähltes Fenster 1/5/15 |
| `range` | UTC-`from`/`to` des serverseitig bestimmten Messzeitfensters |
| `complete` | Query-/Projektionsgrenzen eingehalten; **keine** Zusicherung lückenloser Aufzeichnung |
| `samples` | Messzeitaufsteigend, bei Gleichstand Empfangszeit und ID; höchstens 1.200 |

`disabled`: HTTP 200, keine DB-Verbindung und leere Samples. `unavailable`: HTTP
503 und leere Samples; umfasst falsche Zugangsdaten, fehlende Rechte/Tabellen,
inkompatible Version, ungültige Daten und Treiberfehler. Bestehende Browserkurven
bleiben bei solchen Fehlern bis zur normalen Aufbewahrungsgrenze erhalten.

Jedes Sample enthält `id` als **Dezimalstring** (UInt64 ohne JavaScript-Rundung),
`timestamp`, `received_at` (UTC), `status=ok|error`, `values` und
`break_before` (Boolean). `values` übernimmt ausschließlich die typisierten
Wallboxfelder des Live-Vertrags: `error_code`, `socket_lock_state`,
`charging_state_raw`, `charging_state`, `below_commanded_current`, `plugged_in`,
`charging`, `current_limit_a`, `current_a[3]`, `voltage_v[3]`, `active_power_w`,
`session_energy_wh`. A/V/W/Wh bleiben unverändert; Dezimalwerte werden Zahlen,
Boolesche Werte echte Booleans, SQL-NULL bleibt `null`. Readfehler liefern
`values=null`, niemals erfundene Nullmessungen.

### Unterbrechungen und Browser

Ereignisse werden nach **Empfangszeit** zugeordnet, nicht auf die Messzeitachse
kopiert. Offline, Broker-/Collectorgrenzen, Ingest-Lücken, Fehler und Retained-
Ungewissheit unterbrechen Verbindungen. Empfangs-/Messzeitrücksprünge werden vor
dem Sortieren geprüft. Überlauf oder unzuordenbare Clock-/Ereignisreihenfolge
liefert `complete=false` und konservativ getrennte Punkte. Pausen über 10 s
werden weiterhin nicht verbunden. Fehlende Daten werden nicht interpoliert.

Im Live-Modus lädt der Browser nur auf `/diagramme` das gesamte 15-Minuten-Fenster und
filtert die bestehenden 1/5/15-Minuten-Auswahlen lokal. Höchstens ein aktiver Abruf,
Timeout 4 s, sichtbare Aktualisierung nach 60 s, Fehler-Backoff 10/30/60 s.
Verstecken/Verlassen bricht ab; Rückkehr/Seitencache-Neustart lädt neu.
Generations- und Uhrenprüfungen verwerfen verspätete Antworten. Deaktivierte
Historie stoppt regelmäßige SQL-Abrufe. Keine Messwerte in localStorage.

SQL-Import ist kein künstliches Live-Sample und ändert keine Frischeanker.
Gemeinsamer Puffer maximal 15 Minuten/1.200 Punkte; Live-Werte gewinnen bei
gleicher Zeitmarke, Unknown-/Fehlerwechsel bewahren Unterbrechungen. Kontinuität
wird kantenbezogen belegt: ein SQL-/Live-Quellenwechsel allein trennt oder verbindet
keine Messreihe. Ein unbelegter Übergang bleibt eine Lücke; belegte SQL-Kanten
können reine Browser-Transportlücken füllen, aber keine expliziten Mess-/Clock-
oder Nullbarrieren überschreiben. Ein unvollständiger Abruf vergiftet nicht alle
belegten Kanten. Dichte Einzelpunktmarker werden erst nach Segmentierung ausgedünnt.

### Kalenderarchiv bis ein Jahr (Schema 2)

Neu implementiert, Docker-CI 40678971209 für c83b1cc erfolgreich. Alternative strenge
Queryform `period=day&date=2026-10-27&tz=Europe%2FVienna` beziehungsweise serverseitige
UTC-Navigation über `at`; eigene Zeitbereiche maximal ein Kalenderjahr.
Stunde/Tag/ISO-Woche/Monat/Jahr, Europe/Vienna oder UTC, halb offene Grenzen und
23-/25-Stunden-Tage werden serverseitig bestimmt. Kein freier Tabellen-/SQLparameter.
Die Minutenform oben bleibt Schema 1 und unverändert begrenzt.

Schema 2 liest ausschließlich zusätzliche materialisierte Storage-Summaries und
deren Work-/Fortschrittsstatus. Keine jährlichen Roh-GROUP-BY-Abfragen, Migration,
Schreibbefehle oder automatischer Writer-Fallback im Websiteprozess. Maximal
10.000 Summary-Eingangszeilen/32 MiB, 512 Ausgabebuckets/2 MiB, ein begrenzter Abruf.
Min/Max und stichprobengewichtete Mittel für W/A/V; Limit/Sessioncounter als letzte
Beobachtung, NULL bleibt NULL, gemischte Zustände nicht als konstantes Ja/Nein.
**Sessionenergie ist kein Zeitraumverbrauch.** Unabhängiger Browserarchivstore;
SQL-Liveness, Datenfrische und Geräteverfügbarkeit nicht vermischen.

Vertrag und JSON-Beispiel: [Kalender-/Summaryvertrag](#history-range-contract).
Voraussetzungen/koordinierte Aktivierung:
[Installationsguide](SETUP.md#kalender-jahresverlauf-zusätzlich-einrichten-optionales-schema-2).
Keine Produktionsmigration oder Pi-Prüfung durch diese Implementierung behaupten.

### Nachweisgrenze

Docker-CI [40583180183](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/40583180183)
für `5daff27` erfolgreich: 130 PHP-Historienfälle, insgesamt 74 JS-Tests, 18
isolierte MariaDB-/HTTP-/MQTT-/Auth-/Grant-Szenarien und alle sechs Chromium-Suiten
einschließlich bisheriger Theme-/Layout-/Smartmeter-Prüfungen. Default-disabled
und ausdrücklich gewählter Writer ändern die lesende API nicht. Desktop-/Mobil-
Artefakte mit simulierten Historienwerten visuell geprüft; Layout/Theme erhalten.

Automatische Tests verwenden ausschließlich isolierte Dummy-Accounts und einen
eigenen MariaDB-Testserver. Das ist kein Produktionslogin-/Pi-Deploymentnachweis.
Der tatsächliche Account `smartReader` wurde beim Projektinhaber über Socket und
Docker-TCP mit 1045 abgewiesen; Name, Passwortzuordnung und Hostfreigabe müssen
berechtigt geklärt werden. **Später ausdrücklich autorisierte Zwischenlösung:**
`HISTORY_DB_USERNAME=smart` mit eigener geschützter Website-Passwortkopie.
Der Code bleibt SELECT-only/Read-only-Transaktion, das Konto selbst besitzt aber
weitere Schreib-/DDL-/Löschrechte. Kein automatischer Rückfall, keine Benutzer-/
Grant-/Schemaänderung und kein Passwortreset; Least Privilege bleibt Empfehlung.

Nach Merge von PR #46 und der Pi-Aktivierungsanleitung meldet der Projektinhaber
am 2026-10-27 „funktioniert“. Das ist eine Bedien-/Betriebsrückmeldung, keine
unabhängig geprüfte API-Ausgabe, kein gezielter Reload-/SQL-Ausfall-/Langzeittest
und kein Agent-Deployment. Diese Nachweisgrenzen bleiben getrennt von der CI.

<a id="history-range-contract"></a>

## Kalenderhistorie und Verdichtung

Implementierter Vertrag, Stand 2026-10-29. Historische Docker-CI 40678971209 für c83b1cc
erfolgreich; kein Pi-Deployment oder produktiver Backfill. Eine Jahres-Fixture
verwendet 8.784 echte SQL-Stundenzeilen mit künstlichen Read-Countern, nicht
15 Millionen eingefügte Rohzeilen. Beobachtete CI-Lesezeit 1.278 ms (amd64),
keine zugesicherte Pi-/ARM-Laufzeit.

### Unveränderliche Grenzen

- Zukünftige Kalenderperioden oder explizite UTC-Anker nach jetzt liefern400,
  ebenso benutzerdefinierte Bereiche mit einem Ende nach jetzt. Laufende Stunde/
  Tag/Woche/Monat/Jahr bleiben auswählbar; deren kalendarische Achse darf noch
  leere zukünftige Intervalle enthalten, aber Abfragen lesen keine zukünftigen
  Summaries. `navigation.next` ist am aktuellen Zeitraum `null`. Die Oberfläche
  begrenzt alle Picker und verwirft zukünftige gespeicherte Auswahlen vor Fetch.
  Prüf-/Freigabestand dieser neuen Regel: PR#58; Live-Frische unverändert.

- Keine Löschung/Änderung bestehender Rohmessungen, Preis-/Providerdaten, Grants,
  Accounts, Server, Hardware, Netzwerke oder Ports. Website nur SELECT/read-only.
- Basisbetrieb Schema 1 und `/api/history?minutes=1|5|15` bleiben kompatibel.
- Keine Jahresabfrage über Millionen Rohzeilen. Begrenzte gespeicherte Summaries.
- Migration und Betrieb ausschließlich in Docker; kein Agent-Produktionszugriff.
- Neues Schema ausdrücklich optional migrieren, nicht automatisch beim Start.
- Schema2 allein aktiviert kein Retention/Purge. Separat autorisierte
  quellgebundene Aufbewahrung ist in [Minutenaufzeichnung und Aufbewahrung](#minute-recording)
  beschrieben und standardmäßig0/unbegrenzt. Ein Jahr ist die Anzeigespanne,
  keine Löschfrist.

### Speichervertrag (Schema 2, additiv)

`evse_schema_versions` enthält weiterhin Version 1 und nach explizitem
`--migrate-history` zusätzlich Version 2. Unterstützte Mengen exakt `{1}` und
`{1,2}`; andere Mengen ablehnen. Default-`--migrate` bleibt Schema 1.
002-Migration erstellt ausschließlich neue eigene Tabellen und registriert 2
erst nach erfolgreicher Shape-Prüfung. Keine ALTERs an vorhandenen Datentabellen.

Neue Tabellen (gemeinsame Schnittstelle, zusätzliche interne Spalten erlaubt):

1. `evse_history_buckets`: `source VARBINARY(240)`,
   `resolution_seconds INT UNSIGNED`, `bucket_start DATETIME(6)`,
   `data_json LONGTEXT` (utf8mb4, binäre Kollation), `updated_at DATETIME(6)`.
   Primary Key `(source,resolution_seconds,bucket_start)`.
2. `evse_history_work`: gleicher Schlüssel, `generation BIGINT UNSIGNED`,
   `done_generation BIGINT UNSIGNED`, `pending TINYINT UNSIGNED`.
   Index `(source,pending,resolution_seconds,bucket_start)`.
3. `evse_history_state`: `source VARBINARY(240)` Primary Key,
   `algorithm_version INT UNSIGNED` (1), `sample_cursor BIGINT UNSIGNED`,
   `sample_highwater BIGINT UNSIGNED`, `samples_done TINYINT UNSIGNED`,
   `events_done TINYINT UNSIGNED`, `updated_at DATETIME(6)`;
   interne Ereignis-Keyset-Cursor/Highwater zusätzlich.

Alle Zeitwerte UTC. Auflösungen genau 60/3600/86400 Sekunden, UTC-ausgerichtet.
Quelle exakt binäres MQTT_TOPIC_PREFIX, ohne `/state`. Keine personenbezogenen Daten.
Kein benötigtes DELETE-Recht: erledigte Work-Einträge behalten und aktualisieren.

Nur frisch eingefügte Rohsamples/Ereignisse markieren betroffene Minuten/angrenzende
Grenzen dirty, in derselben Transaktion wie die Originaleinfügung. Duplikate nicht
erneut beitragen lassen. Schema 1 hat diese zusätzliche Arbeit nicht.

Separater storage-eigener `--history-worker`, eigener Container/Connection und
Compose-Profil `history`; gleicher bestehender DB-Zugang und Image, keine Ports.
Auf Fehler/Backfill darf Raw-Collector-ACK/Hardware nicht warten. `GET_LOCK` pro
Quelle verhindert doppelte Worker. Bei Work-Publikation Generation vergleichen;
nur aktuelle Ergebnisse veröffentlichen, Elternstunden/-tage erneut markieren.

Minute deterministisch aus indexierten Rohdaten + Nachbarn + Ereigniskontext
neu berechnen, Stunde aus Minuten, Tag aus Stunden. Ersetzen statt additiver
Zählerfortschreibung: Wiederholung/uncertain commit/Backfill verdoppeln nichts.
Verspätete Samples, gleiche Zeit mit geändertem Payload und Ereignisse beachten;
zufällige UUID-Reihenfolge niemals als Chronologie interpretieren.
Backfill über eingefrorene Highwater/PK- und Ereignis-Keyset-Chunks, Fortschritt
transaktional speichern. Neue Live-Dirtymeldungen gleichzeitig weiterverarbeiten.
Jeder Turn hat Zeilen-/Zeitgrenzen; überdichte/mehrdeutige Daten bleiben explizit
unvollständig, keine unbeschränkten SELECTs oder erfundene Verfügbarkeit.
Backdatierte Availability-/Gapereignisse müssen ihren betroffenen Folgebereich
begrenzt/resumierbar invalidieren, nicht nur die Minute des Ereignisses.

#### `data_json` Version 1

JSON-Objekt mit genau folgenden öffentlich benötigten Eigenschaften:

```json
{
  "schema_version": 1,
  "samples": 30,
  "valid_samples": 30,
  "error_samples": 0,
  "retained_samples": 0,
  "first_at": "2026-10-27T12:00:00.000000Z",
  "last_at": "2026-10-27T12:00:58.000000Z",
  "has_gap": false,
  "complete": true,
  "coverage_seconds": "58",
  "metrics": {
    "active_power_w": {
      "n": 30, "nulls": 0, "sum": "30000", "min": "1000",
      "max": "1000", "first": "1000", "last": "1000", "mixed": false
    }
  }
}
```

`metrics` enthält immer exakt die 16 typisierten DB-Felder:
`active_power_w`, `session_energy_wh`, `current_limit_a`,
`current_l1_a`, `current_l2_a`, `current_l3_a`,
`voltage_l1_v`, `voltage_l2_v`, `voltage_l3_v`,
`plugged_in`, `charging`, `below_commanded_current`, `error_code`,
`charging_state`, `charging_state_raw`, `socket_lock_state`.

Statistikzahlen als endliche kanonische Dezimalstrings, fehlende Werte `null`.
Counts ganze nichtnegative JSON-Zahlen, Bool-/Codewerte dezimal 0/1 bzw. UInt32.
`first`/`last` nach Messzeit + Roh-ID, nicht Empfangs- oder Verarbeitungsreihenfolge;
die tatsächlichen Endpunkte einschließlich NULL/Fehler, kein letzter Nichtnullwert.
Leere Buckets haben `first_at`/`last_at=null`; ein leerer Kindbucket überschreibt
keinen realen Endpunkt. `n=0` erzeugt keinen Mittelwert, auch bei Summe `"0"`.
`n` zählt Nichtnullwerte, `nulls` fehlende Werte. `sum` nur für W/A/V-Felder;
für Flags/Codes, Limit und Sessionzähler `null`. `mixed` bedeutet unterschiedliche
beobachtete Nichtnullwerte. Fehlerzeilen zählen Nulls, liefern keine Fakewerte.
Keine Bool-/Codemittel und keine Summierung von Session-Wh über Sessions.

`complete`: Kontext/bounded computation vollständig; nicht Garantie lückenlosen
Gerätebetriebs. `has_gap` konservativ bei Ausfall, unklarem Kontext, Retained,
Zeitfehler, Fehler- oder fehlenden Samples und fehlender Abdeckung. `coverage_seconds` nur
belegte Dauer zwischen gültigen, passend verfügbaren Nachbarreads <=10 s;
niemals allein aus Sampleanzahl Vollabdeckung ableiten. Abdeckung gilt für
gültige Beobachtungen, nicht zwingend jedes unabhängige Feld: unbekanntes Laden
zerreißt keine bekannten Spannungen; `nulls` unterbricht weiterhin genau die
betroffene Serie. Eindeutige nicht-retained Online-Refreshevents sind keine
Ausfälle; Lifecycle-/Offline-/Retained-/gleichzeitige mehrdeutige Ereignisse bleiben
Barrieren. Numerische Min/Max-Variation ist kein mehrdeutiger Codezustand und
unterbindet keine belegte Mittelwertlinie. Bestehende gespeicherte Aggregate
werden nicht nachträglich vom Browser umgedeutet; gezielter optionaler
`--refresh-history`-Auftrag siehe zentralen Installationsguide. Gemischte Zustände und
Session-Resets bleiben sichtbar/erklärbar, nicht künstlich konstante Kurven.
Stunden-/Tagkombination verwendet Summen/Counts statt Mittelwerte von Mittelwerten.

**Darstellung in Stunde/Tag/Woche/Monat/Jahr:** Linien verbinden vorhandene benachbarte
Intervallmittel bzw zulässige letzte Werte. Dies ist eine Interpolation von
Aggregaten, kein Nachweis durchgehend verfügbarer Rohmessungen. Die übergeordneten
Qualitätsflags `has_gap`, `coverage_seconds` und `complete` bleiben unverändert
in API und Inspektionslabels, isolieren aber nicht jeden bekannten Aggregatwert
während eines Verarbeitungsnachlaufs. Teilweise NULLs löschen einen bekannten
numerischen Mittel-/letzten Wert nicht; vollständig unbekannte oder fehlende/leere Intervalle,
unbekannte letzte Werte und gemischte kategoriale Zustände trennen weiterhin.
Bool-/Code-Stufen sind ausdrücklich der Trend tatsächlicher letzter Intervall-
beobachtungen, nicht eine durchgehende Zustandsbelegung: bekannte, nicht gemischte
letzte Werte bleiben trotz einzelner früherer NULLs oder grober Qualitätsflags
verbunden. Qualität bleibt separat markiert. Unbekannter letzter Wert, vollständig
unbekannte/leere/fehlende Intervalle und gemischte Zustände trennen weiterhin;
Boolwerte/Codes werden niemals gemittelt oder NULL als0/Nein ausgegeben.
Live-/Rohkurven behalten ihre10s-/Lifecycle-Regeln; nur eigene Zeiträume (custom)
verwenden weiter konservative Min/Max-Spannen. Linienachsen orientieren sich an
den dargestellten Mittel-/letzten Werten statt unsichtbaren Rohwertspitzen.
Keine Neuverdichtung als Voraussetzung.

Die PHP-Projektion erhält diese Trennung: unabhängige NULL-Metriken dürfen
`has_gap` nicht global verschärfen. Eine schlechte Readkante, die ausschließlich
vor dem halb offenen Bucket liegt und genau an dessen Anfang endet, belegt dort
keine Lücke; bereits eine positive Überlappung bleibt dagegen relevant.
Initialer Sample-/Event-Backfill bleibt global unbereit. Nach nachweislich
abgearbeiteten Initialcursorn sperrt eine spätere Eventinvalidierung erst ab
`invalidate_from` statt sämtliche älteren Perioden. Der Bereich bleibt bis zur
vollständigen Invalidierung gesperrt, unabhängig von deren Fortsetzungscursor;
Pending-Arbeit an Minuten/Stunden bleibt zusätzlich eine Sperre. Globale
`progress.events_done=false` kann deshalb mit einer bereits vollständigen älteren
Auswahl zusammenfallen. Keine Laufzeit-DDL oder Änderung gespeicherter Aggregate.

### HTTP-Vertrag

Legacy-Minutenform bleibt Schema 1 und dessen bestehende Grenzen.
Neue alternative Form (kein Mischen von Formen):

`/api/history?period=day&date=2026-10-27&tz=Europe%2FVienna`

- `period`: `hour|day|week|month|year|custom`.
- `date`: `YYYY-MM-DDTHH:00`, `YYYY-MM-DD`, `YYYY-Www`, `YYYY-MM`, `YYYY`;
  alternativ literal `now` für serverseitigen aktuellen Zeitraum.
- Navigation alternativ `at=<UTC-ISO-Z>` statt `date` (insbesondere doppelte
  Herbststunde eindeutig). `custom`: `from`/`to` als strikte UTC-Zeitgrenzen,
  oder `date_from`/`date_to` als zivile `YYYY-MM-DDTHH:mm` in angegebener Zone.
  Eigene Zeitbereiche liefern `navigation: null`, da benachbarte Kalenderperioden
  dafür nicht eindeutig definiert sind.
- Zonen explizit `Europe/Vienna` (Default) oder `UTC`, keine versteckte Browserzone.
- Strikte Kalenderdaten, ISO-Wochen, Schaltjahre, Sommerzeit 23/25-h-Tage,
  nicht existente Stunden ablehnen. Bereich halb offen `[from,to)`, maximal ein
  Kalenderjahr. Kalenderjahre 1970..9998. Keine freien SQL-Feldnamen/Auflösungen.
- Query maximal 512 Bytes, keine mehrfachen/unbekannten/Arrayparameter;
  erlaubte URL-Escapes streng prüfen. GET/HEAD/405 und Securityheader erhalten.
- Nur neue fertig materialisierte Summaries lesen. Schema 1 oder fehlende
  Verdichtung sauber `unavailable`, kein langer Raw-Fallback.
- Genaues Source-Präfix, Version-/Typprüfung, prepared SELECT, Read-only-Snapshot,
  Statementbudget 1 s, kooperativ 3 s. Höchstens 10.000 Summary-Eingangszeilen,
  32 MiB eingelesene Summarydaten, maximal 512 Ausgabebuckets/2 MiB JSON.
  Legacy-Ausgabebudget 1 MiB unverändert. Keine Treiber-/Credentialdetails nach außen.
- Stunde: Minuten; Tag: 5-Minuten-Bins aus Minuten; Woche: Stunden; Monat:
  lokale Kalendertage (28–31 Punkte, DST-Tage mit23/25 Stunden); Jahr: lokale
  ISO-Kalenderwochen, an den Jahresgrenzen abgeschnitten (53, in seltenen Jahren
  54 Punkte). Keine fremden Dezember-/Januartage in die Jahresauswahl aufnehmen.
  Beide aus bestehenden Stundensummen/Counts (max.8785 Stunden), nicht Mittelwert
  von Mittelwerten, keine neue SQL-Verdichtung/Migration und kein Rawscan.
  Keine falsche Zuordnung von UTC-Tagen zu lokalen Tagen.

Schema-2-Antwort:

```json
{
  "schema_version": 2, "read_only": true, "status": "ok", "reason": "...",
  "generated_at": "2026-10-27T12:01:00Z",
  "range": {"from":"2026-10-26T23:00:00Z", "to":"2026-10-27T23:00:00Z", "timezone":"Europe/Vienna"},
  "selection": {"period":"day", "date":"2026-10-27", "timezone":"Europe/Vienna"},
  "navigation": {
    "previous":{"period":"day","at":"2026-10-25T23:00:00Z","tz":"Europe/Vienna"},
    "next":{"period":"day","at":"2026-10-27T23:00:00Z","tz":"Europe/Vienna"},
    "now":{"period":"day","date":"now","tz":"Europe/Vienna"}
  },
  "aggregation":"sample_mean", "complete":true,
  "progress":{"samples_done":true,"events_done":true},
  "buckets":[{
    "from":"2026-10-26T23:00:00Z","to":"2026-10-26T23:05:00Z",
    "samples":150,"has_gap":false,"complete":true,"coverage_seconds":300,
    "metrics":{"active_power_w":{"count":150,"nulls":0,"mean":1000,"min":1000,"max":1000,"last":1000,"mixed":false}}
  }]
}
```

API-Metrics ebenfalls immer die 16 obigen Keys, typisierte finite Zahlen,
Bool-`last` als echtes bool, gemischte Flags/Codes durch `mixed`/Null darstellbar.
Keine Summe nach außen nötig. Physik W/A/V: samplegewichteter Mittelwert/Min/Max;
Limit/Sessioncounter: letzter Messwert/Spanne; Flags/Codes: nie Mittelwert.
`complete` ist Materialisierungsstand, nicht Hardwareverfügbarkeit. Pending-Work
im Bereich erkennt API indexiert, fehlende/dirty Buckets als Lücken/partial.
Fehler `unavailable`503/leer, deaktiviert200/leer, feste sichere Gründe.

### Browservertrag

- Kategoriale Kalenderwerte werden nicht gemittelt: `mixed`/`unknown`/teilweise
  Belegung bleiben eine separate Qualitätslane unter der Zahlenachse. Die Haupt-
  kurve verbindet bekannte, nicht gemischte letzte Intervallbeobachtungen als
  schematische Stufen. Mittelpunkt und Stufensprung sind keine gemessene Aufnahme-
  oder Übergangszeit, die Linie kein Nachweis dauerhafter Zustandsbelegung.
  Teilweise NULL-Beobachtungen löschen den tatsächlich gültigen letzten Wert
  nicht; letzter Wert NULL, gemischte und leere/fehlende Intervalle bleiben echte
  Trennungen. Bei Mixed darf ein bekannter letzter Wert nur isoliert markiert
  werden. Vollständig unbekannte Werte erhalten keine erfundene0/Nein-Position.
  Sichtbare Beschriftung und zugängliche Inspektion benennen letzte Beobachtungen.
- Livefenster behalten optional einen vorhandenen Vorgänger ausschließlich als
  Darstellungsrandkontext; nur bereits belegte Verbindungen dürfen an der linken
  Fenstergrenze geschnitten werden. Kein neues Sample, unveränderte Raw10s-/NULL-/
  Lifecycle-/Minutenbeweis-/SQL-Live-Barrieren, keine Archivfrische.
- Bestehende Live-Karten/Frische/Warnings/Präferenzen nicht aus Archiv erneuern.
- Live-Modus mit 1/5/15 min erhalten. Unabhängiger begrenzter Archivstore.
- Toolbar nur Diagrammseite: Kalender mit adaptivem Native-Input, ausgewählter
  Zeitraum, Jetzt, Zurück/Weiter, Auswahl Live/Stunde/Tag/Woche/Monat/Jahr/Zeitraum.
  Zeitraum/Timezone klar beschriften, native Tastaturbedienung. Auswahl nur
  Präferenzen; keine Daten in localStorage. Server berechnet Zonen-/Kalendergrenzen.
- Summarydaten in Stunde bis Jahr als Mittel-/Letzter-Wert-Linien darstellen,
  nicht als durchgehende Rohaufnahme ausgeben; Lücken-/NULL-/Coveragequalität in
  API und Inspektionslabels behalten. Vollständig fehlende Intervalle trennen;
  Custom behält konservative Intervall-Min/Max-Spannen.
  Keine Marker-Pillen. Für Sessionenergie explizit letzter Sessionzähler,
  kein Tages-/Jahresverbrauch; gemischte Flags/Codes nicht als konstant darstellen.
- Raw-Graphfehler: `gapFloor`/globale Unvollständigkeit/Source-Wechsel nicht
  dauerhaft jeden SQL-Punkt isolieren lassen. Kantenbezogene Evidenz verwenden;
  nur browserseitige Transportlücken mit belegten SQL-Messungen auffüllen.
  Explizite Mess-/Clock-/Nullbarrieren erhalten, Same-Time-Live hat Vorrang.
  `break_before` gehört zur ursprünglichen SQL-Vorgängerkante, nicht pauschal
  zu jedem nach Merge davor stehenden Punkt. Ein unbelegter Seam ist eine Lücke,
  kein Gift für alle späteren Punkte. Marker zusätzlich nach Pixeldichte begrenzen.
- Eine Anfrage gleichzeitig, Abort/Generation/Hidden/Pageshow/Uhrenkorrektur
  wie bisher absichern. Calendar Requests verwenden nur festen API-Endpunkt.
- Aktuelles Jahr aktualisieren sichtbar begrenzt; vergangene Bereiche nicht
  unnötig jede Sekunde laden. SQL-/Rollupfehler ändern nie Live-/HTTP-Liveness.

<a id="house-history-contract"></a>

## Haus-Netzleistung: persistente Historie (implementiert, opt-in)

Kalenderauswahl teilt die Zukunftssperre der Wallbox: zukünftige Perioden/Anker
und benutzerdefinierte Enden nach jetzt sind400, Next am aktuellen Zeitraum null.
Bei laufenden Kalenderperioden werden nur schon abgeschlossene Summaries bis
jetzt abgefragt, nicht deren zukünftiger Rest. Prüf-/Freigabestand: PR#58.

Stunde/Tag/Woche/Monat/Jahr zeigen eine Linie durch vorhandene benachbarte Aggregatmittel,
nicht die Zusicherung einer unterbrechungsfreien Rohmessung. Übergeordnete
Coverage-/Verarbeitungsflags bleiben erhalten und machen solche Mittelwerte
nicht mehr automatisch zu isolierten Punkten. Fehlende/leere Intervalle und
vollständig unbekannte Intervalle bleiben Trennungen. Einzelne NULL-Beobachtungen
bleiben Qualitätsmetadaten und löschen einen vorhandenen signierten Mittelwert
nicht. Monat liefert einen samplegewichteten Tagesmittelpunkt pro lokalem Tag,
Jahr einen Wochenmittelpunkt pro lokaler ISO-Woche (an den Jahresgrenzen gekürzt).
Keine Auffüllung mit Nullen oder Mittelung bereits unterschiedlich gewichteter
Mittelwerte: vorhandene Stundensummen/Counts werden read-only projiziert.
Livefrische und Raw-/Minuten-Kurvenregeln bleiben unverändert; konservative
Min/Max-Spannen bleiben ausschließlich im benutzerdefinierten Zeitraum.
Weder DB-Neuberechnung noch Aufzeichnungsänderung dafür erforderlich.

Erweiterung PR #57 (Docker-geprüft, Pi-Minutenabnahme offen): Minutenmittel im bestehenden Storage,
neue unabhängige Minutenregistry/-records und Schema-3-Kurzfenster mit expliziter
Intervallevidenz. Alte Raw-/HOUSE-Tabellen werden nicht umgedeutet. Vertrag und
konfigurierbare Aufbewahrung siehe [Minutenaufzeichnung und Aufbewahrung](#minute-recording).

Auftrag 2026-10-29, anschließend ausdrücklich vereinfacht: Hausarchivierung im
bestehenden Storageprozess statt eigener Publisher-/Collectorcontainer.
Aktueller Freigabehead und neue Docker-Prüfnachweise: PR #55.
Frühere PR-54-Nachweise gelten für die alte Aufteilung.
Noch keine produktive Migration/Aktivierung durch Agent.
Vorhandene MariaDB weiterverwenden; Preis-, Provider-, Wallbox- und Rawdaten
niemals löschen/umschreiben. Website bleibt SELECT-only. Nur vorwärts ab
Aktivierung aufzeichnen, keine früheren Hausmessungen erfinden.

### Datenfluss

Rohunterbrechungen gelten kantenbezogen: ein alter Retained-/Clock-Ausreißer
bleibt getrennt, isoliert aber nicht automatisch alle späteren, unabhängig
belegten Nachbarn. `complete=false` bleibt als Qualitätsangabe erhalten;
fehlender/trunkierter Ereigniskontext darf dadurch keine falsche Verbindung erhalten.

Der bestehende Dienst `storage` liest die konfigurierte `SMARTMETER_URL` direkt
per HTTP und speichert Hauswerte samt Minuten-/Stunden-/Tagesverdichtung in der
vorhandenen MariaDB. Ein interner Thread mit eigener DB-Verbindung verhindert,
dass HTTP-Ausfälle die Wallbox-MQTT-Aufzeichnung blockieren oder umgekehrt.
Keine zusätzlichen Hauscontainer, Haus-MQTT-Topics/Client-IDs oder Profile.
Die Website bleibt Apache plus bisherige zwei Worker und SELECT-only. Ihr
bisheriger HTTP-Livepoller bleibt unabhängig; kein Browserzugriff auf die Quelle.

Leere `SMARTMETER_URL` in Storage deaktiviert die Hausarchivierung. Polling 1–60 s
(Default 2), Timeout 1–5 s (Default 2), HTTP 200, kein Redirect/Proxy, TLS geprüft,
maximal 8 KiB Header/4 KiB Body. Alle ASCII-Zahlentokens validieren, exakt Wert 7
als signed W verwenden; keine NaN/Inf/Subnormals/Unterläufe oder Fake-Nullen.
I/O-Gesamtbudget umfasst langsame Header/Bodys; OS-DNS kann Fristen überschreiten.
Compose bleibt die äußere Prozessfrist. Keine neuen Pythonabhängigkeiten.

### Interne Beobachtungsidentität (kein MQTT-Transport)

Das bisherige Format bleibt intern zur identischen Validierung und Deduplizierung:

```json
{"schema_version":1,"device":"house_grid","publisher_id":"00000000-0000-4000-8000-000000000001","sequence":1,"timestamp":"2026-10-29T00:00:00.000000Z","status":"ok","last_success_at":"2026-10-29T00:00:00.000000Z","power_w":-800.5,"error":null}
```

- `publisher_id`: kanonische zufällige UUID pro Lauf/Beobachtungsepoche.
- `sequence`: Integer 1..4294967295; jede neue Beobachtung neue Sequenz.
  Retries behalten ID/Sequenz/Inhalt. Vor Überlauf neue Epoche.
- UTC-Zeiten 1970..9998, Sekunden mit optional 1..6 Nachkommastellen.
  `timestamp` ist HTTP-Abruf-/Fehlerzeit, keine zugesicherte Geräte-Messzeit.
- `ok`: endliche signed Wattzahl mit Betrag <= 9007199254740991,
  `last_success_at=timestamp`, `error=null`. Echte 0 ist gültig.
- `error`: `power_w=null`, nullable `last_success_at`, statischer Fehlercode
  `read_failed|startup|stale|clock_error`; keine URLs/Bodys/Credentials/Exceptions.
- Rückwärtszeit/Verbindungswechsel/Sequenzsprünge/Fehler dürfen keine
  Kontinuität erzeugen. Keine künstlichen Live-Beobachtungen beim Reconnect.
- Lifecycle-/Availabilityereignisse werden direkt gespeichert. Online bedeutet
  erfolgreichen HTTP-Abruf, nicht neue physische Messung. Kein LWT/PUBACK nötig.
- Maximal eine ausstehende Beobachtung, bei unklarem Commit identisch wiederholen;
  während DB-Recovery keine nachgeholten fiktiven Messungen oder unbeschränkte Queue.

### HOUSE-Schema 1 (separate Registry)

Migration ausdrücklich `python -m storage --migrate-house`. Bestehende globale
`evse_schema_versions` mit `{1}`/`{1,2}` bleibt unangetastet; keine Pause/
Migration des Wallboxcollectors erforderlich. DDL wiederanlaufbar, unter eigenem
Migration-Lock; vorhandene falsche Tabellenformen strikt ablehnen statt ändern.
Haus-Runtime besitzt nur SELECT/INSERT/UPDATE auf ihren Tabellen, kein DDL.

Gemeinsame Regeln: `source VARBINARY(240)` exakt der UTF-8-Quellschlüssel
`HOUSE_HISTORY_SOURCE` (Default `evse/house`). Legacy `HOUSE_MQTT_TOPIC_PREFIX`
bleibt als Fallback nur für bestehende SQL-Identitäten erhalten, ohne MQTT;
alle DateTime-Spalten UTC/DATETIME(6); IDs BIGINT UNSIGNED werden in API Strings.
Wattwerte DECIMAL(24,6), Summen DECIMAL(38,6), keine Energieintegration.
Nur unten genannte feste Tabellen-/Spaltennamen im lesenden API verwenden.

- `evse_house_schema_versions`: `version` (1), `checksum`, `applied_at`.
- `evse_house_samples`: `id`, `source`, `publisher_id BINARY(16)`, `sequence`,
  `fetched_at`, `received_at`, `status`, `last_success_at`, `power_w`,
  `error_code`, `retained`, `digest BINARY(32)`.
  Unique `(source,publisher_id,sequence)`, Index `(source,fetched_at,id)`.
  Bestätigte Duplikate überschreiben keine Werte/erste Empfangszeit/Retainedflags.
- `evse_house_events`: `id`, `source`, `event_id BINARY(16)`, `kind`,
  `received_at`, `retained`, nullable `availability`, bereinigte `details`.
  Unique `(source,event_id)`. Startup/Disconnect/Offline/Overflow sind Barrieren.
- `evse_house_buckets`: `source`, `level` (`minute|hour|day`), `bucket_start`,
  `bucket_end`, `samples`, `valid_count`, `null_count`, `sum_w`, `min_w`,
  `max_w`, `first_w`, `last_w`, `first_at`, `last_at`, `coverage_ms`,
  `has_gap`, `complete`; Primary Key `(source,level,bucket_start)`.
  Leere Intervalle: Count 0, alle Werte/Beobachtungszeiten null, niemals 0 W
  erfinden. First/Last folgen tatsächlichen Randbeobachtungen einschließlich NULL.
- `evse_house_work`: `source`, `level`, `bucket_start`, `generation`,
  `processed_generation`, `pending`; Primary Key `(source,level,bucket_start)`.
  Pending-Index, keine automatische Löschung erledigter Work-Zeilen.

Raw/Event plus Dirty-Markierung atomar committen, Retry mit unveränderter Identität.
Wallbox-ACK-/Delivery-MID-/Inboxverhalten bleibt unverändert und unabhängig.
Eigener HOUSE-Worker materialisiert begrenzte Work-Turns, nicht im Callback.
Roheintrag markiert aktuelle/vorherige Minute und betroffene Stunde/Tag dirty;
eine bereits bekannte Folgeminute wird samt Eltern ebenfalls invalidiert, weil
verspätete Beobachtungen deren linken Kontext ändern können. Unbekannte zukünftige
Minuten werden dafür nicht angelegt, damit laufende Aufnahme Eltern nicht blockiert.
Kindveröffentlichung markiert Eltern nochmals. Generationen atomar prüfen.
Eltern nicht als fertig ausgeben, solange betroffene Kinder pending sind.

Abdeckung nur zwischen zeitlich geordneten, frischen, nicht-retained OK-
Beobachtungen gleicher Epoche mit benachbarten Sequenzen, höchstens 10 s Abstand
und ohne Barriere. Retained ist kein Backfill. Fehler/Neustarts/Verluste/Clock-
Sprünge unterbrechen; Aggregatsummen sind keine Kontinuitätsbeweise. Fehlende
oder abgeschnittene Kontexte machen keine vollständige Abdeckung. Minute braucht
begrenzten Kontext beider Seiten; kein unbeschränkter Rohscan. Physische Lücke
und noch nicht materialisierte Arbeit getrennt behandeln. Kein Löschen/Retention.

### Lesende Website-API

`WEB_HOUSE_HISTORY_ENABLED=0` Default. Vorhandene HISTORY_DB_*-Konfiguration und
readonly Secret-Mount, Source separat `HOUSE_HISTORY_SOURCE=evse/house`.
House-Aktivierung darf nicht global Schema 2/Wallbox-Rollups voraussetzen.
`GET|HEAD /api/house-history`, sonst 405; no-store, keine SQL-/Host-/Secretdetails.
HistoryRange wiederverwenden (Vienna/UTC, DST, ISO-Wochen, maximal ein Kalenderjahr).
Bestehende Wallbox-API `/api/history` unverändert.

Rohfenster `minutes=1|5|15` (Default 15), Response:

```json
{"schema_version":1,"read_only":true,"status":"ok","reason":"Hausverlauf","generated_at":"2026-10-29T00:00:00Z","minutes":15,"range":{"from":"2026-10-28T23:45:00Z","to":"2026-10-29T00:00:00Z"},"complete":true,"samples":[{"id":"1","timestamp":"2026-10-28T23:59:58.000000Z","received_at":"2026-10-28T23:59:58.010000Z","status":"ok","power_w":-800.5,"break_before":true}]}
```

Maximal 1200 Samples/1 MiB. Barrieren/Baselines begrenzt auswerten, nicht bloß
Fehlersamples filtern und Nachbarn verbinden. Kein Archivimport in Live-Frische.

Kalender: exakt dieselben Top-Level-Schlüssel wie Wallbox-Schema 2
(`schema_version,read_only,status,reason,generated_at,range,selection,navigation,
aggregation,complete,progress,buckets`), `aggregation=sample_mean`.
Bucket-Schlüssel `from,to,samples,has_gap,complete,coverage_seconds,metrics`;
`metrics` enthält NUR `power_w`, mit
`count,nulls,mean,min,max,last,mixed` (mixed=false für numerische Leistung).
Signed Werte; kein Summe-als-Verbrauch. Response maximal 512 Buckets/2 MiB,
Input maximal 10000 Zeilen/32 MiB, Keyset-Seiten 256. Read-only Snapshot und
prepared SELECTs; Statement 1 s, Treiber 2 s, kooperativ gesamt 3 s.
Jahresansichten nur materialisierte Minute/Stunde/Tag, nie Jahres-Rohscan.
Pending Work/fehlende Bucketdaten konservativ als unvollständig kennzeichnen.
Disabled=200, Fehler=503/unavailable, unabhängig von Live- und Wallboxstatus.

### Frontend/Performance

Kalenderkoordination für beide Archive:
- `window.OverlayCalendar.currentSelection` ist null im Live-Modus, sonst die
  aktuelle Query-Auswahl. `currentRange` optional `{from,to,timezone}`.
- Bei Select/geladenem Bereich wird `evse:calendar-change` am window ausgelöst:
  detail `{selection,range}`. Initialer Zustand auch als obige Properties, da
  die Hausmodule erst nach app.js binden. Keine Messdaten in diesem Event.
- Nach Serverauflösung einer relativen `date=now`-Auswahl darf die veröffentlichte
  Query über `at=range.from` auf genau denselben aktuellen Zeitraum verankern;
  gespeicherte Benutzerpräferenz/Now-Semantik unverändert lassen.
- Falls Wallboxhistorie disabled/unavailable ist, kann eine validierte HOUSE-
  Antwort ihre Range/Navigation liefern: `evse:calendar-range` mit detail
  `{query, metadata}`; query ist die exakte aktuelle `OverlayHistory.calendarQuery`
  und metadata enthält nur range/selection/navigation (keine Messwerte).
  Controller ignoriert fremde/veraltete Query und nutzt gültige Metadaten nur
  als Ersatz für noch fehlende Navigation. HOUSE darf nicht vom Erfolg einer
  Wallboxabfrage abhängig werden.

Hausdaten via eigener API in dieselbe Kalenderauswahl integrieren; echte Live-
Abrufe weiter unabhängig von MQTT, Roh-/Archivstores begrenzen. Archivdaten
erneuern nie Live-Frische. Spätantworten/Hidden/Pageshow/Zeitrücksprung absichern.
Netzleistung vor dem Diagnosefenster, keine neuen erklärenden Karten/Texte.

Diagramme brauchen bounded DOM statt zwei DOM-Knoten je Messpunkt/Bucket.
Pfad-Batching, Bildschirmdichte und geschlossene Diagnosegruppen berücksichtigen;
keine echten Unterbrechungen optisch heilen. Lesbare Kurven/Achsen in beiden
Themes/320..1440 px, keine Daten-/Auswahlverluste als Performance-Trick.

Installation ausschließlich im zentralen Installationsguide ergänzen; keine
Produktivzugriffe/-migrationen durch Agent, keine Passwörter/privaten URLs im Repo.

<a id="minute-recording"></a>

## Minutenaufzeichnung und Aufbewahrung

Umsetzung in PR #57; Codehead979b148 ist Docker-geprüft
(Web40927845891/40927833069, Storage40927845966 auf drei MariaDB-Versionen).
Die nachfolgende Minimalrechtekorrektur4a35f26 besteht Storage40929786439 mit
181 Tests je Version, einschließlich Migration und Reconnect ohne UPDATE-Recht.
Betreiberaktivierung und Pi-Abnahme bleiben offen.
Installation und Freigabeschritte stehen ausschließlich in
[SETUP.md](SETUP.md#minutenaufzeichnung-und-aufbewahrung).

### Datenvertrag

- Live-MQTT und Haus-HTTP-Erfassung bleiben im bisherigen Zwei-Sekunden-Takt.
  Die Websitefrische wird weder durch SQL noch durch Minutenabschluss erneuert.
- `STORAGE_RECORDING_MODE=minute` hält Beobachtungen begrenzt im RAM und
  veröffentlicht je Quelle und UTC-Minute einen dauerhaften Minutenrecord.
  Abschluss benötigt rechten Kontext; deshalb sind die neuesten Sekunden noch
  nicht im Archiv vorhanden. Teilminuten und Neustarts beweisen keine Coverage.
- Leistung, Phasenströme und Phasenspannungen: Stichprobenmittel aus Summe und
  Anzahl. Stunden-/Tagesmittel werden aus den Summen und Anzahlen gebildet,
  nicht aus einem ungewichteten Mittel der Minutenmittel.
- Stromlimit, Sessionenergie, Zustände, Boolesche Werte und Fehlercodes werden
  nicht gemittelt oder summiert. Letzter Wert und Mehrdeutigkeit bleiben getrennt.
- Ein Record enthält Min/Max/Anzahl/NULL- und Coverage-Evidenz, aber keine Kopie
  sämtlicher Zwei-Sekunden-Werte. Kurzzeitige Fehler dürfen trotz bekanntem
  Minutenmittel keine erfundene lückenlose Linie erzeugen.
- Stunde/Tag/Woche zeichnen Mittelwerte als einfache Linien und Zustände als
  Stufen. Isolierte Werte haben kleine Marker; belegte Nachbarn werden verbunden.
  Echte Lücken bleiben unverbunden. Monat/Jahr/eigener Bereich behalten Bänder.

### Speicherung und Verlustgrenze

Kurze SQL-Fenster (`/api/history?minutes=15` beziehungsweise
`/api/house-history?minutes=15`) verwenden nach Cutover den neuen Antwortvertrag
`schema_version=3`. Legacyantworten bleiben Schema 1; Kalender bleibt Schema 2.
Schema-3-Samples haben zusätzlich `interval`: bei Legacyraw `null`, bei einem
Minutenprodukt `{from,to,complete,has_gap,break_fields}`. `timestamp` bezeichnet
hier ausdrücklich die Intervallmitte, `received_at` den Intervallabschluss,
`id` ist Minutenidentität und keine Raw-SQL-ID. Es wird keine Geräte-Einzelmessung
vorgetäuscht. Nur ganze abgeschlossene Minuten innerhalb des Fensters kommen
zurück; fehlende/abgeschnittene Minuten werden nicht aufgefüllt.

Eigene NULL-/Mehrdeutigkeitsbarrieren bleiben über `break_fields` erhalten,
auch wenn ein gültiger Mittelwert existiert. Nur validierte, vollständige,
gapfreie und direkt angrenzende Minutenintervalle können eine Minutenlinie
belegen. Tatsächliche schnelle Raw-/Livepunkte behalten die 10-s-Grenze.
Legacy-/Minuten- und SQL-/Liveübergänge bleiben ausdrücklich getrennt; kein
Archivwert erneuert Live-Frische. Nachträgliche Offline-/Lifecycle-Ereignisse
einschließlich vorausgehender Baseline dürfen auch immutable Captures sperren.

Additive unabhängige Tabellen `evse_minute_schema_versions`,
`evse_minute_sources` und `evse_minute_records`; explizites `--migrate-minutes`.
Bestehende Wallboxversionen 1/2 und HOUSE-Version 1 bleiben unverändert.
Quellkennung und persistierter Umschaltzeitpunkt trennen alte Rohdaten von neuen
Minutenprodukten. Vorhandene Rohdaten werden nicht in Minutenwerte umetikettiert.
Nach einmaligem Cutover ist ein Rückwechsel dieser Quelle auf Rawaufnahme nicht
unterstützt und wird vor Intake abgelehnt; vorhandene Captures dürfen neue
Rohzeilen nicht still verdecken. Rawkonfigurierte Kalenderworker dürfen dagegen
weiterhin Captures lesen. Topologierückbau wäre ein eigener Migrationsauftrag.

Ein eingefrorener Record erhält eine feste Identität und Prüfsumme. Ungewisser
Commit wird mit demselben Inhalt wiederholt, widersprüchliche Identitäten werden
nicht überschrieben. Minutenmodus quittiert MQTT **nach begrenzter RAM-Aufnahme**,
nicht erst nach dem Minutencommit. Crash oder Stromausfall können offene RAM-Daten
verlieren. Der bisherige Rawmodus behält seine Commit-vor-ACK-Semantik. Retained
ist kein Replay, weder Modus verspricht lückenlose Wiederherstellung.

### Aufbewahrung

`STORAGE_RETENTION_MINUTE_DAYS`, `STORAGE_RETENTION_HOUR_DAYS` und
`STORAGE_RETENTION_DAY_DAYS` sind getrennte Aufbewahrungsfristen in Tagen.
`0` bedeutet unbegrenzt und ist der Default; keine Löschung ohne aktive Frist.
Die Minutenfrist umfasst auch Legacy-Rohbeobachtungen und Empfangsereignisse.
Eine endliche gröbere Stufe darf nicht kürzer aufbewahren als ihre feinere Stufe.

Bereinigung ist ausschließlich auf eigene EVSE-Tabellen und die konfigurierte
Quelle begrenzt, in kleinen Transaktionen. Strompreise, Anbieter und fremde
Quellen werden nicht angefasst. Behaltene Elternaggregate dürfen nach dem
Entfernen ihrer Kinder nicht aus einer leeren Kindermenge neu berechnet werden.
Gelöschte Werte lassen sich durch spätere Verlängerung der Frist nicht zurückholen.

Bei zwei Quellen ergeben sich maximal 2.880 reguläre Minutenrecords pro Tag
statt ungefähr 86.400 Zwei-Sekunden-Messrecords; Ereignisse und Verdichtungen
kommen hinzu. Das ist keine Byte-/Festplattenplatzgarantie. Backups separat
planen. InnoDB gibt gelöschte Seiten normalerweise zur internen Wiederverwendung
frei; die physische Datei muss dadurch nicht kleiner werden. Kein automatisches
`OPTIMIZE TABLE`, kein Datenbankneustart oder Volumeaustausch.

<a id="integration-checklist"></a>

## Integrationsauftrag: Bedienung, Betrieb und Prüfung

**Historischer Prüfstand aus PR #73.** Für den fortgesetzten Gesamtauftrag
sind Umfang, offene Punkte, abschließende Prüfnachweise und Übergabe in
[`aufgaben-checkliste.md`](docs/aufgaben-checkliste.md) maßgeblich.

Ausgangspunkt `e83f9f6` bleibt über die Git-Historie wiederherstellbar. Ziel ist ein Gesamt-PR, kein Merge oder Deployment. Diese Liste hält den Auftrag auch bei einem Kontextwechsel fest. Ein Eintrag ist kein Testnachweis.

- Archiv nach Neustart/Neuerstellung: konfigurierte und tatsächliche DB-Netzmitgliedschaft und lesende Archivantwort prüfen. HTTP-Liveness nicht von MariaDB abhängig machen.
- Ein gemeinsamer Start-/Stoppeinstieg für getrennte Projektdienste; vorhandene Broker, MariaDB, Volumes, private Konfigurationen, Profile und einzelne Hardwareport-Besitzer erhalten.
- Übersicht: manuelle Bedienelemente sowie Moduswahl, tatsächliche Reglerausführung und Feedback fertigstellen. Keine Freigabe aus fehlenden Phasen-, Topologie-, Geräte- oder Installationswerten ableiten. Stop, unbekannte Ausgänge und Keine-Wiederholung erhalten.
- Settings vereinfachen: verständliche Gruppen, sichtbare Hilfe nur bei Hover über das eingekreiste i, zugängliche Beschreibung am Feld, echte Beispiele und unmittelbares Feedback. Speichern ist nicht Aktivieren.
- Professionelles responsives Design, mobile Diagramme, weniger Wiederholungen, vereinfachte Steuerung und neu gestaltete Diebstahlsicherung. Fehler, Frische und Grenzen sichtbar lassen.
- Eigener Diagnose-Tab vor Settings, keine doppelten Steuerpfade oder Diagnosewerte erfinden.
- Optimierungen nur nachvollziehbar und mit Regressionstests; keine Änderungen an Bestandsdaten. Abschließend alle Komponenten in Docker/CI prüfen, Web und GUI zweimal kontrollieren, tatsächliche Resultate und verbleibende Hardwarefragen dokumentieren.

#### Checks für den Gesamt-PR

`bin/stack.sh` löst die Komponenten-Workflows für Push und PR gemeinsam aus; für einen Gesamtprüfstand ohne Änderung am Einstieg ist `.github/full-suite.txt` der gemeinsame Auslöser. Dort den Prüfanlass benennen. Alle übrigen Änderungen behalten ihre eigenen Pfadfilter. Eine normale Änderung unter `docs/` löst nicht die gesamte Matrix aus. Erwartet werden Storage auf drei MariaDB-Versionen, Firmware mit Targetbuild ohne Upload, UART, vier native Reader-Builds sowie zwei vollständige Web-/GUI-Läufe auf getrennten Runnern. Das Web-E2E baut die ESP32-Kerne aus demselben Checkout wie den Gateway. Die separaten Stack-Jobs kommen hinzu.

Die beiden Web-Jobs behalten Docker-/SQL-/TLS-/PWA- und Browserprüfungen bei. Die PWA-Prüfung vergleicht die Bytes im installierten Shellcache mit den statischen Dateien aus dem Checkout. Zur Sichtprüfung beider Läufe dienen `weboverlay-browser-screenshots` und `weboverlay-browser-screenshots-pass-2`; Desktop/Mobil, Feldhilfe, Diagnose und Offlineansicht müssen tatsächlich erzeugt werden. Ein Teilarchiv aus einem fehlgeschlagenen Job ist kein bestandener Test.

| Job | Historische erfolgreiche Jobdauer (Min:Sek) / GitHub-Run | Limit jetzt (Minuten) |
| --- | --- | ---: |
| Web (je Lauf) | 16:19 / `41135320070`; 17:28 / `41134227758` | 35 (vorher 25) |
| Reader (je Job) | 3:07–3:48 / `41135320145` | 15 |
| Storage (je Job) | 1:11–1:12 / `40940945815` | 15 |
| UART | 0:18 / `41135320067` | 15 |
| Firmware | 1:14 / `41135320025` | 25 |

Die historischen Zeiten sind Stichproben aus `started_at` bis `completed_at`, keine Vorhersage für den neuen Code. Ergebnisse und Sichtprüfung des aktuellen PR erst nach tatsächlichen Läufen eintragen.

#### Tatsächlich geprüft: isolierte lokale Docker-Gäste, 26.11.2026

| Bereich | Beobachtung am Arbeitsstand |
| --- | --- |
| Start/Stop und Archiv | Beide Stack-Skripte im systemd-Gast mit Docker 29.1.3 und Compose 2.40.3 erfolgreich. Beim Kaltstart wurde genau der verlorene, vorher freigegebene Web-Netzanschluss wiederhergestellt. Separater SQL-Test: synthetischer 1729-W-Wert nach Netzreparatur und Stop/Start weiterhin lesbar; externe DB und Broker liefen weiter. |
| Bedienung und Regelung | Je 10 Reader-Suiten plus Sanitizer-Kern auf AMD64 Bookworm und Trixie; echter HTTP→PHP→MQTT→Reader→PTY-Pfad. Trotz langsamer ungültiger Geräteantwort blieb Stop möglich. Kein Start bei Anschlussverlust, bereits laufender Ladung oder zu kleinem Budget im letzten Read. |
| Storage, UART, Firmware | Je 181 Storage-Tests mit drei MariaDB-Versionen; 48 UART-Fälle; native und simulierte Firmwaretests, Xtensa-Build, vier Firmwareartefakte und Flash-CLI ohne Upload. HTTP→Gateway→PTY→native ESP32-Kerne bestanden. |
| Web und Darstellung | Zwei separate Docker-Gäste für die GUI. Im ersten fiel ein vorzeitig aufgerufener Integrationstest ohne Webserver auf. Nach Trennung der Testphasen: kompletter zweiter Webablauf mit 17/17 Schritten, 207 JS-Tests, elf integrierten Chromium-Suiten sowie SQL/HOUSE und TLS/PWA. Desktop-/Mobilbilder für Bedienung, Kurven, Feldhilfen, Diagnose und Offlineansicht angesehen. |

Das sind keine GitHub-Actions-Läufe, keine native ARM64-Prüfung und keine Pi-/Elektro-/Mechanikabnahme. Der erfolgreiche TLS-Test im Browsernetz beweist nicht die HTTPS-Portveröffentlichung am Host: Der gesonderte Docker-29.1.3-Test zeigte beim nur intern vernetzten optionalen Proxy eine fehlende Veröffentlichung; siehe `SETUP.md#stack`. Die Ursache des ursprünglichen Pi-Neustarts ist unbekannt. Produktive Phasenzahl und Zählereinschluss bleiben Betreiberangaben, keine aus der UI geschätzten Werte.

<a id="optimierungspruefung"></a>

## Prüfung der häufig ausgeführten Pfade

Geprüfter Produktstand: `20e4e6d`. Zwei getrennte Quellprüfungen für Reader/
Storage sowie Gateway/Firmware/Infrastruktur; unten die am Code nachgeprüften
Ergebnisse. Die Prüfung misst **keine** Laufzeit auf dem Pi.

| Bereich | Befund und Entscheidung | Prüfstelle |
|---|---|---|
| Website | Ein vollständiger DOM-Such-/Formatierungsdurchlauf für Wallboxwerte ist auf der Diagrammseite nicht nötig. Statische Routenmerkmale beim Anlegen des Renderers erfassen. Warnungen, Frischeablauf und Chart-Takt bleiben aktiv. | `static/app.js:createRenderer` und `tests/frontend.test.cjs` im Weboverlay: 100 Ticks bis Live→Stale, 227→0 **unnötige** DOM-Suchen in dieser Folge, weiterhin 101 Chart-Ticks. Kein CPU-Benchmark. |
| Reader | Der zusätzliche Gerätecap-Read läuft nur mit ausreichender Zeit bis zum nächsten Poll und ohne wartenden manuellen Auftrag. Ein zweiter Thread am Port würde diese Eigentumsregel brechen. Nicht verlagert. | `rasppi/wallbox/src/main.cpp`, Zweig `plan_ready` mit `timeout <= next_poll` im Vergleich der Zeitpunkte. |
| Regler | Berechnung und erneute Freigabe vor tatsächlichem Schreiben haben verschiedene Aufgaben. Der letzte Check kann veraltete Quellen oder eine inzwischen wartende manuelle Aktion sehen. Nicht zusammengelegt. | `Engine::step/accepts/complete` und Aufrufe im Readerowner. |
| Storage | SQL findet nicht im MQTT-Callback statt. Im Rawmodus folgt das ACK erst auf bestätigtes Schreiben/Duplikat; im Minutenmodus kann die Aufnahme in den flüchtigen Akkumulator genügen. Das sind **verschiedene** Verträge. Weder ACK vorziehen noch Batching als gleichwertig einführen. | `rasppi/storage/storage/__main__.py` (`recorder.write` bzw. `db.write` vor `subscriber.ack`), `minutes.py:write/flush`, `database.py:write`. |
| Datenbank | Formprüfung bei Verbindungsaufbau und begrenzte Materialisierung sind nicht Teil jedes Web-Livepolls. Kein belastbarer Befund für zusätzliche Indizes, andere Transaktionsgrenzen oder Aggregatumbau. | `rasppi/storage/storage/database.py:verify/verify_shape`, `history.py` und `house_rollup.py`; Archive bleiben lesend. |
| UART und ESP32 | Gateway-Leases schützen die Zulassung, Firmwarecache frühere Aufträge. Reconnect, Ablauf und wiederholte IDs benötigen getrennte Prüfungen. Die zwei festen 8er-Arrays der Firmware sind keine unbeschränkt wachsende Historie. Kein Entfernen einer Prüfung zur vermeintlichen Einsparung. | `rasppi/src/uart_gateway.py` (HELLO/STATUS, Leases und Management), `esp32/include/gateway.h`, `esp32/src/gateway.cpp`. |
| Infrastruktur | Zwei unabhängige Webrunner prüfen bewusst denselben Checkout. Die nativen Sanitizer-/Firmwaretests und der Targetcompile beantworten unterschiedliche Fragen. Der Stack-Witness und Docker-Readback vergleichen Soll- und Istzustand; keiner ersetzt den anderen. Nicht dedupliziert. | `.github/workflows/weboverlay-docker.yml`, `esp32/Dockerfile`, `bin/archive-link.sh`. |

Die Ausschlussentscheidungen sind statische Befunde, keine neuen
Leistungsbenchmarks oder Komponententestläufe. Die vollständige Docker-Matrix
und die unabhängige Paketabnahme bleiben eigene Prüfschritte.

#### PHP-Laufzeitpfade (Quellprüfung auf `56594ed` und nachgeprüfte Änderungen)

Alle 29 Dateien in `rasppi/weboverlay/php/` sowie Router, PHP-Healthcheck und
Provisionierungsprogramm wurden in drei getrennten Bereichen gelesen. Der
Abgleich ergab:

- **Seiten, Assets und Healthcheck:** Apache leitet auch diese Anfragen an
  `public/index.php`. Sie benötigten keine Composer-Klasse, luden vorher aber
  alle den Autoloader. Jetzt wird er nur für API-Pfade geladen.
  `tests/router-bootstrap.php` prüft pro frischem PHP-Prozess die tatsächlichen
  Includes, unveränderte Antwortbytes und Status. Vorher scheiterte die
  Healthcheck-Probe mit `composer=1`; danach drei Nicht-API-Routen mit 0,
  echter Plan-Endpunkt mit 1. Separater lokaler PHP-HTTP-Test prüfte auch
  Header, Service-Worker-Scope und Redirect. Keine Behauptung über Pi-Latenz.
- **Live-Daten:** `Config`, `MqttTransport`, `SharedState`, `StateStore`,
  `StrictJson`, die Smartmeter-Konfiguration, Client, Cache und beide Worker
  trennen Erfassung, gemeinsamen Zustand und Anzeige. Ein HTTP-Read im
  `SmartmeterCache::snapshot` schreibt tatsächlich. Ein Entfernen würde die
  **zwischen Lesern beobachtete Uhrzeit** vergessen, nicht bloß einen
  redundanten Heartbeat sparen. Zwei Snapshots nach dem letzten Worker-Takt
  mit einer dazwischen rückläufigen Uhr: unveränderte Implementierung meldet
  `clock_error`; eine nur im Test überlagerte Kopie ohne Zurückschreiben
  verfehlte genau diese neue Assertion. Heartbeat und Messzeit bleiben getrennt.
- **SQL:** `History{Config,Range,Store,Archive}`, `HouseHistory{Config,Store,Archive}`
  und `MinuteHistory`. Ungültige Abfragen enden vor Datenbankzugriff mit 400;
  gültige Minutenfenster und Kalender haben unterschiedliche Quellen und Grenzen.
  Keine wiederholten Jahresscans von Rawzeilen einführen. Read-only-Snapshot,
  Seiten-/Bytebudgets, Clock-, Cutover- und Coverageprüfungen bleiben erhalten.
- **Bedienung / Settings:** `Charging{Settings,SettingsHttp,ModeStore,ModeHttp}`,
  `{Control,Esp32}{Http,MqttTransport}`, `EnvSettings{Catalog,Http,Store}` und
  `docker/provision-settings.php`. Ähnliche Session- und RPC-Prüfungen haben
  unterschiedliche Cookie-Pfade, Schemas und Fehlergrenzen. Den häufigen
  **lesenden** Planabruf nicht mit Aktivierung oder Operator-Provisionierung
  gleichsetzen. Keine Zusammenlegung von CSRF-Zuständen, Revisionen, Locks,
  Guards oder Wiederholung eines Auftrags nach ungewissem Publish.

<a id="abschlusspruefung"></a>

## G4 – unabhängige Gesamtprüfung

**Ergebnis: G4 bestanden** auf `fc9c6bd` (Produktstand `1314cf2`). Die 26
vorausgehenden Haken bis G3 sind nicht als Beweis behandelt: Anforderungen
wurden aus dem wortgetreuen Auftrag in `docs/aufgaben-checkliste.md` neu
abgeleitet und gegen Quellcode, Betriebsanleitung, Tests,
Jobdaten und geöffnete GUI-Originale geprüft. Vor Erstellung dieser Abnahme wichen die getrackten Dateien gegenüber
`1314cf2` nur in `CHANGELOG.md` und `docs/aufgaben-checkliste.md` ab; diese
Abnahmedatei ist die zusätzliche Dokumentationsänderung. Gegen `397e697` ist im
Produkt-/Stack-/Installationscode kein Unterschied;
die einzige spätere Codeänderung betrifft die Browser-Testfixture, nicht das
Produkt oder die Kaltstartfixture.

### Anforderungsmatrix

| Auftrag / erwartetes Ergebnis | Prüfung am tatsächlichen Stand und Beleg | Urteil |
|---|---|---|
| Wortgetreuer Auftrag, alle 26 Vorhaken und Freigabe-/Abnahmezusätze | `docs/aufgaben-checkliste.md` (Originalprompt und P01–G3); Produkt- und Teststand separat verglichen. Kein altes Prüferurteil als Sachbeleg verwendet. | Erfüllt; G4 neu geprüft |
| P01; A1–A4: Wiederherstellbarkeit, Archivstart/-kurven, gemeinsamer Start/Stop, Build und vorhandener `.env`-Plan | `SETUP.md` Abschnitte „Gemeinsamer Start/Stop“ und „Reiner Build“; getrennte Prepare-/Verify-Belege zu `tests/stack/kvm-cold-boot.sh`; Stack-Workflow [CI-Lauf 46567909430](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46567909430); der geprüfte Artefaktnachweis. Zwei gerichtete SQL-Kurven vor/nach echtem Gast-Kaltstart, neue Boot-ID und dieselben Web-/DB-IDs. Isolierter Stack mit getrennten Compose-Projekten/IDs; vorbereiteter Ein-Datei-Plan. | Erfüllt, hardwarefrei belegt |
| B1–B4: vollständige Steuerung, Modi und Regler, Schloss | `rasppi/weboverlay/static/wallbox-control.js`, `charging-mode.js`; `SETUP.md` Abschnitt 3 und `docs/wallbox/`; Browser-/PTY-Nachweis in [CI-Lauf 46567909457](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46567909457), Readerlauf [CI-Lauf 46567909396](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46567909396); gezielter Chromiumlauf auf 320/1440 px. Lesen/Entwurf sendet nicht; bewusste Auswahl und manuelle Aufträge laufen über Reader/PTY. Ablehnung bleibt Ablehnung, unbekannter Ausgang wird nicht wiederholt; ACK ist keine Ladebestätigung. Stop braucht frische Bedienverbindung, nicht Installationsmaximum/Modus/ESP32. Schloss rät kein Ziel bei unbekanntem Istzustand. | Erfüllt innerhalb der simulierten/isolierten Nachweise |
| C1–C5: Settings-Gruppen, Hilfe/Beispiele, Validierung, `.env`-Felder und Schieberegler | `rasppi/weboverlay/static/settings.html`, Settings-JS/CSS, `SETUP.md#settings-feldmatrix`; Settings- und Stacktests in [CI-Lauf 46567909457](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46567909457) und [CI-Lauf 46567909430](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46567909430). Belege zu Profilen, Profil-GET, ENV-Speichern/Readback und effektivem Compose-Modell; Theme- und Layoutlogs. Geöffnete Pass-1/Pass-2-Originale zeigen Einstellungen auch in Fehler-/Touchzuständen. | Erfüllt; synthetische Werte, keine privaten `.env` gelesen |
| D1–D3: Zeiträume/Diagramme mobil, Diagnose exklusiv, entfernte Texte/Alter | `diagrams.html`, `diagnostics.html`, `gui-evidence-browser.cjs`; beide 16-Zellen-Matrizen und Originale; Layout-/Theme-Browsertest. Prüfung umfasst sichtbare Laufzeittexte, Leer-/Fehlerzustände und gefülltes Archiv; Frischelogik bleibt intern. | Erfüllt |
| E1–E3: Redesign, Animation/Reduced Motion, Desktop/Mobil und Hell/Dunkel | Beide unabhängigen GUI-Durchgänge tatsächlich in Chromium erzeugt, Bögen geprüft und Originale geöffnet: Pass 1 und Pass 2 der Vier-Seiten-Matrix. Beide 16 Zellen; Bewegung, Fokus, Reload, Fehler/Offline und Touch geprüft. Browserprüfungen für Layout und Theme: sechs Breiten und 37 Themefälle. | Erfüllt; synthetische Browserdaten |
| F1–F3: Optimierung ohne Abschwächung; Reader/Storage, UART/Firmware/CI | Quellreviews und `documentation.md#optimierungspruefung`; vollständige sechs Workflows in [der Aufgabencheckliste](docs/aufgaben-checkliste.md): 13/13 Jobs erfolgreich. Der geprüfte Artefaktnachweis bindet beide GUI-Pässe an `1314cf2`. Testfixture-Änderung ist nur Beobachtung eines Klons der Originalantwort; kein zweiter Request und keine Produktänderung. | Erfüllt; kein Geräte-/Flashtest |
| G1–G3: integrierte Testmatrix und zwei voneinander unabhängige GUI-Abnahmen | Obige CI-/Kaltstartbelege und beide getrennten Originalbildsätze; zusätzlich Modus-, Layout- und Theme-Browserläufe. | Erfüllt |
| Ursprüngliche Wünsche zu selbständiger Arbeit, Subagenten und genau einem Review-PR | Auftrag erlaubt Subagenten, verlangt aber kein fixes Minimum; die unabhängigen GUI-/Paketprüfungen liegen als getrennte Belege vor. G5 ist ausdrücklich erst nach G4 fällig. | G4-konform; PR jetzt nicht erstellt |

### Gezielt geprüfte G4-Risikopunkte

- **Kurze Meldungen und Links:** `charging-mode.js` hält Readerstatus und
  Modus-/Profilrückmeldung getrennt. „Automatik nicht eingerichtet.“ und
  „Regelplan nicht abrufbar.“ sind kurze Readertexte; Profil-GET zeigt
  „Regelprofile deaktiviert.“ bzw. „Derzeit nicht verfügbar.“. Tests prüfen
  beide Settings-Ziele (`#env-heading` / `#charging-heading`) und 320/1440 px;
  siehe `charging-mode-browser.cjs`, `gui-evidence-browser.cjs` und
  den gezielten Moduslauf. Sichtprüfung am Mobil-Original bestätigt knappe Meldungen.
- **Abweisung/Ungewissheit:** unvollständiges Profil erzeugt keinen
  Aktivierungs-POST; HTTP-Ablehnung und Konflikt werden nicht als Erfolg
  dargestellt. Timeout, unlesbare/zu große/ungültige Antwort und verlorene
  Verbindung bleiben „unbekannt“, mit keiner automatischen Wiederholung.
  Der manuelle WriteCore prüft exakte Protokollantworten und unterscheidet
  Vorbereitung, Write, Ablehnung und fehlende Bestätigung.
- **Readback:** Der UI-Status „angefordert“ wird nicht „aktiv“ gleichgesetzt.
  Die Mode-E2E-Prüfung liest den tatsächlichen Readerzustand über MQTT/PHP und
  vergleicht die PTY-Frames; bloßes HTTP-ACK genügt nicht. Bei unbekanntem
  Write-Ausgang folgt kein Retry. Die geänderte Testfixture beobachtet nur
  einmal einen Klon der echten POST-Antwort; Produktantwort und Request bleiben
  unberührt.
- **Settings/Regler/Archiv/Neustart:** Einstellungen speichern Entwürfe,
  Aktivierung benötigt bewusste Moduswahl und aktuelle Guards; Limits werden
  vor Start/Stromvorgabe frisch geprüft. Live-, Wallbox- und Hausarchive bleiben
  getrennt; Lücken/NULL/Offline werden nicht als Messwerte ergänzt. Kaltstart
  belegt wiederkehrende historische Daten und gerenderte Kurven, nicht die
  Ursache eines realen Pi-Neustarts.

### Grenzen und Übergabe

Keine echte Wallbox, RFID-/Servo-Hardware, ESP32, Pi oder Produktionsdienste
verwendet; kein Firmwareflash, Deployment oder Host-Projekttest. Die Ergebnisse
sind Software-, KVM- und synthetische Browserabnahmen, keine elektrische,
mechanische oder Betreiberabnahme. Die Installationstopologie und reale
Schreibfreigabe bleiben Betreiberaufgaben. Dokumentationshistorie enthält
ältere, zeitgebundene Einträge; aktuelle Betriebsgrenzen in `SETUP.md`
und Verträgen sind maßgeblich.

G4 war die unabhängige Prüfung vor der Übergabe. Anschließend wurde
[G5](docs/aufgaben-checkliste.md) abgeschlossen und
[PR #75](https://github.com/MarioL-Tech/EVSE-Control/pull/75) als `2d7bdea`
in `main` integriert. Offene Abnahmen stehen in der [Roadmap](ROADMAP.md).
