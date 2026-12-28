'use strict';

/*
 * Table of all positions as JSON (for own widgets) and as ready-made HTML (VIS widget "basic – String (unescaped)").
 */

const TEXT = {
    de: {
        name: 'Name',
        qty: 'Stück',
        price: 'Kurs',
        value: 'Wert',
        day: 'Heute',
        profit: 'Gewinn/Verlust',
        profitPercent: 'G/V %',
        total: 'Gesamt',
        stocks: 'Aktien & ETFs',
        crypto: 'Krypto',
        time: 'Stand',
        kind: 'Art',
        kindStock: 'Aktie/ETF',
        kindCrypto: 'Krypto',
    },
    en: {
        name: 'Name',
        qty: 'Qty',
        price: 'Price',
        value: 'Value',
        day: 'Today',
        profit: 'Profit/loss',
        profitPercent: 'P/L %',
        total: 'Total',
        stocks: 'Shares & ETFs',
        crypto: 'Crypto',
        time: 'As of',
        kind: 'Type',
        kindStock: 'Share/ETF',
        kindCrypto: 'Crypto',
    },
};

/**
 * Rows for the JSON table.
 *
 * @param {any[]} positions positions with values
 * @returns {any[]} rows
 */
function summaryRows(positions) {
    return positions.map(p => ({
        kind: p.kind,
        id: p.id,
        name: p.name,
        symbol: p.symbol,
        quantity: p.quantity,
        price: p.price,
        value: p.value,
        changePercent: p.changePercent,
        change: p.change,
        cost: p.cost,
        profit: p.profit,
        profitPercent: p.profitPercent,
        error: p.error || '',
    }));
}

/**
 * Time as text: today only "17:35", otherwise with weekday and date ("Mi 23.12. 17:35").
 *
 * @param {number|null} ts time
 * @param {string} lang language (de/en)
 * @param {number} [now] current time
 * @returns {string} text
 */
function timeText(ts, lang, now = Date.now()) {
    if (!ts) {
        return '';
    }
    const d = new Date(ts);
    const two = v => String(v).padStart(2, '0');
    const time = `${two(d.getHours())}:${two(d.getMinutes())}`;
    if (d.toDateString() === new Date(now).toDateString()) {
        return time;
    }
    return lang === 'de'
        ? `${['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][d.getDay()]} ${two(d.getDate())}.${two(d.getMonth() + 1)}. ${time}`
        : `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]} ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${time}`;
}

/**
 * @param {string} s text
 * @returns {string} HTML-safe text
 */
function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(
        /[&<>"']/g,
        c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
}

/**
 * Formats a number for the table.
 *
 * @param {number|null} v value
 * @param {string} lang de or en
 * @param {object} [o] options
 * @param {number} [o.min] min decimals
 * @param {number} [o.max] max decimals
 * @param {boolean} [o.sign] show + for positive values
 * @param {string} [o.unit] unit after the number
 * @returns {string} text
 */
function fmt(v, lang, o = {}) {
    if (v === null || v === undefined || !Number.isFinite(v)) {
        return '–';
    }
    const s = v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US', {
        minimumFractionDigits: o.min ?? 2,
        maximumFractionDigits: o.max ?? 2,
    });
    return `${o.sign && v > 0 ? '+' : ''}${s}${o.unit ? ` ${o.unit}` : ''}`;
}

/**
 * @param {number|null} v value
 * @returns {string} CSS color
 */
function color(v) {
    if (v === null || v === undefined || !Number.isFinite(v) || v === 0) {
        return 'inherit';
    }
    return v > 0 ? '#2e9e44' : '#d33a2c';
}

/**
 * Decimals for showing a quantity (display only – the data points keep all decimals).
 *
 * @param {number|null} q quantity
 * @returns {number} max decimals
 */
function qtyDigits(q) {
    const a = Math.abs(q || 0);
    return a >= 1000 ? 0 : a >= 1 ? 4 : 8;
}

/**
 * Decimals for showing a price: 2 from 1 upwards, below that about 4 significant digits
 * (0,7082 – 0,1094 – 0,003512 – 0,000003512).
 *
 * @param {number|null} v price
 * @returns {number} decimals
 */
function priceDigits(v) {
    const a = Math.abs(v || 0);
    if (a >= 1 || a === 0) {
        return 2;
    }
    return Math.min(10, Math.max(2, -Math.floor(Math.log10(a)) + 3));
}

/**
 * Ready-made HTML table.
 *
 * @param {any[]} positions positions with values
 * @param {any} total totals of the depot
 * @param {object} o options
 * @param {string} o.lang de or en
 * @param {string} o.unit currency sign
 * @param {number} o.time time of the update
 * @returns {string} HTML
 */
