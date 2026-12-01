# Settings-Feldmatrix und Prüfnachweis (C4)

**Stand:** 2026-12-01. Inventar aus produktiven Compose-Basisdateien und
Betriebs-Overlays; `.env`, `.env.*`, private Mounts und Secretdateien wurden
nicht gelesen. Test-Compose-Dateien und deren synthetische Variablen sind nicht
Betriebsvariablen und daher nicht Teil der Freigabematrix.

## Verhalten des Editors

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

## Quellen und Audit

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
  Laufzeitanwendung: `EnvSettingsStore.php` sowie `docs/installation.md`,
  Abschnitt „Settings: echte Env-Dateibearbeitung …“.
- Automatisierte Prüfnachweise im Checkout: `rasppi/weboverlay/tests/env-settings.php`
  prüft Katalog/Dienstgrenzen, Schema- und Related-Validierung, Secretredaktion,
  Schreibschutz, Konflikte/Locks, atomare Dateien, Fehler-/Symlinkfälle und
  Wegwerfdateien. `tests/settings-provision.php` prüft die isolierte
  Einrichtung. `tests/env-settings.php` selbst ist ausdrücklich Docker-only.
  Diese Quellen belegen Testabdeckung, nicht dass diese Prüfung in dieser
  Arbeitsphase ausgeführt wurde.

### Ausgeführte Modellprüfung und Grenzen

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
