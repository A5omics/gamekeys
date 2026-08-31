# Contributing

Thanks for improving `gamekeys`.

## Development

Use Node.js 18 or newer.

```bash
npm install
npm run verify
npm run test:browsers
```

Run the interactive demo with `npm run demo`, then open `https://127.0.0.1:4173`.

## Public-semantics rule

The package exists to preserve the difference between physical position (`code`) and layout meaning (`key`). A change that blurs those concepts is out of scope even if it looks convenient for one layout.

Pull requests that change matching or labeling behavior should include:

- a minimal failing test first;
- at least one non-QWERTY or IME edge case where relevant;
- updated types and README examples for public API changes;
- a changelog entry when user-visible behavior changes.

## Pull requests

Keep changes focused, avoid runtime dependencies unless the benefit is exceptional, and ensure `npm run verify` and `npm run test:browsers` pass. By contributing, you agree that your work is licensed under the MIT license.
