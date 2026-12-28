# Contributing to MetaSearch

Thanks for helping improve MetaSearch. Bug reports, fixes, translations and new integrations are all welcome.

## Reporting bugs and suggesting features

Search the [existing issues](https://github.com/mjysci/MetaSearch/issues) first. For a bug, include:

- Browser and version, and the MetaSearch version
- Search engine and the service involved (Hypothesis, Linkwarden or Linkding)
- Steps to reproduce, what you expected and what happened
- Any errors from the browser console

Remove API tokens, private URLs and personal bookmarks from logs and screenshots.

## Development setup

You need [Node.js](https://nodejs.org/) (LTS recommended). Fork the repository, then:

```bash
git clone https://github.com/<your-username>/MetaSearch.git
cd MetaSearch
npm install
npm run build     # bundle the content script into dist/
npm run package   # build, then create the Chrome and Firefox zips
npm test          # run the automated test suite
```

To load the extension in your browser, follow [Build from source](../README.md#build-from-source). After a change, rebuild, reload the extension and refresh the search page.

## Project layout

| Path | Contents |
| --- | --- |
| `src/content.js` | Detects the search engine and renders the results panel |
| `src/background.js` | Makes API requests for the content script |
| `src/services/index.js` | Service definitions and fetching |
| `src/services/sorting.js` | Sorting methods |
| `src/options.html`, `src/options.js` | Settings page |
| `src/styles/styles.css` | Results panel styles |
| `tests/` | Vitest regression tests |
| `_locales/` | UI translations |
| `manifest.json` | Chrome and Edge manifest (V3) |
| `manifest.firefox.json` | Firefox manifest (V2) |

## Common changes

### Add a service

1. Add an entry to `services` in `src/services/index.js`. Define its `id`, `name`, `enableKey`, `defaults`, `required`, `url`, `auth` and `parse`. The `parse` function should return items built with `toItem`, using the service `id` as the source.
2. In `src/options.html`, add the enable checkbox, priority field and settings tab.
3. In `src/options.js`, load, validate and save the new settings.
4. Add any new strings to every file in `_locales/`.
5. If the API URL does not match the existing host permissions, update both manifests.
6. Add a source color for the new results in `src/styles/styles.css`.

### Add a search engine

1. Add it to `searchEngines` in `src/content.js`, with how to read the query and where to insert the panel.
2. Add its URL to the permissions and content script matches in both manifests.

### Add a translation

Copy `_locales/en/messages.json` to `_locales/<locale>/messages.json` and translate the `message` values. Keep the keys unchanged.

## Testing

Run `npm test` for the automated test suite. It covers project consistency, settings, service requests and parsing, sorting, background requests and search page rendering.

For user-facing changes, also check by hand:

- [ ] `npm test` passes
- [ ] `npm run package` succeeds
- [ ] The extension works in a Chromium browser and in Firefox
- [ ] The settings page saves and reloads your values
- [ ] Results appear on the search engines your change affects
- [ ] A missing or wrong token shows an error message

Say in your pull request what you tested and what you could not.

## Code style

- Follow the style of the surrounding code.
- Use `browserAPI` rather than calling `chrome` or `browser` directly.
- Insert data from services with `textContent`, never `innerHTML`.
- Only link to `http` and `https` URLs from results.

## Commits and pull requests

Use [Conventional Commits](https://www.conventionalcommits.org/), for example `fix(linkding): handle trailing slash in URL`. Common types are `feat`, `fix`, `docs`, `style`, `refactor`, `test` and `chore`.

Keep each pull request to one change, explain what it does and why, and link any related issue. Include screenshots for UI changes. Update the README if behavior changes.

## License

Contributions are licensed under the project's [GPL-3.0 License](../LICENSE).