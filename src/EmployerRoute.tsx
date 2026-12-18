import React from "react";
import { ExternalLink } from "lucide-react";
import { employerName, hosts, type Listing, type T } from "./webJobs";
import { officialRoles, officialRolesVersion } from "./extraJobs";
import { hkCity, mainland, titleMatch } from "./jobMarkets";

// Explicit employer identities, not suffixes inferred from a job board or a résumé.
// The URL for a specific opening always comes from the checked public feed.
const portals: [string, string[], string][] = [
  [
    "online.asia.ccb.com",
    [
      "China Construction Bank (Asia)",
      "China Construction Bank (Asia) Corporation",
      "建行亚洲",
      "建行亞洲",
      "中国建设银行(亚洲)",
      "CCB Asia",
    ],
    "https://online.asia.ccb.com/PersonalHKWeb/careeropportunity/webForm/actShowList.do",
  ],
  [
    "careers.pageuppeople.com",
    [
      "Bank of China (Hong Kong)",
      "BOCHK",
      "中国银行（香港）",
      "中國銀行（香港）",
      "中银香港",
      "中銀香港",
    ],
    "https://careers.pageuppeople.com/798/cw/en/listing/",
  ],
  [
    "www.bankcomm.com.hk",
    [
      "Bank of Communications Hong Kong Branch",
      "交通银行香港分行",
      "交通銀行香港分行",
    ],
    "https://www.bankcomm.com.hk/hk/shtml/bhk/en/2012886/2012940/2500146/2500163/list.shtml?channelId=2012886",
  ],
  [
    "www.kering.com",
    ["Kering", "开云中国", "开云集团", "Kering China"],
    "https://www.kering.com/en/talent/job-offers/asia/",
  ],
  [
    "nio.jobs.feishu.cn",
    ["NIO", "蔚来", "蔚来汽车", "NIO蔚来"],
    "https://nio.jobs.feishu.cn/",
  ],
  [
    "moonton.jobs.feishu.cn",
    ["沐瞳", "沐瞳科技", "Moonton", "上海沐瞳科技"],
    "https://moonton.jobs.feishu.cn/",
  ],
  [
    "careers.dewu.com",
    ["得物", "得物App", "Dewu", "上海识装信息科技"],
    "https://careers.dewu.com/index/position/list",
  ],
  [
    "dbs.wd3.myworkdayjobs.com",
    [
      "DBS",
      "DBS Bank (Hong Kong)",
      "星展银行(香港)",
      "星展银行",
      "星展銀行(香港)",
    ],
    "https://dbs.wd3.myworkdayjobs.com/en-US/DBS_Careers",
  ],
  [
    "citi.wd5.myworkdayjobs.com",
    ["Citi", "Citibank", "花旗银行", "花旗銀行"],
    "https://jobs.citi.com/",
  ],
  [
    "apply.careers.hsbc.com",
    [
      "HSBC",
      "汇丰",
      "汇丰银行",
      "滙豐銀行",
      "The Hongkong and Shanghai Banking Corporation",
    ],
    "https://portal.careers.hsbc.com/careers",
  ],
  [
    "jobs.standardchartered.com",
    [
      "Standard Chartered",
      "Standard Chartered Bank",
      "Standard Chartered Bank (Hong Kong)",
      "渣打银行",
    ],
    "https://jobs.standardchartered.com/",
  ],
  [
    "kone.wd3.myworkdayjobs.com",
    ["KONE", "通力电梯"],
    "https://kone.wd3.myworkdayjobs.com/en-US/Careers",
  ],
  [
    "manulife.wd3.myworkdayjobs.com",
    ["Manulife", "宏利"],
    "https://manulife.wd3.myworkdayjobs.com/en-US/MFCJH_Jobs",
  ],
  [
    "spgi.wd5.myworkdayjobs.com",
    ["S&P Global", "标普全球"],
    "https://spgi.wd5.myworkdayjobs.com/en-US/SPGI_Careers",
  ],
  [
    "mufgub.wd3.myworkdayjobs.com",
    ["MUFG", "MUFG Bank"],
    "https://mufgub.wd3.myworkdayjobs.com/en-US/MUFG-Careers",
  ],
  [
    "careers.fitch.group",
    ["Fitch Ratings", "Fitch Group", "惠誉"],
    "https://careers.fitch.group/",
  ],
  [
    "careers.tencent.com",
    ["Tencent", "腾讯", "腾讯科技"],
    "https://careers.tencent.com/",
  ],
  [
    "jobs.bilibili.com",
    ["Bilibili", "哔哩哔哩", "哔哩哔哩科技"],
    "https://jobs.bilibili.com/social/positions",
  ],
  [
    "job.xiaohongshu.com",
    ["Xiaohongshu", "小红书"],
    "https://job.xiaohongshu.com/",
  ],
  [
    "jobs.bytedance.com",
    ["ByteDance", "字节跳动"],
    "https://jobs.bytedance.com/experienced/position",
  ],
  [
    "jobs.mihoyo.com",
    ["miHoYo", "米哈游", "上海米哈游网络科技"],
    "https://jobs.mihoyo.com/",
  ],
  [
    "job-boards.greenhouse.io",
    ["Flexport", "飞协博"],
    "https://job-boards.greenhouse.io/flexport",
  ],
  [
    "springernature.wd3.myworkdayjobs.com",
    ["Springer Nature"],
    "https://springernature.wd3.myworkdayjobs.com/en-US/SpringerNatureCareers",
  ],
  [
    "talent.didiglobal.com",
    ["滴滴", "滴滴出行", "Didi"],
    "https://talent.didiglobal.com/social/",
  ],
  [
    "www.publicbank.com.hk",
    ["Public Bank (Hong Kong)", "大众银行(香港)"],
    "https://www.publicbank.com.hk/en/aboutus/careeropportunities",
  ],
  ["qupital.com", ["Qupital"], "https://qupital.com/careers/"],
];

