#!/bin/bash
set -eu
umask 077
mkdir -p work
if [ ! -e work/operator-password ]; then openssl rand -hex 16 > work/operator-password; fi
export OPERATOR_PASSWORD=$(cat work/operator-password)
if [ -f work/pg/PG_VERSION ]; then
  bin=$(echo work/tools/node_modules/@embedded-postgres/darwin-arm64/native/bin)
  if ! "$bin/pg_ctl" -D work/pg status >/dev/null; then
    "$bin/pg_ctl" -D work/pg -l "$PWD/work/postgres.log" -o "-k $PWD/work/pg -p 56347 -h ''" start
  fi
  export DATABASE_URL="postgresql://$USER@localhost:56347/relay?host=$PWD/work/pg"
fi
if [ -z "${OTARI_API_KEY:-}" ] && ! curl -fsS http://127.0.0.1:18765/health >/dev/null 2>&1; then
  if [ -f work/qwen.gguf ] && command -v llama-server >/dev/null; then
    npm run model >work/model.log 2>&1 &
    for i in {1..30}; do
      if curl -fsS http://127.0.0.1:18765/health >/dev/null 2>&1; then break; fi
      sleep 1
    done
  else
    echo "Model unavailable. See README for local inference setup."
  fi
fi
npm run build > work/build.log 2>&1 || { tail -40 work/build.log; exit 1; }
exec node --experimental-strip-types server.ts
