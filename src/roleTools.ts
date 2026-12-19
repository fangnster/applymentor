import type { Topic } from "./roleFocus";
import type { T } from "./webJobs";

// Fictional exercises. The role category is the only input from the workspace.
type Case = {
  skill: string;
  prompt: string;
  reasoning: string;
  example: string;
  proof: string;
  probe: string;
  terms: string;
};
const cases: Record<Topic, (t: T) => Case> = {
  other: (t) => ({
    skill: t("Project ownership", "项目分工"),
    prompt: t(
      "Your team delivered two weeks early. What can you personally take credit for?",
      "团队提前两周交付，哪些成果能归到你个人？",
    ),
    reasoning: t(
      "Name one decision you owned, what a colleague did and how the original timeline changed. Separate a team estimate from measured time saved.",
      "说出一项本人决定、同事的分工和原计划变化。区分团队估算与实际节省的工时。",
    ),
    example: t(
      "I consolidated three handoffs into one acceptance sheet. In the next two releases, clarification rounds fell from four to one.",
      "我把三个交接环节合并成一张验收表，随后两次发布的澄清轮次从四轮降到一轮。",
    ),
    proof: t(
      "a project retrospective or acceptance checklist",
      "项目复盘或验收清单",
    ),
    probe: t(
      "Which decision was yours, and what changed because of it?",
      "哪项决定是你做的，带来了什么变化？",
    ),
    terms: t("project delivery · case study", "岗位核心任务 · 项目复盘"),
  }),
  data: (t) => ({
    skill: t("Conversion analysis", "转化率归因"),
    prompt: t(
      "Orders stayed at 100, but reported visits rose from 1,000 to 1,250. Did the new page hurt conversion?",
      "订单仍是 100 单，访问量从 1,000 升到 1,250。新版页面让转化变差了吗？",
    ),
    reasoning: t(
      "The rate fell from 10% to 8%, down two percentage points. Check duplicate events and traffic mix, then compare randomized groups. The totals alone cannot establish cause.",
      "转化率从 10% 降到 8%，下降 2 个百分点。先查重复埋点和流量结构，再比较随机分组。仅靠总数无法归因。",
    ),
    example: t(
      "I used SQL to reconcile event IDs with orders and isolated a duplicate tracking event that inflated visits by 25%.",
      "我用 SQL 将事件 ID 与订单对账，定位到重复埋点使访问量虚增 25%。",
    ),
    proof: t(
      "a metric definition and a redacted SQL reconciliation",
      "指标口径表和脱敏 SQL 对账样例",
    ),
    probe: t(
      "How did you distinguish a real drop from a tracking error?",
      "你用什么证据区分真实下滑和埋点错误？",
    ),
    terms: "SQL · " + t("funnel analysis · A/B test", "漏斗分析 · A/B 测试"),
  }),
  software: (t) => ({
    skill: t("Duplicate orders", "重复下单"),
    prompt: t(
      "The server committed an order, but the response timed out. Two retries arrive together. How do you avoid charging twice?",
      "订单已写入，响应却超时，两次重试同时到达。怎样避免重复扣款？",
    ),
    reasoning: t(
      "Reuse a request key, enforce uniqueness in storage and return the first result. Use the same key at the payment provider. Test simultaneous retries and lost responses.",
      "复用请求标识，用存储层唯一约束挡住并发，返回原订单结果。支付侧也要复用标识，测试并发重试和响应丢失。",
    ),
    example: t(
      "I added idempotency checks and a concurrent retry test. Replaying 50 identical requests created one order.",
      "我补上幂等校验和并发重试测试，回放 50 次相同请求只生成一笔订单。",
    ),
    proof: t("a code change and its regression test", "代码改动及配套回归测试"),
    probe: t(
      "What failed under concurrency, and which test caught it?",
      "并发时哪里会出错，哪条测试能复现？",
    ),
    terms: t(
      "idempotency · concurrency · regression test",
      "幂等 · 并发 · 回归测试",
    ),
  }),
  ai: (t) => ({
    skill: t("Inference trade-offs", "推理性能取舍"),
    prompt: t(
      "Batching boosts throughput by 40% but doubles p95 latency. Would you ship it?",
      "增大批次后吞吐提高 40%，P95 延迟却翻倍。你会直接上线吗？",
    ),
    reasoning: t(
      "Separate interactive and batch traffic. Hold hardware, input length and quality fixed. Compare p95 against the service target and cost per request, then define a rollback limit.",
      "区分交互和离线请求。固定硬件、输入长度和质量，对照延迟目标与单次成本，再设灰度回滚线。",
    ),
    example: t(
      "I ran a load test with fixed input lengths and tuned batching to cut GPU time per request by 18% within our p95 target.",
      "我固定输入长度做压测，调节动态批处理，在满足 P95 目标时将单次请求的 GPU 耗时降低 18%。",
    ),
    proof: t(
      "a reproducible benchmark, evaluation report or implementation PR",
      "可复现的压测报告、评测记录或实现 PR",
    ),
    probe: t(
      "Which change did you own, and what did you hold constant in the benchmark?",
      "你亲自改了哪部分，压测时固定了哪些变量？",
    ),
    terms: "inference · vLLM · " + t("benchmark", "推理优化"),
  }),
  research: (t) => ({
    skill: t("Reproducibility", "实验复现"),
    prompt: t(
      "A new method beats the baseline once, then loses on two reruns. How would you report it?",
      "新方法第一次超过基线，两次复跑却落后。你怎么报告？",
    ),
    reasoning: t(
      "Lock the split and baseline, compare paired runs across seeds and show dispersion. State what remains uncertain and propose an ablation.",
      "固定数据切分和基线，按不同随机种子配对复跑，报告波动、未确定项和下一项消融实验。",
    ),
    example: t(
      "I rebuilt the baseline, repeated five paired runs and isolated a gain caused by preprocessing.",
      "我复现基线并完成五组配对实验，发现提升主要来自预处理。",
    ),
    proof: t(
      "an author contribution statement and replication materials",
      "作者贡献声明和复现实验材料",
    ),
    probe: t(
      "Which experiment did you design, and what would refute its conclusion?",
      "哪项实验是你设计的，什么结果会推翻结论？",
    ),
    terms: "DOI · " + t("replication · ablation", "复现 · 消融实验"),
  }),
  product: (t) => ({
    skill: t("Product experiments", "产品实验"),
    prompt: t(
      "A shorter signup flow raises registrations by 20% but reduces first purchases by 8%. Keep it?",
      "简化注册后，注册量涨了 20%，首购人数却降了 8%。你会保留吗？",
    ),
    reasoning: t(
      "Compare first purchases per exposed visitor over equal windows. Check traffic mix, downstream loss and the guardrail agreed before launch.",
      "按同样的观察期比较每位曝光访客的首购率。核对流量结构、后续流失点和上线前约定的护栏指标。",
    ),
    example: t(
      "I instrumented the signup funnel and used a controlled rollout to identify a missing payment step.",
      "我补齐注册漏斗埋点，通过灰度对照定位到漏掉的支付引导步骤。",
    ),
    proof: t(
      "a product decision memo or experiment review",
      "产品决策记录或实验复盘",
    ),
    probe: t(
      "Which trade-off did you make, and what made you reverse it?",
      "你做过什么取舍，什么信号让你改变决定？",
    ),
    terms: t(
      "product discovery · activation · experiment",
      "需求验证 · 激活 · 产品实验",
    ),
  }),
  design: (t) => ({
    skill: t("Usability testing", "可用性测试"),
    prompt: t(
      "Four of five testers miss the submit button. How do you decide what to redesign?",
      "五位测试者中四位没找到提交按钮，怎么决定改哪里？",
    ),
    reasoning: t(
      "Observe where users pause and test wording separately from placement. Retest with new participants. Five sessions reveal friction, not a population rate.",
      "记录卡点，分别测试文案和位置，再找新用户复测。五人的观察能发现问题，不能推算总体比例。",
    ),
    example: t(
      "I tested two prototypes and moved the main action beside the final field. In a second five-person test, four completed the task unaided.",
      "我测试两版原型，将主操作移到最后一个字段旁。第二轮五人中有四人能独立完成任务。",
    ),
    proof: t(
      "a portfolio walkthrough and usability test notes",
      "作品集迭代过程和可用性测试记录",
    ),
    probe: t(
      "Which observation changed the design and how did you retest it?",
      "哪条用户观察改变了方案，你如何复测？",
    ),
    terms: "UX · " + t("prototype · usability", "交互原型 · 可用性"),
  }),
  operations: (t) => ({
    skill: t("Retention by cohort", "分群留存"),
    prompt: t(
      "A campaign doubles new users. Day-seven retention falls from 30% to 20%. Was the campaign useful?",
      "活动让新增用户翻倍，七日留存率从 30% 降到 20%。活动值得继续吗？",
    ),
    reasoning: t(
      "For every 100 original signups, retained users rise from 30 to 40. Compare acquisition cost per retained user, cohort maturity and organic traffic displaced.",
      "以原来新增 100 人为例，留存人数从 30 增至 40。再比较每名留存用户成本、观察周期和被替代的自然流量。",
    ),
    example: t(
      "I split cohorts by acquisition channel and stopped the offer with the highest cost per retained user.",
      "我按渠道拆分留存，停掉了每名留存用户成本最高的补贴方案。",
    ),
    proof: t(
      "a campaign retrospective and cohort table",
      "活动复盘与分群留存表",
    ),
    probe: t(
      "What did you compare to estimate incremental retention?",
      "你用哪组数据估计新增的留存用户？",
    ),
    terms: t("growth · cohort · retention", "增长 · 用户分群 · 留存"),
  }),
  marketing: (t) => ({
    skill: t("Channel attribution", "渠道归因"),
    prompt: t(
      "Two channels each claim 80 conversions but the store has 100 orders. What do you tell the budget owner?",
      "两个渠道各报 80 次转化，后台只有 100 单。怎么向预算负责人解释？",
    ),
    reasoning: t(
      "Reconcile shared order IDs, refund rules and attribution windows. Report unique conversions separately from incremental lift tested with a holdout.",
      "按订单去重，统一退款规则和归因窗口。区分去重后的转化数与留出组测出的增量。",
    ),
    example: t(
      "I reconciled campaign reports by order ID and replaced summed channel claims with a deduplicated view.",
      "我按订单号核对投放报表，用去重看板替代多渠道直接相加。",
    ),
    proof: t("a channel review or attribution design", "渠道复盘或归因方案"),
    probe: t(
      "How did you measure orders the campaign actually added?",
      "你怎样测出活动真正多带来的订单？",
    ),
    terms: t(
      "attribution · paid acquisition · incrementality",
      "营销归因 · 投放 · 增量",
    ),
  }),
  sales: (t) => ({
    skill: t("Deal qualification", "商机判断"),
    prompt: t(
      "A champion asks for a discount before the budget owner joins. What is your next step?",
      "业务联系人要求先降价，预算负责人还没出现。下一步怎么办？",
    ),
    reasoning: t(
      "Clarify the business impact, buying process and approval date. Propose a scoped pilot with success criteria before discussing pricing options.",
      "先问清业务影响、采购流程和审批时间，约定有验收标准的小范围试点，再谈报价方案。",
    ),
    example: t(
      "I brought procurement and operations into the pilot review and converted two of five pilots into contracts.",
      "我邀请采购和业务方共同验收试点，五个试点中两个签约。",
    ),
    proof: t(
      "a redacted deal timeline and pilot criteria",
      "脱敏商机时间线和试点验收标准",
    ),
    probe: t(
      "What did you do to move the deal beyond an initial conversation?",
      "哪一步是你推动商机从初聊进入正式采购的？",
    ),
    terms: t(
      "enterprise sales · pilot · procurement",
      "大客户销售 · 试点 · 采购",
    ),
  }),
  customer: (t) => ({
    skill: t("Renewal risk", "续约风险"),
    prompt: t(
      "The account has fewer support tickets, but weekly usage has halved. Is the customer happy?",
      "客户工单减少，周使用量却减半。满意度真的提高了吗？",
    ),
    reasoning: t(
      "Check active seats, adoption of the key workflow and staffing changes. Ask the customer about outcomes and agree on a recovery milestone.",
      "核对活跃席位、关键流程和团队变动。向客户确认实际目标，约定恢复使用的里程碑。",
    ),
    example: t(
      "I traced falling usage to a change in administrators, retrained the new team and restored weekly usage within a month.",
      "我定位到使用量下降源于管理员更换，组织新团队培训，一个月内恢复周使用量。",
    ),
    proof: t(
      "an onboarding plan or renewal retrospective",
      "客户上线计划或续约复盘",
    ),
    probe: t(
      "What early signal did you act on before renewal?",
      "续约前你抓住了哪个预警信号并采取了行动？",
    ),
    terms: t("customer success · adoption · renewal", "客户成功 · 活跃 · 续约"),
  }),
  hr: (t) => ({
    skill: t("Hiring calibration", "招聘标准校准"),
    prompt: t(
      "A hiring manager rejects five shortlisted candidates for different reasons. How would you restart the search?",
      "用人经理以不同理由否决五位入围者，如何重新启动寻访？",
    ),
    reasoning: t(
      "Separate mandatory outcomes from preferences. Compare two anonymized examples using the same evidence rubric and agree on a review date.",
      "区分必需成果和偏好。拿两个匿名案例按同一标准逐项核对，约定下次校准时间。",
    ),
    example: t(
      "I agreed three observable criteria with the manager and cut shortlist review from two weeks to five days.",
      "我与用人经理约定三项可观察标准，把名单复核周期从两周缩短到五天。",
    ),
    proof: t(
      "a role scorecard and anonymized funnel review",
      "岗位评分表与匿名招聘漏斗复盘",
    ),
    probe: t(
      "Which hiring criterion changed after calibration?",
      "校准之后，哪条筛选标准发生了变化？",
    ),
    terms: t(
      "talent acquisition · scorecard · hiring funnel",
      "人才寻访 · 评分表 · 招聘漏斗",
    ),
  }),
  management: (t) => ({
    skill: t("Delivery trade-offs", "交付取舍"),
    prompt: t(
      "A dependency slips two weeks and the launch date is fixed. What do you change?",
      "关键依赖延期两周，上线日期不能变。你怎么调整？",
    ),
    reasoning: t(
      "Identify the critical path, split essential scope from optional scope and assign an owner and decision deadline to the fallback.",
      "核对关键路径，拆出最小可交付范围。给备用方案指定负责人和决策截止日。",
    ),
    example: t(
      "I split the release into two phases and agreed a manual fallback that kept the core workflow on schedule.",
      "我将发布拆成两期，协调人工兜底方案，保证核心流程按时上线。",
    ),
    proof: t("a delivery plan and risk decision log", "交付计划与风险决策记录"),
    probe: t(
      "What did you defer, and who accepted the risk?",
      "你推迟了什么，由谁确认剩余风险？",
    ),
    terms: t(
      "program delivery · critical path · risk",
      "项目交付 · 关键路径 · 风险",
    ),
  }),
  finance: (t) => ({
    skill: t("Cash reconciliation", "现金流核对"),
    prompt: t(
      "Profit rose by 2 million while operating cash flow fell by 3 million. What would you reconcile first?",
      "利润增加 200 万，经营现金流反而减少 300 万。你先核对什么？",
    ),
    reasoning: t(
      "Bridge net income to operating cash flow. Check receivables, inventory, payment timing and non-cash items against the ledger.",
      "从净利润调节到经营现金流，先对应收、库存、付款时点和非现金项目，再回到账簿核实。",
    ),
    example: t(
      "I reconciled receivables to bank receipts and traced the month-end discrepancy to late postings.",
      "我将应收明细与银行回款逐笔对账，把月末差异定位到入账延迟。",
    ),
    proof: t(
      "a close checklist or reconciliation worksheet",
      "结账清单或对账底稿",
    ),
    probe: t(
      "Which discrepancy did you trace to a source entry?",
      "你把哪笔差异追溯到了原始凭证？",
    ),
    terms: t(
      "financial reporting · reconciliation · close",
      "财务报告 · 对账 · 结账",
    ),
  }),
  credit: (t) => ({
    skill: t("Debt repayment", "偿债压力"),
    prompt: t(
      "A firm has $3m of unrestricted cash and expects $4m of cash flow available for debt service. It owes $8m of principal and $1m of interest this year. Can it pay without refinancing?",
      "可用现金 300 万元，未来一年可用于还债的现金流 400 万元，同期到期本金 800 万元、利息 100 万元。不续贷，够不够还？",
    ),
    reasoning: t(
      "Available cash is $7m against $9m due, a $2m shortfall. If cash flow halves, the shortfall is $4m. Check monthly maturity dates and when committed funding is available.",
      "可用资金 700 万元，应付本息 900 万元，缺口 200 万元。若现金流减半，缺口扩大到 400 万元。继续核对逐月到期日和授信可用时间。",
    ),
    example: t(
      "I built a monthly maturity ladder and flagged a $2m gap before the renewal review.",
      "我按月编制债务到期表，在续贷评审前识别出 200 万元资金缺口。",
    ),
    proof: t(
      "a redacted credit memo or debt maturity schedule",
      "脱敏信用报告或债务到期表",
    ),
    probe: t(
      "Which cash flows did you exclude, and how did that affect your view?",
      "你排除了哪些不可用现金流，判断因此发生了什么变化？",
    ),
    terms: t(
      "credit analyst · debt service · cash flow",
      "信用分析师 · 偿债能力 · 现金流",
    ),
  }),
  bonds: (t) => ({
    skill: t("Bond recoveries", "债券回收率"),
    prompt: t(
      "After costs, assets worth 60m are available. Senior claims are 40m and unsecured notes are 50m. What is the unsecured recovery if senior claims are paid first?",
      "扣除费用后可分配资产 6,000 万元，优先债权 4,000 万元，普通债券 5,000 万元。假设先清偿优先债权，普通债券能收回多少？",
    ),
    reasoning: t(
      "20m remains for 50m in notes, or 40%. If assets fall to 50m the rate drops to 20%. Verify priority and any other claims before using this simplified model.",
      "剩余 2,000 万元，回收率 40%。资产若降至 5,000 万元，回收率降至 20%。还要核对受偿顺序和其他债权。",
    ),
    example: t(
      "I rebuilt the recovery waterfall from bond disclosures and used SQL to check for duplicate guarantees.",
      "我按债券公告重建清偿顺序，用 SQL 核对重复担保记录。",
    ),
    proof: t(
      "a public issuer note or recovery waterfall",
      "公开发行人研究或清偿顺序测算表",
    ),
    probe: t(
      "Which priority assumption most affected recovery?",
      "哪条受偿顺序假设对回收率影响最大？",
    ),
    terms: t(
      "fixed income · high yield · recovery",
      "固收研究 · 高收益债 · 回收率",
    ),
  }),
  institutions: (t) => ({
    skill: t("Counterparty limits", "交易对手额度"),
    prompt: t(
      "A bank’s capital ratio is stable but short-term funding costs jump. What would you check before changing the limit?",
      "一家银行资本比率稳定，短期融资成本却跳升。调整交易额度前要看什么？",
    ),
    reasoning: t(
      "Compare peers, deposit concentration and short-term maturities. Test how quickly liquid assets could cover outflows and define review triggers.",
      "对比同业、存款集中度和短期到期结构。测算可变现资产能覆盖多久的流出，列出复核触发条件。",
    ),
    example: t(
      "I compared funding spreads with peers and added a weekly liquidity trigger to the counterparty review.",
      "我对照同业融资利差，为交易对手复核增加了每周流动性预警条件。",
    ),
    proof: t(
      "a bank peer comparison or counterparty monitoring framework",
      "银行同业比较或交易对手监测框架",
    ),
    probe: t(
      "How did you separate market stress from a bank-specific signal?",
      "怎样区分市场整体压力与单家银行的异常信号？",
    ),
    terms: t(
      "counterparty · bank credit · liquidity",
      "交易对手 · 银行信用 · 流动性",
    ),
  }),
  loans: (t) => ({
    skill: t("Borrower cash flow", "借款主体现金流"),
    prompt: t(
      "A subsidiary has weak collections. The parent offers verbal support. How would you assess repayment capacity?",
      "借款子公司回款偏弱，母公司口头表示支持。怎么评估还款能力？",
    ),
    reasoning: t(
      "Model the subsidiary independently, then test the timing and documented terms of any support. Stress delayed collections against the repayment schedule.",
      "先测算子公司独立现金流，再核对支持文件和到账条件。对照还款计划测试回款延期情景。",
    ),
    example: t(
      "I separated group and borrower cash flows and identified the month a collection delay would create a shortfall.",
      "我拆分集团和借款主体的现金流，测算回款延迟时最先出现缺口的月份。",
    ),
    proof: t(
      "a redacted loan review or cash flow stress test",
      "脱敏授信评审或现金流压力测试",
    ),
    probe: t(
      "How did you evaluate repayment without group support?",
      "你如何评估没有集团支持时的还款能力？",
    ),
    terms: t(
      "corporate banking · underwriting · lending",
      "企业授信 · 尽调 · 贷款审批",
    ),
  }),
  compliance: (t) => ({
    skill: t("Alert quality", "预警质量"),
    prompt: t(
      "A new rule halves alerts. How would you check whether it also hides real risks?",
      "规则更新后预警数量减半，怎么判断有没有漏掉真实风险？",
    ),
    reasoning: t(
      "Replay known cases and review a stratified sample of suppressed alerts. Compare missed cases and review burden before agreeing a rollback threshold.",
      "回放历史已确认案例，对不再触发的样本分层抽检。比较漏报和审核成本，约定回滚标准。",
    ),
    example: t(
      "I replayed historical alerts and found a missed customer segment before rollout.",
      "我在上线前回放历史预警，发现新规则遗漏了一个客户分群。",
    ),
    proof: t(
      "a test plan and redacted review trail",
      "规则测试方案和脱敏复核记录",
    ),
    probe: t(
      "How did you check for missed cases without relying on the alert count?",
      "除预警量以外，你如何验证漏报？",
    ),
    terms: t(
      "risk management · controls · monitoring",
      "风险管理 · 内控 · 监测",
    ),
  }),
};
export function caseFor(topic: Topic, t: T): Case {
  return (Object.hasOwn(cases, topic) ? cases[topic] : cases.other)(t);
}

