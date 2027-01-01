import assert from "node:assert/strict";
import { chromium } from "playwright";
import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext();
  const site = (i) =>
    "http://localhost:" + (Number(process.env.PORT || 4173) + i);
  const page = await context.newPage();
  const click = (p, name) =>
    p
      .getByRole("button", { name, exact: true })
      .first()
      .click({ timeout: 12000 });
  // Exercise the normal partner APIs without requiring a model server.
  await context.route("**/inference/chat/completions", (route) =>
    route.fulfill({ status: 503, body: "Offline" }),
  );
  await page.goto(site(0));
  await click(page, "Find recipients");
  await click(page, "Allow and search");
  await click(page, "Review and reserve");
  await click(page, "Confirm reservations");
  await page.getByText("Open courier for pickup", { exact: true }).waitFor();
  const partner = await context.newPage();
  for (const i of [4, 1, 2]) {
    await partner.goto(site(i));
    await click(partner, i === 4 ? "Record pickup" : "Confirm receipt");
    await click(partner, i === 4 ? "Confirm pickup" : "Confirm delivery");
    await partner.locator("dialog").waitFor({ state: "hidden" });
  }
  await page.reload();
  await page
    .getByText("120 meals delivered", { exact: true })
    .first()
    .waitFor();
  const [file] = await Promise.all([
    page.waitForEvent("download", { timeout: 10000 }),
    click(page, "Download receipt (PDF)"),
  ]);
  assert.match(
    file.suggestedFilename(),
    /^Rellay-Receipt-RL-[A-F0-9]{8}\.pdf$/,
  );
  await file.saveAs("work/receipt.pdf");
  const pdf = await PDFDocument.load(await readFile("work/receipt.pdf"));
  assert.equal(pdf.getPageCount(), 1);
  assert.ok(pdf.getTitle().includes(file.suggestedFilename().slice(-15, -4)));
  console.log("PASS · downloaded one-page PDF receipt");
} finally {
  await browser.close();
}
