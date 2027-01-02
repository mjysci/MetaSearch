import { services, fetchService } from './services/index.js';
import { sortResults } from './services/sorting.js';

let currentPage = 1;
let totalItems = [];
let resultsPanel = null;
let sidebarObserver = null;
const ITEMS_PER_PAGE = 10;
const contentInstance = {};

// A previous copy of the content script may still be observing the page
globalThis.__metasearchSidebarObserver?.disconnect();
globalThis.__metasearchContentInstance = contentInstance;

// Use browser API for cross-browser compatibility
const browserAPI = typeof browser !== 'undefined' ? browser : chrome;

// Which services are on, and their priorities
const getServiceSettings = () => browserAPI.storage.sync.get(Object.fromEntries(
    services.flatMap(({ id, enableKey }) => [[enableKey, false], [`${id}Priority`, 1]])
));

const getQueryParameter = (param) => new URLSearchParams(window.location.search).get(param);

const isSearxNG = () => {
    return (
        document.querySelector('meta[name="generator"][content*="searxng"]') !== null ||
        document.querySelector('a[href*="searx/preferences"]') !== null
    );
};

const searchEngines = {
    'google.com': { getQuery: () => getQueryParameter('q'), sidebarSelector: '#rhs' },
    'bing.com': { getQuery: () => getQueryParameter('q'), sidebarSelector: '#b_context' },
    'duckduckgo.com': { getQuery: () => getQueryParameter('q'), sidebarSelector: 'section[data-area=sidebar]' },
    'baidu.com': { getQuery: () => getQueryParameter('wd'), sidebarSelector: '#content_right' },
    'brave.com': { getQuery: () => getQueryParameter('q'), sidebarSelector: '.serp-columns-side, #search-sidebar-anchor, aside.sidebar, .sidebar' },
    'yandex.com': { getQuery: () => getQueryParameter('text'), sidebarSelector: '#search-result-aside' },
    'searx': { getQuery: () => getQueryParameter('q'), sidebarSelector: '#sidebar' }
};

const getCurrentSearchQuery = () => {
    if (isSearxNG()) {
        return getQueryParameter('q');
    }
    const currentDomain = Object.keys(searchEngines).find(domain =>
        window.location.hostname.includes(domain));
    return currentDomain ? searchEngines[currentDomain].getQuery() : null;
};

const getCurrentSearchEngine = () => {
    if (isSearxNG()) {
        return 'searx';
    }
    return Object.keys(searchEngines).find(domain =>
        window.location.hostname.includes(domain))
};

const createResultsContainer = () => {
    const browserAPI = typeof browser !== 'undefined' ? browser : chrome;
    const container = document.createElement('div');
    container.id = 'results-panel';

    const heading = document.createElement('h3');
    heading.textContent = browserAPI.i18n.getMessage('extensionName');
    const content = document.createElement('div');
    content.id = 'items-content';
    const loading = document.createElement('div');
    loading.className = 'loading';
    loading.textContent = browserAPI.i18n.getMessage('loading');

    content.appendChild(loading);
    container.append(heading, content);
    resultsPanel = container;
    return container;
};

const createFallbackSidebar = {
    'google.com': () => {
        const parent = document.querySelector('#rcnt');
        if (!parent) return null;
        const sidebarContainer = document.createElement('div');
        sidebarContainer.id = 'rhs';
        sidebarContainer.className = 'TQc1id hSOk2e rhstc4';
        parent.appendChild(sidebarContainer);
        return sidebarContainer;
    },
    'baidu.com': () => {
        const sidebarContainer = document.createElement('div');
        sidebarContainer.id = 'content_right';
        sidebarContainer.className = 'cr-offset';
        const contentLeft = document.querySelector('#content_left');
        const parent = contentLeft?.parentElement ||
            document.querySelector('#wrapper_wrapper, #container') ||
            document.body;
        if (!parent) return null;
        if (contentLeft?.parentElement === parent) {
            parent.insertBefore(sidebarContainer, contentLeft.nextSibling);
        } else {
            parent.appendChild(sidebarContainer);
        }
        return sidebarContainer;
    }
};

const getSidebar = (selector) => {
    const sidebars = [...document.querySelectorAll(selector)];
    return sidebars.find(sidebar => sidebar.dataset.metasearchFallback !== 'true') || sidebars[0] || null;
};

const injectResultsIntoSidebar = () => {
    const currentEngine = getCurrentSearchEngine();
    if (!currentEngine) return;

    const sidebarSelector = searchEngines[currentEngine].sidebarSelector;
    let sidebar = getSidebar(sidebarSelector);

    if (sidebar) {
        if (currentEngine === 'baidu.com') {
            // Baidu hides its right column with this class in some layouts
            sidebar.classList.remove('content-right-hidden');
            const style = window.getComputedStyle?.(sidebar);
            if (style?.display === 'none') {
                sidebar.style.setProperty('display', 'block', 'important');
            }
            if (style?.visibility === 'hidden') {
                sidebar.style.setProperty('visibility', 'visible', 'important');
            }
        }
    } else if (createFallbackSidebar[currentEngine]) {
        sidebar = createFallbackSidebar[currentEngine]();
        if (sidebar) sidebar.dataset.metasearchFallback = 'true';
    }

    // Remove an earlier temporary sidebar once the real one has appeared
    [...document.querySelectorAll(sidebarSelector)]
        .filter(element => element.dataset.metasearchFallback === 'true' && element !== sidebar)
        .forEach(element => element.remove());

    if (!sidebar) return;

    const existingPanel = document.getElementById('results-panel');
    if (existingPanel && existingPanel !== resultsPanel) existingPanel.remove();

    if (!resultsPanel) createResultsContainer();
    if (!sidebar.contains(resultsPanel)) sidebar.prepend(resultsPanel);
};

