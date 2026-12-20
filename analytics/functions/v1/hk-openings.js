// One fixed public read per manual search. Never accept a search term,
// destination, account, profile, or credentials. No Cache API, D1 or logs.
const ccb = "https://online.asia.ccb.com/PersonalHKWeb/careeropportunity/webForm/actShowList.do";
const moodys = "https://careers.moodys.com/en/employment/hong-kong-sar-ratings-credit-and-esg-research-jobs/49841/9436800/1819730/2";
// Tenant, data centre, public careers site, fixed query and optional HK facet.
// Only add tenants with a verified public HK job path.
const boards = [
  ["citi", 5, "2", "Credit Analyst", "Country_and_Jurisdiction"],
  ["dbs", 3, "DBS_Careers", "Credit Analyst", "locationCountry"],
  ["smithweb", 108, "SMITH2", "credit"],
  ["spgi", 5, "SPGI_Careers", "credit", "Location_Country"],
  ["htisec", 3, "hti_careers", ""],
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
    if (r.status === 429 || (r.status===503 && r.headers.has("retry-after"))) {
      const raw=r.headers.get("retry-after") || "";
      const delay=/^\d+$/.test(raw) ? Number(raw)*1000 : Date.parse(raw)-Date.now();
      throw Object.assign(Error(r.status===429?"limit":"unavailable"), { delay: Math.min(86400000, Math.max(30000, delay || 60000)) });
    }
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

const offices = new Set(["One Island East","The Center","Millennium City 6","DBS Bank Tower","Two Harbour Square","Mira Place Tower A"]);
const bo = "https://careers.pageuppeople.com";
const decode = s => s.replaceAll("&amp;", "&").replaceAll("&#39;", "'").replaceAll("&nbsp;", " ").replace(/\s+/g," ").trim();

// Both banks use SuccessFactors. Hang Seng also publishes under the shared
// HSBC domain. Use the posting's own recruiting language, not its host alone.
async function feed(host, signal) {
  const root = "https://"+host;
  const xml = await read(root+"/services/rss/job/?locale=en_GB&keywords=(title:credit)%20AND%20locationSearch:(Hong%20Kong)", signal);
  if (!xml.includes("<channel>") || /<!DOCTYPE/i.test(xml)) throw Error("format");
  const rows = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const name = item.match(/<title><!\[CDATA\[(.*?) \((?:[^()]*, )?HK\)\]\]><\/title>/i);
    const link = item.match(/<link>([^?<]+)[^<]*<\/link>/);
    if (!name || !link || !link[1].startsWith(root+"/job/")) continue;
    const id = decode(link[1].slice(root.length));
    const title = decode(name[1]);
    if (!/^\/job\/[\w.,%&()'+-]+\/\d+\/$/.test(id) || /%(?![0-9A-F]{2})|%2f|%5c/i.test(id) ||
        !title || title.length>250 || /no longer accepting applications/i.test(item)) continue;
    const brand = host==="apply.careers.hsbc.com" && (/Hang Seng Bank/i.test(title) ||
      /(?:join|careers? at|working at) Hang Seng\b/i.test(item)) ? "hangseng" :
      host==="jobs.standardchartered.com" && /About Mox\b/i.test(item) ? "mox" : undefined;
    rows.push({id,title,brand});
    if (rows.length===20) break;
  }
  return rows;
}

// The Hong Kong board includes Macau and has no per-row location column.
// Retain the location warning. Only queue detail reads derived from this
// request, with fixed paths, unique numerical IDs and a strict five-read cap.
async function bocList(signal) {
  const page = await read(bo+"/798/cw/en/filter/?search-keyword=credit%20analyst&page-items=50",signal);
  if (!page.includes("Bank of China (Hong Kong)") || !page.includes("search-keyword")) throw Error("format");
  const jobs = new Map();
  for (const [,id,num,raw] of page.matchAll(/class="job-link" href="(\/798\/cw\/en\/job\/(\d{5,10})\/[a-z0-9-]+)">([^<]{1,250})<\/a>/g)) {
    const title = decode(raw);
    if (!/\bcredit analyst\b|credit risk manager \((?:large )?corporate credit\)/i.test(title) ||
        /Maca[ou]|Mainland|Taiwan|Singapore|branch|execution|credit card|overseas|collections?|sales/i.test(title)) continue;
    jobs.set(num,{id,num,title});
  }
  const score = j => /credit analyst/i.test(j.title) ? 0 : /contract/i.test(j.title) ? 2 : 1;
  return [...jobs.values()].sort((a,b)=>score(a)-score(b)).slice(0,5);
}

async function bocDetail({id,num,title},signal) {
  const html = await read(bo+id,signal);
  const name = html.match(/<h2>([^<]{1,250})<\/h2>/);
  const apply = html.match(/class="apply-link button" href="https:\/\/secure\.dc5\.pageuppeople\.com\/apply\/798\/gateway\/default\.aspx\?c=apply&(?:amp;)?lJobID=(\d+)&[^"]*">Apply Now<\/a>/i);
  if (!name || decode(name[1])!==title || apply?.[1]!==num ||
      !html.includes('class="job-externalJobNo">'+num+'</span>') ||
      /no longer (?:available|accepting)|applications (?:have )?closed|position has been filled/i.test(html)) return [];
  const section = html.split('id="job-details">')[1]?.split('class="back-link')[0];
  if (!section) return [];
  const duties = decode(section.replace(/<[^>]+>/g," ")).split(/Requirements?:/i)[0];
  if (!/credit proposals?/i.test(duties) || !/risk assessments?/i.test(duties) ||
      !/credit recommendations|recommendations for corporate credit|approve the credit proposals/i.test(duties)) return [];
  // Expose only the exact public, session-free English route we recognize.
  // Never relay an arbitrary redirect, tracking value or session parameter.
  const gateway = apply[0].replaceAll("&amp;", "&").includes(
    'href="https://secure.dc5.pageuppeople.com/apply/798/gateway/default.aspx?c=apply&lJobID='+num+'&lJobSourceTypeID=796&sLanguage=en"');
  return [{id,title,apply:true,...(gateway ? {gateway:true} : {})}];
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
        typeof title !== "string" || !title.trim() || title.length > 250) continue;
    if (tenant==="dbs" && offices.has(city)) {
      if (id.startsWith("/job/"+city.replaceAll(" ","-")+"/") && /^\/job\/[\w-]+\/[\w.,&()+-]+_[\w-]+$/.test(id))
        rows.push({id,title});
      continue;
    }
    if (!/^\/job\/(?:Hong-Kong|Kowloon|Central-HK|HK)(?:-[\w,-]*)?\/[\w.,&()+-]+_[\w-]*$/i.test(id)) continue;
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

// An isolate remembers only a pause deadline per fixed source, never a
// listing, response body or visitor. Other employers continue immediately.
async function check([source, get], parent, pauses) {
  const key=source==="bochk" ? "boc-list" : source;
  if (pauses.get(key)>Date.now()) return {source,rows:[],status:"limit",readAt:Date.now()};
  const started = Date.now();
  const signal = AbortSignal.any([parent, AbortSignal.timeout(source === "citi" ? 7500 : source==="boc-list" ? 5800 : source==="bochk" ? 4600 : 3100)]);
  let rows = [], status;
  for (let attempt=0; !signal.aborted; attempt++) {
    try {
      rows = await get(signal);
      status = rows.length ? "ok" : "empty";
      break;
    } catch (err) {
      if(err.delay)pauses.set(key,Math.max(pauses.get(key)||0,Date.now()+err.delay));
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

const pausesByBoard = new Map();
export const onRequest = context => serveOpenings(context, pausesByBoard);
export async function serveOpenings({request}, pauses) {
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
  const priority = ["citi","dbs","smithweb"];
  const tasks = new Map(boards.map(board => [board[0], s => workday(board,s)]));
  const queue = [
    ["ccb",asia], ["boc-list",bocList],
    ...priority.map(key => [key,tasks.get(key)]),
    ["hsbc",s=>feed("apply.careers.hsbc.com",s)],
    ["standard",s=>feed("jobs.standardchartered.com",s)],
    ...[...tasks].filter(([key]) => !priority.includes(key)), ["moodys",ratings],
  ];
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      let activeDetails=0;
      // Keep one connection in reserve. Stream each completed board immediately.
      await Promise.allSettled(Array.from({length:5}, async () => {
        while (queue.length && !signal.aborted) {
          const index=queue.findIndex(([key])=>key!=="bochk" || activeDetails<2);
          if(index<0)break;
          const [task]=queue.splice(index,1);
          if(task[0]==="bochk")activeDetails++;
          const result=await check(task,signal,pauses);
          if(task[0]==="bochk")activeDetails--;
          if (result.source === "boc-list") {
            queue.unshift(...result.rows.map(job => ["bochk",s=>bocDetail(job,s)]));
            result.rows = []; // No unverified index rows on the wire.
          }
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
