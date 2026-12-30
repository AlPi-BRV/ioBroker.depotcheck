'use strict';

/*
 * ioBroker.depotcheck – prices and value of your shares, ETFs, funds and crypto currencies
 * - shares/ETFs/funds by ISIN (or WKN) from Yahoo Finance, prices converted into the depot currency
 * - crypto currencies by symbol (BTC, ETH …) from CoinGecko, all coins in one request
 * - per position: price, change today, value; with purchase price also profit/loss in money and percent
 * - totals of the whole depot and a ready-made HTML table for VIS
 * Only reads prices – the adapter has no access to any bank or broker account.
 */

const utils = require('@iobroker/adapter-core');
const { Yahoo, EXCHANGES } = require('./lib/yahoo');
const { CoinGecko } = require('./lib/coingecko');
const { RateLimitError } = require('./lib/http');
const { position, totals, roundPrice, parseNumber, isIsin } = require('./lib/portfolio');
const { POSITION_STATES, TOTAL_STATES, TOP, common, CURRENCY_SIGN } = require('./lib/datapoints');
const { restorePoints, addPoint, since, materialChart, DAY } = require('./lib/chart');
const {
    VIS_COLUMNS,
    VIS_HIDDEN_DEFAULT,
    VIS_BOLD_DEFAULT,
    summaryRows,
    summaryVisRows,
    summaryHtml,
    timeText,
} = require('./lib/render');

const INTERVALS = [10, 20, 30, 60]; // minutes
const REFRESH_PAUSE = 60 * 1000; // manual refresh at most once per minute
const REQUEST_PAUSE = 300; // ms between two Yahoo requests
const MAX_DELAY = 24 * 60 * 60 * 1000; // longest time until the next update

/**
 * Number from the configuration within its limits (the check in the admin alone is not enough).
 *
 * @param {any} value configured value
 * @param {number} def default for missing or invalid values
 * @param {number} min lower limit
 * @param {number} max upper limit
 * @returns {number} usable number
 */
function limited(value, def, min, max) {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? Math.min(Math.max(n, min), max) : def;
}

class Depotcheck extends utils.Adapter {
    /** @param {Partial<utils.AdapterOptions>} [options] adapter options */
    constructor(options) {
        super({ ...options, name: 'depotcheck' });
        this.on('ready', this.onReady.bind(this));
        this.on('stateChange', this.onStateChange.bind(this));
        this.on('unload', this.onUnload.bind(this));
        this.timer = null;
        this.busy = false;
        this.lastRun = 0;
        this.pausedUntil = 0;
        /** found symbols / coin ids: key → info (kept in info.symbols) */
        this.symbols = {};
        /** points of the last 7 days for the charts (kept in total.chartWeek / chartWeekPercent) */
        this.chartValue = [];
        this.chartPercent = [];
        /** object ids created in this run of the adapter */
        this.created = new Set();
        /** no longer configured positions that stay because of user settings (logged only once) */
        this.kept = new Set();
        this.stopped = false;
        this.language = 'en';
    }

    async onReady() {
        const c = this.config;
        this.interval = limited(c.interval, 30, INTERVALS[0], INTERVALS[INTERVALS.length - 1]);
        this.currency = String(c.currency || 'EUR').toUpperCase();
        this.exchange = EXCHANGES[c.exchange] ? c.exchange : 'GER';
        const timeout = limited(c.timeout, 15, 3, 120) * 1000;
        this.yahoo = new Yahoo({ timeout });
        this.coingecko = new CoinGecko({ timeout, apiKey: c.cgApiKey || '' });

        try {
            const sys = await this.getForeignObjectAsync('system.config');
            this.language = sys && sys.common && sys.common.language === 'de' ? 'de' : 'en';
        } catch {
            // default en
        }
        try {
            const st = await this.getStateAsync('info.symbols');
            this.symbols = st && st.val ? JSON.parse(String(st.val)) : {};
        } catch {
            this.symbols = {};
        }

        await this.loadCharts();

        await this.setStateAsync('info.connection', false, true);
        this.subscribeStates('info.refresh');

        const stocks = this.stockRows(true);
        const coins = this.cryptoRows(true);
        if (!stocks.length && !coins.length) {
            this.log.warn(
                'No positions configured – please enter shares/ETFs (ISIN) or crypto currencies in the configuration',
            );
        }
        this.log.info(
            `${stocks.length} share/ETF position(s) and ${coins.length} crypto position(s), update every ${this.interval} min, currency ${this.currency}`,
        );
        if (coins.length && !c.cgApiKey) {
            this.log.info(
                'Tip: a free CoinGecko Demo API key (coingecko.com/en/developers/dashboard) makes the crypto prices more reliable',
            );
        }
        await this.run();
    }

