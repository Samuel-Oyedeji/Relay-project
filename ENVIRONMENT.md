# Deploy Relay on Vercel

Attach **rellay.site** to the same Vercel project as the five HTTPS demo domains. The host-specific root rewrite serves the Relay homepage from `/home/index.html`. Keep the homepage out of ORIGINS. For another domain, change the host in vercel.json and set VITE_DEMO_ORIGINS to the five public origins in the order below before building.

For the demo, each hostname selects a different website, agent manifest and set of actions. Both local and hosted Relay use guest workspaces. The five sites share a workspace through the browser’s `relay_demo` cookie. Open them in the same browser profile to follow one rescue. Use a separate profile for an independent workspace.

## 1. Choose the five addresses

Use a dedicated parent like `relay.example.com`. Replace `example.com` everywhere below with your domain. Keep all five sites under the same parent and only attach trusted subdomains to it. You need access to its DNS. Five unrelated `vercel.app` addresses cannot share this sandbox cookie.

| Order | Site | Example production origin |
|---|---|---|
| 1 | Palm Table, donor | https://palm.relay.example.com |
| 2 | Cedar Kitchen | https://cedar.relay.example.com |
| 3 | Bridge Pantry | https://bridge.relay.example.com |
| 4 | Grove Centre | https://grove.relay.example.com |
| 5 | Swift Van, courier | https://swift.relay.example.com |

**ORIGINS** is a single line in this exact order. Use lowercase and omit trailing slashes, quotes and paths.

~~~text
https://palm.relay.example.com,https://cedar.relay.example.com,https://bridge.relay.example.com,https://grove.relay.example.com,https://swift.relay.example.com
~~~

**COOKIE_DOMAIN** is `relay.example.com` in this example. Keep it free of protocols, ports and paths.

## 2. Get DATABASE_URL from Supabase

