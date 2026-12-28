# Relay | Autonomous Food Rescue Network

## Elevator pitch

When a kitchen loses space for 30 meals, five browser-based websites help a coordinator find a new recipient, approve a revised route and verify every delivery.

## Inspiration

Imagine a restaurant in Lagos with 120 sealed meals ready for pickup. Two kitchens have agreed to take them. Then one kitchen loses storage space. Who can take the remaining 30, how late will the van arrive, and who needs to approve the change?

That moment is the reason we built Relay. We wanted to see whether a coordinator could answer those questions while each partner kept its own website and updated its own capacity.

## What it does

Palm Table asks permission to check Cedar Kitchen, Bridge Pantry and Swift Van. The map shows those requests as they happen. The kitchens can take 50 and 70 meals. One van can carry all 120.

Change Cedar’s capacity to 20 on its own site. When Palm Table checks again, the plan comes up 30 short. Bridge suggests Grove Centre. The coordinator chooses whether to contact it. With approval, Grove offers the missing 30 spaces. **The last handoff moves from 18:00 to 18:15, still inside the 19:00 deadline.**

Open Agent activity to see what changed and how long each reply took. Review the exact quantities before reserving them. The courier records pickup, then each recipient confirms its count. The dashboard only counts meals as delivered once the receipts arrive.

## How we built it

Each of the five origins publishes an agent manifest, a network description and site actions. Palm Table loads the Open Agentic Web runtime in the browser, resolves approved partners and calls their agents. Each partner reads its own current offer through the action bridge. OpenRouter supplies model inference through a server-side gateway.

RelayKit checks feasible stop orders against vehicle capacity, intake windows, travel time and the delivery deadline. It ranks plans by meals placed, then stops and driving time. The coordinator approves commitments. A version check catches capacity changes before reservation.

This is a simulation with fictional organizations and illustrative travel times. The five sites share a backend and a Supabase database. Guest workspaces isolate each visitor’s test. The browser calls, capacity edits, holds and receipts run live.

## Challenges we ran into

A fluent response can describe capacity that has already changed. We use the structured site result for planning and check its version again before committing. If model inference fails, a successful direct site read is labeled separately. A failed check contributes no inventory.

A second challenge was making a new referral useful without silently expanding who receives the request. Grove stays outside the first search. Decline the referral and the shortfall remains visible.

## Accomplishments

One browser session can run a complete simulated rescue across five origins without registration. In the full scenario, seven agent replies lead to three recipient receipts. Reloading the donor site preserves the delivery count. Anyone can repeat the scenario and inspect the events.

We also released [RelayKit’s source and integration guide](https://github.com/Samuel-Oyedeji/Relay-project/tree/main/packages/relaykit) under Apache 2.0. Its runnable example adds a fourth kitchen to the planner and covers a 30-meal shortfall without any model, database or API keys.

## What we learned

The most useful number for a coordinator is often the difference between two plans. Showing “50 → 20” beside Cedar and “15 min later” beside the revised route makes the consequence of one edit easy to check.

## What's next

Test the workflow with food rescue coordinators, measure the time to recover from a cancellation, and pilot a partner hosted by a separate organization. Before real dispatch, add independent operator authorization, food-handling checks and verified travel estimates.

## Built with

TypeScript, React, Vite, SVG, Open Agentic Web, Cognizant nsdeploy browser runtime, OpenRouter, GPT-4.1 Mini, Node.js, Express, PostgreSQL, Supabase, Vercel, Playwright.

## Try it out

- [Start at Palm Table](https://palm.rellay.site/) · [Public manifest](https://palm.rellay.site/agent-manifest.json)
- [Source code](https://github.com/Samuel-Oyedeji/Relay-project) · [Sixth-site example](https://github.com/Samuel-Oyedeji/Relay-project/blob/main/packages/relaykit/examples/sixth-site.mjs)

## Testing instructions

1. Open Palm Table in a fresh Chrome profile. Keep all tabs in that profile. No account or API key is needed.
2. Choose **Find recipients → Allow and search**. Look for the 50/70 plan.
3. Open [Cedar Kitchen](https://cedar.rellay.site/), choose **Edit capacity**, enter 20 and save.
4. Return to Palm Table. Recheck, allow the search and choose **Check Grove Centre**. Open **Agent activity** to see the change and the 20/70/30 plan. Close the panel.
5. Select **Review and reserve → Confirm reservations**. Open [Swift Van](https://swift.rellay.site/) and record and confirm pickup.
6. Confirm receipt and delivery on [Cedar](https://cedar.rellay.site/), [Bridge](https://bridge.rellay.site/) and [Grove](https://grove.rellay.site/). Return to Palm Table and reload to verify 120 meals delivered. Use **Reset demo** to start over.
