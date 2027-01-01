import { PDFDocument, PageSizes, StandardFonts, rgb } from "pdf-lib";
import {
  areas,
  names,
  type Donation,
  type Route,
} from "../packages/relaykit/index";

type Confirmation = {
  run: string;
  receipt: string;
  actual: number;
  timestamp: string;
  status: string;
  reconciled?: string;
};

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
const stamp = (iso: string) =>
  dateFormat.format(new Date(iso)).replace(",", " ·");
const shortId = (id: string) => id.slice(0, 8).toUpperCase();

export async function downloadReceipt(
  donation: Donation,
  plan: Route & { run: string },
  records: Record<number, Confirmation>,
) {
  const rows = [{ id: 4, n: plan.total }, ...plan.stops];
  for (const { id, n } of rows) {
    const record = records[id];
    if (
      record?.run !== plan.run ||
      record.actual !== n ||
      record.status !== (id === 4 ? "Picked up" : "Received")
    ) {
      throw Error(
        "Refresh the workspace to check all handoffs before downloading.",
      );
    }
  }

  const number = "RL-" + shortId(plan.run);
  const pdf = await PDFDocument.create();
  pdf.setTitle("Rellay delivery receipt " + number);
  pdf.setAuthor("Rellay");
  const page = pdf.addPage(PageSizes.A4);
  const { width, height } = page.getSize();
  const right = width - 42;
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.06, 0.14, 0.26),
    muted = rgb(0.31, 0.38, 0.47),
    blue = rgb(0.03, 0.37, 0.85);
  function text(
    value: string,
    x: number,
    top: number,
    size = 11,
    font = regular,
    color = ink,
    alignRight = false,
  ) {
    page.drawText(value, {
      x: alignRight ? x - font.widthOfTextAtSize(value, size) : x,
      y: height - top,
      size,
      font,
      color,
    });
  }
  const label = (value: string, x: number, top: number) =>
    text(value, x, top, 9, bold, muted);
  function band(top: number, h: number, color = rgb(0.94, 0.97, 1)) {
    page.drawRectangle({
      x: 42,
      y: height - top - h,
      width: right - 42,
      height: h,
      color,
    });
  }
  const rule = (top: number) => band(top, 0.7, rgb(0.82, 0.86, 0.91));

  // Use the same vector mark as the workspace header.
  page.drawSvgPath("M9 0H23Q32 0 32 9V23Q32 32 23 32H9Q0 32 0 23V9Q0 0 9 0", {
    x: 42,
    y: height - 38,
    color: blue,
  });
  const white = rgb(1, 1, 1);
  page.drawSvgPath("M9 22h10a3.2 3.2 0 0 0 0-6.4h-5a3.2 3.2 0 0 1 0-6.4h9", {
    x: 42,
    y: height - 38,
    borderWidth: 2.6,
    borderColor: white,
  });
  for (const [x, top] of [
    [51, 60],
    [65, 47],
  ])
    page.drawCircle({ x, y: height - top, size: 3, color: white });
  text("Rellay", 83, 62, 23, bold);
  text(number, right, 49, 12, bold, ink, true);
  text(
    "Issued " + stamp(new Date().toISOString()) + " WAT",
    right,
    66,
    9,
    regular,
    muted,
    true,
  );
  rule(90);
  text("Delivery receipt", 42, 137, 30, bold);
  text("Simulated delivery", right, 134, 11, bold, blue, true);
  band(162, 83);
  label("MEALS DELIVERED", 58, 187);
  text(String(plan.total), 58, 224, 30, bold, blue);
  label("DONATION", 231, 187);
  text(donation.category, 231, 213, 14, bold);
  text(
    donation.qty + " offered  /  " + records[4].actual + " collected",
    231,
    230,
    10,
    regular,
    muted,
  );

  for (const [id, x] of [
    [0, 42],
    [4, 306],
  ]) {
    label(id === 0 ? "DONOR" : "COURIER", x, 282);
    text(names[id], x, 304, 15, bold);
    text(areas[id] + ", Lagos", x, 321, 11, regular, muted);
  }
  text("Handoff record", 42, 373, 17, bold);
  text("West Africa Time (WAT)", right, 373, 10, regular, muted, true);
  rule(391);
  label("ORGANIZATION", 42, 411);
  label("CONFIRMATION", 202, 411);
  label("REFERENCE", 385, 411);
  text("MEALS", right, 411, 9, bold, muted, true);
  rows.forEach(({ id }, index) => {
    const r = records[id];
    const y = 442 + index * 53;
    rule(y - 19);
    text(names[id], 42, y, 11, bold);
    text(areas[id], 42, y + 15, 10, regular, muted);
    text(r.status + (r.reconciled ? " (recount)" : ""), 202, y, 11, bold);
    text(stamp(r.reconciled ?? r.timestamp), 202, y + 15, 10, regular, muted);
    text(shortId(r.receipt), 385, y, 10);
    text(String(r.actual), right, y, 12, bold, ink, true);
  });
  const bottom = 423 + rows.length * 53;
  band(bottom, 37);
  text("Total received by recipients", 55, bottom + 24, 11, bold);
  text(String(plan.total), right - 12, bottom + 24, 13, bold, blue, true);

  rule(728);
  text("Rescue ID   " + plan.run, 42, 752, 10, bold);
  text("1 / 1", right, 752, 10, regular, muted, true);
  text(
    "This receipt records a simulated rescue in Rellay. It is not a tax receipt or proof of a physical delivery.",
    42,
    777,
    10,
    regular,
    muted,
  );

  const url = URL.createObjectURL(
    new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "Rellay-Receipt-" + number + ".pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
