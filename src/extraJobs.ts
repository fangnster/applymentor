import { hkCity, mainland, roleWords, titleMatch } from "./jobMarkets";
import { employerName, hosts, detectTopic, origin, safeLink } from "./webJobs";
import {
  publicPosting,
  safeQuery,
  searchBoards,
  sourcesFor,
  type SearchResult,
  type Hit,
} from "./jobSearch";
import { jobKey } from "./domesticJobs";

export const employer = "Employer";
export const custom = "Tavily";
export function postingLink(value: string) {
  if (!safeLink(value)) return "";
  const u = new URL(value);
  if (u.port) return "";
  const current = u.searchParams.get("currentJobId");
  if (origin(value) === "LinkedIn" && current && /^\d+$/.test(current))
    return "https://www.linkedin.com/jobs/view/" + current;
  const id = u.searchParams.get("postId");
  u.search = "";
  u.hash = u.hostname === "jobs.mihoyo.com" ? u.hash.split("?")[0] : "";
  if (u.hostname === "careers.tencent.com" && id)
    u.searchParams.set("postId", id);
  if (origin(value) === "LinkedIn") u.pathname = u.pathname.replace(/\/$/, "");
  return publicPosting(u.href) || employerName(u.href) ? u.href : "";
}

export function supportsDirectory(city: string) {
  return hkCity(city) || !!mainland(city);
}
const day = 86400000;
declare const __PUBLIC_EMPLOYER_JOBS__: {checked: string; jobs: unknown[]} | null;
async function readDirectory(signal: AbortSignal) {
  // Distributed in the lazy seeker chunk, never the homepage or recruiter.
  // A tab left open across daily builds still requests the current file.
  const snapshot = typeof __PUBLIC_EMPLOYER_JOBS__ === "undefined" ? null : __PUBLIC_EMPLOYER_JOBS__;
  const age = snapshot ? Date.now() - Date.parse(snapshot.checked) : Infinity;
  if (snapshot?.jobs?.length && age >= -300000 && age < day) return snapshot;
  const file=location.protocol==="file:"?"https://fangnster.github.io/applymentor/employer-jobs.json":"./employer-jobs.json";
  const r = await fetch(file, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(4500)]),
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
    cache: "no-cache",
  });
  if (!r.ok) throw Error("directory");
  return r.json();
}

async function directory(
  term: string,
  city: string,
  signal: AbortSignal,
): Promise<SearchResult> {
  if (!supportsDirectory(city)) throw Error("directory");
  const data = await readDirectory(signal),
    stamp = Date.parse(data.checked);
  if (
    !Number.isFinite(stamp) ||
    stamp > Date.now() + 300000 ||
    Date.now() - stamp > 7 * day ||
    !Array.isArray(data.jobs) ||
    !data.jobs.length
  )
    throw Error("directory");
  const hits: Hit[] = [];
  for (const job of data.jobs.slice(0, 2000)) {
    if (
      !job ||
      typeof job.title !== "string" ||
      !job.title.trim() ||
      job.title.length > 250 ||
      typeof job.city !== "string"
    )
      continue;
    if (
      !(hkCity(city)
        ? hkCity(job.city)
        : mainland(city)?.cn === mainland(job.city)?.cn)
    )
      continue;
    const sourceStamp = job.checked === undefined ? stamp : Date.parse(job.checked);
    if (!Number.isFinite(sourceStamp) || sourceStamp > stamp || sourceStamp < Date.now()-7*day) continue;
    const company = employerName(job.url),
      score = titleMatch(term, job.title);
    if (!company || !score) continue;
    hits.push({
      title: job.title,
      company,
      city: job.city,
      url: job.url,
      summary: "",
      english: "",
      topic: detectTopic(job.title),
      indexed: new Date(sourceStamp).toISOString().slice(0, 10),
      ageMinutes: null,
      related: score !== 2,
    });
  }
  return { hits, searched: [employer], unavailable: [] };
}

