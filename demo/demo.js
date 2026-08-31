import {
  createKeyLabels,
  logical,
  matchesKey,
  named,
  physical,
} from "./dist/index.js";

const movement = {
  KeyW: physical("KeyW"),
  KeyA: physical("KeyA"),
  KeyS: physical("KeyS"),
  KeyD: physical("KeyD"),
};
const logicalW = logical("w", { case: "fold" });
const escape = named("Escape");
const labels = createKeyLabels();

const orb = document.querySelector("#orb");
const lastEvent = document.querySelector("#last-event");
const physicalState = document.querySelector("#physical-state");
const logicalState = document.querySelector("#logical-state");
const namedState = document.querySelector("#named-state");
let x = 50;
let y = 50;

function state(element, matched) {
  element.textContent = matched ? "match" : "no match";
  element.dataset.matched = String(matched);
}

function renderEvent(event) {
  const physicalMatch = matchesKey(event, movement.KeyW);
  const logicalMatch = matchesKey(event, logicalW);
  const namedMatch = matchesKey(event, escape);
  lastEvent.textContent = JSON.stringify(
    {
      key: event.key,
      code: event.code,
      composing: event.isComposing === true,
      repeat: event.repeat === true,
    },
    null,
    2,
  );
  state(physicalState, physicalMatch);
  state(logicalState, logicalMatch);
  state(namedState, namedMatch);
  return { physicalMatch, logicalMatch, namedMatch };
}

function move(event) {
  const step = 7;
  if (matchesKey(event, movement.KeyW)) y -= step;
  if (matchesKey(event, movement.KeyS)) y += step;
  if (matchesKey(event, movement.KeyA)) x -= step;
  if (matchesKey(event, movement.KeyD)) x += step;
  x = Math.max(8, Math.min(92, x));
  y = Math.max(12, Math.min(88, y));
  orb.style.left = `${x}%`;
  orb.style.top = `${y}%`;
}

window.addEventListener("keydown", (event) => {
  labels.observe(event);
  renderEvent(event);
  if (Object.values(movement).some((binding) => matchesKey(event, binding))) {
    event.preventDefault();
    move(event);
  }
});

document.querySelector("#simulate-azerty").addEventListener("click", () => {
  const event = { key: "z", code: "KeyW", repeat: false, isComposing: false };
  const result = {
    "physical KeyW": matchesKey(event, physical("KeyW")),
    "logical z": matchesKey(event, logical("z")),
    "logical w": matchesKey(event, logical("w")),
  };
  document.querySelector("#simulation-result").textContent = Object.entries(
    result,
  )
    .map(([name, matched]) => `${name}: ${matched ? "match" : "no match"}`)
    .join(" · ");
  renderEvent(event);
});

document.querySelector("#resolve-label").addEventListener("click", async () => {
  const result = await labels.resolve(physical("KeyW"));
  document.querySelector("#label-result").textContent = JSON.stringify(result);
});

document
  .querySelector("#copy-install")
  .addEventListener("click", async (event) => {
    await navigator.clipboard.writeText("npm install gamekeys");
    event.currentTarget.textContent = "Copied";
  });

for (const [code, id] of [
  ["KeyW", "label-w"],
  ["KeyA", "label-a"],
  ["KeyS", "label-s"],
  ["KeyD", "label-d"],
]) {
  labels.resolve(physical(code)).then(({ value }) => {
    if (value)
      document.querySelector(`#${id}`).textContent = value.toUpperCase();
  });
}

globalThis.__gamekeysReady = true;
