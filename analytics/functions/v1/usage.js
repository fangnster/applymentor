// Dedicated Pages function. The public interface only accepts increments.
// Never log the request, query the feedback database or expose any counts.
const origins = new Map([
  ["https://fangnster.github.io", "main"],
  ["https://applymentor-web.pages.dev", "backup"],
]);
const sources = [
  "direct",
  "github",
  "profile",
  "linkedin",
  "v2ex",
  "maimai",
  "reddit",
  "search",
  "class",
  "phd",
  "other",
];
const actions = ["search", "result", "save"];

export async function onRequest({ request: r, env }) {
  const url = new URL(r.url);
  const origin = r.headers.get("Origin");
  const site = origins.get(origin);
  const reply = (status) =>
    new Response(null, {
      status,
      headers: {
        "Cache-Control": "no-store",
        Vary: "Origin",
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
    size > 120 ||
    !/^text\/plain(?:;\s*charset=utf-8)?$/i.test(
      r.headers.get("content-type") || "",
    )
  )
    return reply(400);
  let row;
  try {
    row = JSON.parse(await r.text());
  } catch {
    return reply(400);
  }
  if (!Array.isArray(row) || ![3, 4, 5].includes(row.length)) return reply(400);
  const [mode, area, metric, source, kind] = row;
  const card = ["note_read", "note_copy", "note_source", "note_plan"].includes(
    metric,
  );
  const forum = ["forum_question", "forum_feedback", "forum_draft"].includes(
    metric,
  );
  if (
    !["live", "qa"].includes(mode) ||
    !["home", "seeker", "recruit"].includes(area) ||
    !(
      ["open", "star", "support"].includes(metric) ||
      (area !== "home" && (actions.includes(metric) || forum || card))
    )
  )
    return reply(400);
  const entries = [[area, metric]];
  if (card) {
    if (
      row.length !== 4 ||
      !Number.isInteger(source) ||
      source < 1 ||
      source > 100
    )
      return reply(400);
    entries[0][1] = metric + "_" + source;
  } else if (forum) {
    if (row.length !== 3) return reply(400);
  } else if (row.length === 4) {
    if (
      area !== "recruit" ||
      !["search", "save"].includes(metric) ||
      source !== "daily"
    )
      return reply(400);
    entries.push([area, metric + "_browser"]);
  }
  if (row.length === 5) {
    if (
      metric !== "open" ||
      !sources.includes(source) ||
      !["first", "d7", "again"].includes(kind)
    )
      return reply(400);
    entries.push(["site", "browser"], ["site", "src_" + source]);
    if (kind !== "again") entries.push(["site", kind]);
  }
  const day = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  try {
    // Update the counters and their daily budget atomically. Two primary-key
    // lookups replace a scan of all cards per request. Seed each site's budget
    // from the day's earlier counters on first use after the upgrade.
    const units = entries.length;
    entries.push(["site", "_budget"]);
    const result = await env.USAGE.prepare(
      `
      WITH budgets AS MATERIALIZED (
        SELECT value AS host, coalesce(
          (SELECT n FROM traffic WHERE day=?1 AND mode=?2 AND site=value
             AND area='site' AND metric='_budget'),
          (SELECT sum(n) FROM traffic WHERE day=?1 AND mode=?2 AND site=value),0
        ) AS used FROM json_each('["main","backup"]')
      )
      INSERT INTO traffic(day,mode,site,area,metric,n)
      SELECT ?1,?2,?3,json_extract(value,'$[0]'),json_extract(value,'$[1]'),
             CASE WHEN json_extract(value,'$[1]')='_budget'
                  THEN (SELECT used FROM budgets WHERE host=?3)+?6 ELSE 1 END
      FROM json_each(?4)
      WHERE (SELECT sum(used) FROM budgets) <= ?5
      ON CONFLICT(day,mode,site,area,metric) DO UPDATE SET
        n=CASE WHEN excluded.metric='_budget' THEN excluded.n ELSE traffic.n+1 END
    `,
    )
      .bind(
        day,
        mode,
        site,
        JSON.stringify(entries),
        (mode === "qa" ? 1500 : 20000) - units,
        units,
      )
      .run();
    return reply(result.meta.changes ? 204 : 429);
  } catch {
    return reply(503);
  }
}
