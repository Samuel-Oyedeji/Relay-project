import express from "express";
import { DatabaseSync } from "node:sqlite";
import { randomUUID, randomBytes } from "node:crypto";
import fs from "node:fs";
import pg from "pg";
import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { toNodeHandler } from "better-auth/node";
import { names, codes, close } from "../packages/relaykit/sites.mjs";
import { gateway } from "./gateway.mjs";
const hosted =
  process.env.VERCEL === "1" ||
  process.env.RELAY_HOSTED === "1" ||
  !!process.env.VERCEL_ENV;
if (!hosted) fs.mkdirSync("work", { recursive: true });
else
  for (const name of [
    "DATABASE_URL",
    "OTARI_API_KEY",
    "OTARI_MODEL",
    "ORIGINS",
    "COOKIE_DOMAIN",
  ])
    if (!process.env[name]) throw Error("Missing " + name);
const remote = process.env.DATABASE_URL;
const db = remote
  ? new pg.Pool({
      connectionString: remote,
      max: hosted ? 2 : 8,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 10000,
      allowExitOnIdle: true,
    })
  : new DatabaseSync("work/relay.sqlite");
const migration =
  "CREATE TABLE IF NOT EXISTS relay_state (id TEXT PRIMARY KEY, data TEXT NOT NULL, expires BIGINT NOT NULL)";
if (!hosted) {
  if (db instanceof pg.Pool) await db.query(migration);
  else db.exec(migration);
}
const basePort = Number(process.env.PORT || 4173);
const origins =
  process.env.ORIGINS?.split(",").map((x) => x.trim()) ||
  names.map((_, i) => "http://localhost:" + (basePort + i));
if (hosted) {
  if (!/^[1-9][0-9]*$/.test(process.env.OTARI_HOURLY_LIMIT || "500"))
    throw Error("Invalid OTARI_HOURLY_LIMIT");
  const parent = process.env.COOKIE_DOMAIN.replace(/^\./, "");
  if (
    new Set(origins).size !== 5 ||
    origins.length !== 5 ||
    origins.some(
      (o) =>
        new URL(o).origin !== o ||
        !o.startsWith("https://") ||
        !new URL(o).hostname.endsWith("." + parent),
    )
  )
    throw Error("Expected five canonical HTTPS origins beneath COOKIE_DOMAIN");
}
async function localAuth() {
  const secretPath = "work/auth-secret";
  if (!fs.existsSync(secretPath))
    fs.writeFileSync(secretPath, randomBytes(40).toString("hex"), {
      mode: 0o600,
    });
  const secret =
    process.env.BETTER_AUTH_SECRET || fs.readFileSync(secretPath, "utf8");
  const opts = {
    database: db,
    secret,
    baseURL: origins[0],
    emailAndPassword: { enabled: true, disableSignUp: true },
    advanced: { cookiePrefix: "relayoperator" },
  };
  await (await getMigrations(opts)).runMigrations();
  const auth = betterAuth(opts);
  if (process.env.OPERATOR_PASSWORD) {
    const seedAuth = betterAuth({
      ...opts,
      emailAndPassword: { enabled: true },
    });
    for (let code of codes) {
      const email = code + "@relay.test";
      const ctx = await seedAuth.$context;
      if (!(await ctx.internalAdapter.findUserByEmail(email)))
        await seedAuth.api.signUpEmail({
          body: { email, name: code, password: process.env.OPERATOR_PASSWORD },
        });
    }
  }
  return auth;
}
const auth = hosted ? null : await localAuth();
const check = (ok, msg = "Invalid request") => {
  if (!ok) throw Error(msg);
};
async function update(id, change) {
  const expires = Date.now() + 86400000;
  if (db instanceof pg.Pool) {
    const c = await db.connect();
    try {
      await c.query("BEGIN");
      await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [id]);
      const row = (
        await c.query(
          "SELECT data FROM relay_state WHERE id=$1 AND expires>$2",
          [id, Date.now()],
        )
      ).rows[0];
      const s = JSON.parse(row?.data || "{}"),
        result = change(s);
      await c.query(
        "INSERT INTO relay_state VALUES ($1,$2,$3) ON CONFLICT(id) DO UPDATE SET data=excluded.data,expires=excluded.expires",
        [id, JSON.stringify(s), expires],
      );
      await c.query("COMMIT");
      return result;
    } catch (e) {
      await c.query("ROLLBACK");
      throw e;
    } finally {
      c.release();
    }
  }
  const row = db
    .prepare("SELECT data FROM relay_state WHERE id=? AND expires>?")
    .get(id, Date.now());
  const s = JSON.parse(row?.data || "{}"),
    result = change(s);
  db.prepare("INSERT OR REPLACE INTO relay_state VALUES (?,?,?)").run(
    id,
    JSON.stringify(s),
    expires,
  );
  return result;
}
if (!hosted)
  setInterval(() => {
    const q = "DELETE FROM relay_state WHERE expires < " + Date.now();
    if (db instanceof pg.Pool) db.query(q).catch(console.error);
    else db.exec(q);
  }, 3600000).unref();
