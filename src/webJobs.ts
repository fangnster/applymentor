import { createReviewer, reviewDuties, unproven } from "./roleFit";
import { mainland, hkCity, roleWords } from "./jobMarkets";
export type T = (en: string, zh: string) => string;
import { type Topic, practiceTopic, roleQuestions, topicNames } from "./practiceTracks";
export { type Topic, detectTopic, topicNames } from "./practiceTracks";
export type Listing = {
  title: string;
  company: string;
  city: string;
  url: string;
  summary: string;
  english: string;
  topic: Topic;
  focus?: Topic;
  fromSearch?: boolean;
  listUrl?: string;
  snippet?: boolean;
};
export type Saved = Listing & {
  id: string;
  stage: number;
  next: string;
  note: string;
  cv: string;
  answers: string[];
  practiceHistory?: Partial<Record<Topic,string[]>>;
  applied: string;
};
export type Records = { resume: string; jobs: Saved[]; experience?: string[] };
export const noNotes: string[] = [];
export const maxNotes = 40;
export const maxNoteLength = 360;
export function validNote(value: unknown): value is string {
  return typeof value === "string" && value.trim().length >= 5 &&
    value.length <= maxNoteLength && !/[@\r\n]|电话|邮箱|出生|现居|住址|\d{10,}/.test(value);
}
export const empty = (): Records => ({ resume: "", jobs: [] });
export const checked = "2026-12-18";
const jd = "https://hk.jobsdb.com/job/",
  li = "https://hk.linkedin.com/jobs/view/";
