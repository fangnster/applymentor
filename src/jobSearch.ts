import { hosted } from "./usage";
import { suggested } from "./practiceTracks";
import {
  mainland,
  mainlandLinks,
  maimaiList,
  domestic,
  hkCity,
  titleMatch,
} from "./jobMarkets";
import {
  combineChina,
  domesticQuery,
  indexedJobs,
  isDomesticPosting,
  jobKey,
  parseDomesticPage,
} from "./domesticJobs";
// Stateless reader for public result lists. Never pass a profile, saved record or arbitrary URL.
import {
  boardLinks,
  canonical,
  origin,
  searchTerm,
  type Listing,
  type T,
} from "./webJobs";
export const indexUrl = "https://mcp.parallel.ai/mcp";
export type Hit = Listing & {
  via?: "Tavily" | "Exa";
  detailRead?: boolean;
  related: boolean;
  ageMinutes: number | null;
  indexed: string;
  cachedAt?: number;
  // The request time for a direct ATS read is distinct from the date
  // supplied by an intermediary, which may predate this search.
  directAt?: number;
  older?: boolean;
  applySeen?: boolean;
  officialGateway?: boolean;
  acquiredAt?: number;
  boardCheckedAt?: number;
  boardUntil?: number;
  posted?: string;
};
export type SearchResult = {
  hits: Hit[];
  unavailable: string[];
  searched: string[];
  rateLimited?: boolean;
  indexFailed?: boolean;
  citiIssue?: "timeout" | "limit" | "network";
  linkedinIssue?: "timeout" | "network";
  listDeferred?: boolean;
  moreJobsDB?: boolean;
  maimaiPages?: number;
  maimaiNext?: number;
};
export const inHK = hkCity;
export function sourcesFor(city: string) {
  return inHK(city)
    ? ["LinkedIn", "JobsDB"]
    : mainland(city)
      ? [...domestic, "LinkedIn"]
      : ["LinkedIn"];
}
export function resultUrls(term: string, city: string, site: string) {
  const urls: string[] = [];
  for (const [name, url] of boardLinks(term, city)) {
    if (site && site !== name) continue;
    if (name === "JobsDB") {
      if (!inHK(city)) continue;
      // The relevance page and the date-sorted page often contain different openings.
      urls.push(url, url + "?sortmode=ListedDate");
    } else if (inHK(city)) {
      const key = encodeURIComponent(
        searchTerm(term)
          .toLowerCase()
          .replace(/[\s/]+/g, "-"),
      );
      urls.push("https://hk.linkedin.com/jobs/" + key + "-jobs?sortBy=DD");
    } else urls.push(url + "&sortBy=DD");
  }
  if (mainland(city))
    for (const [name, url] of mainlandLinks(term, city).slice(0, 2))
      if (!site || site === name) urls.push(url);
  return urls;
}
export const clean = (s: string) =>
  s
    .replace(/\\([\[\]_*])/g, "$1")
    .replace(/\[([^\]]+)\]\([^\n]*?\)(?=\s|$)/g, "$1")
    .replace(/^[*#\s]+/, "")
    .replace(/\s+/g, " ")
    .trim();
function minutes(block: string) {
  const age = block.match(
    /\b(\d+)\s*(minute|hour|day|week|month|year|min|[mhdwy])s?\s+ago\b/i,
  );
  if (!age) return null;
  const unit = age[2].toLowerCase();
  return (
    Number(age[1]) *
    (unit === "month"
      ? 43200
      : { m: 1, h: 60, d: 1440, w: 10080, y: 525600 }[unit[0]])
  );
}
export function ageLabel(j: Hit, t: T) {
  const m = j.ageMinutes;
  if (m == null) return t("Date unknown", "发布时间未知");
  const [n, label] =
    m >= 43200
      ? [43200, t("mo", "个月")]
      : m >= 10080
        ? [10080, t("wk", "周")]
        : m >= 1440
          ? [1440, t("d", "天")]
          : m >= 60
            ? [60, t("h", "小时")]
            : [1, t("min", "分钟")];
  return (
    t("Listed ", "原页标注 ") + Math.floor(m / n) + label + t(" ago", "前")
  );
}
// Extract only fixed fields from the index's Markdown. Never render provider HTML.
export function parsePage(
  body: string,
  source: string,
  term: string,
  city: string,
  indexed: string,
) {
  const linked = source === "LinkedIn";
  const card = linked
    ? /^\s*[*-] \[(.+?)\]\((https:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/jobs\/view\/[^?\s)]+)[^\n]*$/gm
    : /^\s*### \[(.+?)\]\(https:\/\/hk\.jobsdb\.com\/job\/(\d+)(?:[?)][^\n]*)$/gm;
  const starts = [...body.matchAll(card)].slice(0, 150);
  const hits: Hit[] = [];
  for (const [i, m] of starts.entries()) {
    let block = body
      .slice(m.index + m[0].length, starts[i + 1]?.index)
      .slice(0, 4500);
    block = block.split(
      /\n\s*(?:\[\]\(https:\/\/hk\.jobsdb\.com\/job\/|### Select a job|## (?:Similar|People also|More searches))/,
    )[0];
    const title = clean(m[1]).slice(0, 250);
    const url = linked
      ? m[2].split("#")[0]
      : "https://hk.jobsdb.com/job/" + m[2];
    if (
      !title ||
      !new RegExp("^" + source + "[0-9]+$").test(canonical(url)) ||
      /no longer accepting|position (?:is )?closed|job has expired|applications closed/i.test(
        block,
      )
    )
      continue;
    const companyLine = block.match(
      linked ? /^\s*####\s+(.+)$/m : /^\s*at\s+(.+)$/im,
    );
    const company = clean(
      companyLine?.[1]?.split("](")[0]?.replace(/^\[/, "") || "",
    ).slice(0, 250);
    if (!company) continue;
    const lines = block
      .slice(companyLine.index + companyLine[0].length)
      .split("\n")
      .map(clean)
      .filter(Boolean);
    const loc = linked
      ? lines[0]
      : lines.find((_, i) => /^This is a/i.test(lines[i - 1] || ""));
    const location = loc
      ?.replace(/\s+\d+ (?:hour|day|week|month)s? ago$/i, "")
      .replace(/^Hong Kong, Hong Kong SAR$/i, "Hong Kong");
    const place =
      location &&
      !/ago$|applicant|actively hiring|^https?:/i.test(location) &&
      location.length <= 95
        ? location
        : city;
    const mkt = mainland(city);
    if (
      linked &&
      mkt &&
      (!location ||
        !(
          location.includes(mkt.cn) ||
          location.toLowerCase().includes(mkt.en.toLowerCase())
        ))
    )
      continue;
    if (linked && inHK(city) && !/hong kong|香港/i.test(place)) continue;
    const description = linked
      ? ""
      : lines
          .filter(
            (v) =>
              v !== place &&
              !/^(This is |Listed |subClassification|classification:|Be an early|Expiring soon|Quick apply|https?:|\[|\d+\s*[mhdw] ago)/i.test(
                v,
              ),
          )
          .slice(0, 4)
          .join(" · ")
          .slice(0, 500);
    const score = titleMatch(term, title, description);
    if (!score) continue;
    hits.push({
      title,
      company,
      url,
      city: place,
      summary: description,
      english: "",
      topic: suggested({ title, summary: description }),
      related: score === 1,
      ageMinutes: minutes(block),
      indexed,
    });
  }
  return { hits, parsed: starts.length > 0 };
}
export type IndexedPage = {
  url: string;
  full_content: string;
  acquired_at: string;
  title: string;
};
function readResults(raw: string): any[] {
  const messages = raw
    .split(/\r?\n/)
    .filter((s) => s.startsWith("data:"))
    .map((l) => l.slice(5).trim())
    .filter((l) => l && l !== "[DONE]");
  const response = messages.length
    ? messages.map((l) => JSON.parse(l)).find((x) => x.id === 1)
    : JSON.parse(raw);
  if (response?.error || response?.result?.isError)
    throw Error(/rate.limit|quota|too many/i.test(raw) ? "limit" : "index");
  const parts = response?.result?.content;
  if (!Array.isArray(parts)) throw Error("format");
  return parts.flatMap((part) => {
    try {
      const rows = part.type === "text" ? JSON.parse(part.text).results : null;
      return Array.isArray(rows) ? rows : [];
    } catch {
      return [];
    }
  });
}
function readIndex(raw: string, urls: string[], now: number) {
  const entries: IndexedPage[] = [];
  for (const result of readResults(raw)) {
    if (
      !result ||
      !urls.includes(result.url) ||
      typeof result.full_content !== "string"
    )
      continue;

    const stamp = Date.parse(result.acquired_at);
    if (
      !Number.isFinite(stamp) ||
      stamp > now + 86400000 ||
      now - stamp > 7 * 86400000
    )
      continue;
    entries.push(result);
  }
  return entries;
}
export function decodePages(
  raw: string,
  urls: string[],
  term: string,
  city: string,
  now = Date.now(),
): SearchResult {
  const mmPages = new Set<string>();
  let lastPage = 0,
    lastPageCount = 0;
  const parsed = new Set<string>(),
    byId = new Map<string, Hit>();
  const searched = [...new Set(urls.map(origin))];
  for (const result of readIndex(raw, urls, now)) {
    const source = origin(result.url),
      stamp = Date.parse(result.acquired_at);
    const day = new Date(stamp).toISOString().slice(0, 10);
    const { hits, parsed: ok } = domestic.includes(source)
      ? parseDomesticPage(
          result.full_content,
          source,
          term,
          city,
          day,
          result.url,
        )
      : parsePage(result.full_content, source, term, city, day);
    if (ok && source === "脉脉") {
      const page = Number(new URL(result.url).searchParams.get("page") || 1);
      const footer = result.full_content.match(
        /第\s*(\d+)\s*页[，,]\s*共\s*(\d+)\s*页/,
      );
      if (footer && Number(footer[1]) !== page) continue;
      mmPages.add(result.url);
      if (page > lastPage) {
        lastPage = page;
        lastPageCount = footer ? Math.min(Number(footer[2]), 1000) : page;
      }
    }
    if (
      ok ||
      /\b(no jobs found|0 jobs found|no matching jobs)\b/i.test(
        result.full_content,
      )
    )
      parsed.add(source);
    for (const hit of hits) {
      const id = jobKey(hit),
        old = byId.get(id);
      if (
        !old ||
        old.indexed < hit.indexed ||
        (old.ageMinutes === null && hit.ageMinutes !== null)
      )
        byId.set(id, { ...hit, acquiredAt: stamp });
    }
  }
  const freshness = (j: Hit) =>
    j.ageMinutes === null ? 0 : Date.parse(j.indexed) - j.ageMinutes * 60000;
  return {
    ...(mmPages.size
      ? {
          maimaiPages: mmPages.size,
          maimaiNext: lastPage < lastPageCount ? lastPage + 1 : undefined,
        }
      : {}),
    hits: [...byId.values()].sort((a, b) => freshness(b) - freshness(a)),
    searched,
    unavailable: searched.filter((s) => !parsed.has(s)),
  };
}
export function safeQuery(term: string, city: string) {
  return (
    !!searchTerm(term) &&
    !!city.trim() &&
    !/@|https?:|\d{7}|[\r\n]|(?:\d[() .-]*){8}/i.test(term + " " + city)
  );
}
async function maimaiBatch(
  term: string,
  city: string,
  start: number,
  signal: AbortSignal,
) {
  if (!mainland(city) || !Number.isInteger(start) || start < 1 || start > 1000)
    throw Error("fields");
  const pages = Array.from({ length: Math.min(6, 1001 - start) }, (_, i) =>
    maimaiList(city, start + i),
  );
  return decodePages(await lookup(pages, signal), pages, term, city);
}
export async function extendBoard(
  previous: SearchResult,
  term: string,
  city: string,
  signal: AbortSignal,
) {
  if (previous.moreJobsDB && inHK(city) && safeQuery(term, city)) {
    const urls = resultUrls(term, city, "JobsDB").slice(1);
    const batch = decodePages(await lookup(urls, signal), urls, term, city);
    if (batch.unavailable.length) throw Error("unavailable");
    return { ...previous, hits: combineChina([previous, batch], previous.searched).hits,
      moreJobsDB: false, unavailable: previous.unavailable.filter(s => s !== "JobsDB") };
  }
  if (!previous.maimaiNext) throw Error("fields");
  const batch = await maimaiBatch(term, city, previous.maimaiNext, signal);
  if (!batch.maimaiPages) throw Error("network");
  const combined = combineChina([previous, batch], previous.searched);
  return {
    ...combined,
    maimaiPages: (previous.maimaiPages || 0) + batch.maimaiPages,
    maimaiNext: batch.maimaiNext,
  };
}
// Keep one source slot. Only hedge a slow read when the queue has spare
// capacity. Both URLs describe the same public search, never a member page.
async function linkedInList(
  primary: string,
  term: string,
  city: string,
  parent: AbortSignal,
  canRetry: (parallel: boolean) => boolean,
): Promise<SearchResult> {
  const alternate = inHK(city)
    ? "https://www.linkedin.com/jobs/search/?" +
      new URLSearchParams({
        keywords: searchTerm(term),
        location: "Hong Kong",
        sortBy: "DD",
      })
    : primary.replace(/&sortBy=DD$/, "");
  const stop = new AbortController();
  const deadline = AbortSignal.timeout(20000);
  const signal = AbortSignal.any([parent, stop.signal, deadline]);
  async function read(url: string) {
    const raw = await lookup([url], signal);
    const result = decodePages(raw, [url], term, city);
    // A page with zero matches is still a successful answer.
    if (result.unavailable.length) throw Error("unreadable");
    return result;
  }
  let timer: ReturnType<typeof setTimeout>;
  try {
    const first = read(primary);
    const slow = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), 5500);
    });
    try {
      const ready = await Promise.race([first, slow]);
      if (ready) return ready;
    } catch (err) {
      // A CORS-hidden quota rejection also looks like a TypeError.
      // Only retry explicit transient server responses.
      if (
        signal.aborted ||
        !canRetry(false) ||
        !(err instanceof Error && err.message === "upstream")
      )
        throw err;
      return await read(alternate);
    }
    if (!canRetry(true)) return await first;
    // A fast stale or malformed page must not beat a slower usable list.
    return await Promise.any([first, read(alternate)]);
  } catch (err) {
    parent.throwIfAborted();
    const errors = err instanceof AggregateError ? err.errors : [err];
    const reasons = errors.map((e) => e?.message);
    if (reasons.includes("limit")) throw Error("limit");
    if (deadline.aborted) throw Error("timeout");
    if (reasons.includes("unreadable"))
      return { hits: [], searched: ["LinkedIn"], unavailable: ["LinkedIn"] };
    throw errors[0];
  } finally {
    clearTimeout(timer);
    stop.abort();
  }
}

// A blocked 429 may appear as a generic TypeError. Never claim a specific
// reset time for that case. Store deadlines only, not searches or responses.
const backoffKey = "applymentor.backoff.Parallel";
let resume = 0;
function deferIndex(until: number) {
  resume = Math.max(resume, until);
  try { sessionStorage.setItem(backoffKey, String(resume)); } catch {}
}
function cooling() {
  try {
    const n = Number(sessionStorage.getItem(backoffKey));
    if (Number.isSafeInteger(n)) resume = Math.max(resume, n);
  } catch {}
  return Date.now() < resume;
}

export async function searchBoards(
  term: string,
  city: string,
  site: string,
  signal: AbortSignal,
  progress?: (partial: SearchResult, waiting: string[]) => void,
  allowPreview = true,
): Promise<SearchResult> {
  const china = mainland(city);
  const requested = sourcesFor(city).filter((name) => !site || site === name);
  if (
    !requested.length ||
    !safeQuery(term, city) ||
    (china && /[":@]|\bsite\s*:/i.test(term))
  )
    throw Error("fields");

  if (cooling()) throw Error("cooling");
  const timeout = AbortSignal.timeout(31000);
  const limit = AbortSignal.any([signal, timeout]);
  const tasks: { source: string; run: () => Promise<SearchResult> }[] = [];
  const urls = resultUrls(term, city, site);
  // Keep the index tasks as a fallback. Detail links from full lists
  // get first use of the connection, ahead of search snippets.
  for (const name of ["前程无忧", "BOSS 直聘"]) {
    if (!requested.includes(name)) continue;
    tasks.push({
      source: name,
      run: () =>
        callIndex("web_search", domesticQuery(name, term, city), limit).then(
          (raw) => {
            const hits = indexedJobs(
              readResults(raw),
              name,
              term,
              city,
              new Date().toISOString().slice(0, 10),
            );
            return {
              searched: [name],
              hits,
              unavailable: hits.length ? [] : [name],
            };
          },
        ),
    });
  }
  // Isolate slow boards. Only group pages from the same site (e.g. the
  // two JobsDB sort orders). 51job already has a fast index task above.
  for (const source of requested
    .slice()
    .sort((a, b) => Number(a === "前程无忧") - Number(b === "前程无忧"))) {
    if (source === "脉脉") {
      tasks.push({ source, run: () => maimaiBatch(term, city, 1, limit) });
      continue;
    }
    const batch = urls.filter((url) => origin(url) === source);
    // On public sites defer the second sort order until requested.
    // Do not queue a second quota-consuming call on a blocked connection.
    if (hosted && source === "JobsDB" && batch.length === 2) {
      tasks.push({ source, run: async () => {
        const urls = batch.slice(0, 1);
        const result = decodePages(await lookup(urls, limit), urls, term, city);
        if (!result.hits.some(j => !j.related)) {
          const latest = batch.slice(1);
          try {
            return combineChina([result, decodePages(await lookup(latest, limit), latest, term, city)], [source]);
          } catch (err) {
            if (!result.hits.length || limit.aborted || err instanceof TypeError ||
                (err instanceof Error && err.message === "limit")) throw err;
          }
        }
        return { ...result, moreJobsDB: true };
      }});
      continue;
    }
    // The 51job list parser can only produce leads without detail URLs.
    // Keep its separate detail search. Defer only the last, list-only call
    // once an actual board has returned a match, never on a single-site search.
    if (hosted && !site && source === "前程无忧" && batch.length) {
      tasks.push({ source, run: async () => {
        if (groups.some(g => g.hits.some(h => h.url && !h.related && !h.snippet))) {
          listDeferred = true;
          return { hits: [], unavailable: [source], searched: [source] };
        }
        return decodePages(await lookup(batch, limit), batch, term, city);
      }});
      continue;
    }
    if (batch.length)
      tasks.push({
        source,
        run: async () =>
          source === "LinkedIn"
            ? linkedInList(
                batch[0],
                term,
                city,
                limit,
                (parallel) =>
                  !rateLimited &&
                  !opaqueFailure &&
                  navigator.onLine &&
                  (!parallel || pending.size < 4),
              )
            : decodePages(await lookup(batch, limit), batch, term, city),
      });
  }
  if (!tasks.length) throw Error("fields");
  let listDeferred = false;
  const groups: SearchResult[] = [];
  const pending = new Set(tasks);
  let rateLimited = false,
    opaqueFailure = false;
  let failure: unknown;
  let linkedinIssue: SearchResult["linkedinIssue"];
  function snapshot() {
    const result = combineChina(groups, requested);
    if (listDeferred) result.listDeferred = true;
    if (groups.some(g => g.moreJobsDB)) result.moreJobsDB = true;
    if (rateLimited) result.rateLimited = true;
    if (linkedinIssue) result.linkedinIssue = linkedinIssue;
    return result;
  }
  // Race a small, speculative index request against the full HK lists.
  // It cannot extend the search, count as a working board or enter the cache.
  const preview = new AbortController();
  let suggestions: Hit[] = [];
  function startPreview() {
    if (
      allowPreview &&
      progress &&
      inHK(city) &&
      requested.includes("LinkedIn") &&
      !/[":@]|\bsite\s*:/i.test(term)
    ) {
      const key = searchTerm(term);
      const month = new Date().toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      });
      const queries = ["site:hk.linkedin.com " + key + " Hong Kong"];
      if (requested.includes("JobsDB"))
        queries.unshift("site:hk.jobsdb.com " + key + " Hong Kong " + month);
      void callIndex(
        "web_search",
        {
          search_queries: queries,
          objective:
            "Current Hong Kong " +
            key +
            " vacancies posted in the past week on " +
            (requested.includes("JobsDB") ? "JobsDB or LinkedIn" : "LinkedIn") +
            ". Include dated lists with individual job links.",
        },
        AbortSignal.any([limit, preview.signal, AbortSignal.timeout(5000)]),
      )
        .then(async (raw) => {
          const { hkPreview } = await import("./jobDetails");
          if (preview.signal.aborted || limit.aborted) return;
          const hits = hkPreview(readResults(raw), term);
          const shown = new Set<string>();
          suggestions = hits.filter((hit) => {
            const key = jobKey(hit);
            if (shown.has(key)) return false;
            shown.add(key);
            return true;
          });
          if (suggestions.length)
            progress(
              { hits: suggestions, searched: requested, unavailable: [] },
              requested,
            );
        })
        .catch((err) => {
          if (preview.signal.aborted || limit.aborted) return;
          if (err instanceof Error && err.message === "limit")
            rateLimited = true;
          if (err instanceof TypeError) opaqueFailure = true;
        });
    }
  }
  // Up to four in flight, including the smaller queries. Do not start
  // queued requests after a quota error, cancellation or the shared deadline.
  const queue = tasks.slice();
  // Keep the original four mainland tasks and quota cap. Start the two
  // board reads first, before competing snippets on a slow connection.
  if (china) {
    const first = (s: string) => s === "猎聘" || s === "脉脉";
    queue.sort((a, b) => Number(first(b.source)) - Number(first(a.source)));
  }
  if (hosted && inHK(city))
    queue.sort((a,b) => Number(b.source === "JobsDB") - Number(a.source === "JobsDB"));
  async function worker() {
    while (!limit.aborted && !rateLimited && !opaqueFailure) {
      const task = queue.shift();
      if (!task) return;
      try {
        groups.push(await task.run());
      } catch (err) {
        failure = err;
        if (err instanceof TypeError) opaqueFailure = true;
        if (err instanceof Error && err.message === "limit") rateLimited = true;
        else if (task.source === "LinkedIn") {
          if (
            timeout.aborted ||
            (err instanceof Error && err.message === "timeout")
          )
            linkedinIssue = "timeout";
          else if (
            err instanceof TypeError ||
            (err instanceof Error && err.message === "upstream")
          )
            linkedinIssue = "network";
        }
      }
      pending.delete(task);
      if (signal.aborted || !pending.size || !progress) continue;
      const waiting = [...new Set([...pending].map((t) => t.source))];
      const partial = snapshot();
      // A site with a pending list or index is not yet unavailable.
      partial.unavailable = partial.unavailable.filter(
        (name) => !waiting.includes(name),
      );
      if (partial.hits.length) preview.abort();
      // Keep the preliminary cards stable while their board is still in flight.
      if (suggestions.length && waiting.includes("LinkedIn"))
        partial.hits = [...suggestions, ...partial.hits];
      progress(partial, waiting);
    }
  }
  // On public pages give a single real lookup the first connection. A fast
  // rejection stops the rest. Don't let a slow board block independent lists.
  const workers = [worker()];
  if (hosted && tasks.length > 1) {
    let timer: ReturnType<typeof setTimeout>;
    await Promise.race([workers[0], new Promise<void>(r => { timer = setTimeout(r, 350); })]);
    clearTimeout(timer);
  }
  while (workers.length < Math.min(hosted ? 2 : 4, tasks.length)) workers.push(worker());
  if (!hosted) startPreview();
  await Promise.all(workers);
  preview.abort();
  signal.throwIfAborted();
  if (!groups.length) {
    if (opaqueFailure && navigator.onLine && !timeout.aborted)
      deferIndex(Date.now() + 300000);
    if (rateLimited || timeout.aborted)
      throw Error(rateLimited ? "limit" : "timeout");
    throw failure;
  }
  return snapshot();
}
function lookup(urls: string[], signal: AbortSignal) {
  return callIndex(
    "web_fetch",
    { urls, full_content: true, allow_live_fetch: true },
    signal,
  );
}
async function callIndex(
  name: "web_fetch" | "web_search",
  args: Record<string, unknown>,
  signal: AbortSignal,
) {
  if (cooling()) throw Error("cooling");
  const response = await fetch(indexUrl, {
    method: "POST",
    priority: name === "web_fetch" ? "high" : "auto",
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name,
        arguments: args,
      },
    }),
  });
  if (response.status === 429) {
    const value = response.headers.get("Retry-After") || "";
    const until = /^\d+$/.test(value) ? Date.now() + Number(value)*1000 : Date.parse(value);
    if (Number.isSafeInteger(until) && until > Date.now()) deferIndex(until);
    else if (hosted) deferIndex(Date.now() + 300000);
  }
  if (!response.ok)
    throw Error(
      response.status === 429
        ? "limit"
        : response.status >= 500 || response.status === 408
          ? "upstream"
          : "index",
    );
  return indexBody(response, name === "web_fetch");
}

