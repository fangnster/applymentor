import { hkCity, mainland, titleMatch } from "./jobMarkets";
import { employerName, detectTopic, origin, safeLink } from "./webJobs";
import {
  publicPosting,
  safeQuery,
  searchBoards,
  sourcesFor,
  type SearchResult,
  type Hit,
} from "./jobSearch";
import { boardMatches, expandBoardIndex, refreshBoardIndex } from "./boardIndex";
import { jobKey } from "./domesticJobs";

export const employer = "Employer";
export const custom = "Tavily";
export function postingLink(value: string) {
  if (!safeLink(value)) return "";
  if (employerName(value)) return value;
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
type Directory = {checked:string; jobs:unknown[]};
export type OfficialRole = {title:string;city:string;url:string;checked:number};
const bundled: Directory | null = typeof __PUBLIC_EMPLOYER_JOBS__ === "undefined" ? null : __PUBLIC_EMPLOYER_JOBS__;
let latest = bundled;
let cleanRows: OfficialRole[] | undefined;

// Only public, allowlisted detail URLs can be promoted to an employer match.
// A board-only search, pasted post or restored record must not trigger a lookup.
export function officialRolesVersion() {return latest && latest.checked + ":" + latest.jobs.length;}
export function officialRoles() {
  const stamp = Date.parse(latest?.checked ?? "");
  if (!Number.isFinite(stamp) || stamp > Date.now()+300000 || stamp < Date.now()-7*day ||
      !Array.isArray(latest?.jobs)) return [];
  if (!cleanRows) {
    cleanRows=[];
    for (const item of latest.jobs.slice(0,2000)) {
      const job=item as Partial<Record<"title"|"city"|"url"|"checked",string>>;
      if (!job || typeof job.title!=="string" || !job.title.trim() || job.title.length>250 ||
          typeof job.city!=="string" || typeof job.url!=="string" || !employerName(job.url)) continue;
      const checked = job.checked === undefined ? stamp : Date.parse(job.checked);
      if (Number.isFinite(checked) && checked<=stamp)
        cleanRows.push({title:job.title,city:job.city,url:job.url,checked});
    }
  }
  return cleanRows.filter(job=>job.checked>=Date.now()-7*day);
}

async function readDirectory(signal: AbortSignal) {
  // Distributed in the lazy seeker chunk, never the homepage or recruiter.
  // A tab left open across daily builds still requests the current file.
  const snapshot = latest;
  const age = snapshot ? Date.now() - Date.parse(snapshot.checked) : Infinity;
  // The lazy chunk is identical for all queries and installed offline.
  // Even an older build keeps its full catalogue if today's fetch fails.
  let fallback = snapshot;
  if (bundled && snapshot === bundled && age >= -300000 && age <= 7 * day) {
    try {
      const deadline = AbortSignal.any([signal, AbortSignal.timeout(2500)]);
      const extra = await Promise.race([
        import("./employerIndex"),
        new Promise<null>((resolve) => {
          if (deadline.aborted) resolve(null);
          else deadline.addEventListener("abort", () => resolve(null), { once: true });
        }),
      ]);
      if (extra) {
        expandBoardIndex(extra.boards);
        fallback = { checked: bundled.checked, jobs: bundled.jobs.concat(extra.default) };
      }
    } catch { /* A tab may be one release behind. Try the public JSON below. */ }
    signal.throwIfAborted();
  }
  if (bundled && fallback !== bundled && fallback?.jobs?.length && age >= -300000 && age < day)
    return fallback;
  const file=location.protocol==="file:" ?"https://fangnster.github.io/applymentor/employer-jobs.json":"./employer-jobs.json";
  try {
  const r = await fetch(file, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(4500)]),
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
    cache: "no-cache",
  });
  if (!r.ok) throw Error("directory");
  const fresh = await r.json();
  if (!Array.isArray(fresh?.jobs) || !fresh.jobs.length || !Number.isFinite(Date.parse(fresh.checked)) || Date.parse(fresh.checked)>Date.now()+300000 || Date.parse(fresh.checked)<Date.now()-7*day) throw Error("directory");
  return fresh;
  } catch (error) {
    // A mirror or a long-lived tab may lose access to the primary site.
    // Never reset the original per-vacancy timestamps or ignore cancellation.
    if (!signal.aborted && bundled && fallback && age >= -300000 && age <= 7*day) return fallback;
    throw error;
  }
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
  signal.throwIfAborted();
  if (latest !== data && (!latest || stamp >= Date.parse(latest.checked))) {
    latest=data;cleanRows=undefined;
  }
  return matchDirectory(term,city);
}

// This tenant lists Macau branches too. The board alone cannot verify city.
export function checkWorkLocation(url: string) {
  return url.startsWith("https://careers.pageuppeople.com/798/cw/en/job/");
}

