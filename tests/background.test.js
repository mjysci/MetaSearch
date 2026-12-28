import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { fakeBrowser } from './helpers.js';

let listener;
beforeAll(async () => {
    const browser = fakeBrowser();
    vi.stubGlobal('chrome', browser);
    await import('../src/background.js');
    listener = browser.runtime.onMessage.addListener.mock.calls[0][0];
});
afterAll(() => vi.unstubAllGlobals());

const send = request => new Promise(resolve => {
    expect(listener(request, {}, resolve)).toBe(true); // keeps the channel open
});

describe('background message handler', () => {
    it('ignores other actions', () => {
        expect(listener({ action: 'other' }, {}, vi.fn())).toBeUndefined();
    });

    it('returns the JSON body and passes options to fetch', async () => {
        const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ n: 1 }) });
        vi.stubGlobal('fetch', fetch);
        const options = { headers: { a: 'b' } };
        expect(await send({ action: 'fetchJson', url: 'u', options })).toEqual({ success: true, data: { n: 1 } });
        expect(fetch).toHaveBeenCalledWith('u', options);
    });

    it('reports HTTP errors', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 403 }));
        expect(await send({ action: 'fetchJson', url: 'u' })).toEqual({ success: false, error: 'HTTP error! status: 403' });
    });

    it('reports network errors', async () => {
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
        expect(await send({ action: 'fetchJson', url: 'u' })).toEqual({ success: false, error: 'offline' });
    });
});
