import assert from "node:assert/strict";
import fs from "node:fs";
const url = (i) => "http://localhost:" + (Number(process.env.PORT || 4173) + i);
function client() {
  let cookie = "";
  return async (i, path, body = {}, expect = 200, from = i) => {
    const r = await fetch(url(i) + "/api/" + path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: url(from),
        Cookie: cookie,
      },
      body: JSON.stringify(body),
    });
    if (r.headers.getSetCookie().length)
      cookie = [cookie, ...r.headers.getSetCookie().map((s) => s.split(";")[0])]
        .filter(Boolean)
        .join("; ");
    const data = await r.json();
    assert.equal(
      r.status,
      expect,
      path + " " + (data.error || data.message || ""),
    );
    return data;
  };
}
const guest = client(),
  other = client();
await guest(0, "state");
await guest(1, "edit", { version: 1, limit: 20, open: true });
assert.equal((await guest(1, "state")).free, 20);
assert.equal((await other(1, "state")).free, 50);
await guest(1, "edit", { version: 1, limit: 0, open: true }, 409);
await guest(1, "handoff", { run: crypto.randomUUID(), n: 20 }, 409);
await guest(1, "hold", { run: crypto.randomUUID(), n: 20 }, 409, 0);
await guest(1, "edit", { version: 2, limit: 30, open: true }, 409, 0);
console.log(
  "PASS · guest isolation, stale write, unauthorized change, unmatched pickup, invalid reservation",
);
if (fs.existsSync("work/operator-password")) {
  const operator = client();
  await operator(0, "auth/sign-in/email", {
    email: "cedar@relay.test",
    password: fs.readFileSync("work/operator-password", "utf8").trim(),
  });
  assert.equal((await operator(1, "state")).role, 1);
  await operator(2, "edit", { version: 1, limit: 0, open: true }, 409);
  await operator(0, "auth/sign-out");
  console.log("PASS · Better Auth sign-in, site role enforcement, sign-out");
}
