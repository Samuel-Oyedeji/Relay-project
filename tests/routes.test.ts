import { test } from "node:test";
import assert from "node:assert/strict";
import { routes, seed, close } from "../packages/relaykit/index.ts";
const offers = [0, 50, 70, 30, 120]
  .map((free, id) => ({ id, free, until: close[id], version: 1 }))
  .slice(1);
const changed = offers.map((o) => (o.id === 1 ? { ...o, free: 20 } : o));
test("shortest full route", () => {
  const r = routes(seed, offers)[0];
  assert.deepEqual(
    r.stops.map((s) => [s.id, s.n, s.time]),
    [
      [1, 50, 1065],
      [2, 70, 1080],
    ],
  );
});
test("capacity loss and referral", () => {
  assert.equal(
    routes(
      seed,
      changed.filter((o) => o.id !== 3),
    )[0].total,
    90,
  );
  const r = routes(seed, changed)[0];
  assert.deepEqual(
    r.stops.map((s) => s.n),
    [20, 70, 30],
  );
  assert.equal(r.finish, 1095);
});
test("closed or missing van, missed pickup and impossible deadline", () => {
  assert.equal(routes(seed, offers.slice(0, 3)).length, 0);
  assert.equal(routes({ ...seed, ready: 1060 }, offers).length, 0);
  assert.equal(routes({ ...seed, deadline: 1059 }, offers).length, 0);
});
test("inventory invariants", () => {
  for (let qty = 1; qty <= 120; qty++)
    for (const p of routes({ ...seed, qty }, offers)) {
      assert(p.total <= qty);
      assert.equal(
        p.total,
        p.stops.reduce((n, s) => n + s.n, 0),
      );
      for (const s of p.stops) {
        assert(s.n > 0 && s.n <= offers[s.id - 1].free);
        assert(s.time <= close[s.id]);
      }
    }
});

test("limits offers and validates unique sites, inventory and drive times", () => {
  assert.throws(() => routes(seed, [...offers, offers[0]]), /Duplicate/);
  assert.throws(
    () => routes(seed, [...offers, { ...offers[0], id: 5 }]),
    /travel minutes/,
  );
  assert.throws(() => routes(seed, [{ ...offers[0], free: -1 }]), /free/);
  assert.throws(() => routes(seed, Array(9).fill(offers[0])), /seven/);
  const [plan] = routes(seed, offers, {
    courier: 4,
    pickupAt: 1040,
    handoff: 3,
    drive: () => 4,
  });
  assert.equal(plan.finish, 1054);
});
