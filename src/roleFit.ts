// Match a duty to one piece of work, never to a bag of terms from unrelated jobs.
type T = (en: string, zh: string) => string;
type Rule = {
  name: [string, string];
  request: RegExp;
  evidence: RegExp[];
  exclude?: RegExp;
  adjacent?: RegExp;
  // A specialised duty can change the recommendation even with a strong general match.
  specialist?: boolean;
};

const credit =
  /信用债|信用评[级估]|信贷|授信|交易对手|信用分析|credit (?:research|analys|risk|rating)|counterpart(?:y|ies)/i;
const analyse =
  /[评評][估级級]|分析|研究|覆盖|跟踪|尽调|盡調|assess|analy[sz]|cover(?:ed|age|ing)|research|monitor|evaluat|rat(?:ed|ing)|reviewed|wrote/i;
const fixed =
  /固定收益|固收|信用[债債]|[债債]券|美元债|外币债|高收益债|fixed[- ]income|\bbonds?\b|(?:corporate|offshore) credit research/i;
const highYield =
  /高收益[债債]|困境[债債]|high[- ]yield|(?:dis)?stressed debt|\bHY (?:bonds?|credit)\b/i;
const counterparty = /交易[对對]手|counterpart(?:y|ies)/i;
const loans =
  /[贷貸]款|授信|[贷貸]前|信[贷貸]|lend(?:er|ing)|\bloans?\b|credit (?:proposals?|facilities|applications?)/i;
const data =
  /数据分析|數據分析|数据看板|数据仓库|data analy|dashboard|\bSQL\b/i;
