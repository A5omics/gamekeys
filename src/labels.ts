import type {
  KeyboardEventLike,
  KeyboardLayoutMapLike,
  KeyboardLike,
  KeyBinding,
  KeyLabel,
  KeyLabels,
  KeyLabelsOptions,
} from "./types.js";

function defaultKeyboard(): KeyboardLike | null {
  const root = globalThis as {
    navigator?: { keyboard?: Partial<KeyboardLike> };
  };
  const candidate = root.navigator?.keyboard;
  return candidate && typeof candidate.getLayoutMap === "function"
    ? (candidate as KeyboardLike)
    : null;
}

function mappedLabel(
  map: KeyboardLayoutMapLike | null,
  code: string,
): string | null {
  if (map === null) return null;
  try {
    const value = map.get(code);
    return typeof value === "string" && value.length > 0 ? value : null;
  } catch {
    return null;
  }
}

function observable(event: KeyboardEventLike): boolean {
  return (
    event.code.length > 0 &&
    event.key.length > 0 &&
    event.key !== "Unidentified" &&
    event.key !== "Dead" &&
    event.isComposing !== true &&
    event.altKey !== true &&
    event.ctrlKey !== true &&
    event.metaKey !== true &&
    event.shiftKey !== true
  );
}

/** Create an opt-in, disposable service for human-readable binding labels. */
export function createKeyLabels(options: KeyLabelsOptions = {}): KeyLabels {
  const keyboard =
    options.keyboard === undefined ? defaultKeyboard() : options.keyboard;
  const fallback =
    options.fallback === false
      ? null
      : (options.fallback ?? ((code: string) => code));

  const observed = new Map<string, string>();
  let generation = 0;
  let loaded = false;
  let nativeMap: KeyboardLayoutMapLike | null = null;
  let inFlight: Promise<KeyboardLayoutMapLike | null> | null = null;
  let disposed = false;

  async function load(): Promise<KeyboardLayoutMapLike | null> {
    if (loaded) return nativeMap;
    if (inFlight !== null) return inFlight;

    const requestedGeneration = generation;
    const task = (async (): Promise<KeyboardLayoutMapLike | null> => {
      let candidate: KeyboardLayoutMapLike | null = null;
      if (keyboard !== null) {
        try {
          const value = await keyboard.getLayoutMap();
          if (value && typeof value.get === "function") candidate = value;
        } catch {
          candidate = null;
        }
      }

      if (generation !== requestedGeneration) return load();
      nativeMap = candidate;
      loaded = true;
      return nativeMap;
    })();

    inFlight = task;
    try {
      return await task;
    } finally {
      if (inFlight === task) inFlight = null;
    }
  }

  function invalidate(): void {
    generation += 1;
    loaded = false;
    nativeMap = null;
    inFlight = null;
    observed.clear();
  }

  const onLayoutChange = (): void => invalidate();
  keyboard?.addEventListener?.("layoutchange", onLayoutChange);

  return Object.freeze({
    async resolve(binding: KeyBinding): Promise<KeyLabel> {
      if (binding.kind !== "physical") {
        return Object.freeze({ value: binding.key, source: "declared" });
      }

      const map = await load();
      const nativeValue = mappedLabel(map, binding.code);
      if (nativeValue !== null) {
        return Object.freeze({ value: nativeValue, source: "layout-map" });
      }

      const observedValue = observed.get(binding.code);
      if (observedValue !== undefined) {
        return Object.freeze({ value: observedValue, source: "observed" });
      }

      const fallbackValue = fallback?.(binding.code) ?? null;
      return fallbackValue === null || fallbackValue.length === 0
        ? Object.freeze({ value: null, source: "unknown" })
        : Object.freeze({ value: fallbackValue, source: "fallback" });
    },

    observe(event: KeyboardEventLike): boolean {
      if (disposed || !observable(event)) return false;
      observed.set(event.code, event.key);
      return true;
    },

    invalidate,

    async refresh(): Promise<void> {
      invalidate();
      await load();
    },

    dispose(): void {
      if (disposed) return;
      disposed = true;
      keyboard?.removeEventListener?.("layoutchange", onLayoutChange);
      invalidate();
    },
  });
}
