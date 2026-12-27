#!/bin/bash
set -eu
ref=work/reference
if [ ! -d "$ref" ]; then
  git clone https://github.com/cognizant-ai-labs/agentic-web.git "$ref"
  git -C "$ref" checkout a5efcf59148eebb7f37a97874532f9f6d03637df
fi
base=${PORT:-4173}
for i in {0..4}; do
  node "$ref/conformance/check_site.mjs" "http://localhost:$((base+i))/" --local-site >"work/check$i.log" 2>&1 &
  jobsList+=("$!")
done
for j in "${jobsList[@]}";do wait "$j" || true;done
grep 'Result:' work/check[0-4].log
for i in {0..4};do grep -q 'Result: PASS' "work/check$i.log" || exit 1;done
peers=(palm cedar bridge grove swift)
for i in {1..4}; do
 node "$ref/skills/agentify-website/scripts/check_partner.mjs" "http://localhost:$((base+i))/${peers[i]}" --origin "http://localhost:$base"
done
