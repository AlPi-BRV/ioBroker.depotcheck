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

module.exports = { restorePoints, addPoint, since, DAY, WEEK };
