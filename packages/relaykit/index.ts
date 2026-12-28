export { names, codes, areas, close } from "./sites.mjs";
export const clock = (m: number) =>
  String(Math.floor(m / 60)).padStart(2, "0") +
  ":" +
  String(m % 60).padStart(2, "0");
export const travel = [
  [0, 10, 20, 30],
  [10, 0, 10, 20],
  [20, 10, 0, 10],
  [30, 20, 10, 0],
];
export type Offer = {
  id: number;
  free: number;
  version: number;
  until: number;
  referral?: string;
};
export type Stop = { id: number; n: number; time: number; v: number };
export const seed = {
  qty: 120,
  ready: 1040,
  pickup: 1080,
  deadline: 1140,
  category: "Sealed meal packs",
  handling: "Keep upright · sealed packs only",
};
export type Donation = typeof seed;
export type Network = {
  courier: number;
  pickupAt: number;
  handoff: number;
  drive: (from: number, to: number) => number;
};
export const demoNetwork: Network = {
  courier: 4,
  pickupAt: 1050,
  handoff: 5,
  drive: (from, to) => travel[from]?.[to],
};
export type Route = {
  stops: Stop[];
  total: number;
  minutes: number;
  finish: number;
};
function check(value: number, label: string) {
  if (!Number.isSafeInteger(value) || value < 0)
    throw new RangeError("Expected a non-negative integer for " + label);
}
/** Enumerate small, single-vehicle networks. Site 0 is always the donor. */
export function routes(
  d: Donation,
  offers: Offer[],
  network: Network = demoNetwork,
): Route[] {
  const { courier, pickupAt, handoff, drive } = network;
  for (const [label, value] of Object.entries({
    courier,
    pickupAt,
    handoff,
    qty: d.qty,
    ready: d.ready,
    pickup: d.pickup,
    deadline: d.deadline,
  }))
    check(value, label);
  if (!courier || offers.length > 8)
    throw new RangeError(
      "Use one nonzero courier and at most seven recipients",
    );
  const ids = new Set([0]);
  for (const o of offers) {
    for (const key of ["id", "free", "version", "until"] as const)
      check(o[key], key);
    if (ids.has(o.id)) throw new RangeError("Duplicate or reserved site ID");
    ids.add(o.id);
  }
  const van = offers.find((o) => o.id === courier);
  const out: Route[] = [];
  if (!van || !van.free || d.ready > pickupAt || d.pickup < pickupAt)
    return out;
  function visit(
    stops: Stop[],
    at: number,
    time: number,
    total: number,
    minutes: number,
  ) {
    for (const o of offers) {
      if (o.id === courier || stops.some((s) => s.id === o.id)) continue;
      const n = Math.min(o.free, d.qty - total, van!.free - total);
      if (n <= 0) continue;
      const leg = drive(at, o.id);
      check(leg, "travel minutes from " + at + " to " + o.id);
      const finish = time + leg + handoff;
      if (finish > Math.min(d.deadline, o.until, van!.until)) continue;
      const next = [...stops, { id: o.id, n, time: finish, v: o.version }];
      out.push({
        stops: next,
        total: total + n,
        minutes: minutes + leg,
        finish,
      });
      visit(next, o.id, finish, total + n, minutes + leg);
    }
  }
  visit([], 0, pickupAt, 0, 0);
  return out.sort(
    (a, b) =>
      b.total - a.total ||
      a.stops.length - b.stops.length ||
      a.minutes - b.minutes ||
      a.finish - b.finish ||
      a.stops
        .map((s) => s.id)
        .join(",")
        .localeCompare(b.stops.map((s) => s.id).join(",")),
  );
}
