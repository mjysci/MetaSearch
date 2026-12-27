// Everything that differs between services lives in this list.
const browserAPI = typeof browser !== 'undefined' ? browser : chrome;

const toItem = (source, uri, title, text, tags, date) => ({
    uri,
    document: { title: [title].flat()[0] || 'Untitled' },
    text: text || '',
    tags: tags || [],
    date,
    source
});

const parseHypothesis = (data, settings) => {
    const excluded = settings.hypothesisExcludeTags.split(',').map(tag => tag.trim()).filter(Boolean);
    const items = data.rows
        .filter(row => !excluded.some(tag => row.tags?.includes(tag)))
        .map(row => toItem('hypothesis', row.uri, row.document?.title, row.text, row.tags, row.updated));
    if (!settings.mergeByUri) return items;

    const unique = new Map();
    items.forEach(item => unique.has(item.uri) || unique.set(item.uri, item));
    return Array.from(unique.values());
};

export const services = [
    {
        id: 'hypothesis',
        name: 'Hypothes.is',
        enableKey: 'enableHypothesis',
        defaults: { hypothesisUsername: '', hypothesisApiToken: '', hypothesisExcludeTags: '', mergeByUri: true },
        required: ['hypothesisUsername', 'hypothesisApiToken'],
        url: (s, q) => `https://api.hypothes.is/api/search?user=acct:${s.hypothesisUsername}@hypothes.is&limit=200&any=${q}`,
        auth: s => `Bearer ${s.hypothesisApiToken}`,
        parse: parseHypothesis
    },
    {
        id: 'linkwarden',
        name: 'Linkwarden',
        enableKey: 'enableLinkwarden',
        defaults: { linkwardenUrl: 'https://cloud.linkwarden.app', linkwardenApiToken: '' },
        required: ['linkwardenUrl', 'linkwardenApiToken'],
        url: (s, q) => `${s.linkwardenUrl}/api/v1/links?searchByName=true&searchByUrl=true&searchByDescription=true&searchByTextContent=true&searchByTags=true&searchQueryString=${q}`,
        auth: s => `Bearer ${s.linkwardenApiToken}`,
        parse: data => data.response.map(link => toItem('linkwarden', link.url, link.name, link.description, link.tags?.map(tag => tag.name), link.createdAt))
    },
    {
        id: 'linkding',
        name: 'Linkding',
        enableKey: 'enableLinkding',
        defaults: { linkdingUrl: '', linkdingApiToken: '' },
        required: ['linkdingUrl', 'linkdingApiToken'],
        url: (s, q) => `${s.linkdingUrl}/api/bookmarks/?q=${q}`,
        auth: s => `Token ${s.linkdingApiToken}`,
        parse: data => data.results.map(mark => toItem('linkding', mark.url, mark.title, mark.description, mark.tag_names, mark.date_added))
    }
];

export const fetchService = async (service, query) => {
    const settings = await browserAPI.storage.sync.get(service.defaults);
    if (service.required.some(key => !settings[key])) {
        return { error: 'credentials_missing' };
    }

    try {
        // Fetch in the background script to avoid the page's CORS and CSP limits
        const response = await browserAPI.runtime.sendMessage({
            action: 'fetchJson',
            url: service.url(settings, encodeURIComponent(query)),
            options: { headers: { Authorization: service.auth(settings) } }
        });
        if (!response?.success) {
            throw new Error(response?.error || 'Background request failed');
        }
        return { items: service.parse(response.data, settings) };
    } catch (error) {
        console.error(`Failed to fetch from ${service.name}`, error);
        return { error: 'fetch_failed' };
    }
};