const observeSidebar = (engine, query) => {
    if (sidebarObserver || typeof MutationObserver === 'undefined' || !document.body) return;

    sidebarObserver = new MutationObserver(() => {
        if (typeof document === 'undefined' ||
            globalThis.__metasearchContentInstance !== contentInstance ||
            getCurrentSearchEngine() !== engine ||
            getCurrentSearchQuery() !== query) {
            return;
        }
        const sidebar = getSidebar(searchEngines[engine].sidebarSelector);
        if (!sidebar || !resultsPanel || !sidebar.contains(resultsPanel)) {
            injectResultsIntoSidebar();
        }
    });
    sidebarObserver.observe(document.body, { childList: true, subtree: true });
    globalThis.__metasearchSidebarObserver = sidebarObserver;
};

const displayResults = () => {
    injectResultsIntoSidebar();

    const contentDiv = document.getElementById('items-content');
    if (!contentDiv) {
        console.error('Content div not found');
        return;
    }

    contentDiv.replaceChildren();

    if (totalItems.length > 0) {
        const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
        const endIdx = Math.min(startIdx + ITEMS_PER_PAGE, totalItems.length);
        const currentItems = totalItems.slice(startIdx, endIdx);

        currentItems.forEach(item => {
            const itemDiv = document.createElement('a');
            itemDiv.className = 'item-div';
            itemDiv.setAttribute('data-source', item.source);
            if (/^https?:\/\//i.test(item.uri)) {
                itemDiv.href = item.uri;
            }
            itemDiv.target = '_blank';
            itemDiv.rel = 'noopener noreferrer';

            const titleDiv = document.createElement('div');
            const title = document.createElement('strong');
            title.textContent = item.document.title || 'Untitled';
            titleDiv.appendChild(title);
            const textDiv = document.createElement('div');
            textDiv.textContent = item.text || '';
            itemDiv.append(titleDiv, textDiv);
            contentDiv.appendChild(itemDiv);
        });

        const paginationDiv = document.createElement('div');
        paginationDiv.className = 'pagination';

        const prevButton = document.createElement('button');
        prevButton.textContent = 'Previous';
        prevButton.disabled = currentPage === 1;
        prevButton.onclick = () => {
            if (currentPage > 1) {
                currentPage--;
                displayResults();
            }
        };

        const nextButton = document.createElement('button');
        nextButton.textContent = 'Next';
        nextButton.disabled = currentPage >= Math.ceil(totalItems.length / ITEMS_PER_PAGE);
        nextButton.onclick = () => {
            if (currentPage < Math.ceil(totalItems.length / ITEMS_PER_PAGE)) {
                currentPage++;
                displayResults();
            }
        };

        const pageInfo = document.createElement('span');
        pageInfo.className = 'page-info';
        pageInfo.textContent = `Page ${currentPage} of ${Math.ceil(totalItems.length / ITEMS_PER_PAGE)}`;

        paginationDiv.appendChild(prevButton);
        paginationDiv.appendChild(pageInfo);
        paginationDiv.appendChild(nextButton);
        contentDiv.appendChild(paginationDiv);
    }
};

const handleSearchResults = async (query) => {
    // Show sidebar with loading state immediately
    injectResultsIntoSidebar();
    // Baidu can render or replace its sidebar after the page loads
    observeSidebar(getCurrentSearchEngine(), query);

    const settings = await getServiceSettings();
    const sources = services
        .filter(service => settings[service.enableKey])
        .map(service => ({
            service,
            name: service.name,
            priority: settings[`${service.id}Priority`]
        }));

    const settled = await Promise.allSettled(sources.map(({ service }) => fetchService(service, query)));
    const allItems = [];
    const problems = [];

    settled.forEach((outcome, i) => {
        const { name, priority } = sources[i];
        const result = outcome.status === 'fulfilled' ? outcome.value : { error: 'fetch_failed' };
        if (result.error === 'credentials_missing') {
            problems.push(`${name}: please check its settings.`);
        } else if (result.error) {
            problems.push(`${name}: failed to fetch results.`);
        } else {
            allItems.push(...result.items.map(item => ({ ...item, priority })));
        }
    });

    // Get sorting method from storage
    const { sortingMethod = 'relevance' } = await browserAPI.storage.sync.get({ sortingMethod: 'relevance' });
    
    const priorities = Object.fromEntries(services.map(({ id }) => [id, settings[`${id}Priority`]]));
    
    // Sort items using the selected method
    totalItems = sortResults(allItems, priorities, sortingMethod, query);
    displayResults();

    const contentDiv = document.getElementById('items-content');
    problems.forEach(message => {
        const note = document.createElement('p');
        note.textContent = message;
        contentDiv?.prepend(note);
    });
};

// Move sidebar injection before search
const query = getCurrentSearchQuery();
if (query) {
    handleSearchResults(query);
}