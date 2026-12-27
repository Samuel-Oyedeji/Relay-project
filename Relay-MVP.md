# Relay — Autonomous Food Rescue Network

**Product and engineering specification · v1.0 · Open Agentic Web Challenge**

> A restaurant has 120 surplus meals and two hours until closing. Relay asks local organizations what they can take, finds a driver, and shows the manager a plan they can approve. If a kitchen loses space, Relay finds a new home for the affected meals.

**Build target** — A working, open-source browser application for a simulated Lagos food rescue. Real agents, independent website origins, persistent reservations and verifiable handoffs. Fictional partners, synthetic travel times and no real dispatch. Display **Sandbox · No real deliveries** throughout.

## 1. What success looks like

A first-time visitor can start a rescue without an account or personal API key, watch independent sites respond, change capacity on one site and see a revised plan on another. They can reject it, approve it, simulate pickup and confirm delivery. Reloading a page preserves the truth.

The key product question is **can we still place every meal when the plan changes?** Make the answer apparent before showing any technical detail.

| User | Job | Evidence of success |
|---|---|---|
| Restaurant manager | Place a donation before closing with minimal coordination | Knows exactly who accepts how many meals and when pickup happens |
| Kitchen coordinator | Accept only suitable donations within capacity | Can change availability, see holds and verify actual receipts |
| Dispatcher or driver | Commit to a feasible run | Sees load, ordered stops, deadlines and remaining cargo |
| Developer or judge | Verify collaboration and reuse the implementation | Can inspect a real peer call and add a compatible partner without editing the planner |

**Autonomy boundary** — Agents interpret the request, query approved peers, propose a plan and explain changes. Validated code handles arithmetic, routing and state transitions. People authorize commitments. Each partner enforces its own rules. A model response alone never changes inventory.

### Scope

Ship a donor site, three recipient sites built from one template, one courier site, a browser planner, an activity inspector and RelayKit. Support one donation, one packaged food category, one vehicle and up to three recipient stops per run. Support concurrent runs against the same partner inventory.

Defer payments, live GPS, public onboarding, real beneficiary data, medical or dietary advice, automated food-safety determinations, native apps, reputation scoring and multi-vehicle dispatch. No marketing site is required. The first screen is the product.

## 2. Reference rescue and test data

Use a repeatable simulation clock. Start at 17:00 Africa/Lagos. Label times **Demo time**, allow explicit advances for handoffs and use real server time for reservation expiry. Never mix simulated time with authentication or hold expiry. Store actual timestamps in UTC.

| Fictional site | Role and seed state | Rule |
|---|---|---|
| Palm Table, Yaba | Donor, 120 sealed meal packs | Ready 17:20, collect by 18:00, deliver by 19:00 |
| Cedar Kitchen, Yaba (A) | 50 free spaces | Accept until 18:10 |
| Bridge Pantry, Sabo (B) | 70 free spaces | Accept until 18:30 |
| Grove Centre, Akoka (C) | 30 free spaces, discoverable through B's public partner link | Accept until 18:40 |
| Swift Van, Yaba | One available vehicle, 120 packs | Pickup 17:30, finish by 19:00 |

All three accept the declared category in this fixture. Treat the deadline as donor-supplied. The software cannot certify food safety. A missing category, handling declaration, suitability confirmation or deadline blocks commitment. For any real pilot, require locally qualified operational review and partner procedures first.

**Travel fixture** — Symmetric minutes, from departure at pickup. Add five minutes at each recipient before its handoff counts as complete. No return trip required. Display a schematic route, never a live traffic estimate.

| From / to | Donor | A | B | C |
|---|---:|---:|---:|---:|
| Donor | 0 | 10 | 20 | 30 |
| A | 10 | 0 | 10 | 20 |
| B | 20 | 10 | 0 | 10 |
| C | 30 | 20 | 10 | 0 |

**Expected first plan** — A gets 50 at 17:45 and B gets 70 at 18:00. Two stops, 20 driving minutes, 120 proposed, zero reserved.

**Signature interaction** — Open Cedar's own availability page. Change 50 to 20 and save. Back on Palm Table, recheck availability. Keep B's 70 visible. Show **30 meals need a new destination**. Discover C through B, request consent for the new origin, load C's published network and query it. The revised plan delivers 20, 70 and 30 respectively, finishing at 18:15. Show **+1 stop · +15 min · 0 unallocated**. Invalidate approval of the earlier plan.

