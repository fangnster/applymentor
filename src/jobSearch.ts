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
  related: boolean;
  ageMinutes: number | null;
  indexed: string;
};
export type SearchResult = {
  hits: Hit[];
  unavailable: string[];
  searched: string[];
};
export const inHK = (city: string) =>
  /^(香港|香港特別行政區|香港特别行政区|hk|hong kong|hong kong sar)$/i.test(
    city.trim(),
  );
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
      urls.push("https://hk.linkedin.com/jobs/" + key + "-jobs");
    } else urls.push(url + "&sortBy=DD");
  }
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
function relevance(
  term: string,
  title: string,
  company: string,
  detail: string,
) {
  const words = searchTerm(term).toLowerCase().split(/\s+/).filter(Boolean);
  const label = title.toLowerCase();
  if (words.every((w) => label.includes(w))) return 2;
  if (
    words.length === 2 &&
    words.includes("credit") &&
    words.includes("analyst")
  ) {
    if (/信用分析|信[貸贷]分析|信用研究/.test(title)) return 2;
    if (
      /credit|信[貸贷用]|fixed income|債券|债券|固收/.test(
        title.toLowerCase(),
      ) ||
      /credit (analys|research)/i.test(detail)
    )
      return 1;
    return 0;
  }
  return words.every((w) => (label + " " + detail.toLowerCase()).includes(w))
    ? 1
    : 0;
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
    const score = relevance(term, title, company, description);
    if (!score) continue;
    hits.push({
      title,
      company,
      url,
      city: place,
      summary: description,
      english: "",
      topic: detectTopic(title + " " + description),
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
function readIndex(raw: string, urls: string[], now: number) {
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
  const entries: IndexedPage[] = [];
  for (const part of parts) {
    if (part.type !== "text") continue;
    let pages;
    try {
      pages = JSON.parse(part.text).results;
    } catch {
      continue;
    }
    if (!Array.isArray(pages)) continue;
    for (const result of pages) {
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
  const parsed = new Set<string>(),
    byId = new Map<string, Hit>();
  const searched = [...new Set(urls.map(origin))];
  for (const result of readIndex(raw, urls, now)) {
    const source = origin(result.url),
      stamp = Date.parse(result.acquired_at);
    const day = new Date(stamp).toISOString().slice(0, 10);
    const { hits, parsed: ok } = parsePage(
      result.full_content,
      source,
      term,
      city,
      day,
    );
    if (
      ok ||
      /\b(no jobs found|0 jobs found|no matching jobs)\b/i.test(
        result.full_content,
      )
    )
      parsed.add(source);
    for (const hit of hits) {
      const id = canonical(hit.url),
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
export async function searchBoards(
  term: string,
  city: string,
  site: string,
  signal: AbortSignal,
) {
  if (!safeQuery(term, city)) throw Error("fields");
  const urls = resultUrls(term, city, site);
  if (!urls.length) throw Error("fields");
  return decodePages(await lookup(urls, signal), urls, term, city);
}
async function lookup(urls: string[], signal: AbortSignal) {
  const response = await fetch(indexUrl, {
    method: "POST",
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
        name: "web_fetch",
        arguments: { urls, full_content: true, allow_live_fetch: true },
      },
    }),
  });
  if (!response.ok) throw Error(response.status === 429 ? "limit" : "index");
  const data = await response.text();
  if (data.length > 3000000) throw Error("format");
  return data;
}

// Detail requests only accept canonical public job URLs generated by this module.
export function publicPosting(url: string) {
  return (
    /^https:\/\/hk\.jobsdb\.com\/job\/\d+$/.test(url) ||
    /^https:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/jobs\/view\/(?:[\w%.-]+-)?\d+$/.test(
      url,
    )
  );
}
export async function readRequirements(url: string, signal: AbortSignal) {
  if (!publicPosting(url)) throw Error("url");
  const [page] = readIndex(await lookup([url], signal), [url], Date.now());
  if (!page) throw Error("unavailable");
  const body = page.full_content;
  if (
    /no longer accepting applications|this job has expired|this job is no longer available|applications (?:are )?closed/i.test(
      body,
    )
  )
    throw Error("closed");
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
  return description;
}
