<img src="../../admin/depotcheck.png" alt="Depot-Check" width="96" align="right">

# ioBroker.depotcheck – Anleitung

<a href="https://buymeacoffee.com/alpi_brv"><img src="../../admin/coffee.png" alt="Buy me a coffee" width="200"></a>
<a href="https://paypal.me/AlPiBRV"><img src="../../admin/paypal.png" alt="Kaffee über PayPal" width="200"></a>

Zeigt Kurse und Wert deiner **Aktien, ETFs, Fonds und Kryptowährungen** in ioBroker – ein schneller Blick, ob das Depot im Plus oder Minus ist. Zum Traden ist der Adapter nicht gedacht.

## Was der Adapter kann

- **Aktien, ETFs und Fonds** per **ISIN** (oder WKN) – das Börsenkürzel sucht der Adapter selbst, z. B. `IE00B4L5Y983` → `EUNL.DE` (Xetra)
- **Kryptowährungen** per **Kürzel** (`BTC`, `ETH`, `SOL` …)
- Je Position: **Kurs**, **Veränderung heute** (Krypto: letzte 24 h), **Wert** (Kurs × Stückzahl)
- Mit Kaufkurs zusätzlich **Gewinn/Verlust** in Euro und Prozent
- **Summen** fürs ganze Depot: Wert, Veränderung heute, Gewinn/Verlust
- Kurse in anderen Währungen (z. B. US-Aktien in Dollar) werden in die **Depotwährung umgerechnet**
- Fertige **HTML-Tabelle für VIS** und dieselbe Tabelle als JSON
- Abruf alle 10, 20, 30 oder 60 Minuten
- Liest nur öffentliche Kurse – **kein Zugriff auf Bank- oder Brokerkonten**, keine Anmeldung nötig

## Datenquellen

- **Aktien, ETFs, Fonds und Wechselkurse: Yahoo Finance** – ohne Anmeldung und ohne Key. Eine Abfrage pro Position und Abruf.
- **Krypto: CoinGecko** – alle Coins in **einer** Abfrage pro Abruf. Geht ohne Key; ein kostenloser **Demo-API-Key** macht es zuverlässiger (10.000 Abfragen im Monat – bei Abruf alle 10 Minuten braucht der Adapter gut 4.300).

Kostenlose Kurse sind meist **etwa 15 Minuten verzögert**. Yahoo hat keine offizielle Schnittstelle – ändert Yahoo etwas, braucht der Adapter eventuell ein Update.

## Einstellungen

### Reiter „Depot“

