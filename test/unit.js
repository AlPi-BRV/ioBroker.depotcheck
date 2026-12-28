'use strict';
// Unit tests of the helper modules with simulated API answers (no network needed)
const assert = require('node:assert');
const { describe, it } = require('mocha');
const { Yahoo, pickQuote, parseChart } = require('../lib/yahoo');
const { CoinGecko, pickCoin } = require('../lib/coingecko');
const { position, totals, parseNumber, isIsin, roundPrice } = require('../lib/portfolio');
const chartData = require('../lib/chart');
const { timeText, summaryHtml, summaryRows, summaryVisRows } = require('../lib/render');
const { POSITION_STATES, TOTAL_STATES, LANGS } = require('../lib/datapoints');
const { RateLimitError } = require('../lib/http');

/**
 * Fake fetch: path (without host) → body or function returning {status, body}.
 *
 * @param {Record<string, any>} routes routes
 */
function fakeFetch(routes) {
    const calls = [];
    const fn = async (url, opts) => {
        calls.push({ url, headers: opts.headers });
        const u = new URL(url);
        const route = routes[u.pathname];
        let status = 200;
        let body = route;
        if (typeof route === 'function') {
            const r = route(u);
            status = r.status || 200;
            body = r.body;
        } else if (route === undefined) {
            status = 404;
            body = { message: 'Not Found' };
        }
        return {
            status,
            ok: status >= 200 && status < 300,
            headers: new Map([['retry-after', '30']]),
            json: async () => body,
        };
    };
    fn.calls = calls;
    return fn;
}

const DAY = 86400;
/** chart answer with daily closes; last entry is "today" */
function chart(meta, closes, lastTime = 20000 * DAY + 15 * 3600) {
    const timestamp = closes.map((_, i) => lastTime - (closes.length - 1 - i) * DAY);
    return {
        chart: {
            result: [
                {
                    meta: { regularMarketTime: lastTime, gmtoffset: 3600, ...meta },
                    timestamp,
                    indicators: { quote: [{ close: closes }] },
                },
            ],
            error: null,
        },
    };
}

describe('lib/portfolio', () => {
    it('reads numbers with comma or point', () => {
        assert.strictEqual(parseNumber('12,5'), 12.5);
        assert.strictEqual(parseNumber('1.234,56'), 1234.56);
        assert.strictEqual(parseNumber('1,234.56'), 1234.56);
        assert.strictEqual(parseNumber(' 0.0125 '), 0.0125);
        assert.strictEqual(parseNumber('85,30 €'), 85.3);
        assert.strictEqual(parseNumber(7), 7);
        assert.strictEqual(parseNumber(''), null);
        assert.strictEqual(parseNumber('abc'), null);
        assert.strictEqual(parseNumber(undefined), null);
    });

    it('checks ISINs', () => {
        assert.ok(isIsin('IE00B4L5Y983'));
        assert.ok(isIsin('DE0007164600'));
        assert.ok(isIsin('US0378331005'));
        assert.ok(!isIsin('IE00B4L5Y984'));
        assert.ok(!isIsin('A0RPWH'));
    });

    it('calculates value, day change and profit', () => {
        const v = position({ price: 110, previous: 100, quantity: 10, buyPrice: 80 });
        assert.deepStrictEqual(v, {
            value: 1100,
            change: 100,
            changePercent: 10,
            cost: 800,
            profit: 300,
            profitPercent: 37.5,
        });
    });

    it('shows only the price without quantity', () => {
        const v = position({ price: 50, previous: 40, quantity: null, buyPrice: 30 });
        assert.strictEqual(v.value, null);
        assert.strictEqual(v.changePercent, 25);
        assert.strictEqual(v.profit, null);
    });

    it('sums up the depot; profit only over positions with purchase price', () => {
        const a = position({ price: 110, previous: 100, quantity: 10, buyPrice: 100 }); // 1100, +100, cost 1000
        const b = position({ price: 20, previous: 25, quantity: 10, buyPrice: null }); // 200, -50
        const c = position({ price: null, previous: null, quantity: 5, buyPrice: 1 });
        const t = totals([a, b, c]);
        assert.strictEqual(t.value, 1300);
        assert.strictEqual(t.change, 50);
        assert.strictEqual(t.changePercent, 4); // 50 / 1250
        assert.strictEqual(t.cost, 1000);
        assert.strictEqual(t.profit, 100);
        assert.strictEqual(t.profitPercent, 10);
    });

    it('rounds small prices with more decimals', () => {
        assert.strictEqual(roundPrice(123.456), 123.46);
        assert.strictEqual(roundPrice(1.234567), 1.2346);
        assert.strictEqual(roundPrice(0.0123456789), 0.012346);
        assert.strictEqual(roundPrice(null), null);
    });
});

