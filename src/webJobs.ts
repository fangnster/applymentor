import { mainland, hkCity, roleWords } from "./jobMarkets";
export type T = (en: string, zh: string) => string;
import { type Topic, topicNames } from "./practiceTracks";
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
export function indeedLink(term: string, place: string) {
  const city = place.trim();
  const host = hkCity(city) ? "hk"
    : /^(?:london|manchester|edinburgh|birmingham, uk|uk|united kingdom)(?:, (?:england|uk|united kingdom))?$/i.test(city) ? "uk"
    : /^(?:toronto|vancouver|montreal|ottawa|canada)(?:, canada)?$/i.test(city) ? "ca"
    : /^(?:singapore|新加坡)$/i.test(city) ? "sg"
    : /^(?:sydney|melbourne|brisbane|australia)(?:, australia)?$/i.test(city) ? "au"
    : "www";
  return "https://" + host + ".indeed.com/jobs?" +
    new URLSearchParams({ q: searchTerm(term), l: hkCity(city) ? "Hong Kong" : city });
}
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
export { checked, listings, searchListings } from "./seekerArchive";
export { questions, evidence, savedReviewer } from "./seekerReview";
