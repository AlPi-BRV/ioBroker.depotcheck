'use strict';

/*
 * Prices of shares, ETFs and funds from Yahoo Finance (no account and no key needed).
 * - ISIN (or WKN) → Yahoo symbol via the search, e.g. IE00B4L5Y983 → EUNL.DE (Xetra)
 * - price, currency and previous close via the chart endpoint (one request per symbol)
 * - exchange rates via the pseudo symbols USDEUR=X etc.
 * Yahoo has no official API: everything is parsed defensively, missing values become null.
 */

const { HttpClient } = require('./http');

const BASE = 'https://query1.finance.yahoo.com';

/** Exchanges for the configuration: code as in the Yahoo search → symbol suffix */
const EXCHANGES = {
    GER: { suffix: '.DE', name: 'Xetra' },
    FRA: { suffix: '.F', name: 'Frankfurt' },
    STU: { suffix: '.SG', name: 'Stuttgart' },
    MUN: { suffix: '.MU', name: 'München' },
    BER: { suffix: '.BE', name: 'Berlin' },
    DUS: { suffix: '.DU', name: 'Düsseldorf' },
    HAM: { suffix: '.HM', name: 'Hamburg' },
    HAN: { suffix: '.HA', name: 'Hannover' },
    VIE: { suffix: '.VI', name: 'Wien' },
    EBS: { suffix: '.SW', name: 'SIX Swiss Exchange' },
    AMS: { suffix: '.AS', name: 'Euronext Amsterdam' },
    PAR: { suffix: '.PA', name: 'Euronext Paris' },
    LSE: { suffix: '.L', name: 'London' },
    US: { suffix: '', name: 'USA (NYSE/Nasdaq)' },
};

/** Fallback order when the wanted exchange does not list the security */
const FALLBACK = ['GER', 'FRA', 'STU', 'MUN', 'BER', 'DUS', 'HAM', 'US'];

const US_EXCHANGES = ['NMS', 'NYQ', 'NGM', 'NCM', 'ASE', 'PCX', 'BTS', 'NAS', 'NYS'];

const TYPES = ['EQUITY', 'ETF', 'MUTUALFUND'];

/** Currencies quoted in minor units (pence, cents) → main currency and factor */
const MINOR = { GBp: ['GBP', 100], GBX: ['GBP', 100], ZAc: ['ZAR', 100], ILA: ['ILS', 100] };

/**
 * Exchange code of a search result (US exchanges are combined to "US").
 *
 * @param {any} q quote of the search
 * @returns {string} code
 */
function exchangeOf(q) {
    const ex = String((q && q.exchange) || '');
    if (US_EXCHANGES.includes(ex) || (q && q.symbol && !String(q.symbol).includes('.') && ex.startsWith('N'))) {
        return 'US';
    }
    return ex;
}

/**
 * Picks the best symbol from the search results.
 *
 * @param {any[]} quotes search results
 * @param {string} wanted exchange code from the configuration ('' = any)
 * @returns {any|null} chosen quote
 */
function pickQuote(quotes, wanted) {
    const list = (Array.isArray(quotes) ? quotes : []).filter(
        q => q && q.symbol && (!q.quoteType || TYPES.includes(String(q.quoteType).toUpperCase())),
    );
    if (!list.length) {
        return null;
    }
    const order = wanted ? [wanted, ...FALLBACK.filter(e => e !== wanted)] : FALLBACK;
    for (const ex of order) {
        const hit = list.find(q => exchangeOf(q) === ex);
        if (hit) {
            return hit;
        }
        const suffix = EXCHANGES[ex] && EXCHANGES[ex].suffix;
        if (suffix) {
            const bySuffix = list.find(q => String(q.symbol).toUpperCase().endsWith(suffix));
            if (bySuffix) {
                return bySuffix;
            }
        }
    }
    return list[0];
}

/**
 * Current price and previous close from a chart answer.
 *
 * @param {any} body answer of /v8/finance/chart
 * @returns {{price: number|null, previous: number|null, currency: string, time: number|null, name: string, exchange: string}} values
 */
