import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker, { weekOf, refresh } from "../feedback/worker.mjs";
function setup() {
  const sql = new DatabaseSync(":memory:");
  sql.exec(
    readFileSync(new URL("../feedback/schema.sql", import.meta.url), "utf8"),
  );
  const DB = {
    prepare(q) {
      return {
        args: [],
        bind(...args) {
          this.args = args;
          return this;
        },
        all() {
          return { results: sql.prepare(q).all(...this.args) };
        },
      };
    },
    batch(commands) {
      sql.exec("BEGIN");
      try {
        const result = commands.map((c) => c.all());
        sql.exec("COMMIT");
        return result;
      } catch (e) {
        sql.exec("ROLLBACK");
        throw e;
      }
    },
  };
  const limiter = { limit: () => ({ success: true }) },
    env = { DB, READS: limiter, WRITES: limiter };
  const call = (
    path,
    body,
    origin = "https://fangnster.github.io",
    type = "application/json",
  ) =>
    worker.fetch(
      new Request("https://service.invalid/v1/" + path, {
        method: body ? "POST" : "GET",
        headers: { Origin: origin, "Content-Type": type },
        body: body ? JSON.stringify(body) : undefined,
      }),
      env,
    );
  return { sql, env, call };
}
const report = (n) => ({
  receipt: n.toString(16).padStart(64, "0"),
  scenario: "rag",
  outcome: "unclear",
  consent: "checks-v1",
});
test("reject identifiers, free text, unknown consent, redirects and abuse before storage", async () => {
  const { call, sql, env } = setup(),
    r = report(1);
  for (const patch of [
    { email: "private" },
    { scenario: "employer" },
    { outcome: "text" },
    { receipt: "bad" },
    { consent: false },
    { consent: "future" },
    { extra: "x".repeat(600) },
  ])
    assert.equal((await call("report", { ...r, ...patch })).status, 400);
  assert.equal(
    (await call("report", r, "https://foreign.invalid")).status,
    403,
  );
  assert.equal((await call("report?note=secret", r)).status, 404);
  assert.equal(
    (await call("report", r, "http://localhost:8765", "text/plain")).status,
    400,
  );
  env.PAUSED = "1";
  assert.equal((await call("report", r)).status, 503);
  env.PAUSED = "0";
  env.WRITES = { limit: () => ({ success: false }) };
  assert.equal((await call("report", r)).status, 429);
  assert.equal(sql.prepare("SELECT count(*) n FROM reports").get().n, 0);
});
test("one receipt, no raw code, closed weeks only, threshold, suppression, withdrawal and expiry", async () => {
  const { call, env, sql } = setup(),
    r = report(1),
    week = weekOf(Date.now());
  for (let n = 1; n <= 10; n++)
    assert.equal((await call("report", report(n))).status, 200);
  assert.equal((await call("report", r)).status, 200);
  assert.equal((await call("report", { ...r, outcome: "clear" })).status, 409);
  const rows = sql.prepare("SELECT * FROM reports").all();
  assert.equal(rows.length, 10);
  assert.ok(!JSON.stringify(rows).includes(r.receipt));
  const groups = async () => (await (await call("summary")).json()).groups;
  await refresh(env.DB);
  assert.deepEqual(await groups(), []);
  sql.prepare("UPDATE reports SET week=?").run(week - 1);
  await refresh(env.DB);
  assert.deepEqual(await groups(), [
    { scenario: "rag", volume: "10–29", signal: "unclear" },
  ]);
  for (let i = 0; i < 2; i++)
    assert.equal((await call("withdraw", { receipt: r.receipt })).status, 200);
  assert.deepEqual(await groups(), []);
  await refresh(env.DB);
  assert.deepEqual(await groups(), []);
  assert.equal((await call("report", r)).status, 409);
  await refresh(env.DB, Date.now() + 14 * 604800000);
  for (const table of ["reports", "revoked", "published"])
    assert.equal(sql.prepare("SELECT count(*) n FROM " + table).get().n, 0);
});
test("small cells stay mixed, reads disclose no receipts and fail closed on unavailable storage", async () => {
  const { call, env, sql } = setup();
  for (let n = 1; n <= 10; n++)
    await call("report", {
      ...report(n),
      outcome: n === 10 ? "unsafe" : "clear",
    });
  sql.exec("UPDATE reports SET week=week-1");
  await refresh(env.DB);
  const r = await call("summary");
  assert.equal(r.headers.get("Cache-Control"), "no-store");
  assert.equal(
    r.headers.get("Access-Control-Allow-Origin"),
    "https://fangnster.github.io",
  );
  assert.deepEqual((await r.json()).groups, [
    { scenario: "rag", volume: "10–29", signal: "mixed" },
  ]);
  sql.close();
  assert.equal((await call("summary")).status, 503);
});
test("withdrawing a new report cannot hide a published group from earlier weeks", async () => {
  const { call, env, sql } = setup();
  for (let n = 1; n <= 10; n++) await call("report", report(n));
  sql.exec("UPDATE reports SET week=week-1");
  await refresh(env.DB);
  await call("report", report(11));
  await call("withdraw", { receipt: report(11).receipt });
  assert.equal((await (await call("summary")).json()).groups.length, 1);
});