function action(s, id, a, b) {
  if (!s.version)
    Object.assign(s, {
      version: 1,
      limit: [120, 50, 70, 30, 120][id],
      records: {},
      ops: {},
      open: true,
    });
  const rows = Object.values(s.records);
  for (const r of rows)
    if (r.status === "Held" && r.expiry <= Date.now()) {
      r.status = "Expired";
      s.version++;
    }
  const used = () =>
    rows
      .filter((r) => !["Released", "Expired"].includes(r.status))
      .reduce((sum, r) => sum + r.n, 0);
  const free = () => (s.open && (id !== 4 || !used()) ? s.limit - used() : 0);
  const offer = () => ({
    id,
    free: free(),
    version: s.version,
    until: close[id],
    referral: id === 2 ? origins[3] + "/grove" : undefined,
  });
  if (a === "review") {
    s.review = {
      id: randomUUID(),
      time: new Date().toISOString(),
      version: s.version,
    };
    return s.review;
  }
  if (a === "offer") return offer();
  if (a === "state")
    return {
      ...offer(),
      limit: s.limit,
      open: s.open,
      review: s.review,
      records: rows,
      workspace: s.workspace,
    };
  if (a === "save" && !id) {
    check(
      Number.isInteger(b.d.qty) &&
        b.d.qty > 0 &&
        b.d.qty <= 120 &&
        b.d.category === "Sealed meal packs" &&
        typeof b.d.handling === "string" &&
        b.d.handling.trim() &&
        b.d.handling.length <= 120,
    );
    check(
      [b.d.ready, b.d.pickup, b.d.deadline].every(
        (x) => Number.isInteger(x) && x >= 0 && x < 1440,
      ) &&
        b.d.ready <= b.d.pickup &&
        b.d.pickup <= b.d.deadline,
    );
    if (b.plan) {
      const stops = b.plan.stops;
      check(
        Array.isArray(stops) &&
          stops.length > 0 &&
          stops.length <= 3 &&
          new Set(stops.map((x) => x.id)).size === stops.length,
      );
      check(
        stops.every(
          (x) =>
            [1, 2, 3].includes(x.id) &&
            Number.isInteger(x.n) &&
            x.n > 0 &&
            x.time <= b.d.deadline,
        ),
      );
      check(
        stops.reduce((n, x) => n + x.n, 0) === b.plan.total &&
          b.plan.total <= b.d.qty,
      );
    }
    check(
      (s.workspace?.rev || 0) === b.rev,
      "This workspace changed. Reload before continuing.",
    );
    s.workspace = { ...b, rev: b.rev + 1 };
    return { rev: s.workspace.rev };
  }
  check(id);
  if (a === "edit") {
    check(
      Number.isInteger(b.limit) && b.limit >= used() && b.limit <= 120,
      "Capacity must cover all existing commitments and be at most 120.",
    );
    check(b.version === s.version, "Availability changed. Refresh.");
    s.limit = b.limit;
    s.open = !!b.open;
    s.version++;
    return offer();
  }
  check(/^[a-f0-9-]{36}$/.test(b.run));
  let r = s.records[b.run];
  if (a === "status") return r || { status: "Missing" };
  const key = b.run + a;
  if (s.ops[key]) {
    check(s.ops[key] === JSON.stringify(b), "Conflicting request");
    return r;
  }
  if (a === "hold") {
    check(
      !r &&
        s.version === b.v &&
        Number.isInteger(b.n) &&
        b.n > 0 &&
        b.n <= free(),
      "Capacity changed. Recheck availability.",
    );
    check(
      Number.isInteger(b.time) && b.time >= 1050 && b.time <= close[id],
      "Outside intake hours",
    );
    r = s.records[b.run] = {
      run: b.run,
      n: b.n,
      time: b.time,
      status: "Held",
      expiry: Date.now() + 300000,
      receipt: randomUUID(),
    };
  } else {
    check(r, "No reservation");
    if (a === "confirm") {
      check(r.status === "Held", "Hold expired");
      r.status = "Reserved";
    } else if (a === "release") {
      check(
        ["Held", "Reserved", "Expired"].includes(r.status),
        "Already handed off",
      );
      r.status = "Released";
    } else if (a === "correct") {
      check(
        ["Picked up", "Received"].includes(r.status) &&
          r.actual !== r.n &&
          b.n === r.n,
        "Only a verified recount can clear a discrepancy.",
      );
      r.previous = r.actual;
      r.actual = b.n;
      r.reconciled = new Date().toISOString();
    } else if (a === "handoff") {
      check(
        r.status === "Reserved" &&
          Number.isInteger(b.n) &&
          b.n >= 0 &&
          b.n <= r.n,
      );
      r.actual = b.n;
      r.timestamp = new Date().toISOString();
      r.status = id === 4 ? "Picked up" : "Received";
    } else throw Error("Unknown action");
  }
  s.ops[key] = JSON.stringify(b);
  s.version++;
  return r;
}
export const sites = new Map();
for (const [id, url] of origins.entries()) {
  const app = express(),
    code = codes[id],
    front = code + "_assistant",
    desc =
      "Check " +
      names[id] +
      " food rescue availability, commitments and timing.";
  const peers = id ? [] : [1, 2, 4].map((i) => origins[i] + "/" + codes[i]);
  const tools = ["read_state", "review_rescue"];
  const manifest = {
    brand: names[id],
    networks: [
      {
        name: code,
        front_man: front,
        hocon: "./" + code + ".network.json",
        description: desc,
        sample_queries: ["What is available?"],
      },
    ],
    llm_router: {
      base_url: url + "/inference",
      publisher_funded: true,
      mock: false,
      byok_router: "https://api.otari.ai/api/v1",
    },
    allowed_peers: origins.filter((o) => o !== url),
    peer_policy: { mode: "closed", deny_origins: [] },
    theme: { primary: "#116149" },
    actions: {
      version: 1,
      module: "./site-actions.js",
      bridge: "./bridge/action-bridge.html",
      agentTools: tools,
    },
  };
  const network = {
    metadata: { description: desc },
    llm_config: { model_name: process.env.OTARI_MODEL || "qwen2.5-0.5b" },
    max_steps: 12,
    tools: [
      {
        name: front,
        function: {
          description: desc,
          parameters: {
            type: "object",
            properties: { request: { type: "string" } },
            required: ["request"],
          },
        },
        instructions:
          "You are the rescue agent for " +
          names[id] +
          ". Always use website_read_state to get current facts first. Report free spaces or donation details in one sentence. Do not invent capacity or commitments. Only use website_review_rescue when explicitly asked to open the review.",
        tools: [...tools.map((t) => "website_" + t), ...peers],
      },
      ...tools.map((t) => ({ name: "website_" + t, toolbox: "website_" + t })),
    ],
  };
  app.use((req, res, next) => {
    if (req.get("host") !== new URL(url).host)
      return res.status(403).send("Use " + url);
    res.set("Referrer-Policy", "no-referrer");
    const origin = req.headers.origin;
    if (req.path.startsWith("/api/") || req.path.startsWith("/inference")) {
      res.set("Cache-Control", "no-store");
      if (origin && origin !== url && origin !== origins[0])
        return res.sendStatus(403);
      if (origin) {
        res.set("Access-Control-Allow-Origin", origin);
        res.set("Access-Control-Allow-Credentials", "true");
        res.set("Access-Control-Allow-Headers", "Content-Type");
      }
      if (req.method === "OPTIONS") return res.sendStatus(204);
      if (req.method === "POST" && (!origin || !req.is("application/json")))
        return res.sendStatus(403);
    } else res.set("Access-Control-Allow-Origin", "*");
    next();
  });
  if (!id && auth) app.all("/api/auth/*path", toNodeHandler(auth));
  app.use(express.json({ limit: "96kb" }));
  app.get("/agent-manifest.json", (_, res) => res.json(manifest));
  app.get("/" + code + ".network.json", (_, res) => res.json(network));
  app.get("/links.json", (_, res) =>
    res.json({ version: 1, networks: { [code]: {} } }),
  );
  app.get("/bridge/agent-manifest.json", (_, res) =>
    res.json({
      networks: [{ name: code }],
      actions: { version: 1, module: "../site-actions.js" },
    }),
  );
  app.get("/config.js", (_, res) =>
    res.type("js").send(
      "window.relay=" +
        JSON.stringify({
          origins,
          id,
          model: network.llm_config.model_name,
          operator: !!auth && !!process.env.OPERATOR_PASSWORD,
        }),
    ),
  );
  app.use(async (req, res, next) => {
    if (!req.path.startsWith("/api/") && !req.path.startsWith("/inference"))
      return next();
    let sid = req.headers.cookie?.match(
      /(?:^|; )relay_demo=([a-f0-9-]{36})(?:;|$)/,
    )?.[1];
    const operator = await auth?.api.getSession({
      headers: new Headers({ cookie: req.headers.cookie || "" }),
    });
    if (operator) res.locals.role = codes.indexOf(operator.user.name);
    if (!sid || (req.path === "/api/reset" && req.method === "POST")) {
      sid = randomUUID();
      res.cookie("relay_demo", sid, {
        httpOnly: true,
        sameSite: "lax",
        secure: url.startsWith("https"),
        domain: process.env.COOKIE_DOMAIN,
        maxAge: 86400000,
      });
    }
    res.locals.sid = operator ? "operators" : sid;
    next();
  });
  app.post(
    "/inference/chat/completions",
    async (req, res, next) => {
      if (hosted) {
        if (req.headers.origin !== url) return res.sendStatus(403);
        const hour = Math.floor(Date.now() / 3600000);
        const used = await update(
          "quota:" + hour,
          (state) => (state.calls = (state.calls || 0) + 1),
        );
        if (used > Number(process.env.OTARI_HOURLY_LIMIT || 500))
          return res
            .status(429)
            .type("text")
            .send("Hourly demo allowance reached.");
      }
      next();
    },
    gateway,
  );
  app.get("/api/offer", async (req, res) => {
    res.json(
      await update(res.locals.sid + ":" + code, (s) =>
        action(s, id, "offer", {}),
      ),
    );
  });
  app.post("/api/:action", async (req, res) => {
    const a = req.params.action;
    try {
      if (["confirm", "release", "hold", "save"].includes(a))
        check(req.headers.origin === origins[0], "Donor review required");
      if (["correct", "handoff"].includes(a) && id !== 4) {
        const van = await update(res.locals.sid + ":swift", (s) =>
          action(s, 4, "status", req.body),
        );
        check(
          van.status === "Picked up" && van.actual === van.n,
          "Wait for the full pickup receipt from Swift Van.",
        );
      }
      if (a === "release" && id !== 4) {
        const van = await update(res.locals.sid + ":swift", (s) =>
          action(s, 4, "status", req.body),
        );
        check(
          ["Missing", "Expired", "Released"].includes(van.status),
          "Release the vehicle first. Collected meals cannot be cancelled.",
        );
      }
      if (a === "hold") {
        const plan = await update(
          res.locals.sid + ":palm",
          (s) => s.workspace?.plan,
        );
        check(plan?.run === req.body.run, "Unknown plan");
        const stop =
          id === 4
            ? { n: plan.total, time: 1050, v: plan.van }
            : plan.stops.find((x) => x.id === id);
        check(
          stop &&
            stop.n === req.body.n &&
            stop.v === req.body.v &&
            stop.time === req.body.time,
          "Plan mismatch",
        );
      }
      if (a === "reset") return res.json({ ok: true });
      if (req.headers.origin !== url)
        check(
          ["offer", "hold", "confirm", "release", "status"].includes(a),
          "Not allowed",
        );
      const role = res.locals.role;
      if (role !== undefined && !["state", "offer", "status"].includes(a))
        check(
          role ===
            (["correct", "review", "edit", "handoff"].includes(a) ? id : 0),
          "Only the responsible operator can do that.",
        );
      const result = await update(res.locals.sid + ":" + code, (s) =>
        action(s, id, a, req.body),
      );
      res.json(a === "state" ? { ...result, role } : result);
    } catch (e) {
      res.status(409).json({ error: e.message });
    }
  });
  sites.set(new URL(url).host, app);
  if (!hosted) app.use(express.static("dist"));
}
export { basePort };
