# MetaSearch

MetaSearch is a browser extension that shows matches from your own annotations and bookmarks next to your regular web search results.

Search as you normally do, and anything relevant you've saved in [Hypothesis](https://web.hypothes.is/), [Linkwarden](https://linkwarden.app/) or [Linkding](https://linkding.link/) appears in a sidebar panel.

[![Chrome Extension](https://cdn.jsdelivr.net/gh/mjysci/imgs@master/blog/chrome-badge.png)](https://chromewebstore.google.com/detail/metasearch/piaehekdjbnkabnooacmngfogfkggbbn) [![Firefox Add-ons](https://cdn.jsdelivr.net/gh/mjysci/imgs@master/blog/firefox-badge.png)](https://addons.mozilla.org/en-US/firefox/addon/metasearch-ai/) [![Edge Add-ons](https://cdn.jsdelivr.net/gh/mjysci/imgs@master/blog/edge-badge.png)](https://microsoftedge.microsoft.com/addons/detail/metasearch/mboclednjfkoandegegjfkpofmoogpkb)

## Features

- **Three sources:** Hypothesis annotations, Linkwarden links and Linkding bookmarks. Enable any combination.
- **Flexible sorting:** rank by relevance to your query, or by the priority you give each service.
- **Hypothesis options:** exclude annotations by tag, and merge multiple annotations on the same page.
- **Light, dark or system theme** for the settings page.
- **Localized** in English, Simplified Chinese, Traditional Chinese, Spanish, Portuguese, French, German, Japanese and Russian.

![MetaSearch sidebar next to search results](https://cdn.jsdelivr.net/gh/mjysci/imgs@master/blog/MetaSearch-sidebar.png)

## Supported search engines

| Search engine | Address |
| --- | --- |
| Google | `www.google.com` |
| Bing | `www.bing.com` |
| DuckDuckGo | `duckduckgo.com` |
| Baidu | `www.baidu.com` |
| Brave Search | `search.brave.com` |
| Yandex | `yandex.com` |
| SearXNG | HTTPS instances with a `/search` results URL |

Other regional domains, such as `google.co.uk`, are not currently matched.

## Installation

- **Chrome:** [Chrome Extension](https://chromewebstore.google.com/detail/metasearch/piaehekdjbnkabnooacmngfogfkggbbn)
- **Firefox:** [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/metasearch-ai/)
- **Microsoft Edge:** [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/metasearch/mboclednjfkoandegegjfkpofmoogpkb)

Store releases may lag behind the code in this repository.

### Build from source

You need [Node.js](https://nodejs.org/) (LTS recommended).

```bash
git clone https://github.com/mjysci/MetaSearch.git
cd MetaSearch
npm install
npm test
npm run package
```

This builds the extension and creates `dist/metasearch-chrome.zip` and `dist/metasearch-firefox.zip`.

- **Chrome / Edge:** open `chrome://extensions` or `edge://extensions`, enable **Developer mode**, click **Load unpacked** and select the repository folder.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and select `dist/metasearch-firefox.zip`. Temporary add-ons are removed when Firefox restarts.

## Setup

Open the extension's **Options** page (right-click the toolbar icon), enable the services you want, fill in their details and click **Save Settings**.

| Service | What you need | Where to get the token |
| --- | --- | --- |
| Hypothesis | Username and API token | [Developer settings](https://hypothes.is/account/developer) |
| Linkwarden | Instance URL and API token (URL defaults to `https://cloud.linkwarden.app`) | Settings → Access Tokens |
| Linkding | Instance URL and API token | Settings → Integrations |

For self-hosted instances, use an HTTPS URL without a trailing slash, for example `https://linkding.example.com`.

## Usage

Search on any supported engine. Results from your enabled services appear in the MetaSearch panel, 10 per page. Click a result to open it in a new tab.

### Sorting methods

| Method | Order | Uses priority |
| --- | --- | --- |
| **Relevance** (default) | Best match first, based on title, tags, URL and text. Newer items win ties. Duplicate URLs across services are removed. | No |
| **Interleaving** | Takes one result from each service in turn, highest priority first. | Yes |
| **Compound** | Shows all results from the highest-priority service, then the next. | Yes |

Priority ranges from 1 to 10. Higher numbers come first.

## Privacy

When you search on a supported engine, the extension sends your query to the services you have enabled, using your API token. Settings, including tokens, are kept in the browser's `storage.sync`, so they may sync across devices signed in to the same browser account.

## Troubleshooting

- **"Please check its settings":** a required field for that service is empty.
- **"Failed to fetch results":** check the token and instance URL. The browser console shows the underlying error.
- **No panel:** confirm the engine's address is in the table above, then reload the page. Search engines sometimes change their page layout, which can break the panel.

## Contributing

Contributions are welcome. See the [Contributing Guidelines](docs/CONTRIBUTING.md) for development setup, coding standards and pull requests. For bugs or questions, search the [existing issues](https://github.com/mjysci/MetaSearch/issues) before opening a new one.

## License

Licensed under [GPL-3.0](LICENSE).

## Acknowledgments

- [Freepik](https://www.freepik.com/) for the icon design
- [Hypothesis](https://web.hypothes.is/), [Linkwarden](https://linkwarden.app/) and [Linkding](https://linkding.link/)
- Everyone who has contributed to this project