- **Abfrage-Intervall**: 10, 20, 30 oder 60 Minuten
- **Währung des Depots**: alle Werte werden in dieser Währung angezeigt
- **Bevorzugte Börse**: z. B. Xetra; ist ein Wert dort nicht gelistet, nimmt der Adapter eine andere deutsche Börse
- **CoinGecko Demo-API-Key** (optional): kostenlos im [CoinGecko-Entwickler-Dashboard](https://www.coingecko.com/en/developers/dashboard)

### Reiter „Aktien & ETFs“

Eine Zeile pro Wertpapier:

| Spalte | |
|---|---|
| Aktiv | Zeile abschalten, ohne sie zu löschen |
| Name | optional, sonst der Name von der Börse |
| ISIN | z. B. `IE00B4L5Y983` – das reicht |
| WKN | nur nötig, wenn keine ISIN da ist |
| Stückzahl | optional; ohne Stückzahl nur der Kurs |
| Kaufkurs je Stück | optional, in Depotwährung (bei mehreren Käufen der Durchschnittskurs) |
| Yahoo-Kürzel | optional, z. B. `EUNL.DE` – wenn die ISIN nicht gefunden wird oder du eine andere Börse willst |

Dezimalkomma oder -punkt gehen beide (`12,5` oder `12.5`).

### Reiter „Krypto“

| Spalte | |
|---|---|
| Kürzel | z. B. `BTC` |
| Stückzahl, Kaufkurs je Stück | wie oben |
| CoinGecko-ID | optional, z. B. `bitcoin`. Manche Kürzel gibt es mehrfach; der Adapter nimmt dann den Coin mit der größten Marktkapitalisierung. Sicher geht's mit der ID aus der Adresse der Coin-Seite auf coingecko.com |

## Datenpunkte

```
depotcheck.0
├── stocks.<ISIN>          ein Kanal je Aktie/ETF/Fonds
│   ├── name, symbol, exchange, currency
│   ├── price              Kurs in Depotwährung
│   ├── changePercent      Veränderung heute in %
│   ├── change             Wertänderung heute
│   ├── quantity, value    Stückzahl, Wert
│   ├── buyPrice, cost     Kaufkurs je Stück, Kaufwert
│   ├── profit, profitPercent   Gewinn/Verlust
│   ├── time               Zeitpunkt des Kurses
│   └── error              leer, wenn alles passt
├── crypto.<KÜRZEL>        dasselbe je Coin (Veränderung = letzte 24 h)
├── total
│   ├── value, change, changePercent
│   ├── cost, profit, profitPercent   nur Positionen mit Kaufkurs
│   ├── stocksValue, cryptoValue
│   ├── json               Tabelle aller Positionen als JSON (reine Zahlen)
│   ├── stocksChange       Aktien & ETFs: Wertänderung heute (Währung), stocksChangePercent in %
│   ├── cryptoChange       Krypto: Wertänderung 24 h (Währung), cryptoChangePercent in %
│   ├── jsonVis            Tabelle als JSON, formatiert für VIS
│   ├── jsonVisStocks      dasselbe, nur Aktien & ETFs (Option)
│   ├── jsonVisCrypto      dasselbe, nur Krypto (Option)
│   ├── stocksTime         Zeitpunkt des neuesten Aktienkurses – nach Handelsende der Börsenschluss (Zeitstempel)
│   ├── stocksTimeText     dasselbe als Text: `17:35`, an einem anderen Tag `Mi 23.12. 17:35`
│   ├── chartDay, chartWeek   Diagrammdaten: Wert, letzte 24 h / 7 Tage
│   ├── chartDayPercent, chartWeekPercent   Diagrammdaten: Gewinn/Verlust in %
│   ├── jsonChartDay, jsonChartWeek   beide Kurven, fertig für das JSON Chart von Material Design
│   └── html               fertige Tabelle für VIS
└── info
    ├── connection, lastUpdate, lastError
    ├── refresh            Knopf: jetzt aktualisieren (höchstens einmal pro Minute)
    └── symbols            gefundene Kürzel (intern)
```

Kann ein Kurs nicht gelesen werden, bleiben die letzten Werte stehen und `error` nennt den Grund; die Summen rechnen mit den letzten bekannten Werten.

## VIS

Widget **basic – String (unescaped)** mit dem Objekt `depotcheck.0.total.html`. Die Tabelle übernimmt die Schrift des Widgets; Plus ist grün, Minus rot.

Für JSON-Tabellen-Widgets gibt es `depotcheck.0.total.jsonVis`: Die Spalten heißen schon richtig (Name, Art, Stück, Kurs, Wert, Heute, Gewinn/Verlust, G/V %), die Zahlen sind mit Einheit formatiert und – wenn in den Einstellungen eingeschaltet – per HTML in den Zellen eingefärbt und rechtsbündig, am Ende steht eine Summenzeile. Zeigt dein Widget den HTML-Code statt Farben, schalte „Farben als HTML in den Zellen“ aus. Im Reiter **VIS** der Einstellungen legst du fest, welche Spalten erscheinen und welche fett sind und wonach sortiert wird (nach den echten Zahlen, nicht nach dem Text), und kannst zusätzlich getrennte Tabellen für Aktien (`total.jsonVisStocks`) und Krypto (`total.jsonVisCrypto`) mit eigener Summenzeile erzeugen lassen. `total.json` bleibt unverändert mit den reinen Zahlen (für Skripte).

### Diagramme (Tag und Woche)

Der Adapter sammelt den Verlauf des ganzen Depots selbst, ein History-Adapter ist dafür nicht nötig. Jeder Abruf ergibt einen Punkt; die Punkte bleiben bei einem Neustart erhalten.

| Datenpunkt | Inhalt |
|---|---|
| `total.chartDay`, `total.chartWeek` | Wert des Depots, letzte 24 Stunden / 7 Tage |
| `total.chartDayPercent`, `total.chartWeekPercent` | Gewinn/Verlust in % (nur Positionen mit Kaufkurs), letzte 24 Stunden / 7 Tage |
| `total.jsonChartDay`, `total.jsonChartWeek` | beide Kurven in einem Diagramm, fertig für das Widget **JSON Chart** der Material-Design-Widgets |

Das Format der ersten vier ist `[{"ts": 1798444800000, "val": 12345.67}, …]`. Im Adapter **eCharts** den Datenpunkt als Datenquelle vom Typ JSON auswählen. Die Diagramme beginnen leer und füllen sich mit der Zeit. Bei Käufen oder Verkäufen springt der Wert – das ist dann keine Kursänderung. Das **Line History Chart** der Material-Design-Widgets liest kein JSON, es braucht einen History-Adapter (history, sql oder influxdb) am Datenpunkt, z. B. `total.value`. Für einzelne Positionen oder Gruppen (z. B. `total.cryptoValue`) einen History-Adapter für den Datenpunkt einschalten.

## Hinweis

Der Adapter zeigt nur Kurse aus öffentlichen Quellen. Sie können verzögert, unvollständig oder falsch sein. **Keine Anlageberatung.**
