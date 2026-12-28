import { chromium } from "playwright";
import assert from "node:assert/strict";
const port = Number(process.env.PORT || 4173);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 810 },
    reducedMotion: "reduce",
  });
  // Simulate an offline provider. Only Bridge also loses its action endpoint.
  await page.route("**/inference/chat/completions", (route) =>
    route.fulfill({ status: 503, body: "Offline" }),
  );
  await page.route("http://localhost:" + (port + 2) + "/api/offer", (route) =>
    route.abort(),
  );
  await page.goto("http://localhost:" + port);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("Find recipients");
  await click("Allow and search");
  await page.locator(".signal").first().waitFor();
  await page.locator(".signal").first().waitFor({ state: "hidden" });
  await click("Agent activity");
  await page.locator(".branch").first().waitFor();
  assert.equal(await page.locator('[data-phase="direct"].branch').count(), 2);
  assert.match(
    await page.locator('[data-phase="failed"].branch').innerText(),
    /Bridge Pantry/,
  );
  assert.equal(await page.locator('[data-phase="agent"].branch').count(), 0);
  console.log(
    "PASS · two direct reads, one failed partner, zero agent replies",
  );
} finally {
  await browser.close();
}