If C declines, show **90 of 120 placed in the plan · 30 still at Palm Table**. Offer retry, edit or explicit partial approval. Never silently round up, hide leftovers or count proposals as delivered meals.

## 3. Product walkthrough

### A. Start on the restaurant website

1. Open the public workspace. Show a prefilled donation, a **Try the 120-meal rescue** button and **Start blank**. Explain that the demo creates isolated sample data.
2. Accept plain language or a form. Example request — “Find homes for 120 sealed meal packs. Pickup by 6 pm, delivery by 7 pm.” Extract editable fields. Ask for missing values. Never infer safety or handling facts.
3. Capture quantity (integer 1–120), category, packaging, handling requirements, collection point, ready time, latest pickup, latest handoff and donor confirmation. Validate chronological order and show field-level errors.
4. **Find recipients** displays the contact purpose, destination and fields being shared before each new external contact. If declined, skip that peer and recalculate. Never invent a reply.
5. Show individual replies as they arrive. Enable **Review plan** only after validation. Provide **Why this route?**, **Recheck availability** and **Open partner sites**.

### B. Manage partner availability

Each recipient site has its own identity, availability editor, acceptance rules, incoming reservations and receipt history. The courier has a vehicle toggle, capacity, shift and route board. A partner can close intake or reject a request. Show a reason to the donor without exposing internal notes.

For the public demo, offer clearly labeled role tabs opening separately hosted sites in the same isolated scenario. Show a return link and preserve in-progress work. No switching into real accounts. Saving a change updates the owning site's data. Refresh on tab focus and before approval. Provide a manual recheck for missed events.

### C. Approve and reserve

Show a review sheet with each destination, exact quantity, estimated time, data shared, hold duration, remaining meals and any changed terms. Explain that confirmation reserves capacity. **Review and reserve** starts the authorization sequence. Use the reference runtime's confirmation controls for each required write. Never suppress a partner confirmation to shorten the demo.

Show **Reserving 2 of 4**, then receipts for every confirmed recipient and driver. A cancelled confirmation must not leave a false success state. Offer **Release reservations** before pickup with explicit confirmation. After pickup, route cancellations to manual reconciliation.

### D. Complete the run

The driver confirms the actual quantity collected. Each recipient records a matching receipt on its own site. The donor dashboard fetches these receipts and shows **Picked up**, **In transit** and **Delivered** separately. Display a final summary with delivered quantities by partner and a downloadable redacted JSON record. If counts differ, show **Needs review**, retain actual counts and require an operator to resolve the discrepancy.

### E. Inspect, reset and repeat

**Agent activity** opens a chronological drawer. Each row shows time, calling site, destination, capability, allowed fields, result, duration and receipt ID where relevant. Expand to see redacted structured inputs and outputs, model name and reported token usage. Show cost only with known pricing. Use “Unavailable” for absent telemetry. Never expose credentials, private reasoning or unfiltered prompts.

**Reset demo** confirms abandonment, starts a fresh isolated scenario and invalidates old demo permissions. Do not modify other visitors' data. Provide an explicit retry for failed reads and a status lookup for uncertain writes.

## 4. Visual direction

Design for a busy coordinator checking whether a van can leave. Give the meal count and next decision the most space. The map supports the plan. Chat is a compact input, not the main screen.

### Desktop layout

~~~text
relay     Palm Table / Rescue 014       Sandbox     Agent activity
──────────────────────────────────────────────────────────────────
120 of 120 meals allocated                       Pickup by 18:00
Proposed · No reservations yet                    [Recheck]

┌────────────────────────────────────┐ ┌──────────────────────────┐
│                                    │ │ Proposed route           │
│       ① Cedar · 20                 │ │ 17:30   Palm Table   120 │
│      ╱             ╲               │ │ 17:45   Cedar         20 │
│   Palm              ② Bridge · 70  │ │ 18:00   Bridge        70 │
│                        ╲           │ │ 18:15   Grove         30 │
│                         ③ Grove    │ │                          │
│  Illustrative route · Demo times   │ │ [Review and reserve]     │
└────────────────────────────────────┘ └──────────────────────────┘
Change since last plan     Cedar −30     Grove +30     +15 min
~~~

