import { suggested } from "./practiceTracks";
import { mainland, roleWords, titleMatch } from "./jobMarkets";
import { canonical, origin } from "./webJobs";
import type { Hit, SearchResult } from "./jobSearch";

const expired =
  /已停止招聘|停止招[聘募]|已下[架线]|职位已关闭|已过期|暂停招聘|已结束招聘|职位不存在|Access Verification|验证码登录|已招满|no longer accepting|job has expired/i;
const tidy = (s: string) => s.replace(/\s+/g, " ").trim();
export const isDomesticPosting = (url: string) =>
  /^https:\/\/maimai\.cn\/n\/job\/geo\/[\w-]{22}$/.test(url) ||
  /^https:\/\/(?:www\.liepin\.com\/(?:job|a)\/\d{5,14}\.shtml|(?:www|m)\.zhipin\.com\/job_detail\/[\w-]{10,75}\.html|jobs\.51job\.com\/[a-z0-9-]+\/\d{6,15}\.html)$/.test(
    url,
  );
export const isListLink = (url: string) =>
  /^https:\/\/we\.51job\.com\/pc\/search\?jobArea=\d{6}&keyword=(?:[\w.~-]|%[a-fA-F0-9]{2}){1,900}$/.test(
    url,
  );
export function boardName(j: { url: string; listUrl?: string }) {
  return origin(j.url || j.listUrl || "");
}
export const jobKey = (j: {
  url: string;
  title: string;
  company: string;
  city: string;
}) =>
  canonical(j.url) ||
  [j.company, j.title, j.city].join("|").trim().toLowerCase();
