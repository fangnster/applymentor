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

// Only use canonical public requisition paths. Never put a saved job's
// editable fields, tracking parameters or application session in a link.
function hkChannel(url: string) {
  if (!employerName(url)) return;
  const u = new URL(url);
  if (u.href !== url) return;
  if (u.hostname === "careers.pageuppeople.com") {
    const id = u.pathname.match(/^\/798\/cw\/en\/job\/(\d{5,10})\/[a-z0-9-]+$/)?.[1];
    if (id) return { kind:"bo", id, other:u.origin+"/mob"+u.pathname } as const;
  }
  if (u.hostname === "citi.wd5.myworkdayjobs.com") {
    const post = u.pathname.match(/^\/(?:en-US\/)?(2\/job\/(?:Kowloon|Hong-Kong|Central-HK)[\w,-]*\/[\w.,&()+-]+_(\d{7,10})(?:-\d+)?)$/);
    if (post) return { kind:"citi", id:post[2], other:u.origin+"/"+post[1]+"/apply" } as const;
  }
  if (u.hostname === "www.chiyubank.com")
    return { kind:"chiyu", id:"", other:u.origin+"/cyben/index/fxwl/gzjh/index.shtml" } as const;
  if (u.hostname === "online.asia.ccb.com") {
    const id = u.searchParams.get("posno");
    if (id && /^[A-Z0-9/-]{1,60}$/.test(id))
      return { kind:"ccb", id, other:"https://www.asia.ccb.com/hongkong/aboutus/career_opportunities/how_to_apply.html" } as const;
  }
}

type Channel = NonNullable<ReturnType<typeof hkChannel>>;
function ApplicationOptions({ route, url, t, gateway }: { route:Channel; url:string; t:T; gateway:boolean }) {
  const {kind,id,other} = route;
  const [open,setOpen]=React.useState(false);
  const [copied,setCopied]=React.useState("");
  const [manual,setManual]=React.useState("");
  async function copy(text:string) {
    setCopied(""); setManual("");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
    } catch { setManual(text); }
  }
  const external = {target:"_blank",rel:"noopener noreferrer"};
  return (
    <details className="ws-employer ws-apply" onToggle={e=>setOpen(e.currentTarget.open)}>
      <summary>{t("How to apply","投递渠道")} · {id || t("Chiyu Bank","集友银行")}</summary>
      {open && <>
        {kind==="chiyu" ? <>
          <a {...external} href={other}>{t("Chiyu recruitment instructions","集友银行官方招聘说明")} <ExternalLink /></a>
          <small>{t("Check Credit Approval for the title. Confirm the email, expected salary and availability requirements on the careers page.",
            "先在 Credit Approval 栏核对职位，再查看招聘页的邮箱、期望薪资和可到岗日期要求。")}</small>
        </> : kind==="bo" ? <>
          {gateway && <a {...external} data-application="" href={"https://secure.dc5.pageuppeople.com/apply/798/gateway/default.aspx?c=apply&lJobID="+id+"&lJobSourceTypeID=796&sLanguage=en"}>
            {t("Try the bank’s application link","尝试进入中银香港申请页")} <ExternalLink />
          </a>}
          <a {...external} href={other}>{t("Mobile posting · select Apply now","手机版职位页 · 点 Apply now")} <ExternalLink /></a>
          <a {...external} href="https://careers.pageuppeople.com/798/cw/en/listing/">{t("BOCHK vacancies","中银香港招聘目录")} <ExternalLink /></a>
          <small>{t("Both views use PageUp. If you see 403, keep the job number and try later in a browser. Check the number before applying.",
            "电脑和手机共用 PageUp 申请系统。遇到 403，请保存编号，稍后用系统浏览器打开原文。申请前核对编号。")}</small>
        </> : kind==="citi" ? <>
          <a {...external} data-application="" href={other}>{t("Try Workday application","尝试打开 Workday 申请页")} <ExternalLink /></a>
          <a {...external} href="https://jobs.citi.com/location/hong-kong-jobs/287/1819730/2/2">{t("Citi Hong Kong vacancies","花旗香港招聘目录")} <ExternalLink /></a>
          <small>{t("Workday may block both links to the posting and application. For a blank page or 429, try later. Check the requisition number even for identical titles.",
            "职位与申请页都可能受 Workday 限流。遇到白屏或 429 请稍后再试。目录中即使职位同名，也要核对编号。")}</small>
        </> : <>
          <a {...external} href={other}>{t("CCB Asia application instructions","建行亚洲官方申请说明")} <ExternalLink /></a>
          <small>{t("Check the official page for a recruitment email and confirm the vacancy before sending a résumé.",
            "请在官方说明页核对招聘邮箱，先用编号询问是否仍在招，再决定是否发送简历。")}</small>
          <button type="button" className="plain" onClick={()=>copy("Hello, is the position with reference "+id+" still open in Hong Kong? Could you please confirm how to apply? Thank you.")}>{t("Copy enquiry","复制英文询问话术")}</button>
        </>}
        <div className="ws-row">
          {id && <button type="button" className="plain" onClick={()=>copy(id)}>{t("Copy job ID","复制职位编号")}</button>}
          <button type="button" className="plain" onClick={()=>copy(url)}>{t("Copy posting link","复制原文链接")}</button>
        </div>
        {copied && <small role="status">{t("Copied","已复制")} · {copied}</small>}
        {manual && <label>{t("Select and copy","请选中复制")}<input readOnly onFocus={e=>e.currentTarget.select()} value={manual}/></label>}
        <small>{t("Opening a link does not submit or change your status.","打开链接不会代投或更改投递状态。")}</small>
      </>}
    </details>
  );
}

export function EmployerRoute({ job, t }: { job: Listing; t: T }) {
  const found = React.useMemo(
    () => findEmployer(job),
    [job.title, job.company, job.city, job.url, officialRolesVersion()],
  );
  const route = hkChannel(job.url);
  if (route) return <ApplicationOptions key={job.url} route={route} url={job.url} t={t}
    gateway={"officialGateway" in job && job.officialGateway===true} />;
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