function key(s: string) {
  return s
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/(?:股份有限公司|有限公司|\b(?:ltd|limited|inc)\.?)$/i, "")
    .replace(/[\s(),.·-]+/g, "");
}
const aliases = new Map(
  portals.flatMap(([host, names, url]) =>
    [...names, hosts[host]]
      .filter(Boolean)
      .map((name) => [key(name), { host, url }] as const),
  ),
);
function market(s: string) {
  const city = s.trim();
  if (hkCity(city) || /,\s*Hong Kong(?: SAR)?$/i.test(city)) return "香港";
  if (/^上海(?:市|[\s-]|.{1,6}区|$)/.test(city)) return "上海";
  return mainland(city)?.cn;
}
function normalizedTitle(s: string, host: string) {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/\s*\(mj\d{6}\)$/, (suffix) =>
      host === "www.kering.com" ? "" : suffix,
    )
    .replace(/[\s,./()–—-]+/g, "");
}
export function findEmployer(job: Listing) {
  if (employerName(job.url)) return;
  const employer = aliases.get(key(job.company));
  if (!employer) return;
  const city = market(job.city);
  const rows = city
    ? officialRoles().filter(
        (r) =>
          market(r.city) === city && new URL(r.url).hostname === employer.host,
      )
    : [];
  const same = rows.filter(
    (r) =>
      normalizedTitle(r.title, employer.host) ===
      normalizedTitle(job.title, employer.host),
  );
  const family = ["Data Analyst", "Credit Analyst"].find(
    (role) => titleMatch(role, job.title) === 2,
  );
  const related = family
    ? rows.filter((r) => titleMatch(family, r.title) === 2)
    : [];
  return { employer, city, same, related };
}

export function EmployerRoute({ job, t }: { job: Listing; t: T }) {
  const found = React.useMemo(
    () => findEmployer(job),
    [job.title, job.company, job.city, job.url, officialRolesVersion()],
  );
  if (!found) return null;
  const { employer, city, same, related } = found;
  const external = { target: "_blank", rel: "noopener noreferrer" };
  if (same.length === 1)
    return (
      <div className="ws-employer">
        <a {...external} href={same[0].url}>
          {t("Same title on employer site", "官网同名职位")} <ExternalLink />
        </a>
        <small>
          {t(
            "Employer, city and title match. Check the job ID before applying.",
            "公司、城市、职位名一致，请核对岗位编号。",
          )}
        </small>
      </div>
    );
  const options = same.length ? same : related;
  const careers = (
    <a {...external} href={employer.url}>
      {t("Employer careers page", "企业招聘官网")} <ExternalLink />
    </a>
  );
  if (!options.length)
    return (
      <div className="ws-employer">
        {careers}
        <small>
          {t(
            "No exact match. Search the employer’s listings.",
            "未匹配到同名岗位，可到官网查找。",
          )}
        </small>
      </div>
    );
  return (
    <details className="ws-employer">
      <summary>
        {same.length
          ? t("Multiple openings with this title", "官网有多个同名岗位")
          : t("Similar roles at this employer", "官网相近岗位")}{" "}
        · {options.length}
      </summary>
      <small>
        {t(
          "Same employer and city. Check the team, level and job ID.",
          "公司和城市一致，需核对部门、级别和编号。",
        )}
      </small>
      {options.slice(0, 5).map((r) => (
        <a key={r.url} href={r.url} {...external}>
          {r.title} · {city === "香港" ? t("Hong Kong", "香港") : r.city}{" "}
          {same.length > 1 && (r.url.match(/\d{5,}/g)?.at(-1) || "")}{" "}
          <ExternalLink />
        </a>
      ))}
      {careers}
    </details>
  );
}