function matchDirectory(term: string, city: string): SearchResult {
  const hits: Hit[] = [];
  const seen = new Set<string>();
  const hk = hkCity(city), market = mainland(city)?.cn;
  for (const job of officialRoles()) {
    if (
      seen.has(job.url) ||
      !(hk ? hkCity(job.city) : market && market === mainland(job.city)?.cn)
    )
      continue;
    const company = employerName(job.url),
      score = titleMatch(term, job.title);
    if (!company || !score) continue;
    seen.add(job.url);
    hits.push({
      title: job.title,
      company,
      city: job.city,
      url: job.url,
      summary: "",
      english: "",
      topic: detectTopic(job.title),
      indexed: new Date(job.checked).toISOString().slice(0, 10),
      ageMinutes: null,
      related: score !== 2,
    });
  }
  hits.sort((a,b) => Number(checkWorkLocation(a.url)) - Number(checkWorkLocation(b.url)));
  return { hits, searched: [employer], unavailable: [] };
}

// Read one public hiring board on explicit multi-source searches. Only a
// fixed board identifier leaves the browser. Neither the term nor a record
// from a scheduled feed participates in the request or response parsing.
async function readHiringBoard(tenant: string, term: string, city: string, parent: AbortSignal) {
  const signal = AbortSignal.any([parent, AbortSignal.timeout(4500)]);
  const response = await fetch("https://boards-api.greenhouse.io/v1/boards/" + tenant + "/jobs", {
    signal, credentials: "omit", referrerPolicy: "no-referrer", redirect: "error", cache: "no-store",
  });
  if (!response.ok) return [];
  const { jobs } = await response.json();
  signal.throwIfAborted();
  const hits = new Map<string, Hit>();
  const directAt = Date.now();
  const market = mainland(city)?.cn;
  if (!market || !Array.isArray(jobs)) return [];
  for (const row of jobs.slice(0, 3000)) {
    const title = row?.title, place = row?.location?.name, url = row?.absolute_url;
    if (!Number.isSafeInteger(row?.id) || row.id <= 0 ||
        url !== "https://job-boards.greenhouse.io/" + tenant + "/jobs/" + row.id ||
        typeof place !== "string" || mainland(place)?.cn !== market ||
        typeof title !== "string" || !title.trim() || title.length > 250 ||
        titleMatch(term, title) !== 2) continue;
    const company = employerName(url);
    if (company) hits.set(url, { url, title, company, city: place, summary: "", english: "",
      topic: detectTopic(title), related: false, ageMinutes: null, directAt,
      indexed: new Date(directAt).toISOString().slice(0,10) });
  }
  return [...hits.values()];
}

