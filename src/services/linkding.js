// Linkding integration module
let totalLinkdingItems = [];

// Use browser API for cross-browser compatibility
const browserAPI = typeof browser !== 'undefined' ? browser : chrome;

const constructLinkdingItem = (item) => {
    return {
        uri: item.url,
        document: {
            title: item.title || 'Untitled'
        },
        text: item.description || '',
        source: 'linkding'
    };
};

// Fetch items from Linkding API
const fetchLinkdingItems = async (query) => {
    const settings = await browserAPI.storage.sync.get({
        linkdingUrl: '',
        linkdingApiToken: ''
    });

    if (!settings.linkdingUrl || !settings.linkdingApiToken) {
        return { error: 'credentials_missing' };
    }

    try {
        const requestUrl = `${settings.linkdingUrl}/api/bookmarks/?q=${encodeURIComponent(query)}`;
        const requestOptions = {
            method: 'GET',
            headers: {
                'Authorization': `Token ${settings.linkdingApiToken}`
            },
            mode: 'cors'
        };

        // Fetch in the background script to avoid the page's CORS and CSP limits
        const response = await browserAPI.runtime.sendMessage({
            action: 'fetchLinkding',
            url: requestUrl,
            options: requestOptions
        });
        if (!response?.success) {
            throw new Error(response?.error || 'Background request failed');
        }
        const data = response.data;

        // Linkding API returns results in a 'results' array
        totalLinkdingItems = data.results.map(constructLinkdingItem);
        return { items: totalLinkdingItems };
    } catch (err) {
        console.error('Failed to fetch bookmarks from Linkding', err);
        return { error: 'fetch_failed' };
    }
};

export { fetchLinkdingItems };