import assert from "node:assert/strict";

import { chromium, firefox, webkit } from "playwright";

import { startDemoServer, stopDemoServer } from "./server-utils.mjs";

const { origin, server } = await startDemoServer();
const engines = { chromium, firefox, webkit };

try {
  for (const [name, engine] of Object.entries(engines)) {
    const browser = await engine.launch({ headless: true });
    try {
      const page = await browser.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error));
      await page.goto(origin, { waitUntil: "networkidle" });
      await page.waitForFunction(() => globalThis.__gamekeysReady === true);

      await page.getByRole("button", { name: /simulate azerty/i }).click();
      const simulation = await page.locator("#simulation-result").textContent();
      assert.match(simulation ?? "", /physical KeyW: match/i);
      assert.match(simulation ?? "", /logical z: match/i);
      assert.match(simulation ?? "", /logical w: no match/i);

      await page.keyboard.press("w");
      const event = await page.locator("#last-event").textContent();
      assert.match(event ?? "", /"code": "KeyW"/);

      await page
        .getByRole("button", { name: /resolve my keyw label/i })
        .click();
      const label = JSON.parse(
        (await page.locator("#label-result").textContent()) ?? "{}",
      );
      assert.ok(
        ["layout-map", "observed", "fallback"].includes(label.source),
        `${name} returned unexpected label source ${label.source}`,
      );
      assert.equal(typeof label.value, "string");
      assert.deepEqual(errors, []);
      console.log(`${name}: browser contract passed (${label.source})`);
    } finally {
      await browser.close();
    }
  }
} finally {
  await stopDemoServer(server);
}
