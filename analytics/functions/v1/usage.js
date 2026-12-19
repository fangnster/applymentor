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
  "devto",
  "juejin",
  "eleduck",
  "x",
  "2ai",
  "ai55",
  "atb",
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
    size > 768 ||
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
                  THEN (SELECT used FROM budgets WHERE host=?3)+?6 ELSE count(*) END
      FROM json_each(?4)
      WHERE (SELECT sum(used) FROM budgets) <= ?5
      GROUP BY value
      ON CONFLICT(day,mode,site,area,metric) DO UPDATE SET
        n=CASE WHEN excluded.metric='_budget' THEN excluded.n ELSE traffic.n+excluded.n END
      RETURNING CASE WHEN metric='_budget' THEN
        (SELECT sum(used) FROM budgets)+?6 ELSE 0 END AS consumed
    `,
    )
      .bind(day, mode, site, JSON.stringify(entries), ceiling - units, units)
      .all();
    if (!result.meta.changes) return reply(429);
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

function increments(row) {
  if (!Array.isArray(row)) return null;
  const marker = row.at(-1);
  const parts = typeof marker === "string" ? marker.split(":") : [];
  const flow = ["flow_home", "flow_other"].includes(parts[0]) ? parts[0] : null;
  const channel = flow && parts.length === 2 ? parts[1] : null;
  if (flow && parts.length !== 1 && !sources.includes(channel)) return null;
  if (flow) row = row.slice(0, -1);
  if (![3, 4, 5].includes(row.length)) return null;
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
    return null;
  const entries = [[area, metric]];
  if (card) {
    if (
      row.length !== 4 ||
      !Number.isInteger(source) ||
      source < 1 ||
      source > 100
    )
      return null;
    entries[0][1] = metric + "_" + source;
  } else if (forum) {
    if (row.length !== 3) return null;
  } else if (row.length === 4) {
    if (
      area !== "recruit" ||
      !["search", "save"].includes(metric) ||
      source !== "daily"
    )
      return null;
    entries.push([area, metric + "_browser"]);
  }
  if (row.length === 5) {
    if (
      metric !== "open" ||
      !sources.includes(source) ||
      !["first", "d7", "again"].includes(kind)
    )
      return null;
    entries.push(["site", "browser"], ["site", "src_" + source]);
    if (kind !== "again") entries.push(["site", kind]);
  }
  if (flow) {
    if (metric !== "open" && !actions.includes(metric)) return null;
    if (area === "home" && flow !== "flow_home") return null;
    entries.push([area, flow + "_" + metric]);
    // Preserve legacy totals. Never combine channels with referrer details,
    // individual notes or feedback. A shared daily denominator and one increment per workspace step.
    if (channel) {
      if (row.length === 5) {
        if (source !== channel) return null;
        entries.push(["site", "channel_" + channel + "_visit"]);
      }
      if (area !== "home")
        entries.push([area, "channel_" + channel + "_" + metric]);
    }
  }
  return entries;
}