function listing(
  title: string,
  company: string,
  url: string,
  topic: Topic,
  summary: string,
  english: string,
): Listing {
  return {
    title,
    company,
    url: url.startsWith(jd) ? url + "?origin=cardTitle&type=standard" : url,
    topic,
    summary,
    english,
    city: "Hong Kong",
  };
}
export const listings = [
  listing(
    "Credit/Fixed Income Analyst (Asset Management)",
    "Sunshine Asset Management (HK) Limited",
    jd + "96395001",
    "bonds",
    "固收信用研究、交易对手与发行人名单、评级体系维护。要求相关硕士、3–5 年信用分析经验。关注离岸信用、普通话和英语。",
    "Fixed income research, counterparty and issuer lists, rating systems. Relevant master's and 3–5 years of credit analysis. Check offshore coverage, Mandarin and English.",
  ),
  listing(
    "Credit Analyst – Asian High Yield",
    "CTF Life",
    li + "credit-analyst-asian-high-yield-at-ctf-life-4465005122",
    "bonds",
    "保险投资方向。亚洲高收益债、困境债务、现金流压力测试及违约回收。要求 5–7 年相关专项研究经验、英语及普通话。",
    "Insurance investing. Asian high yield and stressed debt, cash flow stress testing and recovery. Check 5–7 years of specialist experience, English and Mandarin.",
  ),
  listing(
    "Credit Analyst (Institutional Credit)",
    "Industrial and Commercial Bank of China (Asia) Limited",
    jd + "96061831",
    "institutions",
    "金融机构和交易对手信用风险、场外交易及债务工具分析。至少 5 年相关信用风险管理经验。",
    "Financial institutions and counterparty risk, OTC and debt instruments. At least 5 years in credit risk management.",
  ),
  listing(
    "Associate / Analyst, Credit Research – Bonds / Fixed Income",
    "DBS Bank (Hong Kong) Limited",
    jd + "96258397",
    "bonds",
    "亚洲美元及新元债发行人研究、财务模型和专题报告。关注 2–5 年固收或股票研究经验、Excel 和 Bloomberg。",
    "Asian USD and SGD issuers, financial models and thematic reports. Check 2–5 years of fixed income or equity research, Excel and Bloomberg.",
  ),
  listing(
    "Credit Analyst 信用分析师",
    "SDIC Securities International Financial Holdings Limited",
    jd + "96452949",
    "bonds",
    "中环。信用债发行人、国别风险与投资建议。2–5 年宏观或信用分析经验，中英文写作，香港永久居民或持有效非旅游签证。",
    "Central. Bond issuers, country risk and investment recommendations. 2–5 years in macro or credit, Chinese and English writing, HK permanent resident or valid non-tourist visa.",
  ),
  listing(
    "Public Credits Investment Analyst",
    "Lote and Partners",
    li + "public-credits-investment-analyst-at-lote-and-partners-4494320327",
    "bonds",
    "债券条款、偿付顺位与金融机构资本工具。关注 2–4 年投行建模、普通话与英语。",
    "Bond terms, ranking and financial institution capital instruments. Check 2–4 years in investment banking, financial modelling, Mandarin and English.",
  ),
  listing(
    "Credit Analyst Associate, Corporate Banking",
    "ALL-STAR AGENCY",
    li +
      "credit-analyst-associate-corporate-banking-at-all-star-agency-4499497770",
    "loans",
    "企业银行授信分析、贷前尽调与定期审查。关注 4 年公司银行信用分析经验，以及英语、粤语和普通话。",
    "Corporate lending, due diligence and periodic reviews. Check 4 years in corporate banking credit analysis, English, Cantonese and Mandarin.",
  ),
  listing(
    "AVP/VP, Credit Analyst, Blue-Chips Conglomerates",
    "Robert Half Hong Kong Limited",
    jd + "96355777",
    "loans",
    "大型企业信贷审批材料、跨境融资与贷后监控。关注 4–8 年公司银行经验和复杂集团分析。",
    "Corporate credit proposals, cross-border financing and monitoring. Check 4–8 years of corporate banking and conglomerate analysis.",
  ),
];
export const hosts: Record<string,string> = {
  "online.asia.ccb.com": "China Construction Bank (Asia) 建行亚洲",
  "www.bankcomm.com.hk": "Bank of Communications Hong Kong Branch 交通银行香港分行",
  "www.kering.com": "Kering 开云集团",
  "nio.jobs.feishu.cn": "NIO 蔚来",
  "moonton.jobs.feishu.cn": "Moonton 沐瞳科技",
  "careers.dewu.com": "Dewu 得物",
  "dbs.wd3.myworkdayjobs.com": "DBS 星展银行",
  "manulife.wd3.myworkdayjobs.com": "Manulife 宏利",
  "careers.pageuppeople.com": "Bank of China (Hong Kong) 中银香港",
  "apply.careers.hsbc.com": "HSBC 汇丰",
  "careers.fitch.group": "Fitch Group 惠誉",
  "jobs.bilibili.com": "Bilibili 哔哩哔哩",
  "jobs.bytedance.com": "ByteDance 字节跳动",
  "job.xiaohongshu.com": "Xiaohongshu 小红书",
  "jobs.mihoyo.com": "miHoYo 米哈游",
  "citi.wd5.myworkdayjobs.com": "Citi",
  "jobs.citi.com": "Citi",
  "htisec.wd3.myworkdayjobs.com": "Haitong International 海通国际",
  "htsc.wd102.myworkdayjobs.com": "Huatai 华泰",
  "mizuhogroup.wd102.myworkdayjobs.com": "Mizuho 瑞穗",
  "troweprice.wd5.myworkdayjobs.com": "T. Rowe Price 普信",
  "smithweb.wd108.myworkdayjobs.com": "Smith",
  "www.chiyubank.com": "Chiyu Bank 集友银行",
  "www.cmbi.com.hk": "CMB International 招银国际",
  "hk.taikangasset.cn": "Taikang Asset (HK) 泰康资管香港",
  "lhratingsglobal.com": "Lianhe Global 联合国际",
  "fubonbank.wd102.myworkdayjobs.com": "Fubon Bank 富邦银行",
  "careers.moodys.com": "Moody’s 穆迪",
  "mufgub.wd3.myworkdayjobs.com": "MUFG",
  "spgi.wd5.myworkdayjobs.com": "S&P Global",
  "kone.wd3.myworkdayjobs.com": "KONE",
  "springernature.wd3.myworkdayjobs.com": "Springer Nature",
  "boards.greenhouse.io": "Point72",
  "www.mongodb.com": "MongoDB",
  "job-boards.greenhouse.io": "Greenhouse",
  "job-boards.eu.greenhouse.io": "IMC",
  "www.janestreet.com": "Jane Street",
  "www.riotgames.com": "Riot Games 拳头游戏",
  "www.jumptrading.com": "Jump Trading",
  "jobs.standardchartered.com": "Standard Chartered 渣打银行",
  "jobs.smartrecruiters.com": "Bosch 博世",
  "careers.tencent.com": "Tencent 腾讯",
};
const hkSites: Record<string, string> = {
  citi:"wd5.myworkdayjobs.com/en-US/2",
  htisec:"wd3.myworkdayjobs.com/en-US/hti_careers",
  fubonbank:"wd102.myworkdayjobs.com/en-US/Fubon_HK_CAREER",
  htsc:"wd102.myworkdayjobs.com/en-US/huatai_careers",
  mizuhogroup:"wd102.myworkdayjobs.com/en-US/External",
  troweprice:"wd5.myworkdayjobs.com/en-US/TRowePriceInternational",
  smithweb:"wd108.myworkdayjobs.com/en-US/SMITH2",
  spgi:"wd5.myworkdayjobs.com/en-US/SPGI_Careers",
};
const citiJob = /^\/job\/(?:hong-kong|kowloon)\/[a-z0-9-]+\/287\/\d+$/;
const moodysJob = /^\/en\/job\/hong-kong-sar\/[a-z0-9-]+\/49841\/\d+$/;
export function hkOpening(source: string, id: string) {
  if (source === "bochk" && /^\/798\/cw\/en\/job\/\d{5,10}\/[a-z0-9-]+$/.test(id))
    return "https://careers.pageuppeople.com"+id;
  if (source === "dbs" && /^\/job\/(?:One-Island-East|The-Center|DBS-Bank-Tower|Millennium-City-6|Two-Harbour-Square|Mira-Place-Tower-A|Central-HK|Kowloon[\w-]*|Hong-Kong[\w-]*)\/[\w.,&()+-]+_[\w-]+$/.test(id))
    return "https://dbs.wd3.myworkdayjobs.com/en-US/DBS_Careers"+id;
  if ((source === "hsbc" || source === "standard") && /^\/job\/[\w.,%&()'+-]+\/\d+\/$/.test(id) && !/%(?![0-9a-f]{2})|%2f|%5c/i.test(id))
    return (source === "hsbc" ? "https://apply.careers.hsbc.com" : "https://jobs.standardchartered.com")+id;
  if (source === "citijobs" && citiJob.test(id)) return "https://jobs.citi.com"+id;
  if (source === "moodys" && moodysJob.test(id)) return "https://careers.moodys.com"+id;
  if (typeof source !== "string" || !Object.hasOwn(hkSites,source) || id.length > 360 ||
      !/^\/job\/(?:Hong-Kong|Kowloon|Central-HK|HK)(?:-[\w,-]*)?\/[\w.,&()+-]+_[\w-]*$/i.test(id) ||
      (source === "citi" && !/_\d+(?:-\d+)?$/.test(id))) return "";
  return "https://"+source+"."+hkSites[source]+id;
}
const employerPaths: Record<string, RegExp> = {
  "jobs.citi.com": citiJob,
  "www.chiyubank.com": /^\/cyben\/index\/fxwl\/gzjh\/credit_approval\/\d{19}\/index\.shtml$/,
  "lhratingsglobal.com": /^\/[a-z0-9-]*analyst[a-z0-9-]*\/$/,
  "careers.moodys.com": moodysJob,
  "jobs.smartrecruiters.com": /^\/BoschGroup\/\d{15}$/,
  "nio.jobs.feishu.cn": /^\/index\/position\/\d{15,22}\/detail$/,
  "moonton.jobs.feishu.cn": /^\/index\/position\/\d{15,22}\/detail$/,
  "careers.dewu.com": /^\/index\/position\/\d{15,22}\/detail$/,
  "www.kering.com": /^\/en\/talent\/job-offers\/asia\/[a-z0-9-]+\/$/,
  "jobs.bilibili.com": /^\/social\/positions\/\d+$/,
  "jobs.bytedance.com": /^\/experienced\/position\/\d+\/detail$/,
  "job.xiaohongshu.com": /^\/social\/position\/\d+$/,
  "careers.pageuppeople.com": /^\/798\/cw\/en\/job\/\d+\/[a-z0-9-]+$/,
  "dbs.wd3.myworkdayjobs.com": /^\/en-US\/DBS_Careers\/job\/[\w.,%&()/+-]+$/,
  "manulife.wd3.myworkdayjobs.com": /^\/en-US\/MFCJH_Jobs\/job\/[\w.,%&()/+-]+$/,
};
const greenhouseEmployers: Record<string, string> = {
  flowtraders: "Flow Traders", worldquant: "WorldQuant",
  flexport: "Flexport", okx: "OKX", schonfeld: "Schonfeld", virtu: "Virtu Financial", thetradedesk: "The Trade Desk",
};
export function employerName(url: string) {
  if (typeof url!=="string" || !safeLink(url)) return "";
  const u=new URL(url);
  if (u.port || !Object.hasOwn(hosts,u.hostname)) return "";
  if (u.hostname === "online.asia.ccb.com")
    return !u.hash && u.pathname === "/PersonalHKWeb/careeropportunity/actGetCareerJobList.do" &&
      /^\?lang=english&posno=[A-Z0-9-]+(?:%2F[A-Z0-9-]+)*$/.test(u.search) ? hosts[u.hostname] : "";
  if (u.hostname === "www.bankcomm.com.hk")
    return u.pathname + u.search === "/hk/shtml/bhk/en/2012886/2012940/2500146/2500163/list.shtml?channelId=2012886" &&
      /^#J\d+$/.test(u.hash) ? hosts[u.hostname] : "";
  if (u.hostname === "jobs.mihoyo.com")
    return !u.search && u.pathname === "/" && /^#\/position\/\d+$/.test(u.hash) ? hosts[u.hostname] : "";
  if (u.hash) return "";
  if (u.hostname === "www.cmbi.com.hk")
    return u.pathname === "/zh-HK/jobdetails" && /^\?id=\d{1,9}$/.test(u.search) ? hosts[u.hostname] : "";
  if (u.hostname === "hk.taikangasset.cn")
    return u.pathname === "/en/job_detail/job_detail.html" &&
      /^\?jobAdId=[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(u.search) ? hosts[u.hostname] : "";
  if (employerPaths[u.hostname])
    return !u.search && employerPaths[u.hostname].test(u.pathname) ? hosts[u.hostname] : "";
  if (u.hostname === "boards.greenhouse.io") {
    const id = u.pathname.match(/^\/point72\/jobs\/([0-9]{4,12})$/)?.[1];
    return id && u.search === "?gh_jid=" + id ? hosts[u.hostname] : "";
  }
  if (u.hostname === "www.mongodb.com")
    return u.pathname === "/careers/job/" && /^\?gh_jid=[0-9]{4,12}$/.test(u.search) ? hosts[u.hostname] : "";
  if (u.hostname === "job-boards.greenhouse.io") {
    const tenant = u.pathname.match(/^\/(flexport|okx|schonfeld|virtu|thetradedesk|flowtraders|worldquant)\/jobs\/[0-9]+$/)?.[1];
    return !u.search && tenant ? greenhouseEmployers[tenant] : "";
  }
  if (u.hostname === "job-boards.eu.greenhouse.io")
    return !u.search && /^\/imc\/jobs\/[0-9]{4,12}$/.test(u.pathname) ? hosts[u.hostname] : "";
  if (u.hostname === "www.jumptrading.com")
    return u.pathname === "/hr/job" && /^\?gh_jid=[0-9]{4,12}$/.test(u.search) ? hosts[u.hostname] : "";
  if (u.hostname === "www.janestreet.com" || u.hostname === "www.riotgames.com") {
    const path = u.hostname === "www.janestreet.com"
      ? /^\/join-jane-street\/apply\/([0-9]{4,12})$/
      : /^\/en\/work-with-us\/job\/([0-9]{4,12})$/;
    const id = u.pathname.match(path)?.[1];
    return id && u.search === "?gh_jid=" + id ? hosts[u.hostname] : "";
  }
  if (["jobs.standardchartered.com","apply.careers.hsbc.com","careers.fitch.group"].includes(u.hostname))
    return !u.search && /^\/job\/[\w.,%&()'+-]+\/\d+\/$/.test(u.pathname) ? hosts[u.hostname] : "";
  if (u.hostname==="careers.tencent.com")
    return /^\/jobdesc\.html\?postId=\d{10,22}$/.test(u.pathname+u.search) ? hosts[u.hostname] : "";
  if (!u.hostname.endsWith(".myworkdayjobs.com")) return "";
  const tenant = u.hostname.split(".")[0];
  if (Object.hasOwn(hkSites,tenant) && tenant !== "citi" && tenant !== "spgi")
    return hkOpening(tenant,u.pathname.slice(u.pathname.indexOf("/job/"))) === url ? hosts[u.hostname] : "";
  return !u.search && /^\/(?:en-US\/)?[\w-]+\/job\/[\w.,%&()/+-]+$/.test(u.pathname)
    ? hosts[u.hostname] : "";
}

export function origin(url: string) {
  if (employerName(url)) return "Employer";
  try {
    const h = new URL(url).hostname;
    if (/(^|\.)linkedin\.com$/i.test(h)) return "LinkedIn";
    if (/(^|\.)jobsdb\.com$/i.test(h)) return "JobsDB";
    if (h === "www.efinancialcareers.hk") return "eFinancialCareers";
    if (h === "www.hays.com.hk") return "Hays";
    if (h === "www.michaelpage.com.hk") return "Michael Page";
    if (h === "www.liepin.com") return "猎聘";
    if (h === "jobs.51job.com" || h === "we.51job.com") return "前程无忧";
    if (h === "www.zhipin.com" || h === "m.zhipin.com") return "BOSS 直聘";
    if (h === "maimai.cn" || h === "h3.maimai.cn") return "脉脉";
    return h;
  } catch {
    return "";
  }
}
export function safeLink(url: string) {
  try {
    const u = new URL(url);
    return (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !!u.hostname &&
      url.length <= 2048
    );
  } catch {
    return false;
  }
}
export function canonical(url: string) {
  if (!safeLink(url)) return "";
  const u = new URL(url),
    site = origin(url);
  const number =
    site === "JobsDB"
      ? u.pathname.match(/^\/job\/(\d+)/)?.[1]
      : site === "LinkedIn"
        ? u.pathname.match(/\/jobs\/view\/(?:[^/]+-)?(\d+)\/?$/)?.[1] ||
          u.searchParams.get("currentJobId")
        : "";
  if (site === "猎聘" && /^\/(job|a)\/\d+\.shtml$/.test(u.pathname))
    return site + u.pathname;
  if (site === "前程无忧" && /^\/[a-z0-9-]+\/\d+\.html$/.test(u.pathname))
    return site + u.pathname.split("/").pop();
  if (site === "BOSS 直聘" && /^\/job_detail\/[\w-]+\.html$/.test(u.pathname))
    return site + u.pathname;
  if (site === "脉脉" && /^\/n\/job\/geo\/[\w-]{22}\/?$/.test(u.pathname))
    return site + u.pathname.replace(/\/$/, "");
  return number ? site + number : u.href;
}
export function searchTerm(term: string) {
  return roleWords(term).en;
}
export const isHkJobList = (url:string) =>
  /^https:\/\/hk\.jobsdb\.com\/(?:[a-z0-9_~-]|%[0-9a-fA-F]{2}){1,500}-jobs$/.test(url) ||
  /^https:\/\/hk\.linkedin\.com\/jobs\/(?:[a-z0-9_~-]|%[0-9a-fA-F]{2}){1,500}-jobs\?sortBy=DD$/.test(url);
export function boardLinks(term: string, place: string) {
  const key = searchTerm(term) || "Credit Analyst",
    city = mainland(place)?.en || place.trim() || "Hong Kong";
  const slug = (s: string) =>
    encodeURIComponent(s.toLowerCase().replace(/[\s\/]+/g, "-"));
  const hk = hkCity(city);
  return [
    [
      "LinkedIn",
      hk && /^credit analyst$/i.test(key)
        ? "https://hk.linkedin.com/jobs/credit-analyst-jobs"
        : "https://www.linkedin.com/jobs/search/?" +
          new URLSearchParams({
            keywords: key,
            location: hk ? "Hong Kong" : city,
          }),
    ],
    [
      "JobsDB",
      "https://hk.jobsdb.com/" +
        slug(key) +
        "-jobs" +
        (hk ? "" : "/in-" + slug(city)),
    ],
  ];
}
const names: Partial<Record<Topic, string>> = {
  bonds:
    "信用分析师 信用分析 信用研究 信用債 债券 债券研究 固定收益 固收 信用債券 信用分析師 credit analyst fixed income research credit research bond bonds",
  institutions:
    "信用分析师 信用分析師 金融机构 金融機構 交易对手 交易對手 信用风险 信用風險 credit analyst institutional credit counterparty",
  loans:
    "信用分析师 信用分析師 信贷 信貸 授信 银行 銀行 信用风险 credit analyst corporate banking loan",
  other: "",
};
export function searchListings(
  query: string,
  location: string,
  site: string,
  topic: string,
) {
  const city = location.trim().toLowerCase();
  const tokens = searchTerm(query).toLowerCase().split(/\s+/).filter(Boolean);
  return listings.filter((j) => {
    const hay = [
      j.company,
      j.title,
      j.summary,
      j.english,
      names[j.topic],
      j.city,
    ]
      .join(" ")
      .toLowerCase();
    return (
      (!site || site === origin(j.url)) &&
      (!topic || topic === j.topic) &&
      (!city ||
        ["hk", "香港", "hong kong sar"].includes(city) ||
        j.city.toLowerCase().includes(city)) &&
      tokens.every((term) => hay.includes(term))
    );
  });
}
export const stages = (t: T) => [
  t("Saved", "想申请"),
  t("Preparing", "准备中"),
  t("Applied", "已投递"),
  t("Interview", "面试中"),
  t("Offer", "已获录用"),
  t("Closed", "已结束"),
];
export function validRecords(data: any): data is Records {
  const str = (s: unknown, n: number) => typeof s === "string" && s.length <= n;
  const day = (s: string) =>
    s === "" ||
    (typeof s === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(s) &&
      Number.isFinite(Date.parse(s)) &&
      new Date(s).toISOString().startsWith(s));
  if (
    !data ||
    !str(data.resume, 80000) ||
    (data.experience !== undefined && (
      !Array.isArray(data.experience) || data.experience.length > maxNotes ||
      !data.experience.every(validNote) ||
      new Set(data.experience).size !== data.experience.length
    )) ||
    !Array.isArray(data.jobs) ||
    data.jobs.length > 1000
  )
    return false;
  const topics = topicNames(en=>en);
  const validAnswers=(a:unknown)=>Array.isArray(a) && a.length===3 && a.every(s=>str(s,8000));
  const ids = new Set(),
    links = new Set();
  for (const j of data.jobs) {
    if (
      !j ||
      (j.fromSearch !== undefined && typeof j.fromSearch !== "boolean") ||
      (j.snippet !== undefined && typeof j.snippet !== "boolean") ||
      (j.listUrl !== undefined &&
        (!str(j.listUrl, 1200) ||
          j.url !== "" ||
          !isHkJobList(j.listUrl) && !/^https:\/\/we\.51job\.com\/pc\/search\?jobArea=\d{6}&keyword=(?:[\w.~-]|%[a-fA-F0-9]{2}){1,900}$/.test(
            j.listUrl,
          ))) ||
      !str(j.id, 80) ||
      !/^[a-z0-9-]+$/i.test(j.id) ||
      ids.has(j.id) ||
      !str(j.title, 250) ||
      !j.title.trim() ||
      !str(j.company, 250) ||
      !j.company.trim() ||
      !str(j.city, 160) ||
      !str(j.url, 2048) ||
      (j.url && (!safeLink(j.url) || links.has(canonical(j.url)))) ||
      !str(j.summary, 16000) ||
      !str(j.english, 16000) ||
      !Object.hasOwn(topics, j.topic) ||
      (j.focus !== undefined && (typeof j.focus !== "string" || !Object.hasOwn(topics,j.focus))) ||
      (j.practiceHistory !== undefined && (!j.practiceHistory || typeof j.practiceHistory !== "object" ||
        Array.isArray(j.practiceHistory) || !Object.entries(j.practiceHistory).every(([k,a])=>Object.hasOwn(topics,k)&&validAnswers(a)))) ||
      typeof j.topic !== "string" ||
      !Number.isInteger(j.stage) ||
      j.stage < 0 ||
      j.stage > 5 ||
      !day(j.next) ||
      !day(j.applied) ||
      !str(j.note, 8000) ||
      !str(j.cv, 90000) ||
      !validAnswers(j.answers)
    )
      return false;
    ids.add(j.id);
    if (j.url) links.add(canonical(j.url));
  }
  return true;
}
const evidenceTerms = [
  [/财务报表|財務報表|财报分析|financial statements?|financial analysis|财务分析|財務分析/i, "financial analysis", "财务分析"],
  [/现金流|現金流|cash[- ]?flow/i, "cash flow", "现金流"],
  [/信用风险|信贷风险|風險評估|风险评估|credit risk|risk assessment/i, "risk assessment", "风险评估"],
  [/信用报告|授信报告|信贷报告|credit (?:proposals?|reports?|memos?)/i, "credit reports", "授信报告"],
  [/\bpython\b/i, "Python", "Python"],
  [/数据仓库|数仓|數據倉庫|data warehous/i, "data warehouse", "数据仓库"],
  [/\bETL\b/i, "ETL", "ETL"],
  [/数据清洗|數據清洗|data clean/i, "data cleaning", "数据清洗"],
  [/看板|仪表盘|dashboard/i, "dashboards", "数据看板"],
  [/数据分析|數據分析|data analy/i, "data analysis", "数据分析"],
  [/指标|指標|metrics?|kpi/i, "metrics", "指标"],
  [/实验|實驗|experiments?|a\/b test/i, "experiments", "实验"],
  [
    /可视化|可視化|visuali[sz]ation|tableau|power bi/i,
    "visualization",
    "可视化",
  ],
  [/\bSQL\b/i, "SQL", "SQL"],
  [/高收益|高收益債|high.yield|stressed debt/i, "high yield", "高收益债"],
  [/交易对手|交易對手|counterpart/i, "counterparty", "交易对手"],
  [/评级|評級|\bratings?\b/i, "ratings", "评级"],
  [/保险|保險|insurance/i, "insurance", "保险"],
  [
    /金融机构|金融機構|金融企业|financial institution|institutional credit/i,
    "financial institutions",
    "金融机构",
  ],
  [
    /信用债|固定收益|固收|債券|债券|fixed income|bonds?/i,
    "fixed income",
    "固收",
  ],
  [/信用|信貸|信贷|授信|credit/i, "credit", "信用分析"],
  [/流动性|流動性|liquidity/i, "liquidity", "流动性"],
  [/财务模型|财务建模|financial modell?ing|financial model/i, "modelling", "财务建模"],
  [/研究|research/i, "research", "研究"],
  [/压力测试|壓力測試|stress.test/i, "stress testing", "压力测试"],
  [/违约回收|回收率|recover(y|ies)/i, "recoveries", "违约回收"],
  [/场外交易|場外交易|\bOTC\b/i, "OTC", "场外交易"],
  [/离岸|離岸|offshore|境外(?:债|信用|中资美元债|固定收益)|海外债券|美元债|外币债/i, "offshore", "离岸"],
  [/粤语|粵語|cantonese/i, "Cantonese", "粤语"],
  [/Bloomberg/i, "Bloomberg", "Bloomberg"],
] as const;
function matchLines(text: string, experience: string[]) {
  // Skip proposed work as a whole, including wrapped continuation lines.
  let proposal = false;
  const history = text.split(/\n/).filter((line) => {
    if (
      line.length <= 42 &&
      /研究拓展|研究计划|研究兴趣|未来方向|research (interests|plans)|proposed work/i.test(
        line,
      )
    )
      proposal = true;
    else if (
      line.length <= 52 &&
      /工作经历|研究经历|代表性研究|工作經歷|项目经验|professional experience|employment|work history|education|projects|publications/i.test(
        line,
      )
    )
      proposal = false;
    return !proposal;
  });
  return [
    ...new Set(
      [...history, ...experience.filter(s => !unproven.test(s))]
        .flatMap((line) => line.split(/(?<=。)/))
        .map((s) => s.trim())
        .filter(
          (s) =>
            s.length >= 5 &&
            s.length <= 500 &&
            !/@|电话|邮箱|出生|现居|住址|\d{10,}|研究兴趣|拟将|拟开展|计划|希望|未来|将探索|关注.{0,8}应用|research interests|plan to|intend to|interested in/i.test(
              s,
            ),
        ),
    ),
  ];
}

const dutiesText = (job: Listing) => [job.title, job.summary, job.english].join("\n");
export function savedReviewer(text: string, experience: string[], t: T) {
  const review = createReviewer(matchLines(text, experience), t);
  return (job: Listing) => review(dutiesText(job));
}

export function evidence(job: Listing, text: string, t: T, experience: string[] = []) {
  const jd = job.title + " " + job.summary + " " + job.english;
  const terms = evidenceTerms.filter(([re]) => re.test(jd));
  const words = [...new Set(jd.toLowerCase().match(/[a-z][a-z+#.]{3,}/g) || [])]
    .filter(
      (w) =>
        ![
          "your",
          "with",
          "this",
          "from",
          "that",
          "have",
          "will",
          "work",
          "good",
          "team",
          "years",
        ].includes(w),
    )
    .slice(0, 80);
  const lines = matchLines(text, experience);
  const review = reviewDuties(dutiesText(job), lines, t);
  const priority = review.items.filter((i) => i.status === "direct").map((i) => i.quote);
  const ranked = lines
    .filter((line) => !unproven.test(line))
    .map((line) => ({
      line,
      score:
        (priority.some((quote) => line.includes(quote)) ? 20 : 0) +
        terms.reduce(
          (n, [re]) =>
            n +
            (re.test(line)
              ? /高收益|交易对手|金融机构|离岸|财务模型|粤语|Bloomberg/.test(
                  re.source,
                )
                ? 9
                : 3
              : 0),
          0,
        ) + words.filter((w) => line.toLowerCase().includes(w)).length,
    }))
    .filter((v) => v.score > 0)
    .sort((a, b) => b.score - a.score);
  // A shared term is only a lead. Never promote an explicitly negated skill.
  const supported = (re: RegExp) => lines.find((l) => re.test(l) && !unproven.test(l));
  return {
    review,
    matches: terms.flatMap(([re, en, zh]) => {
      const quote = supported(re);
      return quote ? [{name:t(en, zh), quote}] : [];
    }),
    hits: ranked.slice(0, 4).map((v) => v.line),
    missing: terms
      .filter(([re]) => !supported(re))
      .map(([, en, zh]) => t(en, zh)),
  };
}
export function questions(job: Listing, t: T) {
  const kind=practiceTopic(job);
  if (kind==="data")
    return [
      [
        t(
          "A dashboard shows a 15% drop in conversion. What would you verify first?",
          "看板显示转化率下降了 15%，你会先检查什么？",
        ),
        t(
          "Check the definition, data freshness and tracking changes before segmenting by channel.",
          "先核对指标口径、数据延迟和埋点变化，再按渠道拆分。",
        ),
      ],
      [
        t(
          "How would you avoid double counting customers after a SQL join?",
          "用 SQL 关联订单与用户时，你如何避免重复计数？",
        ),
        t(
          "Explain row granularity, join keys and one reconciliation check.",
          "讲清每行代表什么、关联键和一种对账方法。",
        ),
      ],
      [
        t(
          "Which decision changed after your analysis?",
          "举一个你的分析改变业务决策的例子。",
        ),
        t(
          "Describe the baseline, your contribution and how you measured the outcome.",
          "说明基线、个人贡献和效果验证方法。",
        ),
      ],
    ];
  const generalCredit = kind === "credit";
  const first =
    kind === "bonds" &&
    /评级体系|rating systems/i.test(job.summary + job.english)
      ? t(
          "An issuer passes your rating cutoff but its credit spread has widened sharply. Would you keep it on the approved list?",
          "发行人评级仍达标，信用利差却明显走阔。你会把它留在可投名单里吗？",
        )
      : kind === "bonds"
        ? t(
            "A bond issuer reports rising profits but negative operating cash flow. How would you reassess its credit?",
            "发行人利润增长，经营现金流却持续为负，你会怎样重评信用？",
          )
        : kind === "institutions"
          ? t(
              "What would make you cut a financial counterparty’s limit?",
              "哪些信号会让你下调金融机构的交易对手额度？",
            )
          : kind === "loans"
            ? t(
                "How would you assess a group loan if the borrower depends on its parent?",
                "借款人依赖母公司支持，你怎样分析集团授信和还款来源？",
              )
            : generalCredit
              ? t(
                  "Sales are growing, but collections are slowing. Would you raise the customer’s credit limit?",
                  "客户销售额增长，回款却变慢了。你会提高它的信用额度吗？",
                )
              : t(
                  "Which previous project best demonstrates the main skill this role requires?",
                  "哪段工作最能体现这个岗位需要的能力？",
                );
  const highYield = kind === "bonds" && /high.yield|高收益/i.test(job.title + job.summary);
  const second = highYield
    ? t(
        "How would you stress-test recoveries on a distressed high-yield bond?",
        "高收益债陷入困境，你如何测算不同清偿顺序下的回收率？",
      )
    : kind === "other" && !generalCredit
      ? t(
          "What decision was yours and how did you measure its impact?",
          "哪项决策是你做的，怎么验证效果？",
        )
      : t(
          "Describe an early warning that led you to change a recommendation. What happened next?",
          "讲一次你提前识别风险、改变建议的经历。后来发生了什么？",
        );
  const special = roleQuestions(t);
  const pair=Object.hasOwn(special,kind) ? special[kind as keyof typeof special] : [
    [
      first,
      generalCredit
        ? t(
            "Compare receivables ageing, cash flow and customer concentration. Explain what would change your limit.",
            "比较应收账款账龄、经营现金流和客户集中度，说明哪些证据会改变你的额度建议。",
          )
        : t(
            "Walk through the data, a conflicting signal and your decision.",
            "说明所用数据、相反信号和判断依据。",
          ),
    ],
    [
      second,
      highYield
        ? t(
            "Explain collateral, priority and your base and downside assumptions. What changes your decision?",
            "说明抵押物、清偿顺位和基准及压力情景的假设。什么结果会改变你的建议？",
          )
        : t(
            "State your role, action and a verifiable result. Omit client names.",
            "说明本人职责、采取的行动及可核实的结果，隐去客户名称。",
          ),
    ],
  ];
  return [
    ...pair,
    [
      t("Why this role at ", "为什么考虑这份工作？ ") +
        job.company +
        " · " +
        job.title,
      t(
        "Connect one relevant achievement to the brief and address a gap honestly.",
        "用一项相关成果回应岗位要求，并如实说明尚需补足的经验。",
      ),
    ],
  ];
}
