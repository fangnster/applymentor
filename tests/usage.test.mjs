import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { onRequest } from "../analytics/functions/v1/usage.js";

const main = "https://fangnster.github.io";
const backup = "https://applymentor-web.pages.dev";
function setup() {
  const db = new DatabaseSync(":memory:");
  db.exec(
    readFileSync(new URL("../analytics/schema.sql", import.meta.url), "utf8"),
  );
  const env = {
    USAGE: {
      prepare(sql) {
        return {
          bind(...xs) {
            return {
              run() {
                const statement = db.prepare(sql);
                const result = statement.run(
                  Object.fromEntries(xs.map((v, i) => ["?" + (i + 1), v])),
                );
                return { meta: { changes: result.changes } };
              },
            };
          },
        };
      },
    },
  };
  async function call(data, origin = main, headers = {}, suffix = "") {
    const body = JSON.stringify(data);
    return onRequest({
      env,
      request: new Request(backup + "/v1/usage" + suffix, {
        method: "POST",
        headers: {
          Origin: origin,
          "Content-Length": String(body.length),
          ...headers,
        },
        body,
      }),
    });
  }
  return { call, db, env };
}
test("traffic only accepts fixed categories on the two published origins", async () => {
  const { call, db, env } = setup();
  const row = ["live", "home", "open", "github", "first"];
  for (const data of [
    { email: "no" },
    [...row, "extra"],
    [...row.slice(0, 3), "client secret", "first"],
    ["live", "home", "save"],
    ["qa", "recruit", "result", "daily"],
    ["qa", "seeker", "save", "daily"],
    ["qa", "recruit", "search", "unknown"],
    ["live", "test", "open"],
    ["qa", "seeker", "résumé"],
    ["qa", "seeker", "result", "github", "first"],
    ["live", "home", "open", "github", "xyz"],
    ["live", "home", "open", {}, 1],
  ])
    assert.equal((await call(data)).status, 400);
  for (const origin of [
    "",
    "null",
    main + ".other.net",
    "https://localhost",
    "http://applymentor-web.pages.dev",
  ])
    assert.equal((await call(row, origin)).status, 403);
  for (const h of [
    { DNT: "1" },
    { "Sec-GPC": "1" },
    { "Content-Length": "240" },
    { "Content-Type": "application/json" },
  ])
    assert.ok((await call(row, main, h)).status >= 400);
  assert.equal((await call(row, main, {}, "?name=private")).status, 403);
  assert.equal(
    (
      await onRequest({
        env,
        request: new Request(backup + "/v1/usage", {
          headers: { Origin: main },
        }),
      })
    ).status,
    405,
  );
  assert.equal(db.prepare("SELECT count(*) AS n FROM traffic").get().n, 0);
});
test("isolates QA, increments atomically, expires old days and caps writes", async () => {
  const { call, db } = setup();
  db.exec(
    "INSERT INTO traffic VALUES ('2002-01-01','live','main','home','open',2)",
  );
  for (const site of [main, backup]) {
    const response = await call(
      ["live", "home", "open", "class", "first"],
      site,
    );
    assert.equal(response.status, 204);
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), site);
    for (const action of [
      "open",
      "search",
      "result",
      "save",
      "open",
      "star",
      "support",
    ])
      assert.equal((await call(["live", "seeker", action], site)).status, 204);
    assert.equal(
      (await call(["qa", "recruit", "open", "phd", "d7"], site)).status,
      204,
    );
  }
  assert.equal(db.prepare("SELECT count(*) AS n FROM daily").get().n, 2);
  for (const d of db.prepare("SELECT * FROM daily").all()) {
    assert.equal(d.seekers, 2);
    assert.equal(d.recruiters, 0);
    assert.equal(d.browsers, 1);
    assert.equal(d.first_seen, 1);
    assert.equal(d.day7_returns, 0);
    assert.equal(d.nonempty, 1);
    assert.equal(d.saves, 1);
  }
  assert.equal(
    db.prepare("SELECT sum(n) AS n FROM traffic WHERE metric='src_class'").get()
      .n,
    2,
  );
  db.exec("UPDATE traffic SET n=20000 WHERE mode='live'");
  assert.equal((await call(["live", "home", "open"])).status, 429);
  assert.equal((await call(["qa", "home", "open"])).status, 204);
});

test("recruiter first actions count both an action and a browser", async () => {
  const { call, db } = setup();
  for (const action of ["search", "save"]) {
    for (const extra of [["daily"], []]) {
      assert.equal(
        (await call(["qa", "recruit", action, ...extra], backup)).status,
        204,
      );
    }
    const total = (metric) =>
      db
        .prepare(
          "SELECT n FROM traffic WHERE mode='qa' AND area='recruit' AND site='backup' AND metric=?",
        )
        .get(metric).n;
    assert.equal(total(action), 2);
    assert.equal(total(action + "_browser"), 1);
  }
});
