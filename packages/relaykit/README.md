# RelayKit

A dependency-free TypeScript and JavaScript route planner for small food rescue networks. Give it a donation, a snapshot of verified offers and a travel-time function. It returns ranked routes, including partial plans when a full delivery is impossible. It runs in a browser or Node without an API key.

## Install from source

From the repository root with Node 22 and npm, run the following commands. The package is distributed through this repository.

```sh
npm ci
npm --prefix packages/relaykit run example
npm pack ./packages/relaykit
```

In a separate ESM project, run `npm install /path/to/relay-demo-relaykit-0.2.0.tgz`. The archive includes compiled ES modules, declarations, the example and the Apache-2.0 license. No npm registry publication is required.

## Plan a pickup

```js
import { routes, seed, clock } from "@relay-demo/relaykit";

const snapshot = [
  { id: 1, free: 50, until: 1090, version: 1 },
  { id: 2, free: 70, until: 1110, version: 1 },
  { id: 4, free: 120, until: 1140, version: 1 }
];
const [best] = routes(seed, snapshot);
if (best) console.log(best.total, clock(best.finish)); // 120 18:00
```

### Contract

`routes(donation, offers, network = demoNetwork)` returns an array of routes. All times use whole minutes on one local day. Quantities use the same unit throughout. Invalid negative or fractional inputs, repeated IDs and missing travel times on explored legs throw a RangeError.

- **Donation** carries qty, ready, pickup (latest pickup), deadline, category and handling. The caller filters for compatible food and handling before planning.
- **Offer** carries id, free, until and version. Site 0 is the donor. One offer represents the courier's carrying capacity. The others describe recipient intake capacity. A referral is a lead only. Get consent and a fresh offer before adding it.
- **Network** sets courier ID, pickupAt, handoff duration per stop and drive(from, to) in minutes. The bundled example uses courier 4, pickup at 17:30 and five-minute handoffs. Supply travel times between the donor and recipients and between recipients. They can be asymmetric.
- **Route** contains total, minutes of driving, finish and ordered stops. Each stop gives id, quantity n, handoff completion time and offer version v. Recheck versions and obtain approval before committing. Reservations, expiry and receipts belong to the application.

An empty result means no feasible stop. Compare the best total with the requested quantity before claiming full coverage. The planner enumerates stop orders, loads each stop up to remaining capacity and ranks by quantity served, then stops, drive time, finish and ID sequence. It supports one vehicle and up to seven recipients per call. Exhaustive search grows factorially. It does not handle multiple vehicles, traffic prediction, minimum batch sizes or food safety decisions.

## Add a sixth site

Run [the executable example](examples/sixth-site.mjs) with the command above. With Grove unavailable, Cedar and Bridge take 90 meals. A fourth kitchen, site 5, offers 30. The new travel function fills in the additional legs and the resulting plan serves all 120 by 18:13.

To connect a real website, publish its manifest, browser runtime and read action, authorize the origin, ask before contact and validate the returned offer. Add the travel legs and recheck inventory before requesting a hold. Test a stale offer and an unavailable courier. The example exercises the planning layer only. Relay’s hosted demo explicitly lists five sites in the server, shared site catalog, map and peer permissions. Adding a sixth live origin requires extending those lists, the reservation validation, partner actions and the deployment configuration.

Run `npm test` at the repository root for route and inventory tests. Run `npm run test:kit` to verify installation in an isolated consumer.
