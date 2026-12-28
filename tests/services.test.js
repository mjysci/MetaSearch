import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fakeBrowser } from './helpers.js';

let browser, services, fetchService;

async function load(stored) {
    vi.resetModules();
    browser = fakeBrowser(stored);
    vi.stubGlobal('chrome', browser);
    ({ services, fetchService } = await import('../src/services/index.js'));
}
const service = id => services.find(s => s.id === id);
const reply = data => browser.runtime.sendMessage.mockResolvedValue({ success: true, data });

const creds = {
    hypothesis: { hypothesisUsername: 'me', hypothesisApiToken: 'h-token' },
    linkwarden: { linkwardenUrl: 'https://lw.test', linkwardenApiToken: 'w-token' },
    linkding: { linkdingUrl: 'https://ld.test', linkdingApiToken: 'd-token' }
};

beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe.each([
    ['hypothesis', 'https://api.hypothes.is/api/search?user=acct:me@hypothes.is&limit=200&any=', 'Bearer h-token', { rows: [] }],
    ['linkwarden', 'https://lw.test/api/v1/links?', 'Bearer w-token', { response: [] }],
    ['linkding', 'https://ld.test/api/bookmarks/?q=', 'Token d-token', { results: [] }]
])('%s request', (id, urlStart, authorization, empty) => {
    it('asks the background script with an encoded query and auth header', async () => {
        await load(creds[id]);
        reply(empty);
        expect(await fetchService(service(id), 'a b&c')).toEqual({ items: [] });

        const [message] = browser.runtime.sendMessage.mock.calls[0];
        expect(message.action).toBe('fetchJson');
        expect(message.url.startsWith(urlStart)).toBe(true);
        expect(message.url.endsWith('=a%20b%26c')).toBe(true);
        expect(message.options.headers.Authorization).toBe(authorization);
    });

    it('reports missing credentials without sending a request', async () => {
        await load({});
        expect(await fetchService(service(id), 'q')).toEqual({ error: 'credentials_missing' });
        expect(browser.runtime.sendMessage).not.toHaveBeenCalled();
    });
});

describe('failures', () => {
    it.each([
        ['an error reply', () => Promise.resolve({ success: false, error: 'HTTP 401' })],
        ['no reply', () => Promise.resolve(undefined)],
        ['a rejected message', () => Promise.reject(new Error('closed'))],
        ['an unexpected payload', () => Promise.resolve({ success: true, data: {} })]
    ])('returns fetch_failed on %s', async (_, impl) => {
        await load(creds.linkding);
        browser.runtime.sendMessage.mockImplementation(impl);
        expect(await fetchService(service('linkding'), 'q')).toEqual({ error: 'fetch_failed' });
    });
});

describe('parsing', () => {
    it('normalises Linkwarden links', async () => {
        await load(creds.linkwarden);
        reply({ response: [{ url: 'https://a.test', name: 'A', description: 'd', tags: [{ name: 't' }], createdAt: '2026-01-01' }] });
        const { items } = await fetchService(service('linkwarden'), 'q');
        expect(items).toEqual([{ uri: 'https://a.test', document: { title: 'A' }, text: 'd', tags: ['t'], date: '2026-01-01', source: 'linkwarden' }]);
    });

    it('normalises Linkding bookmarks and fills in blanks', async () => {
        await load(creds.linkding);
        reply({ results: [{ url: 'https://a.test', title: '', date_added: '2026-01-01' }] });
        const { items } = await fetchService(service('linkding'), 'q');
        expect(items[0]).toMatchObject({ document: { title: 'Untitled' }, text: '', tags: [], source: 'linkding' });
    });

    const rows = [
        { uri: 'u1', document: { title: ['First'] }, text: 'one', tags: ['keep'] },
        { uri: 'u1', text: 'two' },
        { uri: 'u2', tags: ['private'] }
    ];

    it('merges Hypothes.is annotations by URI, keeping the first', async () => {
        await load(creds.hypothesis);
        reply({ rows });
        const { items } = await fetchService(service('hypothesis'), 'q');
        expect(items.map(i => i.uri)).toEqual(['u1', 'u2']);
        expect(items[0]).toMatchObject({ document: { title: 'First' }, text: 'one' });
    });

    it('keeps every annotation when merging is off, and drops excluded tags', async () => {
        await load({ ...creds.hypothesis, mergeByUri: false, hypothesisExcludeTags: ' private , ,x' });
        reply({ rows });
        const { items } = await fetchService(service('hypothesis'), 'q');
        expect(items.map(i => i.text)).toEqual(['one', 'two']);
    });
});
