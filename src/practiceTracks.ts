import type { T, Listing, Saved } from "./webJobs";

import { suggested, type Topic } from "./roleFocus";
export {
  topicNames,
  groups,
  detectTopic,
  suggested,
  type Topic,
} from "./roleFocus";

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
