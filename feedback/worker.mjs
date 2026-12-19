// No third-party analytics, raw-text endpoints, account identifiers or request logging.
export const weekOf = (ms) => Math.floor((ms + 3 * 86400000) / 604800000);
const scenarios = [
  "remote",
  "headcount",
  "rag",
  "gpu",
  "data",
  "exercise",
  "repo",
];
const outcomes = ["clear", "unclear", "changed", "unsafe"];
const policy = "checks-v1";
function accepts({ consent, scenario, outcome }) {
  if (consent === "recruit-demo-v1")
    return (
      scenario === "recruit-demo" &&
      ["found", "insufficient", "stuck"].includes(outcome)
    );
  return (
    consent === policy &&
    scenarios.includes(scenario) &&
    outcomes.includes(outcome)
  );
}
const allowed = (origin) =>
  origin === "https://fangnster.github.io" ||
  origin === "https://applymentor-web.pages.dev" ||
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(origin);
const shape = (obj, keys) =>
  !!obj &&
  typeof obj === "object" &&
  !Array.isArray(obj) &&
  Object.keys(obj).sort().join("|") === keys.slice().sort().join("|") &&
  keys.every((k) => Object.hasOwn(obj, k));
async function digest(value) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(bytes), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
}
async function readSmall(req) {
  if (
    !/^application\/json(?:;\s*charset=utf-8)?$/i.test(
      req.headers.get("content-type") || "",
    ) ||
    Number(req.headers.get("content-length")) > 512
  )
    return null;
  const reader = req.body?.getReader();
  if (!reader) return null;
  const data = new Uint8Array(512);
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > 512) {
        await reader.cancel();
        return null;
      }
      data.set(value, size);
      size += value.length;
    }
    return JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(data.subarray(0, size)),
    );
  } catch {
    return null;
  }
}
export async function refresh(db, now = Date.now()) {
  const w = weekOf(now);
  // Only completed UTC weeks. Never publish exact small cells, authors or employer ratings.
  await db.batch([
    db.prepare("DELETE FROM reports WHERE week < ?").bind(w - 12),
    db.prepare("DELETE FROM revoked WHERE week < ?").bind(w - 12),
    db.prepare("DELETE FROM published"),
    db
      .prepare(
        `INSERT INTO published(scenario,week,volume,signal)
 SELECT scenario,?,CASE WHEN count(*)>=100 THEN '100+' WHEN count(*)>=30 THEN '30–99' ELSE '10–29' END,
 CASE WHEN sum(outcome='unsafe')>=10 AND sum(outcome='unsafe')*2>=count(*) THEN 'unsafe'
 WHEN sum(outcome='changed')>=10 AND sum(outcome='changed')*2>=count(*) THEN 'changed'
 WHEN sum(outcome='unclear')>=10 AND sum(outcome='unclear')*2>=count(*) THEN 'unclear'
 WHEN sum(outcome='clear')>=10 AND sum(outcome='clear')*2>=count(*) THEN 'clear'
 ELSE 'mixed' END
 FROM reports WHERE week>=? AND week<? AND policy=? GROUP BY scenario HAVING count(*)>=10`,
      )
      .bind(w, w - 12, w, policy),
  ]);
}
async function handle(req, env) {
  const url = new URL(req.url),
    origin = req.headers.get("Origin") || "";
  const headers = {
    "Cache-Control": "no-store",
    Vary: "Origin",
    "X-Content-Type-Options": "nosniff",
  };
  const reply = (status, value = {}) =>
    Response.json(value, { status, headers });
  if (origin && !allowed(origin)) return reply(403);
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  if (
    url.search ||
    !["/v1/summary", "/v1/report", "/v1/withdraw"].includes(url.pathname)
  )
    return reply(404);
  if (req.method === "OPTIONS")
    return new Response(null, {
      status: 204,
      headers: {
        ...headers,
        "Access-Control-Allow-Methods": "GET, POST",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "600",
      },
    });
  const db = env.DB,
    w = weekOf(Date.now());
  try {
    // The rate binding receives only a short-lived hash. No IP or rate key in D1.
    const key = await digest(
      Math.floor(Date.now() / 60000) +
        "|" +
        (req.headers.get("CF-Connecting-IP") || "local"),
    );
    if (url.pathname === "/v1/summary") {
      if (req.method !== "GET") return reply(405);
      if (!(await env.READS.limit({ key })).success) return reply(429);
      const { results } = await db
        .prepare(
          "SELECT scenario,volume,signal FROM published WHERE week=? ORDER BY scenario",
        )
        .bind(w)
        .all();
      return reply(200, { policy, week: w, groups: results });
    }
    if (req.method !== "POST") return reply(405);
    const withdraw = url.pathname === "/v1/withdraw";
    if (
      !(await env.WRITES.limit({ key: (withdraw ? "remove" : "add") + key }))
        .success
    )
      return reply(429);
    const body = await readSmall(req);
    if (
      !shape(
        body,
        withdraw ? ["receipt"] : ["receipt", "scenario", "outcome", "consent"],
      ) ||
      typeof body.receipt !== "string" ||
      !/^[a-f0-9]{64}$/.test(body.receipt)
    )
      return reply(400);
    const id = await digest(body.receipt);
    if (withdraw) {
      // Withdraw even when a client lost the response. Suppress the affected group until refresh.
      await db.batch([
        db
          .prepare(
            "DELETE FROM published WHERE scenario IN (SELECT scenario FROM reports WHERE digest=? AND week>=? AND week<?)",
          )
          .bind(id, w - 12, w),
        db
          .prepare(
            "INSERT OR IGNORE INTO revoked SELECT digest,week FROM reports WHERE digest=?",
          )
          .bind(id),
        db.prepare("DELETE FROM reports WHERE digest=?").bind(id),
      ]);
      return reply(200, { removed: true });
    }
    if (!accepts(body)) return reply(400);
    if (env.PAUSED === "1") return reply(503);
    // One atomic batch makes retries idempotent and prevents a withdrawn receipt from being reused.
    const [, stored] = await db.batch([
      db
        .prepare(
          "INSERT OR IGNORE INTO reports SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM revoked WHERE digest=?) AND coalesce((SELECT n FROM report_totals WHERE week=?),0)<1500",
        )
        .bind(id, w, body.scenario, body.outcome, body.consent, id, w),
      db
        .prepare("SELECT scenario,outcome FROM reports WHERE digest=?")
        .bind(id),
    ]);
    const row = stored.results[0];
    return row?.scenario === body.scenario && row?.outcome === body.outcome
      ? reply(200, { accepted: true })
      : reply(409);
  } catch {
    return reply(503);
  }
}
export default {
  fetch: handle,
  scheduled: async (_event, env) => refresh(env.DB),
};
