import assert from "node:assert/strict";
import test from "node:test";

import {
  createKeyLabels,
  logical,
  matchesKey,
  named,
  physical,
  type KeyboardLayoutMapLike,
  type KeyboardLike,
} from "../src/index.js";

function keyEvent(overrides: Record<string, unknown> = {}) {
  return {
    key: "w",
    code: "KeyW",
    repeat: false,
    isComposing: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    ...overrides,
  };
}

class FakeKeyboard implements KeyboardLike {
  calls = 0;
  readonly listeners = new Set<() => void>();

  constructor(
    private readonly loader: (call: number) => Promise<KeyboardLayoutMapLike>,
  ) {}

  getLayoutMap(): Promise<KeyboardLayoutMapLike> {
    this.calls += 1;
    return this.loader(this.calls);
  }

  addEventListener(type: "layoutchange", listener: () => void): void {
    assert.equal(type, "layoutchange");
    this.listeners.add(listener);
  }

  removeEventListener(type: "layoutchange", listener: () => void): void {
    assert.equal(type, "layoutchange");
    this.listeners.delete(listener);
  }

  layoutChange(): void {
    for (const listener of this.listeners) listener();
  }
}

test("constructors preserve explicit intent, defaults, and immutability", () => {
  const up = physical("KeyW");
  const chat = logical("t");
  const pause = named("Escape");

  assert.deepEqual(up, {
    kind: "physical",
    code: "KeyW",
    repeat: "allow",
    composition: "allow",
  });
  assert.deepEqual(chat, {
    kind: "logical",
    key: "t",
    case: "exact",
    repeat: "allow",
    composition: "ignore",
  });
  assert.deepEqual(pause, {
    kind: "named",
    key: "Escape",
    repeat: "allow",
    composition: "ignore",
  });
  assert.ok(Object.isFrozen(up));
  assert.ok(Object.isFrozen(chat));
  assert.ok(Object.isFrozen(pause));
});

test("constructors reject empty values and invalid JavaScript policies", () => {
  assert.throws(() => physical(""), /non-empty/);
  assert.throws(() => logical(""), /non-empty/);
  assert.throws(() => named(""), /non-empty/);
  assert.throws(
    () => physical("KeyW", { repeat: "sometimes" as "allow" }),
    /repeat/,
  );
  assert.throws(
    () => named("Escape", { composition: "sometimes" as "allow" }),
    /composition/,
  );
  assert.throws(
    () => logical("w", { case: "locale-magic" as "exact" }),
    /case/,
  );
});

test("physical matching follows position, not produced character", () => {
  const up = physical("KeyW");
  assert.equal(matchesKey(keyEvent({ key: "w" }), up), true);
  assert.equal(matchesKey(keyEvent({ key: "z" }), up), true);
  assert.equal(matchesKey(keyEvent({ key: "," }), up), true);
  assert.equal(matchesKey(keyEvent({ key: "ㅈ" }), up), true);
  assert.equal(matchesKey(keyEvent({ code: "KeyZ", key: "w" }), up), false);
});

test("logical matching follows the active layout", () => {
  assert.equal(matchesKey(keyEvent({ key: "w" }), logical("w")), true);
  assert.equal(matchesKey(keyEvent({ key: "z" }), logical("w")), false);
  assert.equal(matchesKey(keyEvent({ key: "z" }), logical("z")), true);
  assert.equal(
    matchesKey(keyEvent({ key: "w", code: "KeyZ" }), logical("w")),
    true,
  );
});

test("named matching uses key values rather than positions", () => {
  const escape = named("Escape");
  assert.equal(
    matchesKey(keyEvent({ key: "Escape", code: "Escape" }), escape),
    true,
  );
  assert.equal(
    matchesKey(keyEvent({ key: "Esc", code: "Escape" }), escape),
    false,
  );
  assert.equal(
    matchesKey(keyEvent({ key: "Escape", code: "Backquote" }), escape),
    true,
  );
});

test("IME composition defaults preserve physical game controls", () => {
  const event = keyEvent({ key: "ㅁ", code: "KeyA", isComposing: true });
  assert.equal(matchesKey(event, physical("KeyA")), true);
  assert.equal(matchesKey(event, logical("ㅁ")), false);
  assert.equal(matchesKey(event, named("ㅁ")), false);
});