const rules: Rule[] = [
  {
    name: ["Delegated lending decisions", "授权范围内独立批贷"],
    request:
      /approve (?:the )?(?:loan applications?|credit proposals?|credit applications?|loans?)|approval of credit applications within delegated|独立(?:审批|批核|批贷).{0,12}(?:贷款|授信|信贷)|独立批贷|(?:授权|授權).{0,12}(?:批贷|审批贷款|審批貸款|授信审批)/i,
    evidence: [
      /(?:独立批贷|批贷权|授权批贷)|贷款|貸款|授信|信贷|lend(?:er|ing)|\bloans?\b|credit (?:approval|proposals?|facilities|applications?)/i,
      /独立(?:审批|批核|批贷)|拥有.{0,8}审批权|授权.{0,10}(?:审批|批核)|批贷权|delegated (?:credit |loan )?approval authority|independently approved|approved .{0,28}independently|approved .{0,30}within .{0,15}authority/i,
    ],
    exclude: /协助|支持|提交|建议|support|recommend|assist|submitted/i,
    adjacent: /审批支持|信贷评审|授信报告|approval support|credit proposals?/i,
    specialist: true,
  },
  {
    name: [
      "Asian high-yield or stressed debt research",
      "亚洲高收益债或困境债研究",
    ],
    request:
      /asian?[- ](?:corporate )?high[- ]yield|asian? HY\b|亚洲(?:高收益|困境)债|亞洲(?:高收益|困境)債/i,
    evidence: [
      highYield,
      /[亚亞][洲太](?:市场|市場|企业|企業|美元|离岸|的){0,3}(?:高收益|困境)|asian?[- ](?:(?:corporate|usd) )?(?:high[- ]yield|hy\b|(?:dis)?stressed debt)/i,
      analyse,
    ],
    adjacent: highYield,
    specialist: true,
  },
  {
    name: ["Bond trade execution", "实际执行债券交易"],
    request:
      /(?:fixed income|bond) trading and execution|execute (?:and book )?(?:cash )?bonds?|trade execution|债券交易执行|执行债券交易|债券下单/i,
    evidence: [
      fixed,
      /(?:executed|booked|traded) .{0,28}(?:bonds?|fixed[- ]income|trades?)|placed orders|下单|执行交易|执行.{0,8}债券交易|担任债券交易员/i,
    ],
    exclude: /模拟|协助|支持|backtest|simulat|support|assist/i,
    adjacent: fixed,
    specialist: true,
  },
  {
    name: ["Offshore or foreign currency credit", "离岸或外币债研究"],
    request:
      /offshore (?:credit|fixed[- ]income)|(?:USD|SGD).{0,14}(?:credit|issuer|bond)|离岸(?:信用|债)|境外固定收益|美元债|外币债/i,
    evidence: [
      /离岸|離岸|境外|美元债|外币债|offshore|\b(?:USD|SGD)\b/i,
      fixed,
      analyse,
    ],
    adjacent: fixed,
    specialist: true,
  },
  {
    name: ["Commercial loan underwriting", "企业贷款授信分析"],
    request:
      /corporate banking (?:credit|group)|corporate (?:or institutional )?banking credits?|credit proposals?|commercial (?:credit|underwriting|lending)|lending products|corporate (?:loan|lending)|(?:企业|企业银行|公司银行|中小企业)(?:贷款|授信|信贷)/i,
    evidence: [
      loans,
      /企业|公司|商业银行|中小企|公司银行|\bSME\b|corporate|commercial/i,
      analyse,
    ],
    adjacent: credit,
  },
  {
    name: ["Loan structuring & documentation", "贷款结构与条款审查"],
    request:
      /syndicated (?:loans?|facilities)|loan structuring|review loan documentation|loan documentation|structured lending|facility structuring|银团贷款|贷款合同审查/i,
    evidence: [
      /银团贷款|贷款结构|贷款合同|syndicated (?:loans?|facilities)|loan documentation|loan structur/i,
      /审查|设计|参与|谈判|审核|reviewed|structured|negotiated|prepared/i,
    ],
    adjacent: loans,
    specialist: true,
  },
  {
    name: [
      "Client screening and beneficial ownership",
      "客户身份、受益人及制裁筛查",
    ],
    request:
      /beneficial ownership|sanctions.{0,25}screening|受益人识别|制裁筛查/i,
    evidence: [
      /制裁筛查|受益人识别|受益所有人|sanctions screening|beneficial ownership/i,
      /核查|负责|识别|审核|verified|reviewed|performed|conducted/i,
    ],
    adjacent: /尽调|尽职调查|\bKYC\b|due diligence/i,
    specialist: true,
  },
  {
    name: ["Derivatives & OTC credit risk", "衍生品或场外交易信用风险"],
    request:
      /OTC (?:derivatives|transactions?)|ISDA|financial market derivative|衍生品信用风险|场外衍生|场外交易/i,
    evidence: [
      /衍生品|场外交易|衍生工具|\bOTC\b|derivatives|ISDA/i,
      /风险|授信|敞口|评级|risk|limits?|exposure|assess/i,
    ],
    adjacent: counterparty,
    specialist: true,
  },
  {
    name: ["Trade receivables monitoring", "贸易应收款跟踪与催收"],
    request:
      /receivables collection|monitor overdue accounts|应收[款账].{0,8}催收/i,
    evidence: [
      /receivables|overdue accounts|应收账款|应收款/i,
      /monitor|recover|collect|催收|回收|跟踪/i,
    ],
    adjacent: counterparty,
    specialist: true,
  },
  {
    name: ["Financial institution credit", "金融机构信用评估"],
    request:
      /credit assessment on financial institutions|FI credit risk|institutional credit|金融机构信用评估|金融机构授信/i,
    evidence: [
      /金融企业|金融机构|银行评级|非银金融|financial institutions?|\bFI credit/i,
      /初审|授信|信用分析|信用评估|评级报告|credit review|credit analys|assess|rated/i,
    ],
    adjacent: credit,
  },
  {
    name: ["Counterparty credit assessment", "交易对手信用评估"],
    request: /counterpart(?:y|ies)|交易[对對]手/i,
    evidence: [counterparty, analyse],
    adjacent: credit,
  },
  {
    name: ["Internal credit rating models", "内部评级体系与评分卡"],
    request:
      /rating (?:model|system|scorecard)|internal (?:rating|credit) model|评级体系|评分卡|評級模型/i,
    evidence: [
      /评级体系|评分卡|评级方法|评级标准|打分卡|rating (?:model|system|methodolog)|scorecard/i,
      /建立|建[设設]|开发|维护|设计|制定|参与|built|developed|designed|maintained|validated/i,
    ],
    adjacent: credit,
  },
  {
    name: ["Credit markets and spread research", "信用市场与利差研究"],
    request:
      /credit market research|credit market trends|credit spreads|宏观研究|信用利差|评级表现/i,
    evidence: [
      /信用利差|评级表现|隐含评级|credit spreads|ratings? performance/i,
      analyse,
    ],
    adjacent: fixed,
  },
  {
    name: ["Fixed income credit research", "固收与发行人信用研究"],
    request:
      /fixed[- ]income (?:invest|research|asset)|corporate (?:bond issuers|credit research)|credit research (?:analyst|coverage)|credit bonds|固收信用研究|信用债|固定收益研究|债券发行人研究/i,
    evidence: [fixed, analyse],
    adjacent: credit,
  },
  {
    name: ["Independent investment calls", "独立提出投资建议"],
    request:
      /independent.{0,45}(?:investment recommendations|investment views)|buy\/hold\/sell|独立.{0,8}投资建议/i,
    evidence: [
      /投资建议|investment recommendations|buy\/hold\/sell/i,
      /独立|主导|independently|originated/i,
    ],
    adjacent: /投资建议|investment recommendations/i,
    specialist: true,
  },
  {
    name: ["Experiment design", "实验设计与效果评估"],
    request: /A\/B test|design experiments|实验设计|设计.{0,8}实验/i,
    evidence: [
      /A\/B|实验|experiment/i,
      /设计|评估|实施|designed|evaluated|conducted/i,
    ],
    adjacent: data,
  },
  {
    name: ["Data pipelines", "数据管道开发"],
    request: /\bETL\b|data pipelines?|数仓开发|数据管道/i,
    evidence: [
      /\bETL\b|data pipelines?|数据管道|数仓|数据仓库/i,
      /搭建|开发|维护|构建|built|developed|maintained/i,
    ],
    adjacent: data,
  },
  {
    name: ["Dashboard development", "看板开发"],
    request: /dashboards?|数据看板|仪表盘/i,
    evidence: [
      /dashboard|看板|仪表盘/i,
      /搭建|开发|维护|构建|制作|built|developed|maintained/i,
    ],
    adjacent: data,
  },
];