describe('lib/yahoo', () => {
    const quotes = [
        { symbol: 'IUSQ.L', exchange: 'LSE', quoteType: 'ETF' },
        { symbol: 'EUNL.F', exchange: 'FRA', quoteType: 'ETF' },
        { symbol: 'EUNL.DE', exchange: 'GER', quoteType: 'ETF', longname: 'iShares Core MSCI World' },
        { symbol: 'XYZ', exchange: 'GER', quoteType: 'OPTION' },
    ];

    it('picks the wanted exchange', () => {
        assert.strictEqual(pickQuote(quotes, 'GER').symbol, 'EUNL.DE');
        assert.strictEqual(pickQuote(quotes, 'FRA').symbol, 'EUNL.F');
    });

    it('falls back to a German exchange', () => {
        assert.strictEqual(pickQuote(quotes, 'VIE').symbol, 'EUNL.DE');
        assert.strictEqual(pickQuote([{ symbol: 'AAPL', exchange: 'NMS', quoteType: 'EQUITY' }], 'GER').symbol, 'AAPL');
        assert.strictEqual(pickQuote([], 'GER'), null);
    });

    it('takes the previous close from the daily closes', () => {
        const q = parseChart(chart({ regularMarketPrice: 105, currency: 'EUR', longName: 'Test AG' }, [99, 100, 105]));
        assert.strictEqual(q.price, 105);
        assert.strictEqual(q.previous, 100);
        assert.strictEqual(q.currency, 'EUR');
        assert.strictEqual(q.name, 'Test AG');
    });

    it('uses meta.previousClose when there are no daily values', () => {
        const q = parseChart(chart({ regularMarketPrice: 10, previousClose: 8, currency: 'USD' }, []));
        assert.strictEqual(q.previous, 8);
    });

    it('converts pence to pounds', () => {
        const q = parseChart(chart({ regularMarketPrice: 250, currency: 'GBp' }, [240, 250]));
        assert.strictEqual(q.price, 2.5);
        assert.strictEqual(q.previous, 2.4);
        assert.strictEqual(q.currency, 'GBP');
    });

    it('throws on a chart error', () => {
        assert.throws(
            () => parseChart({ chart: { result: null, error: { description: 'No data found' } } }),
            /No data found/,
        );
    });

    it('finds the symbol and the price over HTTP', async () => {
        const f = fakeFetch({
            '/v1/finance/search': { quotes },
            '/v8/finance/chart/EUNL.DE': chart({ regularMarketPrice: 101.5, currency: 'EUR' }, [100, 101.5]),
            '/v8/finance/chart/USDEUR%3DX': chart({ regularMarketPrice: 0.9, currency: 'EUR' }, [0.92, 0.9]),
        });
        const y = new Yahoo({ fetch: f });
        const s = await y.findSymbol('IE00B4L5Y983', 'GER');
        assert.strictEqual(s.symbol, 'EUNL.DE');
        assert.strictEqual(s.name, 'iShares Core MSCI World');
        const q = await y.quote('EUNL.DE');
        assert.strictEqual(q.price, 101.5);
        const r = await y.rate('USD', 'EUR');
        assert.deepStrictEqual(r, { rate: 0.9, previous: 0.92 });
        assert.deepStrictEqual(await y.rate('EUR', 'EUR'), { rate: 1, previous: 1 });
        assert.ok(f.calls[0].headers['User-Agent'].startsWith('Mozilla'));
    });

    it('reports too many requests', async () => {
        const y = new Yahoo({ fetch: fakeFetch({ '/v8/finance/chart/X': () => ({ status: 429, body: {} }) }) });
        await assert.rejects(() => y.quote('X'), RateLimitError);
    });
});

