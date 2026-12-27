/**
 * Sorts search results using the interleaving method
 * @param {Array} results - Array of search results from different services
 * @param {Object} priorities - Object containing service priorities
 * @returns {Array} - Sorted results array
 */
function interleaveSortResults(results, priorities) {
    // Group results by service
    const groupedResults = {};
    results.forEach(result => {
        if (!groupedResults[result.source]) {
            groupedResults[result.source] = [];
        }
        groupedResults[result.source].push(result);
    });

    // Sort services by priority
    const services = Object.keys(groupedResults).sort((a, b) => {
        return priorities[b] - priorities[a];
    });

    // Initialize result array and service indices
    const sortedResults = [];
    const indices = {};
    services.forEach(service => indices[service] = 0);

    // Interleave results
    let activeServices = services.slice();
    while (activeServices.length > 0) {
        for (let i = 0; i < activeServices.length; i++) {
            const service = activeServices[i];
            const serviceResults = groupedResults[service];
            
            if (indices[service] < serviceResults.length) {
                sortedResults.push(serviceResults[indices[service]]);
                indices[service]++;
            } else {
                // Remove service if all its results have been used
                activeServices.splice(i, 1);
                i--;
            }
        }
    }

    return sortedResults;
}

/**
 * Sorts search results using the compound method
 * @param {Array} results - Array of search results from different services
 * @param {Object} priorities - Object containing service priorities
 * @returns {Array} - Sorted results array
 */
function compoundSortResults(results, priorities) {
    // Array.prototype.sort is stable, so order within a service is preserved
    return results.sort((a, b) => priorities[b.source] - priorities[a.source]);
}

const norm = value => String(value || '').toLowerCase();

/**
 * Ranks all results together by how well they match the query. Service priority
 * is ignored; equal scores are ordered newest first. Cross-service duplicates are dropped.
 * @param {Array} results - Array of search results from different services
 * @param {string} query - Search query
 * @returns {Array} - Sorted results array
 */
function relevanceSortResults(results, query) {
    const phrase = norm(query).trim();
    const terms = [...new Set(phrase.split(/\s+/).filter(Boolean))];

    const sources = new Map();
    results.forEach(r => {
        if (!sources.has(r.uri)) sources.set(r.uri, new Set());
        sources.get(r.uri).add(r.source);
    });

    const score = r => {
        const fields = [
            [norm(r.document.title), 3],
            [norm(r.tags?.join(' ')), 2],
            [norm(r.uri), 1],
            [norm(r.text), 1]
        ];
        // Each term counts once, in the best field where it appears
        let total = terms.reduce((sum, term) =>
            sum + Math.max(0, ...fields.filter(([v]) => v.includes(term)).map(([, w]) => w)), 0);
        total /= 3 * terms.length || 1;
        if (phrase && fields[0][0].includes(phrase)) total += 0.5;
        if (sources.get(r.uri).size > 1) total += 0.25;
        return total;
    };

    const time = r => Date.parse(r.date) || 0;
    const ranked = results
        .map(r => ({ r, s: score(r) }))
        .sort((a, b) => b.s - a.s || time(b.r) - time(a.r))
        .map(x => x.r);

    // Keep each URI only from the service holding its best-ranked copy
    const keptFrom = new Map();
    return ranked.filter(r => {
        if (!keptFrom.has(r.uri)) keptFrom.set(r.uri, r.source);
        return keptFrom.get(r.uri) === r.source;
    });
}

/**
 * Main sorting function that delegates to the appropriate sorting method
 * @param {Array} results - Array of search results
 * @param {Object} priorities - Object containing service priorities
 * @param {string} method - Sorting method ('relevance', 'interleaving' or 'compound')
 * @returns {Array} - Sorted results array
 */
export function sortResults(results, priorities, method = 'relevance', query = '') {
    if (method === 'relevance') {
        return relevanceSortResults(results, query);
    }
    if (method === 'interleaving') {
        return interleaveSortResults(results, priorities);
    }
    return compoundSortResults(results, priorities);
}