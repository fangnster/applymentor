import { hkCity, mainland, roleWords, titleMatch } from "./jobMarkets";
import { hkOpening, employerName, detectTopic } from "./webJobs";
import type { Hit, SearchResult } from "./jobSearch";
import { hosted } from "./usage";

const bosch = "https://api.smartrecruiters.com/v1/companies/BoschGroup/postings";
export const bankFeed = "https://applymentor-web.pages.dev/v1/hk-openings";

// Fixed board identifiers, public city names and curated topics only.
// No saved records, user-provided strings, keys or credentials leave this module.
export async function readEmployers(
  term: string, city: string, signal: AbortSignal, show: (rows: Hit[]) => void,
  issue: (reason: NonNullable<SearchResult["citiIssue"]>) => void,
) {
  const market = mainland(city), hk = hkCity(city);
  if (signal.aborted || (!market && !hk)) return;
  const topic = roleWords(term).en.toLowerCase();
  const seen = new Set<string>();
  const tasks: Promise<void>[] = [];

  async function read(url: string, body?: object) {
    const r = await fetch(url, {
      priority: url === bankFeed ? "high" : "auto",
      cache: "no-store", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", signal,
      ...(body ? { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(body) } : {}),
    });
    if (r.status !== 200 || Number(r.headers.get("age")) > 0 ||
        Number(r.headers.get("content-length")) > 3000000 || signal.aborted) throw Error("unavailable");
    return r;
  }

  function match(rows: unknown, parse: (row: any) => [string, string] | undefined, source = "") {
    if (signal.aborted || !Array.isArray(rows)) return;
    const hits: Hit[] = [], directAt = Date.now();
    for (const row of rows.slice(0,3000)) {
      if (!row || typeof row !== "object") continue;
      const item = parse(row);
      if (!item) continue;
      const [title, url] = item;
      const applySeen = source === "bochk" && row.apply === true;
      if (source === "bochk" && !applySeen) continue;
      if (typeof title !== "string" || !title.trim() || title.length > 250 ||
          /已停招|已下架|expired|position closed/i.test(title) || seen.has(url) ||
          (titleMatch(term,title) !== 2 && !(applySeen && topic === "credit analyst" &&
            /credit risk manager \((?:large )?corporate credit\)/i.test(title)))) continue;
      let company = employerName(url);
      if (!company) continue;
      if (source === "hsbc" && row.brand === "hangseng") company = "Hang Seng Bank 恒生银行";
      if (source === "standard" && row.brand === "mox") company = "Mox Bank";
      seen.add(url);
      hits.push({title, company, url, applySeen, officialGateway: applySeen && row.gateway===true, older: row.older === true, city: hk ? "Hong Kong" : market!.cn, directAt,
        indexed: new Date(directAt).toISOString().slice(0,10), related:false,
        ageMinutes:null, topic:detectTopic(title), summary:"", english:""});
    }
    if (hits.length && !signal.aborted) show(hits);
  }

  async function greenhouse(tenant: string) {
    const data = await (await read("https://boards-api.greenhouse.io/v1/boards/"+tenant+"/jobs")).json();
    match(data?.jobs, row => {
      const place = row.location?.name;
      if (typeof place !== "string" || !(hk ? hkCity(place) : mainland(place)?.cn === market!.cn) ||
          !Number.isSafeInteger(row.id) || row.id <= 0 ||
          row.absolute_url !== "https://job-boards.greenhouse.io/"+tenant+"/jobs/"+row.id) return;
      return [row.title,row.absolute_url];
    });
  }

  async function games(jobName: string) {
    const data = await (await read("https://ats.openout.mihoyo.com/ats-portal/v1/job/list",
      {jobName, pageNo:1, pageSize:20, channelDetailIds:[1], hireType:0})).json();
    if (data?.code !== 0 || data.success === false) return;
    match(data.data?.list, row => {
      if (row.jobNature !== "全职" || !/^\d{1,14}$/.test(String(row.id)) ||
          !Array.isArray(row.addressDetailList) ||
          !row.addressDetailList.some((a:any) => a?.addressDetail === market!.cn)) return;
      return [row.title,"https://jobs.mihoyo.com/#/position/"+row.id];
    });
  }

  async function engineering(place: string) {
    const data = await (await read(bosch+"?country=cn&city="+place+"&limit=100")).json();
    match(data?.content, row => {
      if (row.visibility !== "PUBLIC" || row.company?.identifier !== "BoschGroup" ||
          row.location?.country !== "cn" || row.location.city !== place || row.location.remote !== false ||
          typeof row.id !== "string" || !/^\d{15}$/.test(row.id) || row.ref !== bosch+"/"+row.id) return;
      return [row.name,"https://jobs.smartrecruiters.com/BoschGroup/"+row.id];
    });
  }

  async function banks() {
    let checked = false;
    try {
      await stream();
    } finally {
      if (!checked) issue(signal.aborted ? "timeout" : "network");
    }
    async function stream() {
      const response = await read(bankFeed);
      if (!response.body || !response.headers.get("cache-control")?.includes("no-store")) return;
      const reader = response.body.getReader(), decoder = new TextDecoder();
      let text = "", size = 0;
      try {
        while (!signal.aborted) {
          const {value,done} = await reader.read();
          if (done || (size += value.byteLength) > 65536) break;
          text += decoder.decode(value,{stream:true});
          const lines = text.split("\n");
          text = lines.pop()!;
          for (const line of lines) {
            const batch = JSON.parse(line);
            // Compare against the HTTP server clock, independent of device skew.
            const date = Date.parse(response.headers.get("date") || "") || Date.now();
            if (!Number.isSafeInteger(batch?.readAt) || Math.abs(date-batch.readAt)>10000) continue;
            if (batch.source === "citi") {
              checked = true;
              if (batch.status && !["ok","empty"].includes(batch.status))
                issue(batch.status === "limit" || batch.status === "timeout" ? batch.status : "network");
            }
            match(batch.rows, ({id,title}) => {
              if (typeof id !== "string") return;
              if (batch.source==="ccb" && /^[A-Z0-9/-]{1,60}$/.test(id))
                return [title,"https://online.asia.ccb.com/PersonalHKWeb/careeropportunity/actGetCareerJobList.do?lang=english&posno="+encodeURIComponent(id)];
              const url = hkOpening(batch.source,id);
              if (url) return [title,url];
            },batch.source);
          }
        }
      } finally { void reader.cancel().catch(()=>{}); }
    }
  }

  if (hk) {
    if (hosted && /credit|risk|bank|analyst|finance|investment|securities|rating|wealth|trader|equity|institutional|trading|信貸|信贷|信用|银行|銀行|金融|证券|證券|资管|投資|投资|评级/i.test(topic)) tasks.push(banks());
    tasks.push(greenhouse("okx"), greenhouse("schonfeld"));
  } else if (market) {
    if (market.cn === "上海") {
      const keyword = new Map([["data analyst","数据分析"],["software engineer","开发"],
        ["algorithm engineer","算法"],["machine learning","机器学习"],["ai engineer","人工智能"],
        ["frontend engineer","前端"],["backend engineer","后端"]]).get(topic);
      if (keyword) tasks.push(games(keyword));
      else tasks.push(greenhouse("thetradedesk"));
    }
    if (market.cn === "上海" || market.cn === "深圳") tasks.push(greenhouse("flexport"));
    if (market.cn === "北京") tasks.push(greenhouse("worldquant"));
    if (["上海","北京","杭州","南京","成都","武汉","苏州"].includes(market.cn)) tasks.push(engineering(market.en));
  }
  await Promise.allSettled(tasks);
}
