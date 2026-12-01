# Development backlog

Priorities reflect user impact and regression risk, rather than pull-request counts. One change should solve one coherent problem. Preserve the interface, simulated data boundary and proprietary license.

| Priority | Work | Acceptance criteria | Status |
| --- | --- | --- | --- |
| P1 | Reject impossible option expiry dates | Reject rollover dates and non-leap February 29; keep valid winter/summer 4pm New York closes independent of viewer timezone. | [PR #2](https://github.com/christoorich12/economic-terminal/pull/2) |
| P1 | Cover pricing and notebook sanitization | Verify benchmark prices, parity, numerical Greeks/units, expired limits, escaped fallbacks and real browser sanitization. | [PR #1](https://github.com/christoorich12/economic-terminal/pull/1) |
| P1 | Workspace reset and pending-save lifecycle | Reproduce a queued `save()` followed by `clear()`; a reset must not restore the old state when the debounce fires. Verify reset/reload behavior and storage failure recovery. | [PR #4](https://github.com/christoorich12/economic-terminal/pull/4) |
| P2 | Keyboard and accessible-name audit | Exercise all eight tabs and workspace toolbar actions using only a keyboard. Record focus order, accessible names and selected-tab semantics before proposing changes; preserve visual design. | Open |
| P2 | Dependency failure regression coverage | Block each CDN dependency in browser tests and verify explicit fallback behavior or an actionable failure without unsafe HTML or uncaught page errors. | Open |
| P2 | Browser-local persistence regression coverage | Test saved layouts and research notes across reloads, malformed storage, old schema versions and denied storage access using isolated browser contexts. | Open |
| P3 | Measure workspace rendering performance | Capture a repeatable profile with a documented panel count; optimize only measured bottlenecks and compare before/after timings. | Open |

## Testing conventions

Run `npm test` before opening a pull request. Browser changes require the browser scripts listed in `.github/workflows/browser.yml`, served from the repository root on `127.0.0.1:8000`. Add a failing regression case when fixing a reproducible bug. Compare the final diff to the base branch and preserve existing UTF-8 text.

Use independent feature branches and respect required checks and branch protections. Record co-authors only when identifiable people actually contribute; AI assistance alone does not establish a human co-author. Never include real credentials, user data or private platform details in examples, tests, screenshots or issue reports.

Before release, run the full-history secret scan as well as current-source checks, retain `THIRD_PARTY_NOTICES.md`, and verify that `LICENSE` is unchanged. A clean scanner result is evidence, not a guarantee of security.
