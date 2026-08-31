import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const temporaryRoot = await mkdtemp(join(tmpdir(), "gamekeys-smoke-"));

try {
  const packOutput = execFileSync(
    "npm",
    ["pack", "--json", "--ignore-scripts", "--pack-destination", temporaryRoot],
    { cwd: packageRoot, encoding: "utf8" },
  );
  const [{ filename }] = JSON.parse(packOutput);
  const archive = join(temporaryRoot, filename);
  const consumer = join(temporaryRoot, "consumer");

  await writeFile(
    join(temporaryRoot, "package.json"),
    JSON.stringify({ private: true, type: "module" }),
  );
  execFileSync(
    "npm",
    ["install", "--ignore-scripts", "--prefix", consumer, archive],
    { cwd: temporaryRoot, stdio: "pipe" },
  );

  const esm = execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "--eval",
      'import { physical, matchesKey } from "gamekeys"; console.log(matchesKey({ code: "KeyW", key: "z" }, physical("KeyW")));',
    ],
    {
      cwd: consumer,
      encoding: "utf8",
      env: { ...process.env, NODE_PATH: join(consumer, "node_modules") },
    },
  );
  assert.equal(esm.trim(), "true");

  const cjs = execFileSync(
    process.execPath,
    [
      "--input-type=commonjs",
      "--eval",
      'const { logical, matchesKey } = require("gamekeys"); console.log(matchesKey({ code: "KeyW", key: "z" }, logical("z")));',
    ],
    {
      cwd: consumer,
      encoding: "utf8",
      env: { ...process.env, NODE_PATH: join(consumer, "node_modules") },
    },
  );
  assert.equal(cjs.trim(), "true");

  const installed = JSON.parse(
    await readFile(
      join(consumer, "node_modules", "gamekeys", "package.json"),
      "utf8",
    ),
  );
  assert.equal(installed.name, "gamekeys");
  assert.equal(installed.dependencies, undefined);
  console.log("Packed ESM and CommonJS consumer smoke tests passed");
} finally {
  await rm(temporaryRoot, { recursive: true, force: true });
}