export async function discover(
  term: string,
  city: string,
  site: string,
  signal: AbortSignal,
  progress: (r: SearchResult, pending: string[]) => void,
  preview: boolean,
  key: string,
  allowBackup = false,
): Promise<SearchResult> {
  if (!safeQuery(term, city)) throw Error("fields");
  if (site === custom) {
    try {
      return await (await import("./backupJobs")).tavily(term, city, key, signal);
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
    if (bundled && !signal.aborted) {
      const initial = matchDirectory(term,city);
      if (initial.hits.length) progress(initial,[employer]);
    }
    try {
      return await directory(term, city, signal);
    } catch {
      signal.throwIfAborted();
      throw Error("directory");
    }
  }
  if (!supportsDirectory(city) || (site && !sourcesFor(city).includes(site)))
    return searchBoards(term, city, site, signal, progress, preview);
  const requested = site ? [site] : sourcesFor(city);
  let local: SearchResult | undefined;
  let current: SearchResult = {
    searched: requested,
    hits: [],
    unavailable: [],
  };
  let waiting = requested;
  let direct: Hit[] = [];
  let supplemental: Hit[] = [];
  let provider = "";
  const backup = new AbortController();
  const cn = !!mainland(city);
  const scheduled = () => boardMatches(term, city).filter(j => !site || origin(j.url) === site);
  let verified = scheduled();
  const signature = (j: Hit) => j.company + "|" + j.title.toLowerCase().replace(/\s+/g, "");
  const enough = () => !current.indexFailed && !current.rateLimited && !current.unavailable.includes(cn ? "猎聘" : "LinkedIn") && new Set(verified.map(signature)).size >= 3;
  const eligible = () =>
    allowBackup &&
    site !== "脉脉" &&
    (!site || current.indexFailed || current.unavailable.includes(site)) &&
    !enough() &&
    !signal.aborted &&
    !backup.signal.aborted &&
    !/[":@]|\bsite\s*:/i.test(term) &&
    current.hits.filter((h) => h.url && !h.related && !h.snippet).length < (cn ? 3 : 1);

  function merge(): SearchResult {
    const boards = verified.filter(j => j.boardUntil! > Date.now());
    const indexed = new Set(boards.map(jobKey));
    // Distinct IDs may still describe the same vacancy. Keep all links, but
    // put other employers ahead of repeats from the same scheduled board.
    const labels = new Set<string>();
    const repeats: Hit[] = [];
    const first = boards.filter(j => {
      const label = signature(j);
      if (!labels.has(label)) { labels.add(label); return true; }
      repeats.push(j);
      return false;
    });
    // Update matching cards in place while someone may be saving another one.
    const updates = new Map(direct.map(j => [jobKey(j), j]));
    const companies = (local?.hits || []).map(j => {
      const key = jobKey(j), replacement = updates.get(key);
      updates.delete(key);
      return replacement || j;
    });
    const regular = [...first, ...companies, ...updates.values(), ...repeats,
      ...current.hits.filter((hit) => !indexed.has(jobKey(hit)))];
    const known = new Set(regular.map(jobKey));
    return {
      ...current,
      searched: direct.length || local?.hits.length ? [employer, ...requested] : requested,
      hits: [...regular, ...supplemental.filter((h) => !known.has(jobKey(h)))],
    };
  }
  function show() {
    if (!signal.aborted)
      progress(merge(), provider ? [...waiting, provider] : waiting);
  }
  // Only load supplemental search code for an eligible manual search.
  // Module downloads must not hold completed local or primary results open.
  const loadBackup = () => import("./backupJobs").catch(() => null);
  function stopBackup() {
    if (!provider && !reserve) return;
    if (provider) supplemental = [];
    provider = "";
    backup.abort();
  }
  let reserve: Promise<void> | undefined;
  function startBackup() {
    if (reserve || !eligible()) return;
    reserve = (async () => {
      const cancel = AbortSignal.any([signal, backup.signal]);
      const deadline = AbortSignal.any([cancel, AbortSignal.timeout(2500)]);
      const module = await Promise.race([
        loadBackup(),
        new Promise<null>((resolve) =>
          deadline.addEventListener("abort", () => resolve(null), { once: true }),
        ),
      ]);
      if (!module || !eligible()) return;
      const hits = await module.backupSearch(term, city, cancel, (name, leads) => {
        if (cancel.aborted) return;
        if (leads) supplemental = leads;
        provider = name;
        show();
      }, site, verified.length > 0);
      provider = "";
      if (cancel.aborted) return;
      supplemental = hits;
      if (hits.length || waiting.length) show();
    })();
  }
  // A slow index cannot delay local cards. Give it a head start, then try
  // one backup at a time. Never repeat this on automatic refresh.
  const timer = allowBackup ? setTimeout(startBackup, cn ? 120 : 600) : undefined;
  // Show initial matches while loading the rest or refreshing an older feed.
  if (!site && bundled && latest) local = matchDirectory(term, city);
  if (local?.hits.length || verified.length) show();
  let finished = false;
  const update = refreshBoardIndex()?.then(() => {
    if (finished || signal.aborted) return;
    const before = verified;
    verified = scheduled();
    if (enough()) stopBackup();
    if (before.length || verified.length) show();
  });
  // The speculative HK snippets never survive the real list. If the
  // public index already provides three distinct direct matches, give
  // LinkedIn and JobsDB the connection instead. Still request both lists.
  const ready = local && local.hits.filter(
    (job) => !job.related && !checkWorkLocation(job.url),
  ).length >= 3;
  const market = mainland(city)?.cn;
  const tenant = market === "北京" ? "worldquant" :
    market === "上海" || market === "深圳" ? "flexport" : "";
  const hiring = !site && allowBackup && tenant && !signal.aborted && navigator.onLine &&
    !/[":@]|\bsite\s*:/i.test(term)
    ? readHiringBoard(tenant, term, city, signal).then(hits => {
        if (signal.aborted || !hits.length) return;
        direct = hits;
        show();
      }).catch(() => { /* A failed board cannot erase other matches. */ })
    : undefined;
  const catalogue = site ? undefined : directory(term, city, signal)
    .then((r) => {
      local = r;
      verified = scheduled();
      if (enough()) stopBackup();
      if (verified.length || r.hits.length || current.hits.length) show();
    })
    .catch(() => {
      /* Public boards can still return results. */
    });
  let failure: unknown;
  try {
    current = await searchBoards(
      term,
      city,
      site,
      signal,
      (r, pending) => {
        current = r;
        waiting = pending;
        if (!eligible()) stopBackup();
        show();
      },
      preview && !ready,
    );
  } catch (error) {
    signal.throwIfAborted();
    failure = error;
    current = {
      hits: [],
      searched: requested,
      unavailable: requested,
      rateLimited: error instanceof Error && error.message === "limit",
      indexFailed: true,
    };
  } finally {
    clearTimeout(timer);
  }
  waiting = [];
  if (!eligible()) stopBackup();
  else startBackup();
  if (current.hits.length) show();
  // On a fast provider failure give the fixed feed a chance to return.
  if (!verified.length && !current.hits.length) await update;
  await Promise.all([catalogue, reserve, hiring]);
  finished = true;
  signal.throwIfAborted();
  const result = merge();
  if (failure && !result.hits.length) throw failure;
  return result;
}