test("composition and repeat policies are explicit", () => {
  const event = keyEvent({ isComposing: true, repeat: true });
  assert.equal(
    matchesKey(
      event,
      physical("KeyW", { composition: "ignore", repeat: "allow" }),
    ),
    false,
  );
  assert.equal(
    matchesKey(event, logical("w", { composition: "allow", repeat: "ignore" })),
    false,
  );
  assert.equal(
    matchesKey(event, named("w", { composition: "allow", repeat: "allow" })),
    true,
  );
});

test("logical case folding is opt-in", () => {
  const shifted = keyEvent({ key: "W", shiftKey: true });
  assert.equal(matchesKey(shifted, logical("w")), false);
  assert.equal(matchesKey(shifted, logical("w", { case: "fold" })), true);
  assert.equal(matchesKey(shifted, physical("KeyW")), true);
  assert.equal(
    matchesKey(keyEvent({ key: "Ö" }), logical("ö", { case: "fold" })),
    true,
  );
});

test("declared labels avoid browser access", async () => {
  const keyboard = new FakeKeyboard(async () => new Map());
  const labels = createKeyLabels({ keyboard });
  assert.deepEqual(await labels.resolve(logical("q")), {
    value: "q",
    source: "declared",
  });
  assert.deepEqual(await labels.resolve(named("Escape")), {
    value: "Escape",
    source: "declared",
  });
  assert.equal(keyboard.calls, 0);
});

test("native layout maps provide physical labels", async () => {
  const keyboard = new FakeKeyboard(async () => new Map([["KeyW", "z"]]));
  const labels = createKeyLabels({ keyboard });
  assert.deepEqual(await labels.resolve(physical("KeyW")), {
    value: "z",
    source: "layout-map",
  });
  assert.equal(keyboard.calls, 1);
});

test("the default global keyboard boundary is feature-detected", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const keyboard = new FakeKeyboard(async () => new Map([["KeyW", "w"]]));

  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { keyboard },
  });
  try {
    const labels = createKeyLabels();
    assert.deepEqual(await labels.resolve(physical("KeyW")), {
      value: "w",
      source: "layout-map",
    });
    labels.dispose();
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "navigator", descriptor);
    else delete (globalThis as { navigator?: unknown }).navigator;
  }
});

test("missing global keyboard support degrades safely", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {},
  });
  try {
    assert.deepEqual(await createKeyLabels().resolve(physical("KeyW")), {
      value: "KeyW",
      source: "fallback",
    });
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "navigator", descriptor);
    else delete (globalThis as { navigator?: unknown }).navigator;
  }
});

test("rejected, malformed, and hostile maps degrade safely", async () => {
  const rejected = createKeyLabels({
    keyboard: new FakeKeyboard(async () => {
      const error = new Error("blocked");
      error.name = "SecurityError";
      throw error;
    }),
  });
  assert.deepEqual(await rejected.resolve(physical("KeyW")), {
    value: "KeyW",
    source: "fallback",
  });

  const malformed = createKeyLabels({
    keyboard: new FakeKeyboard(
      async () => ({ get: 42 }) as unknown as KeyboardLayoutMapLike,
    ),
  });
  assert.deepEqual(await malformed.resolve(physical("KeyW")), {
    value: "KeyW",
    source: "fallback",
  });

  const hostile = createKeyLabels({
    keyboard: new FakeKeyboard(async () => ({
      get() {
        throw new Error("hostile map");
      },
    })),
  });
  assert.deepEqual(await hostile.resolve(physical("KeyW")), {
    value: "KeyW",
    source: "fallback",
  });

  const nonString = createKeyLabels({
    keyboard: new FakeKeyboard(async () => new Map([["KeyW", 42]])),
  });
  assert.deepEqual(await nonString.resolve(physical("KeyW")), {
    value: "KeyW",
    source: "fallback",
  });
});

test("fallbacks can be customized or disabled", async () => {
  const custom = createKeyLabels({
    keyboard: null,
    fallback: (code) => `[${code}]`,
  });
  assert.deepEqual(await custom.resolve(physical("KeyW")), {
    value: "[KeyW]",
    source: "fallback",
  });

  const disabled = createKeyLabels({ keyboard: null, fallback: false });
  assert.deepEqual(await disabled.resolve(physical("KeyW")), {
    value: null,
    source: "unknown",
  });

  const empty = createKeyLabels({ keyboard: null, fallback: () => "" });
  assert.deepEqual(await empty.resolve(physical("KeyW")), {
    value: null,
    source: "unknown",
  });
});

test("caller-supplied observations fill native gaps", async () => {
  const labels = createKeyLabels({ keyboard: null });
  assert.equal(labels.observe(keyEvent({ key: "z", code: "KeyW" })), true);
  assert.deepEqual(await labels.resolve(physical("KeyW")), {
    value: "z",
    source: "observed",
  });
});

