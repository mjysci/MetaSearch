// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { fakeBrowser } from './helpers.js';

const html = readFileSync('src/options.html', 'utf8');

async function open(stored = {}) {
    vi.resetModules();
    const page = new DOMParser().parseFromString(html, 'text/html');
    page.querySelectorAll('script').forEach(s => s.remove());
    document.documentElement.innerHTML = page.documentElement.innerHTML;
    document.documentElement.removeAttribute('data-theme');
    const browser = fakeBrowser(stored);
    vi.stubGlobal('chrome', browser);
    // Capture the handler so listeners from earlier tests do not run again
    const spy = vi.spyOn(document, 'addEventListener').mockImplementation(() => {});
    await import('../src/options.js');
    const ready = spy.mock.calls.find(([type]) => type === 'DOMContentLoaded')[1];
    spy.mockRestore();
    await ready();
    return browser;
}
const el = id => document.getElementById(id);
const submit = async () => {
    el('settingsForm').dispatchEvent(new Event('submit', { cancelable: true }));
    await new Promise(resolve => setTimeout(resolve, 0));
};

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('options page', () => {
    it('loads saved settings into the form', async () => {
        await open({ enableLinkding: true, linkdingUrl: 'https://ld.test', themeMode: 'dark' });
        expect(el('enableLinkding').checked).toBe(true);
        expect(el('linkdingUrl').value).toBe('https://ld.test');
        expect(el('sortingMethod').value).toBe('relevance');
        expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    });

    it('requires inputs only for enabled services', async () => {
        await open();
        expect(el('linkdingUrl').required).toBe(false);
        el('enableLinkding').click();
        expect(el('linkdingUrl').required).toBe(true);
    });

    it('refuses to save an enabled service with blank fields', async () => {
        const browser = await open({ enableLinkding: true, linkdingUrl: '   ' });
        await submit();
        expect(browser.storage.sync.set).not.toHaveBeenCalled();
        expect(el('status').textContent).toBe('linkdingRequiredError');
        expect(el('status').className).toBe('status error');
    });

    it('saves valid settings with numeric priorities', async () => {
        const browser = await open({ enableLinkding: true, linkdingUrl: 'https://ld.test', linkdingApiToken: 't' });
        await submit();
        expect(browser.storage.sync.set).toHaveBeenCalledWith(expect.objectContaining({
            enableLinkding: true, linkdingUrl: 'https://ld.test', linkdingPriority: 1
        }));
        expect(el('status').className).toBe('status success');
    });
});
