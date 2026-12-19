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
  detectTopic,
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
  linkedinIssue?: "timeout" | "network";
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
const clean = (s: string) =>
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
      : lines.find((v, i) => /^This is a/i.test(lines[i - 1] || ""));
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
type IndexedPage = {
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
        byId.set(id, hit);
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
export async function extendMaimai(
  previous: SearchResult,
  term: string,
  city: string,
  signal: AbortSignal,
) {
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
// A search snippet has no reliable acquisition date. Require matching
// metadata and a visible application link, never infer a publication date.
function hkPreview(raw: string, term: string): Hit[] {
  const hits: Hit[] = [];
  for (const row of readResults(raw).slice(0, 16)) {
    if (
      typeof row?.url !== "string" ||
      typeof row.title !== "string" ||
      !Array.isArray(row.excerpts)
    )
      continue;
    const url = row.url.split(/[?#]/)[0].replace(/\/$/, "");
    if (
      !/^https:\/\/(?:hk|www)\.linkedin\.com\/jobs\/view\/(?:[\w%.-]+-)?\d+$/.test(
        url,
      ) ||
      url.length > 2048
    )
      continue;
    const m = row.title.match(
      /^(.{1,250}?) at (.{1,250}?) [—–] ([^|]{1,140}Hong Kong(?: SAR)?|Hong Kong(?: SAR)?) \| LinkedIn(?: Jobs)?$/i,
    );
    if (!m || titleMatch(term, m[1], "") !== 2) continue;
    const body = row.excerpts
      .filter((v: unknown) => typeof v === "string")
      .join("\n")
      .slice(0, 12000);
    if (
      /no longer accepting|closed|expired|not accepting|已停止招聘|已下架/i.test(
        body,
      )
    )
      continue;
    const header = body.match(
      /^#{1,3} ([^\n]+)\s+(?:#### )?\[([^\]]+)\]\(https:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/company\/[^)]+\) ([^\n]+)/m,
    );
    if (
      !header ||
      !/\bApply\b/i.test(body) ||
      !/Hong Kong/i.test(header[3]) ||
      clean(header[1]) !== clean(m[1]) ||
      clean(header[2]) !== clean(m[2])
    )
      continue;
    hits.push({
      title: clean(m[1]),
      company: clean(m[2]),
      city: clean(m[3]),
      url,
      summary: "",
      english: "",
      topic: detectTopic(m[1]),
      related: false,
      ageMinutes: null,
      indexed: new Date().toISOString().slice(0, 10),
      snippet: true,
    });
  }
  return hits;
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
  const groups: SearchResult[] = [];
  const pending = new Set(tasks);
  let rateLimited = false,
    opaqueFailure = false;
  let failure: unknown;
  let linkedinIssue: SearchResult["linkedinIssue"];
  function snapshot() {
    const result = combineChina(groups, requested);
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
        .then((raw) => {
          if (preview.signal.aborted || limit.aborted) return;
          const hits = hkPreview(raw, term);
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
    await Promise.race([workers[0], new Promise<void>(r => { timer = setTimeout(r, 1500); })]);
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
  const body = page.full_content;
  // Never import the contact card above a Maimai job description.
  const header =
    origin(url) === "脉脉"
      ? [
          body.match(/^# ([^\n]{1,160})$/m)?.[1] || "",
          body.match(/^## 公司信息\s+### ([^\n]{1,100})/m)?.[1] || "",
          body.match(
            /^([\u3400-\u9fff]{2,10})\s*·[^\n]*(?:学历不限|本科|专科|大专|硕士|博士)/m,
          )?.[1],
        ].join("\n")
      : body.slice(0, 4000);
  const heading =
    typeof page.title === "string" ? page.title.slice(0, 350) : "";
  if (
    /no longer accepting applications|this job has expired|this job is no longer available|applications (?:are )?closed/i.test(
      body,
    )
  )
    throw Error("closed");
  if (isDomesticPosting(url)) {
    if (
      /职位已关闭|已停止招聘|已下线|已下架|职位已过期|不再接受|已招满|停止招聘|职位不存在/.test(
        body,
      )
    )
      throw Error("closed");
    const start = body.search(
      /职位描述|工作内容|工作职责|岗位职责|职位职责|岗位要求|任职要求|job description|responsibilities/i,
    );
    if (
      start < 0 ||
      /验证码登录|Access Verification|安全验证|完成安全检查/i.test(
        body.slice(0, start),
      )
    )
      throw Error("unavailable");
    const text = body
      .slice(start)
      .split(
        /职位地址|公司信息|企业介绍|公司简介|相似职位|更多职位|工作地址|工商信息|其他职位|举报该职位/,
      )[0]
      .split("\n")
      .map((l) => clean(l).replaceAll("\\.", "."))
      .filter((l) => l && !/微信|扫码|https?:|联系电话|@|\d{11}/i.test(l))
      .join("\n")
      .slice(0, 6000);
    if (text.length < 70) throw Error("unavailable");
    return { text, header, heading };
  }
  const part = body.split(
    /(?:## (?:Unlock job insights|Company profile|Similar jobs|People also viewed|Report this job)|### Seniority level|To apply,|Data held by the Bank|All information provided by applicants)/i,
  )[0];
  const lines = part
    .split("\n")
    .map(clean)
    .filter(
      (l) =>
        l.length > 14 &&
        !/https?:|^\[|report this job|^sign in|^apply|join to|^see who |^get ai|^use ai|tailor my resume|applicants$|^(?:\d+ (?:week|day|hour|month)s? ago|posted )/i.test(
          l,
        ),
    );
  const start = lines.findIndex(
    (l) =>
      /responsibilities|job description|duties|job summary|岗位职责|工作職責/i.test(
        l,
      ) || l.length >= 60,
  );
  const description = lines
    .slice(start)
    .join("\n")
    .replaceAll("**", "")
    .slice(0, 6000);
  if (start < 0 || description.length < 85) throw Error("unavailable");
  return { text: description, header, heading };
}
