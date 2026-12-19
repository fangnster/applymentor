import { indexedJobs, jobKey } from "./domesticJobs";
import { hkCity, mainland, roleWords, titleMatch } from "./jobMarkets";
import {
  resultUrls,
  indexBody,
  publicPosting,
  type SearchResult,
  type Hit,
} from "./jobSearch";
import { employer, custom, postingLink } from "./extraJobs";
import {
  isHkJobList,
  employerName,
  hosts,
  detectTopic,
  origin,
} from "./webJobs";

type Provider = "Tavily" | "Exa";
type Row = { url: string; title: string; content: string };
// Only store deadlines, never queries, URLs, credentials or results.
const cooling = new Map<Provider, number>();
function pause(provider: Provider, until: number) {
  cooling.set(provider, until);
  try {
    sessionStorage.setItem("applymentor.backoff." + provider, String(until));
  } catch {
    /* In-memory deadline still applies. */
  }
}
function isPaused(provider: Provider) {
  let until = cooling.get(provider) || 0;
  try {
    const stored = Number(
      sessionStorage.getItem("applymentor.backoff." + provider),
    );
    if (Number.isSafeInteger(stored)) until = Math.max(until, stored);
  } catch {
    /* Storage is optional. */
  }
  return Date.now() < until;
}

// Exa MCP returns plain text records, one or more per content part.
// Only accept an explicit paired Title/URL header, never links in highlights.
function exaParts(raw: string) {
  const event = raw
    .split(/\r?\n/)
    .find((s) => s.startsWith("data:") && /"id"\s*:\s*1\b/.test(s));
  const reply = JSON.parse(event ? event.slice(5) : raw);
  if (
    reply?.id !== 1 ||
    reply.error ||
    reply.result?.isError ||
    !Array.isArray(reply.result?.content)
  )
    return [];
  return reply.result.content.slice(0, 10);
}
function exaRows(raw: string): Row[] {
  const rows: Row[] = [];
  for (const part of exaParts(raw)) {
    if (part?.type !== "text" || typeof part.text !== "string") continue;
    for (const item of part.text.split(/\r?\n(?=Title: )/).slice(0, 10)) {
      const header = item
        .trim()
        .match(
          /^Title: ([^\r\n]{1,350})\r?\nURL: (https:\/\/[^\s]{1,2048})(?:\s|$)/,
        );
      if (header)
        rows.push({
          title: header[1],
          url: header[2],
          content: item.slice(header[0].length),
        });
    }
  }
  return rows;
}

// Relative labels describe an indexed snapshot, not a publication date.
function oldUpdate(meta: string) {
  const days = meta.match(/(\d+)天前更新/);
  if (days) return Number(days[1]) > 30;
  const stamp = meta.match(/(?:(\d{4})年)?(\d{1,2})月(\d{1,2})日更新/);
  if (!stamp) return false;
  const date = new Date();
  const year = Number(stamp[1]) || date.getFullYear();
  date.setFullYear(year, Number(stamp[2]) - 1, Number(stamp[3]));
  if (
    date.getMonth() + 1 !== Number(stamp[2]) ||
    date.getDate() !== Number(stamp[3])
  )
    return true;
  if (date.getTime() > Date.now() + 86400000) {
    if (stamp[1]) return true;
    date.setFullYear(year - 1);
  }
  return Date.now() - date.getTime() > 30 * 86400000;
}