test("recruiter trial results are opt-in, isolated from job checks, retryable and revocable", async () => {
  const { call, env, sql } = setup();
  const demo = {
    ...report(1),
    scenario: "recruit-demo",
    outcome: "found",
    consent: "recruit-demo-v1",
  };
  for (const patch of [
    { scenario: "gpu" },
    { outcome: "clear" },
    { consent: "checks-v1" },
    { name: "private" },
    { outcome: "free text" },
  ])
    assert.equal((await call("report", { ...demo, ...patch })).status, 400);
  for (let n = 1; n <= 12; n++)
    assert.equal(
      (
        await call("report", {
          ...demo,
          receipt: report(n).receipt,
          outcome: n < 11 ? "found" : n === 11 ? "insufficient" : "stuck",
        })
      ).status,
      200,
    );
  assert.equal((await call("report", demo)).status, 200);
  assert.equal(
    sql
      .prepare("SELECT count(*) n FROM reports WHERE policy='recruit-demo-v1'")
      .get().n,
    12,
  );
  sql.exec("UPDATE reports SET week=week-1");
  await refresh(env.DB);
  assert.deepEqual((await (await call("summary")).json()).groups, []);
  assert.equal((await call("withdraw", { receipt: demo.receipt })).status, 200);
  assert.equal((await call("report", demo)).status, 409);
  assert.equal(sql.prepare("SELECT count(*) n FROM reports").get().n, 11);
});

test("official backup can read, report and withdraw but previews and lookalikes are rejected", async () => {
  const { call, env, sql } = setup();
  const origin = "https://applymentor-web.pages.dev";
  const preflight = await worker.fetch(
    new Request("https://service.invalid/v1/report", {
      method: "OPTIONS",
      headers: {
        Origin: origin,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
      },
    }),
    env,
  );
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("Access-Control-Allow-Origin"), origin);
  const data = report(72);
  for (const [path, body] of [
    ["summary", undefined],
    ["report", data],
    ["withdraw", { receipt: data.receipt }],
  ]) {
    const res = await call(path, body, origin);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("Access-Control-Allow-Origin"), origin);
  }
  for (const other of [
    "http://applymentor-web.pages.dev",
    "https://preview.applymentor-web.pages.dev",
    "https://applymentor-web.pages.dev.invalid",
  ]) {
    const res = await call("summary", undefined, other);
    assert.equal(res.status, 403);
    assert.equal(res.headers.get("Access-Control-Allow-Origin"), null);
  }
  assert.equal(sql.prepare("SELECT count(*) n FROM reports").get().n, 0);
  assert.equal(sql.prepare("SELECT count(*) n FROM revoked").get().n, 1);
});