// Curated prompts stay separate from user reports. Never infer a new
// feedback scenario or disclose a focus when fetching the public summary.
const scope: Record<Topic, [string, string]> = {
  other: [
    "What would a successful first month produce, and who signs off?",
    "第一个月要交付什么，谁来验收？",
  ],
  data: [
    "How much time goes to recurring reports? Which decision would this analyst own?",
    "固定报表占几成时间？分析师能参与哪项业务决策？",
  ],
  ai: [
    "Will the team measure model quality, optimize inference or integrate an API? Who owns the benchmark?",
    "团队主要做模型评测、推理优化，还是接入现成 API？基准测试由谁负责？",
  ],
  software: [
    "Will this engineer design services or maintain existing ones? How often are they on call?",
    "以新服务设计还是存量维护为主？线上值班如何轮换？",
  ],
  research: [
    "Can the researcher set a hypothesis and publish results? How is credit assigned?",
    "能否自主选题、公开成果？署名怎么约定？",
  ],
  product: [
    "Who can turn down a feature request? Which outcome does the product manager own?",
    "谁能拒绝需求？产品经理对哪项业务结果负责？",
  ],
  design: [
    "Does the designer interview users and test prototypes, or work from approved screens?",
    "设计师能访谈用户、验证原型吗？还是按定稿出图？",
  ],
  operations: [
    "Can this person run a growth experiment or only execute a fixed campaign?",
    "能自主做增长实验吗？还是执行已定的活动方案？",
  ],
  marketing: [
    "Is success measured by reach, qualified leads or closed deals? Who holds the budget?",
    "考核品牌触达、有效线索还是签约？谁负责预算？",
  ],
  sales: [
    "How much of the quota comes from new accounts? Where do the leads come from?",
    "业绩目标中有多少来自新客户？线索由谁提供？",
  ],
  customer: [
    "How much time goes to tickets? Does the role carry a renewal target?",
    "工单处理占多少时间？是否还要承担续约指标？",
  ],
  hr: [
    "Is the recruiter responsible for sourcing only or also for closing offers?",
    "只负责寻访，还是要一路跟进到谈薪和入职？",
  ],
  management: [
    "Which staffing or priority decisions can the lead make without escalation?",
    "哪些排期和资源调配可以直接决定，哪些要上报？",
  ],
  finance: [
    "How is time split between month-end close, budgeting and business analysis?",
    "月末结账、预算和经营分析各占多少时间？",
  ],
  credit: [
    "Does the analyst write an independent credit opinion or compile the file? Who defends the rating?",
    "需要独立撰写信用意见，还是主要整理材料？谁在评审会上解释评级？",
  ],
  bonds: [
    "Does the analyst recommend trades or maintain issuer coverage? What triggers a review?",
    "要提出交易建议还是跟踪发行人？什么变化会触发复评？",
  ],
  institutions: [
    "Who proposes counterparty limits and who reviews a breach?",
    "谁提出交易对手限额，超限后由谁复核？",
  ],
  loans: [
    "Does this role structure loan terms or assemble documents for approval?",
    "要设计授信条款，还是主要汇总审批材料？",
  ],
  compliance: [
    "Can this person stop a risky release or only escalate an alert?",
    "有权暂停高风险上线，还是只能上报预警？",
  ],
};
export function experienceFor(focus: Topic, t: T) {
  const situation =
    focus === "data"
      ? "data"
      : focus === "ai"
        ? "gpu"
        : focus === "software"
          ? "repo"
          : [
                "product",
                "design",
                "marketing",
                "operations",
                "research",
              ].includes(focus)
            ? "exercise"
            : focus === "other"
              ? "remote"
              : "headcount";
  return { situation, scope: t(...scope[focus]) };
}
