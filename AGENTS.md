# Arbeitsanweisungen für EVSE-Control

## Welche Datei wofür?

- **AGENTS.md:** Nur dauerhaft geltende Arbeitsregeln, Freigabegrenzen und
  wichtige technische Vorgaben. Keine Chronik, Zwischenstände, Commit-IDs,
  PR-Status oder Testergebnisse.
- **[Roadmap](ROADMAP.md):** Prioritäten, nächste Meilensteine und offene
  Abnahmen. Die Planung erteilt keine Arbeits- oder Betriebsfreigabe.
- **[Aufgabencheckliste](docs/aufgaben-checkliste.md):** Umfang, offene Punkte
  und Abnahmenachweise des Gesamtauftrags. Haken gegen den tatsächlichen Code
  und die Nachweise prüfen; die Liste ist keine Arbeits- oder Betriebsfreigabe.
- **[Changelog](CHANGELOG.md):** Was sich wann geändert hat. Bei jeder Änderung
  einen Eintrag mit aktueller Zeit in `Europe/Vienna` oben ergänzen.
- **[SETUP.md](SETUP.md):** Einrichtung, Konfiguration und Docker-Betrieb hier
  pflegen. Technische Verträge und Prüfnachweise stehen in
  **[documentation.md](documentation.md)**. Bei technischen Änderungen auch
  Quellcode und betreffende Pin-/Protokollreferenzen unter `docs/` lesen.
  Bei Gerätefragen das passende Herstellerhandbuch heranziehen,
  nicht widersprüchliche Register- oder Testnotizen übernehmen.

## Arbeitsweise und Git

- Auf Deutsch, direkt und knapp kommunizieren. Nur der Projektinhaber ändert
  den vereinbarten Arbeitsstil. Einen pausierten Auftrag erst nach seinem
  ausdrücklichen „Start“ fortsetzen.
- Freigegebene Aufgaben selbstständig bis zur verifizierten Übergabe bearbeiten.
  Unabhängige Arbeiten sinnvoll parallel delegieren und deren Ergebnisse selbst
  prüfen. Keine unaufgeforderten Zwischenberichte oder Genehmigungsschleifen.
  Unaufschiebbare Blocker sofort klären, übrige nötige Fragen am Ende bündeln.
- Vor Änderungen Rechner, Checkout, Arbeitsbaum, Remote und Branch prüfen.
  Fremde Änderungen erhalten; keine destruktiven Git-Befehle. Nur per
  Fast-forward aktualisieren. Auf einem Feature-Branch arbeiten, nicht direkt
  auf `main` pushen. Vor jedem Commit
  den tatsächlich verwendeten Repository-SSH-Key sowie Autor und Committer
  abgleichen (`git var GIT_AUTHOR_IDENT`, `git var GIT_COMMITTER_IDENT`).
  Den autorisierten GitHub-Namen samt zugehöriger E-Mail verwenden; keine
  Identität raten oder globale Git-Einstellungen ändern. Bei unklarer Identität
  vor dem Commit nachfragen. Nur beabsichtigte Dateien aufnehmen.
- Vor größeren Änderungen einen wiederherstellbaren Ausgangsstand sichern.
  Vor jedem Haken in Roadmap oder Checkliste muss ein separater, nicht an der
  Umsetzung beteiligter Subagent die Anforderung am tatsächlichen Code und
  den passenden Nachweisen prüfen und bestätigen. Danach unabhängig prüfen,
  ob der Auftrag im integrierten Stand tatsächlich erfüllt ist. Lücken wieder
  öffnen, beheben und erneut prüfen. Erst dann genau einen Gesamt-PR zur Review
  bereitstellen. Test-PRs sind keine Übergabe. Der Projektinhaber mergt, sofern
  er keine ausdrückliche Ausnahme erteilt. Deployment separat freigeben lassen.

## Tests und Freigaben

- Codeprüfungen auf Git-Branches im bestehenden Checkout durchführen.
  Dafür keine neuen Ordner, Checkout-Kopien oder separaten Worktrees anlegen.
- Projektsoftware nur in Docker oder Docker-CI bauen, ausführen und testen;
  keine Projektabhängigkeiten auf dem Host installieren. Für Integrationstests
  isolierte Broker, Datenbanken, PTYs und synthetische Fixtures verwenden.
