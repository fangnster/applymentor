import { increments, receipt } from "../../events.js";
// Dedicated Pages function. The public interface only accepts increments.
// Never log the request, query the feedback database or expose any counts.
const origins = new Map([
  ["https://fangnster.github.io", "main"],
  ["https://applymentor-web.pages.dev", "backup"],
]);
export async function onRequest({ request: r, env }) {
  const url = new URL(r.url);
  const origin = r.headers.get("Origin");
  const site = origins.get(origin);
  const reply = (status, pressure = "") =>
    new Response(null, {
      status,
      headers: {
        "Cache-Control": "no-store",
        Vary: "Origin",
        ...(pressure
          ? {
              "X-Usage-Pressure": pressure,
              "Access-Control-Expose-Headers": "X-Usage-Pressure",
            }
          : {}),
        ...(site ? { "Access-Control-Allow-Origin": origin } : {}),
      },
    });
  if (!site || url.pathname !== "/v1/usage" || url.search) return reply(403);
  if (r.method !== "POST") return reply(405);
  if (
    env.DISABLE_USAGE === "1" ||
    r.headers.get("DNT") === "1" ||
    r.headers.get("Sec-GPC") === "1"
  )
    return reply(403);
  // A short text/plain request avoids preflight costs. Require the browser
  // to supply a bounded body size. Nothing from it is passed through as text.
  const size = Number(r.headers.get("content-length"));
  if (
    !Number.isInteger(size) ||
    size < 1 ||
    size > 1024 ||
    !/^text\/plain(?:;\s*charset=utf-8)?$/i.test(
      r.headers.get("content-type") || "",
    )
  )
    return reply(400);
  let row;
  try {
    const body = await r.text();
    if (new TextEncoder().encode(body).length !== size) return reply(400);
    row = JSON.parse(body);
  } catch {
    return reply(400);
  }
  // A receipt covers a single immutable batch. Legacy tuples remain valid.
  const today = Math.floor((Date.now() + 28800000) / 86400000);
  let sentDay = today,
    token;
  if (Array.isArray(row) && typeof row[0] === "number") {
    if (
      row.length !== 3 ||
      !receipt(row[1]) ||
      !Array.isArray(row[2]?.[0]) ||
      !Array.isArray(row[2])
    )
      return reply(400);
    [sentDay, token, row] = row;
    if (sentDay !== today && sentDay !== today - 1) return reply(410);
  }
  // One bad event rejects the entire batch. Older clients send a single tuple.
  const rows = Array.isArray(row?.[0]) && Array.isArray(row) ? row : [row];
  if (!rows.length || rows.length > 12) return reply(400);
  const mode = rows[0]?.[0];
  const entries = [];
  for (const event of rows) {
    const validated = increments(event);
    if (!validated || event[0] !== mode) return reply(400);
    entries.push(...validated);
  }
  const ceiling = mode === "qa" ? 1500 : 20000;
  const day = new Date(sentDay * 86400000).toISOString().slice(0, 10);
  try {
    // Update the counters and their daily budget atomically. Two primary-key
    // lookups replace a scan of all cards per request. Seed each site's budget
    // from the day's earlier counters on first use after the upgrade.
    const units = entries.length;
    entries.push(["site", "_budget"]);
    const budgets = `      WITH budgets AS MATERIALIZED (
        SELECT value AS host, coalesce(
          (SELECT n FROM traffic WHERE day=?1 AND mode=?2 AND site=value
             AND area='site' AND metric='_budget'),
          (SELECT sum(n) FROM traffic WHERE day=?1 AND mode=?2 AND site=value),0
        ) AS used FROM json_each('["main","backup"]')
      )
`;
    // Claim and credit in one D1 transaction. A retry cannot reuse the
    // server-only attempt number, even if its original response was lost.
    const claim = token ? crypto.randomUUID() : null;
    const update = env.USAGE.prepare(
      `${budgets}
      INSERT INTO traffic(day,mode,site,area,metric,n)
      SELECT ?1,?2,?3,json_extract(value,'$[0]'),json_extract(value,'$[1]'),
             CASE WHEN json_extract(value,'$[1]')='_budget'
                  THEN (SELECT used FROM budgets WHERE host=?3)+?6 ELSE count(*) END
      FROM json_each(?4)
      WHERE (SELECT sum(used) FROM budgets) <= ?5
      ${token ? "AND EXISTS (SELECT 1 FROM usage_receipts WHERE day=?1 AND mode=?2 AND site=?3 AND token=?7 AND claim=?8)" : ""}
      GROUP BY value
      ON CONFLICT(day,mode,site,area,metric) DO UPDATE SET
        n=CASE WHEN excluded.metric='_budget' THEN excluded.n ELSE traffic.n+excluded.n END
      RETURNING CASE WHEN metric='_budget' THEN
        (SELECT sum(used) FROM budgets)+?6 ELSE 0 END AS consumed
    `,
    ).bind(
      day,
      mode,
      site,
      JSON.stringify(entries),
      ceiling - units,
      units,
      ...(token ? [token, claim] : []),
    );
    let result;
    if (token) {
      const reserve = env.USAGE.prepare(
        `${budgets}
        INSERT OR IGNORE INTO usage_receipts(day,mode,site,token,claim)
        SELECT ?1,?2,?3,?4,?5 WHERE (SELECT sum(used) FROM budgets) <= ?6
      `,
      ).bind(day, mode, site, token, claim, ceiling - units);
      [, result] = await env.USAGE.batch([reserve, update]);
      if (!result.meta.changes) {
        const prior = await env.USAGE.prepare(
          "SELECT 1 FROM usage_receipts WHERE day=?1 AND mode=?2 AND site=?3 AND token=?4",
        )
          .bind(day, mode, site, token)
          .all();
        return reply(prior.results.length ? 204 : 429);
      }
    } else {
      result = await update.all();
      if (!result.meta.changes) return reply(429);
    }
    // Send only a coarse backoff hint, never counts or a read API.
    const used = result.results.find((r) => r.consumed)?.consumed || 0;
    return reply(
      204,
      used >= ceiling * 0.85 ? "high" : used >= ceiling * 0.7 ? "busy" : "",
    );
  } catch {
    return reply(503);
  }
}
