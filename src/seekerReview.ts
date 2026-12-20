import { createReviewer, reviewDuties, unproven } from "./roleFit";
import { practiceTopic } from "./practiceTracks";
import type { Listing, T } from "./webJobs";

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

function roleQuestions(t: T) {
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
