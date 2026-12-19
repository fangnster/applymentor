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
  if (
    !["live", "qa"].includes(mode) ||
    !["home", "seeker", "recruit"].includes(area) ||
    !(
      ["open", "star", "support"].includes(metric) ||
      (area !== "home" && actions.includes(metric))
    )
  )
    return reply(400);
  const entries = [[area, metric]];
  if (row.length === 4) {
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
    // One atomic upsert, shared daily ceiling below D1 Free. A bounded number
    // of rows per day keeps the aggregate scan small. QA cannot drain live quota.
    const result = await env.USAGE.prepare(
      `
      INSERT INTO traffic(day,mode,site,area,metric,n)
      SELECT ?1,?2,?3,json_extract(value,'$[0]'),json_extract(value,'$[1]'),1
      FROM json_each(?4)
      WHERE (SELECT coalesce(sum(n),0) FROM traffic WHERE day=?1 AND mode=?2) <= ?5
      ON CONFLICT(day,mode,site,area,metric) DO UPDATE SET n=n+1
    `,
    )
      .bind(
        day,
        mode,
        site,
        JSON.stringify(entries),
        (mode === "qa" ? 1500 : 20000) - entries.length,
      )
      .run();
    return reply(result.meta.changes ? 204 : 429);
  } catch {
    return reply(503);
  }
}