function summaryHtml(positions, total, o) {
    const t = TEXT[o.lang] || TEXT.en;
    const u = o.unit;
    const td = 'padding:3px 8px;border-bottom:1px solid rgba(128,128,128,.25);';
    const right = `${td}text-align:right;white-space:nowrap;`;
    const head = [t.name, t.qty, t.price, t.value, t.day, t.profit]
        .map((h, i) => `<th style="${i ? right : td}font-weight:600;">${esc(h)}</th>`)
        .join('');
    const row = p => {
        const pd = priceDigits(p.price);
        const title = p.error ? ` title="${esc(p.error)}"` : '';
        return (
            `<tr${title}>` +
            `<td style="${td}">${esc(p.name || p.id)}${p.error ? ' ⚠' : ''}</td>` +
            `<td style="${right}">${fmt(p.quantity, o.lang, { min: 0, max: qtyDigits(p.quantity) })}</td>` +
            `<td style="${right}">${fmt(p.price, o.lang, { min: pd, max: pd })}</td>` +
            `<td style="${right}">${fmt(p.value, o.lang, { unit: u })}</td>` +
            `<td style="${right}color:${color(p.changePercent)};">${fmt(p.changePercent, o.lang, { sign: true, unit: '%' })}</td>` +
            `<td style="${right}color:${color(p.profit)};">${fmt(p.profit, o.lang, { sign: true, unit: u })}` +
            `${p.profitPercent !== null ? ` (${fmt(p.profitPercent, o.lang, { sign: true, unit: '%' })})` : ''}</td>` +
            '</tr>'
        );
    };
    const group = (kind, label) => {
        const list = positions.filter(p => p.kind === kind);
        if (!list.length) {
            return '';
        }
        return `<tr><td colspan="6" style="${td}font-weight:600;opacity:.7;">${esc(label)}</td></tr>${list.map(row).join('')}`;
    };
    const sum =
        `<tr style="font-weight:600;">` +
        `<td style="${td}">${esc(t.total)}</td><td style="${td}"></td><td style="${td}"></td>` +
        `<td style="${right}">${fmt(total.value, o.lang, { unit: u })}</td>` +
        `<td style="${right}color:${color(total.changePercent)};">${fmt(total.changePercent, o.lang, { sign: true, unit: '%' })}</td>` +
        `<td style="${right}color:${color(total.profit)};">${total.cost > 0 ? fmt(total.profit, o.lang, { sign: true, unit: u }) : '–'}` +
        `${total.profitPercent !== null ? ` (${fmt(total.profitPercent, o.lang, { sign: true, unit: '%' })})` : ''}</td>` +
        '</tr>';
    const time = new Date(o.time).toLocaleString(o.lang === 'de' ? 'de-DE' : 'en-GB', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });
    return (
        `<table style="border-collapse:collapse;width:100%;font-size:inherit;">` +
        `<thead><tr>${head}</tr></thead><tbody>${group('stock', t.stocks)}${group('crypto', t.crypto)}${
            sum
        }</tbody></table><div style="font-size:smaller;opacity:.6;text-align:right;margin-top:4px;">${esc(t.time)}: ${esc(time)}</div>`
    );
}

/** Sort keys of the formatted JSON table → field of a position. */
const SORT_FIELDS = {
    name: null,
    qty: 'quantity',
    price: 'price',
    value: 'value',
    dayValue: 'change',
    day: 'changePercent',
    profit: 'profit',
    profitPercent: 'profitPercent',
};

/**
 * Order of the positions: shares first (unless mixed), within that by the chosen field.
 * Positions without a value (e.g. no purchase price) always come last.
 *
 * @param {any[]} positions positions
 * @param {{sort?: string, sortDesc?: boolean, sortMixed?: boolean, lang?: string}} o options
 * @returns {any[]} sorted copy
 */
function sortPositions(positions, o) {
    const key = o.sort && Object.prototype.hasOwnProperty.call(SORT_FIELDS, o.sort) ? o.sort : '';
    const dir = o.sortDesc ? -1 : 1;
    const by = list => {
        if (!key) {
            return list;
        }
        const f = SORT_FIELDS[key];
        return list
            .map((p, i) => ({ p, i }))
            .sort((a, b) => {
                if (!f) {
                    const r = String(a.p.name || a.p.id).localeCompare(String(b.p.name || b.p.id), o.lang || 'de', {
                        sensitivity: 'base',
                    });
                    return r * dir || a.i - b.i;
                }
                const va = Number.isFinite(a.p[f]) ? a.p[f] : null;
                const vb = Number.isFinite(b.p[f]) ? b.p[f] : null;
                if (va === null || vb === null) {
                    return va === vb ? a.i - b.i : va === null ? 1 : -1;
                }
                return (va - vb) * dir || a.i - b.i;
            })
            .map(x => x.p);
    };
    if (o.sortMixed) {
        return by([...positions]);
    }
    return [...by(positions.filter(p => p.kind === 'stock')), ...by(positions.filter(p => p.kind !== 'stock'))];
}

/** Columns of the formatted JSON table (order = display order). */
const VIS_COLUMNS = ['name', 'kind', 'qty', 'price', 'value', 'dayValue', 'day', 'profit', 'profitPercent'];

/** Columns that are hidden unless switched on (added later, existing tables stay as they were). */
const VIS_HIDDEN_DEFAULT = ['dayValue'];

