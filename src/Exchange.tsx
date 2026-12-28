import React from "react";
import { Store, Truck, HouseHeart } from "lucide-react";
import { names, clock } from "../packages/relaykit/index";
export type Check = {
  phase: "asking" | "agent" | "direct" | "failed";
  free?: number;
  previous?: number;
  elapsed?: number;
};
export type Checks = Record<number, Check>;
export function result(c: Check) {
  return c.phase === "asking"
    ? "Checking…"
    : c.phase === "failed"
      ? "Unavailable"
      : (c.previous != null && c.previous !== c.free
          ? c.previous + " → "
          : "") +
        c.free +
        " meals";
}

export function Exchange({
  checks,
  qty,
  plan,
  before,
  stale,
}: {
  checks: Checks;
  qty: number;
  plan?: any;
  before?: any;
  stale: boolean;
}) {
  const pending = Object.values(checks).some((c) => c.phase === "asking");
  const delta = plan && before ? plan.finish - before.finish : 0;
  return (
    <section className="exchange" aria-label="Partner capacity checks">
      <div className="origin">
        <Store size={18} /> Palm Table <span>{qty} meals</span>
      </div>
      <div className="branches" aria-live="polite">
        {[1, 2, 4, 3].map((i) => {
          const c = checks[i],
            Icon = i === 4 ? Truck : HouseHeart;
          if (!c) return null;
          const label = {
            asking: "Checking capacity",
            agent: "Agent",
            direct: "Direct read",
            failed: "No valid offer",
          }[c.phase];
          return (
            <div className="branch" key={i} data-phase={c.phase}>
              <i>
                <Icon size={17} />
              </i>
              <div>
                <strong>{names[i]}</strong>
                <small>
                  {i === 4 ? "Pickup" : "Intake"} · {label}
                  {c.elapsed != null &&
                    " · " + (c.elapsed / 1000).toFixed(1) + " s"}
                </small>
              </div>
              <b>{result(c)}</b>
            </div>
          );
        })}
      </div>
      {!pending && plan && (
        <div className="outcome">
          <strong>
            {stale
              ? "Previous plan"
              : plan.total + " of " + qty + " meals allocated"}
          </strong>
          <div>
            {plan.stops
              .map((s: any) => names[s.id] + " (" + s.n + ")")
              .join(" → ")}
          </div>
          {checks[3] && plan.stops.some((s: any) => s.id === 3) && (
            <div>Bridge Pantry referred Grove Centre.</div>
          )}
          Finish at {clock(plan.finish)}
          {delta !== 0 &&
            " · " +
              Math.abs(delta) +
              " min " +
              (delta > 0 ? "later" : "earlier")}
        </div>
      )}
    </section>
  );
}
