# Financial Terminal

A standalone browser-based financial analytics interface with customizable, draggable workspaces and simulated market data. No live financial feeds, real accounts or brokerage connections.

## Run locally

Clone this repository, then from its root run `python -m http.server 8000`. Open http://localhost:8000/. Some interface libraries are loaded from public CDNs. Run `npm test` to check the fixture adapter.

## Features

- Bottom-tab navigation: Dashboard, Markets, Options, Macro, Research, News, Custom Workspace and Portfolio.
- Modular free-form workspace, layout saving and panel tools.
- Sample market quotes, watchlists, market news, options calculations and research.
- CSV and JSON watchlist exports.
- Standalone simulated data, clearly labeled; no login or paid data subscriptions required.

The dedicated ticker-command bar and interactive price-chart engine have been removed. Lightweight charts used for analytics (including macro and options) remain.

## Architecture

- `terminal/workspace`: panel registry, free-form layout and persistence.
- `terminal/widgets`: market and dashboard tools.
- `terminal/options`: options calculations and generated chains.
- `terminal/research`: sample research and notebook panels.
- `api.js`: local fixture adapter; unsupported endpoints fail closed.

## Release status

Public portfolio release prepared on December 1, 2026. The interface uses simulated data; some tools are intentionally unavailable or planned. Repository visibility is managed separately.

The security audit covered all tracked source files and the complete available Git history. Gitleaks detected no secrets; the authentication and API adapters use local demo fixtures, and remote API writes are disabled. Automated tests, JavaScript syntax checks and the browser smoke test passed. These checks do not guarantee the absence of every possible vulnerability or secret.

No original private repository history was imported. AI-assisted development. Original source remains proprietary and all rights reserved under [LICENSE](LICENSE). External components retain their own licenses; complete upstream notices, license texts and source links are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