1. Open the [Supabase dashboard](https://supabase.com/dashboard) and create a dedicated project. Save its database password in your password manager. Pick a region near the Vercel function.
2. Open **SQL Editor → New query**. Paste [supabase/setup.sql](supabase/setup.sql) and run it once. This creates `public.relay_state`, the only table Relay needs, enables [row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) and removes anonymous and signed-in Data API access. Relay connects server-side as the database owner. Do not create a public read/write policy.
3. In the project, select **Connect**, choose the PostgreSQL connection string and select **Transaction pooler** for serverless use. Copy the URI with port **6543**. Preserve its exact username, pooler host and database name. [Supabase pooler guide](https://supabase.com/docs/guides/database/connecting-to-postgres)
4. Replace the entire password placeholder with the database password. URL-encode reserved characters in the password only, once. For example, `@` becomes `%40`. Require TLS with `?sslmode=require` or append `&sslmode=require` if other parameters exist.
5. Save the complete URI as **DATABASE_URL** in Vercel. A Supabase dashboard URL, publishable key or service-role JWT cannot substitute for this URI.

The database stores fictional workspace state and usage counters. Expired workspaces become inaccessible after 24 hours of inactivity. For physical cleanup schedule the following statement daily in Supabase Cron or run it manually in the SQL Editor.

~~~sql
delete from public.relay_state where expires <= extract(epoch from now()) * 1000;
~~~

## 3. Set up OpenRouter

1. Sign in to [OpenRouter](https://openrouter.ai/) and check [credits](https://openrouter.ai/settings/credits). The default model uses paid credits.
2. Open [Keys](https://openrouter.ai/settings/keys), create a dedicated Relay key and set a spending limit. Save the key securely and enter it as **OPENROUTER_API_KEY** on the server.
3. Relay defaults to [openai/gpt-4.1-mini](https://openrouter.ai/openai/gpt-4.1-mini). To change it, set **OPENROUTER_MODEL** to an exact model ID with streaming, tool calls and required tool choice. Test the full rescue after changing models.
4. Optionally set **OPENROUTER_HOURLY_LIMIT** to a positive integer. The default is 500 requests per UTC hour across the five hosted sites. Each rescue makes multiple requests. Keep the provider spending cap in place.

## 4. Configure Vercel

1. In [Vercel](https://vercel.com/new) import **Samuel-Oyedeji/Relay-project**. Use the repository root, Vite, Node 22.x or 24.x, `npm run build` and output folder `dist`. Keep the default system environment variables enabled. The Node function in [api/relay.mjs](api/relay.mjs) handles dynamic routes via [vercel.json](vercel.json).
2. Add these **Production** environment variables in the import screen or **Settings → Environment Variables**. Use the raw values with no wrapping quotes. Keep the two secrets sensitive and server-only.

| Name | Source | Required |
|---|---|---|
| DATABASE_URL | Supabase transaction pooler URI, secret | Yes |
| OPENROUTER_API_KEY | Dedicated OpenRouter key, secret | Yes |
| OPENROUTER_MODEL | Model ID, defaults to `openai/gpt-4.1-mini` | Optional |
| ORIGINS | Five ordered origins from step 1 | Yes |
| COOKIE_DOMAIN | Shared parent from step 1 | Yes |
| OPENROUTER_HOURLY_LIMIT | Your desired shared request ceiling | Optional |

3. Deploy. In **Settings → Domains**, add all five domains to this same project. Assign each to Production. Do not redirect one to another. Enter the exact DNS records Vercel shows at your DNS provider. Wait for all five to show valid configuration and HTTPS. [Vercel domain instructions](https://vercel.com/docs/domains/working-with-domains/add-a-domain)
4. Ensure public access on all five production domains. Login protection will block peer discovery. Test the Palm Table custom domain, since unlisted preview hosts cannot select a Relay site.
5. Redeploy when changing any variable. Keep secrets out of client code, Git, screenshots, chat and any variable starting with `VITE_`. [Vercel environment variables](https://vercel.com/docs/environment-variables)

### Local guest workspaces

For local development, leave `ORIGINS` and `COOKIE_DOMAIN` unset. Open `http://localhost:4173` and use `localhost` for all five sites so they share the same `relay_demo` cookie. Mixing `localhost` and `127.0.0.1` breaks that sharing. To change the starting port, set `PORT`. The other four sites use the next four ports.

To test OpenRouter locally, add the key and optional model to the ignored `.env` file. Run the following commands on macOS or Linux to keep production domains and the hosted database out of the local test. The empty overrides apply only to that server process. The normal npm scripts only read exported server variables.

~~~sh
npm run build
ORIGINS= COOKIE_DOMAIN= DATABASE_URL= node --env-file=.env --experimental-strip-types server.ts
~~~

Open Palm Table and verify that Agent activity shows your OpenRouter model. If it shows Qwen 0.5B, check that the key is set and restart the server.

Run `npm run dev` with `DATABASE_URL` unset to use SQLite in `work/relay.sqlite`. To use PostgreSQL locally, export `DATABASE_URL` before starting the server. Follow the [local inference instructions](README.md#fresh-checkout) to run the model. Neither environment needs Supabase client keys or an R2 bucket.

## 5. Verify the live deployment

Visit each hostname's `/agent-manifest.json` and check that the network names are palm, cedar, bridge, grove and swift respectively. Open the donor site in a fresh browser profile. Find recipients, change Cedar to 20, recheck, accept Grove, reserve, pick up, record the three receipts and reload. Verify the activity log shows seven agent responses and no direct bridge fallback. Check OpenRouter usage after the test.

For an automated smoke test, run from the repository with Chrome installed. Substitute the same five non-secret addresses as ORIGINS. This creates a new simulated rescue and uses the hosted inference budget.

~~~sh
npm ci
RELAY_TEST_ORIGINS='https://palm.relay.example.com,https://cedar.relay.example.com,https://bridge.relay.example.com,https://grove.relay.example.com,https://swift.relay.example.com' npm run test:browser
~~~

For formal verification, clone the [official checker](https://github.com/cognizant-ai-labs/agentic-web/tree/main/conformance) and run the following from its root, with your domains substituted.

~~~sh
for site in palm cedar bridge grove swift; do
  node conformance/check_site.mjs "https://$site.relay.example.com/" || exit 1
done
for site in cedar bridge grove swift; do
  node skills/agentify-website/scripts/check_partner.mjs "https://$site.relay.example.com/$site" --origin https://palm.relay.example.com || exit 1
done
~~~

| Symptom | Check |
|---|---|
| Blank workspace or config.js returns 404 | Exact custom hostname and ORIGINS order. Inspect Vercel function logs for missing variables. |
| Capacity changes disappear between sites | Check that all five sites receive the same `relay_demo` cookie. Verify COOKIE_DOMAIN, shared parent, HTTPS, browser profile and domain redirects. Clear old cookies after changing the parent. |
| State request fails | SQL setup, pooler username, password encoding, TLS and database availability. |
| Direct bridge fallback | Check provider budget, model ID and support for streaming tool calls. A completed route alone does not prove successful inference. |
| 429 | Check the shared request ceiling and provider budget. |