function unpack(
  rows: Row[],
  provider: Provider,
  term: string,
  city: string,
): Hit[] {
  const region = mainland(city);
  const matches = new Map<string, Hit>();
  for (const row of rows.slice(0, 12)) {
    if (
      typeof row?.url !== "string" ||
      typeof row.title !== "string" ||
      row.url.length > 2048
    )
      continue;
    const url = row.url
      .split(/[?#]/)[0]
      .replace(/\/$/, "")
      .replace(/^https:\/\/m\.liepin\.com\//, "https://www.liepin.com/");
    const finance =
      /^https:\/\/www\.efinancialcareers\.hk\/jobs-Hong_Kong-Hong_Kong-[\w-]{2,200}\.id\d{5,12}$/.test(
        url,
      );
    if (!finance && !publicPosting(url)) continue;
    const source = origin(url);
    const content =
      typeof row.content === "string" ? row.content.slice(0, 6000) : "";
    const raw = row.title.trim();
    if (
      !raw ||
      raw.length > 350 ||
      /已停止招聘|停止招[聘募]|已下[架线]|已过期|暂停招聘|职位已关闭|已招满|expired|no longer accepting|not accepting|position (?:is )?closed|no longer available/i.test(
        raw + " " + content,
      )
    )
      continue;
    let title = raw,
      company = source;
    if (region && source === "LinkedIn") {
      if (!/^https:\/\/(?:cn|www)\.linkedin\.com\/jobs\/view\//.test(url))
        continue;
      const hiring = raw.match(/^(.+?) hiring (.+?) in (.+?)\s*\| LinkedIn/i);
      const parts = raw.match(/^(.+?) at (.+?) [–—|] (.+?)\s*\| LinkedIn/i);
      const place = hiring?.[3] || parts?.[3] || "";
      if (
        !place.includes(region.cn) &&
        !place.toLowerCase().includes(region.en.toLowerCase())
      )
        continue;
      if (provider === "Exa" && !/\bapply\b/i.test(content)) continue;
      title = hiring?.[2] || parts[1];
      company = hiring?.[1] || parts[2];
    } else if (region) {
      if (source !== "猎聘" || oldUpdate(content.slice(0, 600))) continue;
      const label = raw.match(
        /^【([^】]+?)招聘】\s*[-–]\s*(.+?)招聘信息[-–]猎聘$/,
      );
      if (!label || !label[1].startsWith(region.cn)) continue;
      const place = content.match(/工作地点[：:]\s*([^\s，,。；;]{1,35})/);
      if (place && !place[1].startsWith(region.cn)) continue;
      title = label[1].slice(region.cn.length).trim();
      company = label[2].replace(new RegExp(region.cn + "$"), "").trim();
    } else if (finance && hkCity(city) && provider === "Exa") {
      // Ignore relative dates in highlights. Require the publication field
      // and a matching title, city, and separate employer line.
      const match = raw.match(/^(.+) \| Hong Kong HK$/);
      const field = content.match(
        /^Published: (\d{4}-\d\d-\d\dT[\d:.]+Z)\r?$/m,
      );
      const posted = Date.parse(field?.[1] || "");
      const job = content.match(
        /^# ([^\r\n]+)\s+([^\r\n]{2,150}?) Hong Kong\s+Posted /m,
      );
      if (
        !match ||
        !job ||
        !Number.isFinite(posted) ||
        posted > Date.now() ||
        posted < Date.now() - 30 * 86400000 ||
        match[1].trim() !== job[1].trim() ||
        /[<>@]|\d{7}/.test(job[2]) ||
        /applications closed|job has been filled|no longer available|location:\s*(?!Hong Kong)\S+/i.test(
          content,
        )
      )
        continue;
      title = match[1].trim();
      company = job[2].trim();
    } else {
      if (
        !hkCity(city) ||
        !/^https:\/\/(?:hk|www)\.linkedin\.com\/jobs\/view\//.test(url)
      )
        continue;
      const heading = raw + " " + content.slice(0, 550);
      if (!/香港|\bHong Kong\b/i.test(heading)) continue;
      // Exa returns long highlights, often from closed LinkedIn postings.
      if (provider === "Exa" && !/\bapply\b/i.test(content)) continue;
      const parts = raw.match(/^(.+?) at (.+?) [–—|]/);
      const hiring = raw.match(/^(.+?) hiring (.+?) in (.+?)\s*\| LinkedIn/i);
      if (hiring) {
        if (!/香港|\bHong Kong\b/i.test(hiring[3])) continue;
        title = hiring[2];
        company = hiring[1];
      } else if (parts) {
        title = parts[1];
        company = parts[2];
      } else {
        const org = content.match(/(?:^|\n)([^\r\n]{1,120}) hiring /i);
        if (org) company = org[1].trim();
      }
    }
    if (
      !company ||
      company.length > 250 ||
      title.length > 250 ||
      titleMatch(term, title) !== 2
    )
      continue;
    // Never persist excerpts, which may include recruiter contact details.
    const hit: Hit = {
      title,
      company,
      city: region?.cn || "Hong Kong",
      url,
      summary: "",
      english: "",
      topic: detectTopic(title),
      related: false,
      snippet: true,
      via: provider,
      indexed: new Date().toISOString().slice(0, 10),
      ageMinutes: null,
    };
    matches.set(jobKey(hit), hit);
  }
  return [...matches.values()];
}

// Public search excerpts can contain an older version of the job. Only
// upgrade a record when the independent detail read agrees on all fields.
// Never retain the raw page, contact information or relative "today" date.
async function readLiepinDetails(hits: Hit[], cancel: AbortSignal) {
  const urls = hits
    .map((h) => h.url)
    .filter((u) =>
      /^https:\/\/www\.liepin\.com\/(job|a)\/\d{5,14}\.shtml$/.test(u),
    )
    .slice(0, 6);
  if (!urls.length || cancel.aborted || isPaused("Exa")) return hits;
  try {
    const response = await fetch("https://mcp.exa.ai/mcp", {
      method: "POST",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.any([cancel, AbortSignal.timeout(3200)]),
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "web_fetch_exa",
          arguments: { urls, maxCharacters: 4800 },
        },
      }),
    });
    if (!response.ok) {
      cooldown("Exa", response);
      return hits;
    }
    const details = new Map<string, Hit | null>();
    for (const part of exaParts(await indexBody(response))) {
      if (part?.type !== "text" || typeof part.text !== "string") continue;
      for (const block of part.text.split(/\r?\n(?=# )/).slice(0, 10)) {
        const header = block.match(
          /^# ([^\r\n]{1,350})\r?\nURL: (https:\/\/[^\s]+)\s+([\s\S]+)/,
        );
        if (!header || !urls.includes(header[2])) continue;
        const [, heading, url, body] = header;
        const hit = hits.find((h) => h.url === url);
        if (!hit) continue;
        if (
          details.has(url) ||
          /已停止招聘|停止招[聘募]|已下[架线]|已过期|暂停招聘|职位已关闭|已招满|职位不存在|招聘已结束|已失效|不再招聘|no longer (accepting|available)|expired/i.test(
            block,
          )
        ) {
          details.set(url, null);
          continue;
        }
        const info = heading.match(
          /^【([^】]+)招聘】\s*[-–]\s*(.+?)招聘信息[-–]猎聘$/,
        );
        const compact = (v: string) => v.replace(/\s/g, "");
        if (
          !info ||
          compact(info[1]) !== compact(hit.city + hit.title) ||
          compact(info[2].replace(new RegExp(hit.city + "$"), "")) !==
            compact(hit.company)
        ) {
          details.set(url, null);
          continue;
        }
        if (!body.startsWith(heading)) continue;
        const job = body.slice(heading.length).trim();
        const meta = job.slice(0, 240).replace(/\s+/g, " ");
        const fields = meta.match(
          /^(.+?) (?:\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?[kK万](?:·\d+薪)?|面议) ([^\s-]{2,10})(?:-([^\s]{1,16}))? /,
        );
        if (!fields) continue;
        const locations = job.matchAll(
          /(?:工作地点|工作地址)[：:]\s*([^\s，,。；;]+)/g,
        );
        if (
          compact(fields[1]) !== compact(hit.title) ||
          fields[2] !== hit.city ||
          [...locations].some(([, address]) => !address.startsWith(hit.city)) ||
          oldUpdate(meta)
        ) {
          details.set(url, null);
          continue;
        }
        if (
          !/职位介绍\s*[：:]?\s*[^\n]{15}/.test(job) ||
          !/招(?:\d+|若干)人/.test(meta)
        )
          continue;
        if (
          !/(?:今日|今天|昨日|昨天|小时前|分钟前|天前|月\d{1,2}日)更新/.test(
            meta,
          )
        )
          continue;
        details.set(url, {
          ...hit,
          city: fields[3] ? hit.city + "-" + fields[3] : hit.city,
          detailRead: true,
        });
      }
    }
    return hits
      .flatMap((h) => (details.has(h.url) ? details.get(h.url) || [] : h))
      .sort((a, b) => Number(!!b.detailRead) - Number(!!a.detailRead));
  } catch {
    if (!cancel.aborted) pause("Exa", Date.now() + 300000);
    return hits;
  }
}

function cooldown(provider: Provider, response: Response) {
  const after = response.headers.get("Retry-After") || "";
  const until = /^\d+$/.test(after)
    ? Date.now() + Number(after) * 1000
    : Date.parse(after);
  pause(provider, Math.max(Date.now() + 60000, until || 0));
}

// The public list sometimes has no individual URLs. Never synthesize IDs,
// dates or application links from search highlights.
async function hkListLeads(
  term: string,
  city: string,
  signal: AbortSignal,
  site: string,
): Promise<Hit[]> {
  const url = resultUrls(term, city, site)[0];
  if (!url || !isHkJobList(url)) return [];
  const linked = site === "LinkedIn";
  try {
    const response = await fetch("https://mcp.exa.ai/mcp", {
      method: "POST",
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.any([signal, AbortSignal.timeout(6500)]),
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
          name: "web_fetch_exa",
          arguments: { urls: [url], maxCharacters: 28000 },
        },
      }),
    });
    if (!response.ok) {
      cooldown("Exa", response);
      return [];
    }
    const rows = new Map<string, Hit>();
    for (const part of exaParts(await indexBody(response))) {
      if (part?.type !== "text" || typeof part.text !== "string") continue;
      const text = part.text.replace(/\r/g, "");
      const head = text.match(/^# ([^\n]+)\nURL: (https:\/\/\S+)\n/);
      const pageTitle = linked ? /Hong Kong.*LinkedIn/i : /Hong Kong.*Jobsdb/i;
      if (!head || head[2] !== url || !pageTitle.test(head[1])) continue;
      const section = linked ? /^### /gm : /^Listed [^\n]+ ago\s*$/gm;
      for (const block of text.split(section).slice(1, 61)) {
        const row = block
          .trim()
          .match(
            linked
              ? /^([^\n]{2,140})\s+#### ([^\n]{2,110})\s+([^\n]{2,90})/
              : /^([^\n]{2,140})\s+at ([^\n]{2,110})\s+This is a [^\n]+ job\s+([^\n]{2,90})/,
          );
        if (
          !row ||
          /[<>@]|https?:|\d{7}|applications closed|expired|no longer|position (?:is )?closed/i.test(
            block.slice(0, 500),
          )
        )
          continue;
        const [, title, company, place] = row.map((v) => v.trim());
        if (
          !/\b(Hong Kong|Kowloon|New Territories|District)\b/i.test(place) ||
          /mainland|Singapore|Macau|Shenzhen|Guangzhou|Shanghai/i.test(place) ||
          titleMatch(term, title) !== 2 ||
          !(
            linked
              ? /\b(?:\d{1,2} (?:minutes?|hours?)|(?:[1-9]|[12]\d|30) days?|[1-4] weeks?) ago\b/i
              : /\b(?:\d{1,2}[mh]|(?:[1-9]|[12]\d|30)d) ago\b/
          ).test(block)
        )
          continue;
        const hit: Hit = {
          title,
          company,
          city: place,
          url: "",
          listUrl: url,
          via: "Exa",
          snippet: true,
          indexed: new Date().toISOString().slice(0, 10),
          ageMinutes: null,
          related: false,
          summary: "",
          english: "",
          topic: detectTopic(title),
        };
        rows.set(jobKey(hit), hit);
      }
    }
    return [...rows.values()];
  } catch {
    if (!signal.aborted) pause("Exa", Date.now() + 300000);
    return [];
  }
}

export async function backupSearch(
  term: string,
  city: string,
  parent: AbortSignal,
  notify: (name: Provider, leads?: Hit[]) => void,
  site = "",
  hasCheckedJobs = false,
): Promise<Hit[]> {
  const region = mainland(city);
  const role = roleWords(term);
  if (site === "JobsDB") {
    if (!hkCity(city) || isPaused("Exa") || !navigator.onLine || parent.aborted)
      return [];
    notify("Exa");
    return hkListLeads(term, city, parent, site);
  }
  const target = site || (region ? "猎聘" : "LinkedIn");
  const domain = (
    {
      猎聘: "www.liepin.com/job/",
      前程无忧: "jobs.51job.com",
      "BOSS 直聘": "www.zhipin.com/job_detail/",
      LinkedIn: region
        ? "cn.linkedin.com/jobs/view/"
        : "hk.linkedin.com/jobs/view/",
    } as Record<string, string>
  )[target];
  if (!domain || (!region && !hkCity(city))) return [];
  const query =
    (region
      ? region.cn + " " + role.cn + " 今日更新 招聘"
      : 'Hong Kong "' + role.en + '" "Apply"') +
    " site:" +
    domain;
  const finance = !site && !region && /\bcredit\b/i.test(role.en);
  const total = AbortSignal.timeout(8000);
  const cancelled = AbortSignal.any([parent, total]);
  const partial = new Map<Provider, Hit[]>();
  const rejected = new Set<string>();
  function collected() {
    const all = new Map<string, Hit>();
    for (const hits of partial.values()) {
      for (const hit of hits) {
        const key = jobKey(hit);
        if (!rejected.has(key) && (!all.has(key) || hit.detailRead))
          all.set(key, hit);
      }
    }
    return [...all.values()];
  }
  async function queryOne(provider: Provider) {
    if (cancelled.aborted || !navigator.onLine || isPaused(provider)) return;
    const tavily = provider === "Tavily";
    notify(provider);
    // If the scheduled feed already covers individual jobs, spend the
    // same one Exa lookup on additional board listings, not a third request.
    if (
      !tavily &&
      !region &&
      (site === "LinkedIn" || (!site && hasCheckedJobs))
    ) {
      const leads = await hkListLeads(term, city, cancelled, site || "JobsDB");
      if (leads.length && !cancelled.aborted) {
        partial.set(provider, leads);
        notify(provider, collected());
      }
      return;
    }
    try {
      const response = await fetch(
        tavily ? "https://api.tavily.com/search" : "https://mcp.exa.ai/mcp",
        {
          method: "POST",
          credentials: "omit",
          referrerPolicy: "no-referrer",
          redirect: "error",
          cache: "no-store",
          signal: AbortSignal.any([cancelled, AbortSignal.timeout(5000)]),
          headers: {
            "Content-Type": "application/json",
            ...(tavily
              ? { "X-Tavily-Access-Mode": "keyless" }
              : { Accept: "application/json, text/event-stream" }),
          },
          body: JSON.stringify(
            tavily
              ? {
                  query,
                  max_results: 8,
                  ...(!region ? { time_range: "month" } : {}),
                  search_depth: "basic",
                  include_domains: [domain.split("/")[0].replace(/^www\./, "")],
                }
              : {
                  jsonrpc: "2.0",
                  id: 1,
                  method: "tools/call",
                  params: {
                    name: "web_search_exa",
                    arguments: {
                      query: finance
                        ? role.en +
                          " Hong Kong jobs Posted site:www.efinancialcareers.hk"
                        : query,
                      numResults: finance ? 12 : 8,
                      objective: region
                        ? "查找近期更新的在招职位详情，保留岗位名、雇主、工作城市和更新时间，排除过期和已关闭职位。"
                        : "Find current Hong Kong vacancies for this role from the last 30 days. Include the employer, location and posting date. Exclude closed jobs.",
                    },
                  },
                },
          ),
        },
      );
      if (!response.ok) {
        cooldown(provider, response);
        return;
      }
      const raw = await indexBody(response);
      const rows = tavily ? JSON.parse(raw)?.results : exaRows(raw);
      if (!Array.isArray(rows) || cancelled.aborted) return;
      const hits: Hit[] =
        target === "前程无忧" || target === "BOSS 直聘"
          ? indexedJobs(
              rows.slice(0, 12).map((r) => ({
                title: r?.title,
                url: r?.url,
                excerpts: [r?.content],
              })),
              target,
              term,
              city,
              new Date().toISOString().slice(0, 10),
            )
              .filter((h) => !h.related)
              .map((h) => ({ ...h, summary: "", via: provider }))
          : unpack(rows, provider, term, city).filter(
              (h) => !site || origin(h.url) === site,
            );
      if (!hits.length) return;
      partial.set(provider, hits);
      notify(provider, collected());
      if (target !== "猎聘" || tavily) return;
      const checked = await readLiepinDetails(hits, cancelled);
      if (cancelled.aborted) return;
      const accepted = new Set(checked.map(jobKey));
      for (const hit of hits)
        if (!accepted.has(jobKey(hit))) rejected.add(jobKey(hit));
      partial.set(provider, checked);
      notify(provider, collected());
    } catch {
      // A blocked preflight and an opaque quota response both look like
      // network failures in the browser. Never penalize user cancellation.
      if (!parent.aborted) pause(provider, Date.now() + 300000);
    }
  }
  // Do not wait through an entire timeout before trying another source.
  // At most one in-flight request per provider. Skip the hedge if
  // useful leads already arrived or if the search was cancelled.
  const first = queryOne(region ? "Exa" : "Tavily");
  const other = region ? "Tavily" : "Exa";
  let timer: ReturnType<typeof setTimeout>;
  await Promise.race([
    first,
    new Promise<void>((resolve) => {
      timer = setTimeout(resolve, 850);
    }),
  ]);
  clearTimeout(timer);
  if (!partial.size) await Promise.all([first, queryOne(other)]);
  else {
    await first;
    if (!collected().length) await queryOne(other);
  }
  return collected();
}

// This opt-in search has no auto-refresh or fallback to another provider.
export async function tavily(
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
