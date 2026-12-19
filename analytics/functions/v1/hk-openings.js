// One fixed public read per manual search. Never accept a search term,
// destination, account, profile, or credentials. No Cache API, D1 or logs.
const ccb = "https://online.asia.ccb.com/PersonalHKWeb/careeropportunity/webForm/actShowList.do";
const moodys = "https://careers.moodys.com/en/employment/hong-kong-sar-ratings-credit-and-esg-research-jobs/49841/9436800/1819730/2";
// Tenant, data centre, public careers site, fixed query and optional HK facet.
// Only add tenants with a verified public HK job path.
const boards = [
  ["citi", 5, "2", "Credit Analyst", "Country_and_Jurisdiction"],
  ["spgi", 5, "SPGI_Careers", "credit", "Location_Country"],
  ["smithweb", 108, "SMITH2", "credit"],
  ["htsc", 102, "huatai_careers", "credit"],
  ["troweprice", 5, "TRowePriceInternational", "Hong Kong"],
  ["mizuhogroup", 102, "External", "credit"],
];
const main = "https://fangnster.github.io";
const mirror = "https://applymentor-web.pages.dev";

async function read(url, signal, init = {}) {
  let r;
  try {
    r = await fetch(url, { ...init, signal, cache: "no-store", redirect: "manual" });
  } catch {
    throw Error("network");
  }
  if (r.status !== 200 || Number(r.headers.get("content-length")) > 524288 ||
      Number(r.headers.get("age")) > 0 || /^(?:HIT|STALE|UPDATING)$/i.test(r.headers.get("cf-cache-status"))) {
    await r.body?.cancel().catch(() => {});
    if (r.status === 429) throw Error("limit");
    if ([408,502,503,504].includes(r.status) && !r.headers.has("retry-after")) throw Error("network");
    throw Error(r.status === 200 ? "stale" : "unavailable");
  }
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
  return rows;
}

async function ratings(signal) {
  const html = await read(moodys, signal);
  const rows = [];
  for (const card of html.split('class="search-results-list__item"').slice(1,21)) {
    const job = card.match(/class="search-results-list__job-link" href="(\/en\/job\/hong-kong-sar\/[a-z0-9-]+\/49841\/(\d+))" data-job-id="\2"[^>]*>([^<]{1,250})<\/a>/);
    if (job && /job-location">\s*Hong Kong\s*<\/li>/.test(card))
      rows.push({ id:job[1], title:job[3].replaceAll("&amp;", "&").trim() });
  }
  return rows;
}

async function workday([tenant, dc, site, searchText, facet], signal) {
  const endpoint = "https://"+tenant+".wd"+dc+".myworkdayjobs.com/wday/cxs/"+tenant+"/"+site+"/jobs";
  const appliedFacets = facet ? { [facet]: ["d4afdeb461d446e4babd204bd102dba8"] } : {};
  const data = JSON.parse(await read(endpoint, signal, {
    method: "POST", headers: { "Content-Type": "application/json", "Accept-Language": "en-US" },
    body: JSON.stringify({ appliedFacets, limit:20, offset:0, searchText }),
  }));
  const rows = [];
  for (const job of data.jobPostings.slice(0,20)) {
    const { locationsText: city, externalPath: id, title } = job;
    if (typeof city !== "string" || typeof id !== "string" || id.length > 360 ||
        !/^\/job\/(?:Hong-Kong|Kowloon|Central-HK|HK)(?:-[\w,-]*)?\/[\w.,&()+-]+_[\w-]*$/i.test(id) ||
        typeof title !== "string" || !title.trim() || title.length > 250) continue;
    // Never infer an office from the job title or the employer's headquarters.
    if (!/\bHong\s+Kong\b|,\s*HK$/i.test(city) && !(facet && /^\d+ Locations$/i.test(city))) continue;
    if (tenant === "citi" && !/_\d+(?:-\d+)?$/.test(id)) continue;
    rows.push({ id, title, ...(/30\+ Days Ago/i.test(job.postedOn) ? {older:true} : {}) });
  }
  return rows;
}

// Independent, public Citi careers listing. Never retry a throttled Workday
// endpoint. Keep both sources distinct so the client can report partial coverage.
async function careers(signal) {
  const url = "https://jobs.citi.com/search-jobs/results?ActiveFacetID=0&CurrentPage=1&RecordsPerPage=30&Distance=50&Keywords=credit%20analyst&Location=Hong%20Kong&Latitude=22.25&Longitude=114.16667175292969&ShowRadius=False&IsPagination=True&CustomFacetName=&FacetTerm=&FacetType=0&SearchResultsModuleName=Search%20Results&SearchType=1&LocationType=2&LocationPath=1819730&OrganizationIds=287&ResultsType=0&SortCriteria=5&sortDirection=1";
  const data = JSON.parse(await read(url, signal));
  const rows = [];
  for (const card of data.results.split('class="sr-job-item__link"').slice(1,31)) {
    const job = card.match(/^\s*href="(\/job\/(?:hong-kong|kowloon)\/[a-z0-9-]+\/287\/(\d+))" data-job-id="\2"[^>]*>([^<]{1,400})<\/a>/);
    if (job && /sr-job-location">[^<]*Hong Kong SAR\s*<\/span>/.test(card)) {
      const title = job[3].trim().replaceAll("&amp;", "&").replaceAll("&#x2013;", "–");
      if (title && title.length <= 250) rows.push({ id:job[1], title });
    }
  }
  return rows;
}

async function check([source, get], parent) {
  const started = Date.now();
  const signal = AbortSignal.any([parent, AbortSignal.timeout(source === "citi" ? 7500 : 3100)]);
  let rows = [], status;
  for (let attempt=0; !signal.aborted; attempt++) {
    try {
      rows = await get(signal);
      status = rows.length ? "ok" : "empty";
      break;
    } catch (err) {
      // A single retry for an early transport/gateway failure only. Never
      // retry throttles, access denials, stale responses or malformed JSON.
      if (source === "citi" && !attempt && err.message === "network" && Date.now()-started < 3500) continue;
      status = ["limit","stale","network"].includes(err.message) ? err.message : "unavailable";
      break;
    }
  }
  if (signal.aborted) { status = "timeout"; rows = []; }
  return { source, rows, status, readAt: Date.now() };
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
  const signal = AbortSignal.any([cancel.signal, request.signal, AbortSignal.timeout(9000)]);
  const queue = [["ccb", asia], ...boards.map(board => [board[0], s => workday(board,s)]), ["moodys", ratings]];
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      // Keep one connection in reserve. Stream each completed board immediately.
      await Promise.allSettled(Array.from({length:5}, async () => {
        while (queue.length && !signal.aborted) {
          const result = await check(queue.shift(), signal);
          if (result.source === "citi" && result.status !== "ok" && result.status !== "empty")
            queue.unshift(["citijobs", careers]);
          if (!cancel.signal.aborted && !request.signal.aborted)
            controller.enqueue(encoder.encode(JSON.stringify(result)+"\n"));
        }
      }));
      if (!cancel.signal.aborted) controller.close();
    },
    cancel() { cancel.abort(); },
  });
  return new Response(stream, {headers});
}
