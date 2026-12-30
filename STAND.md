# ioBroker.depotcheck – Arbeitsstand (Übergabe für neue Gespräche)

Stand: 2026-12-30, Version 0.1.2 (Release v0.1.2 auf main, von Alex nach Test von alpha.1 freigegeben)
main = dev = 0.1.2 (Funde aus der Prüfung nach Checkliste V3.5 behoben); neu in 0.1.1 waren (Diagrammdaten Tag/Woche; Zeitpunkt des letzten Aktienkurses total.stocksTime/-Text; Reiter VIS auf dem Handy in voller Breite); Forum-Testthread (28.12.: noch keine Antworten): https://forum.iobroker.net/topic/86151/test-adapter-depotcheck-v0.1.x-aktien-etfs-krypto
Auf Alex' ioBroker getestet (16.12.): Yahoo (Rheinmetall per ISIN → RHM.DE) und CoinGecko (BTC) liefern Kurse, Werte und Summen stimmen
Repository: https://github.com/AlPi-BRV/ioBroker.depotcheck
Autor: Alexander Pietz <alex@1-5worlds.de>

## Idee
Kurse und Wert von Aktien, ETFs, Fonds und Kryptowährungen in ioBroker – kein Trading, nur der Blick aufs Depot.
Name gewählt am 2026-12-16 (Alternativen waren portfolio, kassensturz, stockcheck); auf npm und in ioBroker.repositories frei.
Vorbild-Adapter ioBroker.yahoo-stock-market wird nicht mehr gepflegt (letzte Version 0.0.7, Juni 2024).

## Arbeitsweise (wie bei ioBroker.violet / github-status)
- Entwicklung auf `dev`; nach `main` erst nach Alex' Test-OK
- Veröffentlichung: Alex legt auf GitHub ein Release an (Tag vX.Y.Z auf main) → Workflow test-and-release veröffentlicht per Trusted Publishing auf npm
- Erste npm-Version von Hand (siehe STAND.md von github-status: npm login --auth-type=web auf dem Pi, Passkey am PC); Trusted Publisher erst kurz vor dem ersten Workflow-Release anlegen (verfällt nach 2 Tagen)
- Konfiguration wird erzeugt: `python3 tools/i18n_admin.py` (jsonConfig + 11 Sprachen)
- Versionswechsel: io-package.json (version + news in 11 Sprachen), package.json, README-Changelog

## Installation vom GitHub-Stand (npm 12 auf dem Pi)
- `iobroker url …` geht nicht mehr: es macht aus jeder GitHub-Adresse `user/repo#branch`, npm 12 lehnt das ab (EALLOWGIT; Tarball-URLs: EALLOWREMOTE)
- Stattdessen (getestet 2026-12-16):
  ```
  cd /opt/iobroker
  sudo -H -u iobroker npm install https://codeload.github.com/AlPi-BRV/ioBroker.depotcheck/tar.gz/refs/heads/dev --omit=dev --allow-remote=all
  iobroker upload depotcheck
  iobroker add depotcheck        # nur beim ersten Mal; bei Updates stattdessen Instanz neu starten
  ```
- Die npm-Warnungen zu @opentelemetry (peer dependency) und „install scripts blocked“ betreffen andere, schon installierte Pakete – nicht den Adapter

## Grundsätze
- Nur lesend, keine Anmeldung, kein Zugriff auf Bank/Broker
- Keine zusätzlichen Abhängigkeiten: HTTP über das eingebaute `fetch` (Node.js >= 22)

