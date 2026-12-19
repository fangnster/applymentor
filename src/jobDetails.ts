import { isDomesticPosting } from "./domesticJobs";
import { titleMatch } from "./jobMarkets";
import { detectTopic, origin } from "./webJobs";
import { clean, type Hit, type IndexedPage } from "./jobSearch";

// A search snippet has no reliable acquisition date. Require matching
// metadata and a visible application link, never infer a publication date.
export function hkPreview(rows: any[], term: string): Hit[] {
  const hits: Hit[] = [];
  for (const row of rows.slice(0, 16)) {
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

export function postingText(url: string, page: IndexedPage) {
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
