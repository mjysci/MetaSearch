// Linkwarden integration module
let totalLinkwardenItems = [];

// Use browser API for cross-browser compatibility
const browserAPI = typeof browser !== 'undefined' ? browser : chrome;

const constructLinkwardenItem = (item) => {
    return {
        uri: item.url,
        document: {
            title: item.name || 'Untitled'
        },
        text: item.description || '',
        source: 'linkwarden'
    };
};

// Fetch items from Linkwarden API
const fetchLinkwardenItems = async (query) => {
    const settings = await browserAPI.storage.sync.get({
        linkwardenUrl: 'https://cloud.linkwarden.app',
        linkwardenApiToken: ''
    });

    if (!settings.linkwardenUrl || !settings.linkwardenApiToken) {
        return { error: 'credentials_missing' };
    }

    try {
        const requestUrl = `${settings.linkwardenUrl}/api/v1/links?searchByName=true&searchByUrl=true&searchByDescription=true&searchByTextContent=true&searchByTags=true&searchQueryString=${encodeURIComponent(query)}`;
        const requestOptions = {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${settings.linkwardenApiToken}`
            },
            mode: 'cors'
        };

        // Fetch in the background script to avoid the page's CORS and CSP limits
        const response = await browserAPI.runtime.sendMessage({
            action: 'fetchLinkwarden',
            url: requestUrl,
            options: requestOptions
        });
        if (!response?.success) {
            throw new Error(response?.error || 'Background request failed');
        }
        const data = response.data;

        totalLinkwardenItems = data.response.map(constructLinkwardenItem);
        return { items: totalLinkwardenItems };
    } catch (err) {
        console.error('Failed to fetch bookmarks', err);
        return { error: 'fetch_failed' };
    }
};

export { fetchLinkwardenItems };