import type { KeyboardEventLike, KeyBinding } from "./types.js";

function fold(value: string): string {
  return value.toLowerCase();
}

/** Match one event against one explicit key intent. */
export function matchesKey(
  event: KeyboardEventLike,
  binding: KeyBinding,
): boolean {
  if (binding.repeat === "ignore" && event.repeat === true) return false;
  if (binding.composition === "ignore" && event.isComposing === true) {
    return false;
  }

  switch (binding.kind) {
    case "physical":
      return event.code === binding.code;
    case "logical":
      return binding.case === "fold"
        ? fold(event.key) === fold(binding.key)
        : event.key === binding.key;
    case "named":
      return event.key === binding.key;
  }
}
