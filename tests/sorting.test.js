import { describe, it, expect } from 'vitest';
import { sortResults } from '../src/services/sorting.js';

const item = (source, id, extra = {}) => ({
    source,
    uri: extra.uri ?? `https://example.com/${id}`,
    document: { title: extra.title ?? id },
    text: extra.text ?? '',
    tags: extra.tags,
    date: extra.date
});
const titles = results => results.map(r => r.document.title);
const priorities = { hypothesis: 1, linkwarden: 3, linkding: 2 };

describe('interleaving', () => {
    it('takes one result per service in priority order until all are used', () => {
        const results = [
            item('hypothesis', 'h1'), item('hypothesis', 'h2'), item('hypothesis', 'h3'),
            item('linkwarden', 'w1'),
            item('linkding', 'd1'), item('linkding', 'd2')
        ];
        expect(titles(sortResults(results, priorities, 'interleaving')))
            .toEqual(['w1', 'd1', 'h1', 'd2', 'h2', 'h3']);
    });
});

describe('compound', () => {
    it('groups by priority and keeps the order within each service', () => {
        const results = [
            item('hypothesis', 'h1'), item('linkwarden', 'w1'),
            item('hypothesis', 'h2'), item('linkwarden', 'w2')
        ];
        expect(titles(sortResults(results, priorities, 'compound')))
            .toEqual(['w1', 'w2', 'h1', 'h2']);
    });
});

describe('relevance', () => {
    const rank = (results, query) => titles(sortResults(results, priorities, 'relevance', query));

    it('is the default method', () => {
        const results = [item('linkwarden', 'other'), item('hypothesis', 'other2')];
        expect(sortResults(results, priorities)).toHaveLength(2);
    });

    it('weights title over tags over URL and text', () => {
        // The words are never adjacent in a title, so the phrase bonus cannot hide the weights
        const results = [
            item('linkding', 'text', { title: 'c', text: 'rust async' }),
            item('linkding', 'tag', { title: 'b', tags: ['rust', 'async'] }),
            item('linkding', 'title', { title: 'async in rust' })
        ];
        expect(rank(results, 'rust async')).toEqual(['async in rust', 'b', 'c']);
    });

    it('matches regardless of case and ignores service priority', () => {
        const results = [
            item('linkwarden', 'a', { title: 'nothing' }),
            item('hypothesis', 'b', { title: 'RUST Book' })
        ];
        expect(rank(results, '  rust ')).toEqual(['RUST Book', 'nothing']);
    });

    it('gives a bonus for the exact phrase in the title', () => {
        const results = [
            item('linkding', 'a', { title: 'book about rust', date: '2026-01-01' }),
            item('linkding', 'b', { title: 'rust book', date: '2020-01-01' })
        ];
        expect(rank(results, 'rust book')).toEqual(['rust book', 'book about rust']);
    });

    it('breaks ties by newest first, with undated or invalid dates last', () => {
        const results = [
            item('linkding', 'undated'),
            item('linkding', 'old', { date: '2020-01-01' }),
            item('linkding', 'bad', { date: 'yesterday-ish' }),
            item('linkding', 'new', { date: '2026-01-01' })
        ];
        expect(rank(results, 'zzz')).toEqual(['new', 'old', 'undated', 'bad']);
    });

    it('keeps a shared URI from one service only and boosts it', () => {
        const uri = 'https://shared.test';
        const results = [
            item('linkding', 'solo', { date: '2026-01-01' }),
            item('linkding', 'copy-old', { uri, date: '2020-01-01' }),
            item('hypothesis', 'copy-new', { uri, date: '2025-01-01' })
        ];
        expect(rank(results, 'zzz')).toEqual(['copy-new', 'solo']);
    });

    it('keeps several entries for one URI when they come from the same service', () => {
        const uri = 'https://page.test';
        const results = [item('hypothesis', 'n1', { uri }), item('hypothesis', 'n2', { uri })];
        expect(rank(results, 'n')).toHaveLength(2);
    });

    it('handles an empty query and empty results', () => {
        expect(rank([item('linkding', 'a')], '')).toEqual(['a']);
        expect(rank([], 'x')).toEqual([]);
    });
});
