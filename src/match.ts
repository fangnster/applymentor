// Search vocabulary is deliberately separate from qualification evidence.
// A translated query can retrieve a posting without proving a candidate skill.
const roles = [
  ["backend", "back end", "后端"],
  ["frontend", "front end", "前端"],
  ["fullstack", "full stack", "全栈"],
  ["engineer", "engineers", "engineering", "工程师"],
  ["developer", "developers", "开发", "开发者"],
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
  ["china", "中国"],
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
  ["data", "数据"],
  ["security", "安全"],
  ["blockchain", "区块链"],
  ["web3", "web 3"],
  ["postgres", "postgresql"],
  ["k8s", "kubernetes"],
  ["golang", "go"],
  ["node.js", "nodejs"],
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
function token(raw: string, negative: boolean, quoted: boolean) {
  const word = normalize(raw);
  const group = groups.find((g) => g.includes(word));
  const variants = quoted ? [word] : group || [word];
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
    test: (text: string) => re.test(text),
  };
}
function parse(q: string) {
  const parts: ReturnType<typeof token>[] = [];
  for (const m of q
    .normalize("NFKC")
    .replace(/[“”]/g, '"')
    .matchAll(/(-?)(?:"([^"]+)"|([^\s"]+))/g)) {
    const quoted = m[2] != null;
    const raw = m[2] ?? m[3];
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
  const text = normalize(words(fields));
  return parse(q).every((term) => term.test(text) !== term.negative);
}
export function indexPosting(j: any) {
  return {
    title: normalize(j.title || ""),
    company: normalize(j.company || ""),
    location: normalize(j.location || ""),
    body: normalize(j.jd || ""),
  };
}
export type Explanation = {
  title: string[];
  company: string[];
  location: string[];
  body: string[];
};
export function compileSearch(q: string, where = "", scope = "smart") {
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