function candidate(
  term: string,
  city: string,
  day: string,
  fields: {
    url: string;
    title: string;
    company: string;
    place: string;
    summary: string;
    listUrl?: string;
    snippet?: boolean;
  },
): Hit | null {
  const { url, listUrl, snippet } = fields;
  const title = tidy(fields.title),
    company = tidy(fields.company),
    place = tidy(fields.place);
  const market = mainland(city);
  if (
    !market ||
    !place.startsWith(market.cn) ||
    place.length > 65 ||
    !company ||
    !title ||
    company.length > 100 ||
    title.length > 130 ||
    /https?:|[<>@]|\d{11}|\.{3}|…/i.test(company + title + place) ||
    expired.test(title + fields.summary)
  )
    return null;
  if (url ? !isDomesticPosting(url) : !listUrl || !isListLink(listUrl))
    return null;
  const score = titleMatch(term, title);
  if (!score) return null;
  const summary = tidy(fields.summary).slice(0, 450);
  return {
    url,
    title,
    company,
    city: place,
    summary,
    english: "",
    topic: suggested({title,summary}),
    related: score === 1,
    indexed: day,
    ageMinutes: null,
    ...(listUrl ? { listUrl } : {}),
    ...(snippet ? { snippet: true } : {}),
  };
}
export function parseDomesticPage(
  body: string,
  source: string,
  term: string,
  city: string,
  day: string,
  pageUrl: string,
) {
  const hits: Hit[] = [];
  let parsed = false;
  if (source === "脉脉") {
    // Read only public job cards. Titles can mention other cities, so require
    // the location field after the salary and an independent job URL.
    const card =
      /^\[##\s+(.+?)\s+(\d+(?:\.\d+)?k(?:-\d+(?:\.\d+)?k|以上|以下)?(?:·\d+薪)?|面议)\s+(\S{2,10})\s+(经验不限|应届生|实习|\d+(?:-\d+)?年(?:以内|以上)?)\s+(学历不限|(?:专科|大专|本科|硕士|博士)(?:及以上)?)\s+(.+?)\s+查看职位\]\((https:\/\/maimai\.cn\/n\/job\/geo\/[\w-]{22})(?:\?[^)\s]*)?\)\s*$/gim;
    for (const match of body.matchAll(card)) {
      const [, title, salary, place, years, degree, employer, url] = match;
      if (place !== mainland(city)?.cn) continue;
      parsed = true;
      const company = employer
        .replace(/^某\s+某公司/, "某公司")
        .split(
          /\s+(?=\S*[·/]|\d+(?:~\d+)?人|互联网(?:\s|$)|移动互联网|云计算|战略咨询|通信电子)/,
        )[0];
      const hit = candidate(term, city, day, {
        title,
        place,
        company,
        url,
        summary: [salary, years, degree].join(" · "),
      });
      if (hit) hits.push(hit);
    }
    if (/找到\s*0\s*个符合条件的职位/.test(body)) parsed = true;
  }
  if (source === "猎聘") {
    // HR activity timestamps are not posting dates. Exclude staff names and tracking parameters.
    const card =
      /^\s*\[([^\n]+?)\s*【\s*([^】\n]+?)\s*】\s*([^\]\n]*)\]\((https:\/\/www\.liepin\.com\/(?:job|a)\/\d+\.shtml)(?:\?[^\n)]*)?\)\s*\n\s*([^\n]+)/gm;
    for (const m of body.matchAll(card)) {
      parsed = true;
      const company = m[5].replace(/^\[([^\]]+)\]\(.+$/, "$1");
      if (/女士|先生|在线|·HR|招聘顾问/.test(company)) continue;
      const hit = candidate(term, city, day, {
        title: m[1],
        place: m[2],
        company,
        url: m[4],
        summary: m[3],
      });
      if (hit) hits.push(hit);
    }
  }
  if (source === "前程无忧" && isListLink(pageUrl)) {
    // Search listings can contain only company links. Keep a separate, explicitly labelled list reference.
    for (const block of body.split(/(?:^|\n)投递\s*\n/).slice(1, 81)) {
      const lines = block.split("\n").map(tidy).filter(Boolean);
      const co = lines.findIndex((l) =>
        /^\[.+\]\(https:\/\/jobs\.51job\.com\/all\/co[\w-]+\.html/.test(l),
      );
      if (co < 3) continue;
      parsed = true;
      const [title, pay, place] = lines;
      if (!/万|千|元|薪|面议/.test(pay)) continue;
      const company = lines[co].slice(1).split("](")[0].split(" ")[0];
      const tags = lines
        .slice(3, co)
        .filter(
          (x) =>
            x.length <= 16 &&
            !/聊|回复|简历|微信|在线|[\[\]@]|HR|\d{7}/i.test(x),
        );
      const hit = candidate(term, city, day, {
        title,
        company,
        place,
        url: "",
        listUrl: pageUrl,
        summary: [pay, ...tags.slice(0, 7)].join(" · "),
      });
      if (hit) hits.push(hit);
    }
  }
  return { parsed, hits };
}
export function domesticQuery(site: string, term: string, city: string) {
  const { cn: place } = mainland(city)!;
  const { cn, en } = roleWords(term);
  const sitePath =
    site === "前程无忧" ? "jobs.51job.com" : "www.zhipin.com/job_detail/";
  const search_queries =
    site === "前程无忧"
      ? [
          "site:" + sitePath + ' "' + cn + '" "' + place + '"',
          "site:" + sitePath + ' "' + cn + '招聘" ' + place,
        ]
      : [
          "site:" + sitePath + " " + place + " " + cn,
          "site:" + sitePath + " " + place + " " + en,
        ];
  return {
    search_queries,
    objective:
      "查找" +
      place +
      cn +
      "最新在招的公开职位详情，优先近一个月，含岗位名、公司、地点、原始详情链接。仅限 " +
      sitePath,
  };
}
export function indexedJobs(
  rows: unknown[],
  site: string,
  term: string,
  city: string,
  day: string,
) {
  const hits: Hit[] = [];
  for (const r of rows.slice(0, 30) as any[]) {
    if (
      typeof r?.title !== "string" ||
      typeof r.url !== "string" ||
      !Array.isArray(r.excerpts)
    )
      continue;
    const url = r.url.split(/[?#]/)[0];
    if (!isDomesticPosting(url) || origin(url) !== site) continue;
    const snippet = r.excerpts
      .filter((v: unknown) => typeof v === "string")
      .join("\n")
      .slice(0, 5000);
    if (expired.test(snippet) || expired.test(r.title)) continue;
    const raw = tidy(r.title);
    let company = "",
      title = "",
      place = "",
      summary = "";
    if (site === "BOSS 直聘") {
      const standard = raw.match(/^「(.+?)招聘」\s*[_-]\s*(.+?)招聘$/);
      const prefix = raw.match(/^(.+?)招聘\s*[-–]\s*(.+)$/);
      const suffix = raw.match(/^(.+?)\s*[-–]\s*(.+?)招聘$/);
      if (standard) {
        title = standard[1];
        company = standard[2];
      } else if (prefix) {
        company = prefix[1];
        title = prefix[2];
      } else if (suffix) {
        title = suffix[1];
        company = suffix[2];
      }
      place =
        snippet.match(/(?:工作)?地点[：:]\s*([^\s，,。；;]{1,40})/)?.[1] || "";
      summary =
        snippet
          .match(/要求[：:][^。\n]{1,66}/)?.[0]
          ?.split("福利")[0]
          .replace(/[，,]$/, "") || "";
    } else {
      const cols = raw.split(/\s*\|\s*/);
      if (cols.length < 3) continue;
      title = cols[0].replace(/招聘$/, "");
      place = cols[1];
      summary = cols[2];
      company =
        snippet.match(
          /(?:^|\n|—\s*)([^\n|，。]{2,52}?(?:公司|集团|银行|事务所))招聘/m,
        )?.[1] ||
        cols[3] ||
        "";
    }
    const hit = candidate(term, city, day, {
      url,
      title,
      place,
      company,
      summary,
      snippet: true,
    });
    if (hit) hits.push(hit);
  }
  return hits;
}
export function combineChina(
  groups: SearchResult[],
  requested: string[],
): SearchResult {
  const seen = new Set<string>(),
    direct = new Set<string>(),
    hits: Hit[] = [];
  const identity = (j: Hit) =>
    [boardName(j), j.company, j.title]
      .join("|")
      .replace(/\s/g, "")
      .toLowerCase();
  const all = groups.flatMap((g) => g.hits);
  for (const j of all) if (j.url) direct.add(identity(j));
  for (const j of all) {
    const k = jobKey(j);
    if (seen.has(k) || (!j.url && direct.has(identity(j)))) continue;
    hits.push(j);
    seen.add(k);
  }
  hits.sort((a, b) => Number(!!a.listUrl) - Number(!!b.listUrl));
  return {
    hits,
    maimaiPages: groups.find((g) => g.maimaiPages)?.maimaiPages,
    maimaiNext: groups.find((g) => g.maimaiNext)?.maimaiNext,
    searched: requested,
    unavailable: requested.filter(
      (s) =>
        !groups.some(
          (g) => g.searched.includes(s) && !g.unavailable.includes(s),
        ),
    ),
  };
}
