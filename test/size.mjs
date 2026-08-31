import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";

const budgets = [
  ["dist/index.js", 4_000],
  ["dist/index.cjs", 4_500],
];

for (const [file, budget] of budgets) {
  const bytes = gzipSync(
    await readFile(new URL(`../${file}`, import.meta.url)),
  ).length;
  assert.ok(
    bytes <= budget,
    `${file} is ${bytes} gzip bytes; budget is ${budget}`,
  );
  console.log(`${file}: ${bytes} gzip bytes (budget ${budget})`);
}
