# G4 – unabhängige Gesamtprüfung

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

## Anforderungsmatrix

| Auftrag / erwartetes Ergebnis | Prüfung am tatsächlichen Stand und Beleg | Urteil |
|---|---|---|
| Wortgetreuer Auftrag, alle 26 Vorhaken und Freigabe-/Abnahmezusätze | `docs/aufgaben-checkliste.md` (Originalprompt und P01–G3); Produkt- und Teststand separat verglichen. Kein altes Prüferurteil als Sachbeleg verwendet. | Erfüllt; G4 neu geprüft |
| P01; A1–A4: Wiederherstellbarkeit, Archivstart/-kurven, gemeinsamer Start/Stop, Build und vorhandener `.env`-Plan | `docs/installation.md` Abschnitte „Gemeinsamer Start/Stop“ und „Reiner Build“; getrennte Prepare-/Verify-Belege zu `tests/stack/kvm-cold-boot.sh`; Stack-Workflow [CI-Lauf 46567909430](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46567909430); der geprüfte Artefaktnachweis. Zwei gerichtete SQL-Kurven vor/nach echtem Gast-Kaltstart, neue Boot-ID und dieselben Web-/DB-IDs. Isolierter Stack mit getrennten Compose-Projekten/IDs; vorbereiteter Ein-Datei-Plan. | Erfüllt, hardwarefrei belegt |
| B1–B4: vollständige Steuerung, Modi und Regler, Schloss | `rasppi/weboverlay/static/wallbox-control.js`, `charging-mode.js`; `docs/installation.md` Abschnitt 3 und `docs/wallbox/`; Browser-/PTY-Nachweis in [CI-Lauf 46567909457](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46567909457), Readerlauf [CI-Lauf 46567909396](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46567909396); gezielter Chromiumlauf auf 320/1440 px. Lesen/Entwurf sendet nicht; bewusste Auswahl und manuelle Aufträge laufen über Reader/PTY. Ablehnung bleibt Ablehnung, unbekannter Ausgang wird nicht wiederholt; ACK ist keine Ladebestätigung. Stop braucht frische Bedienverbindung, nicht Installationsmaximum/Modus/ESP32. Schloss rät kein Ziel bei unbekanntem Istzustand. | Erfüllt innerhalb der simulierten/isolierten Nachweise |
| C1–C5: Settings-Gruppen, Hilfe/Beispiele, Validierung, `.env`-Felder und Schieberegler | `rasppi/weboverlay/static/settings.html`, Settings-JS/CSS, `docs/settings-feldmatrix.md`; Settings- und Stacktests in [CI-Lauf 46567909457](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46567909457) und [CI-Lauf 46567909430](https://github.com/MarioL-Tech/EVSE-Control/actions/runs/46567909430). Belege zu Profilen, Profil-GET, ENV-Speichern/Readback und effektivem Compose-Modell; Theme- und Layoutlogs. Geöffnete Pass-1/Pass-2-Originale zeigen Einstellungen auch in Fehler-/Touchzuständen. | Erfüllt; synthetische Werte, keine privaten `.env` gelesen |
| D1–D3: Zeiträume/Diagramme mobil, Diagnose exklusiv, entfernte Texte/Alter | `diagrams.html`, `diagnostics.html`, `gui-evidence-browser.cjs`; beide 16-Zellen-Matrizen und Originale; Layout-/Theme-Browsertest. Prüfung umfasst sichtbare Laufzeittexte, Leer-/Fehlerzustände und gefülltes Archiv; Frischelogik bleibt intern. | Erfüllt |
| E1–E3: Redesign, Animation/Reduced Motion, Desktop/Mobil und Hell/Dunkel | Beide unabhängigen GUI-Durchgänge tatsächlich in Chromium erzeugt, Bögen geprüft und Originale geöffnet: Pass 1 und Pass 2 der Vier-Seiten-Matrix. Beide 16 Zellen; Bewegung, Fokus, Reload, Fehler/Offline und Touch geprüft. Browserprüfungen für Layout und Theme: sechs Breiten und 37 Themefälle. | Erfüllt; synthetische Browserdaten |
| F1–F3: Optimierung ohne Abschwächung; Reader/Storage, UART/Firmware/CI | Quellreviews und `docs/optimierungspruefung.md`; vollständige sechs Workflows in [der Aufgabencheckliste](aufgaben-checkliste.md): 13/13 Jobs erfolgreich. Der geprüfte Artefaktnachweis bindet beide GUI-Pässe an `1314cf2`. Testfixture-Änderung ist nur Beobachtung eines Klons der Originalantwort; kein zweiter Request und keine Produktänderung. | Erfüllt; kein Geräte-/Flashtest |
| G1–G3: integrierte Testmatrix und zwei voneinander unabhängige GUI-Abnahmen | Obige CI-/Kaltstartbelege und beide getrennten Originalbildsätze; zusätzlich Modus-, Layout- und Theme-Browserläufe. | Erfüllt |
| Ursprüngliche Wünsche zu selbständiger Arbeit, Subagenten und genau einem Review-PR | Auftrag erlaubt Subagenten, verlangt aber kein fixes Minimum; die unabhängigen GUI-/Paketprüfungen liegen als getrennte Belege vor. G5 ist ausdrücklich erst nach G4 fällig. | G4-konform; PR jetzt nicht erstellt |

## Gezielt geprüfte G4-Risikopunkte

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

## Grenzen und Übergabe

Keine echte Wallbox, RFID-/Servo-Hardware, ESP32, Pi oder Produktionsdienste
verwendet; kein Firmwareflash, Deployment oder Host-Projekttest. Die Ergebnisse
sind Software-, KVM- und synthetische Browserabnahmen, keine elektrische,
mechanische oder Betreiberabnahme. Die Installationstopologie und reale
Schreibfreigabe bleiben Betreiberaufgaben. Dokumentationshistorie enthält
ältere, zeitgebundene Einträge; aktuelle Betriebsgrenzen in `docs/installation.md`
und Verträgen sind maßgeblich.

G4 ist bestanden. G5 bleibt offen und ist jetzt der nächste Schritt: genau einen
Gesamt-PR zur Review bereitstellen, und Inhalt sowie Prüfstand separat verifizieren. In
diesem Auftrag wurde weder PR noch Commit/Push oder Produktänderung ausgeführt.