    /**
     * Active share/ETF rows of the configuration.
     *
     * @param {boolean} [warn] log invalid entries (only once at the start)
     */
    stockRows(warn = false) {
        const rows = [];
        const seen = new Set();
        for (const r of Array.isArray(this.config.stocks) ? this.config.stocks : []) {
            if (!r || r.active === false) {
                continue;
            }
            const isin = String(r.isin || '')
                .trim()
                .toUpperCase();
            const wkn = String(r.wkn || '')
                .trim()
                .toUpperCase();
            const symbol = String(r.symbol || '').trim();
            if (!isin && !wkn && !symbol) {
                continue;
            }
            if (warn && isin && !isIsin(isin)) {
                this.log.warn(`"${isin}" is not a valid ISIN – please check the entry`);
            }
            const id = this.cleanId(isin || wkn || symbol.toUpperCase());
            if (seen.has(id)) {
                warn && this.log.warn(`${id} is entered twice – only the first entry is used`);
                continue;
            }
            seen.add(id);
            rows.push({
                id,
                isin,
                wkn,
                symbol,
                label: String(r.name || '').trim(),
                quantity: parseNumber(r.quantity),
                buyPrice: parseNumber(r.buyPrice),
            });
        }
        return rows;
    }

    /**
     * Active crypto rows of the configuration.
     *
     * @param {boolean} [warn] log duplicate entries (only once at the start)
     */
    cryptoRows(warn = false) {
        const rows = [];
        const seen = new Set();
        for (const r of Array.isArray(this.config.crypto) ? this.config.crypto : []) {
            if (!r || r.active === false) {
                continue;
            }
            const symbol = String(r.symbol || '')
                .trim()
                .toUpperCase();
            const coinId = String(r.coinId || '')
                .trim()
                .toLowerCase();
            if (!symbol && !coinId) {
                continue;
            }
            const id = this.cleanId(symbol || coinId.toUpperCase());
            if (seen.has(id)) {
                warn && this.log.warn(`${id} is entered twice – only the first entry is used`);
                continue;
            }
            seen.add(id);
            rows.push({
                id,
                symbol,
                coinId,
                label: String(r.name || '').trim(),
                quantity: parseNumber(r.quantity),
                buyPrice: parseNumber(r.buyPrice),
            });
        }
        return rows;
    }

    /**
     * @param {string} s text
     * @returns {string} usable object id part
     */
    cleanId(s) {
        return String(s).replace(this.FORBIDDEN_CHARS, '_').replace(/[.\s]/g, '_');
    }

    schedule() {
        if (this.stopped) {
            return;
        }
        this.timer && this.clearTimeout(this.timer);
        let delay = this.interval * 60 * 1000;
        if (this.pausedUntil > Date.now()) {
            delay = Math.max(delay, this.pausedUntil - Date.now() + 5000);
        }
        this.timer = this.setTimeout(() => this.run(), Math.min(delay, MAX_DELAY));
    }

    /** One update; never rejects (called from the timer and the state change handler). */
    async run() {
        try {
            await this.poll();
        } catch (e) {
            this.log.error(`Update failed: ${e.message}`);
        }
    }

    async poll() {
        if (this.busy) {
            return;
        }
        this.busy = true;
        this.lastRun = Date.now();
        const errors = [];
        let ok = 0;
        let failed = 0;
        try {
            const stocks = await this.updateStocks(this.stockRows(), errors);
            const coins = await this.updateCrypto(this.cryptoRows(), errors);
            const all = [...stocks, ...coins];
            ok = all.filter(p => p.price !== null).length;
            failed = all.length - ok;

            await this.writeTotals(stocks, coins, ok > 0);
            await this.cleanup(new Set([...stocks.map(p => `stocks.${p.id}`), ...coins.map(p => `crypto.${p.id}`)]));
            await this.setStateAsync('info.symbols', JSON.stringify(this.symbols), true);

            const connected = all.length === 0 || ok > 0;
            await this.setStateAsync('info.connection', connected, true);
            if (ok > 0) {
                await this.setStateAsync('info.lastUpdate', Date.now(), true);
            }
            await this.setStateAsync('info.lastError', errors.join(' | '), true);
            this.log.debug(
                `${ok} price(s) updated, ${failed} without price; requests so far: Yahoo ${this.yahoo.http.requests}, CoinGecko ${this.coingecko.http.requests}`,
            );
        } catch (e) {
            this.log.error(`Update failed: ${e.message}`);
            await this.setStateAsync('info.connection', false, true);
            await this.setStateAsync('info.lastError', e.message, true);
        } finally {
            this.busy = false;
            this.schedule();
        }
    }

