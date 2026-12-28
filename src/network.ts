import { codes, names, close } from "../packages/relaykit/index";
const { origins, id } = window.relay;
export const events: any[] = [];
export function log(title: string, detail: any = {}, ms?: number) {
  events.unshift({
    title,
    detail,
    ms,
    time: new Date().toLocaleTimeString("en-GB", { timeZone: "Africa/Lagos" }),
  });
  window.dispatchEvent(new Event("relay-event"));
}
export async function api(action: string, body: any = {}, site = id) {
  const start = performance.now();
  const r = await fetch(origins[site] + "/api/" + action, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "Request failed");
  if (!["state", "offer", "save", "status"].includes(action))
    log(
      names[site] + " · " + action,
      data,
      Math.round(performance.now() - start),
    );
  return data;
}
const path = "/runtime/index.js";
export const runtime = import(/* @vite-ignore */ path).then(
  async ({ boot }) => {
    const { engine, trace } = await boot("#agent-app", {
      originUrl: location.origin,
    });
    log("Browser agent connected", {
      site: names[id],
      model: window.relay.model,
    });
    return { engine, trace };
  },
);
export async function inspect(site: number, qty: number) {
  const { engine, trace } = await runtime;
  const start = performance.now();
  const url = origins[site] + "/" + codes[site];
  const session = await engine.resolveRemote(
    url,
    [],
    null,
    engine.top.manifest,
  );
  const entry = engine.actions.entries.get(url + "#read_state");
  if (!entry) throw Error("No declared read action from " + names[site]);
  let offer: any;
  let direct = false;
  const execute = entry.execute;
  entry.execute = async (...args: any[]) => {
    offer = await execute(...args);
    return offer;
  };
  try {
    const composition = {
      remoteCalls: 0,
      peerCalls: new Map(),
      maxRemoteCalls: 4,
      maxCallsPerPeer: 1,
      agentCalls: 0,
      maxAgentCalls: 12,
      deadline: Date.now() + 45000,
    };
    const result = await session.invoke(
      {
        user_message: {
          text:
            "Use website_read_state now. What is your free capacity for " +
            qty +
            " sealed meal packs?",
        },
      },
      { composition },
    );
    if (!offer) throw Error("Model supplied no verified result");
    log(
      names[site] + " · agent response",
      {
        url,
        reply: result.result.text,
        usage: Array.from(trace.spans.values())
          .filter((s: any) => s.startedAt >= start && s.usage)
          .map((s: any) => s.usage),
      },
      Math.round(performance.now() - start),
    );
  } catch (e) {
    direct = true;
    log(names[site] + " · direct bridge fallback", { reason: String(e) });
    if (!offer) offer = await execute({}, { requestId: crypto.randomUUID() });
  } finally {
    entry.execute = execute;
  }
  if (
    offer.id !== site ||
    !Number.isInteger(offer.free) ||
    offer.free < 0 ||
    offer.free > 120 ||
    offer.until !== close[site] ||
    !Number.isInteger(offer.version)
  )
    throw Error("Invalid partner reply");
  log(
    names[site] + " · " + offer.free + " spaces",
    offer,
    Math.round(performance.now() - start),
  );
  return { offer, direct };
}
