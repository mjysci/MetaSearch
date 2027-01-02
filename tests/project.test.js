import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const json = path => JSON.parse(read(path));
const en = json('_locales/en/messages.json');

describe('project consistency', () => {
    it('uses the same version in package.json and both manifests', () => {
        const { version } = json('package.json');
        expect(json('manifest.json').version).toBe(version);
        expect(json('manifest.firefox.json').version).toBe(version);
    });

    it('declares Firefox data collection and compatible minimum versions', () => {
        const browserSettings = json('manifest.firefox.json').browser_specific_settings;
        const gecko = browserSettings.gecko;
        expect(gecko.strict_min_version).toBe('140.0');
        expect(browserSettings.gecko_android.strict_min_version).toBe('142.0');
        expect(gecko.data_collection_permissions).toEqual({
            required: ['searchTerms'],
            optional: []
        });
    });

    it('has the same message keys in every locale', () => {
        const locales = readdirSync('_locales');
        locales.forEach(locale => {
            expect(Object.keys(json(`_locales/${locale}/messages.json`)).sort()).toEqual(Object.keys(en).sort());
        });
    });

    it('defines every message used by the options page', () => {
        const keys = [...read('src/options.html').matchAll(/data-i18n(?:-help)?="([^"]+)"/g)].map(m => m[1]);
        expect(keys.filter(k => !en[k])).toEqual([]);
    });
});