/** Default: all columns shown, the two profit/loss columns bold. */
const VIS_BOLD_DEFAULT = ['profit', 'profitPercent'];

/**
 * Display-ready JSON table for VIS table widgets: column names in the adapter language,
 * numbers already formatted with unit, optionally colored (HTML in the cells) and with a total row.
 *
 * @param {any[]} positions positions with values
 * @param {any} total totals of these positions
 * @param {object} o options
 * @param {string} o.lang de or en
 * @param {string} o.unit currency sign
 * @param {boolean} [o.colors] colors, right alignment, bold and warning sign as HTML in the cells
 * @param {boolean} [o.totalRow] add a total row at the end
 * @param {string[]} [o.columns] columns to show (keys of VIS_COLUMNS), default all except VIS_HIDDEN_DEFAULT
 * @param {string[]} [o.bold] columns shown bold, default profit and profitPercent
 * @param {string} [o.sort] sort by: '' (order of the configuration), name, qty, price, value, dayValue, day, profit, profitPercent
 * @param {boolean} [o.sortDesc] descending
 * @param {boolean} [o.sortMixed] sort shares and crypto together (otherwise shares first, each group sorted)
 * @returns {Array<Record<string, string>>} rows
 */
function summaryVisRows(positions, total, o) {
    const t = TEXT[o.lang] || TEXT.en;
    const u = o.unit;
    const html = o.colors !== false;
    const show = VIS_COLUMNS.filter(c => (o.columns ? o.columns.includes(c) : !VIS_HIDDEN_DEFAULT.includes(c)));
    const bold = new Set(o.bold || VIS_BOLD_DEFAULT);
    const LEFT = new Set(['name', 'kind']);

    /**
     * @param {string} col column key
     * @param {string} text formatted text
     * @param {number|null} [v] value for the color (undefined = no color)
     * @param {boolean} [isTotal] total row (always bold)
     * @param {string} [title] tooltip
     * @returns {string} cell content
     */
    const cell = (col, text, v, isTotal, title) => {
        if (!html) {
            return text;
        }
        const st = [];
        if (!LEFT.has(col)) {
            st.push('display:block;text-align:right;white-space:nowrap;');
        }
        if (v !== undefined) {
            st.push(`color:${color(v)};`);
        }
        if (isTotal || bold.has(col)) {
            st.push('font-weight:600;');
        }
        if (!st.length && !title) {
            return esc(text);
        }
        return `<span${st.length ? ` style="${st.join('')}"` : ''}${title ? ` title="${esc(title)}"` : ''}>${esc(text)}</span>`;
    };
    const build = (values, isTotal) => {
        const row = {};
        for (const c of show) {
            const [text, v, title] = values[c];
            row[c === 'dayValue' ? `${t.day} ${u}` : t[c]] = text === '' ? '' : cell(c, text, v, isTotal, title);
        }
        return row;
    };
    const sorted = sortPositions(positions, o);
    const rows = sorted.map(p => {
        const pd = priceDigits(p.price);
        return build(
            {
                name: [`${p.name || p.id}${p.error ? ' ⚠' : ''}`, undefined, p.error || ''],
                kind: [p.kind === 'stock' ? t.kindStock : t.kindCrypto],
                qty: [fmt(p.quantity, o.lang, { min: 0, max: qtyDigits(p.quantity) })],
                price: [fmt(p.price, o.lang, { min: pd, max: pd, unit: u })],
                value: [fmt(p.value, o.lang, { unit: u })],
                dayValue: [fmt(p.change, o.lang, { sign: true, unit: u }), p.change],
                day: [fmt(p.changePercent, o.lang, { sign: true, unit: '%' }), p.changePercent],
                profit: [fmt(p.profit, o.lang, { sign: true, unit: u }), p.profit],
                profitPercent: [fmt(p.profitPercent, o.lang, { sign: true, unit: '%' }), p.profitPercent],
            },
            false,
        );
    });
    if (o.totalRow !== false && rows.length) {
        const hasCost = total.cost > 0;
        rows.push(
            build(
                {
                    name: [t.total],
                    kind: [''],
                    qty: [''],
                    price: [''],
                    value: [fmt(total.value, o.lang, { unit: u })],
                    dayValue: [fmt(total.change, o.lang, { sign: true, unit: u }), total.change],
                    day: [fmt(total.changePercent, o.lang, { sign: true, unit: '%' }), total.changePercent],
                    profit: [
                        hasCost ? fmt(total.profit, o.lang, { sign: true, unit: u }) : '–',
                        hasCost ? total.profit : null,
                    ],
                    profitPercent: [fmt(total.profitPercent, o.lang, { sign: true, unit: '%' }), total.profitPercent],
                },
                true,
            ),
        );
    }
    return rows;
}

module.exports = {
    VIS_COLUMNS,
    VIS_HIDDEN_DEFAULT,
    sortPositions,
    VIS_BOLD_DEFAULT,
    summaryRows,
    summaryVisRows,
    summaryHtml,
    timeText,
    fmt,
    qtyDigits,
    priceDigits,
};
