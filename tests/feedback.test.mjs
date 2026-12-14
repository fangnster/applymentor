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
