import { campaign, campaigns } from "../analytics/channels.js";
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
      batch(statements) {
        db.exec("BEGIN");
        try {
          const out = statements.map((s) => s.all());
          db.exec("COMMIT");
          return out;
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
      },
      prepare(sql) {
        return {
          bind(...xs) {
            return {
              all() {
                const statement = db.prepare(sql);
                const results = statement.all(
                  Object.fromEntries(xs.map((v, i) => ["?" + (i + 1), v])),
                );
                return {
                  results,
                  meta: { changes: db.prepare("SELECT changes() n").get().n },
                };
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

test("community counters accept only exact catalogue IDs, keep roles apart and isolate QA", async () => {
  const { call, db } = setup();
  for (const data of [
    ["live", "seeker", "note_read"],
    ["qa", "home", "note_read", 2],
    ["qa", "seeker", "note_read", 1, 2],
    ["qa", "seeker", "note_read_4"],
    ["qa", "recruit", "forum_feedback", "changed"],
    ["qa", "seeker", "forum_feedback", 1],
    ["qa", "seeker", "forum_question", "daily"],
    ...[0, 101, 3.5, -1, "3", true, {}, ["1"], null, "private"].map((v) => [
      "live",
      "recruit",
      "note_copy",
      v,
    ]),
  ])
    assert.equal((await call(data)).status, 400);
  for (const role of ["seeker", "recruit"]) {
    for (const m of ["note_read", "note_copy", "note_plan", "note_source"])
      assert.equal((await call(["qa", role, m, 100])).status, 204);
    for (const m of ["forum_question", "forum_draft", "forum_feedback"])
      assert.equal((await call(["qa", role, m], backup)).status, 204);
  }
  const rows = db.prepare("SELECT * FROM traffic WHERE area!='site'").all();
  assert.equal(rows.length, 14);
  assert.ok(rows.every((r) => r.mode === "qa" && r.n === 1));
  assert.equal(rows.filter((r) => r.metric === "note_read_100").length, 2);
  assert.equal(db.prepare("SELECT count(*) n FROM daily").get().n, 0);
});
test("quota seeds from legacy counters and remains shared across sites and metrics", async () => {
  const { call, db } = setup();
  const day = new Date(Date.now() + 28800000).toISOString().slice(0, 10);
  db.prepare(
    "INSERT INTO traffic VALUES (?,'live','main','home','open',19992),(?,'live','backup','seeker','open',2)",
  ).run(day, day);
  assert.equal((await call(["live", "recruit", "note_read", 1])).status, 204);
  assert.equal(
    (await call(["live", "seeker", "open", "direct", "first"], backup)).status,
    204,
  );
  assert.equal(
    (await call(["live", "recruit", "search", "daily"])).status,
    429,
  );
  assert.equal(
    (await call(["live", "seeker", "forum_feedback"], backup)).status,
    204,
  );
  assert.equal((await call(["live", "seeker", "note_copy", 2])).status, 429);
  assert.equal(
    db.prepare("SELECT sum(n) n FROM traffic WHERE metric='_budget'").get().n,
    20000,
  );
  assert.equal(
    db.prepare("SELECT sum(n) n FROM traffic WHERE metric!='_budget'").get().n,
    20000,
  );
});

test("bounded batches combine writes and validate every row before spending budget", async () => {
  const { db, call } = setup();
  const a = ["live", "seeker", "search"];
  for (const batch of [
    [a, null],
    [a, ["qa", "seeker", "open"]],
    [a, ["live", "home", "result"]],
    Array(13).fill(a),
    [a, ["live", "seeker", "note_read", "private"]],
  ]) {
    assert.equal((await call(batch)).status, 400);
  }
  assert.equal(db.prepare("SELECT count(*) n FROM traffic").get().n, 0);
  assert.equal(
    (await call([a, a, ["live", "recruit", "save", "daily"]])).status,
    204,
  );
  assert.equal(
    db.prepare("SELECT n FROM traffic WHERE metric='search'").get().n,
    2,
  );
  assert.equal(
    db.prepare("SELECT n FROM traffic WHERE metric='_budget'").get().n,
    4,
  );
  assert.equal(db.prepare("SELECT changes() n").get().n, 4);
  db.exec("UPDATE traffic SET n=13998 WHERE metric='_budget'");
  const hint = async (site) =>
    (await call(a, site)).headers.get("X-Usage-Pressure");
  assert.equal(await hint(backup), null);
  assert.equal(await hint(backup), "busy");
  db.exec("UPDATE traffic SET n=16997 WHERE metric='_budget' AND site='main'");
  assert.equal(await hint(main), "high");
  db.exec("UPDATE traffic SET n=19997 WHERE metric='_budget' AND site='main'");
  assert.equal((await call([a, a])).status, 429);
  assert.equal((await call(a)).status, 204);
  assert.equal((await call(a)).status, 429);
});

test("fixed path increments coexist with old counters and reject invented paths atomically", async () => {
  const { call, db } = setup();
  const row = ["qa", "seeker", "result", "flow_other"];
  for (const bad of [
    ["qa", "home", "open", "flow_other"],
    ["qa", "home", "save", "flow_home"],
    ["qa", "seeker", "note_plan", 1, "flow_home"],
    ["qa", "seeker", "star", "flow_other"],
    [...row, "flow_home"],
    ["qa", "seeker", "search", "flow_private"],
    ["qa", "seeker", "save", "daily", "flow_home"],
    ["qa", "seeker", "search", ["flow_home"]],
  ])
    assert.equal((await call([row, bad])).status, 400);
  assert.equal(
    (
      await call([
        ["qa", "home", "open", "github", "first", "flow_home"],
        row,
        ["qa", "recruit", "save", "daily", "flow_other"],
        ["qa", "seeker", "save"],
      ])
    ).status,
    204,
  );
  const totals = Object.fromEntries(
    db
      .prepare("SELECT metric,n FROM traffic WHERE mode='qa'")
      .all()
      .map((r) => [r.metric, r.n]),
  );
  assert.equal(totals.flow_home_open, 1);
  assert.equal(totals.flow_other_result, 1);
  assert.equal(totals.flow_other_save, 1);
  assert.equal(totals.save_browser, 1);
  assert.equal(totals._budget, 11);
});

test("channel totals require a valid ordered step, match the opening source and never split notes", async () => {
  const { call, db } = setup();
  const opening = ["qa", "home", "open", "github", "first", "flow_home:github"];
  for (const bad of [
    [...opening.slice(0, -1), "flow_home:class"],
    ["qa", "home", "open", "flow_other:profile"],
    ["qa", "recruit", "star", "flow_home:linkedin"],
    ["qa", "seeker", "note_plan", 1, "flow_other:class"],
    ["qa", "seeker", "forum_draft", "flow_other:phd"],
    ...[
      "flow_home:",
      "flow_home:github:class",
      "flow_other:person@example.com",
      "flow_home:__proto__",
      "flow_other:https://github.com",
      "flow_home:GITHUB",
      ["flow_home:github"],
    ].map((s) => ["qa", "seeker", "search", s]),
  ])
    assert.equal((await call([opening, bad])).status, 400);
  assert.equal(db.prepare("SELECT count(*) n FROM traffic").get().n, 0);
  assert.equal(
    (
      await call([
        opening,
        ["qa", "recruit", "open", "flow_home:github"],
        ["qa", "recruit", "search", "daily", "flow_home:github"],
        ["qa", "recruit", "result", "flow_home:github"],
        ["qa", "recruit", "save", "daily", "flow_home:github"],
        ["qa", "seeker", "open", "flow_other:github"],
        ["qa", "seeker", "save"],
      ])
    ).status,
    204,
  );
  assert.equal(
    (
      await call(
        ["live", "seeker", "open", "class", "first", "flow_other:class"],
        backup,
      )
    ).status,
    204,
  );
  const read = (area, metric, mode = "qa") =>
    db
      .prepare(
        "SELECT sum(n) n FROM traffic WHERE area=? AND metric=? AND mode=?",
      )
      .get(area, metric, mode).n;
  assert.equal(read("site", "channel_github_visit"), 1);
  for (const s of ["open", "search", "result", "save"]) {
    assert.equal(read("recruit", "channel_github_" + s), 1);
    assert.equal(read("recruit", "flow_home_" + s), 1);
  }
  assert.equal(read("seeker", "channel_github_open"), 1);
  assert.equal(read("seeker", "channel_github_save"), null);
  assert.equal(read("site", "channel_class_visit", "live"), 1);
  assert.equal(read("seeker", "channel_class_open", "live"), 1);
  assert.equal(read("site", "_budget", "live"), 7);
});

test("publication channels use the same fixed labels on entry, failover and collection", async () => {
  const { call } = setup();
  const expected = [
    "devto",
    "juejin",
    "eleduck",
    "x",
    "2ai",
    "ai55",
    "atb",
    "linkedin",
    "profile",
    "github",
    "maimai",
    "reddit",
    "v2ex",
    "class",
    "phd",
  ];
  assert.deepEqual([...campaigns].sort(), expected.sort());
  for (const value of ["direct", "search", "other", "unknown", "phd&utf=1"])
    assert.equal(campaign(new URLSearchParams({ utm_source: value })), "");
  assert.equal(campaign(new URLSearchParams("utm_source=class&utm_source=phd")), "");
  for (const channel of expected) {
    assert.equal(campaign(new URLSearchParams({ utm_source: channel.toUpperCase() })), channel);
    assert.equal(
      (
        await call([
          "qa",
          "home",
          "open",
          channel,
          "first",
          "flow_home:" + channel,
        ])
      ).status,
      204,
    );
  }
});

test("lost acknowledgement, quota and retries credit each delivery once per site and mode", async () => {
  const { call, db } = setup();
  const day = Math.floor((Date.now() + 28800000) / 86400000);
  const id = crypto.randomUUID();
  const events = ["search", "result", "save"].map((m) => [
    "qa",
    "seeker",
    m,
    "flow_other:class",
  ]);
  const batch = [day, id, events];
  const counters = () =>
    db.prepare("SELECT * FROM traffic ORDER BY site,metric").all();
  for (const bad of [
    [day, "email", events],
    [day, id, []],
    [day, id, events, 2],
    [day, id, [...events, ["qa", "seeker", "save", "oops"]]],
  ]) {
    assert.equal((await call(bad)).status, 400);
  }
  assert.equal((await call([day - 2, id, events])).status, 410);
  assert.equal((await call([day + 1, id, events])).status, 410);
  assert.equal((await call(batch)).status, 204);
  const first = counters();
  assert.equal(first.find((r) => r.metric === "_budget").n, 9);
  assert.equal(first.find((r) => r.metric === "save").n, 1);
  assert.equal((await call(batch)).status, 204);
  assert.deepEqual(counters(), first);
  assert.equal((await call(batch, backup)).status, 204);
  assert.equal(
    (await call([day, id, [["live", "seeker", "open"]]])).status,
    204,
  );
  assert.equal(db.prepare("SELECT count(*) n FROM usage_receipts").get().n, 3);
  db.exec("UPDATE traffic SET n=1500 WHERE metric='_budget'");
  assert.equal((await call(batch)).status, 204);
  assert.equal((await call([day, crypto.randomUUID(), events])).status, 429);
  assert.equal(db.prepare("SELECT count(*) n FROM usage_receipts").get().n, 3);
});
test("a failed credit rolls back its receipt and a late retry keeps the original day", async () => {
  const { call, db } = setup();
  const day = Math.floor((Date.now() + 28800000) / 86400000);
  const row = [
    day - 1,
    crypto.randomUUID(),
    [["qa", "recruit", "save", "daily", "flow_other"]],
  ];
  db.exec(
    "CREATE TRIGGER fault BEFORE INSERT ON traffic BEGIN SELECT RAISE(ABORT,'QA'); END;",
  );
  assert.equal((await call(row)).status, 503);
  assert.equal(db.prepare("SELECT count(*) n FROM usage_receipts").get().n, 0);
  db.exec("DROP TRIGGER fault");
  assert.equal((await call(row)).status, 204);
  assert.equal((await call(row)).status, 204);
  assert.equal(
    db.prepare("SELECT n FROM traffic WHERE metric='save_browser'").get().n,
    1,
  );
  assert.equal(
    db.prepare("SELECT day FROM traffic LIMIT 1").get().day,
    new Date((day - 1) * 86400000).toISOString().slice(0, 10),
  );
  db.exec(
    "INSERT INTO usage_receipts VALUES ('2000-01-01','qa','main','test','test')",
  );
  assert.equal((await call(["live", "home", "open"])).status, 204);
  assert.equal(db.prepare("SELECT count(*) n FROM usage_receipts").get().n, 1);
});
