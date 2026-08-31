import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";

import {
  createKeyLabels,
  logical,
  matchesKey,
  named,
  physical,
  type KeyboardLayoutMapLike,
} from "../src/index.js";

const iterations = 1_000_000;
const bindings = [
  physical("KeyW"),
  logical("z"),
  named("Escape"),
  logical("w", { case: "fold" }),
] as const;
const events = [
  { code: "KeyW", key: "z" },
  { code: "Escape", key: "Escape" },
  { code: "KeyW", key: "W" },
] as const;

let matches = 0;
const started = performance.now();
for (let index = 0; index < iterations; index += 1) {
  if (
    matchesKey(
      events[index % events.length]!,
      bindings[index % bindings.length]!,
    )
  ) {
    matches += 1;
  }
}
const elapsed = performance.now() - started;
assert.ok(matches > 0);
assert.ok(elapsed < 10_000, `matcher stress took ${elapsed.toFixed(1)}ms`);

let release!: (map: KeyboardLayoutMapLike) => void;
let calls = 0;
const pending = new Promise<KeyboardLayoutMapLike>((resolve) => {
  release = resolve;
});
const labels = createKeyLabels({
  keyboard: {
    getLayoutMap() {
      calls += 1;
      return pending;
    },
  },
});
const requests = Array.from({ length: 10_000 }, () =>
  labels.resolve(physical("KeyW")),
);
await Promise.resolve();
assert.equal(calls, 1);
release(new Map([["KeyW", "z"]]));
assert.ok((await Promise.all(requests)).every(({ value }) => value === "z"));

console.log(
  `Stress passed: ${iterations.toLocaleString()} matches in ${elapsed.toFixed(1)}ms; 10,000 label requests coalesced`,
);
