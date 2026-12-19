import type { T, Listing } from "./webJobs";

export const topicNames = (t: T) => ({
  other: t("General interview", "通用面试"),
  data: t("Data & business analysis", "数据与商业分析"),
  software: t("Software & infrastructure", "软件开发与基础设施"),
  ai: t("AI & machine learning", "人工智能与算法"),
  research: t("Research", "科研与研发"),
  product: t("Product management", "产品经理"),
  design: t("User experience & design", "用户体验与设计"),
  operations: t("Operations & growth", "运营与增长"),
  marketing: t("Marketing", "市场与品牌"),
  sales: t("Sales & partnerships", "销售与商务拓展"),
  customer: t("Customer success & service", "客户成功与服务"),
  hr: t("Recruiting & HR", "招聘与人力资源"),
  management: t("Project & team management", "项目与团队管理"),
  finance: t("Finance & accounting", "财务与会计"),
  credit: t("Credit analysis", "信用分析与评级"),
  bonds: t("Fixed income", "固收研究"),
  institutions: t("Institutional credit", "机构信用"),
  loans: t("Corporate banking", "企业授信"),
  compliance: t("Risk & compliance", "风险与合规"),
});
export type Topic = keyof ReturnType<typeof topicNames>;
export const groups = (t: T): [string, Topic[]][] => [
  [
    t("Technology & research", "技术与研究"),
    ["data", "software", "ai", "research"],
  ],
  [
    t("Product & growth", "产品与增长"),
    ["product", "design", "operations", "marketing"],
  ],
  [
    t("Business & people", "商务与组织"),
    ["sales", "customer", "hr", "management"],
  ],
  [
    t("Finance & risk", "金融与风控"),
    ["finance", "credit", "bonds", "institutions", "loans", "compliance"],
  ],
];

const roles: [Topic, RegExp][] = [
  [
    "hr",
    /人力资源|招聘(?:顾问|專員|专员|经理|主管|负责人|总监)|猎头|獵頭|\b(?:recruiter|recruiting manager|talent acquisition|human resources|hr(?:bp)?)\b/i,
  ],
  [
    "product",
    /产品经理|產品經理|產品負責人|产品负责人|product (?:manager|owner|lead)/i,
  ],
  [
    "data",
    /数据分析|數據分析|经营分析|商业分析|商業分析|业务分析|数据科学家|(?:data|business|bi|insights?) (?:analy|scientist)|(?:bi|数据)分析|数据洞察|資料分析|數據科學|business intelligence/i,
  ],
  ["design", /设计师|設計師|交互设计|designer|ux researcher/i],
  [
    "ai",
    /算法|机器学习|機器學習|推理加速|模型部署|深度学习|人工智能|大模型|推理优化|自然语言处理|计算机视觉|\b(?:vllm|cuda|ai|ml|nlp|mlops|inference (?:engineer|optimizations?|optimisation|performance)|llm|genai|machine learning|deep learning|computer vision)\b/i,
  ],
  [
    "software",
    /软件|軟件|前端|后端|全栈|开发工程师|测试工程师|运维|数据工程师|数据库工程师|云平台|基础架构|software|back.?end|front.?end|full.?stack|developer|devops|\b(?:sre|qa)\b|(?:data|platform|cloud|infrastructure) engineer/i,
  ],
  ["customer", /客户成功|客服|售后|customer (?:success|service|support)/i],
  [
    "sales",
    /销售|銷售|商务拓展|大客户经理|business development|\bsales\b|account (?:executive|manager)/i,
  ],
  ["marketing", /市场营销|品牌|营销|marketing|brand manager/i],
  [
    "operations",
    /运营|增长|營運|operations? (?:manager|specialist|lead)|growth/i,
  ],
  [
    "management",
    /项目经理|项目管理|团队管理|研发经理|技术总监|(?:project|program|engineering) manager|head of engineering/i,
  ],
  [
    "institutions",
    /counterpart|institutional credit|交易对手|交易對手|机构信用/i,
  ],
  [
    "bonds",
    /fixed.income|\bbonds?\b|high.yield|credit (research|investments?)|固收|信用债|債券|债券|高收益/i,
  ],
  [
    "loans",
    /corporate.bank|corporate credit|credit approv|lending|\bloans?\b|授信|信贷(?!分析)|信貸(?!分析)/i,
  ],
  [
    "credit",
    /信用分析|信貸分析|信贷分析|信評分析|信用研究|信用评级|信用风险|信用評級|信用風險|\bcredit (?:analyst|risk|rating|portfolio|manager)/i,
  ],
  [
    "compliance",
    /合规|法务|风控|风险管理|compliance|risk (?:manager|management)|legal counsel/i,
  ],
  [
    "finance",
    /会计|财务|审计|財務|accountant|accounting|finance manager|financial analyst|auditor|\bfp&a\b/i,
  ],
  [
    "research",
    /科学家|研究员|科研|博士后|research(?:er| scientist| fellow| associate)|postdoc/i,
  ],
];

export function detectTopic(text: string): Topic {
  const match = (s: string) => roles.find(([, re]) => re.test(s))?.[0];
  const first = text
    .trim()
    .split("\n", 1)[0]
    .replace(/^(?:招聘岗位|招聘职位|职位名称|职位|岗位)[:：\s]+/, "");
  return match(first) ?? match(text) ?? "other";
}

export function suggested(job: Pick<Listing, "title" | "summary">): Topic {
  const title = detectTopic(job.title);
  if (["credit", "compliance", "other"].includes(title)) {
    const second = detectTopic(
      job.summary.replace(
        /^(?:岗位|职位|招聘岗位|职位名称|岗位名称|招聘职位|Job Title|Position|Company|公司|链接|职位链接)[:：].*$/gim,
        "",
      ),
    );
    if (["bonds", "institutions", "loans"].includes(second)) return second;
    if (title === "other") return second;
  }
  return title;
}

// Keep only a validated broad category per workspace across same-origin tabs, never
// the query, job description, contact, employer or workspace record ID.
type Side = "seeker" | "recruiter";
const validFocus = new Set(Object.keys(topicNames((en) => en)));
export const focusKey = (side: Side) => "applymentor.tools.v1." + side;
export function rememberFocus(side: Side, topic: Topic | null) {
  const key = focusKey(side);
  try {
    if (topic && topic !== "other" && validFocus.has(topic))
      localStorage.setItem(key, topic);
    else localStorage.removeItem(key);
  } catch {
    /* Optional convenience when browser storage is available. */
  }
}
export function recentFocus(side: Side): Topic | null {
  try {
    const topic = localStorage.getItem(focusKey(side));
    if (topic && validFocus.has(topic)) return topic as Topic;
  } catch {}
  return null;
}
