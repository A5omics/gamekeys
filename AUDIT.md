# Audit record

## 0.1.0 release candidate

Audited on 2026-08-30.

The release gate checks:

- constructor and policy semantics across physical, logical, and named bindings;
- QWERTY, AZERTY, Dvorak, named-key, repeat, case, and IME composition cases;
- native, observed, fallback, and unavailable label sources;
- rejected, missing, malformed, concurrent, invalidated, stale, and disposed layout-map states;
- property-based matching across generated strings and event policies;
- one million matching assertions and ten thousand concurrent label resolutions;
- strict TypeScript, declaration consumers, ESM, CommonJS, package contents, exports, and runtime dependency count;
- compressed bundle budgets and package linting;
- interactive behavior in Chromium, Firefox, and WebKit plus a native secure-context layout-map probe.

Exact results are recorded by CI for each commit. This document describes the release gate rather than claiming that testing proves the absence of every defect.
