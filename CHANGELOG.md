# Changelog

All notable changes to MetaSearch are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.5.2] - 2027-01-02

### Changed
- Firefox now requires version 140 on desktop and 142 on Android for built-in data collection consent.
- Updated the production bundle target to ES2020 to avoid false-positive Firefox security warnings.

### Security
- Rendered localized panel labels using text nodes instead of HTML.

## [1.5.1] - 2026-12-29

### Fixed
- Baidu sidebar is shown even when the page hides or replaces it after loading.
- Brave sidebar is found across layout changes.

## [1.5.0] - 2026-12-29

### Added
- Localization for Traditional Chinese, Spanish, Portuguese, French, German, Japanese and Russian.

## [1.4.1] - 2026-12-28

### Added
- Automated tests for search engine detection, settings, service fetching, sorting, background requests and project consistency.

### Changed
- Consolidated the Hypothesis, Linkwarden and Linkding integrations behind shared service and request handling code.

## [1.4.0] - 2026-12-27

### Added
- Relevance sorting, now the default. Results from all services are ranked together by how well they match your search, with the newest first when scores are equal.
- A link found in more than one service is shown from only one of them and ranked slightly higher.

### Fixed
- Compound sorting now reliably keeps each service's original result order.

### Upgrade note
- If you have saved your settings before, select **Relevance** in Options to use it. Interleaving and Compound sorting are still available and use service priority.

## [1.3.3] - 2026-12-26

### Changed
- Internal refactor: service clients, background message handling and settings validation now share common, list-driven code.

## [1.3.2] - 2026-12-26

### Changed
- Services are queried in parallel. If one fails or isn't configured, results from the others still appear, with a short note about the problem.
- API requests go through the background script in both Chrome and Firefox.

### Fixed
- Invalid settings are no longer saved.

### Security
- Fixed HTML injection: result titles and text are inserted as plain text, and only `http` and `https` results become clickable links.
- Removed the unused `activeTab` permission.

## [1.3.0] - 2025-04-02

### Added
- Linkding support.

## [1.2.0] - 2025-04-01

### Added
- English and Simplified Chinese localization.

## [1.1.3] - 2025-04-01

### Fixed
- Sidebar width on Google.

## [1.1.2] - 2025-03-17

### Changed
- Improved the settings page.
- New icon.

### Fixed
- Chrome packaging.

## [1.1.1] - 2025-03-01

### Fixed
- DuckDuckGo and SearXNG support in Firefox.

## [1.1.0] - 2025-03-01

### Added
- Firefox support.

## [1.0.0] - 2025-03-01

### Added
- Initial release.

[1.5.2]: https://github.com/mjysci/MetaSearch/compare/v1.5.1...v1.5.2
[1.5.1]: https://github.com/mjysci/MetaSearch/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/mjysci/MetaSearch/compare/v1.4.1...v1.5.0
[1.4.1]: https://github.com/mjysci/MetaSearch/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/mjysci/MetaSearch/commit/e5a06a3
[1.3.3]: https://github.com/mjysci/MetaSearch/commit/7c228ff
[1.3.2]: https://github.com/mjysci/MetaSearch/compare/v1.3.0...5c6fd33
[1.3.0]: https://github.com/mjysci/MetaSearch/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/mjysci/MetaSearch/compare/v1.1.2...v1.2.0
[1.1.3]: https://github.com/mjysci/MetaSearch/commit/562a28c
[1.1.2]: https://github.com/mjysci/MetaSearch/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/mjysci/MetaSearch/releases/tag/v1.1.1
[1.1.0]: https://github.com/mjysci/MetaSearch/commit/f124bdd
[1.0.0]: https://github.com/mjysci/MetaSearch/commit/ebd0ecf