- Bei umfangreichen Aufträgen vor der Übergabe die vollständigen hardwarefreien
  Regressionstests am integrierten Stand ausführen und Befunde nachprüfen.
- Geänderte Nutzerabläufe durchgängig prüfen, nicht bloß Endpunkte oder
  vorhandene Artefakte. Bei UI-Änderungen Desktop- und Mobilansichten tatsächlich
  ansehen; beim Gesamtauftrag und bei größeren Redesigns zwei unabhängige
  GUI-Prüfungen durch unterschiedliche Prüfer durchführen.
  CI, VM-Simulation, Betreiberbeobachtung und Hardwareabnahme klar trennen.
- Ohne gesonderte Freigabe kein SSH zum Pi, kein Eingriff in Produktion, keine
  echten Wallbox-Schreibbefehle, kein Firmware-Flash und keine Tests an echten
  RFID-/Servo-Geräten. Den ersten realen Wallbox-Schreibtest erst nach Information
  der Projektleitung und Freigabe über das Weboverlay durchführen.
  Arbeiten an Netzspannung nur durch qualifiziertes Personal. Netzwerk- und
  Zugangsfreigaben nicht ungefragt ändern.
- Keine Secrets, privaten Pfade, Standortadressen, Session-Exporte oder echten
  RFID-UIDs in Code, Git, Logs, Testartefakte oder Berichte übernehmen.

## Technische Grenzen

- Bestehende Compose-Projekte, Auth-/History-Overlays, private `.env`-Dateien,
  Volumes und externe MariaDB/MQTT-Infrastruktur erhalten. Nicht durch neue
  Broker, DBs, Haus-Collector oder einen privilegierten Verwaltungscontainer
  ersetzen. Die Website erhält keinen Docker-Socket. Reiner Build startet,
  stoppt oder ersetzt keine Dienste. Vorhandene `bin/.env` nie überschreiben.
- Der Reader ist der einzige RS485-Portbesitzer, die UART-Brücke der einzige
  ESP-UART-Portbesitzer. Die ESP32-Verbindung bleibt kabelgebunden; der ESP32
  schreibt nicht an die Wallbox. Wallbox-Writes nur über den
  [typisierten Schreibkern](documentation.md#write-core-contract). Start und
  Stromvorgaben brauchen eine frische Geräteobergrenze und eine ausdrückliche
  Installationsgrenze innerhalb des Softwarebereichs von 6–32 A. Stop bei
  frischer Bedienverbindung nicht vom Stromlimit, Modus oder ESP32 abhängig
  machen. Keine Phasenzahl, Zählertopologie oder Standortgrenze raten. Manuelle
  Priorität, begrenzte Fristen und exakte ACK-Prüfung erhalten. Unklare
  Schreibaufträge nicht automatisch wiederholen.
- Entwurf, gespeicherte Einstellungen, aktivierter Modus, Protokoll-ACK und
  gemessener Ladezustand nicht gleichsetzen. Die Automatik erfordert bewusste
  Aktivierung, auch nach Neustart oder Uhrfehler. Ein bestätigtes Servoziel
  beweist keine mechanische Verriegelung. Keine UID-Liste oder UID-Ausgabe in
  Browser, API, MQTT-Ergebnissen oder Logs; privater Write-only-Widerruf bleibt
  möglich.
- Nur im vertrauenswürdigen LAN/VPN betreiben; Origin-/CSRF-Prüfungen und
  Leases sind keine Anmeldung. API- und Steuerdaten nicht im Service Worker
  cachen oder offline nachholen; bei geänderten Shell-Assets die Cacheversion
  und zugehörigen PWA-Tests prüfen.
- Livewerte, Wallbox- und Hausarchiv unabhängig halten. Archivzugriff im Web
  bleibt lesend. HTTP-Liveness beweist keinen Archivzugriff. Erfassungstakt,
  Anzeigepräferenzen sowie Frische-, Offline-, Uhrzeit-, Retained- und
  NULL-Grenzen erhalten. Keine Werte oder durchgehenden Zustände aus
  fehlenden Beobachtungen erfinden.
  Keine stillen Migrationen, Löschungen oder Neuverdichtungen. SQL-Migrationen
  wegen der Prüfsummen mit kanonischen LF-Zeilenenden belassen.
