'use strict';

/*
 * Crypto prices from CoinGecko.
 * - symbol (BTC, ETH …) → CoinGecko id (bitcoin, ethereum …) via the search; several coins can share a
 *   symbol, the one with the best market cap rank wins (can be overridden in the configuration)
 * - all prices in ONE request (/simple/price), so the interval hardly matters for the limit
 * - with a free Demo API key: 100 requests/min and 10,000 per month; without key the shared public limit applies
 */

const { HttpClient } = require('./http');

const BASE = 'https://api.coingecko.com/api/v3';

/**
 * Picks the coin for a symbol from the search answer.
 *
 * @param {any[]} coins search results
 * @param {string} symbol wanted symbol
 * @returns {any|null} coin
 */
function pickCoin(coins, symbol) {
    const s = String(symbol).trim().toLowerCase();
    const list = (Array.isArray(coins) ? coins : []).filter(c => c && c.id && String(c.symbol).toLowerCase() === s);
    if (!list.length) {
        return null;
    }
    const rank = c =>
        Number.isFinite(Number(c.market_cap_rank)) && c.market_cap_rank ? Number(c.market_cap_rank) : 1e9;
    return list.slice().sort((a, b) => rank(a) - rank(b))[0];
}

class CoinGecko {
    /**
     * @param {object} opts options
     * @param {string} [opts.apiKey] Demo API key (optional)
     * @param {number} [opts.timeout] timeout in ms
     * @param {Function} [opts.fetch] fetch implementation (tests)
     */
    constructor(opts = {}) {
        const headers = {};
        if (opts.apiKey) {
            headers['x-cg-demo-api-key'] = String(opts.apiKey).trim();
        }
        this.http = new HttpClient({ source: 'CoinGecko', timeout: opts.timeout, fetch: opts.fetch, headers });
    }

    /**
     * Finds the CoinGecko id of a symbol.
     *
     * @param {string} symbol e.g. BTC
     * @returns {Promise<{id: string, name: string}|null>} coin
     */
    async findId(symbol) {
        const body = await this.http.getJson(`${BASE}/search?query=${encodeURIComponent(String(symbol).trim())}`);
        const c = pickCoin(body && body.coins, symbol);
        return c ? { id: String(c.id), name: String(c.name || '') } : null;
    }

    /**
     * Prices of several coins in one request.
     *
     * @param {string[]} ids CoinGecko ids
     * @param {string} currency e.g. EUR
     * @returns {Promise<Record<string, {price: number|null, changePercent: number|null, time: number|null}>>} prices by id
     */
    async prices(ids, currency) {
        const out = {};
        if (!ids.length) {
            return out;
        }
        const cur = currency.toLowerCase();
        const url =
            `${BASE}/simple/price?ids=${encodeURIComponent(ids.join(','))}&vs_currencies=${cur}` +
            '&include_24hr_change=true&include_last_updated_at=true';
        const body = (await this.http.getJson(url)) || {};
        for (const id of ids) {
            const e = body[id];
            if (!e || typeof e[cur] !== 'number') {
                out[id] = { price: null, changePercent: null, time: null };
                continue;
            }
            const ch = e[`${cur}_24h_change`];
            out[id] = {
                price: e[cur],
                changePercent: typeof ch === 'number' && Number.isFinite(ch) ? ch : null,
                time: typeof e.last_updated_at === 'number' ? e.last_updated_at * 1000 : null,
            };
        }
        return out;
    }
}

module.exports = { CoinGecko, pickCoin };
