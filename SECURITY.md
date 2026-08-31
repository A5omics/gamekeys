# Security policy

## Supported versions

Security fixes are applied to the latest published release.

## Reporting a vulnerability

Please use GitHub's private vulnerability reporting for this repository. Do not open a public issue containing exploit details, private user data, or an undisclosed browser vulnerability.

Include the affected version, runtime or browser, a minimal reproduction, expected impact, and any suggested mitigation. You should receive an acknowledgement within seven days.

## Security boundary

`gamekeys` is a pure matching library plus an optional keyboard-label resolver. It does not register global listeners, send network requests, persist data, execute strings, or inspect keystrokes unless the caller explicitly passes an event to `matchesKey()` or `observe()`.

Applications remain responsible for:

- deciding when and where keyboard input should be captured;
- preventing browser defaults only when appropriate;
- avoiding sensitive shortcut activation during text entry;
- treating labels as display text rather than trusted HTML;
- applying their own authorization and game-state checks.

The label resolver accepts browser-provided or injected values as untrusted strings and returns them without placing them in the DOM. Consumers should assign labels with `textContent`, not `innerHTML`.
