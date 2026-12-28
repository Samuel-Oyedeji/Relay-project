import { routes, seed, demoNetwork, clock } from "@relay-demo/relaykit";
import assert from "node:assert/strict";

// Site 5 is a fourth kitchen. The existing van retains ID 4.
const offers = [
  { id: 1, free: 20, until: 1090, version: 2 },
  { id: 2, free: 70, until: 1110, version: 1 },
  { id: 3, free: 0, until: 1120, version: 1 },
  { id: 4, free: 120, until: 1140, version: 1 },
];
const [partial] = routes(seed, offers);
const minutesToNewSite = [25, 18, 8, 12];
const network = {
  ...demoNetwork,
  drive(from, to) {
    if (to === 5) return minutesToNewSite[from];
    if (from === 5) return minutesToNewSite[to];
    return demoNetwork.drive(from, to);
  },
};
const [plan] = routes(
  seed,
  [...offers, { id: 5, free: 30, until: 1140, version: 1 }],
  network,
);
assert.equal(partial.total, 90);
assert.equal(plan.total, 120);
assert.deepEqual(
  plan.stops.map((s) => s.id),
  [1, 2, 5],
);
console.log(partial.total, "→", plan.total, "meals by", clock(plan.finish));
