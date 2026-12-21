// A single public file, identical for every visitor. No search parameters, cookies or D1.
const upstream = "https://fangnster.github.io/applymentor/live/board-jobs.json";
export async function onRequest({ request, waitUntil }) {
  if (request.method !== "GET") return new Response(null, { status: 405 });
  if (new URL(request.url).search) return new Response(null, { status: 400 });
  const key = new Request(request.url);
  const cache = globalThis.caches?.default;
  try {
    const cached = await cache?.match(key);
    if (cached) return cached;
  } catch {
    /* Edge cache is optional. */
  }
  try {
    const r = await fetch(upstream, {
      // Workers supports manual redirects. The !r.ok check rejects every 3xx.
      redirect: "manual",
      signal: AbortSignal.timeout(2500),
    });
    if (!r.ok || Number(r.headers.get("content-length")) > 131072) throw Error();
    const text = await r.text();
    if (new TextEncoder().encode(text).length > 131072) throw Error();
    const feed = JSON.parse(text);
    const age = Date.now() - Date.parse(feed.checked);
    if (
      !(age >= -300000 && age < 30 * 3600000) ||
      !Array.isArray(feed.jobs) ||
      feed.jobs.length > 192
    )
      throw Error();
    const response = new Response(text, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=1800",
        "X-Content-Type-Options": "nosniff",
      },
    });
    if (cache) waitUntil(cache.put(key, response.clone()).catch(() => {}));
    return response;
  } catch {
    return new Response(null, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
