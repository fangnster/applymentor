import { suggested } from "./practiceTracks";
import { postingFields } from "./application";
import { publicPosting } from "./jobSearch";
import { safeLink, type Listing, employerName } from "./webJobs";

export function onlyLink(text: string) {
  return /^(?:https?:\/\/|www\.)\S+$/i.test(text.trim());
}

// Send only allow-listed role identifiers to the index. Strip trackers, fragments
// and LinkedIn search parameters before showing the user the outgoing URL.
export function publicDetail(raw: string) {
  if (!safeLink(raw) || /[\s\\]/.test(raw)) return "";
  const u = new URL(raw);
  if (u.port) return "";
  let path = u.pathname.replace(/\/$/, "");
  if (/^(?:[a-z]{2,3}\.)?linkedin\.com$/.test(u.hostname)) {
    const id = u.searchParams.get("currentJobId");
    if (
      /^\/jobs(?:\/search(?:-results)?|\/collections\/[^/]+)?$/.test(path) &&
      /^\d{5,15}$/.test(id || "")
    )
      path = "/jobs/view/" + id;
    const role = path.match(/^\/jobs\/view\/(?:[^/]+-)?(\d{5,15})$/);
    if (!role) return "";
    path = "/jobs/view/" + role[1];
  }
  const result = u.origin + path;
  return publicPosting(result) ? result : "";
}

const position =
  /分析[师師员員]|工程师|经理|[顾顧][问問]|总监|主管|研究员|专员|运营|设计师|\b(analyst|manager|developer|engineer|officer|researcher|associate|director|scientist|consultant|designer)\b/i;
const employer =
  /(?:公司|集团|集團|银行|銀行|科技|证券|證券|基金|\b(?:ltd|limited|inc|bank|group|llc|co|corp|plc))\.?$/i;
const cityPattern =
  /^(香港|上海|北京|广州|深圳|杭州|成都|南京|武汉|重庆|苏州|西安|Hong Kong|Shanghai|Shenzhen|Beijing|Guangzhou)(?:市|\b|[\s·,，-]|$)/i;
