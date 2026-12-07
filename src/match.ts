import { mainlandCities, isGoLanguage, trackMatch } from "./vocabulary.js";
// Search vocabulary is deliberately separate from qualification evidence.
// A translated query can retrieve a posting without proving a candidate skill.
const roles = [
  ["data analyst", "数据分析师"],
  ["data scientist", "数据科学家"],
  ["machine learning engineer", "机器学习工程师", "ml engineer"],
  ["applied ai", "ai applications", "ai 应用", "ai应用"],
  ["backend", "back end", "server side", "后端", "服务端"],
  ["frontend", "front end", "前端"],
  ["fullstack", "full stack", "全栈"],
  [
    "engineer",
    "engineers",
    "engineering",
    "developer",
    "developers",
    "swe",
    "工程师",
    "开发",
    "开发者",
    "研发",
  ],
  ["software engineer", "software developer", "swe", "软件工程师", "软件开发"],
  ["sre", "site reliability", "站点可靠性", "运维开发"],
  ["devops", "dev ops", "开发运维"],
  ["platform engineer", "平台工程师"],
  ["android", "安卓"],
  ["ios", "苹果开发"],
  ["designer", "designers", "设计师"],
  ["design", "designer", "designers", "设计", "设计师"],
  ["manager", "managers", "经理"],
  ["product", "产品"],
  ["analyst", "analysts", "分析师"],
  ["scientist", "scientists", "科学家"],
  ["sales", "销售"],
  ["marketing", "市场营销"],
  ["intern", "interns", "internship", "实习", "实习生"],
  ["senior", "sr", "高级", "资深"],
  ["junior", "jr", "初级"],
  ["staff", "主任"],
  ["recruiter", "recruiters", "招聘专员"],
  ["operations", "运营"],
  ["ecommerce", "e commerce", "电商", "电子商务"],
  ["mobile", "移动端"],
  ["infrastructure", "infra", "基础设施"],
];
const places = [
  ["remote", "远程", "居家", "telecommute"],
  ["hybrid", "混合办公"],
  ["on site", "onsite", "现场办公"],
  ["worldwide", "全球", "anywhere"],
  ["us", "usa", "united states", "美国"],
  ["uk", "united kingdom", "英国"],
  ["canada", "加拿大"],
  ["singapore", "新加坡"],
  ["china", "中国", "中国大陆"],
  ["apac", "asia pacific", "亚太"],
  ["asia", "亚洲"],
  ["tokyo", "东京"],
  ["taipei", "台北"],
  ["beijing", "北京"],
  ["shanghai", "上海"],
  ["hangzhou", "杭州"],
  ["shenzhen", "深圳"],
  ["guangzhou", "广州"],
  ["chengdu", "成都"],
  ["nanjing", "南京"],
  ["wuhan", "武汉"],
  ["suzhou", "苏州"],
  ["xian", "xi’an", "xi'an", "西安"],
  ["hong kong", "香港"],
  ["japan", "日本"],
  ["europe", "欧洲"],
  ["germany", "德国"],
  ["australia", "澳大利亚"],
];
const other = [
  ["rag", "检索增强生成", "retrieval augmented generation"],
  ["ai agent", "ai agents", "智能体"],
  ["fine tuning", "微调"],
  ["pretraining", "预训练"],
  ["distributed training", "分布式训练"],
  ["inference", "推理优化", "推理"],
  ["business intelligence", "商业智能", "bi"],
  ["data", "数据"],
  ["security", "安全"],
  ["blockchain", "区块链"],
  ["web3", "web 3"],
  ["postgres", "postgresql"],
  ["k8s", "kubernetes"],
  ["golang", "go", "go语言"],
  ["node.js", "nodejs", "node js"],
  ["vue", "vuejs", "vue.js"],
  ["nextjs", "next.js", "next js"],
  ["spring boot", "springboot"],
  ["dotnet", ".net"],
  ["react", "react.js", "reactjs"],
  ["javascript", "js"],
  ["typescript", "ts"],
  ["machine learning", "机器学习", "ml"],
  ["ai", "人工智能", "artificial intelligence"],
  ["llm", "llms", "大语言模型", "大模型"],
  ["smart contract", "smart contracts", "智能合约"],
  ["distributed", "分布式"],
  ["testing", "测试"],
  ["api", "apis"],
];
const groups = [...roles, ...places, ...other];
const normalize = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[-_‐‑–—]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const chinese = new RegExp(
  "(" +
    groups
      .flat()
      .filter((x) => /[\u4e00-\u9fff]/.test(x))
      .sort((a, b) => b.length - a.length)
      .join("|") +
    ")",
  "g",
);
function words(v: any): string {
  if (typeof v === "string") return v;
  if (!v || typeof v !== "object") return "";
  return Object.entries(v)
    .filter(([k]) => !["id", "hash", "sha256", "history"].includes(k))
    .map(([, x]) => words(x))
    .join(" ");
}
const literal = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Preserve literal quoted searches. Mark technical Go references before lowercasing.
function searchable(raw: string) {
  const value = raw.normalize("NFKC");
  const tech = [...value.matchAll(/(?<![a-z0-9])go(?![a-z0-9])/gi)].some((m) =>
    isGoLanguage(
      m[0],
      value.slice(Math.max(0, m.index - 50), m.index),
      value.slice(m.index + 2, m.index + 50),
    ),
  );
  // Keep phrases intact. A separate marker is only matched by unquoted technology queries.
  return normalize(value) + (tech ? " \uE000" : "");
}
function token(raw: string, negative: boolean, quoted: boolean) {
  const word = normalize(raw);
  const group = groups.find((g) => g.includes(word));
  const variants = quoted
    ? [word]
    : group?.includes("golang")
      ? ["golang", "\uE000"]
      : group?.includes("中国")
        ? [...group, ...mainlandCities]
        : group || [word];
  const re = new RegExp(
    variants
      .map((x) => {
        const latin = /^[a-z0-9]/.test(x);
        // Match complete Latin terms, including punctuation in C++ and C#.
        return (
          (latin ? "(?:^|[^a-z0-9])" : "") +
          literal(x) +
          (latin ? "(?![a-z0-9+#])" : "")
        );
      })
      .join("|"),
  );
  return {
    word,
    negative,
    role: roles.includes(group!),
    place: places.includes(group!),
    test: (text: string) =>
      re.test(
        !quoted && group?.includes("remote")
          ? text.replace(
              /\b(?:no|not|non) remote\b|(?:非|不支持|不接受|不可|不提供)远程|远程(?:不支持|不可)/g,
              " ",
            )
          : text,
      ),
  };
}
function parse(q: string) {
  const parts: ReturnType<typeof token>[] = [];
  for (const m of q
    .normalize("NFKC")
    .replace(/[“”]/g, '"')
    .matchAll(/(-?)(?:"([^"]+)"|([^\s"]+))/g)) {
    const quoted = m[2] != null;
    const raw =
      m[2] ??
      m[3].replace(
        /(后端|前端|全栈|服务端)(?:开发|研发)(?:工程师)?/g,
        "$1工程师",
      );
    const split = quoted
      ? [raw]
      : raw.replace(chinese, " $1 ").trim().split(/\s+/);
    for (const part of split)
      if (normalize(part)) parts.push(token(part, !!m[1], quoted));
  }
  return parts;
}
export function matches(q: string, ...fields: any[]) {
  if (!q.trim()) return true;
  const text = searchable(words(fields));
  return parse(q).every((term) => term.test(text) !== term.negative);
}
export function indexPosting(j: any) {
  return {
    title: searchable(j.title || ""),
    company: searchable(j.company || ""),
    location: searchable(j.location || ""),
    body: searchable(j.jd || ""),
  };
}
export type Explanation = {
  title: string[];
  company: string[];
  location: string[];
  body: string[];
};
export function compileSearch(q: string, where = "", scope = "smart") {
  const broad = new Map([
    ["ai应用", "apps"],
    ["人工智能应用", "apps"],
    ["aiapplications", "apps"],
    ["ai底层", "core"],
    ["人工智能底层", "core"],
    ["aiinfrastructure", "core"],
    ["数据分析", "data"],
    ["dataanalytics", "data"],
  ]);
  const track =
    scope === "smart" &&
    broad.get(q.normalize("NFKC").toLowerCase().replace(/\s+/g, ""));
  const terms = parse(q),
    locations = parse(where);
  return (job: any, index = indexPosting(job)): Explanation | null => {
    const found: Explanation = {
      title: [],
      company: [],
      location: [],
      body: [],
    };
    for (const part of locations) {
      if (part.test(index.location) === part.negative) return null;
      if (!part.negative) found.location.push(part.word);
    }
    if (track) {
      const word = trackMatch(track, job);
      if (!word) return null;
      found[trackMatch(track, { title: job.title }) ? "title" : "body"].push(
        word,
      );
      return found;
    }
    for (const part of terms) {
      const allowed: (keyof Explanation)[] =
        scope === "title" || part.negative
          ? ["title"]
          : scope === "smart" && part.role
            ? ["title"]
            : scope === "smart" && part.place
              ? ["location", "title"]
              : ["title", "company", "location", "body"];
      const field = allowed.find((k) => part.test(index[k]));
      if (part.negative) {
        if (field) return null;
        continue;
      }
      if (!field) return null;
      found[field].push(part.word);
    }
    return found;
  };
}
// Internal ordering only. Never present a keyword count as a hiring probability.
export function rankPosting(hit: Explanation, fit?: any) {
  const relevance =
    hit.title.length * 10 + hit.company.length * 4 + hit.location.length * 2;
  if (!fit) return relevance;
  return (
    (fit.grade === "E" ? -100000 : 0) +
    relevance +
    Math.min(5, fit.hits.length) * 2 -
    Math.min(5, fit.requiredGaps?.length || 0) * 3
  );
}