    /**
     * Prices of all shares/ETFs/funds.
     *
     * @param {any[]} rows configuration rows
     * @param {string[]} errors collected error texts
     * @returns {Promise<any[]>} positions with values
     */
    async updateStocks(rows, errors) {
        const out = [];
        const rates = new Map();
        let first = true;
        for (const r of rows) {
            if (!first) {
                await this.sleep(REQUEST_PAUSE);
            }
            first = false;
            const p = {
                kind: 'stock',
                id: r.id,
                name: r.label,
                symbol: r.symbol,
                exchange: '',
                currency: '',
                quantity: r.quantity,
                buyPrice: r.buyPrice,
                price: null,
                previous: null,
                time: null,
                error: '',
            };
            try {
                const found = await this.resolveStock(r);
                p.symbol = found.symbol;
                p.exchange = found.exchange || '';
                const q = await this.yahoo.quote(found.symbol);
                if (q.price === null) {
                    throw new Error(`no price for ${found.symbol}`);
                }
                p.name = r.label || q.name || found.name || r.id;
                p.exchange = q.exchange || p.exchange;
                p.currency = q.currency || this.currency;
                let rate = { rate: 1, previous: 1 };
                if (p.currency !== this.currency) {
                    if (!rates.has(p.currency)) {
                        rates.set(p.currency, await this.yahoo.rate(p.currency, this.currency));
                        await this.sleep(REQUEST_PAUSE);
                    }
                    rate = rates.get(p.currency);
                }
                p.price = q.price * rate.rate;
                p.previous = q.previous !== null ? q.previous * (rate.previous || rate.rate) : null;
                p.time = q.time;
            } catch (e) {
                if (e instanceof RateLimitError) {
                    this.pause(e);
                }
                p.error = e.message;
                errors.push(`${r.id}: ${e.message}`);
                this.log.warn(`${r.id}: ${e.message}`);
                // keep the last known name
                p.name = p.name || (this.symbols[`stock:${r.id}`] && this.symbols[`stock:${r.id}`].name) || r.id;
            }
            out.push(await this.writePosition('stocks', p));
        }
        return out;
    }

    /**
     * Yahoo symbol of a configuration row (cached in info.symbols).
     *
     * @param {any} r configuration row
     * @returns {Promise<{symbol: string, name: string, exchange: string}>} symbol
     */
    async resolveStock(r) {
        if (r.symbol) {
            return { symbol: r.symbol, name: '', exchange: '' };
        }
        const key = `stock:${r.id}`;
        const query = r.isin || r.wkn;
        const cached = this.symbols[key];
        if (cached && cached.query === query && cached.wanted === this.exchange && cached.symbol) {
            return cached;
        }
        const found = await this.yahoo.findSymbol(query, this.exchange);
        if (!found) {
            throw new Error(
                `${query} not found at Yahoo Finance – please enter the Yahoo symbol in the configuration (e.g. EUNL.DE)`,
            );
        }
        const wantedSuffix = EXCHANGES[this.exchange].suffix;
        const atWanted =
            this.exchange === 'US' ? !found.symbol.includes('.') : found.symbol.toUpperCase().endsWith(wantedSuffix);
        this.log.info(
            `${query} → ${found.symbol} (${found.name || '?'}, ${found.exchange || '?'})${atWanted ? '' : ` – not listed at ${EXCHANGES[this.exchange].name}`}`,
        );
        this.symbols[key] = { ...found, query, wanted: this.exchange };
        return this.symbols[key];
    }