describe('lib/coingecko', () => {
    it('takes the coin with the best rank for a symbol', () => {
        const coins = [
            { id: 'fake-btc', symbol: 'BTC', name: 'Fake', market_cap_rank: null },
            { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', market_cap_rank: 1 },
            { id: 'wrapped-bitcoin', symbol: 'WBTC', market_cap_rank: 20 },
        ];
        assert.strictEqual(pickCoin(coins, 'btc').id, 'bitcoin');
        assert.strictEqual(pickCoin(coins, 'ETH'), null);
    });

    it('reads all prices in one request and sends the API key', async () => {
        const f = fakeFetch({
            '/api/v3/simple/price': u => ({
                body: u.searchParams.get('ids') === 'bitcoin,ethereum,nothing' && {
                    bitcoin: { eur: 90000, eur_24h_change: 2.5, last_updated_at: 1700000000 },
                    ethereum: { eur: 3000 },
                },
            }),
        });
        const cg = new CoinGecko({ fetch: f, apiKey: 'abc' });
        const p = await cg.prices(['bitcoin', 'ethereum', 'nothing'], 'EUR');
        assert.strictEqual(p.bitcoin.price, 90000);
        assert.strictEqual(p.bitcoin.changePercent, 2.5);
        assert.strictEqual(p.bitcoin.time, 1700000000000);
        assert.strictEqual(p.ethereum.changePercent, null);
        assert.strictEqual(p.nothing.price, null);
        assert.strictEqual(f.calls.length, 1);
        assert.strictEqual(f.calls[0].headers['x-cg-demo-api-key'], 'abc');
    });

    it('finds the id over HTTP', async () => {
        const f = fakeFetch({
            '/api/v3/search': { coins: [{ id: 'solana', symbol: 'SOL', name: 'Solana', market_cap_rank: 5 }] },
        });
        const cg = new CoinGecko({ fetch: f });
        assert.deepStrictEqual(await cg.findId('sol'), { id: 'solana', name: 'Solana' });
        assert.strictEqual(f.calls[0].headers['x-cg-demo-api-key'], undefined);
    });
});

describe('lib/render', () => {
    const positions = [
        {
            kind: 'stock',
            id: 'IE00B4L5Y983',
            name: 'MSCI <World>',
            quantity: 10,
            price: 100,
            ...position({ price: 100, previous: 99, quantity: 10, buyPrice: 80 }),
        },
        {
            kind: 'crypto',
            id: 'BTC',
            name: 'Bitcoin',
            quantity: 0.5,
            price: 90000,
            error: 'old price',
            ...position({ price: 90000, previous: 91000, quantity: 0.5, buyPrice: null }),
        },
    ];

    it('builds the HTML table (escaped, German)', () => {
        const html = summaryHtml(positions, totals(positions), { lang: 'de', unit: '€', time: Date.now() });
        assert.ok(html.includes('MSCI &lt;World&gt;'));
        assert.ok(html.includes('Aktien &amp; ETFs'));
        assert.ok(html.includes('Krypto'));
        assert.ok(html.includes('1.000,00 €'));
        assert.ok(html.includes('⚠'));
    });

    it('shortens quantities and small prices only for display', () => {
        const { fmt, qtyDigits, priceDigits } = require('../lib/render');
        const q = v => fmt(v, 'de', { min: 0, max: qtyDigits(v) });
        const pr = v => fmt(v, 'de', { min: priceDigits(v), max: priceDigits(v) });
        assert.strictEqual(q(3378378.37837837), '3.378.378');
        assert.strictEqual(q(1816.07684536), '1.816');
        assert.strictEqual(q(317.063387), '317,0634');
        assert.strictEqual(q(0.04090889), '0,04090889');
        assert.strictEqual(q(14), '14');
        assert.strictEqual(pr(41770), '41.770,00');
        assert.strictEqual(pr(0.708248), '0,7082');
        assert.strictEqual(pr(0.0035123), '0,003512');
        assert.strictEqual(pr(0.0000035123), '0,000003512');
    });

    it('builds the JSON rows', () => {
        const rows = summaryRows(positions);
        assert.strictEqual(rows.length, 2);
        assert.strictEqual(rows[0].profit, 200);
        assert.strictEqual(rows[1].error, 'old price');
    });

    it('builds the formatted VIS rows (German, colors, total row)', () => {
        const rows = summaryVisRows(positions, totals(positions), { lang: 'de', unit: '€' });
        assert.strictEqual(rows.length, 3);
        assert.deepStrictEqual(Object.keys(rows[0]), [
            'Name',
            'Art',
            'Stück',
            'Kurs',
            'Wert',
            'Heute',
            'Gewinn/Verlust',
            'G/V %',
        ]);
        assert.strictEqual(rows[0].Name, 'MSCI &lt;World&gt;');
        assert.ok(rows[0].Wert.includes('1.000,00 €'));
        assert.ok(rows[0]['Gewinn/Verlust'].includes('#2e9e44'));
        assert.ok(rows[0]['Gewinn/Verlust'].includes('+200,00 €<'));
        assert.ok(rows[0]['G/V %'].includes('+25,00 %'));
        assert.ok(rows[2]['G/V %'].includes('#2e9e44'));
        assert.ok(rows[1].Heute.includes('#d33a2c'));
        assert.ok(rows[1].Name.includes('⚠'));
        assert.ok(rows[2].Name.includes('Gesamt'));
    });

    it('formatted VIS rows: chosen columns and bold', () => {
        const rows = summaryVisRows(positions, totals(positions), {
            lang: 'de',
            unit: '€',
            columns: ['name', 'value', 'profitPercent'],
            bold: ['value'],
        });
        assert.deepStrictEqual(Object.keys(rows[0]), ['Name', 'Wert', 'G/V %']);
        assert.ok(rows[0].Wert.includes('font-weight:600'));
        assert.ok(!rows[0]['G/V %'].includes('font-weight'));
        assert.ok(rows[2]['G/V %'].includes('font-weight:600'));
    });

    it('sorts positions (missing values last, groups or mixed)', () => {
        const { sortPositions } = require('../lib/render');
        const list = [
            { kind: 'stock', name: 'B', value: 10, profit: null },
            { kind: 'crypto', name: 'C', value: 50, profit: 5 },
            { kind: 'stock', name: 'A', value: 30, profit: -3 },
        ];
        const names = l => l.map(p => p.name).join('');
        assert.strictEqual(names(sortPositions(list, {})), 'BAC');
        assert.strictEqual(names(sortPositions(list, { sort: 'value', sortDesc: true })), 'ABC');
        assert.strictEqual(names(sortPositions(list, { sort: 'value', sortDesc: true, sortMixed: true })), 'CAB');
        assert.strictEqual(names(sortPositions(list, { sort: 'profit', sortMixed: true })), 'ACB');
        assert.strictEqual(names(sortPositions(list, { sort: 'name' })), 'ABC');
        const more = [
            { kind: 'stock', name: 'X', quantity: 5, price: 3, change: -2 },
            { kind: 'stock', name: 'Y', quantity: 50, price: 1, change: 7 },
            { kind: 'stock', name: 'Z', quantity: 1, price: 900, change: null },
        ];
        assert.strictEqual(names(sortPositions(more, { sort: 'qty', sortDesc: true })), 'YXZ');
        assert.strictEqual(names(sortPositions(more, { sort: 'price' })), 'YXZ');
        assert.strictEqual(names(sortPositions(more, { sort: 'dayValue', sortDesc: true })), 'YXZ');
    });

    it('time as text (today only the time)', () => {
        const ts = new Date(2026, 11, 23, 17, 35).getTime();
        assert.strictEqual(timeText(ts, 'de', new Date(2026, 11, 23, 20, 0).getTime()), '17:35');
        assert.strictEqual(timeText(ts, 'de', new Date(2026, 11, 28, 8, 0).getTime()), 'Mi 23.12. 17:35');
        assert.strictEqual(timeText(ts, 'en', new Date(2026, 11, 28, 8, 0).getTime()), 'Wed 2026-12-23 17:35');
        assert.strictEqual(timeText(null, 'de'), '');
    });

    it('optional column Today (amount) and its total', () => {
        const rows = summaryVisRows(positions, totals(positions), {
            lang: 'de',
            unit: '€',
            colors: false,
            columns: ['name', 'dayValue', 'day'],
        });
        assert.deepStrictEqual(Object.keys(rows[0]), ['Name', 'Heute €', 'Heute']);
        assert.strictEqual(rows[0]['Heute €'], '+10,00 €');
        assert.strictEqual(rows[1]['Heute €'], '-500,00 €');
        assert.strictEqual(rows[2]['Heute €'], '-490,00 €');
        assert.ok(
            !Object.keys(summaryVisRows(positions, totals(positions), { lang: 'de', unit: '€' })[0]).includes(
                'Heute €',
            ),
        );
    });

    it('builds the formatted VIS rows without HTML and without total row', () => {
        const rows = summaryVisRows(positions, totals(positions), {
            lang: 'en',
            unit: '€',
            colors: false,
            totalRow: false,
        });
        assert.strictEqual(rows.length, 2);
        assert.strictEqual(rows[0].Name, 'MSCI <World>');
        assert.strictEqual(rows[0].Value, '1,000.00 €');
        assert.strictEqual(rows[0]['Profit/loss'], '+200.00 €');
        assert.strictEqual(rows[0]['P/L %'], '+25.00 %');
        assert.strictEqual(rows[1]['Profit/loss'], '–');
        assert.strictEqual(rows[1]['P/L %'], '–');
        assert.ok(!JSON.stringify(rows).includes('<span'));
    });
});

describe('lib/chart', () => {
    const { restorePoints, addPoint, since, DAY, WEEK } = chartData;
    const now = 1800000000000;
    it('adds points and keeps one week', () => {
        let list = [];
        for (let ts = now - 8 * DAY; ts <= now; ts += 10 * 60 * 1000) {
            list = addPoint(list, ts, 100);
        }
        assert.strictEqual(list.length, 7 * 144 + 1);
        assert.strictEqual(list[0].ts, now - WEEK);
        assert.strictEqual(since(list, now - DAY).length, 145);
        assert.strictEqual(addPoint(list, now, null).length, list.length);
    });

    it('builds the data for the Material Design JSON Chart', () => {
        const { materialChart } = chartData;
        const c = materialChart([{ ts: now, val: 100 }], [{ ts: now, val: -5 }], { lang: 'de', unit: '€' });
        assert.deepStrictEqual(
            c.graphs.map(g => [g.legendText, g.data[0], g.yAxis_position, g.datalabel_show]),
            [
                ['Wert', { t: now, y: 100 }, 'left', false],
                ['Gewinn/Verlust %', { t: now, y: -5 }, 'right', false],
            ],
        );
        assert.strictEqual(materialChart([{ ts: now, val: 1 }], [], { lang: 'en', unit: '€' }).graphs.length, 1);
        const week = [
            { ts: now - WEEK, val: 1 },
            { ts: now, val: 2 },
        ];
        assert.strictEqual(materialChart(week, [], { lang: 'de', unit: '€' }).graphs[0].xAxis_time_unit, 'day');
        assert.strictEqual(c.graphs[0].xAxis_time_unit, undefined);
        assert.deepStrictEqual(materialChart([], [], { lang: 'en', unit: '€' }), { graphs: [] });
    });

    it('restores saved points and ignores unusable ones', () => {
        const saved = [
            { ts: now - 1000, val: 2 },
            { ts: now - 2000, val: -1.5 },
            { ts: now - WEEK - 1, val: 9 },
            { ts: now + 1000, val: 9 },
            { ts: now, val: null },
            null,
        ];
        assert.deepStrictEqual(restorePoints(JSON.stringify(saved), now), [
            { ts: now - 2000, val: -1.5 },
            { ts: now - 1000, val: 2 },
        ]);
        for (const bad of [null, '', '{', '{}', '5']) {
            assert.deepStrictEqual(restorePoints(bad, now), []);
        }
    });
});

describe('lib/datapoints', () => {
    it('has names in all languages', () => {
        for (const def of [...Object.values(POSITION_STATES), ...Object.values(TOTAL_STATES)]) {
            assert.strictEqual(def.names.length, LANGS.length, JSON.stringify(def.names));
        }
    });
});