const salary =
  /[“”"·]?\s*\d+(?:\.\d+)?\s*[-~至–]\s*\d+(?:\.\d+)?\s*[kKwW万千元].*$/;
const clean = (s: string) =>
  s
    .replace(/\[([^\]]{1,220})\]\([^)]*\)/g, "$1")
    .replace(/^[#*\s]+|[*\s]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
const valid = (text: string) =>
  text.length <= 160 && !/https?:|@|\d{11}|\[|\]|[<>]/.test(text) ? text : "";

export function extractPosting(text: string, url = "", heading = "") {
  if (url.startsWith("https://maimai.cn/n/job/geo/")) {
    const [title, company, city] = text.split("\n");
    return {
      title: valid(title || ""),
      company: valid(company || ""),
      city: valid(city || ""),
      url,
    };
  }
  const labelled = postingFields(text);
  const lines = text
    .slice(0, 4000)
    .split(/\r?\n/)
    .map(clean)
    .filter(
      (l) =>
        l &&
        !/^(?:Skip to content|Sign in|JobsDB|LinkedIn|猎聘|收藏|聊一聊|BOSS直聘)$/i.test(
          l,
        ),
    )
    .slice(0, 16);
  const first = lines
    .slice(0, 5)
    .find(
      (l) =>
        position.test(l) &&
        l.length < 95 &&
        !/[。]|^.{0,8}[:：]|职责|要求|工作经验|responsibilities|experience/i.test(
          l,
        ),
    );
  const lp = heading.match(
    /^[【〖](\S+?)\s+(.+?)招聘[】〗]-([^|]+?)\1招聘信息/,
  );
  const li = heading.match(
    /^(.+?) (?:hiring|正在招聘) (.+?) in (.+?)\s*\|\s*LinkedIn/i,
  );
  const jobsdb = url.startsWith("https://hk.jobsdb.com/job/");
  const agency =
    url.startsWith("https://www.liepin.com/a/") || lp?.[3] === "猎头顾问";
  const jobTitle = jobsdb ? heading.match(/^(.+?) Job in /i)?.[1] : "";
  const hrCompany = lines
    .map(
      (l) =>
        l.match(
          /(?:\bHR|人事(?:主管|经理)?|招聘(?:专员|经理)?)\s*[.·•|:：]\s*([\p{Script=Han}a-zA-Z0-9()（）]{2,65}(?:公司|集团|銀行|银行))/iu,
        )?.[1],
    )
    .find(Boolean);
  const coLine = lines.find(
    (l) =>
      employer.test(l) &&
      !/[。:：]|顾问|先生|女士|经理|\bhr\b/i.test(l) &&
      l.length < 85,
  );
  const beforeAll = lines.findIndex((l) => /^View all jobs/i.test(l));
  const near = jobsdb && beforeAll >= 2 ? lines[beforeAll - 1] : "";
  const title =
    labelled.title ||
    valid(
      lp?.[2] || li?.[2] || jobTitle || first?.replace(salary, "").trim() || "",
    );
  const company =
    labelled.company ||
    (agency
      ? ""
      : valid(lp?.[3] || li?.[1] || near || hrCompany || coLine || ""));
  const place = lines.map((l) => l.match(cityPattern)?.[1]).find(Boolean);
  const city =
    labelled.location ||
    valid(lp?.[1] || li?.[3] || place || (jobsdb ? "Hong Kong" : ""));
  const links = new Set(
    (text.match(/https:\/\/[^\s<>"，。]+/g) || [])
      .map(publicDetail)
      .filter(Boolean),
  );
  const original =
    url || labelled.url || (links.size === 1 ? [...links][0] : "");
  return { title, company, city, url: publicDetail(original) || original };
}

export function withText(
  old: Listing,
  text: string,
  header?: { header: string; heading: string; url: string },
): Listing {
  const picked = extractPosting(
    header?.header ?? text,
    header?.url,
    header?.heading,
  );
  const previous = onlyLink(old.summary)
    ? extractPosting("")
    : extractPosting(old.summary);
  function update(k: "title" | "company" | "city" | "url") {
    return old[k] && old[k] !== previous[k] ? old[k] : picked[k] || "";
  }
  const title = update("title");
  return {
    ...old,
    summary: text,
    title,
    company: update("company"),
    city: update("city"),
    url: header?.url || update("url"),
    topic: old.focus ?? suggested({ title, summary: text }),
  };
}

// Saving a local bookmark never requires the optional public-page reader.
export function savedLink(raw: string) {
  const link = raw.trim().replace(/^www\./i, "https://www.");
  if (employerName(link)) return link;
  const known = publicDetail(link);
  if (known) return known;
  if (!safeLink(link) || /[\s\\]/.test(link)) return "";
  const u = new URL(link);
  for (const k of [...u.searchParams.keys()])
    if (
      /^(?:utm_.*|trackingId|trk|ref|origin|session|sessionid|token|access_token|key|auth|signature|source|referer_code)$/i.test(
        k,
      )
    )
      u.searchParams.delete(k);
  if (!u.hash.startsWith("#/")) u.hash = "";
  if (u.hostname === "jobs.mihoyo.com") u.hash = u.hash.split("?")[0];
  return u.href;
}
export function normalizePosting(
  job: Listing,
  t: (en: string, zh: string) => string,
): Listing {
  const linkOnly = onlyLink(job.summary);
  const url = savedLink(linkOnly ? job.summary : job.url);
  const title = job.title.trim(),
    summary = linkOnly ? "" : job.summary.trim();
  return {
    ...job,
    url,
    summary,
    city: job.city.trim(),
    title: title || t("Job title pending", "职位名称待补充"),
    company:
      job.company.trim() ||
      employerName(url) ||
      t("Employer pending", "公司待补充"),
    topic: job.focus ?? suggested({ title, summary }),
  };
}
