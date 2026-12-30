<img src="admin/depotcheck.png" alt="Depot check" width="96" align="right">

# ioBroker.depotcheck

[![NPM version](https://img.shields.io/npm/v/iobroker.depotcheck.svg)](https://www.npmjs.com/package/iobroker.depotcheck)
[![Downloads](https://img.shields.io/npm/dm/iobroker.depotcheck.svg)](https://www.npmjs.com/package/iobroker.depotcheck)
[![Number of Installations](https://iobroker.live/badges/depotcheck-installed.svg)](https://www.iobroker.net/#en/adapters)
[![Test and Release](https://github.com/AlPi-BRV/ioBroker.depotcheck/actions/workflows/test-and-release.yml/badge.svg)](https://github.com/AlPi-BRV/ioBroker.depotcheck/actions/workflows/test-and-release.yml)
[![License](https://img.shields.io/github/license/AlPi-BRV/ioBroker.depotcheck)](LICENSE)
[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-%E2%98%95-yellow)](https://buymeacoffee.com/alpi_brv)
[![PayPal](https://img.shields.io/badge/PayPal-Donate-00457C?logo=paypal)](https://paypal.me/AlPiBRV)

<a href="https://buymeacoffee.com/alpi_brv"><img src="admin/coffee.png" alt="Buy me a coffee" width="200"></a>
<a href="https://paypal.me/AlPiBRV"><img src="admin/paypal.png" alt="Coffee via PayPal" width="200"></a>

Shows the prices and the value of your **shares, ETFs, funds and crypto currencies** in ioBroker – a quick look whether your depot is up or down, not a trading tool.

🇩🇪 **[Deutsche Anleitung](docs/de/README.md)**

## Features

- **Shares, ETFs and funds** by **ISIN** (or WKN) – the adapter finds the symbol itself, e.g. `IE00B4L5Y983` → `EUNL.DE` (Xetra)
- **Crypto currencies** by **symbol** (`BTC`, `ETH`, `SOL` …)
- Per position: **price**, **change today** (crypto: last 24 h), **value** (price × quantity)
- With purchase price: **profit/loss** in money and percent
- **Totals** of the whole depot: value, change today, profit/loss
- Prices in other currencies (e.g. US shares in USD) are **converted** into the currency of the depot (EUR, USD, CHF or GBP)
- Ready-made **HTML table for VIS** and the same table as JSON
- **Charts**: course of the whole depot over the last 24 hours and 7 days as JSON, e.g. for eCharts
- Update every 10, 20, 30 or 60 minutes
- Only reads public prices – **no access to any bank or broker account**, no login needed

## Data sources

| What | Source | Key | Limits |
|---|---|---|---|
| Shares, ETFs, funds, exchange rates | [Yahoo Finance](https://finance.yahoo.com) | not needed | no official API, no fixed limit; one request per position and update |
| Crypto currencies | [CoinGecko](https://www.coingecko.com) | optional, free Demo API key | all coins in **one** request per update; with key 10,000 requests per month |

Prices of free sources are usually **delayed by about 15 minutes**. Yahoo Finance has no official API – if Yahoo changes something, the adapter may need an update.

## Configuration

### Tab "Depot"

- **Update interval**: 10, 20, 30 or 60 minutes
- **Currency of the depot**: all values are shown in this currency
- **Preferred exchange**: e.g. Xetra; if a security is not listed there, another German exchange is taken
- **CoinGecko Demo API key** (optional): works without key, but the public access is shared and often limited. Get a free key in the [CoinGecko developer dashboard](https://www.coingecko.com/en/developers/dashboard).

### Tab "Shares & ETFs"

One row per security:

| Column | |
|---|---|
| Active | switch a row off without deleting it |
| Name | optional, otherwise the name from the exchange |
| ISIN | e.g. `IE00B4L5Y983` – this is enough |
| WKN | only needed if there is no ISIN |
| Quantity | optional; without quantity only the price is shown |
| Purchase price per unit | optional, in the currency of the depot (average price if bought several times) |
| Yahoo symbol | optional, e.g. `EUNL.DE` – if the ISIN is not found or you want another exchange |

Decimal comma and point both work (`12,5` or `12.5`).

### Tab "Crypto"

| Column | |
|---|---|
| Symbol | e.g. `BTC` |
| Quantity, purchase price per unit | as above |
| CoinGecko id | optional, e.g. `bitcoin`. Several coins can share a symbol; the adapter takes the one with the biggest market cap. To be sure, enter the id from the address of the coin page on coingecko.com |

## Data points

```
depotcheck.0
├── stocks.<ISIN>          one channel per share/ETF/fund
│   ├── name, symbol, exchange, currency
│   ├── price              price in the currency of the depot
│   ├── changePercent      change today in %
│   ├── change             change of value today
│   ├── quantity, value
│   ├── buyPrice, cost     purchase price per unit, purchase value
│   ├── profit, profitPercent
│   ├── time               time of the price
│   └── error              empty when everything is fine
├── crypto.<SYMBOL>        same for every coin (change = last 24 h)
├── total
│   ├── value, change, changePercent
│   ├── cost, profit, profitPercent   only positions with purchase price
│   ├── stocksValue, cryptoValue
│   ├── json               table of all positions as JSON (raw numbers)
│   ├── stocksChange       shares & ETFs: change today (currency), stocksChangePercent in %
│   ├── cryptoChange       crypto: change in 24 h (currency), cryptoChangePercent in %
│   ├── jsonVis            table as JSON, formatted for VIS
│   ├── jsonVisStocks      same, shares & ETFs only (option)
│   ├── jsonVisCrypto      same, crypto only (option)
│   ├── stocksTime         time of the newest share price – after trading hours the close (timestamp)
│   ├── stocksTimeText     same as text: `17:35`, on another day `Wed 2026-12-23 17:35`
│   ├── chartDay, chartWeek   chart data: value, last 24 h / 7 days
│   ├── chartDayPercent, chartWeekPercent   chart data: profit/loss in %
│   ├── jsonChartDay, jsonChartWeek   value as chart, ready for the Material Design JSON Chart
│   └── html               ready-made table for VIS
└── info
    ├── connection, lastUpdate, lastError
    ├── refresh            button: update now (at most once per minute)
    └── symbols            found symbols (internal)
```

If a price cannot be read, the last known values stay and `error` shows the reason; the totals use the last known values.

## VIS

Use the widget **basic – String (unescaped)** with the object `depotcheck.0.total.html`. The table takes the font of the widget; positive values are green, negative red.

For JSON table widgets there is `depotcheck.0.total.jsonVis`: the columns already have names in the language of ioBroker (Name, Type, Qty, Price, Value, Today, Profit/loss, P/L %), numbers are formatted with unit, and – if switched on in the settings – colored and right-aligned via HTML in the cells, plus a total row at the end. If your widget shows the HTML code instead of colors, switch off "Colors as HTML in the cells". In the settings tab **VIS** you choose which columns are shown and which are bold and how the rows are sorted (by the real numbers, not the text), and you can additionally get separate tables for shares (`total.jsonVisStocks`) and crypto (`total.jsonVisCrypto`), each with its own total row. `total.json` stays unchanged with the raw numbers (for scripts).

### Charts (day and week)

The adapter collects the course of the whole depot itself, no history adapter is needed. Every update adds one point; the points survive a restart.

| Data point | Content |
|---|---|
| `total.chartDay`, `total.chartWeek` | value of the depot, last 24 hours / 7 days |
| `total.chartDayPercent`, `total.chartWeekPercent` | profit/loss in % (only positions with purchase price), last 24 hours / 7 days |
| `total.jsonChartDay`, `total.jsonChartWeek` | value of the depot, ready-made for the widget **JSON Chart** of the Material Design widgets |

The format of the first four is `[{"ts": 1798444800000, "val": 12345.67}, …]`. In the **eCharts** adapter choose the data point as data source of type JSON. The charts start empty and fill up over time. If you buy or sell, the value jumps – this is not a price change. The **Line History Chart** of the Material Design widgets does not read JSON, it needs a history adapter (history, sql or influxdb) on the data point, e.g. `total.value`. For single positions or groups (e.g. `total.cryptoValue`) switch on a history adapter for the data point.

## Disclaimer

This adapter only shows prices from public sources. They can be delayed, incomplete or wrong. It is **not an investment advice**.

## Trademarks

Yahoo is a trademark of Yahoo Inc., CoinGecko of Gecko Labs Pte. Ltd. This adapter is not affiliated with or endorsed by them.

## Changelog

<!--
    Placeholder for the next version (at the beginning of the line):
    ### **WORK IN PROGRESS**
-->
### 0.1.2 (2026-12-30)
- Data points of positions that are no longer configured are kept if they have custom settings (e.g. history)
- Role of the prices changed from `value.price` to the official role `value`
- Interval, timeout and waiting time are limited in the code as well
- Documentation in German linked in `io-package.json`
- Errors during an update can no longer restart the adapter

### 0.1.1 (2026-12-30)
- New data points for charts of the whole depot: `total.chartDay` / `total.chartWeek` (value) and `total.chartDayPercent` / `total.chartWeekPercent` (profit/loss in %), e.g. for eCharts; `total.jsonChartDay` / `total.jsonChartWeek` ready-made for the JSON Chart of the Material Design widgets
- New data points `total.stocksTime` / `total.stocksTimeText`: time of the last share price (after trading hours the close)
- Settings tab VIS uses the full width on phones

### 0.1.0 (2026-12-23)
- First version for public testing in the forum; no functional changes since 0.0.4
- Development: `@iobroker/adapter-dev` 2.0.0, TypeScript setting `moduleResolution` changed to `bundler`

### 0.0.4 (2026-12-19)
- New data points total.stocksChange / stocksChangePercent / cryptoChange / cryptoChangePercent (change today per group)
- Formatted table: optional column "Today" as amount (e.g. "Heute €"), so the total row shows the day change in € next to %
- Sorting also by quantity, price and today's change as amount
- Debug line with the size of the tables

### 0.0.3 (2026-12-18)
- New data point `total.jsonVis`: JSON table for VIS with column names (profit/loss in € and % in separate columns), formatted numbers, colors and total row (options in the new settings tab "VIS": columns to show, bold columns, sorting (name, quantity, price, value, today as amount or %, profit/loss), colors, total row, optionally separate tables `total.jsonVisStocks` / `total.jsonVisCrypto`)
- Tables: quantities and very small prices are shown shorter (display only, the data points keep all decimals)

### 0.0.2 (2026-12-17)
- PayPal button next to "Buy me a coffee"
- HTML table: first column is called "Name"

### 0.0.1 (2026-12-16)
- First version: prices of shares, ETFs and funds (by ISIN or WKN, Yahoo Finance) and crypto currencies (CoinGecko), value, change today and profit/loss per position and for the whole depot; HTML table for VIS

## License

MIT License

Copyright (c) 2026 Alexander Pietz <alex@1-5worlds.de>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