export const unproven =
  /[没未](?:有过|研究|分析|执行|覆盖|独立|负责|审批|接触|参与|用过|使用)|未独立|并未|并不|假如|假设|如果|将来|想要|不曾|未实际|没[有做]|从没|不会|不熟悉|未曾|从未|未做|未参与|无相关|暂无|未接触|尚未|無經驗|無相關|拟将|计划|拟开展|打算|准备学习|未负责|不涉及|无.{0,10}经验|no (?:prior |direct )?experience|did not|have not|haven't|didn't|would like to|hypothetical|planning to|not allowed to|not familiar|not used|unfamiliar|never |not (?:yet |independently|involved|experienced|responsible)|without (?:any )?experience|intend to|plan to/i;
const preferred =
  /preferred|desirable|advantage|a plus|bonus competencies|nice to have|优先|加分|更佳/i;
const waived =
  /not (?:required|necessary)|\bno .{0,35}required|无需|不要求|不限经验/i;
const mandatory =
  /\b(?:must|required|mandatory|minimum|at least|hands.on experience)\b|必须|至少|要求具备/i;
function optional(s: string) {
  return preferred.test(s) && !mandatory.test(s);
}

export function reviewDuties(description: string, lines: string[], t: T) {
  return createReviewer(lines, t)(description);
}

export function createReviewer(lines: string[], t: T) {
  const work = lines
    .flatMap((l) => l.split(/[。；;]|\.\s+/).map((s) => s.trim()))
    .filter(
      (s) =>
        !unproven.test(s) &&
        !/^(?:技能|关键词|熟悉|了解|skills?|keywords?|familiar with)[:：\s]/i.test(
          s,
        ),
    );
  // Lists of topics and role titles have no evidence of an action.
  const actions = work.filter((s) =>
    /负责|負責|独立|獨立|完成|跟踪|跟蹤|覆盖|覆蓋|参与|參與|从事|积累|开展|建立|建[设設]|搭建|开发|维护|主导|构建|设计|评估|审查|初审|管理|监控|撰写|制作|实施|审核|执行|下单|催收|识别|授[权權]|批贷权|担任|主持|分析了|(?:做|研究|分析|跟进|操作)过|研究[亚亞]洲|独立分析|^研究.+[债債]|^分析.+[债債]|^评级|\b(?:led|assessed|researched|analy[sz]ed|rated|monitored|covered|reviewed|performed|managed|developed|executed|traded|booked|approved|negotiated|prepared|tracked|designed|conducted|evaluated|maintained|originated|verified|validated|placed|structured|built|ran|wrote|responsible for|manage|monitor|analy[sz]e|cover|assess|review|evaluate|perform|maintain|develop|conduct|design|execute|approval authority)\b/i.test(
      s,
    ),
  );
  const proofs = rules.map((rule) => {
    const quote = actions.find(
      (s) => rule.evidence.every((re) => re.test(s)) && !rule.exclude?.test(s),
    );
    const adjacent = rule.adjacent;
    const near = !quote && adjacent && work.find((s) => adjacent.test(s));
    return { rule, quote, near };
  });
  return (description: string) => {
    const clauses = description
      .split(/[。\n；;•]|\.\s+/)
      .map((s) =>
        s
          .replace(/^[#*\s\\-]+/, "")
          .replace(/\*\*/g, "")
          .trim(),
      )
      .filter((s) => s && !waived.test(s));
    const items = proofs.flatMap(({ rule, quote, near }) => {
      const relevant = clauses.filter((s) => rule.request.test(s));
      if (!relevant.length) return [];
      const required =
        relevant.find((s) => mandatory.test(s)) ??
        relevant.find((s) => !optional(s) && s.length > 45) ??
        relevant.find((s) => !optional(s));
      return [
        {
          name: t(...rule.name),
          requirement: required || relevant[0],
          optional: !required,
          specialist: rule.specialist,
          status: quote ? "direct" : near ? "related" : "missing",
          quote: quote || near || "",
        },
      ];
    });
    // Show unresolved specialisms before generic overlaps. Preferences never gate fit.
    const order = (i: (typeof items)[number]) =>
      i.optional ? 3 : i.status === "direct" ? 2 : i.specialist ? 0 : 1;
    items.sort((a, b) => order(a) - order(b));
    const core = items.filter((i) => !i.optional);
    const direct = core.filter((i) => i.status === "direct");
    const level = !core.length
      ? "unknown"
      : !direct.length
        ? "weak"
        : direct.length === core.length
          ? "aligned"
          : "check";
    return { items, level };
  };
}
