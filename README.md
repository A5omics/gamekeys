# gamekeys

[![npm version](https://img.shields.io/npm/v/gamekeys.svg)](https://www.npmjs.com/package/gamekeys)
[![weekly downloads](https://img.shields.io/npm/dw/gamekeys.svg)](https://www.npmjs.com/package/gamekeys)
[![CI](https://github.com/Atomics-hub/gamekeys/actions/workflows/ci.yml/badge.svg)](https://github.com/Atomics-hub/gamekeys/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/gamekeys.svg)](./LICENSE)

Keyboard bindings for games that say what they mean.

`gamekeys` keeps physical controls, typed characters, and named keys separate so a WASD game still works on AZERTY, Dvorak, and other layouts—without making chat shortcuts or UI hotkeys behave strangely.

```bash
npm install gamekeys
```

```ts
import { logical, matchesKey, named, physical } from "gamekeys";

const moveUp = physical("KeyW"); // same keyboard position on every layout
const typeW = logical("w"); // the character the user meant to type
const pause = named("Escape"); // a named control key

window.addEventListener("keydown", (event) => {
  if (matchesKey(event, moveUp)) player.moveUp();
  if (matchesKey(event, pause)) game.pause();
});
```

On an AZERTY keyboard, pressing the key in the familiar W position can produce `{ code: "KeyW", key: "z" }`. `physical("KeyW")` matches it. `logical("w")` does not. That distinction is the package.

## Choose the intent

| You want                                      | Use                | Matches against      |
| --------------------------------------------- | ------------------ | -------------------- |
| A control in a stable physical position       | `physical("KeyW")` | `KeyboardEvent.code` |
| A character meaningful to the current layout  | `logical("w")`     | `KeyboardEvent.key`  |
| A named key such as Escape, Enter, or ArrowUp | `named("Escape")`  | `KeyboardEvent.key`  |

The constructors return small frozen data objects. Matching has no side effects and does not install a global listener.

## Policies are explicit

Games and editors often need different behavior during key repeat or IME composition. Each binding can decide:

```ts
const fireOnce = physical("Space", { repeat: "ignore" });
const submit = named("Enter", { composition: "ignore" });
const chatShortcut = logical("k", {
  case: "fold",
  composition: "ignore",
  repeat: "ignore",
});
```

- `repeat` defaults to `"allow"`.
- `composition` defaults to `"allow"` for physical bindings and `"ignore"` for logical and named bindings.
- Logical matching defaults to exact case. `case: "fold"` uses Unicode lowercasing.

Modifiers are deliberately not interpreted. Compose them in application code so the binding stays honest:

```ts
const save = logical("s", { case: "fold" });

if ((event.ctrlKey || event.metaKey) && matchesKey(event, save)) {
  saveDocument();
}
```

## Show the right label

A physical binding should not always be displayed as `W`. Where supported, `createKeyLabels()` uses the browser keyboard layout map. It degrades through observed events and an honest fallback instead of pretending it knows the user's layout.

```ts
import { createKeyLabels, physical } from "gamekeys";

const labels = createKeyLabels();
const label = await labels.resolve(physical("KeyW"));

// { value: "z", source: "layout-map" } on a supported AZERTY setup
// { value: "W", source: "fallback" } when the layout API is unavailable
```

Every result includes a source:

- `declared`: the binding already carries its logical or named label;
- `layout-map`: returned by the browser keyboard layout API;
- `observed`: learned from an unmodified, non-composing event you supplied;
- `fallback`: formatted from the physical code;
- `unknown`: no truthful label is available.

You can teach the resolver from events your app already receives:

```ts
window.addEventListener("keydown", (event) => {
  labels.observe(event);
});
```

Observed labels ignore modified and composing events. Native maps are cached, concurrent requests are deduplicated, stale async results cannot overwrite an invalidation, and a browser `layoutchange` event invalidates the cache automatically. Call `labels.dispose()` when the resolver is no longer needed.

For deterministic tests, inject the tiny keyboard boundary:

```ts
const labels = createKeyLabels({
  keyboard: {
    async getLayoutMap() {
      return new Map([["KeyW", "z"]]);
    },
  },
});
```

## Why not compare both `key` and `code`?

Because that creates accidental double meanings. A physical movement binding should not also activate when a user types the same letter from another position. A logical shortcut should not silently move when the layout produces a different character. The caller chooses one intent; `gamekeys` does exactly that one thing.

## Browser and runtime support

- Matching works anywhere that can provide a `KeyboardEvent`-shaped object.
- Native layout labels are feature-detected and require a supporting browser and secure context.
- ESM and CommonJS builds are included.
- TypeScript declarations are included.
- Node.js 18+ is supported for tooling, testing, and server-side consumers.
- There are zero runtime dependencies.

## Scope

`gamekeys` intentionally does not:

- install global event listeners;
- track held-key state or frame timing;
- assign action maps, rebinding UI, chords, or sequences;
- prevent default browser behavior;
- normalize gamepads, pointers, or touch input;
- guess a keyboard layout when the browser cannot report it.

Those layers can be built on top of explicit bindings without losing the distinction this package protects.

## Reliability

The release gate covers unit and property tests, one million stress assertions, layout-map races, package installation through both ESM and CommonJS, declaration correctness, export linting, bundle budgets, Chromium/Firefox/WebKit behavior, and a real secure-context layout-map check.

See [AUDIT.md](./AUDIT.md) for the current audit record and [SECURITY.md](./SECURITY.md) for the security boundary.

## Contributing

Issues and focused pull requests are welcome. Read [CONTRIBUTING.md](./CONTRIBUTING.md) before changing public semantics.

## License

MIT © Atomics Hub