## Aufbau
- main.js – Ablauf je Intervall (10/20/30/60 min): Aktien (Yahoo, 300 ms Pause zwischen Anfragen) → Krypto (CoinGecko, eine Anfrage) → Summen, JSON, HTML → nicht mehr konfigurierte Positionen löschen; Knopf info.refresh
- lib/yahoo.js – Suche ISIN/WKN → Symbol (bevorzugte Börse, sonst deutsche Börsen, dann US), Kurs über /v8/finance/chart (range=5d, Vortagesschluss aus Tageskursen), Wechselkurs über XXXEUR=X, Pence → Pfund
- lib/coingecko.js – Kürzel → id über /search (bester Marktkapitalisierungs-Rang), Kurse über /simple/price inkl. 24h-Änderung; Demo-Key im Header x-cg-demo-api-key
- lib/portfolio.js – Wert, Tagesänderung, Gewinn/Verlust, Summen, Zahlen mit Komma, ISIN-Prüfziffer
- lib/datapoints.js – Datenpunkte mit Namen in 11 Sprachen; Einheit = Depotwährung
- lib/render.js – total.json (reine Zahlen) / total.jsonVis (fertig formatiert: Spaltennamen in Adaptersprache, Zahlen mit Einheit, optional Farben als HTML in den Zellen und Summenzeile; Optionen jsonVis, jsonVisColors, jsonVisTotal) / total.html (VIS: basic – String (unescaped))
- lib/chart.js – Verlauf des Gesamtdepots als [{ts, val}] (Rolle chart, Format von eCharts): total.chartDay/chartWeek (Wert), chartDayPercent/chartWeekPercent (G/V %); total.jsonChartDay/jsonChartWeek = nur der Wert (seit alpha.4; die %-Kurve lag deckungsgleich darüber und verwirrte), fertig für das JSON Chart von vis-materialdesign (Alex nutzt diese Widgets, inventwo hat weder für VIS 1 noch VIS 2 ein Diagramm-Widget; Format aus dessen Quellcode: data [{t, y}], datalabel_show muss false sein); die Wochen-Datenpunkte sind zugleich der Speicher (nach Neustart eingelesen, bei Währungswechsel Wert-Verlauf verworfen); neuer Punkt nur, wenn mindestens ein Kurs frisch ist
- info.symbols – gefundene Symbole/IDs (Cache, damit die Suche nur einmal läuft; neu bei geänderter ISIN oder Börse)

## npm / Trusted Publishing
- WICHTIG: Der Commit, auf den das Release-Tag zeigt, darf den Skip-Marker (eckige Klammern + skip ci) NIRGENDS in der Commit-Nachricht haben – auch nicht als Zitat – sonst startet GitHub den Workflow für das Tag gar nicht. Genau das ist bei v0.0.3 passiert (Tag auf 4dd1538; beim 2. Versuch am 19.12. lag es auf 58ef07c, dessen Nachricht den Marker als Zitat enthielt – GitHub übersprang auch den) → Release v0.0.3 + Tag löschen und neu anlegen, Target main (Commit ohne [skip ci])
- Daher: vor einem Release prüfen, dass der letzte Commit auf main einen Workflow-Lauf hat (Actions-Seite)
- 0.0.1 von Hand veröffentlicht (17.12., aus main 542a844); „0.0.0-stage“ in der Versionsliste ist ein Rest des Anlegens
- Trusted Publisher angelegt am 17.12. und mit Release v0.0.2 bestätigt (17.12., per Workflow mit Provenance veröffentlicht)
- macOS-Runner bei GitHub oft ausgelastet: Job wird nach ~15 min abgebrochen → deploy übersprungen; dann im Lauf „Re-run failed jobs“