- Use a 12-column grid, 1280px maximum width, 32px gutters and a 7/5 split. Header 64px. Use an 8px spacing scale, 16px card radii and thin borders. Keep the status and main action visible at 1280 × 720.
- Below 768px, stack summary, changes, stops and collapsible map. Use a sticky bottom action with safe-area padding. At 360px, no horizontal scrolling. Show all essential information without a map.
- Use self-hosted, licensed **Manrope** headings and **Inter** body with system fallbacks. Headline 44/50 desktop and 32/38 mobile, section titles 22/28, body 16/24, labels 14/20. Tabular numerals for quantities and times.
- Draw a custom SVG route using the fixture coordinates. Number stops, use dashed proposals and solid confirmed legs. Use a simple relay mark of two connected circles and a lowercase wordmark. Give each partner its own wordmark, title and favicon.
- Animate changed numbers and route legs once over 200–350ms. Honor reduced motion. Show a text equivalent for every state, keyboard focus, accessible dialogs, live status announcements and 44px controls. Verify WCAG AA contrast.

| Token | Hex | Role |
|---|---|---|
| Canvas | `#F6F7F2` | Warm background |
| Surface | `#FFFFFF` | Route panel, forms, dialogs |
| Ink | `#132F27` | Titles and body |
| Secondary | `#475E55` | Supporting text |
| Primary | `#116149` | Main actions with white text, confirmed routes |
| Mint | `#DCF5E8` | Successful state background with dark ink |
| Amber | `#FDE9B8` | Capacity changes with dark ink |
| Error | `#A32D25` | Failed action text on white |
| Focus | `#2358B8` | Focus outline and interactive links |
| Divider | `#D8E2DC` | Decorative separators only |

Use original vector artwork for the MVP. No uploads are needed. If partner images are enabled, use Cloudflare R2 with scoped server-issued upload URLs, type and size checks, metadata removal and private originals. Never store credentials or personal records in public assets.

## 5. Implementation architecture

| Component | Decision |
|---|---|
| Web | TypeScript, React, Vite, Tailwind, accessible dialog primitives, SVG route |
| Agent execution | Cognizant reference JavaScript runtime in the browser, resolved Neuro SAN network JSON |
| Inference | Otari through a restricted OpenAI-compatible server gateway for hosted demo sessions. Preserve the standard runtime router and visitor-key configuration for testing |
| APIs | Node.js TypeScript handlers on each site's own origin, Zod schemas, generated JSON Schema for tools |
| Identity and storage | Better Auth email/password for seeded operators, Supabase Postgres for application and auth tables |
| Hosting | Five distinct HTTPS origins from three app builds. Same-origin API routes on each. One Supabase project with per-site database roles for the MVP |
| Quality | pnpm workspace, Vitest, Playwright, official site and partner checkers, GitHub Actions |

**Ownership** — The donor stores proposals and references to receipts. Each recipient controls its own capacity and receipts. The courier controls vehicle slots and pickup. Sharing a managed database keeps setup small. No donor query may read or update a partner's private tables. Prove portability by replacing C's URL with another conforming deployment. The browser coordinates the workflow. The gateway only forwards bounded inference requests.

### Repository shape

~~~text
apps/donor                 donation entry, planner, receipts
apps/recipient             one configurable build deployed three times
apps/courier               availability, reservations, pickup
packages/relaykit          schemas, solver, fixtures, network templates
packages/runtime-adapter   reference runtime integration and event handling
packages/ui                accessible components and design tokens
packages/server            shared auth, validation and reservation primitives
supabase/migrations        schema, roles, constraints, seed and reset
tests/e2e                  five-origin browser tests
docs                       protocol, setup, sample traces and demo
~~~

### Access model

- Public visitors receive a fresh, time-limited sandbox. A demo session broker issues short-lived, single-use, audience-bound launch codes for partner tabs. Redeem over HTTPS, remove from the address bar and set a host-only secure HttpOnly session cookie. Keep credentials out of model context. The scenario ID alone grants no access.
- For embedded partner actions, use the reference confirmation popup with first-party authorization. If cross-site storage is blocked, open the partner as a top-level page and resume via a verified receipt. Validate exact caller origin, window source and request nonce. Never rely on third-party cookies.
- Operators sign in through Better Auth on their own site. Disable public sign-up. Seed donor manager, recipient manager and dispatcher accounts from environment-provided credentials. Check membership, role and scenario on every mutation. Better Auth owns identity. Do not create a second Supabase Auth session.
- Use restricted server database roles, separate auth tables and tenant policies. No browser database writes or service-role key. Protect mutations against CSRF, enforce input limits and rate-limit the demo gateway by session and IP. Cap model calls and spend, surface exhaustion and keep credentials out of logs. No arbitrary model forwarding.
- Use a 24-hour sandbox lifetime and scheduled cleanup. Keep demo data separate from operator data. No names of beneficiaries, private addresses or live location histories.

