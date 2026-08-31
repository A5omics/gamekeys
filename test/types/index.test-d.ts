import {
  createKeyLabels,
  logical,
  matchesKey,
  named,
  physical,
  type KeyboardEventLike,
  type LogicalKey,
  type NamedKey,
  type PhysicalKey,
} from "gamekeys";

const event: KeyboardEventLike = { key: "z", code: "KeyW" };
const up = physical("KeyW");
const chat = logical("t");
const pause = named("Escape");

const exactPhysical: PhysicalKey<"KeyW"> = up;
const exactLogical: LogicalKey<"t"> = chat;
const exactNamed: NamedKey<"Escape"> = pause;

matchesKey(event, exactPhysical);
matchesKey(event, exactLogical);
matchesKey(event, exactNamed);

logical("w", { case: "fold", repeat: "ignore", composition: "allow" });
physical("KeyA", { repeat: "allow", composition: "ignore" });
named("Escape", { repeat: "ignore" });
createKeyLabels({ keyboard: null, fallback: false });
createKeyLabels({ keyboard: null, fallback: (code) => code });

// @ts-expect-error Intent objects are not interchangeable.
const _wrongLogical: LogicalKey = up;
// @ts-expect-error Raw strings are not bindings.
matchesKey(event, "KeyW");
// @ts-expect-error Repeat policies are bounded.
physical("KeyW", { repeat: "sometimes" });
// @ts-expect-error Composition policies are bounded.
named("Escape", { composition: "sometimes" });
// @ts-expect-error Case behavior is bounded.
logical("w", { case: "locale-magic" });
// @ts-expect-error A fallback returns a string or null.
createKeyLabels({ fallback: () => undefined });