## Nächste Schritte
- Rückmeldungen aus dem Forum abwarten (Alex' echtes Depot läuft seit 23.12. vollständig: 13 Aktien/ETFs, 9 Coins)
- Nach dem Release 0.1.1: in Issue #2 „@iobroker-bot recheck“ schreiben
- Optional: Eintrag in ioBroker.repositories (Fork AlPi-BRV/ioBroker.repositories) vorbereiten, damit der Adapter im Admin erscheint; npm-Mitbesitzer bluefox ist gesetzt; für Stable braucht es zusätzlich Rückmeldungen im Forum-Testthread

## Offen / zu prüfen
- 30.12.: Aufnahme ins Latest beantragt (ioBroker.repositories PR #7655); Prüfung mit dem Skill review-adapter-for-io-broker (iobroker-bot-orga/myClaude) gemacht; Funde auf dev behoben: common.custom beim Aufräumen schützen, value.price → value (steht nicht in stateroles.md), common.docs, README-Reihenfolge (Changelog, License zuletzt), Grenzen für Intervall/Timeout, run() fängt Fehler ab. Offen: nach Release 0.1.2 neuen Objekt-Export von Alex anonymisieren, Nachprüfung machen, beides an PR #7655 hängen (der Bot meldete am 30.12. im Export von 0.1.1 nur E1008 value.price)
- 28.12. (0.1.1): Diagrammdaten auf Alex' Wunsch, bewusst nur fürs Gesamtdepot (alles andere per History-Adapter); Diagramme beginnen leer, kein Nachladen alter Kurse
- Versionen auf dev: Vorabversion, nach 0.1.1 weiter mit 0.1.2-alpha.1, bei jedem Push auf dev N hochzählen (io-package.json + package.json + package-lock.json, News-Eintrag mitziehen), damit Alex im Admin sieht, ob der dev-Stand installiert ist; beim Release auf die echte Version umstellen und alpha-News entfernen
- 19.12. (dev): total.stocksChange/-Percent, total.cryptoChange/-Percent; optionale Spalte „Heute €“ (dayValue, standardmäßig aus) gegen Verwechslung in der Summenzeile (Heute % vs. G/V seit Kauf); Sortierung zusätzlich nach Stückzahl, Kurs, Heute (Betrag)
- 19.12.: Vermeintlicher Fehler „jsonVisStocks/Crypto bleiben []“ war nur die Admin-Objektansicht (zeigte alten Wert, F5 hilft); per `iobroker state get` geprüft: Werte korrekt geschrieben. Debug-Zeile „tables: …“ (Zeichen je Tabelle, split on/off) bleibt; setStateChangedAsync funktioniert unter js-controller 8.0.2
- 23.12.: 0.1.0 veröffentlicht und im Forum vorgestellt; nächster Schritt: Rückmeldungen sammeln (gebeten um Test von WKN-Suche, US-Aktien, Fonds, CoinGecko mit Key); ETFs per ISIN laufen bei Alex
- 23.12. (dev, 0.1.1-alpha.0): Issue #2 vom ioBroker-Bot (nur Warnungen): W5508 behoben (Reiter VIS xs = 12); W4001 erledigt sich mit der Aufnahme ins Latest-Repository, W6020 (CHANGELOG_OLD.md) noch unnötig. Bot prüft main → nach dem nächsten Release im Issue „@iobroker-bot recheck“ schreiben
- 23.12.: tsconfig moduleResolution node → bundler (node ist in TypeScript 6 veraltet; adapter-core 3.5.0 nutzt für js-controller 8 ebenfalls bundler) – betrifft nur die Typprüfung
- 18.12.: Admin-Reiter VIS (Spalten anzeigen/fett je Spalte, Farben, Summenzeile, getrennte Tabellen jsonVisStocks/jsonVisCrypto, Sortierung nach Name/Wert/Heute/G/V/G/V % auf- oder absteigend, optional Aktien+Krypto gemischt); Verkäufe/realisierte Gewinne bewusst NICHT im Adapter (Alex' Wunsch); Spalte G/V % eigenständig; Anzeige kürzt Stückzahlen/Kleinstkurse
- 18.12.: total.jsonVis auf dev – Alex testet im VIS-1-JSON-Tabellen-Widget (zeigt es HTML in Zellen? sonst Option „Farben als HTML“ aus)
- Noch testen: Suche per WKN, US-Aktien mit Umrechnung, Fonds, CoinGecko mit Key
  (aus der Entwicklungsumgebung sind Yahoo und CoinGecko nicht erreichbar – Tests dort nur mit simulierten Antworten)
- Yahoo braucht evtl. Cookie/Crumb, falls der chart-Endpunkt künftig 401 liefert
- Hilfsmittel: Connector „ioBroker Doku“ (search_adapter_development) durchsucht Entwicklerdoku, Checker-Regeln und Changelogs
- Ideen: Historie (Wert pro Tag), Telegram-Meldung bei ±x %, Anzeige auf dem ESP-Display