import { onRequest } from "../analytics/functions/v1/[action].js";
test("Pages passes only feedback to the existing Worker, sharing the withdrawal ledger across sites", async () => {
  const { env, sql, call } = setup();
  const backup = "https://applymentor-web.pages.dev",
    main = "https://fangnster.github.io";
  const FEEDBACK = {
    fetch(r) {
      assert.equal(r.redirect, "manual");
      assert.equal(r.headers.has("Cookie"), false);
      assert.equal(r.headers.has("Referer"), false);
      assert.equal(r.headers.get("CF-Connecting-IP"), "192.0.2.1");
      return worker.fetch(r, env);
    },
  };
  const send = (path, origin, body, method = body ? "POST" : "GET") =>
    onRequest({
      env: { FEEDBACK },
      request: new Request(backup + "/v1/" + path, {
        method,
        headers: {
          ...(origin ? { Origin: origin } : {}),
          "CF-Connecting-IP": "192.0.2.1",
          "Content-Type": "application/json",
          Cookie: "never",
          Referer: "https://example.org/private",
        },
        body: body ? JSON.stringify(body) : undefined,
      }),
    });
  for (const origin of [main, backup]) {
    const pre = await send("report", origin, null, "OPTIONS");
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get("Access-Control-Allow-Origin"), origin);
    assert.equal((await send("summary", origin)).status, 200);
  }
  assert.equal((await send("summary")).status, 200);
  assert.equal((await send("summary", main + ".invalid")).status, 403);
  assert.equal((await send("summary?private=1", main)).status, 404);
  assert.equal((await send("usage", backup)).status, 404);
  assert.equal((await send("report", main)).status, 405);
  const data = report(94);
  assert.equal(
    (await send("report", backup, { ...data, role: "private" })).status,
    400,
  );
  assert.equal((await send("report", backup, data)).status, 200);
  assert.equal((await send("report", main, data)).status, 200);
  assert.equal(sql.prepare("SELECT count(*) n FROM reports").get().n, 1);
  assert.equal((await call("withdraw", { receipt: data.receipt })).status, 200);
  assert.equal((await send("report", main, data)).status, 409);
  const old = report(97);
  assert.equal((await call("report", old)).status, 200);
  assert.equal(
    (await send("withdraw", backup, { receipt: old.receipt })).status,
    200,
  );
  assert.equal(sql.prepare("SELECT count(*) n FROM reports").get().n, 0);
});

test("Pages returns a closed response for missing bindings, redirects and transport errors", async () => {
  const request = new Request("https://applymentor-web.pages.dev/v1/summary");
  const redirect = await onRequest({
    request,
    env: {
      FEEDBACK: { fetch: async () => Response.redirect("https://example.org") },
    },
  });
  assert.equal(redirect.status, 502);
  assert.equal(redirect.headers.has("Location"), false);
  for (const env of [
    {},
    {
      FEEDBACK: {
        fetch: async () => {
          throw Error("test");
        },
      },
    },
  ]) {
    assert.equal((await onRequest({ request, env })).status, 503);
  }
});

test("upgrade seeds existing weeks, retries do not consume slots and withdrawal frees capacity", async () => {
  const { sql, call, env } = setup();
  const schema = readFileSync(
    new URL("../feedback/schema.sql", import.meta.url),
    "utf8",
  );
  sql.exec("DROP TRIGGER report_add; DROP TABLE report_totals;");
  const w = weekOf(Date.now());
  sql
    .prepare(
      "WITH RECURSIVE numbers(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM numbers WHERE n<1499) INSERT INTO reports SELECT n,?, 'data','clear','checks-v1' FROM numbers",
    )
    .run(w);
  sql.exec(schema);
  sql.exec(schema);
  const used = () =>
    sql.prepare("SELECT n FROM report_totals WHERE week=?").get(w)?.n;
  assert.equal(used(), 1499);
  for (let i = 0; i < 2; i++)
    assert.equal((await call("report", report(61))).status, 200);
  assert.equal(used(), 1500);
  assert.equal((await call("report", report(62))).status, 409);
  env.PAUSED = "1";
  assert.equal(
    (await call("withdraw", { receipt: report(61).receipt })).status,
    200,
  );
  assert.equal(used(), 1499);
  env.PAUSED = "0";
  assert.equal((await call("report", report(62))).status, 200);
  await refresh(env.DB, Date.now() + 14 * 604800000);
  assert.equal(used(), undefined);
});