    /**
     * Prices of all crypto currencies.
     *
     * @param {any[]} rows configuration rows
     * @param {string[]} errors collected error texts
     * @returns {Promise<any[]>} positions with values
     */
    async updateCrypto(rows, errors) {
        if (!rows.length) {
            return [];
        }
        const ids = new Map();
        const rowErrors = new Map();
        for (const r of rows) {
            try {
                ids.set(r.id, await this.resolveCoin(r));
            } catch (e) {
                if (e instanceof RateLimitError) {
                    this.pause(e);
                }
                rowErrors.set(r.id, e.message);
            }
        }
        let prices = {};
        let globalError = '';
        const list = [...new Set([...ids.values()].map(c => c.id))];
        try {
            prices = await this.coingecko.prices(list, this.currency);
        } catch (e) {
            if (e instanceof RateLimitError) {
                this.pause(e);
            }
            globalError = e.message;
        }
        const out = [];
        for (const r of rows) {
            const coin = ids.get(r.id);
            const p = {
                kind: 'crypto',
                id: r.id,
                name: r.label || (coin && coin.name) || r.id,
                symbol: r.symbol || (coin && coin.id) || '',
                quantity: r.quantity,
                buyPrice: r.buyPrice,
                price: null,
                previous: null,
                time: null,
                error: rowErrors.get(r.id) || globalError,
            };
            const e = coin && prices[coin.id];
            if (e && e.price !== null) {
                p.price = e.price;
                p.previous =
                    e.changePercent !== null && e.changePercent > -100 ? e.price / (1 + e.changePercent / 100) : null;
                p.time = e.time;
            } else if (!p.error) {
                p.error = `no price for ${coin ? coin.id : r.id}`;
            }
            if (p.error) {
                errors.push(`${r.id}: ${p.error}`);
                this.log.warn(`${r.id}: ${p.error}`);
            }
            out.push(await this.writePosition('crypto', p));
        }
        return out;
    }

    /**
     * CoinGecko id of a configuration row (cached in info.symbols).
     *
     * @param {any} r configuration row
     * @returns {Promise<{id: string, name: string}>} coin
     */
    async resolveCoin(r) {
        if (r.coinId) {
            const cachedName = this.symbols[`crypto:${r.id}`] && this.symbols[`crypto:${r.id}`].name;
            return { id: r.coinId, name: cachedName || '' };
        }
        const key = `crypto:${r.id}`;
        const cached = this.symbols[key];
        if (cached && cached.query === r.symbol && cached.id) {
            return cached;
        }
        const found = await this.coingecko.findId(r.symbol);
        if (!found) {
            throw new Error(`${r.symbol} not found at CoinGecko – please enter the CoinGecko id (e.g. bitcoin)`);
        }
        this.log.info(`${r.symbol} → CoinGecko "${found.id}" (${found.name})`);
        this.symbols[key] = { ...found, query: r.symbol };
        return this.symbols[key];
    }

    /**
     * Pause after "too many requests".
     *
     * @param {RateLimitError} e error
     */
    pause(e) {
        const ms = Math.max((e.retryAfter || 0) * 1000, 5 * 60 * 1000);
        this.pausedUntil = Math.max(this.pausedUntil, Date.now() + ms);
    }

    /**
     * @param {number} ms milliseconds
     * @returns {Promise<void>} resolves after the time
     */
    sleep(ms) {
        return new Promise(resolve => this.setTimeout(() => resolve(undefined), ms));
    }

    /**
     * Creates the objects (once per adapter run) and sets a state.
     *
     * @param {string} id object id
     * @param {any} def definition
     * @param {any} val value
     */
    async put(id, def, val) {
        if (!this.created.has(id)) {
            await this.extendObjectAsync(id, { type: 'state', common: common(def, this.currency), native: {} });
            this.created.add(id);
        }
        await this.setStateChangedAsync(id, val === undefined ? null : val, true);
    }

    /**
     * Writes all values of one position.
     *
     * @param {'stocks'|'crypto'} top top channel
     * @param {any} p position
     * @returns {Promise<any>} position with calculated values
     */
    async writePosition(top, p) {
        const v = position(p);
        const full = { ...p, ...v, price: roundPrice(p.price) };
        const base = `${top}.${p.id}`;
        if (!this.created.has(top)) {
            await this.extendObjectAsync(top, { type: 'folder', common: { name: TOP[top] }, native: {} });
            this.created.add(top);
        }
        if (!this.created.has(base)) {
            await this.extendObjectAsync(base, { type: 'channel', common: { name: p.name || p.id }, native: {} });
            this.created.add(base);
        }
        for (const [key, def] of Object.entries(POSITION_STATES)) {
            if (def.stocksOnly && top !== 'stocks') {
                continue;
            }
            // with an error the last known price stays, only error is set
            if (p.price === null && !['name', 'symbol', 'quantity', 'buyPrice', 'error'].includes(key)) {
                continue;
            }
            await this.put(`${base}.${key}`, def, full[key] === undefined ? null : full[key]);
        }
        if (p.price === null) {
            // values from the last successful run for the totals
            const last = await this.lastValues(base);
            return { ...full, ...last, error: p.error };
        }
        return full;
    }

