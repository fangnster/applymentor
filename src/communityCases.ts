import type { Topic } from "./roleFocus";
type Copy = [english: string, chinese: string];
export type Entry = {
  topics: Topic[];
  side: "seeker" | "recruiter";
  source: string;
  year: number;
  language: "zh" | "en";
  url: string;
  title: Copy;
  account: Copy;
  seeker: Copy;
  recruiter: Copy;
};

// Editorial summaries of public accounts, never imported as votes or user posts.
// Keep the two original exercises distinct from the source's claims.
export const communityCases: Entry[] = [
  {
    topics: ["other", "hr"],
    side: "recruiter",
    source: "Reddit · r/Recruitment",
    year: 2026,
    language: "en",
    url: "https://www.reddit.com/r/Recruitment/comments/1q6ba31/dont_source_for_two_weeks_before_showing_the/",
    title: ["Which of three profiles fits best?", "先拿三种人选对齐岗位要求"],
    account: [
      "A recruiter recommends asking the hiring manager to compare three profiles within two days of the intake call and explain the extremes.",
      "一位招聘顾问建议，接到委托后两天内先让用人方比较三种人选，说明谁最接近要求、谁差得最远以及原因。",
    ],
    seeker: [
      "Ask which first-month deliverable matters most, then pick a project that demonstrates it.",
      "问清入职首月最重要的交付物，再选一段能证明自己做过的经历。",
    ],
    recruiter: [
      "Use three fictional profiles. Vary industry, scale and ownership. Ask which gap would actually rule someone out.",
      "用三个虚构画像分别改变行业、项目规模和决策权。问用人方，缺哪一项才会被淘汰？",
    ],
  },
  {
    topics: ["other", "hr"],
    side: "seeker",
    source: "V2EX",
    year: 2018,
    language: "zh",
    url: "https://www.v2ex.com/t/494235",
    title: [
      "What to ask before sharing a résumé",
      "陌生猎头来电，先问哪些事？",
    ],
    account: [
      "In a discussion about recruiter calls, a participant suggested asking consultants about their firm’s focus and the types of clients they serve.",
      "在一场关于猎头来电的讨论中，有参与者建议求职者也了解顾问所在机构、擅长的行业和服务的客户类型。",
    ],
    seeker: [
      "Ask what can be disclosed now and agree on who may receive your résumé before sending it.",
      "先问这次能透露哪些岗位信息，约定简历能转给谁，再决定是否发送。",
    ],
    recruiter: [
      "Open with your specialty and the search mandate. Agree on a contact channel before requesting documents.",
      "先说明负责的领域和委托范围，约定方便联系的方式，再谈材料。",
    ],
  },
  {
    topics: ["credit"],
    side: "seeker",
    source: "牛客 · Nowcoder",
    year: 2023,
    language: "zh",
    url: "https://www.nowcoder.com/feed/main/detail/04578c5d979e4de590fc25e3e0b52179",
    title: [
      "Defend a credit opinion after the presentation",
      "讲完评级结论，还要解释判断过程",
    ],
    account: [
      "A rating analyst applicant described a second round with a 20-minute company credit risk presentation followed by questions on how it was prepared.",
      "一位评级分析师应聘者回忆，二面用约 20 分钟展示一家公司的信用风险分析，随后被追问报告是怎么做出来的。",
    ],
    seeker: [
      "Make one slide with a conclusion, two supporting figures and one fact that could reverse your view.",
      "用一页纸写下结论、两项支持数据，以及一条足以推翻结论的反证。",
    ],
    recruiter: [
      "Ask which assumption the analyst chose personally. Use fictional figures to explore what would change their rating.",
      "请对方讲清自己选定的假设，用一组虚构数字追问什么情况会改变评级。",
    ],
  },
  {
    topics: ["bonds", "credit", "finance"],
    side: "seeker",
    source: "牛客 · Nowcoder",
    year: 2022,
    language: "zh",
    url: "https://www.nowcoder.com/discuss/434972693759324160",
    title: [
      "Separate default risk from market risk",
      "违约预警和债券价格波动，分开讲",
    ],
    account: [
      "A fixed income candidate recalled separate questions on financial warning signs before default and how to assess market risk in credit bonds.",
      "一位固收岗应聘者回忆，面试分别问了违约前的财务信号和信用债的市场风险，还追问了发债期限与担保安排。",
    ],
    seeker: [
      "Sketch two cases. In one, cash collections slow. In the other, market yields change. Explain which figures you would revisit.",
      "分别假设回款放缓和市场收益率变化，说明每种情况下要重新核对哪些数据。",
    ],
    recruiter: [
      "Change one financing term and ask which part of the analysis the candidate would redo first.",
      "只改变一项融资条款，问对方会先重做哪部分分析。",
    ],
  },
  {
    topics: ["data"],
    side: "seeker",
    source: "牛客 · Nowcoder",
    year: 2021,
    language: "zh",
    url: "https://www.nowcoder.com/discuss/353158201992486912",
    title: [
      "Calculate retention, then explain the drop",
      "留存下降，先把计算口径说清",
    ],
    account: [
      "A data intern interview included SQL on returning users and a discussion of whether a new campaign explained a retention change.",
      "一位数据分析实习生在同一轮面试里既要用 SQL 处理回访用户，也要判断留存变化是否与新活动有关。",
    ],
    seeker: [
      "Define the cohort, denominator and return window. Name one comparison group and one tracking check.",
      "先定义用户分组、分母和回访窗口，再给出一组对照和一项埋点检查。",
    ],
    recruiter: [
      "Ask how counting the same user on two devices would affect the estimate. Listen for a way to test it.",
      "追问同一用户换设备后指标会怎么变，听对方如何验证。",
    ],
  },
  {
    topics: ["data", "operations", "marketing"],
    side: "seeker",
    source: "牛客 · Nowcoder",
    year: 2021,
    language: "zh",
    url: "https://www.nowcoder.com/discuss/353157675653472256",
    title: [
      "What happened after the acquisition campaign?",
      "拉新活动结束，怎么判断效果？",
    ],
    account: [
      "A hiring assessment combined SQL ranking tasks with business questions about new users and retention. The applicant recalled time pressure.",
      "一位春招应聘者提到，限时笔试既有 SQL 排名题，也要求针对拉新和留存变化给出分析方法与建议。",
    ],
    seeker: [
      "Give yourself five minutes to decide what could make acquisition look good while repeat usage falls.",
      "限时五分钟，解释为什么新增人数上升，后续使用却可能下降。",
    ],
    recruiter: [
      "Give two channels the same budget. Ask what evidence would justify moving spend from one to the other.",
      "给两个渠道相同预算，问看到什么证据才会调整投放。",
    ],
  },
  {
    topics: ["ai"],
    side: "seeker",
    source: "牛客 · Nowcoder",
    year: 2026,
    language: "zh",
    url: "https://www.nowcoder.com/discuss/924431631111159808",
    title: ["What does faster inference cost?", "推理提速，显存要付出多少？"],
    account: [
      "An applicant for an agent engineering role described a follow-up about KV cache memory use as the input grows.",
      "一篇智能体算法岗面经提到，讲完 KV Cache 的加速原理，面试官接着要求估算长序列占用的显存。",
    ],
    seeker: [
      "Draw the cache dimensions. State your assumptions, double the context length and predict which allocation changes.",
      "画出缓存维度，写明假设。上下文长度翻倍，哪些显存开销会跟着变？",
    ],
    recruiter: [
      "Ask for a reproducible comparison with the same hardware and request mix. Check who measured it.",
      "让人选说明如何固定硬件和请求分布再复测，核实测量由谁完成。",
    ],
  },
  {
    topics: ["software", "ai"],
    side: "recruiter",
    source: "Reddit · r/recruiting",
    year: 2021,
    language: "en",
    url: "https://www.reddit.com/r/recruiting/comments/qx3xlf",
    title: [
      "Make the first message about a specific contribution",
      "用一条具体贡献打开对话",
    ],
    account: [
      "A technical recruiter described referencing an engineer’s public GitHub work in the subject line. Some replies were declines.",
      "一位技术招聘顾问分享，联系工程师时会在邮件标题里提及对方在 GitHub 上的具体贡献。收到的回复也包括明确拒绝。",
    ],
    seeker: [
      "Pick one public change and explain your role, the review discussion and what shipped.",
      "选一个公开改动，说清自己的分工、评审争议和最终上线内容。",
    ],
    recruiter: [
      "Check the author and merged diff. Ask one relevant technical question and leave room to decline.",
      "核对作者和实际合入的改动，再问一个与岗位有关的问题，给对方明确的婉拒空间。",
    ],
  },
  {
    topics: ["software", "research"],
    side: "recruiter",
    source: "Hacker News",
    year: 2023,
    language: "en",
    url: "https://news.ycombinator.com/item?id=34999464",
    title: ["Draw a system you actually know", "从一张熟悉的系统图开始"],
    account: [
      "One engineering team asks interviewees to diagram a system they understand well. The panel uses follow-ups to explore depth and breadth.",
      "一个工程团队分享，他们让应聘者自己选熟悉的系统画图，再沿着图追问技术深度和知识范围。",
    ],
    seeker: [
      "Sketch a sanitized request path. Mark one decision you made and one failure you diagnosed.",
      "画一条去掉敏感信息的请求链路，标出一次本人决策和一次排障。",
    ],
    recruiter: [
      "Ask which boundary would move if traffic tripled. Let candidates use a public system instead of internal diagrams.",
      "问流量变为三倍后哪个边界需要调整，允许对方用公开系统举例。",
    ],
  },
  {
    topics: ["software", "management"],
    side: "recruiter",
    source: "V2EX",
    year: 2024,
    language: "zh",
    url: "https://www.v2ex.com/t/1041029",
    title: ["Probe one claim beyond the stack", "技术栈有差异，怎样验证深度？"],
    account: [
      "Engineers discussing interviews described probing particular résumé claims or using a design exercise when the applicant’s stack differed.",
      "在一场面试官经验讨论中，有人从简历里挑具体项目深挖，也有人在技术栈差异较大时改用设计题了解思路。",
    ],
    seeker: [
      "Retell a design decision without naming a framework. State the constraint that drove it.",
      "不用框架名解释一次设计决策，指出当时最关键的约束。",
    ],
    recruiter: [
      "Ask candidates using different stacks to solve the same constraint, then compare how they validate their solution.",
      "给不同技术栈的人选同一条约束，比较他们如何验证方案。",
    ],
  },
  {
    topics: ["product", "ai"],
    side: "seeker",
    source: "牛客 · Nowcoder",
    year: 2025,
    language: "zh",
    url: "https://www.nowcoder.com/discuss/782666796108144640",
    title: [
      "Define the metric behind an AI feature",
      "AI 产品上线后，指标怎么算？",
    ],
    account: [
      "A product candidate reported questions about project obstacles, model metrics and the data behind precision and recall.",
      "一位产品经理应聘者回忆，面试从项目推进中的难点追问到模型指标，要求解释查准率、召回率和实际数据。",
    ],
    seeker: [
      "Use ten fictional examples to show a false positive and a missed result. Explain the business cost of each.",
      "用十条虚构样本演示一次误报和一次漏报，分别解释业务代价。",
    ],
    recruiter: [
      "Ask who chose the threshold and which user group experienced the trade-off.",
      "问谁决定阈值，哪群用户最受这项取舍影响。",
    ],
  },
  {
    topics: ["design", "management"],
    side: "seeker",
    source: "Reddit · r/UXDesign",
    year: 2025,
    language: "en",
    url: "https://www.reddit.com/r/UXDesign/comments/1iz1l0z/directors_and_above_whats_the_most_common_reason/",
    title: [
      "Show the management decision in the portfolio",
      "作品集怎么讲清管理者的贡献？",
    ],
    account: [
      "A design manager struggled to distinguish personal input from team output. Respondents asked for examples of leadership in the work.",
      "一位设计管理岗应聘者苦于分不清个人贡献和团队交付，讨论者建议展示带领团队时做过的具体决策。",
    ],
    seeker: [
      "Show one disagreement, the coaching you provided and what changed in the next iteration.",
      "挑一次分歧，讲清你如何指导团队，以及下一版实际改了什么。",
    ],
    recruiter: [
      "Ask who owned the final design and what the manager did that enabled the decision.",
      "分别问谁负责最终设计，管理者做了什么让决策得以推进。",
    ],
  },
  {
    topics: ["sales", "customer"],
    side: "seeker",
    source: "Reddit · r/sales",
    year: 2024,
    language: "en",
    url: "https://www.reddit.com/r/sales/comments/1hkr7zg",
    title: [
      "Practise a discovery call with a quiet buyer",
      "模拟客户不愿多说时怎么问？",
    ],
    account: [
      "A sales candidate described a short interview role-play with two decision-makers. One offered very little information.",
      "一位销售岗应聘者讲述了一场短时间的模拟需求访谈，两位决策者中有一位几乎不提供信息。",
    ],
    seeker: [
      "Practise a neutral opener, a follow-up about impact and a short recap that invites correction.",
      "练一句中性开场，追问影响，再做一次允许对方纠正的简短复述。",
    ],
    recruiter: [
      "Play a hesitant buyer. Check whether the candidate verifies assumptions before pitching.",
      "扮演犹豫的客户，观察人选能否在介绍方案前核对假设。",
    ],
  },
  {
    topics: ["hr", "other"],
    side: "recruiter",
    source: "Reddit · r/recruiting",
    year: 2021,
    language: "en",
    url: "https://www.reddit.com/r/recruiting/comments/ooy8fg",
    title: [
      "A short check-in can change the brief",
      "正式寻访前，先试一次画像校准",
    ],
    account: [
      "An in-house recruiter described following a detailed intake call with a brief review of hypothetical candidates. The criteria often changed.",
      "一位企业招聘人员分享，详细沟通需求后会再约一次短会，拿假设的人选画像讨论，常常能发现需要调整的条件。",
    ],
    seeker: [
      "Ask which requirement can be met through a comparable project in another industry.",
      "问哪一条要求可以用其他行业的同类项目证明。",
    ],
    recruiter: [
      "Write down the original must-have, a counterexample and the client’s revised rule before widening the search.",
      "写下原本的硬条件、一个反例和客户修订后的标准，再决定是否扩大搜索。",
    ],
  },
  {
    topics: ["loans", "credit"],
    side: "seeker",
    source: "Reddit · r/FinancialCareers",
    year: 2024,
    language: "en",
    url: "https://www.reddit.com/r/FinancialCareers/comments/1arjf65",
    title: ["Fit a lending decision on one page", "把授信建议写进一页纸"],
    account: [
      "A bank applicant received a fictional loan file and had until the next day to submit a one-page recommendation for a committee.",
      "一位银行信用分析岗应聘者拿到虚构贷款材料，要在次日交一页纸的审批建议，说明是否支持这笔贷款。",
    ],
    seeker: [
      "Use a fictional borrower. Give your recommendation first, then the repayment source, one risk and the missing evidence.",
      "拿虚构企业练习，开头写出判断，再列还款来源、一项风险和一条待补证据。",
    ],
    recruiter: [
      "Ask what new information could reverse the recommendation. Use invented figures rather than real borrower files.",
      "问哪项新信息会让人选改变意见。用虚构数字练习，避免索取真实客户的材料。",
    ],
  },
  {
    topics: ["institutions"],
    side: "seeker",
    source: "Reddit · r/FinancialCareers",
    year: 2025,
    language: "en",
    url: "https://www.reddit.com/r/FinancialCareers/comments/1oq7kz4/things_to_know_for_counterparty_credit_risk/",
    title: [
      "What did the counterparty interview cover?",
      "交易对手信用岗，专业面问到哪一层？",
    ],
    account: [
      "After a bank interview, a participant reported questions about derivatives, clearing arrangements and margin, followed by discussion of past work.",
      "一位参与者在银行面试后回帖，提到被问及衍生品、中央对手方的风险措施和保证金，也聊了自己做过的工作。",
    ],
    seeker: [
      "Draw a fictional trade. Mark who owes what and which figures the risk team would need to check after a price move.",
      "画一笔模拟交易，标明双方义务，再说价格变动后风险团队要核对哪些数据。",
    ],
    recruiter: [
      "Ask candidates to separate the checks they ran from decisions made by the risk committee.",
      "追问本人完成了哪些核查，哪些决定由风险委员会作出。",
    ],
  },
  {
    topics: ["research"],
    side: "seeker",
    source: "Reddit · r/academia",
    year: 2026,
    language: "en",
    url: "https://www.reddit.com/r/academia/comments/1qlzptd/how_to_prepare_for_a_chalk_talk_in_a_faculty_job/",
    title: [
      "Practise being interrupted during a research talk",
      "研究计划讲到一半被打断，怎么接？",
    ],
    account: [
      "A faculty applicant worried about interruptions during a chalk talk. Respondents recommended practising with colleagues who would ask unplanned questions.",
      "一位教职申请者担心白板报告频繁被打断。讨论者建议请同事在排练中随机提问，模拟现场交流。",
    ],
    seeker: [
      "Start with a hypothesis and a test. Have a colleague challenge one assumption, then return to the next experiment.",
      "先讲假设和验证方法。请同行质疑一个前提，回答后再接回下一步实验。",
    ],
    recruiter: [
      "Ask which finding would change the plan. Listen for an alternative the applicant could test independently.",
      "问什么结果会让人选修改计划，听其能否提出独立可做的备选实验。",
    ],
  },
  {
    topics: ["compliance"],
    side: "recruiter",
    source: "Reddit · r/AMLCompliance",
    year: 2023,
    language: "en",
    url: "https://www.reddit.com/r/AMLCompliance/comments/1683044",
    title: [
      "What would you verify before escalating an alert?",
      "收到预警，先补哪些证据？",
    ],
    account: [
      "A commenter who conducts entry-level anti-money-laundering interviews described presenting a scenario and asking candidates to assess what looks unusual.",
      "一位自述负责初级反洗钱岗位面试的参与者分享，会给出具体情境，观察人选如何判断是否存在异常。",
    ],
    seeker: [
      "Separate observations from assumptions in a fictional alert. List what you would ask a reviewer to confirm.",
      "用虚构预警练习，把事实与推测分栏，列出需要复核人员确认的事项。",
    ],
    recruiter: [
      "Change one fact halfway through the case. Ask which part of the assessment changes and why.",
      "在案例中途改变一个事实，追问哪些判断要调整，理由是什么。",
    ],
  },
  {
    side: "seeker",
    topics: ["ai"],
    year: 2026,
    title: ["Why did the agent fail?", "智能体失败在哪一步？"],
    account: [
      "An interview roundup asks how to distinguish missing knowledge from a failed tool call.",
      "一份面经汇编列出了如何区分知识缺口和工具调用失败的追问。",
    ],
    seeker: [
      "Trace a failed request and retry with a known good tool response.",
      "画出失败链路，换成已知正确的工具返回值再试一次。",
    ],
    recruiter: [
      "Ask which observation would rule out retrieval as the cause.",
      "追问哪条记录能排除检索问题。",
    ],
    url: "https://www.nowcoder.com/discuss/934254955836297216",
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "seeker",
    topics: ["ai"],
    year: 2026,
    title: ["When embeddings drift", "检索效果突然变差"],
    account: [
      "A candidate describes how using different embedding models at indexing and query time disrupted retrieval.",
      "一篇面试复盘提到，建库和查询使用不同的向量模型，召回出现异常。",
    ],
    seeker: [
      "Take three fixed queries and compare top hits before and after reindexing.",
      "固定三个问题，对比重建索引前后的首批结果。",
    ],
    recruiter: [
      "Ask how the team tracks the model version for each index.",
      "核实团队如何记录每份索引的模型版本。",
    ],
    url: "https://www.nowcoder.com/discuss/963154539446538240",
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "recruiter",
    topics: ["ai"],
    year: 2026,
    title: ["Beyond naming a vector store", "向量库之外做了什么"],
    account: [
      "An interviewer found that candidates could name their database but struggled to explain the retrieval pipeline.",
      "面试者分享，有人能说出向量库名称，却很难讲清检索链路。",
    ],
    seeker: [
      "Walk one document from parsing to the final answer.",
      "用一份文档串起解析、分段、召回和回答。",
    ],
    recruiter: [
      "Ask which stage the person changed and how they measured its effect.",
      "问清本人改动的环节及验证指标。",
    ],
    url: "https://www.nowcoder.com/discuss/877578002748432384",
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "seeker",
    topics: ["ai", "software"],
    year: 2026,
    title: ["Retries in agent workflows", "多智能体失败后怎么重试"],
    account: [
      "A collection of interviews includes orchestration, retries and live knowledge base updates.",
      "一组面试记录涉及智能体编排、重试和知识库热更新。",
    ],
    seeker: [
      "Draw a timeout after a successful write. Mark the safe restart point.",
      "画出写入成功但响应超时的场景，标明可以安全重启的位置。",
    ],
    recruiter: [
      "Ask what prevents a repeated action from creating duplicate orders.",
      "追问重复执行时如何避免生成两笔订单。",
    ],
    url: "https://www.nowcoder.com/discuss/877151327091027968",
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "recruiter",
    topics: ["ai"],
    year: 2026,
    title: ["When does memory persist?", "哪些对话会进入长期记忆"],
    account: [
      "A question list probes whether short-term memory holds full turns or summaries and when it changes.",
      "面试题整理追问短期记忆保留原文还是摘要，以及何时转为长期记忆。",
    ],
    seeker: [
      "Trace one correction across two conversations and specify when to forget it.",
      "用两次对话展示一次纠错如何保留、何时删除。",
    ],
    recruiter: [
      "Ask how stale facts were caught after summarization.",
      "问摘要生成后如何发现已经过时的信息。",
    ],
    url: "https://www.nowcoder.com/discuss/878945851924627456",
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "seeker",
    topics: ["data", "hr"],
    title: ["When randomization is off the table", "无法随机分组时"],
    account: [
      "An interview asked how to evaluate résumé recommendations without an A/B test.",
      "面试官问，不能做 A/B 测试，怎么评估简历推荐效果？",
    ],
    seeker: [
      "Compare adoption in similar teams and name a remaining bias.",
      "比较相似团队的采纳率，指出仍存在的偏差。",
    ],
    recruiter: [
      "Ask which denominator could reverse the finding.",
      "换一个分母，结论可能反转吗？",
    ],
    url: "https://www.nowcoder.com/feed/main/detail/0be6381d269e4c089b069b982506f5d7",
    year: 2025,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "recruiter",
    topics: ["data", "product"],
    title: ["What is a click worth?", "一次点击值多少？"],
    account: [
      "A second round linked the product’s purpose to the value of different user actions.",
      "一次二面从产品定位问到不同用户行为的价值。",
    ],
    seeker: [
      "Rank a view, a save and a purchase against one goal.",
      "围绕同一目标，给浏览、收藏、下单排序。",
    ],
    recruiter: [
      "Change the goal to retention and ask again.",
      "把目标改成留存，再问一次排序。",
    ],
    url: "https://www.nowcoder.com/discuss/415113549603786752",
    year: 2022,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "seeker",
    topics: ["data"],
    title: ["Which data team?", "先弄清数据岗在哪个团队"],
    account: [
      "A career post contrasts business analysis with experiment design on a science team.",
      "一篇择岗分享对比了业务分析和数据科学团队对实验设计的要求。",
    ],
    seeker: [
      "Prepare a business decision and a causal question from one project.",
      "用同一项目准备一个业务决策和一个因果问题。",
    ],
    recruiter: [
      "Ask the manager which deliverable is due first.",
      "向主管确认新人最先要交哪种成果。",
    ],
    url: "https://www.nowcoder.com/discuss/556487644788572160",
    year: 2023,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "seeker",
    topics: ["data", "software"],
    title: ["Before the experiment dashboard", "没有实验平台怎么办？"],
    account: [
      "A candidate reflected on relying on a mature testing platform.",
      "一位候选人复盘时发现自己过于依赖现成实验平台。",
    ],
    seeker: [
      "Sketch assignment, exposure logs and a sanity check.",
      "画出分组、曝光埋点和分流检查。",
    ],
    recruiter: [
      "Ask how to detect a user in both groups.",
      "追问怎样发现同一用户进了两组。",
    ],
    url: "https://www.nowcoder.com/discuss/421754420053950464",
    year: 2022,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "recruiter",
    topics: ["software"],
    title: ["Build or reuse a cache?", "缓存为什么自己写？"],
    account: [
      "An SDK interview questioned the choice of a custom local cache.",
      "一份面经提到 SDK 自建本地缓存的选型追问。",
    ],
    seeker: [
      "Show one constraint the available library failed to meet.",
      "指出现成组件无法满足的一条限制。",
    ],
    recruiter: [
      "Ask what would justify deleting the custom code.",
      "满足什么条件就能删掉自研代码？",
    ],
    url: "https://www.nowcoder.com/discuss/922664655749648384",
    year: 2025,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "seeker",
    topics: ["software"],
    title: ["Two cache layers, two versions", "两级缓存读到了不同版本"],
    account: [
      "A backend round covered consistency across Redis and other cache layers.",
      "后端面试问到了 Redis 多级缓存的一致性。",
    ],
    seeker: [
      "Trace a write while one instance misses an invalidation.",
      "画一次写入，假设一个实例漏收失效通知。",
    ],
    recruiter: [
      "Ask for an upper bound on stale reads.",
      "让对方估算旧值最多能读多久。",
    ],
    url: "https://www.nowcoder.com/discuss/923311848198242304",
    year: 2025,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "recruiter",
    topics: ["software"],
    title: ["A late cache write", "后到的缓存写入"],
    account: [
      "A candidate was asked why a database write did not simply update the cache too.",
      "面试官问，写库后为什么不直接更新缓存？",
    ],
    seeker: [
      "Interleave two writers so the older value lands last.",
      "交错安排两次写入，让旧值最后落进缓存。",
    ],
    recruiter: [
      "Ask where a version check belongs.",
      "追问应该在哪一步核对版本。",
    ],
    url: "https://www.nowcoder.com/discuss/928066689118273536",
    year: 2025,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "seeker",
    topics: ["product", "design"],
    title: ["Another notes app?", "为什么还要做笔记应用？"],
    account: [
      "An interview challenged a notes product in a crowded market and asked about its metrics.",
      "面试官追问笔记产品如何区别于成熟竞品，指标从何而来。",
    ],
    seeker: [
      "Pick a task users abandon and define completion.",
      "选一个用户常放弃的任务，定义完成标准。",
    ],
    recruiter: [
      "Ask which event records a successful outcome.",
      "哪个埋点能证明用户完成了任务？",
    ],
    url: "https://www.nowcoder.com/discuss/815611834521628672",
    year: 2025,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "recruiter",
    topics: ["product", "design"],
    title: ["From needs to a feature", "从需求到功能"],
    account: [
      "A product intern interview probed the user behind a proposed solution.",
      "产品实习面试从解决方案追问到对用户的理解。",
    ],
    seeker: [
      "Reconstruct a user’s last attempt before your feature existed.",
      "还原功能上线前用户最后一次尝试。",
    ],
    recruiter: [
      "Ask which observation changed the design.",
      "追问哪次观察改变了设计。",
    ],
    url: "https://www.nowcoder.com/feed/main/detail/9b3a7829ea924237a3bb4458c789f3e8",
    year: 2024,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "seeker",
    topics: ["product"],
    title: ["Trace a hardware requirement", "硬件需求从哪里来？"],
    account: [
      "A hardware product candidate suggests opening with business context and the origin of a request.",
      "硬件产品岗分享建议先交代业务、问题和需求来源。",
    ],
    seeker: [
      "Trace one specification back to a field complaint.",
      "从一条规格反推到现场抱怨。",
    ],
    recruiter: [
      "Ask what a cheaper workaround would miss.",
      "追问成本更低的替代方案遗漏了什么。",
    ],
    url: "https://www.nowcoder.com/discuss/455398343779401728",
    year: 2023,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "recruiter",
    topics: ["operations", "marketing"],
    title: ["Growth or revenue?", "拉新还是收入？"],
    account: [
      "A candidate had to explain how a past campaign grew users or revenue.",
      "面试要求结合做过的活动讲用户规模或营收增长。",
    ],
    seeker: [
      "Break out new buyers and repeat buyers.",
      "把首购与复购人数拆开。",
    ],
    recruiter: [
      "Ask for revenue net of campaign discounts.",
      "要求扣除活动折扣后再算收入。",
    ],
    url: "https://www.nowcoder.com/discuss/798140872377352192",
    year: 2025,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "seeker",
    topics: ["marketing", "operations"],
    title: ["A holiday campaign abroad", "海外节日活动怎么选场景？"],
    account: [
      "An international commerce interview connected holidays to pay-later use cases.",
      "跨境电商面试讨论了借节日活动推广先买后付的场景。",
    ],
    seeker: [
      "Choose a market and identify a checkout friction point.",
      "选一个市场，说明结账时的阻力。",
    ],
    recruiter: [
      "Ask how returns affect the success metric.",
      "追问退货会怎样影响成功指标。",
    ],
    url: "https://www.nowcoder.com/discuss/924099496047280128",
    year: 2025,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "recruiter",
    topics: ["operations", "marketing"],
    title: ["Content bottleneck or product fit?", "内容做得慢，还是选品不对？"],
    account: [
      "A creator growth interview asked how to separate production issues from poor product fit.",
      "达人增长面试要求区分内容生产效率和货品适配问题。",
    ],
    seeker: [
      "Compare publishing frequency and conversion per post.",
      "对照发布频次与单条内容的转化率。",
    ],
    recruiter: [
      "Hold the creator constant and change the product.",
      "让同一达人换品，问如何解读结果。",
    ],
    url: "https://www.nowcoder.com/discuss/798583149646073856",
    year: 2025,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "seeker",
    topics: ["finance"],
    title: ["Recognize or measure?", "确认和计量分别答什么？"],
    account: [
      "A finance interview covered both accounting principles.",
      "一场财务面试分别问了会计确认和计量原则。",
    ],
    seeker: [
      "Use one sale to separate when to record from how much.",
      "用同笔销售区分何时入账和入账多少。",
    ],
    recruiter: [
      "Change the return terms and ask what needs review.",
      "改变退货条件，让对方指出要重查的判断。",
    ],
    url: "https://www.nowcoder.com/discuss/481230072679051264",
    year: 2023,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "recruiter",
    topics: ["finance", "compliance"],
    title: ["A minute of audit evidence", "一分钟讲清审计经历"],
    account: [
      "An audit prompt limited introductions to one minute of relevant experience.",
      "审计面试要求用一分钟介绍相关课程、实习或项目。",
    ],
    seeker: [
      "Name a dataset, an exception and your check.",
      "说清数据、异常和核对动作各一项。",
    ],
    recruiter: [
      "Ask which document resolved the exception.",
      "追问哪份凭证解释了异常。",
    ],
    url: "https://www.nowcoder.com/discuss/798193549991739392",
    year: 2025,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "seeker",
    topics: ["credit", "finance"],
    title: ["A factory’s falling profit", "工厂利润为何下滑？"],
    account: [
      "A card risk assessment used a bicycle maker’s falling profit as a group case.",
      "信用卡风险策略岗群面让小组分析自行车厂利润下滑。",
    ],
    seeker: [
      "Split volume, unit price and cost before proposing a fix.",
      "先拆销量、单价和成本，再提对策。",
    ],
    recruiter: [
      "Ask which missing figure could change the diagnosis.",
      "哪个缺失数字会推翻判断？",
    ],
    url: "https://www.nowcoder.com/discuss/353156287057829888",
    year: 2020,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "recruiter",
    topics: ["institutions", "management"],
    title: ["Who gets the credit?", "业绩怎么分？"],
    account: [
      "A bank risk group interview asked candidates to allocate credit among three contributors.",
      "银行风控群面让应聘者给三位参与者分配业绩。",
    ],
    seeker: [
      "Agree on a rule before discussing individuals.",
      "讨论个人之前先约定分配规则。",
    ],
    recruiter: [
      "Note who tests the rule on a hard case.",
      "记录谁用有争议的案例检验规则。",
    ],
    url: "https://www.nowcoder.com/discuss/353156014738448384",
    year: 2020,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "seeker",
    topics: ["marketing"],
    title: ["Read a brand’s strategy", "从品牌动作推策略"],
    account: [
      "A marketing interview asked how to analyse a familiar brand.",
      "市场面试要求分析一个熟悉品牌的策略。",
    ],
    seeker: [
      "Use pricing and distribution to infer its audience.",
      "用价格和渠道反推目标人群。",
    ],
    recruiter: [
      "Ask for a rival interpretation of the same clues.",
      "请对方用相同线索给出另一种解释。",
    ],
    url: "https://www.nowcoder.com/discuss/645285881053503488",
    year: 2024,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "seeker",
    topics: ["marketing", "sales"],
    title: ["Pitch as the platform", "站在平台方做提案"],
    account: [
      "A group interview participant warns that a brand campaign plan can miss the platform’s role.",
      "一位群面参与者提醒，照搬品牌活动思路容易忽略平台角色。",
    ],
    seeker: [
      "Map a brand objective to a platform feature.",
      "把品牌目标对应到具体平台功能。",
    ],
    recruiter: [
      "Remove that feature and ask for a fallback.",
      "假设功能不可用，追问备选方案。",
    ],
    url: "https://www.nowcoder.com/discuss/407947002779119616",
    year: 2022,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "recruiter",
    topics: ["marketing"],
    title: ["Introduce a former workplace", "把实习公司讲得有趣"],
    account: [
      "A brand interviewer asked for an engaging introduction to a past employer.",
      "品牌岗面试要求生动介绍实习公司。",
    ],
    seeker: [
      "Open with a customer problem the audience knows.",
      "用听众熟悉的客户困扰开场。",
    ],
    recruiter: [
      "Change the audience from buyers to partners.",
      "把听众从买家换成合作伙伴，再听一遍。",
    ],
    url: "https://www.nowcoder.com/discuss/380747616211009536",
    year: 2022,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "recruiter",
    topics: ["design", "research"],
    title: ["Why this research method?", "为什么选这种调研方法？"],
    account: [
      "An interaction design interview probed user research experience and methods.",
      "交互设计面试追问了用户研究经历与方法。",
    ],
    seeker: [
      "Pair a decision with the question used in research.",
      "把一个设计决策和当时的调研问题放在一起。",
    ],
    recruiter: [
      "Ask which users were missing from the sample.",
      "追问样本漏掉了哪类用户。",
    ],
    url: "https://www.nowcoder.com/discuss/472156945504358400",
    year: 2023,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "seeker",
    topics: ["design"],
    title: ["A week to design", "一周限时设计题"],
    account: [
      "A design candidate described too little time for systematic research on a test assignment.",
      "设计岗应聘者谈到笔试时间不足以系统调研。",
    ],
    seeker: [
      "Mark assumptions and sketch a quick usability check.",
      "标出假设，设计一次快速可用性测试。",
    ],
    recruiter: [
      "Ask what would be tested with another day.",
      "多给一天会先验证什么？",
    ],
    url: "https://www.nowcoder.com/discuss/384108779015598080",
    year: 2022,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "seeker",
    topics: ["design", "product"],
    title: ["Rewind a recording", "录音能不能前后调整？"],
    account: [
      "A portfolio review drilled into moving within a recording.",
      "一次作品集面试追问了录音进度调整。",
    ],
    seeker: [
      "Draw the states before and after an accidental seek.",
      "画出误拖进度前后的界面状态。",
    ],
    recruiter: [
      "Ask how someone recovers the original position.",
      "让对方演示怎样回到原来的位置。",
    ],
    url: "https://www.nowcoder.com/discuss/353156819403087872",
    year: 2020,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "recruiter",
    topics: ["design"],
    title: ["The designer’s own contribution", "设计师具体贡献了什么？"],
    account: [
      "An interaction interview asked how designers contribute to a product.",
      "交互岗面试问设计师给产品带来什么贡献。",
    ],
    seeker: [
      "Show a before-and-after flow with your own decision marked.",
      "并排展示改动前后的流程，标出自己的决策。",
    ],
    recruiter: [
      "Ask which change the team rejected and why.",
      "追问团队否掉的改动和原因。",
    ],
    url: "https://www.nowcoder.com/discuss/424691781884706816",
    year: 2022,
    source: "牛客 · Nowcoder",
    language: "zh",
  },
  {
    side: "seeker",
    topics: ["software", "data"],
    title: ["Show the query time", "把查询耗时写出来"],
    account: [
      "A résumé reviewer suggested reporting actual query times instead of a vague efficiency gain.",
      "简历点评建议用实际查询耗时解释含糊的效率提升。",
    ],
    seeker: [
      "Report latency before and after on equal data volumes.",
      "在同样数据量下给出优化前后延时。",
    ],
    recruiter: [
      "Ask whether both runs hit a warm cache.",
      "核实两次是否都命中热缓存。",
    ],
    url: "https://www.v2ex.com/t/1075954",
    year: 2024,
    source: "V2EX",
    language: "zh",
  },
  {
    side: "recruiter",
    topics: ["software", "hr"],
    title: ["After the introduction", "引荐之后还能做什么？"],
    account: [
      "A headhunter described chasing progress and helping with negotiation.",
      "一名猎头分享了自己催进度和协助谈薪的经历。",
    ],
    seeker: [
      "Tell the recruiter when you need a decision.",
      "告诉顾问最晚需要答复的时间。",
    ],
    recruiter: [
      "Offer one specific follow-up with a date.",
      "约定哪天去跟进哪件事。",
    ],
    url: "https://www.v2ex.com/t/459235",
    year: 2018,
    source: "V2EX",
    language: "zh",
  },
  {
    side: "recruiter",
    topics: ["hr", "management"],
    title: ["More messages, same small pool", "小人才池还要加大发信量吗？"],
    account: [
      "A recruiter faced volume targets for roles with a high bar and few prospects.",
      "顾问面对高门槛、小人才池，却被要求增加触达量。",
    ],
    seeker: [
      "State which requirement would rule the job out for you.",
      "写出哪条硬条件会让你放弃机会。",
    ],
    recruiter: [
      "Count distinct qualified people before raising the message target.",
      "先数符合硬条件的独立人选，再定触达量。",
    ],
    url: "https://www.reddit.com/r/recruiting/comments/1llx7gp/i_need_help_messaging_candidates/",
    year: 2025,
    source: "Reddit · r/recruiting",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["sales", "operations"],
    title: ["When short emails go unanswered", "短邮件也没人回"],
    account: [
      "A SaaS recruiter tried both tailored openings and short emails with few replies.",
      "一位 SaaS 销售岗顾问试过定制开头和短邮件，回复仍少。",
    ],
    seeker: [
      "List two facts you need before booking a call.",
      "列出约电话前最想知道的两个事实。",
    ],
    recruiter: [
      "Test adding territory and quota details, tracking interested replies.",
      "试着补充销售区域和目标，单看有意向的回复。",
    ],
    url: "https://www.reddit.com/r/recruiting/comments/1wmi03j/what_is_in_your_outreach_message_that_actually/",
    year: 2026,
    source: "Reddit · r/recruiting",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["management", "software"],
    title: ["A leadership invitation", "给技术负责人发邀请"],
    account: [
      "A recruiter moving into executive search got advice to connect experience to the actual mandate.",
      "转做高管招聘的顾问得到建议，把对方的经历与岗位任务具体关联。",
    ],
    seeker: [
      "Summarise the scale of one change you led.",
      "用一句话说明你主导过的变革规模。",
    ],
    recruiter: [
      "Connect that change to one decision the new hire will own.",
      "把这段经历与到岗后要拍板的一件事连起来。",
    ],
    url: "https://www.reddit.com/r/recruiting/comments/zhjef7",
    year: 2022,
    source: "Reddit · r/recruiting",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["hr"],
    title: ["Personalize at shortlist time", "筛人时就想好联系理由"],
    account: [
      "A practitioner starts personalizing while sourcing candidates.",
      "一位从业者在搜寻阶段就开始准备个性化信息。",
    ],
    seeker: [
      "Make a preferred next challenge visible on your profile.",
      "在简介里说明下一步想挑战什么。",
    ],
    recruiter: [
      "Write a reason to move from their perspective before saving the profile.",
      "收藏前先从对方角度写下一个换岗理由。",
    ],
    url: "https://www.reddit.com/r/recruiting/comments/1fvdrlt",
    year: 2024,
    source: "Reddit · r/recruiting",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["software", "hr"],
    title: ["Screening outside your specialty", "不熟悉技术栈，初筛怎么问？"],
    account: [
      "A technical recruiter asked how to improve screening without doing the job daily.",
      "技术招聘人员想知道，没有一线实操经验如何提升初筛质量。",
    ],
    seeker: [
      "Walk through one routine task and a tricky exception.",
      "讲一项日常任务，再举一个例外。",
    ],
    recruiter: [
      "Have an engineer define an acceptable answer and one red flag.",
      "请工程师各写一个合格回答和一个风险信号。",
    ],
    url: "https://www.reddit.com/r/recruiting/comments/1wggwnf/how_do_you_as_a_technical_recruiter_learn_to_be/",
    year: 2026,
    source: "Reddit · r/recruiting",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["hr", "sales"],
    title: ["Five requirements or a full JD?", "五条要求能开搜吗？"],
    account: [
      "A recruiter asked what sales should provide before a search begins.",
      "招聘人员讨论开搜前销售应该提供完整职位说明还是关键条件。",
    ],
    seeker: [
      "Map one example to each non-negotiable requirement.",
      "为每条硬条件配一个例子。",
    ],
    recruiter: [
      "Ask sales which missing skill the client would train.",
      "请销售确认缺哪项技能客户也愿意培养。",
    ],
    url: "https://www.reddit.com/r/recruiting/comments/nh2fr8",
    year: 2021,
    source: "Reddit · r/recruiting",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["hr"],
    title: ["A late decline", "临签前退出"],
    account: [
      "A recruiter asked how others handle a last-minute withdrawal.",
      "一名顾问求助如何应对候选人最后关头放弃录用。",
    ],
    seeker: [
      "Raise unresolved constraints before the offer meeting.",
      "谈录用前主动说明尚未解决的限制。",
    ],
    recruiter: [
      "Before drafting, ask what could still prevent a yes.",
      "出方案前问一句，还有什么可能让你无法接受？",
    ],
    url: "https://www.reddit.com/r/recruiting/comments/1m4w3ka/how_do_you_reduce_lastminute_offer_declines_or/",
    year: 2025,
    source: "Reddit · r/recruiting",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["other"],
    title: ["A verbal offer goes quiet", "口头录用后没了消息"],
    account: [
      "An applicant described silence after a verbal offer and recommended keeping other searches alive.",
      "一名求职者在口头录用后等不到消息，建议保留其他机会。",
    ],
    seeker: [
      "Record what is pending and request a written timeline.",
      "记下待确认事项，索要书面时间表。",
    ],
    recruiter: [
      "Distinguish verbal intent from completed approval in updates.",
      "跟进时分清口头意向和已完成审批。",
    ],
    url: "https://www.reddit.com/r/recruitinghell/comments/xumqgu",
    year: 2022,
    source: "Reddit · r/recruitinghell",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["other"],
    title: ["Finalists left waiting", "终面之后等多久？"],
    account: [
      "A finalist described how silence after several rounds felt worse than rejection.",
      "一位求职者说，多轮面试后失联比收到拒信更难受。",
    ],
    seeker: [
      "Agree on the next check-in before leaving the final round.",
      "终面结束前约好下次沟通日期。",
    ],
    recruiter: [
      "Send a status update on that date even if the decision is pending.",
      "即便没有结论，也按约定时间报进度。",
    ],
    url: "https://www.reddit.com/r/recruitinghell/comments/1yljdtk/i_can_handle_rejection_i_hate_being_ghosted_after/",
    year: 2026,
    source: "Reddit · r/recruitinghell",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["management", "hr"],
    title: ["Accepted but absent", "接受录用后未到岗"],
    account: [
      "A discussion sought reasons people stopped responding after accepting an offer.",
      "一则讨论征集接受录用后失联的原因。",
    ],
    seeker: [
      "If plans change, send a clear withdrawal to the hiring contact.",
      "计划改变就向对接人明确说明退出。",
    ],
    recruiter: [
      "Agree on a pre-start check-in and a simple way to withdraw.",
      "约一次入职前确认，并提供简单的退出方式。",
    ],
    url: "https://www.reddit.com/r/recruiting/comments/1pf7w9f/candidates_that_ghost_after_accepting_an_offer_why/",
    year: 2025,
    source: "Reddit · r/recruiting",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["other", "hr"],
    title: ["Permission before reference calls", "背调先问谁能联系"],
    account: [
      "A job seeker objected to unannounced contact with a current employer.",
      "一名求职者反对未告知就联系在职单位的做法。",
    ],
    seeker: [
      "Separate approved references from people who must not be contacted.",
      "区分可联系的证明人和不得联系的人。",
    ],
    recruiter: [
      "Confirm person, purpose and timing in writing before calling.",
      "致电前书面确认对象、用途和时间。",
    ],
    url: "https://www.reddit.com/r/recruitinghell/comments/1xn4fz5/reference_check_consent_should_be_mandatory/",
    year: 2026,
    source: "Reddit · r/recruitinghell",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["management", "hr"],
    title: ["When to tell a supervisor", "何时告知主管？"],
    account: [
      "A candidate wondered when to warn a supervisor about possible reference checks.",
      "一名候选人纠结何时提醒主管可能有背调电话。",
    ],
    seeker: [
      "Ask whether a former supervisor is acceptable first.",
      "先问能否由前主管提供证明。",
    ],
    recruiter: [
      "Explain the actual trigger for a reference request.",
      "说明具体走到哪一步才会发起背调。",
    ],
    url: "https://www.reddit.com/r/interviews/comments/1xn43bx/when_do_i_notify_my_supervisors_about_potential/",
    year: 2026,
    source: "Reddit · r/interviews",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["hr"],
    title: ["Off-list references", "名单之外的前经理"],
    account: [
      "A finalist described an agency contacting a former manager against their wishes.",
      "进入最后筛选的求职者提到，中介违背意愿联系了前经理。",
    ],
    seeker: [
      "Specify the scope of permission even for past employers.",
      "即使是前雇主，也写明授权范围。",
    ],
    recruiter: [
      "When a referee is unavailable, ask for an alternative and wait.",
      "证明人没空时，先请对方另选并等确认。",
    ],
    url: "https://www.reddit.com/r/recruitinghell/comments/1w0nluv/recruiter_contacted_my_previous_manager_for_a/",
    year: 2026,
    source: "Reddit · r/recruitinghell",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["hr"],
    title: ["How early is too early?", "背调安排在哪一轮？"],
    account: [
      "Recruiters debated how early to request references during screening.",
      "招聘人员讨论初筛期间何时要求提供证明人。",
    ],
    seeker: [
      "Ask which remaining question a reference would address.",
      "问清背调还需要核实哪一点。",
    ],
    recruiter: [
      "Defer a call if a work sample can answer the question.",
      "作品能回答的问题，先看作品再决定是否致电。",
    ],
    url: "https://www.reddit.com/r/recruiting/comments/1hde5tx",
    year: 2024,
    source: "Reddit · r/recruiting",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["software"],
    title: ["Beyond the same shortlist", "绕开雷同的人选名单"],
    account: [
      "A former technical recruiter described teams relying on the same visible sourcing signals.",
      "一位前技术顾问观察到团队常用相同的显眼线索找人。",
    ],
    seeker: [
      "Link to a review explaining a difficult trade-off.",
      "附一条解释复杂取舍的评审记录。",
    ],
    recruiter: [
      "Compare names found via review threads and popular repositories.",
      "比较从评审讨论和热门仓库找到的名单重合度。",
    ],
    url: "https://www.reddit.com/r/coldemail/comments/1szgbgx/outbound_recruiting_taught_me_that_most_sourcers/",
    year: 2026,
    source: "Reddit · r/coldemail",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["software", "research"],
    title: ["A speaker list as a lead", "从技术分享找线索"],
    account: [
      "A recruiting thread suggests looking for people in stack-specific repositories and speaker lists.",
      "招聘讨论建议从对应技术栈的仓库和讲者名单找线索。",
    ],
    seeker: [
      "Link a talk to the artifact it demonstrated.",
      "把演讲和演示过的作品相互链接。",
    ],
    recruiter: [
      "Verify the speaker’s part in the implementation before outreach.",
      "联系前核实讲者实际参与了哪部分实现。",
    ],
    url: "https://www.reddit.com/r/recruiting/comments/1xswcfe/us_it_recruiters_need_advice_on_sourcing/",
    year: 2026,
    source: "Reddit · r/recruiting",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["hr", "software"],
    title: ["A small agency’s sourcing budget", "小团队怎样评估搜寻成本？"],
    account: [
      "A small tech agency questioned the cost of paid sourcing seats.",
      "一家小型技术招聘团队讨论付费搜寻席位的负担。",
    ],
    seeker: [
      "Check whether your public portfolio explains your specialty unaided.",
      "检查公开作品集能否独立说明专长。",
    ],
    recruiter: [
      "Compare cost per qualified conversation across two sources.",
      "比较两个渠道每次有效沟通的成本。",
    ],
    url: "https://www.reddit.com/r/humanresources/comments/1qwget0/what_are_you_doing_for_candidate_sourcing_without/",
    year: 2026,
    source: "Reddit · r/humanresources",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["management", "sales"],
    title: ["A client brings hiring in-house", "客户开始自己招人"],
    account: [
      "An agency recruiter saw a client reduce agency work as internal hiring expanded.",
      "一名顾问发现客户扩充内部招聘后减少了外包。",
    ],
    seeker: [
      "Ask who now owns an application already in progress.",
      "确认正在推进的申请改由谁负责。",
    ],
    recruiter: [
      "Confirm which searches remain open to agencies before sending profiles.",
      "推荐前重新确认哪些岗位还接受外部人选。",
    ],
    url: "https://www.reddit.com/r/recruiting/comments/1j271d4",
    year: 2025,
    source: "Reddit · r/recruiting",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["sales", "hr"],
    title: ["What does exclusive mean?", "独家委托的边界"],
    account: [
      "A recruiter raised the case of another channel filling an exclusive role.",
      "一位猎头提出独家委托被其他渠道填补的情形。",
    ],
    seeker: [
      "Check for a previous submission to the same role.",
      "确认同一岗位是否已被推荐过。",
    ],
    recruiter: [
      "Agree how internal referrals and prior applicants will be handled.",
      "先对齐内推和存量申请的处理方式。",
    ],
    url: "https://www.reddit.com/r/Recruitment/comments/1l7vllu",
    year: 2025,
    source: "Reddit · r/Recruitment",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["ai", "software"],
    title: ["What did you override?", "模型建议里，哪一步你改了？"],
    account: [
      "A technical hiring discussion values decisions when AI tools fall short over tool lists.",
      "技术招聘讨论中，有人更看重工具失灵时的判断，而非工具清单。",
    ],
    seeker: [
      "Compare two generated approaches and show your correction.",
      "对比两种生成方案，展示你改过的地方。",
    ],
    recruiter: [
      "Ask what test exposed the weak option.",
      "哪项测试暴露了较差方案的问题？",
    ],
    url: "https://www.reddit.com/r/recruiting/comments/1rovnxd/the_influx_of_ai_titles_is_making_technical/",
    year: 2026,
    source: "Reddit · r/recruiting",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["hr"],
    title: ["A live sourcing test", "现场共享屏幕筛人"],
    account: [
      "A sourcer was asked to assess profiles while sharing a screen.",
      "一位寻访岗应聘者要在共享屏幕时评估人选。",
    ],
    seeker: [
      "Practise narrating one match, one gap and one unknown on sample data.",
      "用示例资料口述一个匹配点、一个缺口和一个未知项。",
    ],
    recruiter: [
      "Provide fictional profiles and score reasoning separately from speed.",
      "提供虚构档案，判断依据与速度分别评分。",
    ],
    url: "https://www.reddit.com/r/recruiting/comments/1xe82ho/requesting_help_with_a_live_sourcing_interview/",
    year: 2026,
    source: "Reddit · r/recruiting",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["ai", "software"],
    title: ["LLM keywords are not enough", "大模型关键词筛不准"],
    account: [
      "An AI product team reported keyword-heavy results when seeking engineers with infrastructure experience.",
      "AI 产品团队找有基础设施经验的工程师时，发现结果过于依赖关键词。",
    ],
    seeker: [
      "Show a workload, a resource limit and the compromise you made.",
      "展示工作负载、资源上限和取舍。",
    ],
    recruiter: [
      "Ask what changes if throughput doubles on the same hardware.",
      "硬件不变，吞吐需求翻倍怎么办？",
    ],
    url: "https://www.reddit.com/r/AiForSmallBusiness/comments/1qid8gm/we_scaled_from_5_to_25_people_in_one_year_global/",
    year: 2026,
    source: "Reddit · r/AiForSmallBusiness",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["hr", "software"],
    title: ["Sourcing or full cycle?", "只寻访还是跟全程？"],
    account: [
      "An agency recruiter weighing an internal move described sharing work with dedicated sourcers.",
      "考虑转甲方的顾问描述了与专职寻访员分工的经历。",
    ],
    seeker: [
      "Mark the stages you owned on a recent search.",
      "标出最近一次招聘中你独立负责的环节。",
    ],
    recruiter: [
      "Ask who handles a stalled handoff to the hiring team.",
      "移交用人部门后停滞，由谁推动？",
    ],
    url: "https://www.reddit.com/r/recruiting/comments/su2jhk",
    year: 2022,
    source: "Reddit · r/recruiting",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["research", "management"],
    title: ["A lab plan in twenty minutes", "二十分钟初面就问建组计划"],
    account: [
      "A faculty screen went straight to equipment and future hiring needs.",
      "一次教职初面直接问未来研究需要的设备和招人计划。",
    ],
    seeker: [
      "Split essential equipment from what can be shared.",
      "把必备设备与可共用设备分开。",
    ],
    recruiter: [
      "Ask what the first hire could start with existing resources.",
      "现有资源下，首位成员能先做什么？",
    ],
    url: "https://www.reddit.com/r/academia/comments/1phztsj/i_just_did_my_first_20min_zoom_interview_for_a/",
    year: 2025,
    source: "Reddit · r/academia",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["research"],
    title: ["Know the panel’s work", "了解评委研究方向"],
    account: [
      "A faculty interview thread suggests checking committee members’ public academic pages.",
      "教职讨论建议从公开学术主页了解评委。",
    ],
    seeker: [
      "Bring one question about a genuine overlap in methods.",
      "针对真实的方法交集准备一个问题。",
    ],
    recruiter: [
      "Ask how the candidate would complement the group’s current skills.",
      "新成员能补足团队哪项能力？",
    ],
    url: "https://www.reddit.com/r/academia/comments/1i2y8cs",
    year: 2025,
    source: "Reddit · r/academia",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["research"],
    title: ["Who attends the teaching demo?", "试讲到底给谁听？"],
    account: [
      "One commenter described teaching a committee in one interview and a live class in another.",
      "一位参与者遇到过向评委试讲和给真实班级上课两种形式。",
    ],
    seeker: [
      "Confirm the audience’s prior knowledge before choosing an example.",
      "选例子前先确认听众基础。",
    ],
    recruiter: [
      "Give everyone the same learner profile and time limit.",
      "统一告知学生背景和试讲时长。",
    ],
    url: "https://www.reddit.com/r/PhD/comments/1qdphxl/on_campus_interview_teaching_position/",
    year: 2026,
    source: "Reddit · r/PhD",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["loans", "credit"],
    title: ["Explain a ratio in words", "把偿债指标讲成人话"],
    account: [
      "Advice for a credit internship interview included preparing debt service coverage and liquidity ratios.",
      "信贷实习面试讨论建议准备偿债覆盖和流动性指标。",
    ],
    seeker: [
      "Explain what each denominator represents using fictional statements.",
      "用虚构报表讲清每个分母代表的义务。",
    ],
    recruiter: [
      "Ask which obligation falls due first.",
      "追问哪笔义务最早到期。",
    ],
    url: "https://www.reddit.com/r/FinancialCareers/comments/v3oz38",
    year: 2022,
    source: "Reddit · r/FinancialCareers",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["loans", "credit"],
    title: ["End with a lending decision", "读完报表，给出判断"],
    account: [
      "A commercial credit thread connects the five Cs and statements to a lending decision.",
      "商业信贷讨论建议把信用五要素和报表分析落到是否放款的判断上。",
    ],
    seeker: [
      "Write a mock recommendation with one condition that changes it.",
      "写一条模拟意见和一个会改变结论的条件。",
    ],
    recruiter: [
      "Ask which statement supports that condition.",
      "请指出哪张报表能支持这一条件。",
    ],
    url: "https://www.reddit.com/r/FinancialCareers/comments/uh1ggd",
    year: 2022,
    source: "Reddit · r/FinancialCareers",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["loans", "institutions"],
    title: ["Where will repayment come from?", "还款来源在哪里？"],
    account: [
      "Replies to a bank candidate focused on cash flow and whether accounts were audited.",
      "银行面试讨论把关注点拉回现金流和报表是否经审计。",
    ],
    seeker: [
      "Match a repayment date to a cash collection in a practice case.",
      "在练习案例中把还款日对应到一笔回款。",
    ],
    recruiter: [
      "Delay the collection by a month and ask what to recheck.",
      "假设回款推迟一月，要重查什么？",
    ],
    url: "https://www.reddit.com/r/FinancialCareers/comments/qoal4p",
    year: 2021,
    source: "Reddit · r/FinancialCareers",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["bonds", "finance"],
    title: ["Bond prices in an interview", "债券价格怎样随收益率变化？"],
    account: [
      "A fixed income research thread recommends reviewing the price and yield relationship.",
      "固收研究面试讨论建议复习价格和收益率的关系。",
    ],
    seeker: [
      "Explain the direction using one fixed future payment.",
      "用一笔固定的未来现金流解释方向。",
    ],
    recruiter: [
      "Change only the payment date and ask what changes.",
      "只改变支付日期，观察回答如何变化。",
    ],
    url: "https://www.reddit.com/r/FinancialCareers/comments/p4tnb5",
    year: 2021,
    source: "Reddit · r/FinancialCareers",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["bonds", "institutions"],
    title: ["A screening call with the CIO", "首轮就和投资负责人通话"],
    account: [
      "A fixed income applicant faced a phone screen with the chief investment officer.",
      "一名固收分析岗应聘者首轮就要和投资负责人通话。",
    ],
    seeker: [
      "Prepare a 30-second research conclusion and the evidence behind it.",
      "准备半分钟研究结论及其证据。",
    ],
    recruiter: [
      "Ask which fresh data would prompt a revision.",
      "追问什么新数据会让对方修正判断。",
    ],
    url: "https://www.reddit.com/r/FinancialCareers/comments/1s9wa7b/interview_help/",
    year: 2026,
    source: "Reddit · r/FinancialCareers",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["bonds", "finance"],
    title: ["A short origination interview", "债券承销初面如何分配时间？"],
    account: [
      "An origination candidate expected motivation and technical questions in thirty minutes.",
      "一名债券发行岗候选人要在半小时内应对求职动机与专业问题。",
    ],
    seeker: [
      "Connect your interest in issuers to a mock financing brief.",
      "从一份模拟融资需求讲起，解释为何关注发行人。",
    ],
    recruiter: [
      "Ask which detail is missing before drafting the brief.",
      "起草前还缺发行人的哪项信息？",
    ],
    url: "https://www.reddit.com/r/FinancialCareers/comments/1r72wyu/debt_capital_markets_interview/",
    year: 2026,
    source: "Reddit · r/FinancialCareers",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["bonds"],
    title: ["Which fixed income desk?", "先问固收团队做什么"],
    account: [
      "A discussion distinguishes issuance and spreads from broader duration questions.",
      "固收实习讨论区分了发行与利差话题和通用久期问题。",
    ],
    seeker: [
      "Confirm the desk’s focus and prepare one relevant chart.",
      "确认团队方向，准备一张对应图表。",
    ],
    recruiter: [
      "Explain the desk’s remit before setting a technical exercise.",
      "布置技术题前先说明团队职责。",
    ],
    url: "https://www.reddit.com/r/FinancialCareers/comments/nauyx9",
    year: 2021,
    source: "Reddit · r/FinancialCareers",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["customer"],
    title: ["Two customers, two journeys", "两个客户，两套续约路径"],
    account: [
      "An education technology interview requested two cases from onboarding through renewal.",
      "教育科技面试要求展示两个客户从上线到续约的方案。",
    ],
    seeker: [
      "Give each account its own first success milestone.",
      "为两个客户分别定义首次成功的标志。",
    ],
    recruiter: [
      "Ask which milestone predicts trouble soonest.",
      "哪个里程碑能最早暴露问题？",
    ],
    url: "https://www.reddit.com/r/CustomerSuccess/comments/1iiayht/edtech_csm_interview_process/",
    year: 2025,
    source: "Reddit · r/CustomerSuccess",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["customer", "data"],
    title: ["Portfolio growth can mask churn", "组合增长可能掩盖流失"],
    account: [
      "A final-round assignment covered annual change, churn and net retention across accounts.",
      "终面作业要求分析客户组合的同比变化、流失和净留存。",
    ],
    seeker: [
      "Separate expansion, contraction and lost accounts in a bridge chart.",
      "用瀑布图区分增购、缩减和流失。",
    ],
    recruiter: [
      "Ask whether one large expansion conceals smaller losses.",
      "追问一笔大额增购是否掩盖了小客户流失。",
    ],
    url: "https://www.reddit.com/r/CustomerSuccess/comments/1g9jjvc",
    year: 2024,
    source: "Reddit · r/CustomerSuccess",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["customer", "management"],
    title: ["A sudden handover", "临时接手流失风险客户"],
    account: [
      "A hiring case involved an abrupt departure and a customer considering a competitor.",
      "面试案例中前任突然离职，客户可能转投竞品。",
    ],
    seeker: [
      "List three facts to recover before calling the customer.",
      "列出联系客户前要补齐的三个事实。",
    ],
    recruiter: [
      "Ask which promise needs internal confirmation first.",
      "哪些承诺要先向内部核实？",
    ],
    url: "https://www.reddit.com/r/CustomerSuccess/comments/1iltu96",
    year: 2025,
    source: "Reddit · r/CustomerSuccess",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["customer", "hr"],
    title: ["The burden of a take-home", "作业要占用几个晚上？"],
    account: [
      "A candidate questioned a six-interview process with a multi-day task.",
      "应聘者质疑六次面试外加多日作业的安排。",
    ],
    seeker: [
      "Ask for the time budget and expected fidelity.",
      "索要预期用时和交付精细度。",
    ],
    recruiter: [
      "Replace duplicate rounds with a single scored sample.",
      "用一次有评分标准的样题替代重复考察。",
    ],
    url: "https://www.reddit.com/r/CustomerSuccess/comments/1rra89v/is_it_me_or_are_6_interviews_including_a_3day/",
    year: 2026,
    source: "Reddit · r/CustomerSuccess",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["sales"],
    title: ["Close the interview", "面试快结束时怎么问？"],
    account: [
      "A sales discussion recommends a closing question during the interview.",
      "销售面试讨论建议在结尾主动推进下一步。",
    ],
    seeker: [
      "Ask which concern you can still address today.",
      "问还有哪点顾虑今天可以补充说明。",
    ],
    recruiter: [
      "Note whether the candidate agrees on a concrete next step.",
      "观察对方是否约定了具体下一步。",
    ],
    url: "https://www.reddit.com/r/sales/comments/l8vzdt",
    year: 2021,
    source: "Reddit · r/sales",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["sales", "management"],
    year: 2023,
    title: ["Replay the cold call", "陌生电话再试一次"],
    account: [
      "A sales leader describes scoring how candidates respond to coaching in a mock call.",
      "一位销售负责人介绍了如何在模拟电话中观察候选人吸收反馈的能力。",
    ],
    seeker: [
      "Repeat the opening after changing just one behaviour.",
      "只改一个动作，再演一次开场。",
    ],
    recruiter: [
      "Give the same tip to each applicant and compare the two attempts.",
      "给每人相同提示，对比两次表现。",
    ],
    url: "https://www.reddit.com/r/sales/comments/16wconl",
    source: "Reddit · r/sales",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["sales"],
    title: ["Past the mock call", "模拟电话过了，主管面却卡住"],
    account: [
      "A salesperson described passing early screens but struggling with manager interviews.",
      "一名销售提到自己通过了前几轮，却很难打动主管。",
    ],
    seeker: [
      "Take a lost deal and explain the decision you would change.",
      "用一笔丢单讲清会重做的决策。",
    ],
    recruiter: [
      "Ask for the first sign the opportunity was slipping.",
      "追问最早出现的丢单信号。",
    ],
    url: "https://www.reddit.com/r/sales/comments/1o55hdx",
    year: 2025,
    source: "Reddit · r/sales",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["sales"],
    title: ["Contacting the sales manager", "申请后要不要主动联系主管？"],
    account: [
      "An account executive considered calling the hiring manager about an opening.",
      "一名客户经理考虑直接致电招聘主管询问机会。",
    ],
    seeker: [
      "Draft a short reason to talk and use the stated channel.",
      "写一个简短沟通理由，使用职位指定渠道。",
    ],
    recruiter: [
      "Clarify whether direct outreach is welcome in the posting.",
      "在职位说明里写明是否欢迎直接联系。",
    ],
    url: "https://www.reddit.com/r/sales/comments/12cjde7",
    year: 2023,
    source: "Reddit · r/sales",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["software", "data"],
    title: ["Was the project complex enough?", "项目被认为不够复杂怎么办？"],
    account: [
      "An experienced engineer reported rejection over perceived project complexity.",
      "一位资深工程师收到项目复杂度不足的拒绝反馈。",
    ],
    seeker: [
      "Show two conflicting constraints and the solution you ruled out.",
      "展示两项冲突约束和一个被排除的方案。",
    ],
    recruiter: [
      "Ask which constraint the candidate personally resolved.",
      "核实哪项约束由本人解决。",
    ],
    url: "https://www.reddit.com/r/ExperiencedDevs/comments/1e02xut/how_do_you_talk_about_your_projects_in_interviews/",
    year: 2024,
    source: "Reddit · r/ExperiencedDevs",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["software", "compliance"],
    title: ["Technical depth without secrets", "保密项目如何考技术深度？"],
    account: [
      "An engineer declined to share private concurrency implementation details.",
      "一位工程师拒绝披露并发控制的内部实现细节。",
    ],
    seeker: [
      "Offer to solve an equivalent fictional problem.",
      "提出改用同类虚构题说明思路。",
    ],
    recruiter: [
      "Provide a neutral example and avoid probing protected details.",
      "换成通用案例，避开保密细节。",
    ],
    url: "https://www.reddit.com/r/ExperiencedDevs/comments/1szmyze/interviewer_got_upset_with_me_because_i_refused/",
    year: 2026,
    source: "Reddit · r/ExperiencedDevs",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["software"],
    title: ["Ask about the last rollout", "反问最近一次上线"],
    account: [
      "Developers discussed how teams upgrade systems while serving traffic.",
      "开发者讨论了团队如何在持续服务时升级系统。",
    ],
    seeker: [
      "Ask how traffic moved between versions during a release.",
      "问最近一次发布如何在新旧版本间切流。",
    ],
    recruiter: [
      "Invite the team to describe who can trigger rollback.",
      "请团队解释谁可以决定回滚。",
    ],
    url: "https://www.reddit.com/r/ExperiencedDevs/comments/o17on9",
    year: 2021,
    source: "Reddit · r/ExperiencedDevs",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["software"],
    title: ["Debug one clue at a time", "一次只给一条排错线索"],
    account: [
      "A developer recalled an interviewer revealing results after each proposed diagnostic step.",
      "开发者回忆，面试官会按其提出的排查步骤逐次给出结果。",
    ],
    seeker: [
      "Predict a result before requesting a check.",
      "每次要求检查前先预测结果。",
    ],
    recruiter: [
      "Prepare a clue that contradicts the initial theory and watch for revision.",
      "准备一条与首个假设矛盾的线索，观察是否修正。",
    ],
    url: "https://www.reddit.com/r/ExperiencedDevs/comments/13elx7x/best_interview_question_youve_been_asked/",
    year: 2023,
    source: "Reddit · r/ExperiencedDevs",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["data", "ai"],
    title: ["What business decision changes?", "数据科学改变哪个业务决策？"],
    account: [
      "A data science thread recommends explaining the function’s business purpose.",
      "数据科学求职讨论建议讲清岗位的业务作用。",
    ],
    seeker: [
      "Name the decision owner and what they do with a prediction.",
      "说清决策者是谁，拿到预测后做什么。",
    ],
    recruiter: [
      "Ask how the decision worked before the model.",
      "追问模型上线前怎么做这个决定。",
    ],
    url: "https://www.reddit.com/r/datascience/comments/10m9qtz",
    year: 2023,
    source: "Reddit · r/datascience",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["ai", "data"],
    title: ["Who shipped the model?", "模型上线由谁推进？"],
    account: [
      "An interviewer wanted to assess production delivery across engineering and product teams.",
      "面试官希望评估候选人跨产品和工程团队推动模型上线的能力。",
    ],
    seeker: [
      "Draw a handoff and show the acceptance test you owned.",
      "画一个交接环节，展示自己负责的验收测试。",
    ],
    recruiter: [
      "Ask who responded when production metrics drifted.",
      "追问线上指标漂移后由谁响应。",
    ],
    url: "https://www.reddit.com/r/datascience/comments/dy97k5",
    year: 2019,
    source: "Reddit · r/datascience",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["data"],
    title: ["From data collection to the recipient", "从取数讲到交付对象"],
    account: [
      "A discussion suggests tracing a résumé project through data checks, modelling and delivery.",
      "讨论者建议沿简历项目追问数据校验、建模和交付。",
    ],
    seeker: [
      "Bring one bad record and explain how it changed the output.",
      "用一条异常记录解释输出会怎样改变。",
    ],
    recruiter: [
      "Ask who used the corrected result and how.",
      "追问谁用过修正后的结果，用在哪里。",
    ],
    url: "https://www.reddit.com/r/datascience/comments/xc906w",
    year: 2022,
    source: "Reddit · r/datascience",
    language: "en",
  },
  {
    side: "seeker",
    topics: ["ai", "data"],
    title: ["A self-directed classifier demo", "个人分类项目怎么演示？"],
    account: [
      "An applicant planned to present an independent end-to-end classification project.",
      "应聘者计划展示自己独立完成的端到端分类项目。",
    ],
    seeker: [
      "Show a wrong prediction beside a correct one and compare costs.",
      "并排展示一次错判和一次正确预测，比较代价。",
    ],
    recruiter: [
      "Ask which label would merit a second review.",
      "追问哪类标注值得复核。",
    ],
    url: "https://www.reddit.com/r/DataScienceJobs/comments/1oex6oc/advice_for_a_ds_interview/",
    year: 2025,
    source: "Reddit · r/DataScienceJobs",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["sales", "hr"],
    title: ["From internal hiring to winning a brief", "从甲方招聘到开发客户"],
    account: [
      "An internal recruiter considering an agency identified business development as a gap.",
      "考虑转做猎头的内部招聘人员把客户开发列为短板。",
    ],
    seeker: [
      "Prepare an example of winning a skeptical manager’s trust.",
      "准备一个赢得持疑主管信任的例子。",
    ],
    recruiter: [
      "Role-play an intake call with a client who has no approved vacancy yet.",
      "模拟一次客户还没获批编制的需求访谈。",
    ],
    url: "https://www.reddit.com/r/Recruitment/comments/1qq7rv6/moved_from_inhouse_recruitment_to_running_an/",
    year: 2026,
    source: "Reddit · r/Recruitment",
    language: "en",
  },
  {
    side: "recruiter",
    topics: ["hr", "management"],
    title: ["Who confirmed the pay ceiling?", "薪资上限谁确认过？"],
    account: [
      "A headhunter discussed how client budgets and the incentive to close can affect negotiation.",
      "一位猎头讨论了客户预算和成交动机对谈薪的影响。",
    ],
    seeker: [
      "Ask whether the figure is a confirmed limit or an estimate.",
      "问清这个数字是已确认的上限还是估计。",
    ],
    recruiter: [
      "Separate the client’s approved range from your assessment in the call.",
      "沟通时分开说明客户批准区间和个人判断。",
    ],
    url: "https://www.v2ex.com/t/738583",
    year: 2020,
    source: "V2EX",
    language: "zh",
  },
];
export function readingList(topic: Topic, hiring: boolean) {
  const audience = hiring ? "recruiter" : "seeker";
  const score = (e: Entry) =>
    Number(e.topics.includes(topic)) * 8 +
    Number(e.topics.includes("other")) * 2 +
    Number(e.topics[0] === topic) +
    Number(e.side === audience) * 3;
  return [...communityCases].sort((a, b) => score(b) - score(a));
}