// Parallel repeats its complete text result as structuredContent. Only
// skip that second copy for a successful extract with matching extraction
// IDs. Unrecognised layouts and non-extract providers use the full event.
function completeExtract(data: string, start: number, from: number) {
  const marker = ',"structuredContent":{"extract_id":"';
  const at = data.indexOf(marker, Math.max(start, from - 120));
  if (at < 0 || !data.startsWith("data:", start)) return;
  const id = data
    .slice(at + marker.length, at + marker.length + 85)
    .match(/^(extract_[a-z0-9_-]{1,70})"/i)?.[1];
  if (!id) return;
  const line = data.slice(start, at) + "}}";
  try {
    const message = JSON.parse(line.slice(5));
    const result = message?.result;
    if (
      message?.id !== 1 ||
      message.jsonrpc !== "2.0" ||
      message.error ||
      result?.isError !== false ||
      !Array.isArray(result.content) ||
      result.content.length !== 1 ||
      result.content[0]?.type !== "text"
    )
      return;
    const body = JSON.parse(result.content[0].text);
    if (body?.extract_id === id && Array.isArray(body.results)) return line;
  } catch {
    // Partial content cannot be used as a list.
  }
}

// The index can keep an SSE connection open after its JSON-RPC reply.
// Read through the matching event, not until the socket is closed.
export async function indexBody(response: Response, extract = false) {
  if (
    !response.body ||
    !response.headers.get("content-type")?.includes("text/event-stream")
  ) {
    const text = await response.text();
    if (text.length > 3000000) throw Error("format");
    return text;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let data = "",
    start = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      const previous = data.length;
      data += decoder.decode(value, { stream: !done });
      if (data.length > 3000000) throw Error("format");
      if (done) return data;
      let end: number;
      while ((end = data.indexOf("\n", start)) !== -1) {
        const line = data.slice(start, end).trimEnd();
        start = end + 1;
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        const message = JSON.parse(payload);
        if (message?.id === 1 && (message.result || message.error)) return line;
      }
      if (extract) {
        const ready = completeExtract(data, start, previous);
        if (ready) return ready;
      }
    }
  } finally {
    void reader.cancel().catch(() => {});
  }
}

// Detail requests only accept canonical public job URLs generated by this module.
export function publicPosting(url: string) {
  return (
    isDomesticPosting(url) ||
    /^https:\/\/hk\.jobsdb\.com\/job\/\d+$/.test(url) ||
    /^https:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/jobs\/view\/(?:[\w%.-]+-)?\d+$/.test(
      url,
    )
  );
}
export async function readRequirements(url: string, signal: AbortSignal) {
  return (await readPosting(url, signal)).text;
}

export async function readPosting(url: string, signal: AbortSignal) {
  if (!publicPosting(url)) throw Error("url");
  const [page] = readIndex(await lookup([url], signal), [url], Date.now());
  if (!page) throw Error("unavailable");
  return (await import("./jobDetails")).postingText(url, page);
}
