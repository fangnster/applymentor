import type { T, Listing, Saved } from "./webJobs";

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
  ["product", /产品经理|產品經理|产品负责人|product (?:manager|owner|lead)/i],
  [
    "data",
    /数据分析|數據分析|经营分析|商业分析|业务分析|数据科学家|(?:data|business|bi|insights?) (?:analy|scientist)|business intelligence/i,
  ],
  ["design", /设计师|設計師|交互设计|designer|ux researcher/i],
  [
    "ai",
    /算法|机器学习|深度学习|人工智能|大模型|推理优化|自然语言处理|计算机视觉|\b(?:ai|ml|nlp|llm|genai|machine learning|deep learning|computer vision)\b/i,
  ],
  [
    "software",
    /软件|軟件|前端|后端|全栈|开发工程师|测试工程师|运维|数据工程师|数据库工程师|云平台|基础架构|software|back.?end|front.?end|full.?stack|developer|devops|\b(?:sre|qa)\b|(?:data|platform|cloud|infrastructure) engineer/i,
  ],
  [
    "hr",
    /人力资源|招聘(?:经理|顾问|专员|主管|负责人|总监)|猎头|recruit(?:ing|er)|talent acquisition|human resources|\bhr(?:bp)?\b/i,
  ],
  ["customer", /客户成功|客服|售后|customer (?:success|service|support)/i],
  [
    "sales",
    /销售|商务拓展|大客户经理|business development|\bsales\b|account (?:executive|manager)/i,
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
    /corporate.bank|corporate credit|credit approv|lending|\bloans?\b|授信|信贷|信貸/i,
  ],
  [
    "credit",
    /信用分析|信用研究|信用评级|信用风险|信用評級|信用風險|\bcredit (?:analyst|risk|rating|portfolio|manager)/i,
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

export function practiceTopic(job: Listing): Topic {
  if (job.focus) return job.focus;
  // Keep answers saved by the original four-option picker with the same prompts.
  if ((job as Saved).answers?.some((answer) => answer.trim())) {
    if (
      /数[据據]分析|數據分析|data analys|business analytics|经营分析|商业分析/i.test(
        job.title,
      )
    )
      return "data";
    if (
      job.topic === "other" &&
      /信用分析|信[貸贷]分析|信用研究|\bcredit\b/i.test(job.title)
    )
      return "credit";
    return job.topic;
  }
  return job.topic === "other" ? suggested(job) : job.topic;
}

export function switchTrack(job: Saved, focus: Topic) {
  const old = practiceTopic(job);
  if (old === focus) return { focus, topic: focus };
  const history = { ...job.practiceHistory };
  if (job.answers.some(Boolean)) history[old] = job.answers;
  const answers = history[focus] ?? ["", "", ""];
  delete history[focus];
  return { focus, topic: focus, practiceHistory: history, answers };
}

export function roleQuestions(t: T) {
  return {
    software: [
      [
        t(
          "Latency doubled after a release. What would you check first?",
          "上线后接口延迟翻倍，你会先查什么？",
        ),
        t(
          "Compare affected traffic, traces and changes. Give a rollback criterion.",
          "比较受影响流量、链路耗时和变更，说明何时回滚。",
        ),
      ],
      [
        t(
          "How would you prevent duplicate orders after a retry?",
          "请求超时重试时，怎样防止重复下单？",
        ),
        t(
          "Discuss idempotency keys, concurrent writes and a failure test.",
          "说明幂等键、并发写入和故障测试。",
        ),
      ],
    ],
    ai: [
      [
        t(
          "Offline scores improved but users saw more errors. How would you investigate?",
          "离线评测提高了，用户反馈的错误却更多，你怎么排查？",
        ),
        t(
          "Compare real traffic with the evaluation set and inspect failures by segment.",
          "对比线上流量和评测集，拆分错误类型，复查失败样本。",
        ),
      ],
      [
        t(
          "How would you cut inference cost without losing quality?",
          "如何在不牺牲质量的前提下降低推理成本？",
        ),
        t(
          "Define a quality threshold, measure latency and cost, and plan a staged test.",
          "先设质量底线，比较延迟和单次成本，说明如何灰度验证。",
        ),
      ],
    ],
    product: [
      [
        t(
          "Two customers want conflicting features. How do you decide?",
          "两个重要客户的需求互相冲突，你怎么排优先级？",
        ),
        t(
          "Clarify the goal, reach, opportunity cost and the smallest test.",
          "讲清目标、影响人群、机会成本和最小验证方式。",
        ),
      ],
      [
        t(
          "Usage grew after launch but retention fell. What next?",
          "新功能使用量上涨，留存却下降，你会怎么办？",
        ),
        t(
          "Compare cohorts, inspect displaced behaviours and set a decision rule.",
          "分群比较，排查被挤占的行为，给出保留或下线的标准。",
        ),
      ],
    ],
    design: [
      [
        t(
          "Where would you start if users abandon signup?",
          "用户在注册中途退出，你会怎样定位设计问题？",
        ),
        t(
          "Combine a funnel with observed user sessions.",
          "结合漏斗和可用性观察，指出具体阻力。",
        ),
      ],
      [
        t(
          "How did you validate a design before engineering started?",
          "开发前你怎样验证设计方案？",
        ),
        t(
          "Describe the prototype, task and changes made after testing.",
          "说明原型、测试任务和反馈带来的改动。",
        ),
      ],
    ],
    research: [
      [
        t(
          "What finding would falsify your hypothesis?",
          "什么结果会推翻你的研究假设？",
        ),
        t(
          "Define a baseline, control and measurable prediction.",
          "给出基线、对照组和可量化的预测。",
        ),
      ],
      [
        t(
          "How would you investigate a result that failed to replicate?",
          "实验结果无法复现时，你会如何排查？",
        ),
        t(
          "Separate data, method and environment changes.",
          "分别核查数据、方法和环境差异。",
        ),
      ],
    ],
    operations: [
      [
        t(
          "New users doubled but few returned. How would you improve activation?",
          "新增用户翻倍，回访却很低，你会怎样改善激活？",
        ),
        t(
          "Compare channels and first-session actions.",
          "比较渠道质量与首次使用行为。",
        ),
      ],
      [
        t(
          "How would you measure the incremental effect of a campaign?",
          "怎么证明运营活动带来了真实增量？",
        ),
        t(
          "Explain the comparison group, time window and cost.",
          "说明对照组、观察窗口和投入成本。",
        ),
      ],
    ],
    marketing: [
      [
        t(
          "How would you allocate a limited launch budget?",
          "新品推广预算有限，你会怎样分配？",
        ),
        t(
          "Define the audience and run small channel tests.",
          "明确受众，先做小规模渠道验证。",
        ),
      ],
      [
        t(
          "Clicks rose but sales fell. What would you change?",
          "点击量上升，销售额却下降，你会调整什么？",
        ),
        t(
          "Check audience fit, creative and post-click conversion.",
          "核对人群、素材承诺和落地页转化。",
        ),
      ],
    ],
    sales: [
      [
        t(
          "How would you qualify a promising lead?",
          "如何判断一条销售线索值得继续跟进？",
        ),
        t(
          "Clarify urgency, decision makers and purchasing process.",
          "核实痛点、决策人和采购流程。",
        ),
      ],
      [
        t(
          "A customer asks for a discount. How would you respond?",
          "客户要求降价，你会怎么谈？",
        ),
        t(
          "Identify the objection and trade scope for price.",
          "分清异议，讲清范围与价格的交换条件。",
        ),
      ],
    ],
    customer: [
      [
        t(
          "An important customer is about to leave. What is your first call about?",
          "重点客户即将流失，第一通电话你会聊什么？",
        ),
        t(
          "Verify the issue, agree on a recovery plan and a check-in date.",
          "核实问题，约定补救措施和复盘日期。",
        ),
      ],
      [
        t(
          "How would you prevent recurring support tickets?",
          "如何减少反复出现的客服工单？",
        ),
        t(
          "Group causes and show how you measured a fix.",
          "归类原因，用数据验证改进。",
        ),
      ],
    ],
    hr: [
      [
        t(
          "How would you calibrate a difficult role with the hiring manager?",
          "难招的岗位，你怎么和用人经理对齐要求？",
        ),
        t(
          "Separate essentials from preferences using sample profiles.",
          "用候选人样本区分必要条件与偏好。",
        ),
      ],
      [
        t(
          "Candidates often drop out after interviews. What would you change?",
          "候选人面试后频繁退出，你会改什么？",
        ),
        t(
          "Review feedback, timing and expectation gaps.",
          "复查反馈、流程耗时和预期差异。",
        ),
      ],
    ],
    management: [
      [
        t(
          "A key dependency slips by two weeks. How do you respond?",
          "关键依赖延期两周，你如何调整交付？",
        ),
        t(
          "Review the critical path and negotiate scope and ownership.",
          "复查关键路径，协调范围和责任人。",
        ),
      ],
      [
        t(
          "How did you resolve disagreement between teams?",
          "举例说明你怎样解决跨团队分歧。",
        ),
        t(
          "Explain decision rights and the resulting trade-off.",
          "说明谁做决策、如何取舍和最终结果。",
        ),
      ],
    ],
    finance: [
      [
        t(
          "Profit rose but cash fell. How would you reconcile the two?",
          "利润增加但现金减少，你会怎样勾稽核对？",
        ),
        t(
          "Walk through receivables, inventory and noncash entries.",
          "逐项分析应收、存货与非现金项目。",
        ),
      ],
      [
        t(
          "Costs exceeded budget. How would you explain the variance?",
          "费用超预算，你如何解释差异？",
        ),
        t(
          "Separate volume, price and timing effects.",
          "拆分数量、单价与入账时点的影响。",
        ),
      ],
    ],
    compliance: [
      [
        t(
          "A proposed deal triggers a policy exception. What would you check?",
          "一笔业务触发合规例外，你会核查什么？",
        ),
        t(
          "Identify the rule, evidence needed and escalation route.",
          "说明适用规则、所需证据和升级路径。",
        ),
      ],
      [
        t(
          "How would you reduce false positives in a risk rule?",
          "一条风控规则误报很多，如何改进？",
        ),
        t(
          "Compare missed risks and review workload before rollout.",
          "比较漏判风险与复核成本，再验证调整效果。",
        ),
      ],
    ],
  };
}
