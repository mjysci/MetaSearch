// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { fakeBrowser } from './helpers.js';

const enabled = { enableLinkding: true, linkdingUrl: 'https://ld.test', linkdingApiToken: 't' };
const bookmarks = n => Array.from({ length: n }, (_, i) => ({ url: `https://a.test/${i}`, title: `Item ${i}` }));

// content.js runs on import, so set up the page first and re-import each time
async function run({ url = 'https://www.bing.com/search?q=item', html = '<div id="b_context"></div>', stored = enabled, results = [], messages = {} } = {}) {
    vi.resetModules();
    globalThis.jsdom.reconfigure({ url });
    document.head.innerHTML = '';
    document.body.innerHTML = html;
    const browser = fakeBrowser(stored);
    browser.i18n.getMessage.mockImplementation(key => messages[key] || key);
    browser.runtime.sendMessage.mockResolvedValue({ success: true, data: { results } });
    vi.stubGlobal('chrome', browser);
    await import('../src/content.js');
    await new Promise(resolve => setTimeout(resolve, 0));
    return browser;
}
const items = () => [...document.querySelectorAll('.item-div')];
const button = label => [...document.querySelectorAll('.pagination button')].find(b => b.textContent === label);

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('search engine detection', () => {
    it.each([
        ['https://www.bing.com/search?q=cats', '<div id="b_context"></div>'],
        ['https://duckduckgo.com/?q=cats', '<section data-area="sidebar"></section>'],
        ['https://www.baidu.com/s?wd=cats', '<div id="content_right"></div>'],
        ['https://yandex.com/search?text=cats', '<div id="search-result-aside"></div>'],
        ['https://search.brave.com/search?q=cats', '<div class="sidebar svelte-ijp2bd"></div>'],
        ['https://searx.test/search?q=cats', '<a href="/searx/preferences"></a><div id="sidebar"></div>']
    ])('reads the query and injects the panel on %s', async (url, html) => {
        const browser = await run({ url, html });
        expect(document.getElementById('results-panel')).not.toBeNull();
        expect(browser.runtime.sendMessage.mock.calls[0][0].url).toContain('q=cats');
    });

    it('creates the Google sidebar when the page has none', async () => {
        await run({ url: 'https://www.google.com/search?q=cats', html: '<div id="rcnt"></div>' });
        expect(document.querySelector('#rhs #results-panel')).not.toBeNull();
    });

    it('creates the Baidu sidebar when the page has none', async () => {
        await run({ url: 'https://www.baidu.com/s?wd=cats', html: '<div id="wrapper_wrapper"><div id="content_left"></div></div>' });
        expect(document.querySelector('#content_right #results-panel')).not.toBeNull();
    });

    it('shows the panel in a hidden Baidu sidebar', async () => {
        await run({ url: 'https://www.baidu.com/s?wd=cats', html: '<div id="content_right" class="content-right-hidden"></div>' });
        expect(document.querySelector('#content_right #results-panel')).not.toBeNull();
        expect(document.getElementById('content_right').classList.contains('content-right-hidden')).toBe(false);
    });

    it('keeps the Baidu panel above hot trends when the sidebar is replaced', async () => {
        await run({ url: 'https://www.baidu.com/s?wd=cats', html: '<div id="content_right"><div class="FYB_RD"></div></div>' });
        const oldSidebar = document.getElementById('content_right');
        const newSidebar = document.createElement('div');
        newSidebar.id = 'content_right';
        newSidebar.innerHTML = '<div class="FYB_RD"></div>';
        oldSidebar.replaceWith(newSidebar);
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(newSidebar.firstElementChild.id).toBe('results-panel');
    });

    it('moves the Baidu panel into the real sidebar when it appears later', async () => {
        await run({ url: 'https://www.baidu.com/s?wd=cats', html: '<div id="container"><div id="content_left"></div></div>' });
        const realSidebar = document.createElement('div');
        realSidebar.id = 'content_right';
        document.getElementById('content_left').before(realSidebar);
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(document.querySelectorAll('#content_right')).toHaveLength(1);
        expect(realSidebar.querySelector('#results-panel')).not.toBeNull();
    });

    it('does nothing without a query', async () => {
        const browser = await run({ url: 'https://www.bing.com/' });
        expect(document.getElementById('results-panel')).toBeNull();
        expect(browser.storage.sync.get).not.toHaveBeenCalled();
    });
});

describe('rendering', () => {
    it('renders localized panel labels as text', async () => {
        await run({ messages: { extensionName: '<img src=x>', loading: '<b>Loading</b>' } });
        expect(document.querySelector('#results-panel img, #results-panel b')).toBeNull();
        expect(document.querySelector('#results-panel h3').textContent).toBe('<img src=x>');
    });

    it('paginates ten results at a time', async () => {
        await run({ results: bookmarks(12) });
        expect(items()).toHaveLength(10);
        expect(button('Previous').disabled).toBe(true);
        button('Next').click();
        expect(items()).toHaveLength(2);
        expect(button('Next').disabled).toBe(true);
        expect(document.querySelector('.page-info').textContent).toBe('Page 2 of 2');
        button('Previous').click();
        expect(items()).toHaveLength(10);
    });

    it('treats remote text as text and only links http(s) URLs', async () => {
        await run({ results: [
            { url: 'javascript:alert(1)', title: '<img src=x>', description: '<b>bold</b>' },
            { url: 'https://ok.test/', title: 'ok' }
        ] });
        expect(document.querySelector('.item-div img, .item-div b')).toBeNull();
        const links = Object.fromEntries(items().map(a => [a.querySelector('strong').textContent, a.getAttribute('href')]));
        expect(links).toEqual({ '<img src=x>': null, ok: 'https://ok.test/' });
    });

    it('shows working results alongside notes about failing services', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        await run({ stored: { ...enabled, enableHypothesis: true }, results: bookmarks(1) });
        expect(items()).toHaveLength(1);
        expect(document.getElementById('items-content').textContent).toContain('Hypothes.is: please check its settings.');
    });

    it('queries nothing when every service is off', async () => {
        const browser = await run({ stored: {} });
        expect(browser.runtime.sendMessage).not.toHaveBeenCalled();
        expect(document.querySelector('.loading')).toBeNull();
    });
});
