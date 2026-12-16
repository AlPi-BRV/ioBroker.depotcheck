'use strict';

/*
 * Small HTTP helper on top of the built-in fetch (Node.js >= 22):
 * - timeout per request
 * - JSON answers, clear error messages
 * - 429 (too many requests) as its own error type, so the adapter can pause
 */

class HttpError extends Error {
    /**
     * @param {string} message text
     * @param {number} status HTTP status
     * @param {string} url requested URL
     */
    constructor(message, status, url) {
        super(message);
        this.name = 'HttpError';
        this.status = status;
        this.url = url;
    }
}

class RateLimitError extends Error {
    /**
     * @param {string} source name of the data source
     * @param {number} retryAfter seconds to wait (0 = unknown)
     */
    constructor(source, retryAfter) {
        super(`${source}: too many requests${retryAfter ? `, try again in ${retryAfter} s` : ''}`);
        this.name = 'RateLimitError';
        this.retryAfter = retryAfter;
    }
}

class HttpClient {
    /**
     * @param {object} opts options
     * @param {string} opts.source name of the data source (for messages)
     * @param {number} [opts.timeout] timeout in ms
     * @param {Record<string, string>} [opts.headers] headers for every request
     * @param {Function} [opts.fetch] fetch implementation (tests)
     */
    constructor(opts) {
        this.source = opts.source;
        this.timeout = opts.timeout || 15000;
        this.headers = opts.headers || {};
        this.fetch = opts.fetch || globalThis.fetch;
        /** number of requests (for the debug log) */
        this.requests = 0;
    }

    /**
     * GET a JSON answer.
     *
     * @param {string} url absolute URL
     * @param {object} [opts] options
     * @param {boolean} [opts.allow404] return null instead of throwing on 404
     * @returns {Promise<any>} parsed JSON (null on 404 with allow404)
     */
    async getJson(url, opts = {}) {
        this.requests++;
        const res = await this.fetch(url, {
            headers: { Accept: 'application/json', ...this.headers },
            signal: AbortSignal.timeout(this.timeout),
        });
        if (res.status === 404 && opts.allow404) {
            return null;
        }
        if (res.status === 429) {
            let retry = 0;
            if (res.headers && typeof res.headers.get === 'function') {
                retry = parseInt(res.headers.get('retry-after') || '0', 10) || 0;
            }
            throw new RateLimitError(this.source, retry);
        }
        if (!res.ok) {
            let detail = '';
            try {
                const b = await res.json();
                const msg =
                    (b && (b.message || b.error_message || (b.status && b.status.error_message))) ||
                    (b && b.chart && b.chart.error && b.chart.error.description) ||
                    (b && typeof b.error === 'string' && b.error) ||
                    '';
                detail = msg ? `: ${msg}` : '';
            } catch {
                // no JSON body
            }
            throw new HttpError(`${this.source}: HTTP ${res.status}${detail}`, res.status, url);
        }
        return res.json();
    }
}

module.exports = { HttpClient, HttpError, RateLimitError };