function parseChart(body) {
    const r = body && body.chart && Array.isArray(body.chart.result) ? body.chart.result[0] : null;
    if (!r || !r.meta) {
        const err = body && body.chart && body.chart.error;
        throw new Error(err && err.description ? err.description : 'no price in the answer');
    }
    const m = r.meta;
    let price = num(m.regularMarketPrice);
    const time = num(m.regularMarketTime);
    const ts = Array.isArray(r.timestamp) ? r.timestamp : [];
    const quote = r.indicators && Array.isArray(r.indicators.quote) ? r.indicators.quote[0] : null;
    const closes = quote && Array.isArray(quote.close) ? quote.close : [];

    // previous close: last daily close of a day before the day of the current price
    let previous = null;
    if (time && ts.length && closes.length) {
        const today = dayOf(time, m.gmtoffset);
        for (let i = Math.min(ts.length, closes.length) - 1; i >= 0; i--) {
            if (num(closes[i]) !== null && dayOf(ts[i], m.gmtoffset) < today) {
                previous = num(closes[i]);
                break;
            }
        }
    }
    if (previous === null) {
        previous = num(m.previousClose) ?? num(m.chartPreviousClose);
    }
    if (price === null) {
        for (let i = closes.length - 1; i >= 0; i--) {
            if (num(closes[i]) !== null) {
                price = num(closes[i]);
                break;
            }
        }
    }
    let currency = String(m.currency || '');
    if (MINOR[currency]) {
        const [main, f] = MINOR[currency];
        price = price === null ? null : price / f;
        previous = previous === null ? null : previous / f;
        currency = main;
    }
    return {
        price,
        previous,
        currency: currency.toUpperCase(),
        time: time ? time * 1000 : null,
        name: String(m.longName || m.shortName || ''),
        exchange: String(m.fullExchangeName || m.exchangeName || ''),
    };
}

/**
 * Day number (local day of the exchange).
 *
 * @param {number} sec epoch seconds
 * @param {number} [offset] offset of the exchange to UTC in seconds
 * @returns {number} day number
 */
function dayOf(sec, offset) {
    return Math.floor((sec + (Number(offset) || 0)) / 86400);
}

/**
 * @param {any} v value
 * @returns {number|null} finite number or null
 */
function num(v) {
    const n = typeof v === 'number' ? v : v === null || v === undefined || v === '' ? NaN : Number(v);
    return Number.isFinite(n) ? n : null;
}

class Yahoo {
    /**
     * @param {object} opts options
     * @param {number} [opts.timeout] timeout in ms
     * @param {Function} [opts.fetch] fetch implementation (tests)
     */
    constructor(opts = {}) {
        this.http = new HttpClient({
            source: 'Yahoo Finance',
            timeout: opts.timeout,
            fetch: opts.fetch,
            // without a browser-like User-Agent Yahoo often answers with 429
            headers: {
                'User-Agent':
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
            },
        });
    }

    /**
     * Finds the Yahoo symbol of an ISIN or WKN.
     *
     * @param {string} query ISIN or WKN
     * @param {string} exchange wanted exchange code
     * @returns {Promise<{symbol: string, name: string, exchange: string, type: string}|null>} found symbol
     */
    async findSymbol(query, exchange) {
        const url = `${BASE}/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=20&newsCount=0&listsCount=0`;
        const body = await this.http.getJson(url);
        const q = pickQuote(body && body.quotes, exchange);
        if (!q) {
            return null;
        }
        return {
            symbol: String(q.symbol),
            name: String(q.longname || q.shortname || ''),
            exchange: String(q.exchDisp || q.exchange || ''),
            type: String(q.quoteType || ''),
        };
    }

    /**
     * Price of one symbol.
     *
     * @param {string} symbol Yahoo symbol, e.g. EUNL.DE
     * @returns {Promise<ReturnType<typeof parseChart>>} values
     */
    async quote(symbol) {
        const url = `${BASE}/v8/finance/chart/${encodeURIComponent(symbol)}?range=5d&interval=1d&includePrePost=false`;
        return parseChart(await this.http.getJson(url));
    }

    /**
     * Exchange rate from one currency into another (1 from = x to).
     *
     * @param {string} from e.g. USD
     * @param {string} to e.g. EUR
     * @returns {Promise<{rate: number, previous: number|null}>} rate now and at the previous close
     */
    async rate(from, to) {
        if (from === to) {
            return { rate: 1, previous: 1 };
        }
        const q = await this.quote(`${from}${to}=X`);
        if (q.price === null || q.price <= 0) {
            throw new Error(`no exchange rate ${from} → ${to}`);
        }
        return { rate: q.price, previous: q.previous };
    }
}

module.exports = { Yahoo, EXCHANGES, pickQuote, parseChart, exchangeOf };
