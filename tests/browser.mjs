import { chromium } from "playwright";
import fs from "node:fs";
fs.mkdirSync("work", { recursive: true });
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: 1360, height: 900 } });
const p = await ctx.newPage();
const domains = process.env.RELAY_TEST_ORIGINS?.split(",").map((s) => s.trim());
if (domains) assert.equal(domains.length, 5);
const url = (i) =>
  domains
    ? domains[i]
    : "http://localhost:" + (Number(process.env.PORT || 4173) + i);
const click = (p, name) =>
  p
    .getByRole("button", { name, exact: true })
    .first()
    .click({ timeout: 10000 });
const wait = (p, s) =>
  p.getByText(s, { exact: true }).first().waitFor({ timeout: 45000 });
ctx.on("page", (p) => p.on("pageerror", (e) => console.log("ERR", e.message)));
p.on("pageerror", (e) => console.log("ERR", e.message));
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 220));
});
try {
  await p.goto(url(0));
  await wait(p, "Find recipients");
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "work/start.png", fullPage: true });
  await p.setViewportSize({ width: 375, height: 810 });
  await p.screenshot({ path: "work/mobile.png", fullPage: true });
  await p.setViewportSize({ width: 1360, height: 900 });
  await click(p, "Find recipients");
  await click(p, "Allow and search");
  await p
    .locator(".signal[data-phase=asking]")
    .first()
    .waitFor({ timeout: 10000 });
  await p.screenshot({ path: "work/checking.png" });
  await wait(p, "Review and reserve");
  assert.match(
    await p.locator(".route").innerText(),
    /50 meals[\s\S]*70 meals/,
  );
  console.log("first", await p.locator(".route").innerText());
  // A transparent layout layer must never block the actual map marker.
  await p.locator(".m1").click({ timeout: 5000 });
  await wait(p, "Open Cedar Kitchen");
  await click(p, "Close");
  const q = await ctx.newPage();
  await q.goto(url(1));
  await click(q, "Edit capacity");
  await q.locator("input[type=number]").fill("20");
  await click(q, "Save capacity");
  await q.locator("dialog").waitFor({ state: "hidden" });
  await p.bringToFront();
  await p
    .getByRole("button", { name: /Recheck/ })
    .first()
    .click();
  await click(p, "Allow and search");
  await wait(p, "Check Grove Centre");
  await click(p, "Check Grove Centre");
  await wait(p, "120 of 120 meals allocated");
  assert.match(
    await p.locator(".route").innerText(),
    /20 meals[\s\S]*70 meals[\s\S]*30 meals/,
  );
  console.log("replan", await p.locator(".route").innerText());
  await p.screenshot({ path: "work/plan.png", fullPage: true });
  await click(p, "Agent activity");
  const trace = await p.locator("dialog").innerText();
  console.log(trace);
  assert.equal(await p.locator(".branch[data-phase=agent]").count(), 4);
  assert.match(trace, /50 → 20 meals/);
  assert.match(trace, /15 min later/);
  await p.screenshot({ path: "work/activity.png" });
  await p.setViewportSize({ width: 375, height: 810 });
  assert(
    await p
      .locator("dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  await p.screenshot({ path: "work/activity-mobile.png" });
  await p.setViewportSize({ width: 1360, height: 900 });
  assert(!trace.includes("fallback"));
  assert.equal(trace.match(/agent response/g)?.length, 7);
  await click(p, "Close");
  await click(p, "Review and reserve");
  await click(p, "Confirm reservations");
  await wait(p, "Open courier for pickup");
  for (const i of [4, 1, 2, 3]) {
    await q.goto(url(i));
    await click(q, i === 4 ? "Record pickup" : "Confirm receipt");
    await click(q, i === 4 ? "Confirm pickup" : "Confirm delivery");
    await q.locator("dialog").waitFor({ state: "hidden" });
    console.log("receipt", i);
  }
  await p.bringToFront();
  await wait(p, "120 meals delivered");
  await p.reload();
  await wait(p, "120 meals delivered");
  await p.screenshot({ path: "work/delivered.png" });
  console.log("PASS");
} catch (e) {
  console.log((await p.locator("body").innerText()).slice(0, 1000));
  throw e;
} finally {
  await b.close();
}
