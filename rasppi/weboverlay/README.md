# Weboverlay: Anzeige, Bedienung und Konfiguration

Die [Übersicht](../../README.md#bedienoberfläche) zeigt Messwerte und bietet
Handbedienung sowie die Auswahl Manuell, PV-Regelung und Benutzerdefiniert.
**Speichern ist keine Aktivierung.** Eine bewusste Moduswahl fordert die
Aktivierung beim Reader an. Der optionale [Hintergrundregler](../../documentation.md#automation-contract)
kann danach unabhängig vom Browser Wallboxbefehle ausführen.
Die [Vorschau](../../SETUP.md#ladeprofil-ohne-steuerung-ausprobieren) dagegen
rechnet nur im Browser. Sie fordert weder eine Aktivierung noch einen
Schreibauftrag an und ersetzt nicht den auf der Übersicht angezeigten
letzten Reader-Stand.

Der Slider bearbeitet einen Entwurf. Start und Übernehmen benötigen den
manuellen Modus sowie gültige Geräte- und Installationsgrenzen. Stop bleibt
bei frischer Bedienverbindung unabhängig von Modus und Stromgrenzen möglich.
Der Schlossknopf in der Handbedienung setzt über das [UART-Gateway](../README.uart.md)
ein Servoziel, keine mechanisch nachgewiesene Verriegelung. Alte Links auf
`/wallbox` leiten zur Übersicht weiter.

Übersicht, Diagramme, Diagnose und Settings teilen sich die Navigation,
mobil am unteren Bildschirmrand. Phasenspannungen sind auch live durchgezogen.
Diagnosecodes haben
ganzzahlige Achsen; bekannte, nicht gemischte letzte Intervallbeobachtungen bilden
Stufenlinien, auch wenn frühere Einzelbeobachtungen desselben Intervalls fehlen.
Das ist kein Nachweis dauerhafter Zustandsbelegung. Gemischte/unbekannte
Archivzustände und teilweise Erfassung bleiben separat markiert,
ohne daraus konstante Zustände zu erfinden. Ein belegter Vorgänger darf eine
Kurve am linken Fensterrand optisch anschneiden, echte Lücken/SQL-Live-Wechsel
bleiben erhalten. Manuelle Start-/Stop-/Stromvorgaben sind separat über einen
begrenzten [MQTT-Befehlsweg](../../docs/mqtt-protocol.md) angebunden.
Die [Softwareabnahme](../../docs/aufgaben-checkliste.md) ist keine Freigabe
für reale Schreibtests.
Das Haus-Netzleistungsdiagramm steht direkt unter der gemeinsamen Zeitraumwahl
und vor den Wallboxkurven, ohne Änderung an der unabhängigen Datenerfassung.

Eigenständiger Docker-Dienst, **PHP-Migration implementiert und Docker-getestet**:
ein PHP-CLI-MQTT-Subscriber → privater atomarer Snapshot → PHP 8.4/Apache →
deutsche Browseranzeige. Zusätzlich optional: eigener PHP-CLI-HTTP-Worker für
die Haus-Netzleistung. Zusätzlich opt-in: PHP/PDO liest die gespeicherte Wallbox-
Historie aus der bestehenden MariaDB, ohne Writer-/Migrationsfunktion.
Keine seriellen Ports. Telemetrie-Subscriber und SQL bleiben lesend;
der separate Control-Endpunkt veröffentlicht ausschließlich validierte manuelle
Befehle an den vorhandenen Reader als einzigen RS485-Besitzer.
Bestehender Broker im Netzwerk `evse-mqtt` bleibt unverändert.

**Installierbare PWA:** Separat ergänzt sind Manifest, App-Icons, HTTPS-Installation
und eine statische Offline-Shell. Optionaler Caddy-Container im vorhandenen
Compose-Profil `https`, eigene lokale CA, zunächst ohne Domain; der Name bleibt
für spätere Domainanbindung konfigurierbar. Keine zusätzlichen Betriebsdateien.
Die [Abnahme auf echten Endgeräten](../../ROADMAP.md) steht aus.
Einrichtung/CA-Vertrauen ausschließlich im
[Installationsguide](../../SETUP.md#installierbare-handy-webapp-lokales-https-und-pwa).
Nur öffentliche Root-CA zum Handy übertragen, niemals private CA-Schlüssel.
HTTP bleibt kompatibel erreichbar; PWA nur über vertrauenswürdiges HTTPS,
keine automatische Internetfreigabe, keine API-/Messwertcaches/Offlinebefehle.

**Darstellung und Settings:** Der Themeschalter sitzt am Desktop im Fuß der
Seitenleiste, mobil im Kopf. Unter `/einstellungen` setzt „Systemdarstellung
verwenden“ die lokale Auswahl zurück. Die Dienstkonfigurationen sind einzeln
aufklappbar. RFID-Aktionen sind von der Bearbeitung der Dienstdateien getrennt.
[Profile und Aktivierung](../../documentation.md#charging-profiles).

Der Editor ändert echte `.env`-Dateien
atomar und revisioniert, keine Browserkopie. Secretwerte bleiben verborgen,
Mountpfade/Profile vorerst schreibgeschützt. **Admin-Login ausdrücklich erst nach
neuer Freigabe**, aktuell nicht implementiert. Separat ausdrücklich autorisiert:
Editor ohne Anmeldung im vertrauenswürdigen LAN. Jeder erreichbare Client kann
nach Einrichtung schreiben, CSRF ist kein Login. Dedizierter Config-only-Mount,
Operator-Einrichtung mit privaten Backups/Links, keine Projekt-/Secret-RW-Mounts.
SQL und Messdaten-APIs bleiben lesend. Settingskarten nutzen die ganze verfügbare Breite.
Speichern ändert keine laufende Containerumgebung und startet nichts neu;
kein Docker-Socket. Einrichtungsgrenze und Tests im
[Installationsguide](../../SETUP.md#settings-echte-env-dateibearbeitung-ohne-anmeldung-im-vertrauenswürdigen-lan).
Die Voreinstellung „System“ folgt der
Browser-/OS-Präferenz; Hell/Dunkel überschreibt sie und wird unter `evse-theme-v1`
gespeichert. System entfernt den Schlüssel. Nur ein Darstellungswert, keine
Messwerte oder Credentials; `evse-display-v1` bleibt unabhängig. Bei blockiertem
Speicher gilt die Auswahl nur für die aktuelle Seite; bei Pageshow bleibt eine
nicht speicherbare Wahl erhalten. Gespeicherte Wahl wird bei Pageshow/Storage-
Ereignissen neu geladen. Ohne JS bleiben Schalter/Reset deaktiviert, Systemfarben wirken
weiter. Selbst gehostetes `theme.js` vor CSS, keine CSP-Ausnahme oder API-Steuerung.

Die dokumentierten Prüfergebnisse stehen in der [technischen Dokumentation](../../documentation.md#abschlusspruefung).

## Start auf dem Pi

Aus dem Repository-Verzeichnis, bei laufendem Reader und vorhandenem Broker:

```bash
cd rasppi/weboverlay
docker compose up -d --build
```

Auf deinem Rechner mit dem **bereits verwendeten SSH-Ziel**:

```bash
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:8080:127.0.0.1:8080 'BENUTZER@PI-ADRESSE'
```

`BENUTZER@PI-ADRESSE` durch dein vorhandenes SSH-Ziel oder deinen SSH-Alias ersetzen;
dieses tatsächliche Ziel nur lokal aufbewahren, nicht im Repository.
Browser: **http://127.0.0.1:8080**. SSH-Tunnel offen halten. Hostport ist nur an
Pi-Localhost gebunden, sofern nichts anderes konfiguriert ist. Für ausdrücklich
gewünschten direkten LAN-Zugriff nur `WEB_BIND_ADDRESS` in der bestehenden `.env`
auf die Pi-LAN-IPv4-Adresse setzen und den bisherigen Compose-Aufruf wiederholen.
Keine zusätzliche LAN-Datei/Dateilisten-Skripte, kein Neubau/Migration nötig.
Konkrete Schritte und Sicherheitsgrenzen stehen ausschließlich im
[Installationsguide](../../SETUP.md#direkter-zugriff-im-vertrauenswürdigen-lan).
Keine automatische Firewall-/SSH-/WG-/Routeränderung oder öffentliche Freigabe.

Alle Schritte zu Konfiguration, Passwortdatei, Portkonflikten, Diagnose und Tests:
[zentraler Installationsguide](../../SETUP.md#9-lesendes-weboverlay).

## Übersicht und eigene Diagrammseite

**Übersicht `/`:** kompakte Karten für Leistung, Fahrzeug, Sessionenergie und
Wallbox-Limit; darunter Phasen und Haus-Netzleistung nebeneinander (mobil
untereinander). Repetitive Hinweise gekürzt, Infokarte „Leistungsrahmen“ entfernt;
„Unter Sollstrom“ bleibt unter „Diagnose“ erhalten. Technische Rohwerte
ebenfalls dort. Datenstatus, Messzeit, Frische und aktive
Fehlerwarnungen bleiben außerhalb der einklappbaren Bereiche sichtbar.

**Netzleistung Haus:** eigener, von Wallbox/MQTT unabhängiger Bereich auf der
Übersicht mit Bezug (+)/Einspeisung (−) und Status. Die Abrufzeit dient der
Frischeprüfung; ein Abrufalter wird nicht angezeigt.
Wert 7 wird aus W nach kW umgerechnet. Die 16 Wallbox-Präferenzen blenden ihn
nicht aus. Auf der Diagrammseite gibt es einen eigenen signierten Haus-Liveverlauf
im Browser-RAM (maximal 15 Minuten/1200 Abrufe). Ohne zusätzliche Aktivierung
keine MariaDB-Speicherung und keine erfundene Kalenderkurve. Der vorhandene
Storagecontainer kann dieselbe private Quelle direkt abfragen und archivieren;
keine zusätzlichen Hauscontainer oder MQTT-Topics. Website bleibt SELECT-only.
`/api/house-history` ist unabhängig
vom Wallboxschema, Default `WEB_HOUSE_HISTORY_ENABLED=0`. Einrichtung ausschließlich
im [Installationsguide](../../SETUP.md#haus-netzleistung-dauerhaft-aufzeichnen-separates-house-schema).
Freigabehead und Docker-Prüfnachweise der vereinfachten Integration: PR #55.
Pi-Abnahme offen. Bestehende Live-/History-APIs und Diagramme bleiben erhalten.
HTTP-Abrufzeit ist weiterhin keine Gerätemesszeit.

**Diagramme `/diagramme`:** Haus-Netzleistung und vier elektrische
Wallboxverläufe mit gemeinsamer Zeitraumwahl.

**Diagnose `/diagnose`:** Datenstatus, Zeitstempel, Rohwerte, Phasenmessung,
separate lesende Stromlimitprüfung und
Zustandsverläufe. Keine Bedienbefehle. Die Messdatentabelle wird nicht
zusätzlich auf der Diagrammseite angezeigt.

Die 16 Wallbox-Präferenzen betreffen nur die Kurvenauswahl, nicht die
Übersichtswerte. Auch ohne ausgewählte Kurve bleibt die Karte zum erneuten
Einschalten erreichbar. Auswahl und Zeitfenster werden lokal im Browser
gespeichert; „Alle Kurven anzeigen“ setzt die Kurvenauswahl zurück.
Bei blockiertem Browserspeicher gilt
die Auswahl nur für die geöffnete Seite; Credentials werden nie gespeichert.

SVG-Diagramme zeigen Leistung (kW), Phasenströme/Limit (A), Spannungen (V),
Sessionenergie (kWh) sowie getrennte Stufenverläufe für Anschluss/Laden und
Diagnosecodes/Rohwerte. Phasenkurven behalten beim Ausblenden ihre Farbe.
Live-Zeitfenster: **1, 5 oder 15 Minuten**. Einzelmessungen bleiben erkennbar;
dichte Marker werden ausgedünnt, ohne Messlücken künstlich zu verbinden.

**Default ohne SQL:** maximal 15 Minuten/1200 Messzeitpunkte im RAM dieses
Browser-Tabs, nur seit Öffnen der **Diagrammseite** beobachtet. Neuladen oder
Seitenwechsel leert den Verlauf, auch Rückkehr über den Browser-Seitencache.
**Mit optionalem SQL-Verlauf:** nach dem Leeren wird das gespeicherte letzte
15-Minuten-Fenster nachgeladen. Anzeigeauswahl und Live-MQTT bleiben unverändert.
Zusätzliches Kalenderarchiv bietet Stunde,
Tag, ISO-Woche, Monat, Jahr und eigenen Zeitraum bis ein Jahr. Es benötigt das
optionale additive Speicherschema 2 und dessen getrennten Verdichtungsworker.
Periodentasten und ein passender Datum-/Stunden-/Wochen-/Monats-/Jahreswähler
ersetzen das sichtbare Modusmenü. Eine kompakte Statuszeile statt Verlaufskarte
unterscheidet lokale, geladene, unvollständige und nicht verfügbare Historie.
Stunde bis Jahr zeigen verbundene belegte Mittelwert-/Lastlinien; Monat einen
lokalen Tagesmittelwert, Jahr ISO-Wochenmittel mit gekürzten Randwochen.
Einzelne NULL-Beobachtungen löschen einen bekannten numerischen Mittelwert nicht;
vollständig unbekannte/fehlende Intervalle bleiben Lücken. Das ist
Aggregatinterpolation, kein Nachweis durchgehender Rohmessung. Min/Max-Bänder
bleiben im benutzerdefinierten Zeitraum, Zustände werden nicht gemittelt.
Pfade werden je Serie gebündelt, geschlossene Diagnosegruppen nicht vorab
gezeichnet; keine Linien über vollständig fehlende Intervalle. SVG-Koordinaten passen sich der
tatsächlichen Breite an, damit Achsentexte am Handy nicht mitkomprimiert werden.
Die Übersicht sammelt/lädt keinen verdeckten Diagrammverlauf.
Wiederholte API-Polls zählen nicht als neue Messungen; bei gleicher Sekunden-
Zeitmarke bleibt der letzte beobachtete Wert. Fehler, Offline und unbekannte
Werte sind Lücken, nicht Nullwerte; Pausen über 10 s bleiben unverbunden.
Historische Kurven bleiben bei Ausfall sichtbar, während Live-Werte ausgeblendet
werden. Mit SQL können archivierte Zwischenwerte konservativ nachgeladen werden;
bekannte Unterbrechungen werden dabei nicht zu durchgehenden Linien umgedeutet.
Sessionenergie kann bei neuer Session zurückgesetzt werden, kein Gesamtsummenzähler.

## Optionale SQL-Historie

Default deaktiviert; nur `compose.yaml` benötigt weiterhin keinen DB-Zugang.
`compose.history.yaml` ergänzt das vorhandene externe `evse-data` und eine eigene
readonly Passwortdatei für den Website-Leseaccount. Kein neuer DB-Server/Hostport,
keine Schema-/Grantänderung und kein automatischer Writer-Fallback. Der
Projektinhaber hat vorübergehend `smart` ausdrücklich auch für diese SELECT-
Anbindung freigegeben: eigene Passwortkopie, unveränderte zusätzliche Accountrechte
als bekanntes Risiko; ein funktionierender SELECT-only-Account bleibt empfohlen.
PDO/mysqlnd wird ausschließlich im Docker-Build installiert, keine neue
Composer-Abhängigkeit. Apache/MQTT-/Haus-Smartmeter-Worker bleiben genau die
vorhandenen drei Prozesse; SQL wird begrenzt durch HTTP bedient.

`GET /api/history?minutes=15`: maximal 1.200 Samples/1 MiB, exakte Quelle,
versionierter Read-only-Vertrag und konservative Ereignis-/Fehlerlücken. Initialer
Abruf, sichtbare Aktualisierung nach 60 s; Live-Zeitfenster weiterhin 1/5/15 Minuten.
Deaktiviert/DB-Ausfall verändert weder Live-Status noch bereits vorhandene Kurven.
Die alternative Kalenderabfrage `period`/`date`/`tz` liest nur materialisierte
Minuten-/Stundendaten, nie Millionen Rohzeilen je Jahresansicht. Eigenständiger
Browserstore: maximal 512 Intervalle/2 MiB, Europe/Vienna mit echten Sommerzeit-
und Kalendergrenzen, Jetzt/Vor/Zurück und adaptive native Datumseingabe. Größere
Intervalle zeigen Messwertmittel/Min–Max beziehungsweise letzten Sessionzähler,
keine errechnete Jahresverbrauchsenergie. Rohpuffer und Live-Frische bleiben getrennt.
Ein Jahr ist keine Löschfrist. Für Kalenderansichten sind zusätzliche SELECT-Rechte
auf eigene Summary-/Work-/Statustabellen nötig; kein Schema-/Schreibzugriff der Website.
Schema, Grenzen und Lifecycle: [Historien-API](../../documentation.md#history-api).
Konfiguration nur im [Installationsguide](../../SETUP.md#sql-verlauf-optional-einrichten).

Kalender-CI 40678971209 für c83b1cc erfolgreich: 132 PHP-Rohhistorien-, 59 neue
PHP-Kalenderfälle, 93 JS-Tests, 18 bestehende plus 14 neue isolierte SQL-/HTTP-
Szenarien und alle sechs Chromium-Suiten. Volljahresfall: 8.784 SQL-Stundensummaries
ergeben 366 lokale Tagesintervalle und 15.811.200 künstliche Sample-Counter;
beobachtete Lesezeit 1.278 ms auf amd64, keine Pi-/ARM-Zusage. Simuliertes mobiles
Jahresdiagramm und Desktop-Roharchiv visuell geprüft. Produktivmigration offen.

**Reader-Status:** `smartReader`-Anmeldung über Socket und Docker-TCP mit 1045
abgewiesen. Keine Passwortversuche/Resets oder automatischer Writer-Fallback;
Einrichter muss den Lesezugang klären. Die danach autorisierte Zwischenlösung
verwendet lokal `HISTORY_DB_USERNAME=smart`, ohne Rechteänderung. Implementierung/
isolierte Tests sind weiterhin kein Pi-Deploymentnachweis dieser neuen Funktion.

## Datenmodell und Grenzen

- `GET /api/state`: normalisierter Read-only-Snapshot, niemals Credentials.
- `status`: `live`, `waiting`, `offline`, `stale`, `clock_error`, `invalid`, `read_error`.
- Nur `live` liefert `values`; sonst `null`, keine historischen Werte als aktuell.
- `reason`, `broker_connected`, `availability`, `timestamp`, `last_success_at`,
  `age_seconds`, `fresh_for_seconds`, `error` erklären Status/Restgültigkeit.
- Frische default 10 s; Empfangszeit allein reicht für retained Samples nicht.
  Monotone Ablaufzeit verhindert Wiederverjüngung bei lokaler Uhrkorrektur.
- Browser prüft Frische unabhängig von weiteren HTTP-Antworten und blendet bei
  Netzfehlern/abgelaufenen Daten Messwerte aus. Zeitstempel werden lokal dargestellt.
- `GET /healthz`: nur Prozess-/HTTP-Liveness; MQTT-Ausfall ist kein Neustartgrund.
- Apache non-root UID 10001, intern Port 8080, ein PHP-CLI-MQTT-Worker und ein
  unabhängiger PHP-CLI-Haus-Smartmeter-Worker (ohne konfigurierte URL nur Leerlauf);
  `php-mqtt/client` exakt 2.3.2, Abhängigkeiten exakt über `composer.lock` im
  Docker-Build. Kein PHP/Composer auf dem Host installieren; kein Python in
  Websitebackend, Runtime, Healthcheck oder Backendtests.
- Bash überwacht alle drei Prozesse: unerwarteter Prozessabbruch beendet die übrigen
  und den Container mit Fehler; SIGTERM stoppt alle. Bei Brokerausfall bleibt
  HTTP aktiv, Worker-Reconnect nach 1–30 s. Beide SUBACKs erforderlich;
  Reconnect verwirft Sample und Availability. MQTT-Restlänge maximal 32768 Bytes (ohne Festheader),
  Statepayload maximal 16384 Bytes.
- Privater tmpfs-Snapshot unter `/tmp/evse-weboverlay`, stabile flock-Datei mit
  maximal 200 ms Wartezeit, atomarer Austausch bis 64 KiB. Workerheartbeat alle
  250 ms; HTTP erneuert ihn nie. Nach 3 s Stillstand oder bei fehlendem/defektem
  Snapshot liefert die API fail-closed offline und keine Werte.
- Keine externen CDN-/Font-/Browser-MQTT-Abhängigkeiten, keine Zugangsdaten im JS.
- Kein HTTP-Login/TLS: Default SSH-Tunnel; direktes LAN nur ausdrücklich über
  `WEB_BIND_ADDRESS` wählen. Keine öffentliche Freigabe, UFW allein schützt
  Docker-Portveröffentlichungen nicht zuverlässig.
- MQTT-Vertrag: [Topics, Einheiten und Verfügbarkeit](../../docs/mqtt-protocol.md).

## Optionaler HTTP-Haus-Smartmeter

`SMARTMETER_URL` wird nur lokal in `.env` gesetzt, niemals in Git oder im Browser.
Leer (Default) bedeutet **Nicht eingerichtet**, nicht 0 W. Defaults: Abfrage 2 s,
HTTP-Timeout 2 s, Frische 10 s; Bereiche 1–60 / 1–5 / 3–120 Sekunden.
Zentraler Ablauf einschließlich Update/Diagnose:
[Haus-Smartmeter einrichten](../../SETUP.md#haus-smartmeter-optional-einrichten).

Nur HTTP(S)-GET/200, keine Redirects oder Proxys; HTTPS-Prüfung bleibt aktiv.
Maximal 8 KiB Header/4 KiB Body, ASCII-Zahlenliste mit mindestens sieben
endlichen Zahlen. Nur Index 6 ist Netzleistung: **+ Netzbezug / − Einspeisung**.
Keine Berechnung verfügbaren Ladestroms oder Zuordnung zum geplanten DTSU666.

`GET /api/smartmeter` liest ausschließlich einen separaten 8-KiB-IPC-Cache:
`schema_version`, `read_only`, `status`, `reason`, `power_w`, `fetched_at`,
`age_seconds`, `fresh_for_seconds`. Nur `live` liefert eine Leistung;
sonst `null`. `fetched_at` ist die erfolgreiche HTTP-Empfangszeit, keine
Gerätemesszeit. Wiederholte gültige Antworten erneuern die Abruffrische, sind
aber kein Nachweis neuer Messungen im Gerät. Keine URL/Host-/Rohantwortausgabe.

Eigene stabile Lockdatei, maximal 200 ms Wartezeit, atomarer Austausch.
Heartbeat alle 250 ms zwischen Abfragen, Auslauf nach max(3 s, Timeout+1 s).
HTTP-Leser erneuern weder Heartbeat noch Abrufzeit. Fehler, Veraltung,
Zeitkorrekturen oder defekter Snapshot blenden Leistung aus; echte 0 bleibt
erlaubt. Browser-Timeout/Lifecycle/Frische laufen unabhängig von Wallboxwerten.
Blockierendes OS-DNS kann Prozessfristen beeinflussen; der Supervisor erzwingt
nach etwa 2 s das Stoppen verbliebener Kinder, Compose bleibt bei 10 s.
Docker-/Browsernachweis siehe oben; kein echter Smartmeterabruf bestätigt.

Docker-CI [40365837026](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/40365837026)
für `06a3626` erfolgreich: 16 PHP-Zustands-/Config-Fälle, IPC-Suite,
21 Transportfälle, vier echte MQTT-/HTTP-/Auth-/ACL-Szenarien, 28 JS-Tests und
drei Chromium-Suiten sowie non-root/readonly Runtime ohne Broker/Python.
Installation aus committed Composer-Lock und Bytevergleich ebenfalls bestätigt.
Prüfsystem Linux-amd64, kein Pi-ARM64-/Produktionsnachweis; alte Python-CI historisch.
Testbroker nur im Build-Container; Produktivbroker/Hardware werden nicht berührt.
Pi-Start und Live-Übersicht im Dark-Theme am 2026-10-26 vom Projektinhaber per
Screenshot bestätigt (18:52:39, MQTT online, angeschlossen/nicht ladend, Limit 6 A).
Websitezugriff und sichtbares bisheriges Auswahlfeld am 2026-10-27 erneut vom
Projektinhaber bestätigt. Neue Symbolschalter/Smartmeter, Langzeit-/Ausfalltests
und weitere Diagramm-/Hellansicht-Prüfungen am Pi offen; kein Agent-Deployment.
