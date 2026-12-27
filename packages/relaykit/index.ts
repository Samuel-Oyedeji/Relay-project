export {names,codes,areas,close} from "./sites.mjs"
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
export function routes(d: Donation, offers: Offer[]) {
  const van = offers.find((o) => o.id === 4);
  const out: {
    stops: Stop[];
    total: number;
    minutes: number;
    finish: number;
  }[] = [];
  if (!van || !van.free || d.ready > 1050 || d.pickup < 1050) return out;
  function visit(
    stops: Stop[],
    at: number,
    time: number,
    total: number,
    minutes: number,
  ) {
    for (const o of offers) {
      if (o.id < 1 || o.id > 3 || stops.some((s) => s.id === o.id)) continue;
      const n = Math.min(o.free, d.qty - total, van!.free - total);
      const leg = travel[at][o.id],
        finish = time + leg + 5;
      if (n <= 0 || finish > Math.min(d.deadline, o.until, van!.until))
        continue;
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
  visit([], 0, 1050, 0, 0);
  return out.sort(
    (a, b) =>
      b.total - a.total ||
      a.stops.length - b.stops.length ||
      a.minutes - b.minutes ||
      a.finish - b.finish ||
      a.stops
        .map((s) => s.id)
        .join("")
        .localeCompare(b.stops.map((s) => s.id).join("")),
  );
}
