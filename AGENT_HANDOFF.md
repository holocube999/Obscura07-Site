# AGENT_HANDOFF — Obscura07-Site

## 2026-11-06 · production-a · NG-REForge #35
- Source-backed fix: `assets/embed-bridge.js` now synchronizes same-document History API `pushState` and `replaceState` routes with the trusted parent origin, preserving existing hashchange/popstate behavior and no-op top-level behavior.
- Regression: `tests/embed-bridge.test.mjs` covers initial/hash route, SPA history navigation, unrelated paths and top-level pages.
- Executed locally: Node v22.16.0, `node --test tests/embed-bridge.test.mjs`: 3 pass, 0 fail.
- Scope: site embedding only. No browser or GitHub Pages live deployment test; do not claim the overall site is complete.
- Next: run the full site test suite and verify actual iframe integration on nullgod.tech, then review PR and merge only if CI and acceptance permit.

## 2026-12-04 - Viewer route integration (#35)

Integrated original PR head ad37c01aabfdeae3b7cf6e79b4b8d41f788bd9a2 with site main 9826ae56756afb4547cbe5bfb2d78a3eb49a809f. The bridge sends one message per distinct route, including History API updates. Chromium exercised initial selection, encoded entry paths, replaceState, rejected cross-origin navigation and Back in the same document. A second check used the real nullgod.tech shell and deployed Viewer with only the candidate bridge substituted. The Warm Up private preview regression now verifies the runtime actually loaded by the viewer, independent of its cache version. Full local suite: 62 passed, none skipped. These checks cover site navigation and catalog wiring. The game builds have separate acceptance criteria. After publishing, repeat the official shell test without browser interception.
