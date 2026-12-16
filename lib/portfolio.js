'use strict';

/*
 * Calculations without network: value, day change and profit/loss of a position and of the whole depot.
 * All money values are in the currency of the depot (configuration, default EUR).
 */

/**
 * @param {number|null} v value
 * @param {number} digits decimals
 * @returns {number|null} rounded value
 */
function round(v, digits) {
    if (v === null || v === undefined || !Number.isFinite(v)) {
        return null;
    }
    const f = 10 ** digits;
    return Math.round(v * f) / f;
}

/**
 * Rounds a price: small prices (crypto) keep more decimals.
 *
 * @param {number|null} v price
 * @returns {number|null} rounded price
 */
function roundPrice(v) {
    if (v === null || v === undefined || !Number.isFinite(v)) {
        return null;
    }
    const a = Math.abs(v);
    return round(v, a >= 100 ? 2 : a >= 1 ? 4 : a >= 0.01 ? 6 : 10);
}

/**
 * Number from the configuration table (accepts "1.234,56", "1234.56", "1,5").
 *
 * @param {any} v input
 * @returns {number|null} number or null if empty/invalid
 */
function parseNumber(v) {
    if (typeof v === 'number') {
        return Number.isFinite(v) ? v : null;
    }
    let s = String(v === null || v === undefined ? '' : v)
        .trim()
        .replace(/\s|€|\$/g, '');
    if (!s) {
        return null;
    }
    if (s.includes(',') && s.includes('.')) {
        // the separator that comes last is the decimal separator
        s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    } else if (s.includes(',')) {
        s = s.replace(',', '.');
    }
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
}

/**
 * Values of one position.
 *
 * @param {object} p input
 * @param {number|null} p.price current price per unit (depot currency)
 * @param {number|null} p.previous price per unit at the previous close or 24 h ago (depot currency)
 * @param {number|null} p.quantity number of units (null = only watch the price)
 * @param {number|null} p.buyPrice purchase price per unit (optional)
 * @returns {{value: number|null, change: number|null, changePercent: number|null, cost: number|null, profit: number|null, profitPercent: number|null}} values
 */
function position(p) {
    const qty = p.quantity && p.quantity > 0 ? p.quantity : null;
    const price = p.price;
    const value = price !== null && qty !== null ? price * qty : null;
    const changePercent =
        price !== null && p.previous !== null && p.previous > 0 ? (price / p.previous - 1) * 100 : null;
    const change = value !== null && p.previous !== null && p.previous > 0 ? (price - p.previous) * qty : null;
    const cost = qty !== null && p.buyPrice !== null && p.buyPrice > 0 ? p.buyPrice * qty : null;
    const profit = value !== null && cost !== null ? value - cost : null;
    const profitPercent = profit !== null && cost ? (profit / cost) * 100 : null;
    return {
        value: round(value, 2),
        change: round(change, 2),
        changePercent: round(changePercent, 2),
        cost: round(cost, 2),
        profit: round(profit, 2),
        profitPercent: round(profitPercent, 2),
    };
}

/**
 * Sums over several positions.
 *
 * @param {Array<ReturnType<typeof position>>} list positions
 * @returns {{value: number, change: number, changePercent: number|null, cost: number, profit: number, profitPercent: number|null, valueWithCost: number}} totals
 */
function totals(list) {
    let value = 0;
    let change = 0;
    let previous = 0;
    let cost = 0;
    let valueWithCost = 0;
    for (const p of list) {
        if (p.value === null) {
            continue;
        }
        value += p.value;
        if (p.change !== null) {
            change += p.change;
            previous += p.value - p.change;
        }
        if (p.cost !== null) {
            cost += p.cost;
            valueWithCost += p.value;
        }
    }
    const profit = valueWithCost - cost;
    return {
        value: round(value, 2),
        change: round(change, 2),
        changePercent: previous > 0 ? round((change / previous) * 100, 2) : null,
        cost: round(cost, 2),
        profit: round(profit, 2),
        profitPercent: cost > 0 ? round((profit / cost) * 100, 2) : null,
        valueWithCost: round(valueWithCost, 2),
    };
}

/**
 * Valid ISIN (2 letters, 9 characters, check digit).
 *
 * @param {string} isin input
 * @returns {boolean} valid
 */
function isIsin(isin) {
    const s = String(isin || '')
        .trim()
        .toUpperCase();
    if (!/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(s)) {
        return false;
    }
    const digits = s
        .slice(0, 11)
        .split('')
        .map(c => (/[A-Z]/.test(c) ? String(c.charCodeAt(0) - 55) : c))
        .join('');
    let sum = 0;
    let double = true;
    for (let i = digits.length - 1; i >= 0; i--) {
        let d = Number(digits[i]);
        if (double) {
            d *= 2;
            if (d > 9) {
                d -= 9;
            }
        }
        sum += d;
        double = !double;
    }
    return (10 - (sum % 10)) % 10 === Number(s[11]);
}

module.exports = { position, totals, round, roundPrice, parseNumber, isIsin };
