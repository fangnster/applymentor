import { jobKey } from "./domesticJobs";
import { hkCity, mainland, roleWords, titleMatch } from "./jobMarkets";
import { indexBody, publicPosting, type Hit } from "./jobSearch";
import { detectTopic, origin } from "./webJobs";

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
function exaRows(raw: string): Row[] {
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
  const rows: Row[] = [];
  for (const part of reply.result.content.slice(0, 10)) {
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
    if (!publicPosting(url)) continue;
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
    if (region) {
      if (source !== "猎聘") continue;
      const label = raw.match(
        /^【([^】]+?)招聘】\s*[-–]\s*(.+?)招聘信息[-–]猎聘$/,
      );
      if (!label || !label[1].startsWith(region.cn)) continue;
      const place = content.match(/工作地点[：:]\s*([^\s，,。；;]{1,35})/);
      if (place && !place[1].includes(region.cn)) continue;
      title = label[1].slice(region.cn.length).trim();
      company = label[2].replace(new RegExp(region.cn + "$"), "").trim();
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

export async function backupSearch(
  term: string,
  city: string,
  parent: AbortSignal,
  notify: (name: Provider) => void,
): Promise<Hit[]> {
  const region = mainland(city);
  const role = roleWords(term);
  const domain = region ? "www.liepin.com/job/" : "hk.linkedin.com/jobs/view/";
  const query =
    (region
      ? region.cn + " " + role.cn + " 招聘"
      : 'Hong Kong "' + role.en + '" "Apply"') +
    " site:" +
    domain;
  const total = AbortSignal.timeout(8000);
  for (const provider of ["Tavily", "Exa"] as const) {
    if (parent.aborted || total.aborted || !navigator.onLine) break;
    if (isPaused(provider)) continue;
    const tavily = provider === "Tavily";
    notify(provider);
    try {
      const response = await fetch(
        tavily ? "https://api.tavily.com/search" : "https://mcp.exa.ai/mcp",
        {
          method: "POST",
          credentials: "omit",
          referrerPolicy: "no-referrer",
          redirect: "error",
          cache: "no-store",
          signal: AbortSignal.any([parent, total, AbortSignal.timeout(4000)]),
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
                  include_domains: [region ? "liepin.com" : "hk.linkedin.com"],
                }
              : {
                  jsonrpc: "2.0",
                  id: 1,
                  method: "tools/call",
                  params: {
                    name: "web_search_exa",
                    arguments: { query, numResults: 8 },
                  },
                },
          ),
        },
      );
      if (!response.ok) {
        if ([429, 432].includes(response.status)) {
          const after = response.headers.get("Retry-After") || "";
          const until = /^\d+$/.test(after)
            ? Date.now() + Number(after) * 1000
            : Date.parse(after);
          pause(provider, Math.max(Date.now() + 60000, until || 0));
        } else pause(provider, Date.now() + 60000);
        continue;
      }
      const raw = await indexBody(response);
      const rows = tavily ? JSON.parse(raw)?.results : exaRows(raw);
      if (!Array.isArray(rows)) continue;
      const hits = unpack(rows, provider, term, city);
      if (hits.length) return hits;
    } catch {
      // A blocked preflight and an opaque quota response both look like
      // network failures in the browser. Never penalize user cancellation.
      if (!parent.aborted) pause(provider, Date.now() + 300000);
    }
  }
  return [];
}
