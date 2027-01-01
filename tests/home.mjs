import { chromium } from "playwright";
import { codes } from "../packages/relaykit/sites.mjs";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1340, height: 900 },
  });
  page.setDefaultTimeout(5000);
  await page.goto("http://localhost:4178");
  await page.waitForSelector("h1");
  assert.doesNotMatch(await page.innerText("body"), /\b(demo|sandbox)\b/i);
  await page.screenshot({ path: "work/home.png" });
  await page.locator(".intro button").click();
  await page.getByText("AI agent", { exact: true }).click();
  await page.fill("input", "http://localhost:4174");
  await page.selectOption("select", "Recipient");
  await page.click("fieldset .primary");
  await page.waitForSelector(".saved");
  await page.reload();
  await page.locator(".intro button").click();
  assert.match(await page.innerText(".saved"), /Cedar Kitchen/);
  await page.route("https://example.org/.well-known/rellay.json", (route) =>
    route.fulfill({
      json: { name: "Test Kitchen", role: "Donor", meals: 25 },
      headers: { "Access-Control-Allow-Origin": "*" },
    }),
  );
  await page.fill("input", "https://example.org");
  await page.click("fieldset .primary");
  await page.getByText(/25 meals/).waitFor();
  await page.getByLabel("Remove Test Kitchen").click();
  assert.equal(await page.locator(".saved").count(), 1);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 375, height: 812 });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    375,
  );
  await page.screenshot({ path: "work/mobile-home.png" });
  for (const link of [".workspace-link", "#how .primary"]) {
    const [demo] = await Promise.all([
      page.waitForEvent("popup"),
      page.click(link),
    ]);
    await demo
      .getByText("Find recipients", { exact: true })
      .first()
      .waitFor({ timeout: 5000 });
    assert.equal(await demo.title(), "Palm Table · Rellay");
    assert.equal(page.url(), "http://localhost:4178/");
    assert.doesNotMatch(await demo.innerText("body"), /\b(demo|sandbox)\b/i);
    await demo.getByRole("button", { name: "Workspace settings" }).click();
    await demo.getByRole("button", { name: "Reset workspace" }).click();
    await demo
      .getByText("Reset workspace?", { exact: true })
      .waitFor({ timeout: 5000 });
    await demo.close();
  }
  assert.equal(
    await page.locator('link[rel="icon"]').getAttribute("href"),
    "/relay.svg",
  );
  const workspace = await browser.newPage();
  for (const [i, code] of codes.entries()) {
    await workspace.goto(
      await page.locator(".partners a").nth(i).getAttribute("href"),
    );
    await workspace.waitForSelector(
      `link[rel="icon"][href="/favicons/${code}.svg"]`,
      { state: "attached", timeout: 5000 },
    );
    await workspace.evaluate(async () => {
      const icon = new Image();
      icon.src = document.querySelector('link[rel="icon"]').href;
      await icon.decode();
    });
  }
  console.log("Homepage and partner icons OK");
} finally {
  await browser.close();
}
