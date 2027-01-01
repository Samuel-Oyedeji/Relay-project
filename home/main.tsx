import React, { useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowUpRight,
  Play,
  ChevronDown,
  Users,
  Globe,
  Bot,
  X,
  RefreshCw,
  Trash2,
  Menu,
  Leaf,
  Wheat,
  Van,
  TreePine,
  Sun,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "@fontsource-variable/inter";
import "./style.css";
import { City } from "./City";
import { names, codes } from "../packages/relaykit/sites.mjs";

const local =
  location.hostname === "localhost" || location.hostname === "127.0.0.1";
const sites =
  import.meta.env.VITE_DEMO_ORIGINS?.split(",") ||
  codes.map((c, i) =>
    local
      ? "http://localhost:" + (Number(location.port) - 5 + i)
      : "https://" + c + ".rellay.site",
  );
const key = "relay.connections.v1";
const roles = ["Donor", "Recipient", "Courier"];
const icons = [Leaf, TreePine, Wheat, Sun, Van];
type Link = {
  url: string;
  name: string;
  role: string;
  agent: boolean;
  detail: string;
};
function endpoint(value: string, agent: boolean) {
  const u = new URL(value);
  if (
    (u.protocol !== "https:" &&
      !(local && u.protocol === "http:" && u.hostname === "localhost")) ||
    u.username ||
    u.password ||
    u.search ||
    u.hash
  )
    throw Error();
  if (!agent || u.pathname === "/")
    u.pathname = agent ? "/agent-manifest.json" : "/.well-known/rellay.json";
  return u.href;
}
async function read(url: string, agent: boolean, role: string): Promise<Link> {
  const options: RequestInit = {
    credentials: "omit",
    redirect: "error",
    cache: "no-store",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(8000),
  };
  let response = await fetch(url, options);
  // Sites connected before the rename may still publish the old filename.
  if (!agent && response.status === 404) {
    response = await fetch(new URL("/.well-known/relay.json", url), options);
  }
  if (!response.ok) throw Error();
  const data = await response.json();
  const name = agent ? data.brand : data.name;
  if (typeof name !== "string" || !name.trim() || name.length > 100)
    throw Error();
  if (agent) {
    const network = data.networks?.find(
      (n) =>
        typeof n.name === "string" &&
        n.name &&
        typeof n.front_man === "string" &&
        n.front_man &&
        typeof n.hocon === "string" &&
        n.hocon,
    );
    if (!network) throw Error();
    const config = new URL(network.hocon, url);
    if (config.origin !== new URL(url).origin) throw Error();
    const result = await fetch(config, {
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(8000),
    });
    if (
      !result.ok ||
      !(await result.json()).tools?.some((t) => t.name === network.front_man)
    )
      throw Error();
    return {
      url,
      name,
      role,
      agent,
      detail: "Agent · " + network.name + " / " + network.front_man,
    };
  }
  if (data.role !== role || !Number.isSafeInteger(data.meals) || data.meals < 0)
    throw Error();
  return {
    url,
    name,
    role,
    agent,
    detail:
      "Website · " +
      data.meals +
      " meals " +
      (role === "Donor" ? "available" : "capacity"),
  };
}
function Connections() {
  const [links, set] = useState<Link[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) || "[]");
    } catch {
      return [];
    }
  });
  const [agent, mode] = useState(false),
    [role, choose] = useState(roles[0]),
    [websiteUrl, setWebsiteUrl] = useState(""),
    [agentUrl, setAgentUrl] = useState(""),
    [busy, wait] = useState(false),
    [msg, say] = useState("");
  const input = agent ? agentUrl : websiteUrl;
  const setInput = agent ? setAgentUrl : setWebsiteUrl;
  function save(next: Link[]) {
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      say("Browser storage unavailable. Changes apply to this page only.");
    }
  }
  async function connect(value = input, isAgent = agent, kind = role) {
    let url;
    try {
      url = endpoint(value, isAgent);
    } catch {
      return say(
        "Enter a public HTTPS URL without credentials, query or fragment.",
      );
    }
    wait(true);
    say("Checking " + url);
    try {
      const link = await read(url, isAgent, kind);
      say(link.name + " connected.");
      save([link, ...links.filter((l) => l.url !== url)]);
      if (value === input) setInput("");
    } catch {
      say(
        "Could not read " +
          url +
          ". Check the " +
          (isAgent
            ? "manifest and network file"
            : "name, role and meal count") +
          " and allow cross-origin reads.",
      );
    } finally {
      wait(false);
    }
  }
  const UrlIcon = agent ? Bot : Globe;
  const sample = JSON.stringify(
    { name: "Your organization", role, meals: 50 },
    null,
    2,
  );
  return (
    <>
      <h2>Connect your organization</h2>
      <p>
        Connections are saved only in this browser and stay separate from the
        demo network.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          connect();
        }}
      >
        <fieldset disabled={busy}>
          <div className="switch">
            {[Globe, Bot].map((I, i) => (
              <button
                type="button"
                key={i}
                aria-pressed={agent === !!i}
                onClick={() => {
                  mode(!!i);
                  say("");
                }}
              >
                <I size={18} />
                {i ? "AI agent" : "Website"}
              </button>
            ))}
          </div>
          <label>
            Organization role
            <span className="field">
              <Users size={18} aria-hidden="true" />
              <select value={role} onChange={(e) => choose(e.target.value)}>
                {roles.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
              <ChevronDown className="chevron" size={18} aria-hidden="true" />
            </span>
          </label>
          <label>
            {agent ? "Agent manifest URL" : "Website URL"}
            <span className="field">
              <UrlIcon size={18} aria-hidden="true" />
              <input
                required
                type="url"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  agent
                    ? "https://example.org/agent-manifest.json"
                    : "https://example.org"
                }
              />
            </span>
          </label>
          <details>
            <summary>
              {agent
                ? "Agent requirements"
                : "How to publish your website file"}
            </summary>
            {agent ? (
              <p>
                Use an Agentic Web manifest with a brand and a network listing
                name, front_man and hocon. The same-site JSON network file must
                list the front agent in tools. Rellay checks these files without
                running agent code.
              </p>
            ) : (
              <>
                <p>
                  Edit the sample and publish it at{" "}
                  <code>/.well-known/rellay.json</code> on your domain. Set
                  meals to your current offer or capacity.
                </p>
                <pre>{sample}</pre>
                <a
                  download="rellay.json"
                  href={"data:application/json," + encodeURIComponent(sample)}
                >
                  Download sample
                </a>
              </>
            )}
            <p>
              Allow public GET requests from {location.origin} with
              Access-Control-Allow-Origin. Use only public URLs you trust.
            </p>
          </details>
          <button className="primary">
            {busy ? "Checking…" : "Check and connect"} <ArrowRight size={17} />
          </button>
        </fieldset>
      </form>
      <p role="status">{msg}</p>
      {links.map((l) => (
        <div className="saved" key={l.url}>
          <div>
            <strong>
              {l.name} · {l.role}
            </strong>
            <br />
            {l.detail}
            <br />
            {l.url}
          </div>
          <button
            disabled={busy}
            aria-label={"Refresh " + l.name}
            onClick={() => connect(l.url, l.agent, l.role)}
          >
            <RefreshCw size={18} />
          </button>
          <button
            disabled={busy}
            aria-label={"Remove " + l.name}
            onClick={() => {
              say("Connection removed.");
              save(links.filter((x) => x !== l));
            }}
          >
            <Trash2 size={18} />
          </button>
        </div>
      ))}
    </>
  );
}
function App() {
  const ref = useRef<HTMLDialogElement>(null),
    [menu, toggle] = useState(false);
  function open() {
    toggle(false);
    ref.current.showModal();
  }
  return (
    <>
      <header>
        <div className="wrap bar">
          <a className="logo" href="#">
            <img src="/relay.svg" width="38" />
            Rellay
          </a>
          <nav className={menu ? "show" : ""} onClick={() => toggle(false)}>
            <a href="#how">How it works</a>
            <a href="#network">Demo network</a>
            <a href="#faq">FAQ</a>
          </nav>
          <button className="primary" onClick={open}>
            Connect organization <ArrowUpRight size={18} />
          </button>
          <button
            className="menu"
            aria-expanded={menu}
            aria-label="Menu"
            onClick={() => toggle(!menu)}
          >
            <Menu />
          </button>
        </div>
      </header>
      <main>
        <section className="hero-background">
          <div className="wrap hero">
            <div className="intro">
              <span className="tag">
                <i /> Food rescue network
              </span>
              <h1>
                Surplus food,
                <br />
                <em>in good hands.</em>
              </h1>
              <p>
                Rellay’s AI agents match restaurants with charities and
                coordinate courier pickups for surplus meals.
              </p>
              <div className="actions">
                <button className="primary" onClick={open}>
                  Connect organization <ArrowRight size={19} />
                </button>
                <a
                  className="demo"
                  href={sites[0]}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Play size={16} fill="currentColor" />
                  Try live demo
                </a>
              </div>
            </div>
            <City />
          </div>
        </section>
        <section id="network">
          <div className="wrap">
            <h2>Meet the demo network</h2>
            <div className="partners">
              {names.map((n, i) => {
                const Icon = icons[i];
                return (
                  <a key={n} href={sites[i]}>
                    <Icon size={29} strokeWidth={2.4} />
                    {n}
                  </a>
                );
              })}
            </div>
          </div>
        </section>
        <section className="wrap more" id="how">
          <h2>How Rellay works</h2>
          <div className="steps">
            {[
              [
                "Offer surplus food",
                "Open the live demo as Palm Table, a restaurant with 120 meals to donate. Choose Find recipients to approve the first three contacts.",
              ],
              [
                "Check availability",
                "Agents check how many meals each partner can accept or transport. Try reducing Cedar’s capacity to 20 and recheck to see a referral.",
              ],
              [
                "Approve the route",
                "Review the stops and quantities before you confirm. The courier records pickup and each recipient verifies the handoff.",
              ],
            ].map(([title, copy], i) => (
              <article key={title}>
                <b>{i + 1}</b>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
          <a
            className="primary"
            href={sites[0]}
            target="_blank"
            rel="noopener noreferrer"
          >
            Try live demo <ArrowRight size={18} />
          </a>
        </section>
        <section className="wrap more" id="faq">
          <h2>Frequently asked questions</h2>
          {[
            [
              "Can I try Rellay without an account?",
              "Yes. Start at Palm Table and open the other demo sites in the same browser to follow one simulated rescue. All five organizations are fictional.",
            ],
            [
              "What can I connect?",
              "Connect a website with a public Rellay JSON file or an Agentic Web manifest. Select Connect organization for setup instructions. Refresh a connection to read the latest published data.",
            ],
            [
              "Can I schedule a real pickup?",
              "No. Connections are read-only and stored in this browser. Only the five demo sites participate in simulated deliveries.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>
      <dialog ref={ref} aria-label="Connect organization">
        <button
          className="close"
          aria-label="Close"
          onClick={() => ref.current.close()}
        >
          <X />
        </button>
        <Connections />
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