// This opt-in search has no auto-refresh or fallback to another provider.
async function tavily(
  term: string,
  city: string,
  key: string,
  signal: AbortSignal,
): Promise<SearchResult> {
  if (!key.trim() || key.length > 256 || /\s/.test(key.trim()))
    throw Error("key");
  const role = roleWords(term),
    m = mainland(city);
  const place = hkCity(city) ? "Hong Kong" : m?.cn || city;
  const r = await fetch("https://api.tavily.com/search", {
    method: "POST",
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    cache: "no-store",
    headers: {
      Authorization: "Bearer " + key.trim(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: [place, m ? role.cn : role.en, m ? "招聘" : "jobs"].join(" "),
      max_results: 12,
      search_depth: "basic",
      include_domains: [
        "linkedin.com",
        "jobsdb.com",
        "liepin.com",
        "zhipin.com",
        "51job.com",
        "maimai.cn",
        ...Object.keys(hosts),
      ],
    }),
  });
  if (r.status === 401 || r.status === 403) throw Error("key");
  if (r.status === 429 || r.status === 432) throw Error("apiLimit");
  if (!r.ok) throw Error("api");
  const rows = (await r.json()).results;
  if (!Array.isArray(rows)) throw Error("api");
  const hits = new Map<string, Hit>();
  for (const item of rows.slice(0, 12)) {
    if (typeof item?.url !== "string" || typeof item.title !== "string")
      continue;
    const url = postingLink(item.url);
    if (!url) continue;
    const title = item.title.trim().slice(0, 250);
    const summary =
      typeof item.content === "string" ? item.content.trim().slice(0, 500) : "";
    const body = title + " " + summary;
    if (/closed|expired|no longer accepting|已下架|停止招聘/i.test(body))
      continue;
    const places = hkCity(city)
      ? ["香港", "Hong Kong"]
      : m
        ? [m.cn, m.en]
        : [city.trim()];
    if (!places.some((p) => body.toLowerCase().includes(p.toLowerCase())))
      continue;
    const score = titleMatch(term, title);
    if (!score) continue;
    const hit: Hit = {
      title,
      city: place,
      company:
        employerName(url) || title.match(/ at (.+?) [—–|]/)?.[1] || origin(url),
      url,
      summary,
      english: "",
      topic: detectTopic(title),
      snippet: true,
      indexed: new Date().toISOString().slice(0, 10),
      ageMinutes: null,
      related: score !== 2,
    };
    hits.set(jobKey(hit), hit);
  }
  return {
    hits: [...hits.values()],
    searched: hits.size
      ? [
          ...new Set(
            [...hits.values()].map((h) =>
              employerName(h.url) ? employer : origin(h.url),
            ),
          ),
        ]
      : [custom],
    unavailable: [],
  };
}

export async function discover(
  term: string,
  city: string,
  site: string,
  signal: AbortSignal,
  progress: (r: SearchResult, pending: string[]) => void,
  preview: boolean,
  key: string,
): Promise<SearchResult> {
  if (!safeQuery(term, city)) throw Error("fields");
  if (site === custom) {
    try {
      return await tavily(term, city, key, signal);
    } catch (e) {
      signal.throwIfAborted();
      throw Error(
        e instanceof Error && ["key", "apiLimit"].includes(e.message)
          ? e.message
          : "api",
      );
    }
  }
  if (site === employer) {
    try {
      return await directory(term, city, signal);
    } catch {
      signal.throwIfAborted();
      throw Error("directory");
    }
  }
  if (site || !supportsDirectory(city))
    return searchBoards(term, city, site, signal, progress, preview);
  let local: SearchResult | undefined,
    latest: SearchResult | undefined,
    waiting = sourcesFor(city);
  function merge(boards: SearchResult) {
    if (!local?.hits.length) return boards;
    return {
      ...boards,
      searched: [employer, ...boards.searched],
      hits: [...local.hits, ...boards.hits],
    };
  }
  const catalogue = directory(term, city, signal)
    .then((r) => {
      local = r;
      if (!signal.aborted && r.hits.length)
        progress(
          merge(
            latest || { searched: sourcesFor(city), hits: [], unavailable: [] },
          ),
          waiting,
        );
    })
    .catch(() => {
      /* Individual employer directory can be offline. */
    });
  const boards = searchBoards(
    term,
    city,
    site,
    signal,
    (r, pending) => {
      latest = r;
      waiting = pending;
      progress(merge(r), pending);
    },
    preview,
  );
  const [remote] = await Promise.allSettled([boards, catalogue]);
  signal.throwIfAborted();
  if (remote.status === "fulfilled") return merge(remote.value);
  if (!local?.hits.length) throw remote.reason;
  return merge({
    hits: [],
    searched: sourcesFor(city),
    unavailable: sourcesFor(city),
    rateLimited: remote.reason?.message === "limit",
    indexFailed: true,
  });
}