    /**
     * Last known values of a position (when the current price is missing).
     *
     * @param {string} base channel id
     * @returns {Promise<any>} values
     */
    async lastValues(base) {
        const out = {};
        for (const k of ['price', 'value', 'change', 'changePercent', 'cost', 'profit', 'profitPercent']) {
            try {
                const st = await this.getStateAsync(`${base}.${k}`);
                out[k] = st && typeof st.val === 'number' ? st.val : null;
            } catch {
                out[k] = null;
            }
        }
        return out;
    }

    /**
     * Reads the saved chart points, so the charts continue after a restart.
     * After a change of the depot currency the old values no longer fit and are dropped (percent stays).
     */
    async loadCharts() {
        const now = Date.now();
        try {
            const obj = await this.getObjectAsync('total.value');
            const unit = CURRENCY_SIGN[this.currency] || this.currency;
            if (obj && obj.common.unit === unit) {
                const st = await this.getStateAsync('total.chartWeek');
                this.chartValue = restorePoints(st && st.val, now);
            }
            const st = await this.getStateAsync('total.chartWeekPercent');
            this.chartPercent = restorePoints(st && st.val, now);
        } catch (e) {
            this.log.debug(`Saved chart points not readable: ${e.message}`);
        }
    }

    /**
     * Time of the newest share price: during trading hours the current price, afterwards the close.
     * Without any new price the last known time stays.
     *
     * @param {any[]} stocks share positions
     * @returns {Promise<number|null>} time
     */
    async lastStocksTime(stocks) {
        const times = stocks.map(p => p.time).filter(t => Number.isFinite(t) && t > 0);
        if (times.length || !stocks.length) {
            return times.length ? Math.max(...times) : null;
        }
        const st = await this.getStateAsync('total.stocksTime');
        return st && typeof st.val === 'number' ? st.val : null;
    }

    /**
     * Totals, JSON and HTML table.
     *
     * @param {any[]} stocks share positions
     * @param {any[]} coins crypto positions
     * @param {boolean} fresh at least one new price – only then the charts get a new point
     */
    async writeTotals(stocks, coins, fresh) {
        if (!this.created.has('total')) {
            await this.extendObjectAsync('total', { type: 'channel', common: { name: TOP.total }, native: {} });
            this.created.add('total');
        }
        const all = [...stocks, ...coins];
        const t = totals(all);
        const ts = totals(stocks);
        const tc = totals(coins);
        const unit = CURRENCY_SIGN[this.currency] || this.currency;
        const cfg = this.config;
        const vis = {
            lang: this.language,
            unit,
            colors: cfg.jsonVisColors !== false,
            totalRow: cfg.jsonVisTotal !== false,
            // missing keys (older configuration) = default
            columns: VIS_COLUMNS.filter(c => cfg[`visShow_${c}`] ?? !VIS_HIDDEN_DEFAULT.includes(c)),
            bold: VIS_COLUMNS.filter(c => cfg[`visBold_${c}`] ?? VIS_BOLD_DEFAULT.includes(c)),
            sort: cfg.jsonVisSort || '',
            sortDesc: !!cfg.jsonVisSortDesc,
            sortMixed: !!cfg.jsonVisSortMixed,
        };
        const now = Date.now();
        const point = fresh && t.value > 0;
        this.chartValue = addPoint(this.chartValue, now, point ? t.value : null);
        this.chartPercent = addPoint(this.chartPercent, now, point ? t.profitPercent : null);
        const dayValue = since(this.chartValue, now - DAY);
        const dayPercent = since(this.chartPercent, now - DAY);
        const stocksTime = await this.lastStocksTime(stocks);
        const chartOpts = { lang: this.language, unit };
        const values = {
            ...t,
            stocksTime,
            stocksTimeText: timeText(stocksTime, this.language, now),
            chartDay: JSON.stringify(dayValue),
            chartWeek: JSON.stringify(this.chartValue),
            chartDayPercent: JSON.stringify(dayPercent),
            chartWeekPercent: JSON.stringify(this.chartPercent),
            jsonChartDay: JSON.stringify(materialChart(dayValue, chartOpts)),
            jsonChartWeek: JSON.stringify(materialChart(this.chartValue, chartOpts)),
            stocksValue: ts.value,
            stocksChange: ts.change,
            stocksChangePercent: ts.changePercent,
            cryptoValue: tc.value,
            cryptoChange: tc.change,
            cryptoChangePercent: tc.changePercent,
            json: JSON.stringify(summaryRows(all)),
            jsonVis: this.config.jsonVis === false ? '[]' : JSON.stringify(summaryVisRows(all, t, vis)),
            jsonVisStocks:
                this.config.jsonVis === false || !this.config.jsonVisSplit
                    ? '[]'
                    : JSON.stringify(summaryVisRows(stocks, ts, vis)),
            jsonVisCrypto:
                this.config.jsonVis === false || !this.config.jsonVisSplit
                    ? '[]'
                    : JSON.stringify(summaryVisRows(coins, tc, vis)),
            html:
                this.config.html === false
                    ? ''
                    : summaryHtml(all, t, {
                          lang: this.language,
                          unit,
                          time: Date.now(),
                      }),
        };
        for (const [key, def] of Object.entries(TOTAL_STATES)) {
            await this.put(`total.${key}`, def, values[key]);
        }
        this.log.debug(
            `tables: jsonVis ${values.jsonVis.length} chars, jsonVisStocks ${values.jsonVisStocks.length}, jsonVisCrypto ${values.jsonVisCrypto.length} (split ${this.config.jsonVisSplit ? 'on' : 'off'})`,
        );
    }

