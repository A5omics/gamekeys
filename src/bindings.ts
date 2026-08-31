import type {
  BindingPolicy,
  KeyBindingOptions,
  LogicalKey,
  LogicalKeyOptions,
  NamedKey,
  PhysicalKey,
} from "./types.js";

const DEFAULT_ALLOW: BindingPolicy = Object.freeze({
  repeat: "allow",
  composition: "allow",
});

const DEFAULT_IGNORE_COMPOSITION: BindingPolicy = Object.freeze({
  repeat: "allow",
  composition: "ignore",
});

function requireNonEmpty(value: string, label: string): void {
  if (typeof value !== "string" || value.length === 0) {
    throw new TypeError(`${label} must be a non-empty string`);
  }
}

function selectPolicy(
  options: KeyBindingOptions | undefined,
  defaults: BindingPolicy,
): BindingPolicy {
  const repeat = options?.repeat ?? defaults.repeat;
  const composition = options?.composition ?? defaults.composition;

  if (repeat !== "allow" && repeat !== "ignore") {
    throw new TypeError("repeat must be 'allow' or 'ignore'");
  }
  if (composition !== "allow" && composition !== "ignore") {
    throw new TypeError("composition must be 'allow' or 'ignore'");
  }

  return { repeat, composition };
}

/** Declare a keyboard position that matches `KeyboardEvent.code`. */
export function physical<const Code extends string>(
  code: Code,
  options?: KeyBindingOptions,
): PhysicalKey<Code> {
  requireNonEmpty(code, "physical code");
  const selected = selectPolicy(options, DEFAULT_ALLOW);
  return Object.freeze({ kind: "physical", code, ...selected });
}

/** Declare a layout-produced character that matches `KeyboardEvent.key`. */
export function logical<const Key extends string>(
  key: Key,
  options?: LogicalKeyOptions,
): LogicalKey<Key> {
  requireNonEmpty(key, "logical key");
  const selected = selectPolicy(options, DEFAULT_IGNORE_COMPOSITION);
  const letterCase = options?.case ?? "exact";
  if (letterCase !== "exact" && letterCase !== "fold") {
    throw new TypeError("case must be 'exact' or 'fold'");
  }
  return Object.freeze({
    kind: "logical",
    key,
    case: letterCase,
    ...selected,
  });
}

/** Declare a standardized non-writing-system `KeyboardEvent.key` value. */
export function named<const Key extends string>(
  key: Key,
  options?: KeyBindingOptions,
): NamedKey<Key> {
  requireNonEmpty(key, "named key");
  const selected = selectPolicy(options, DEFAULT_IGNORE_COMPOSITION);
  return Object.freeze({ kind: "named", key, ...selected });
}