test("unsafe observations are rejected", async () => {
  const labels = createKeyLabels({ keyboard: null });
  const rejected = [
    keyEvent({ altKey: true }),
    keyEvent({ ctrlKey: true }),
    keyEvent({ metaKey: true }),
    keyEvent({ shiftKey: true }),
    keyEvent({ isComposing: true }),
    keyEvent({ key: "Dead" }),
    keyEvent({ key: "Unidentified" }),
    keyEvent({ key: "" }),
    keyEvent({ code: "" }),
  ];
  for (const event of rejected) assert.equal(labels.observe(event), false);
  assert.deepEqual(await labels.resolve(physical("KeyW")), {
    value: "KeyW",
    source: "fallback",
  });
});

test("native layout knowledge outranks observations", async () => {
  const labels = createKeyLabels({
    keyboard: new FakeKeyboard(async () => new Map([["KeyW", "z"]])),
  });
  labels.observe(keyEvent({ key: "w", code: "KeyW" }));
  assert.deepEqual(await labels.resolve(physical("KeyW")), {
    value: "z",
    source: "layout-map",
  });
});

test("concurrent requests coalesce one platform request", async () => {
  let release!: (map: KeyboardLayoutMapLike) => void;
  const pending = new Promise<KeyboardLayoutMapLike>((resolve) => {
    release = resolve;
  });
  const keyboard = new FakeKeyboard(async () => pending);
  const labels = createKeyLabels({ keyboard });
  const requests = Array.from({ length: 100 }, () =>
    labels.resolve(physical("KeyW")),
  );
  await Promise.resolve();
  assert.equal(keyboard.calls, 1);
  release(new Map([["KeyW", "w"]]));
  assert.ok((await Promise.all(requests)).every(({ value }) => value === "w"));
  assert.equal(keyboard.calls, 1);
});

test("layoutchange invalidates native and observed labels", async () => {
  const layouts = [new Map([["KeyW", "w"]]), new Map([["KeyW", "z"]])];
  const keyboard = new FakeKeyboard(
    async (call) => layouts[call - 1] ?? new Map(),
  );
  const labels = createKeyLabels({ keyboard });
  labels.observe(keyEvent({ key: "w", code: "KeyA" }));
  assert.equal((await labels.resolve(physical("KeyW"))).value, "w");
  keyboard.layoutChange();
  assert.equal((await labels.resolve(physical("KeyW"))).value, "z");
  assert.deepEqual(await labels.resolve(physical("KeyA")), {
    value: "KeyA",
    source: "fallback",
  });
  assert.equal(keyboard.calls, 2);
});

test("mid-flight layout changes cannot return stale maps", async () => {
  let releaseFirst!: (map: KeyboardLayoutMapLike) => void;
  const first = new Promise<KeyboardLayoutMapLike>((resolve) => {
    releaseFirst = resolve;
  });
  const keyboard = new FakeKeyboard(async (call) =>
    call === 1 ? first : new Map([["KeyW", "z"]]),
  );
  const labels = createKeyLabels({ keyboard });
  const oldRequest = labels.resolve(physical("KeyW"));
  await Promise.resolve();
  keyboard.layoutChange();
  const newRequest = labels.resolve(physical("KeyW"));
  releaseFirst(new Map([["KeyW", "w"]]));
  assert.deepEqual(await oldRequest, { value: "z", source: "layout-map" });
  assert.deepEqual(await newRequest, { value: "z", source: "layout-map" });
  assert.equal(keyboard.calls, 2);
});

test("refresh and dispose have bounded lifecycle behavior", async () => {
  const keyboard = new FakeKeyboard(
    async (call) => new Map([["KeyW", call === 1 ? "w" : "z"]]),
  );
  const labels = createKeyLabels({ keyboard });
  assert.equal(keyboard.listeners.size, 1);
  assert.equal((await labels.resolve(physical("KeyW"))).value, "w");
  await labels.refresh();
  assert.equal((await labels.resolve(physical("KeyW"))).value, "z");
  assert.equal(keyboard.calls, 2);
  labels.dispose();
  labels.dispose();
  assert.equal(keyboard.listeners.size, 0);
  assert.equal(labels.observe(keyEvent()), false);
});

test("returned services and results are frozen", async () => {
  const labels = createKeyLabels({ keyboard: null });
  const result = await labels.resolve(physical("KeyW"));
  assert.ok(Object.isFrozen(labels));
  assert.ok(Object.isFrozen(result));
});
