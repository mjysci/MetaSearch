import { vi } from 'vitest';

// Minimal stand-in for the extension APIs. `stored` plays the role of storage.sync.
export function fakeBrowser(stored = {}) {
    return {
        storage: {
            sync: {
                // Like the real API: return the defaults, overridden by saved values
                get: vi.fn(async defaults => Object.fromEntries(
                    Object.entries(defaults).map(([k, v]) => [k, k in stored ? stored[k] : v]))),
                set: vi.fn(async values => { Object.assign(stored, values); })
            }
        },
        runtime: { sendMessage: vi.fn(), onMessage: { addListener: vi.fn() } },
        i18n: { getMessage: vi.fn(key => key) }
    };
}
