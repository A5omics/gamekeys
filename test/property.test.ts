import assert from "node:assert/strict";
import test from "node:test";

import fc from "fast-check";

import { logical, matchesKey, named, physical } from "../src/index.js";

const code = fc.constantFrom(
  "KeyA",
  "KeyQ",
  "KeyW",
  "KeyZ",
  "Digit1",
  "Semicolon",
  "Escape",
  "ArrowUp",
);
const key = fc.constantFrom(
  "a",
  "q",
  "w",
  "z",
  "A",
  "W",
  "ㅁ",
  "ф",
  "Dead",
  "Escape",
  "↑",
);
const policy = fc.constantFrom("allow" as const, "ignore" as const);

test("every binding kind obeys only its declared field and policies", () => {
  fc.assert(
    fc.property(
      code,
      key,
      fc.boolean(),
      fc.boolean(),
      policy,
      policy,
      code,
      key,
      (
        eventCode,
        eventKey,
        repeat,
        isComposing,
        repeatPolicy,
        composition,
        targetCode,
        targetKey,
      ) => {
        const event = { code: eventCode, key: eventKey, repeat, isComposing };
        const blocked =
          (repeatPolicy === "ignore" && repeat) ||
          (composition === "ignore" && isComposing);

        assert.equal(
          matchesKey(
            event,
            physical(targetCode, { repeat: repeatPolicy, composition }),
          ),
          !blocked && eventCode === targetCode,
        );
        assert.equal(
          matchesKey(
            event,
            logical(targetKey, { repeat: repeatPolicy, composition }),
          ),
          !blocked && eventKey === targetKey,
        );
        assert.equal(
          matchesKey(
            event,
            named(targetKey, { repeat: repeatPolicy, composition }),
          ),
          !blocked && eventKey === targetKey,
        );
      },
    ),
    { numRuns: 20_000 },
  );
});

test("case folding is exactly Unicode lowercasing", () => {
  fc.assert(
    fc.property(key, key, (eventKey, targetKey) => {
      assert.equal(
        matchesKey(
          { code: "Any", key: eventKey },
          logical(targetKey, { case: "fold" }),
        ),
        eventKey.toLowerCase() === targetKey.toLowerCase(),
      );
    }),
    { numRuns: 5_000 },
  );
});
