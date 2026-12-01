# Economic Terminal

A standalone browser-based financial analytics interface with customizable, draggable workspaces and simulated market data. No live financial feeds, real accounts or brokerage connections.

[![Verify demo](https://github.com/christoorich12/economic-terminal/actions/workflows/verify.yml/badge.svg)](https://github.com/christoorich12/economic-terminal/actions/workflows/verify.yml)
[![Browser smoke](https://github.com/christoorich12/economic-terminal/actions/workflows/browser.yml/badge.svg)](https://github.com/christoorich12/economic-terminal/actions/workflows/browser.yml)

![Economic Terminal desktop demonstration with simulated market data](assets/portfolio-preview.png)

The application header currently reads **Financial Terminal**. Economic Terminal is the repository and portfolio project name.

## Run locally

Requirements: Python 3 for the local server; Node.js 22 or newer for automated tests. Internet access lets the browser load the CDN libraries and Google Fonts listed in [third-party notices](THIRD_PARTY_NOTICES.md).

```powershell
git clone https://github.com/christoorich12/economic-terminal.git
cd economic-terminal
python -m http.server 8000 --bind 127.0.0.1
```

Open **http://127.0.0.1:8000/**. Keep this terminal running; use a second terminal for tests. Use HTTP rather than opening the HTML file directly, because the application uses browser modules and absolute local paths.

## Explore the demo

1. Open Dashboard or Markets to inspect synthetic quotes and sector data.
2. Switch to Options for generated chains, pricing calculations and volatility views.
3. Open Research to explore sample documents and locally saved notes.
4. Use Custom Workspace to arrange panels and try saved layouts.

Saved notes and layouts use browser local storage. They belong to this browser and origin; clearing site data removes them. Demo figures and research are illustrative, not live market reports or investment recommendations.

## Validation

The unit suite uses Node's built-in test runner and needs no package installation:

```powershell
npm test
```

To run the browser suite, leave the local server running and use:

```powershell
npm install --no-save --package-lock=false playwright@1.56.1
npx playwright install chromium
node tests/browser-smoke.mjs
node tests/browser-expiry.mjs
node tests/browser-persistence.mjs
```

The [browser CI workflow](.github/workflows/browser.yml) lists all browser checks, including any additional regression scripts. On Linux, Playwright may require `npx playwright install --with-deps chromium`.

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


## Development

See the [prioritized development backlog](DEVELOPMENT.md) for concrete follow-up work and acceptance criteria. Changes should include relevant tests and a focused pull request. The source is proprietary; see [LICENSE](LICENSE) before copying, modifying or distributing it. This development guide does not grant additional license rights.

Report reproducible interface bugs with browser/version, steps, expected behavior, actual behavior and whether clearing site data changes the result. Use synthetic examples and omit credentials, personal financial data and private infrastructure details. Do not post suspected credentials in a public issue.
