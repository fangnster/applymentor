// One fixed public read per manual search. Never accept a search term,
// destination, account, profile, or credentials. No Cache API, D1 or logs.
const ccb = "https://online.asia.ccb.com/PersonalHKWeb/careeropportunity/webForm/actShowList.do";
const citi = "https://citi.wd5.myworkdayjobs.com/wday/cxs/citi/2/jobs";
const main = "https://fangnster.github.io";
const mirror = "https://applymentor-web.pages.dev";

async function read(url, signal, init = {}) {
  const r = await fetch(url, { ...init, signal, cache: "no-store", redirect: "manual" });
  if (r.status !== 200 || Number(r.headers.get("age")) > 0 ||
      Number(r.headers.get("content-length")) > 524288 ||
      r.headers.get("cf-cache-status") === "HIT") throw Error("unavailable");
  const body = await r.arrayBuffer();
  if (body.byteLength > 524288) throw Error("oversize");
  return new TextDecoder().decode(body);
}

async function asia(signal) {
  const html = await read(ccb, signal);
  const rows = [];
  for (const [tr] of html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)) {
    if (!tr.includes('DisplayValue("Hong Kong")')) continue;
    const job = tr.match(/OpenDetailWindow\('([A-Z0-9/-]{1,60})'\)[^>]*>([^<]{1,250})<\/a>/);
    if (job) rows.push({ id: job[1], title: job[2].replaceAll("&amp;", "&").trim() });
    if (rows.length === 80) break;
  }
  return { source: "ccb", rows };
}

async function hongKongCredit(signal) {
  const data = JSON.parse(await read(citi, signal, {
    method: "POST", headers: { "Content-Type": "application/json", "Accept-Language": "en-US" },
    body: JSON.stringify({
      appliedFacets: { Country_and_Jurisdiction: ["d4afdeb461d446e4babd204bd102dba8"] },
      limit: 20, offset: 0, searchText: "Credit Analyst",
    }),
  }));
  const rows = [];
  for (const job of data.jobPostings.slice(0,20)) {
    const { locationsText: city, externalPath: id, title } = job;
    if (typeof city === "string" && /\bHong\s+Kong\b/i.test(city) &&
        typeof id === "string" && /^\/job\/[\w,-]+\/[\w.,%&()+-]+_\d+$/.test(id) &&
        typeof title === "string" && title.length <= 250) rows.push({ id, title });
  }
  return { source: "citi", rows };
}

export async function onRequest({request}) {
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  const headers = { "Cache-Control":"no-store", "X-Content-Type-Options":"nosniff",
    "Access-Control-Allow-Origin":main, "Content-Type":"application/x-ndjson; charset=utf-8" };
  if (request.method !== "GET") return new Response(null,{status:405, headers});
  if (url.search) return new Response(null,{status:400, headers});
  if (origin !== main && origin !== mirror &&
      (origin || request.headers.get("sec-fetch-site") !== "same-origin"))
    return new Response(null,{status:403, headers});
  if (origin === mirror) headers["Access-Control-Allow-Origin"] = mirror;
  const cancel = new AbortController();
  const signal = AbortSignal.any([cancel.signal, request.signal, AbortSignal.timeout(3900)]);
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      await Promise.allSettled([asia, hongKongCredit].map(async get => {
        const result = await get(signal);
        if (result.rows.length && !signal.aborted)
          controller.enqueue(encoder.encode(JSON.stringify({ ...result, readAt:Date.now() })+"\n"));
      }));
      if (!cancel.signal.aborted) controller.close();
    },
    cancel() { cancel.abort(); },
  });
  return new Response(stream, {headers});
}
