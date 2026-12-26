// Background script for handling API requests without CSP restrictions
const browserAPI = typeof browser !== 'undefined' ? browser : chrome;

const fetchJson = async (url, options) => {
    const response = await fetch(url, options);
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
};

browserAPI.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action !== 'fetchJson') return;

    fetchJson(request.url, request.options)
        .then(data => sendResponse({ success: true, data }))
        .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Required to use sendResponse asynchronously
});