    /**
     * Removes the objects of positions that are no longer in the configuration.
     *
     * @param {Set<string>} keep channel ids (stocks.X / crypto.Y) that stay
     */
    async cleanup(keep) {
        for (const top of ['stocks', 'crypto']) {
            let objs;
            try {
                objs = await this.getObjectViewAsync('system', 'channel', {
                    startkey: `${this.namespace}.${top}.`,
                    endkey: `${this.namespace}.${top}.香`,
                });
            } catch {
                continue;
            }
            for (const row of objs.rows) {
                const rel = row.id.slice(this.namespace.length + 1);
                if (keep.has(rel)) {
                    this.kept.delete(rel);
                } else if (rel.split('.').length === 2) {
                    if (await this.hasCustom(rel)) {
                        if (!this.kept.has(rel)) {
                            this.kept.add(rel);
                            this.log.warn(
                                `${rel} is no longer configured, but its data points have custom settings (e.g. history) – they are kept. Remove these settings or delete the data points by hand if you do not need them any more`,
                            );
                        }
                        continue;
                    }
                    this.log.info(`${rel} is no longer configured – removing its data points`);
                    await this.delObjectAsync(rel, { recursive: true });
                    for (const id of [...this.created]) {
                        if (id === rel || id.startsWith(`${rel}.`)) {
                            this.created.delete(id);
                        }
                    }
                }
            }
        }
    }

    /**
     * Custom settings of the user (history, sql, influxdb …) on a position? They would be lost with the objects.
     *
     * @param {string} rel channel id (stocks.X / crypto.Y)
     * @returns {Promise<boolean>} true = do not delete
     */
    async hasCustom(rel) {
        try {
            const objs = await this.getObjectViewAsync('system', 'state', {
                startkey: `${this.namespace}.${rel}.`,
                endkey: `${this.namespace}.${rel}.\u9999`,
            });
            return objs.rows.some(row => {
                const custom = row.value && row.value.common && row.value.common.custom;
                return !!custom && Object.keys(custom).length > 0;
            });
        } catch {
            return true; // not readable: better keep than lose
        }
    }

    /**
     * @param {string} id state id
     * @param {ioBroker.State | null | undefined} state state
     */
    onStateChange(id, state) {
        if (!state || state.ack) {
            return;
        }
        if (id === `${this.namespace}.info.refresh` && state.val) {
            this.setState('info.refresh', false, true).catch(e => this.log.warn(`info.refresh: ${e.message}`));
            if (Date.now() - this.lastRun < REFRESH_PAUSE) {
                this.log.info('Manual update ignored – the last update was less than a minute ago');
                return;
            }
            this.run();
        }
    }

    /** @param {() => void} callback done */
    onUnload(callback) {
        try {
            this.stopped = true;
            this.timer && this.clearTimeout(this.timer);
        } finally {
            callback();
        }
    }
}

if (require.main !== module) {
    /** @param {Partial<utils.AdapterOptions>} [options] adapter options */
    module.exports = options => new Depotcheck(options);
} else {
    new Depotcheck();
}
