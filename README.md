# Rellay · Autonomous Food Rescue Network

A five-origin food rescue simulator. The public workspace is a guest sandbox with real browser agents, a deterministic route planner and persistent commitments. Every organization and delivery is fictional.

**[Try the live rescue](https://palm.rellay.site/)** · [RelayKit package](packages/relaykit/README.md) · [Project story and test instructions](docs/DEVPOST.md)

Watch the blue paths as Palm Table checks partner capacity. Open **Agent activity** to see each site's reply, elapsed time and the revised finish. Direct reads and unavailable sites have separate labels.

**[Deploy on Vercel and configure all five sites](ENVIRONMENT.md)** · [Mobile layout](docs/mobile.png) · [Revised route](docs/relay.png)

![Live partner checks on the map](docs/gallery/checking.png)

## Run here

Open the [Rellay homepage](http://localhost:4178) or go straight to [Palm Table](http://localhost:4173). To restart a configured local workspace, run `npm run local` from this directory with ports 4173–4178 free. This builds the client, starts the project-local PostgreSQL instance and Qwen server if needed, and runs the five sites. The server binds to loopback. Use localhost consistently across tabs.

## Connect an organization

On the homepage select **Connect organization**. For a local agent example select **AI agent**, choose **Recipient** and enter `http://localhost:4174/agent-manifest.json`. Rellay reads the brand and checks the front agent against the same-origin JSON network definition. No external code runs.

For **Website**, publish the following at `/.well-known/rellay.json` on your HTTPS site and enter its origin. Match the selected role exactly (Donor, Recipient or Courier). Meals represent available food for a donor or capacity for other roles.

```json
{"name":"Community Kitchen","role":"Recipient","meals":50}
```

Allow cross-origin GETs from the homepage on all published files. The browser sends no credentials. Refresh a saved entry to recheck the source or remove it from local storage. This private directory does not verify ownership, enroll partners in the simulation or dispatch real deliveries.

## Try the demo

1. Select **Find recipients** and approve the three listed contacts. Inspect the 50/70 split and expand **Agent activity** for tool results.
2. Click the Cedar Kitchen marker and open its site. Set capacity to 20. Return to Palm Table, recheck, and allow the new contact suggested by Bridge Pantry.
3. Compare the 20/70/30 plan and the extra 15 minutes. Declining Grove keeps the proposal partial.
4. Review and confirm the exact commitments. Each site holds its own capacity for up to five minutes, then confirms. If interrupted, inspect the current receipts before releasing the reservations. No automatic retry of a write.
5. Open Swift Van, record pickup and return to the donor. Use **Open next recipient** for each handoff, returning after every receipt. The dashboard refreshes on focus and polls during delivery.
6. Download the receipts and reload to verify persistence. Reset the demo for a fresh guest workspace. Refresh any open partner tabs.

A short count blocks completion. Only verify a recount if the full quantity has been accounted for. The simulation deliberately stops on unresolved discrepancies.

## Fresh checkout

Use Node 22.19+, npm and Chrome. Run `npm ci`. For local inference install llama.cpp with llama-server on PATH, then download the [Qwen2.5 0.5B Instruct GGUF](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF) model.

~~~sh
mkdir -p work
curl -fL 'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf' -o work/qwen.gguf
npm run local
~~~

A fresh checkout uses SQLite unless DATABASE_URL points to a dedicated PostgreSQL database. For a hosted PostgreSQL instance such as Supabase, provide a direct connection string with permission to run migrations. The local developer script prefers the Mac-specific private database if present. Use `npm run dev` for environment-only settings and start `npm run model` separately when needed. Configuration comes from exported environment variables. See [.env.example](.env.example).

Alternatively set OPENROUTER_API_KEY and optionally OPENROUTER_MODEL (default `openai/gpt-4.1-mini`) before launch to use the OpenRouter gateway. Provider keys stay on the server. The reference widget also supports visitor-configured models. Local inference forces a read tool for ordinary queries and limits responses. Treat model explanations as advisory. All quantities come from validated action responses. A model error is recorded as a direct bridge fallback when possible. The real-model browser test fails on fallback.

**Guest workspaces** work the same way locally and on Vercel. The five sites share a `relay_demo` cookie so you can try every role in one sandbox. Use separate browser profiles for independent workspaces. Reset the demo to start over, then refresh any open partner tabs.

## Validation

With the app running, use the following checks.

~~~sh
npm test
npm run test:kit
npm run test:degraded
node tests/api.mjs
npm run test:browser
node tests/home.mjs
npm run check:sites
~~~

The browser test runs the full scenario including reload in an isolated Chrome profile. The last command downloads the official checker on first use, tests each local origin and checks all four partner bridges. Logs and screenshots are under work/. Local HTTP checks do not establish public HTTPS conformance. Repeat the official checks against the final URLs before submitting.

## How it works

- [Browser orchestration](src/network.ts) loads the Cognizant reference engine. It resolves exact published partner networks after user consent and invokes their front agents. Each runs in the donor browser. The official action bridge reads live site state on the owning origin.
- [RelayKit](packages/relaykit/index.ts) filters infeasible handoff schedules and ranks routes by meals served, stops and drive time. [Tests](tests/routes.test.ts) show how to use the functions independently.
- [The site API](backend/sites.mjs) serves per-origin manifests, network JSON, guest workspaces, reservations, versions, expiry and receipts. PostgreSQL advisory locks serialize concurrent changes to each site's scenario record. The client sends reviewed commitments through a Rellay-specific cross-origin JSON API. The runtime bridge handles reads. No LLM has direct database access.
- [The model gateway](backend/gateway.mjs) caps requests and forwards inference to local llama.cpp or OpenRouter. [The UI](src/main.tsx) displays operational state, approval prompts and receipts. [The map](src/Map.tsx) is original illustrative SVG with synthetic journey times.
- [Product specification](Relay-MVP.md) describes the broader target. The five sites share one trusted server and database. The demo uses cookies shared across localhost ports, one active donation per workspace, a fixed 17:30 van, one category, a fixed referral list, a session-only activity trace and explicit batch approval. Quick fill parses quantities and times locally. No uploads, actual dispatch, safety certification, third-party account provisioning or real partner integrations are included.
- For public hosting use HTTPS, five same-site subdomains and reverse proxies preserving the Host header, configure ORIGINS and COOKIE_DOMAIN, restrict access to the database and inference gateway, and use unique credentials. Before real operations replace shared sandbox trust with separate identity and resource boundaries, add independent authorization of commitments, durable audit logging, incident handling and qualified food-handling review.

The vendored runtime and bridge page come from [Cognizant agentic-web](https://github.com/cognizant-ai-labs/agentic-web/tree/a5efcf59148eebb7f37a97874532f9f6d03637df) under the [upstream license](public/COGNIZANT-LICENSE). See also [runtime notices](public/runtime/LICENSE.txt). Model weights, databases, credentials, node_modules and build outputs are excluded from source control.
