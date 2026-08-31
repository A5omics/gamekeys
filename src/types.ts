export type EventPolicy = "allow" | "ignore";

export interface KeyBindingOptions {
  /** Whether auto-repeated keyboard events can match. Defaults to `allow`. */
  repeat?: EventPolicy;
  /** Whether events emitted during IME composition can match. */
  composition?: EventPolicy;
}

export interface LogicalKeyOptions extends KeyBindingOptions {
  /** Whether logical character comparison is exact or Unicode-lowercased. */
  case?: "exact" | "fold";
}

export interface BindingPolicy {
  readonly repeat: EventPolicy;
  readonly composition: EventPolicy;
}

export interface PhysicalKey<
  Code extends string = string,
> extends BindingPolicy {
  readonly kind: "physical";
  readonly code: Code;
}

export interface LogicalKey<Key extends string = string> extends BindingPolicy {
  readonly kind: "logical";
  readonly key: Key;
  readonly case: "exact" | "fold";
}

export interface NamedKey<Key extends string = string> extends BindingPolicy {
  readonly kind: "named";
  readonly key: Key;
}

export type KeyBinding = PhysicalKey | LogicalKey | NamedKey;

/** The subset of `KeyboardEvent` used by gamekeys. */
export interface KeyboardEventLike {
  readonly key: string;
  readonly code: string;
  readonly repeat?: boolean;
  readonly isComposing?: boolean;
  readonly altKey?: boolean;
  readonly ctrlKey?: boolean;
  readonly metaKey?: boolean;
  readonly shiftKey?: boolean;
}

/** A minimal, injectable version of the experimental browser layout map. */
export interface KeyboardLayoutMapLike {
  get(code: string): unknown;
}

/** A minimal, injectable version of `navigator.keyboard`. */
export interface KeyboardLike {
  getLayoutMap(): Promise<KeyboardLayoutMapLike>;
  addEventListener?(type: "layoutchange", listener: () => void): void;
  removeEventListener?(type: "layoutchange", listener: () => void): void;
}

export type KeyLabelSource =
  "declared" | "layout-map" | "observed" | "fallback" | "unknown";

export interface KeyLabel {
  readonly value: string | null;
  readonly source: KeyLabelSource;
}

export interface KeyLabelsOptions {
  /** Inject a keyboard API boundary. Omit to feature-detect `navigator.keyboard`. */
  keyboard?: KeyboardLike | null;
  /** Format an unavailable physical code, or disable fallback with `false`. */
  fallback?: false | ((code: string) => string | null);
}

export interface KeyLabels {
  resolve(binding: KeyBinding): Promise<KeyLabel>;
  /** Learn a label only from an unmodified, non-composing event supplied by the caller. */
  observe(event: KeyboardEventLike): boolean;
  /** Clear native and observed layout knowledge. */
  invalidate(): void;
  /** Force a fresh native-layout request when one is available. */
  refresh(): Promise<void>;
  /** Detach the optional `layoutchange` listener. */
  dispose(): void;
}
