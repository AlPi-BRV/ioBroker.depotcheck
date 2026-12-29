'use strict';

/*
 * Course of the whole depot as JSON for charts: [{ ts, val }, …] (state role "chart", readable e.g. by ioBroker.echarts).
 * The week data points are also the memory: they are read again after a restart of the adapter.
 */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

/**
 * Points from a saved JSON; anything unusable is ignored.
 *
 * @param {any} json content of the data point
 * @param {number} now current time
 * @returns {Array<{ts: number, val: number}>} points, oldest first
 */
function restorePoints(json, now) {
    let list;
    try {
        list = JSON.parse(String(json || '[]'));
    } catch {
        return [];
    }
    if (!Array.isArray(list)) {
        return [];
    }
    return since(
        list
            .filter(p => p && Number.isFinite(p.ts) && Number.isFinite(p.val) && p.ts <= now)
            .map(p => ({ ts: p.ts, val: p.val }))
            .sort((a, b) => a.ts - b.ts),
        now - WEEK,
    );
}

/**
 * @param {Array<{ts: number, val: number}>} points points
 * @param {number} from oldest time
 * @returns {Array<{ts: number, val: number}>} points from this time on
 */
function since(points, from) {
    return points.filter(p => p.ts >= from);
}

/**
 * Adds a point and drops everything older than a week.
 *
 * @param {Array<{ts: number, val: number}>} points points
 * @param {number} ts time
 * @param {number|null} val value (null = no new point)
 * @returns {Array<{ts: number, val: number}>} new list
 */
function addPoint(points, ts, val) {
    const list = since(points, ts - WEEK);
    if (val !== null && Number.isFinite(val)) {
        list.push({ ts, val });
    }
    return list;
}

/**
 * Ready-made data for the widget "JSON Chart" of the Material Design widgets (vis-materialdesign): one curve with the
 * value. The profit/loss in % is left out on purpose: without a purchase it has the same shape and covers the value.
 *
 * @param {Array<{ts: number, val: number}>} points points of the depot value
 * @param {object} opts options
 * @param {string} opts.lang language (de/en)
 * @param {string} opts.unit currency sign
 * @returns {{graphs: any[]}} chart data
 */
function materialChart(points, opts) {
    if (!points.length) {
        return { graphs: [] };
    }
    const span = points[points.length - 1].ts - points[0].ts;
    const values = points.map(p => p.val);
    const range = Math.max(...values) - Math.min(...values);
    // up to a day only the time, then with weekday, from 3 days on one label per day (formats of moment.js)
    const day = opts.lang === 'de' ? 'dd DD.MM.' : 'ddd D MMM';
    const hour = span > DAY ? 'dd HH:mm' : 'HH:mm';
    return {
        graphs: [
            {
                type: 'line',
                data: points.map(p => ({ t: p.ts, y: p.val })),
                legendText: opts.lang === 'de' ? 'Depotwert' : 'Depot value',
                // no color: the color set in the widget is used
                // the widget would write the number at every point
                datalabel_show: false,
                line_pointSize: 0,
                line_Tension: 0,
                tooltip_AppendText: ` ${opts.unit}`,
                tooltip_MinDigits: 2,
                tooltip_MaxDigits: 2,
                yAxis_position: 'left',
                yAxis_appendix: ` ${opts.unit}`,
                // small movements need decimals, otherwise the same label appears several times
                yAxis_maximumDigits: range < 10 ? 2 : 0,
                xAxis_bounds: 'data',
                xAxis_timeFormats: {
                    millisecond: hour,
                    second: hour,
                    minute: hour,
                    hour,
                    day,
                    week: day,
                    month: day,
                    quarter: day,
                    year: day,
                },
                xAxis_tooltip_timeFormats: opts.lang === 'de' ? 'dd DD.MM. HH:mm' : 'ddd D MMM HH:mm',
                ...(span > 3 * DAY ? { xAxis_time_unit: 'day' } : {}),
            },
        ],
    };
}

module.exports = { restorePoints, addPoint, since, materialChart, DAY, WEEK };
