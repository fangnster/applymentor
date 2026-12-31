import { communityCount } from "./usage";
import { useState } from "react";
import { Feedback, suggested } from "./Feedback";
// Original editorial examples. Keep stable IDs so shared links survive wording changes.
const cases = [
  [
    "remote",
    ["Remote, but can they hire me?", "写着远程，人在国内能签约吗？"],
    [
      "Before we schedule, can you hire someone based in my country? Which entity signs, and what hours must overlap?",
      "安排面试前，能否确认这个岗位允许长期在中国大陆工作？由哪家主体签约，每天需要重叠哪些时段？",
    ],
    [
      "Remote can mean anywhere within one country. Ask for the arrangement in writing before investing in a take-home.",
      "远程可能只限某国境内。先确认签约和时区，再决定是否花时间做笔试。",
    ],
  ],
  [
    "headcount",
    ["Is this opening active?", "这个岗真在招吗？"],
    [
      "Is there an approved opening now, or are you building a future pipeline? What is the next decision date?",
      "这个岗位现在有已批准的名额，还是在储备候选人？下一次推进预计在什么时候？",
    ],
    [
      "A repost or a slow reply proves little. If there is no timeline, keep other options moving.",
      "反复刷新或回复慢都不能单独证明是假岗。没有明确时间表时，继续推进其他机会。",
    ],
  ],
  [
    "rag",
    ["AI engineering or mainly labeling?", "AI 应用岗，进去主要做标注吗？"],
    [
      "What did the team ship last month? In my first month, how would I split time between labeling, retrieval, evaluation and deployment?",
      "团队上个月上线了什么？我入职第一个月，标注、检索、评测和上线各占多少时间？",
    ],
    [
      "Labeling can be part of engineering. Check ownership of an evaluation set and who decides whether a change ships.",
      "标注也可能是工程工作的一部分。追问谁负责评测集、谁决定改动能否上线。",
    ],
  ],
  [
    "gpu",
    ["Model systems or API integration?", "推理优化岗，能接触底层吗？"],
    [
      "Which performance metric would I own? Could I profile kernels and change batching, or would I mainly integrate a hosted API?",
      "我负责哪项性能指标？能用性能分析工具看算子、调整批处理，还是主要接入托管 API？",
    ],
    [
      "Both roles can matter. Ask about hardware access, latency targets and the last bottleneck the team fixed.",
      "两类岗位都有价值。问清硬件权限、延迟目标和团队上次解决的瓶颈。",
    ],
  ],
  [
    "data",
    ["Analytics or recurring reports?", "数据分析岗，能参与业务决策吗？"],
    [
      "Could you describe a recent decision changed by analysis? Who defined the metric and checked whether the change worked?",
      "能举一个最近因为分析结果而改变业务决策的例子吗？谁定义指标，谁验证改动效果？",
    ],
    [
      "Recurring reports can support decisions. Ask how requests are prioritized and how much time goes to investigation.",
      "固定报表也能支持决策。再问临时需求怎样排优先级、能留多少时间做专题分析。",
    ],
  ],
  [
    "exercise",
    ["Is this take-home too large?", "笔试像在免费做项目，怎么问？"],
    [
      "Can we agree on a time limit, use fictional data and review a small prototype together? Will the submission be used outside evaluation?",
      "能否约定时长，用虚构数据做一个最小原型，再一起评审？提交内容是否仅用于招聘评估？",
    ],
    [
      "A large task alone does not prove abuse. Clarify reuse, ownership and compensation before producing anything deployable.",
      "题目大不能直接证明恶意。交付可上线成果前，先确认用途、归属和报酬。",
    ],
  ],
  [
    "repo",
    ["Asked to run unfamiliar interview code?", "面试要求运行陌生仓库怎么办？"],
    [
      "Could we review the code together first, or use a supervised environment with fictional credentials?",
      "能否先一起走读代码，或改用不含真实凭据的受控环境？",
    ],
    [
      "Verify the recruiter independently. Avoid running unknown code on a machine with credentials. Never provide a wallet phrase or real key.",
      "独立核实招聘人。不要在有登录会话或密钥的设备运行未知代码。不要提供助记词或真实密钥。",
    ],
  ],
] as const;
export function JobCheck({ t, j, saveTask, demo }) {
  const initial = suggested(j),
    [selected, choose] = useState("");
  const item = cases.find((c) => c[0] === (selected || initial)) || cases[0],
    i = t(0, 1);
  return (
    <details className="job-check field-note">
      <summary>
        {t("What to verify for this job", "这个岗位，下一步核实什么")} ·{" "}
        {item[1][i]}
      </summary>
      <small>
        {t(
          "Suggested locally from this posting. Change the question if it does not fit. Community reports concern the question across employers.",
          "根据本机岗位信息建议，可自行换题。社区反馈按问题汇总，涵盖不同雇主。",
        )}
      </small>
      <label>
        {t("Question to check", "选择核实问题")}
        <select value={item[0]} onChange={(e) => choose(e.target.value)}>
          {cases.map((c) => (
            <option key={c[0]} value={c[0]}>
              {c[1][i]}
            </option>
          ))}
        </select>
      </label>
      <p>
        <strong>{item[2][i]}</strong>
      </p>
      <p>{item[3][i]}</p>
      <Feedback
        key={item[0]}
        t={t}
        scenario={item[0]}
        demo={demo}
        saveTask={(text) => saveTask(item[2][i] + " " + text)}
      />
    </details>
  );
}
export function Checks({
  t,
  useTip,
  canSave,
  demo = false,
  recommended = "remote",
  recruiter = false,
}) {
  const [id, set] = useState(() =>
    new URLSearchParams(location.search).get("check"),
  );
  const [status, S] = useState("");
  const item =
    cases.find((c) => c[0] === id) ||
    cases.find((c) => c[0] === recommended) ||
    cases[0];
  const lang = t("en", "zh"),
    i = lang === "zh" ? 1 : 0;
  // Never derive the shared URL from location.href or any workspace field.
  const link =
    "https://github.com/fangnster/applymentor/blob/main/docs/" +
    t("feedback.md", "feedback.zh-CN.md") +
    "#question-" +
    item[0];
  const message = item[2][i] + "\n" + link;
  return (
    <article className="starter-check">
      <small>
        {t(
          "Editor’s questions · fictional situations · no sign-in",
          "编辑整理 · 虚构情境 · 无需登录",
        )}
      </small>
      <h3>
        {t(
          recruiter
            ? "What might a candidate ask?"
            : "What should I ask before investing more time?",
          recruiter ? "候选人可能会这样问" : "继续花时间之前，先问这一句",
        )}
      </h3>
      <label>
        {t("Choose a situation", "选一个困惑")}
        <select
          value={item[0]}
          onChange={(e) => {
            set(e.target.value);
            S("");
          }}
        >
          {cases.map((c) => (
            <option key={c[0]} value={c[0]}>
              {c[1][i]}
            </option>
          ))}
        </select>
      </label>
      {item[0] !== recommended && !canSave && (
        <button
          type="button"
          onClick={() => {
            set(null);
            S("");
          }}
        >
          {t("Use suggested situation", "切回推荐情境")}
        </button>
      )}
      <p>
        <strong>{item[2][i]}</strong>
      </p>
      <p>{item[3][i]}</p>
      {canSave && (
        <button onClick={() => useTip(item[2][i])}>
          {t("Adapt for my practice plan", "改成我的练习任务")}
        </button>
      )}
      <small>
        {t(
          "Results group personal experiences by question across roles and employers.",
          "反馈按问题跨岗位、跨公司汇总，仅限亲身经历。",
        )}
      </small>
      <Feedback
        t={t}
        scenario={item[0]}
        demo={demo}
        onReported={
          !canSave && !demo
            ? () => communityCount(recruiter, "forum_feedback")
            : undefined
        }
        saveTask={
          canSave ? (text) => useTip(item[2][i] + " " + text) : undefined
        }
        draftOnly={canSave}
      />
      <details>
        <summary>
          {t("Share just the question with a friend", "只把这道问题分享给朋友")}
        </summary>
        <p>
          {t(
            "Copy this question and its Community guide link. Nothing is posted or counted. Recipients can see the topic and the identity you use to send it.",
            "只复制这道问题和社区版指南链接。不会发布、计数或附带笔记。收到的人能看到话题和你发送时使用的身份。",
          )}
        </p>
        <textarea
          readOnly
          rows={5}
          aria-label={t("Share preview", "分享预览")}
          value={message}
          onFocus={(e) => e.target.select()}
        />
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(message);
              if (!canSave && !demo)
                communityCount(recruiter, "forum_question");
              S(t("Copied", "已复制"));
            } catch {
              S(
                t(
                  "Select the text above and copy manually.",
                  "请选中上方文字手动复制。",
                ),
              );
            }
          }}
        >
          {t("Copy question and link", "复制问题和链接")}
        </button>
        <span role="status">{status}</span>
      </details>
    </article>
  );
}
