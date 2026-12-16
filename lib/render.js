'use strict';

/*
 * Table of all positions as JSON (for own widgets) and as ready-made HTML (VIS widget "basic – String (unescaped)").
 */

const TEXT = {
    de: {
        name: 'Wert',
        qty: 'Stück',
        price: 'Kurs',
        value: 'Wert',
        day: 'Heute',
        profit: 'Gewinn/Verlust',
        total: 'Gesamt',
        stocks: 'Aktien & ETFs',
        crypto: 'Krypto',
        time: 'Stand',
    },
    en: {
        name: 'Security',
        qty: 'Qty',
        price: 'Price',
        value: 'Value',
        day: 'Today',
        profit: 'Profit/loss',
        total: 'Total',
        stocks: 'Shares & ETFs',
        crypto: 'Crypto',
        time: 'As of',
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
        const priceDigits = p.price !== null && Math.abs(p.price) < 1 ? 6 : 2;
        const title = p.error ? ` title="${esc(p.error)}"` : '';
        return (
            `<tr${title}>` +
            `<td style="${td}">${esc(p.name || p.id)}${p.error ? ' ⚠' : ''}</td>` +
            `<td style="${right}">${fmt(p.quantity, o.lang, { min: 0, max: 8 })}</td>` +
            `<td style="${right}">${fmt(p.price, o.lang, { max: priceDigits })}</td>` +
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

module.exports = { summaryRows, summaryHtml, fmt };
