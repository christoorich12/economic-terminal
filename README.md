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

Private staging release. Some tools are intentionally unavailable or planned. Browser testing, complete Git-history credential scanning and third-party license review are required before publication. No original private repository history imported. AI-assisted development; third-party attribution must be retained.
