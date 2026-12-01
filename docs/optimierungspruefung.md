# Prüfung der häufig ausgeführten Pfade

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

### PHP-Laufzeitpfade (Quellprüfung auf `56594ed` und nachgeprüfte Änderungen)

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
