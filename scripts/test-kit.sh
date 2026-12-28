#!/bin/bash
set -eu
tmp=$(mktemp -d)
export npm_config_cache="$tmp/cache"
trap 'rm -rf "$tmp"' EXIT
npm pack ./packages/relaykit --pack-destination "$tmp" --silent
cp packages/relaykit/examples/sixth-site.mjs "$tmp/"
cd "$tmp"
printf '{"private":true,"type":"module"}\n' > package.json
npm install --offline --no-fund --no-audit --ignore-scripts ./relay-demo-relaykit-*.tgz
node sixth-site.mjs
