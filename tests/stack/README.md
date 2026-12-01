# Reale SQL-Kalenderkurven über einen KVM-Kaltstart

`kvm-cold-boot.sh` ist ein manueller Wegwerfgast-Test, kein CI- oder Hosttest.
Er verlangt innerhalb des Gasts den Benutzer `qa`, KVM/QEMU, eine root-owned
`/etc/evse-disposable-cold-boot`-Freigabedatei mit Modus `0600`, leeren Docker-
und Fixture-Zustand sowie ein isoliertes Checkout. Er erstellt nur synthetische
SQL-Datensätze (Wallbox `1729 W`, Haus `-251 W`), Dummy-Zugangsdaten und
Gastdienste; kein MQTT-Gerät wird angesprochen. Der Browser hat keinen Docker-
Socket und keine API-Routen-Mocks.

## Vorbereitung im Wegwerfgast

Im vorbereiteten Checkout dieselbe Revision mit `tests/stack/` und den
Projektdateien bereitstellen. Vor `prepare` einmal das fest gepinnte
Playwright-Testimage bauen (Image-Download/Build nur im Wegwerfgast):

```sh
docker build -t evse-web-browser:test -f rasppi/weboverlay/Dockerfile.browser rasppi/weboverlay
```

Das Image enthält Playwright 1.55.0. Der Testskriptpfad wird zur Laufzeit
read-only in den Browsercontainer eingebunden. Keine Browser-/Node- oder
Projektabhängigkeiten auf dem VM-Host installieren.

## Ablauf

1. Im Wegwerfgast als `qa`, im isolierten Checkout:
   `bash tests/stack/kvm-cold-boot.sh prepare`
2. Warten, bis der Befehl meldet, dass das Archiv getrennt wurde und der
   Wegwerfgast ausgeschaltet werden kann. Der `prepare`-Schritt liest beide
   SQL-Kalender-APIs und prüft im echten Headless-Browser die Wallbox- und
   Haus-SVG-Kurve samt Werten `1729` und `-251`.
3. Den Gast über den Hypervisor tatsächlich ausschalten und wieder starten.
   Nicht Docker neu starten und nicht innerhalb des Gasts rebooten. Die
   Boot-ID-Prüfung in `verify` muss dadurch eine neue Kernel-Boot-ID vorfinden.
4. Nach dem Gaststart, wieder als `qa` im selben Checkout:
   `bash tests/stack/kvm-cold-boot.sh verify`

`verify` prüft die neue Boot-ID, unveränderte Web-/DB-Container-IDs, erfolgreiche
Archivverknüpfung, die SQL-Antworten und erneut beide nichtleeren, browserseitig
gerenderten Kalenderkurven mit den konkreten SQL-Werten. Ein Erfolgssatz wird
nur nach diesen Assertions ausgegeben. Ein fehlgeschlagener Schritt ist kein
Kaltstartnachweis.

## Grenzen

Die getrennte Kalenderfixture erzeugt gespeicherte Minutenaggregate für zwei
benachbarte Fünfminutenintervalle am 02.06.2024 (Wallbox 1729/2201 W,
Haus −251/−401 W). Der Browser vergleicht die gelieferten Mittelwerte und
verlangt zwei tatsächlich gezeichnete Linien. Das prüft Auslieferung und
Rendering bereits archivierter Daten, nicht die Erfassungs- oder Rolluppipeline.
Beide vom Browser ausgelösten historischen GETs müssen beobachtet werden. Die
angewählten Kurven müssen je zwei Punkte in richtiger Zeit- und Wertrichtung
zeigen; danach folgt ein unabhängiger SQL-API-Readback derselben URLs. Ein
DevTools-Ereignis allein ist kein Nachweis: Bei einem früheren Lauf wurden
für die Hausantwort HTTP 200 und dann `requestfailed` beobachtet. Die Ursache
dieses Ereignisses ist nicht gesichert. Eine fehlende Kurve bleibt ein Fehler.
Der separate Browserlauf ist kein Kaltstartnachweis: Dafür müssen `prepare`
und `verify` am selben Wegwerfgast mit verschiedenen Boot-IDs bestehen.
