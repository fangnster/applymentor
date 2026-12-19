// Only named markets use mainland search. Never send unknown locations to extra sources.
const cities = [
  ["上海", "Shanghai", "020", "020000", "101020100"],
  ["北京", "Beijing", "010", "010000", "101010100"],
  ["深圳", "Shenzhen", "050090", "040000", "101280600"],
  ["广州", "Guangzhou", "050020", "030200", "101280100"],
  ["杭州", "Hangzhou", "070020", "080200", "101210100"],
  ["南京", "Nanjing", "060020", "070200", "101190100"],
  ["成都", "Chengdu", "280020", "090200", "101270100"],
  ["武汉", "Wuhan", "170020", "180200", "101200100"],
  ["苏州", "Suzhou", "060080", "070300", "101190400"],
  ["西安", "Xi'an", "270020", "200200", "101110100"],
];
export const domestic = ["猎聘", "前程无忧", "BOSS 直聘", "脉脉"];
export function mainland(city: string) {
  const value = city
    .trim()
    .replace(/(?:市|[,， ]+China|[,， ]+中国)$/i, "")
    .replace(/['’]/g, "")
    .toLowerCase();
  const row = cities.find(
    ([cn, en]) => value === cn || value === en.toLowerCase().replace("'", ""),
  );
  if (!row) return null;
  const [cn, en, lp, area, boss] = row;
  return { cn, en, lp, area, boss };
}
export const hkCity = (s: string) =>
  /^(香港|香港特別行政區|香港特别行政区|hk|hong kong|hong kong sar)$/i.test(
    s.trim(),
  );
const roles = [
  [
    "数据分析师",
    "Data Analyst",
    /^(?:数[据據]分析[师師]?|數據分析[師师]?|data analysts?|data analytics)$/i,
  ],
  [
    "信用分析师",
    "Credit Analyst",
    /^(?:信用分析[师師]?|信[贷貸]分析[师師]?|credit analysts?)$/i,
  ],
  [
    "信用风险分析师",
    "Credit Risk Analyst",
    /^(?:信用[风風][险險]分析[师師]|credit risk analyst)$/i,
  ],
  [
    "固收研究",
    "Fixed Income Research",
    /^(?:固收研究|固定收益研究|fixed income research)$/i,
  ],
  ["高收益债", "High Yield", /^(?:高收益[债債]|high yield)$/i],
  ["数据工程师", "Data Engineer", /^(?:数据工程师|data engineer)$/i],
  ["商业分析师", "Business Analyst", /^(?:商业分析师|business analyst)$/i],
  ["产品经理", "Product Manager", /^(?:产品经理|product manager)$/i],
] as const;

// Match the role itself. Mentions in a description or department do not
// turn a marketing job into an engineering or investment research role.
const tracks: [string, string, RegExp, RegExp][] = [
  ["软件工程师", "Software Engineer", /^(软件开发(工程师)?|软件工程师|software (developer|engineer))$/i,
    /软件(开发|研发|工程师)|后[端台]开发|前端开发|software (developer|engineer)/i],
  ["Java开发", "Java Developer", /^java\s*((后端)?开发(工程师)?|工程师|developer|engineer)?$/i,
    /(?:^|[^a-z])java(?![a-z]).{0,10}(开发|研发|工程师|developer|engineer)/i],
  ["前端开发", "Frontend Engineer", /^(web\s*)?(前端(开发)?(工程师)?|front[ -]?end (developer|engineer))$/i,
    /前端.{0,6}(开发|研发|工程师)|front ?end (developer|engineer)/i],
  ["后端开发", "Backend Engineer", /^(后[端台](开发)?(工程师)?|back[ -]?end (developer|engineer))$/i,
    /(后[端台]|服务端).{0,6}(开发|研发|工程师)|back ?end (developer|engineer)/i],
  ["算法工程师", "Algorithm Engineer", /^(算法工程师|algorithm engineer)$/i,
    /算法(研发|开发)?工程师|algorithm engineer/i],
  ["机器学习工程师", "Machine Learning Engineer", /^(机器学习(工程师)?|machine learning( engineer)?)$/i,
    /机器学习|machine learning|\bml engineer/i],
  ["人工智能工程师", "AI Engineer", /^(人工智能|ai)\s*(工程师|engineer)?$/i,
    /(大模型|人工智能|机器学习|深度学习|强化学习|多模态|machine learning|\b(ai|llm)\b).{0,16}(算法|研究员|工程师|开发|研发|训练|推理|engineer|scientist)/i],
  ["大模型工程师", "LLM Engineer", /^(大模型(开发|工程师)?|llm( engineer)?)$/i,
    /(大模型|\bllm\b|large language model).{0,14}(算法|研究员|工程师|开发|研发|训练|推理|engineer)/i],
  ["大模型算法工程师", "LLM Algorithm Engineer", /^(大模型算法(工程师)?|llm algorithm engineer)$/i,
    /(大模型|\bllm\b).{0,8}(算法|algorithm)|(算法|algorithm).{0,8}(大模型|\bllm\b)/i],
  ["量化研究", "Quantitative Research", /^(量化研究(员)?|quant(itative)? research(er)?)$/i,
    /量化.{0,6}研究|\bquant(itative)? research/i],
  ["证券分析师", "Equity Analyst", /^(证券分析师?|equity analyst)$/i,
    /证券分析师|证券研究员|equity (analyst|research analyst)/i],
  ["金融风控", "Financial Risk", /^(金融(风控|风险管理)|financial risk( management)?)$/i,
    /(支付|信贷|信用|证券|量化|金融|反洗钱).{0,5}(风控|风险)|\b(financial|credit|market) risk\b/i],
  ["金融分析师", "Financial Analyst", /^(金融分析师?|financial analyst)$/i,
    /金融分析师?|\bfinancial analyst\b/i],
  ["金融科技", "Fintech", /^(金融科技|fintech)$/i, /金融科技|\bfintech\b/i],
];
const trackByName = new Map(tracks.map(row => [row[1].toLowerCase(), row[3]]));

export function roleWords(term: string) {
  const raw = term.trim().replace(/\s+/g, " ");
  const place = [["香港", "Hong Kong"], ...cities].find(
    ([cn, en]) =>
      raw.startsWith(cn) ||
      raw.toLowerCase().startsWith(en.toLowerCase() + " "),
  );
  const word = place
    ? raw
        .slice(raw.startsWith(place[0]) ? place[0].length : place[1].length)
        .replace(/^市?\s*/, "")
    : raw;
  const row = roles.find(([, , match]) => match.test(word)) ?? tracks.find(([, , match]) => match.test(word));
  return { cn: row?.[0] || word, en: row?.[1] || word, place: place?.[0] };
}
export function maimaiList(city: string, page = 1) {
  const m = mainland(city);
  return (
    "https://h3.maimai.cn/n/platform/job-list" +
    (m
      ? "?city=" + encodeURIComponent(m.cn) + (page > 1 ? "&page=" + page : "")
      : "")
  );
}
export function mainlandLinks(term: string, city: string) {
  const m = mainland(city),
    q = encodeURIComponent(roleWords(term).cn);
  return [
    [
      "猎聘",
      "https://www.liepin.com/zhaopin/?" +
        (m ? "city=" + m.lp + "&" : "") +
        "key=" +
        q,
    ],
    [
      "前程无忧",
      "https://we.51job.com/pc/search?" +
        (m ? "jobArea=" + m.area + "&" : "") +
        "keyword=" +
        q,
    ],
    [
      "BOSS 直聘",
      "https://www.zhipin.com/web/geek/job?" +
        (m ? "city=" + m.boss + "&" : "") +
        "query=" +
        q,
    ],
    ["脉脉", maimaiList(city)],
  ];
}
export function titleMatch(term: string, title: string, detail = "") {
  const role = roleWords(term),
    key = role.en.toLowerCase(),
    label = title.toLowerCase().replace(/[-_/]+/g, " ");
  const words = key.split(/\s+/).filter(Boolean);
  if (!words.length) return 0;
  const track = trackByName.get(key);
  if (track) {
    if (/讲师|培训|课程|招生|销售|售前|催收|\b(sales|trainer|instructor)\b/i.test(label)) return 0;
    if (key !== "fintech" && /产品经理|运营经理|产品运营|市场营销|product manager/i.test(label)) return 0;
    if (!track.test(label)) return 0;
    if (/实习|校招|\bintern(ship)?\b/.test(label) ||
        (key === "financial risk" && /解决方案|产品|solution/.test(label))) return 1;
    return 2;
  }
  if (key === "data analyst") {
    if (
      /数据分析[师岗]?|數據分析[師崗]?|\bdata (?:and insights |insights )?analysts?\b|\banalysts?[, ]+data analytics\b/i.test(
        label,
      ) &&
      !/数据分析(?:课程|培训|讲师|销售|产品经理)|data analytics (?:sales|instructor)/i.test(
        label,
      )
    )
      return 2;
    return /\b(?:business|product|marketing|customer|growth|operations?|data) analytics\b|\b(?:business intelligence|bi|insights?) analyst\b|商业分析|商業分析|经营分析|營運分析|运营分析|用戶分析|用户分析|业务分析|数据洞察|數據洞察/i.test(
      label,
    )
      ? 1
      : 0;
  }
  if (key === "credit analyst") {
    if (
      /^(?:(?:senior|assistant)\s+)?officer[, ]+credit analysis(?:$|\s*(?:[–—(]|\d+ (?:year|month)))|信用分析|信[貸贷]分析|信用研究|\bcredit\s+(?:(?:research|risk|fixed income|investment|ratings?|portfolio|financial)\s+)?analysts?\b|\banalysts?\b[ ,()]+credit(?:\s+(?:research|analysis|risk|markets?|ratings?|fixed income)\b|$)/i.test(
        label,
      ) &&
      !/\b(?:mis|quantitative|administration|collections?|credit cards?)\b|信用卡|催收/i.test(
        label,
      )
    )
      return 2;
    return /\bcredit\b|信[贷貸用]|fixed income|債券|债券|固收/i.test(label) ||
      /credit (analys|research)/i.test(detail)
      ? 1
      : 0;
  }
  if (
    words.every((w) => label.includes(w)) ||
    label.includes(role.cn.toLowerCase())
  )
    return 2;
  return words.every((w) => (label + " " + detail.toLowerCase()).includes(w))
    ? 1
    : 0;
}
