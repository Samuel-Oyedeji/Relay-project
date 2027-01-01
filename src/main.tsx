import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Clock3,
  Pencil,
  MapPin,
  PackageOpen,
  X,
  ExternalLink,
  RefreshCw,
  Truck,
  HouseHeart,
  Store,
  RotateCcw,
  MessageCircle,
  ShieldCheck,
  Network,
  Plus,
  Download,
  LoaderCircle,
} from "lucide-react";
import { Exchange, type Checks } from "./Exchange";
import { Map } from "./Map";
import { api, events, inspect, log, runtime } from "./network";
import {
  seed,
  clock,
  names,
  areas,
  routes,
  codes,
} from "../packages/relaykit/index";
import "@fontsource-variable/inter";

import "./style.css";
const { origins, id, model } = window.relay;
const chat = document.getElementById("assistant")!;
document.getElementById("close-chat")!.onclick = () => (chat.hidden = true);
const go = (i: number) => window.open(origins[i], "_blank", "noopener");
const blank = { rev: 0, d: { ...seed }, offers: [], plan: null };
const money = (n: number) => n + " meal" + (n === 1 ? "" : "s");
function Modal({ title, close, children }: any) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    return () => ref.current?.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <header>
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </header>
      {children}
    </dialog>
  );
}
function App() {
  const [state, S] = useState<any>(),
    [w, W] = useState<any>(blank),
    [modal, M] = useState(""),
    [busy, B] = useState(""),
    [error, E] = useState(""),
    [draft, D] = useState({ ...seed }),
    [partner, P] = useState(0),
    [records, R] = useState<any>({}),
    [tick, T] = useState(0),
    [stale, F] = useState(false),
    [disabled, H] = useState<number[]>([]);
  const [checks, setChecks] = useState<Checks>({});
  const { d, plan: p, offers } = w;
  const run = p?.run,
    items = p ? [...p.stops, { id: 4, n: p.total, v: p.van, time: 1050 }] : [];
  const receiving = items.filter((x) => x.id !== 4);
  const picked = records[4]?.actual,
    delivered = receiving.reduce((n, x) => n + (records[x.id]?.actual || 0), 0);
  const done = run && picked === p.total && delivered === p.total;
  const issue = items.some(
    (x) => records[x.id]?.actual != null && records[x.id].actual !== x.n,
  );
  const reserved =
    run &&
    items.every((x) =>
      ["Reserved", "Picked up", "Received"].includes(records[x.id]?.status),
    );
  const status = done
    ? "Delivered"
    : issue
      ? "Needs review"
      : picked
        ? "In transit"
        : reserved
          ? "Reserved"
          : run
            ? "Reconcile"
            : stale
              ? "Plan changed"
              : p
                ? "Proposed"
                : "Draft";
  const missing = d.qty - (p?.total || 0);
  window.donation = { ...d, status, allocated: p?.total || 0, delivered };
  async function guard(fn: any) {
    if (busy) return;
    E("");
    B("Working");
    try {
      await fn();
    } catch (e: any) {
      console.error(e);
      E(e.message || String(e));
    } finally {
      B("");
    }
  }
  async function load() {
    const s = await api("state");
    S(s);
    W(s.workspace || blank);
  }
  async function save(patch: any) {
    const next = { ...w, ...patch };
    const { rev } = await api("save", next);
    next.rev = rev;
    W(next);
    return next;
  }
  async function reconcile(plan = p) {
    const pairs = await Promise.all(
      [...plan.stops, { id: 4 }].map(async (x) => [
        x.id,
        await api("status", { run: plan.run }, x.id),
      ]),
    );
    const rec = Object.fromEntries(pairs);
    R(rec);
    return rec;
  }
  useEffect(() => {
    document.title = names[id] + " · Rellay";
    load().catch((e) => E(e.message));
    runtime.catch((e) => E(e.message));
    const update = () => T((x) => x + 1),
      review = () => {
        chat.hidden = true;
        log("Review recorded");
        M(id ? "availability" : "review");
      };
    window.addEventListener("relay-event", update);
    window.addEventListener("review-rescue", review);
    return () => {
      window.removeEventListener("relay-event", update);
      window.removeEventListener("review-rescue", review);
    };
  }, []);
  useEffect(() => {
    if (!state) return;
    const refresh = async () => {
      if (busy || modal) return;
      if (id) {
        S(await api("state"));
        return;
      }
      if (run) {
        await reconcile();
        return;
      }
      if (p) {
        const current = await Promise.all(
          offers.map((o: any) => api("offer", {}, o.id)),
        );
        F(current.some((v, i) => v.version !== offers[i].version));
      }
    };
    const handle = () =>
      refresh().catch((e) => {
        E("Recheck failed · " + e.message);
        F(true);
      });
    if (run) handle();
    const timer = setInterval(() => {
      if (!document.hidden && (run || id)) handle();
    }, 3500);
    window.addEventListener("focus", handle);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", handle);
    };
  }, [w, busy, modal, !!state]);
  function find() {
    H([]);
    M("consent");
  }
  async function query(ids: number[], extend = false) {
    const next: Checks = extend ? { ...checks } : {};
    for (const i of ids) {
      next[i] = {
        phase: "asking",
        previous: offers.find((o: any) => o.id === i)?.free,
      };
      log(names[i] + " · capacity requested", {
        meals: d.qty,
        site: origins[i],
      });
    }
    setChecks(next);
    return (
      await Promise.all(
        ids.map(async (i) => {
          const start = performance.now();
          const elapsed = () => Math.round(performance.now() - start);
          try {
            const { offer, direct } = await inspect(i, d.qty);
            setChecks((old) => ({
              ...old,
              [i]: {
                ...old[i],
                phase: direct ? "direct" : "agent",
                free: offer.free,
                elapsed: elapsed(),
              },
            }));
            return offer;
          } catch (e) {
            setChecks((old) => ({
              ...old,
              [i]: { phase: "failed", elapsed: elapsed() },
            }));
            log(names[i] + " · unavailable", { reason: String(e) });
            return null;
          }
        }),
      )
    ).filter(Boolean);
  }
  async function search(extra = false) {
    M("");
    B(extra ? "Checking Grove Centre" : "Checking partner availability");
    const list = extra
      ? [...offers, ...(await query([3], true))]
      : await query([1, 2, 4].filter((i) => !disabled.includes(i)));
    const options = routes(d, list);
    const plan = options[0]
      ? {
          ...options[0],
          alternative: options[1],
          van: list.find((o: any) => o.id === 4)?.version,
        }
      : null;
    const old = extra ? w.before : p;
    const before = old || null;
    await save({ offers: list, plan, before });
    F(false);
    if (
      !extra &&
      (!plan || plan.total < d.qty) &&
      list.some((o: any) => o.referral === origins[3] + "/grove") &&
      list.some((o: any) => o.id === 4 && o.free)
    )
      M("referral");
    else if (!plan)
      E(
        "No feasible route. Check vehicle availability, partner access and deadlines.",
      );
    if (plan)
      log("Route calculated", { allocated: plan.total, stops: plan.stops });
  }
  async function reserve() {
    M("");
    B("Verifying capacity");
    for (const x of items)
      if ((await api("offer", {}, x.id)).version !== x.v) {
        F(true);
        throw Error("Availability changed. Recheck the plan.");
      }
    const next = { ...p, run: crypto.randomUUID() };
    await save({ plan: next });
    try {
      for (const a of ["hold", "confirm"])
        for (const x of items) {
          B((a === "hold" ? "Holding · " : "Confirming · ") + names[x.id]);
          await api(
            a,
            a === "hold" ? { ...x, run: next.run } : { run: next.run },
            x.id,
          );
        }
    } catch (e) {
      throw Error(
        "Booking interrupted. Check receipts and release outstanding holds before replanning.",
      );
    } finally {
      await reconcile(next);
    }
  }
  async function release() {
    M("");
    const rec = await reconcile();
    for (const x of [...items].reverse())
      if (["Reserved", "Held"].includes(rec[x.id].status))
        await api("release", { run }, x.id);
    await save({ plan: null, offers: [] });
    setChecks({});
    R({});
    F(false);
  }
  const open = (i: number) => {
    P(i);
    M("site");
  };
  const edit = (empty = false) => {
    D(empty ? { ...seed, qty: 0, handling: "" } : d);
    M("edit");
  };
  function numberField(key: string, label: string) {
    return (
      <label>
        {label}
        <input
          required
          type="time"
          value={clock(draft[key])}
          onChange={(e) => {
            if (e.target.value) {
              const [h, m] = e.target.value.split(":").map(Number);
              D({ ...draft, [key]: h * 60 + m });
            }
          }}
        />
      </label>
    );
  }
  const titles: any = {
    edit: "Donation details",
    consent: "Connect partner agents",
    referral: "New recipient found",
    review: "Review reservations",
    activity: "Agent activity",
    site: names[partner],
    sites: "Partner sites",
    release: "Release this plan?",
    reset: "Reset sandbox?",
    availability: "Manage intake",
    correct: "Verify recount",
    receipt: "Confirm handoff",
    why: "Why this route?",
    account: "Workspace settings",
  };
  const [brief, Q] = useState("");
  function fill() {
    const match = brief.match(/(\d+)\s*(?:sealed |packaged )?(?:meal|pack)/i);
    const next = { ...draft };
    if (match) next.qty = Number(match[1]);
    for (const m of brief.matchAll(
      /(pick.?up|collect|ready|deliver\w*)\D{0,12}(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/gi,
    )) {
      const h = Number(m[2]),
        min = Number(m[3] || 0);
      if (h > 23 || min > 59) continue;
      next[
        /ready/i.test(m[1])
          ? "ready"
          : /deliver/i.test(m[1])
            ? "deadline"
            : "pickup"
      ] = 60 * (m[4] ? (h % 12) + (/pm/i.test(m[4]) ? 12 : 0) : h) + min;
    }
    D(next);
    Q("");
  }
  const [receipt, A] = useState<any>({});
  const active =
    state?.records?.filter(
      (r: any) => !["Released", "Expired"].includes(r.status),
    ) || [];
  const role = id === 4 ? "Courier" : id ? "Recipient" : "Donor";
  const Icon = id === 4 ? Truck : id ? HouseHeart : Store;
  const buttons = (label: string, click: any, secondary = "Cancel") => (
    <footer>
      <button onClick={() => M("")}>{secondary}</button>
      <button
        className="primary"
        disabled={!!busy}
        onClick={() => guard(click)}
      >
        {label}
        <ArrowRight />
      </button>
    </footer>
  );
  const partnerRow = (i: number) => (
    <button className="row" key={i} onClick={() => open(i)}>
      <i>{i === 4 ? <Truck /> : i ? <HouseHeart /> : <Store />}</i>
      <span>
        <strong>{names[i]}</strong>
        <small>
          {areas[i]} · {i === 4 ? "Courier" : i ? "Recipient" : "Donor"}
        </small>
      </span>
      <ChevronRight />
    </button>
  );
  return (
    <>
      <nav>
        <div className="wrap">
          <div className="logo">
            <img src="/relay.svg" />
            Rellay
          </div>
          <button className="switch" onClick={() => M("sites")}>
            <Icon />
            {names[id]}
            <ChevronDown size={14} />
          </button>
          <div className="right">
            <button className="navbtn" onClick={() => M("sites")}>
              <Network />
              Partner sites
            </button>
            <button
              className="navbtn"
              aria-label="Agent activity"
              onClick={() => M("activity")}
            >
              <Activity />
              Agent activity
            </button>
            <button
              className="avatar"
              aria-label="Workspace settings"
              onClick={() => M("account")}
            >
              {names[id].split(" ").map((s) => s[0])}
            </button>
          </div>
        </div>
      </nav>
      <main className={id ? "wrap" : "wrap canvas"}>
        <div className="crumb">
          <span>
            <span className="dot" /> Sandbox
          </span>
          <span>Simulated deliveries</span>
          <button onClick={() => M("reset")}>
            <RotateCcw />
            Reset demo
          </button>
        </div>
        {error && (
          <div role="alert" className="warn">
            {error}
            <button onClick={() => E("")}>
              <X />
            </button>
          </div>
        )}
        {!state ? (
          <p aria-live="polite">Opening workspace…</p>
        ) : id ? (
          <>
            <div className="hero">
              <div>
                <div className="eyebrow">
                  {role} workspace · {areas[id]}
                </div>
                <h1>{names[id]}</h1>
              </div>
              <button className="primary" onClick={() => M("availability")}>
                <Pencil />
                Edit capacity
              </button>
            </div>
            <div className="grid">
              <section className="card pad">
                <h2>{id === 4 ? "Vehicle availability" : "Intake capacity"}</h2>
                <h1>
                  {state.free} <small>of {state.limit} spaces free</small>
                </h1>
                <progress value={state.free} max={state.limit || 1} />
                <p>
                  {state.open ? "Open" : "Closed"} ·{" "}
                  {id === 4
                    ? "17:30 pickup · one van"
                    : "Sealed meal packs only"}{" "}
                  · {areas[id]}
                </p>
                <button className="light" onClick={() => go(0)}>
                  Open Palm Table <ExternalLink />
                </button>
              </section>
              <section className="card pad">
                <h2>Rescue commitments</h2>
                {!active.length && <p>No active reservations yet.</p>}
                {active.map((r: any) => (
                  <div key={r.run} className="entry">
                    <strong>
                      {money(r.n)} · {clock(r.time)}
                    </strong>
                    <p>
                      {r.status} · {r.receipt.slice(0, 8)}
                    </p>
                    {r.status === "Reserved" && (
                      <button
                        className="primary"
                        onClick={() => {
                          A(r);
                          M("receipt");
                        }}
                      >
                        {id === 4 ? "Record pickup" : "Confirm receipt"}
                      </button>
                    )}
                    {r.actual != null && <strong>{r.actual} recorded</strong>}
                    {r.actual != null && r.actual !== r.n && (
                      <button
                        className="light"
                        onClick={() => {
                          A(r);
                          M("correct");
                        }}
                      >
                        Resolve discrepancy
                      </button>
                    )}
                  </div>
                ))}
              </section>
            </div>
          </>
        ) : (
          <>
            <div className="grid">
              <section className="card mapcard">
                <Map checks={checks} plan={p} offers={offers} show={open} />
                <div className="legend">
                  <span>
                    <b />
                    Donor
                  </span>
                  <span>
                    <b />
                    Recipient
                  </span>
                  <span>
                    <b />
                    Courier
                  </span>
                  <small>{p ? p.minutes + " min drive" : "Preview"}</small>
                </div>
              </section>
              <section className="card panel">
                {" "}
                <div className="hero">
                  <div>
                    <div className="eyebrow">
                      Rescue #014{" "}
                      <span className={"badge " + (stale ? "warn" : "")}>
                        {status}
                      </span>
                    </div>
                    <h1 aria-live="polite">
                      {done ? (
                        money(delivered) + " delivered"
                      ) : run ? (
                        money(picked ?? p.total) +
                        (picked != null
                          ? " collected"
                          : reserved
                            ? " reserved"
                            : " pending")
                      ) : p ? (
                        <>
                          {p.total} of {d.qty} meals allocated
                        </>
                      ) : (
                        <>
                          <b>{d.qty} meals</b> to place
                        </>
                      )}
                    </h1>
                  </div>
                  <div className="deadline">
                    <i>
                      <Clock3 />
                    </i>
                    <div>
                      <small>Pickup by</small>
                      <strong>
                        {clock(d.pickup)} <small>WAT</small>
                      </strong>
                    </div>
                  </div>
                </div>
                {p &&
                  !run &&
                  w.before &&
                  p.stops.length > w.before.stops.length && (
                    <div className="change">
                      <RefreshCw size={16} />{" "}
                      {p.stops
                        .map((x) => ({
                          id: x.id,
                          n:
                            x.n -
                            (w.before.stops.find((s) => s.id === x.id)?.n || 0),
                        }))
                        .filter((x) => x.n)
                        .map(
                          (x) => names[x.id] + " " + (x.n > 0 ? "+" : "") + x.n,
                        )
                        .join(" · ")}{" "}
                      <strong>+{p.finish - w.before.finish} min</strong>
                    </div>
                  )}
                {stale && !run && (
                  <div className="warn">
                    Partner availability changed. Recheck before reserving.
                  </div>
                )}
                <header>
                  <h2>
                    {run
                      ? "Rescue progress"
                      : p
                        ? "Proposed route"
                        : "Donation details"}
                  </h2>
                  {!run && (
                    <button className="link" onClick={() => edit()}>
                      <Pencil />
                      Edit
                    </button>
                  )}
                </header>
                {!p ? (
                  <>
                    <div className="food">
                      <i>
                        <PackageOpen />
                      </i>
                      <span>
                        <strong>{d.category}</strong>
                        <small>
                          {d.qty} meals · Ready at {clock(d.ready)}
                        </small>
                      </span>
                    </div>
                    <div className="facts">
                      <div>
                        <MapPin />
                        Pickup location <strong>Palm Table, Yaba</strong>
                      </div>
                      <div>
                        <Truck />
                        Pickup window{" "}
                        <strong>
                          {clock(d.ready)} – {clock(d.pickup)}
                        </strong>
                      </div>
                      <div>
                        <Clock3 />
                        Deliver by <strong>{clock(d.deadline)} WAT</strong>
                      </div>
                    </div>
                    <p className="note">
                      <ShieldCheck />
                      {d.handling}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="route">
                      {[items.at(-1), ...receiving].map((x, i) => (
                        <button
                          className="row"
                          key={i}
                          onClick={() => open(x.id)}
                        >
                          <i>{i || <Truck />}</i>
                          <span>
                            <strong>
                              {i ? names[x.id] : "Swift Van pickup"}
                            </strong>
                            <small>
                              {clock(x.time)} ·{" "}
                              {records[x.id]?.status || areas[x.id]}
                            </small>
                          </span>
                          <strong>{records[x.id]?.actual ?? x.n} meals</strong>
                          <ChevronRight />
                        </button>
                      ))}
                    </div>
                    {missing > 0 && (
                      <p className="warn">
                        {missing} meals stay at Palm Table.
                      </p>
                    )}
                    {!run ? (
                      <div className="split">
                        <button onClick={() => M("why")}>
                          Why this route?
                        </button>
                        <button onClick={find}>
                          <RefreshCw />
                          Recheck
                        </button>
                      </div>
                    ) : (
                      <p>
                        Collected {picked || 0} · In transit{" "}
                        {(picked || 0) - delivered} · Delivered {delivered}
                      </p>
                    )}
                  </>
                )}
                <div className="cta">
                  {busy ? (
                    <button className="primary" disabled>
                      <LoaderCircle className="spin" />
                      {busy}
                    </button>
                  ) : !run ? (
                    <button
                      className="primary"
                      onClick={!p || stale ? find : () => M("review")}
                    >
                      {!p
                        ? "Find recipients"
                        : stale
                          ? "Recheck availability"
                          : "Review and reserve"}
                      <ArrowRight />
                    </button>
                  ) : (
                    <>
                      {done ? (
                        <a
                          className="primary"
                          download="rescue.json"
                          href={
                            "data:application/json," +
                            encodeURIComponent(
                              JSON.stringify(
                                { donation: d, plan: p, receipts: records },
                                null,
                                2,
                              ),
                            )
                          }
                        >
                          <Download />
                          Download receipts
                        </a>
                      ) : reserved && !issue ? (
                        <button
                          className="primary"
                          onClick={() =>
                            go(
                              picked == null
                                ? 4
                                : receiving.find(
                                    (x) => records[x.id]?.actual == null,
                                  )?.id || 4,
                            )
                          }
                        >
                          {picked == null
                            ? "Open courier for pickup"
                            : "Open next recipient"}
                          <ExternalLink />
                        </button>
                      ) : (
                        <button
                          className="light"
                          onClick={() => guard(() => reconcile())}
                        >
                          Check receipts
                        </button>
                      )}
                      {picked == null && (
                        <button onClick={() => M("release")}>
                          Release reservations
                        </button>
                      )}
                    </>
                  )}
                  {!run && (
                    <small>
                      {p
                        ? "Review every commitment before confirming"
                        : "You’ll approve the plan before anything is reserved"}
                    </small>
                  )}
                </div>
              </section>
            </div>
          </>
        )}
        <section className="card feed">
          <header>
            <h2>
              <Activity /> Agent activity
            </h2>
            <button className="link" onClick={() => M("activity")}>
              View log <ArrowRight />
            </button>
          </header>
          {Object.values(checks).some((c) => c.phase === "asking") ? (
            <div role="status">
              <span className="dot" />
              Checking capacity ·{" "}
              {
                Object.values(checks).filter((c) => c.phase !== "asking").length
              }{" "}
              of {Object.keys(checks).length} replies
            </div>
          ) : (
            events.slice(0, 2).map((ev, i) => (
              <div key={i}>
                <span className="dot" />
                {ev.title}
                <small>
                  {ev.ms ? ev.ms + " ms · " : ""}
                  {ev.time}
                </small>
              </div>
            ))
          )}
        </section>
        <div className="bottom">
          <button
            onClick={() => (chat.hidden = false)}
            aria-controls="assistant"
          >
            <MessageCircle />
            Ask assistant
          </button>
          {!id && !run && (
            <button onClick={() => edit(true)}>
              <Plus />
              Start blank
            </button>
          )}
          <small>Demo time · Lagos, Nigeria</small>
        </div>
      </main>
      {modal && (
        <Modal
          title={titles[modal]}
          close={() => {
            M("");
            E("");
          }}
        >
          {error && <p className="warn">{error}</p>}
          {modal === "account" && (
            <>
              <p>{model} · Guest sandbox</p>
              <button
                className="row"
                onClick={() => {
                  M("");
                  chat.hidden = false;
                }}
              >
                Assistant and model settings <ChevronRight />
              </button>
            </>
          )}
          {modal === "sites" && names.map((_, i) => partnerRow(i))}
          {modal === "site" && (
            <>
              <p>
                {areas[partner]} · {origins[partner]}
              </p>
              <p>
                {partner === 0
                  ? "Donation workspace"
                  : partner === 4
                    ? "Manage vehicle availability and record pickup."
                    : "Edit capacity, review reservations and confirm deliveries."}
              </p>
              {buttons("Open " + names[partner], () => {
                M("");
                go(partner);
              })}
            </>
          )}
          {modal === "activity" && (
            <>
              <p>Browser runtime · {model} · Lagos time</p>
              {!id && Object.keys(checks).length > 0 && (
                <Exchange
                  checks={checks}
                  qty={d.qty}
                  plan={p}
                  before={w.before}
                  stale={stale}
                />
              )}
              {events.map((ev, i) => (
                <details key={i}>
                  <summary>
                    {ev.time} · {ev.title}
                  </summary>
                  <pre>{JSON.stringify(ev.detail, null, 2)}</pre>
                </details>
              ))}
            </>
          )}
          {modal === "reset" && (
            <>
              <p>
                Start a new guest sandbox on all five sites. Your current
                sandbox will expire automatically. Refresh other tabs after
                resetting.
              </p>
              {buttons("Reset demo", async () => {
                await api("reset");
                location.href = origins[0];
              })}
            </>
          )}
          {modal === "edit" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                guard(async () => {
                  if (
                    draft.ready > draft.pickup ||
                    draft.pickup > draft.deadline ||
                    !draft.handling.trim()
                  )
                    throw Error(
                      "Check the time order and handling instructions.",
                    );
                  await save({
                    d: draft,
                    plan: null,
                    offers: [],
                    before: null,
                  });
                  setChecks({});
                  M("");
                  F(false);
                });
              }}
            >
              <label>
                Quick fill · optional
                <input
                  value={brief}
                  onChange={(e) => Q(e.target.value)}
                  placeholder="80 meals, pickup by 6pm, deliver by 7pm"
                />
              </label>
              {brief && (
                <button type="button" className="link" onClick={fill}>
                  Fill recognized fields <ArrowRight />
                </button>
              )}
              <label>
                Sealed meal packs · Palm Table, Yaba
                <input
                  type="number"
                  required
                  min="1"
                  max="120"
                  value={draft.qty || ""}
                  onChange={(e) => D({ ...draft, qty: Number(e.target.value) })}
                />
              </label>
              <div className="times">
                {numberField("ready", "Ready")}
                {numberField("pickup", "Pickup by")}
                {numberField("deadline", "Deliver by")}
              </div>
              <label>
                Handling requirements
                <input
                  required
                  maxLength={120}
                  value={draft.handling}
                  onChange={(e) => D({ ...draft, handling: e.target.value })}
                />
              </label>
              <label className="check">
                <input type="checkbox" required />I confirm these are sealed
                packs suitable for this simulated rescue.
              </label>
              <button className="primary">Save donation</button>
            </form>
          )}
          {modal === "consent" && (
            <>
              <p>
                Check intake and van availability for {money(d.qty)} in Yaba.
                Each selected site receives the meal count and category. Allow
                follow-up availability checks for this plan.
              </p>
              {[1, 2, 4].map((i) => (
                <label key={i} className="check">
                  <input
                    type="checkbox"
                    checked={!disabled.includes(i)}
                    onChange={() =>
                      H(
                        disabled.includes(i)
                          ? disabled.filter((n) => n !== i)
                          : [...disabled, i],
                      )
                    }
                  />
                  <span>
                    {names[i]}
                    <small>{origins[i]}</small>
                  </span>
                </label>
              ))}
              {buttons("Allow and search", () => search())}
            </>
          )}
          {modal === "referral" && (
            <>
              <p>
                {missing} meals need a destination. Bridge Pantry suggested
                Grove Centre. Share quantity and category to check capacity?
              </p>
              <strong>{origins[3]}/grove</strong>
              {buttons("Check Grove Centre", () => search(true), "Skip")}
            </>
          )}
          {modal === "why" && (
            <>
              <p>
                Maximize meals, then minimize stops and driving time. Each
                handoff adds five minutes.
              </p>
              <p>
                Best route · {p.total} meals in {p.finish - 1050} minutes.
                Largest single kitchen ·{" "}
                {Math.min(
                  d.qty,
                  ...[
                    Math.max(
                      ...offers.filter((o) => o.id !== 4).map((o) => o.free),
                    ),
                  ],
                )}{" "}
                spaces.
              </p>
              {p.alternative && (
                <p>
                  Next option ·{" "}
                  {p.alternative.stops.map((x) => names[x.id]).join(" → ")} ·{" "}
                  {p.alternative.total} meals
                </p>
              )}
            </>
          )}
          {modal === "review" &&
            (p && !run ? (
              <>
                <p>
                  Approve five-minute holds and confirmation at each site for
                  this exact plan. Nothing will be dispatched.
                </p>
                {items.map((x) => (
                  <div className="row" key={x.id}>
                    <span>
                      {names[x.id]} · {clock(x.time)}
                      <small>
                        {origins[x.id]} · v{x.v}
                      </small>
                    </span>
                    <strong>{money(x.n)}</strong>
                  </div>
                ))}
                {missing > 0 && (
                  <p className="warn">{missing} remain unallocated.</p>
                )}
                {buttons(
                  missing ? "Approve partial plan" : "Confirm reservations",
                  reserve,
                )}
              </>
            ) : (
              <p>No pending plan to approve.</p>
            ))}
          {modal === "release" && (
            <>
              <p>
                Release the holds and reservations at{" "}
                {items.map((x) => names[x.id]).join(", ")}?
              </p>
              {buttons("Release all", release)}
            </>
          )}
          {modal === "availability" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                guard(async () => {
                  await api("edit", {
                    limit: Number(f.get("limit")),
                    open: !!f.get("open"),
                    version: state.version,
                  });
                  await load();
                  M("");
                });
              }}
            >
              <label>
                Capacity in meal packs
                <input
                  type="number"
                  min="0"
                  max="120"
                  required
                  name="limit"
                  defaultValue={state.limit}
                />
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  name="open"
                  defaultChecked={state.open}
                />
                Accept new reservations
              </label>
              <button className="primary">Save capacity</button>
            </form>
          )}
          {modal === "correct" && (
            <>
              <p>
                {receipt.actual} of {receipt.n} packs recorded. Only correct
                this if a physical recount confirms the full quantity. Otherwise
                keep this run under review.
              </p>
              {buttons("Verify " + receipt.n + " packs", async () => {
                await api("correct", { run: receipt.run, n: receipt.n });
                await load();
                M("");
              })}
            </>
          )}
          {modal === "receipt" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const n = Number(new FormData(e.currentTarget).get("actual"));
                guard(async () => {
                  await api("handoff", { run: receipt.run, n });
                  await load();
                  M("");
                });
              }}
            >
              <p>
                Reservation {receipt.receipt.slice(0, 8)} ·{" "}
                {clock(receipt.time)} WAT
              </p>
              <label>
                Actual meal count
                <input
                  required
                  name="actual"
                  type="number"
                  min="0"
                  max={receipt.n}
                  defaultValue={receipt.n}
                />
              </label>
              <button className="primary">
                Confirm {id === 4 ? "pickup" : "delivery"}
              </button>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
