# Prüfung der häufig ausgeführten Pfade

Geprüfter Produktstand: `20e4e6d`. Zwei getrennte Quellprüfungen für Reader/
Storage sowie Gateway/Firmware/Infrastruktur; unten die am Code nachgeprüften
Ergebnisse. Die Prüfung misst **keine** Laufzeit auf dem Pi.

| Bereich | Befund und Entscheidung | Prüfstelle |
|---|---|---|
| Website | Ein vollständiger DOM-Such-/Formatierungsdurchlauf für Wallboxwerte ist auf der Diagrammseite nicht nötig. Statische Routenmerkmale beim Anlegen des Renderers erfassen. Warnungen, Frischeablauf und Chart-Takt bleiben aktiv. | `static/app.js:createRenderer` und `tests/frontend.test.cjs` im Weboverlay: 100 Ticks bis Live→Stale, 227→0 DOM-Suchen nach der Initialanzeige, 101 Chart-Ticks, Warnung erlischt. |
| Reader | Der zusätzliche Gerätecap-Read läuft nur mit ausreichender Zeit bis zum nächsten Poll und ohne wartenden manuellen Auftrag. Ein zweiter Thread am Port würde diese Eigentumsregel brechen. Nicht verlagert. | `rasppi/wallbox/src/main.cpp`, Zweig `plan_ready` mit `timeout <= next_poll` im Vergleich der Zeitpunkte. |
| Regler | Berechnung und erneute Freigabe vor tatsächlichem Schreiben haben verschiedene Aufgaben. Der letzte Check kann veraltete Quellen oder eine inzwischen wartende manuelle Aktion sehen. Nicht zusammengelegt. | `Engine::step/accepts/complete` und Aufrufe im Readerowner. |
| Storage | SQL findet nicht im MQTT-Callback statt. Im Rawmodus folgt das ACK erst auf bestätigtes Schreiben/Duplikat; im Minutenmodus kann die Aufnahme in den flüchtigen Akkumulator genügen. Das sind **verschiedene** Verträge. Weder ACK vorziehen noch Batching als gleichwertig einführen. | `rasppi/storage/storage/__main__.py` (`recorder.write` bzw. `db.write` vor `subscriber.ack`), `minutes.py:write/flush`, `database.py:write`. |
| Datenbank | Formprüfung bei Verbindungsaufbau und begrenzte Materialisierung sind nicht Teil jedes Web-Livepolls. Kein belastbarer Befund für zusätzliche Indizes, andere Transaktionsgrenzen oder Aggregatumbau. | `rasppi/storage/storage/database.py:verify/verify_shape`, `history.py` und `house_rollup.py`; Archive bleiben lesend. |
| UART und ESP32 | Gateway-Leases schützen die Zulassung, Firmwarecache frühere Aufträge. Reconnect, Ablauf und wiederholte IDs benötigen getrennte Prüfungen. Die zwei festen 8er-Arrays der Firmware sind keine unbeschränkt wachsende Historie. Kein Entfernen einer Prüfung zur vermeintlichen Einsparung. | `rasppi/src/uart_gateway.py` (HELLO/STATUS, Leases und Management), `esp32/include/gateway.h`, `esp32/src/gateway.cpp`. |
| Infrastruktur | Zwei unabhängige Webrunner prüfen bewusst denselben Checkout. Die nativen Sanitizer-/Firmwaretests und der Targetcompile beantworten unterschiedliche Fragen. Der Stack-Witness und Docker-Readback vergleichen Soll- und Istzustand; keiner ersetzt den anderen. Nicht dedupliziert. | `.github/workflows/weboverlay-docker.yml`, `esp32/Dockerfile`, `bin/archive-link.sh`. |

Die Ausschlussentscheidungen sind statische Befunde, keine neuen
Leistungsbenchmarks oder Komponententestläufe. Die vollständige Docker-Matrix
und die unabhängige Paketabnahme bleiben eigene Prüfschritte.