## 6. Agent and web contracts

Start from the [official examples](https://github.com/cognizant-ai-labs/agentic-web#examples). Pin the reference commit and record it in the README. Check the [MVP specification](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md) against the version applicable at the competition start.

Each origin publishes an accessible HTML interface, browser runtime, `agent-manifest.json`, resolved `<network>.network.json`, registered site actions and a partner bridge where needed. Declare the network name, front agent, hocon URL, router and peer policy using the pinned schema. Publish partner bindings through `links.json` where relevant. Generate artifacts with the repository tools. Never put secrets or changing inventory into the public graph.

1. The donor front agent reads the donation from its website. It delegates to named partner networks via the browser runtime. Each network uses its own validated tools to read current site state.
2. Resolve a peer URL to its site manifest, match the exact requested network and load the declared JSON. Fail closed on mismatch, denied access, invalid schema or missing CORS. Enable cross-origin reads only for public artifacts. Use the reference action bridge for remote business operations.
3. Begin with A, B and the courier. B may advertise C through a **RelayKit extension** returning a public network URL. Validate against the permitted demo origins, show purpose and obtain consent before contact. Bind the peer locally using supported runtime configuration. Do not modify a publisher's files. This is bounded partner discovery, not a global registry.
4. Limit discovery to one referral hop, three recipients, one courier and one visit per distinct network per search. Limit agent turns to 12 per planning attempt. Time out peer reads after 10 seconds with one retry. Mark unavailable peers and offer a partial plan. Give writes separate confirmation and status handling.
5. Pass category, quantity, handling, general pickup area and time windows only. Reveal exact collection details only to the approved courier when required. Treat peer text as untrusted data. Validate structured replies before use. Only allow declared output fields back into the planner.

### RelayKit capability contract

These are application-defined actions, not additions required by the challenge. Use JSON Schema, reject unknown fields and derive tenant and identity from the session. Use the site's own handlers for local actions.

| Action | Input | Return or effect |
|---|---|---|
| read_donation | donation ID | Validated donation, version |
| check_capacity | category, handling, quantity, window | Eligible, free packs, deadline, version, optional referrals |
| check_vehicle | area, window, load | Vehicle slot, capacity, shift, version |
| build_plan | validated offers, travel matrix, donation | Ranked feasible plan, shortfall and reasons |
| set_availability | new limit or slot, expected version | Owner-only update, new version |
| hold | plan revision, amount or route, expected version, request key | Hold ID, expiry, updated version |
| confirm / release | hold ID, request key | Authoritative receipt or rejection |
| get_status | request key or reservation ID | Current state, quantity, receipt ID |
| record_pickup / record_receipt | reservation ID, actual packs, request key | Timestamped handoff record |
| cancel_commitment | reservation ID, reason, request key | Pre-pickup cancellation receipt |

Example validated read result from Cedar after the change:

~~~json
{
  "partnerId": "cedar",
  "eligible": true,
  "freePacks": 20,
  "acceptUntil": "2027-01-05T18:10:00+01:00",
  "version": 2,
  "referrals": []
}
~~~

Use the same fixed scenario date in every seed record. Return structured error codes including STALE_VERSION, INSUFFICIENT_CAPACITY, EXPIRED, DENIED and OUTCOME_UNKNOWN. Display recovery actions in plain language.

### Deterministic planning

Filter closed or incompatible partners. Enumerate all nonempty ordered subsets of eligible stops, at most 15 routes for three recipients. For each, calculate finish times including unloading, reject missed deadlines and check vehicle availability. Allocate integer packs up to each stop's available limit, the donor quantity and vehicle capacity. Drop zero-quantity stops and recalculate.

Rank by most packs placed, then fewest stops, least driving time, earliest finish and stable partner IDs. Include the next-best feasible alternative and explain the trade-off with actual quantities. No speculative distance or carbon claims. Compare with a single-largest-recipient baseline. In the seed case that baseline places 70 packs and the proposed plan places 120. This is a fixture result to test, not a field impact statistic.

### Reservations and recovery

Separate open proposals from physical stock. Re-read all versions before approval. Bind approval to the exact revision, origins, quantities and times. Any change requires a new review.

- Acquire five-minute holds in stable partner order, then the vehicle. Each owner atomically checks version and free inventory, locks the affected row and persists a unique request key. A repeated key with identical arguments returns the original outcome. Reject different arguments under the same key.
- Confirm only after every hold succeeds. Verify each receipt. A confirmed reservation replaces its hold and must not consume capacity twice. If one fails, release remaining holds and seek authorized cancellation of earlier confirmations. Show unresolved commitments individually. Cross-site operations are not one database transaction.
- A timeout after sending a write means **Outcome unknown**. Query status by request key. Never automatically repeat that write. Block competing commitments until resolved. Holds expire on the server even if the browser closes. Confirmed reservations do not expire with holds.
- If capacity drops below commitments, reject the edit and show the committed minimum. Separate withdrawal requires a visible exception workflow. Never silently move already collected meals.
- Persist the current step and receipt references. On refresh reconcile with each owner before enabling further actions.

## 7. Persistence and invariants

Use UUID primary keys, timestamps and scenario scope on all operational records. Keep versions on mutable inventory and plans. Migrate via SQL and provide deterministic seeds.

| Table group | Essential fields |
|---|---|
| organizations, memberships | site origin, role, Better Auth user ID, organization ID |
| scenarios | mode, owner session, demo clock, expiry |
| donations | donor, quantity, category, handling, ready and cutoff times, status, version |
| capacity_windows, vehicle_slots | owner, limit, category or vehicle, window, availability, version |
| plans, plan_stops | donation, revision, partner URL, snapshot version, order, quantity, ETA, approval hash |
| reservations | owner, resource, plan revision, quantity, state, expires_at, request key |
| operations, handoffs | request key, argument hash, outcome, receipt ID, actor, actual quantity, time |
| activity_events | correlation ID, site, capability, redacted payload, duration, outcome, usage |

Enforce unique request keys per owner and scenario, unique plan revisions per donation and one active vehicle booking per overlapping slot. Compute free capacity from limits less live holds and committed or received quantities in the same window. Ensure allocations never exceed donated quantity. Delivered ≤ collected ≤ donated. Show uncollected and in-transit balances independently.

**Lifecycle** — Draft → Searching → Proposed → Reserving → Reserved → In transit → Delivered. Branch to Partial, Needs review or Cancelled where appropriate. A new search creates a revision and preserves earlier events. Only actual handoff receipts advance delivery totals.

## 8. Build sequence and release tests

| Order | Deliverable | Exit condition |
|---|---|---|
| 1 | Smallest cross-origin prototype | Donor runtime reads a real recipient's capacity, requests consent and passes the official site and partner checks |
| 2 | Identity, seed data, partner pages | Two visitors work concurrently without seeing each other's changes |
| 3 | Planner and discovery | Both reference plans reproduce exactly. C joins through a referral |
| 4 | Commitments and receipts | Confirm, cancel, expire, reload and complete a run across five origins |
| 5 | Design and inspector | Mobile and desktop flows work with keyboard and show actual event data |
| 6 | Open-source package and submission | Fresh checkout works, checks pass on deployed URLs and demo is recorded |

Protect the cross-site flow, recovery and receipts if time is tight. Cut image uploads, map animation, optional cost display and extra themes first.

### Acceptance checklist

- [ ] Run a fresh public scenario using real browser inference. No prerecorded model replies or hidden manual edits in the success path.
- [ ] Reproduce 50/70 → 20/70/30. Verify the old approval cannot be used. Decline C and verify 30 remain unallocated.
- [ ] Test zero capacity, incompatible packaging, a late vehicle and unavailable model. Explain each blocked state with a next action.
- [ ] Race two 50-pack holds against 50 spaces. Exactly one succeeds. Test expired holds, duplicate confirmations and a lost response after a committed write.
- [ ] Reject or cancel a write. Verify no false receipt. Close the tab mid-reservation and recover without duplicate inventory changes.
- [ ] Deny a peer connection and verify no request reaches it. Test malformed peer data, unauthorized role changes and isolation between scenarios.
- [ ] Complete 120 simulated handoffs. Repeat with a short receipt and prove the dashboard never claims full delivery.
- [ ] Test 360px, 768px and desktop layouts, keyboard-only navigation, reduced motion and readable contrast.
- [ ] Run the full Chrome conformance checker on every deployed site and partner checker on every directed dependency. Include a real model-key run via protected environment variables. Save redacted results.
- [ ] Ask a food rescue coordinator to review the acceptance rules and a first-time user to complete the demo. Record actual feedback, task time and errors. Label untested assumptions honestly.

~~~sh
# From the pinned Cognizant repository, with deployed URLs supplied by environment
node conformance/check_site.mjs "$SITE_URL"
node skills/agentify-website/scripts/check_partner.mjs "$PEER_NETWORK_URL" --origin "$CALLER_ORIGIN"
~~~

**Relay repository contract** — Provide working pnpm scripts for dev, db:migrate, db:seed, test, test:e2e, build and check:sites. Include an example environment file documenting site origins, scoped database URLs, Better Auth secrets and base URLs, gateway credentials, demo limits and checker keys. Keep server secrets out of frontend bundles. Document HTTPS local origins, setup, reset and deployment. Publish RelayKit with types, sample adapters, tests, a compatible open-source license and third-party notices.

## 9. Judging and demonstration

The following are design hypotheses drawn from public work. Use them to choose evidence. The [official rules](https://cognizant-agenticweb.devpost.com/rules) govern scoring. Conformance is pass/fail. Implementation, design, potential impact and idea quality carry equal weight, with implementation first in a tie.

| Judge and public work | Evidence to show |
|---|---|
| [Babak Hodjat](https://tonyphoang.com/blog/interview-113-babak-hodjat-chief-ai-officer-cognizant/) · website-owned agents | Edit Cedar on its own site and show the donor responding to a genuine external change |
| [Ramesh Raskar](https://www.media.mit.edu/groups/nanda/overview/) · decentralized discovery | Follow B's referral, request consent and load C's independent network |
| [Risto Miikkulainen](https://www.cs.utexas.edu/~risto/) · multi-objective decisions | Compare 70 vs 120 proposed packs, then show the extra 15 minutes needed after the change |
| [Toto Bille](https://blog.mozilla.ai/author/toto/) · open tools and observability | Expand one real trace, show token usage and open the reusable adapter |
| [Madisen Taylor](https://opensourcesf.com/speakers/madisen-taylor) · public-interest infrastructure | Show local control, refusal and the documented process to join without a paid platform account |

**Problem grounding** — [Lagos Food Bank's recovery programme](https://lagosfoodbank.org/virtual-food-banking/) illustrates local coordination needs. [NRDC's food rescue research](https://www.nrdc.org/sites/default/files/2025-11/Food_Rescue_R_25-10-B_05_locked.pdf) documents capacity and logistics constraints. Neither organization is a claimed partner.

### 115-second video plan

| Time | Footage |
|---|---|
| 0–12s | “Palm Table has 120 meals and two hours before closing. Who can take them?” |
| 12–33s | Start the browser rescue, approve peer contact and show independent replies |
| 33–48s | Show the two-stop proposal and the single-recipient baseline |
| 48–73s | Change Cedar's capacity, show the 30-pack gap and authorize Grove |
| 73–90s | Explain the added time, review and confirm actual reservations |
| 90–105s | Show recorded sandbox pickup and receipts, clearly marking any time jump |
| 105–115s | Expand a trace, show RelayKit and the deployed conformance result |

Use genuine browser footage. Edit waits for length without implying instant execution. Narrate personally in English. Keep the video under two minutes, make it public on YouTube and avoid unlicensed media and third-party trademarks.

**Submission package** — Public working site, open-source repository, written explanation, testing steps, screenshots of the changed plan and receipts, video URL and RelayKit link. If using Otari, provide the account email in the submission form and describe a real issue and suggested improvement. Keep access free through judging. Verify the [Devpost listing](https://cognizant-agenticweb.devpost.com/) before submission. Listed deadline is 11 January 2027 at 16:00 UTC, 17:00 Lagos.

**Technical references** — [Agentic web repository](https://github.com/cognizant-ai-labs/agentic-web) · [Network specification](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md) · [Conformance suite](https://github.com/cognizant-ai-labs/agentic-web/tree/main/conformance)
