import React, { useState } from "react";
import { jobRisks, trackMatch } from "./signals";
const outcomes = {
  clear: [
    "I got a clear answer",
    "问清了",
    "Record the terms and next date. Confirm anything that could change your decision in writing.",
    "记下条件和下一步日期。会影响决定的承诺请书面确认。",
  ],
  unclear: [
    "Still unclear",
    "还是没说清",
    "Ask for one concrete example and a date. Keep other applications moving until you have an answer.",
    "追问一个具体例子和答复日期。在得到明确答复前继续推进其他机会。",
  ],
  changed: [
    "Terms or duties changed",
    "条件或职责变了",
    "Compare the original terms with the new ones. Ask the hiring manager to confirm the change before investing more time.",
    "对照原来的约定，列出变化。请用人负责人确认后再决定是否继续投入。",
  ],
  unsafe: [
    "The request felt unsafe",
    "遇到可疑要求",
    "Pause contact. Verify through independently obtained official channels. Do not send money, credentials or private files.",
    "先暂停联系，通过独立查找的官方渠道核实。不要转账、交密钥或提供私人文件。",
  ],
  mixed: [
    "Mixed or limited responses",
    "反馈分散或证据有限",
    "Use the question as a starting point. Check the actual terms directly.",
    "先用这个问题了解情况，再直接核实实际条件。",
  ],
};
export function suggested(j) {
  const text = [j.title, j.jd, j.location].join(" ");
  if (jobRisks(j).length || /take.home repo|面试仓库/i.test(text))
    return "repo";
  if (/take.home|assignment|试做|笔试作业/i.test(text)) return "exercise";
  if (trackMatch("core", j)) return "gpu";
  if (trackMatch("apps", j)) return "rag";
  if (trackMatch("data", j)) return "data";
  return /remote|远程/i.test(text) ? "remote" : "headcount";
}
function endpoint(value: string) {
  try {
    const u = new URL(value);
    if (
      u.origin !== value.replace(/\/$/, "") ||
      !(
        u.protocol === "https:" ||
        /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(u.origin)
      )
    )
      return "";
    return u.origin;
  } catch {
    return "";
  }
}
const follow = {
  remote: [
    "Get the permitted country, contracting entity and overlap hours in writing.",
    "书面核对可常驻国家、签约主体和重叠工时。",
  ],
  headcount: [
    "Ask for the next decision date before committing to another round.",
    "安排下一轮前，先问清下一次决定的日期。",
  ],
  rag: [
    "Request one example of a production change this role would own.",
    "请对方举一个这个岗位需要独立负责的上线任务。",
  ],
  gpu: [
    "Confirm access to hardware and the specific performance target.",
    "确认能否接触硬件，以及具体的性能目标。",
  ],
  data: [
    "Ask who owns metric definitions and acts on the analysis.",
    "追问谁定义指标、谁根据分析结果做决定。",
  ],
  exercise: [
    "Agree on a time cap and reuse terms before sending work.",
    "提交作品前约定时长上限和成果用途。",
  ],
  repo: [
    "Ask for a code walkthrough before running anything.",
    "运行任何代码前先要求一起走读。",
  ],
};
function serviceOrigin() {
  try {
    return endpoint(sessionStorage.getItem("feedbackHost") || "") || configured;
  } catch {
    return "";
  }
}
const workerOrigin = "https://applymentor-feedback.applymentor.workers.dev";
const pagesOrigin = "https://applymentor-web.pages.dev";
const official = [pagesOrigin, "https://fangnster.github.io"].includes(location.origin);
const configured = endpoint(
  import.meta.env.VITE_FEEDBACK_URL ?? (official ? pagesOrigin : workerOrigin),
);
const valid = (s: string) => /^[a-f0-9]{64}$/.test(s);
const key = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
// Reuse concurrent reads, and cache only empty published weeks. A group
// suppressed after withdrawal must never be redisplayed from a client cache.
let summary: {base:string; week:number; until:number; data:Promise<any>} | undefined;
function request(base, path, body = null) {
  if (path !== "summary") {
    summary = undefined;
    return transfer(base,path,body);
  }
  const week = Math.floor((Date.now()+259200000)/604800000);
  if (summary && summary.base === base && summary.week === week && summary.until > Date.now())
    return summary.data;
  const data = transfer(base,path);
  summary = {base,week,until:Date.now()+5000,data};
  data.then(result => {
    if (summary?.data !== data) return;
    if (result?.week === week && result.policy === "checks-v1" &&
        Array.isArray(result.groups) && !result.groups.length)
      summary.until = Date.now()+60000;
    else summary = undefined;
  }, () => {
    if (summary?.data === data) summary = undefined;
  });
  return data;
}
async function transfer(base, path, body = null) {
  const r = await fetch(base + "/v1/" + path, {
    method: body ? "POST" : "GET",
    ...(body
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(path === "summary" ? 4000 : 12000),
  });
  if (!r.ok) throw Error(String(r.status));
  return r.json();
}
export function Feedback({
  t,
  scenario,
  saveTask,
  onReported,
  draftOnly = false,
  demo = false,
}: any) {
  const [base, B] = useState(serviceOrigin),
    [host, H] = useState(base);
  return (
    <details className="feedback">
      <summary>
        {t(
          "Did this question help? Get a next step or check community results",
          "问完怎么样？看下一步建议和社区反馈",
        )}
      </summary>
      <p>
        {t(
          "Try a response privately. Nothing leaves this page until you request a summary, submit or withdraw.",
          "先在本页选结果看建议。只有主动查看汇总、提交或撤回时才会联系反馈服务。",
        )}
      </p>
      {!base && (
        <p>
          {t(
            "No shared service is connected in this build. Local advice works. No response will be collected.",
            "此版本尚未连接共享后台。本机建议可用，不会收集反馈。",
          )}
        </p>
      )}
      <details>
        <summary>{t("Feedback service and privacy", "反馈服务与隐私")}</summary>
        <p>
          {t(
            "Only use an operator you trust. Hosts can see connection metadata such as IP and timing. Check their policy before sending. This setting lasts for this tab.",
            "只连接可信运营方。服务商能看到 IP、时间等连接信息，请先核实其政策。设置仅对当前标签页有效。",
          )}
        </p>
        <label>
          {t("Service origin", "服务地址")}
          <input
            type="url"
            value={host}
            onChange={(e) => H(e.target.value)}
            placeholder="https://…"
          />
        </label>
        <button
          disabled={!endpoint(host.trim())}
          onClick={() => {
            const b = endpoint(host.trim());
            sessionStorage.setItem("feedbackHost", b);
            B(b);
          }}
        >
          {t("Use this service", "使用此服务")}
        </button>
        <button
          onClick={() => {
            sessionStorage.removeItem("feedbackHost");
            B(configured);
            H(configured);
          }}
        >
          {t("Reset service", "恢复默认设置")}
        </button>
      </details>
      <p>
        <a
          target="_blank"
          rel="noreferrer"
          href={
            "https://github.com/fangnster/applymentor/blob/main/docs/" +
            t("feedback.md", "feedback.zh-CN.md")
          }
        >
          {t(
            "What is sent, retention and withdrawal",
            "发送内容、保存期限和撤回规则",
          )}
        </a>
      </p>
      <Survey
        key={base + scenario}
        {...{ base, t, scenario, saveTask, draftOnly, demo, onReported }}
      />
    </details>
  );
}
function Survey({ base, t, scenario, saveTask, draftOnly, demo, onReported }) {
  const [choice, C] = useState(""),
    [receipt, R] = useState(""),
    [withdraw, W] = useState(""),
    [ok, O] = useState(false),
    [saved, S] = useState(false),
    [busy, Q] = useState(false),
    [msg, M] = useState(""),
    [sent, D] = useState(false),
    [group, G] = useState<any>(undefined),
    [task, T] = useState("");
  const label = (k) => t(outcomes[k][0], outcomes[k][1]),
    advice = (k) =>
      t(outcomes[k][2], outcomes[k][3]) +
      (k === "unsafe" ? "" : " " + t(follow[scenario][0], follow[scenario][1]));
  const add = (k) =>
    saveTask && (
      <button
        disabled={task === advice(k)}
        onClick={() => {
          saveTask(advice(k));
          if (!draftOnly) T(advice(k));
        }}
      >
        {task === advice(k)
          ? t("Saved", "已保存")
          : draftOnly
            ? t("Edit in my practice plan", "在练习计划中编辑")
            : t("Save next step to my tasks", "把建议加入任务")}
      </button>
    );
  async function run(kind) {
    Q(true);
    M("");
    try {
      if (kind === "summary") {
        G(undefined);
        const data = await request(base, kind);
        const week = Math.floor((Date.now() + 259200000) / 604800000);
        if (
          data.policy !== "checks-v1" ||
          data.week !== week ||
          !Array.isArray(data.groups)
        )
          throw Error();
        const row = data.groups.find((x) => x.scenario === scenario);
        if (
          row &&
          (!Object.hasOwn(outcomes, row.signal) ||
            !["10–29", "30–99", "100+"].includes(row.volume))
        )
          throw Error();
        G(row || null);
      } else if (kind === "report") {
        const result = await request(base, kind, {
          scenario,
          outcome: choice,
          consent: "checks-v1",
          receipt,
        });
        if (result.accepted !== true) throw Error();
        onReported?.();
        D(true);
        M(
          t(
            "Received. Keep your withdrawal code privately.",
            "已收到，请私下保管撤回码。",
          ),
        );
      } else {
        const result = await request(base, kind, { receipt: withdraw.trim() });
        if (!result.removed) throw Error();
        if (withdraw.trim() === receipt) {
          R("");
          D(false);
          C("");
          O(false);
          S(false);
        }
        W("");
        G(undefined);
        M(
          t(
            "Withdrawal processed. Any matching active record was removed. An unknown or expired code gives the same response.",
            "已处理。匹配的有效记录已删除。无效或已过期的码也返回相同提示。",
          ),
        );
      }
    } catch {
      M(
        kind === "report"
          ? t(
              "Delivery uncertain. Keep the code. Retry with this same code or withdraw it.",
              "未确认送达。请保留撤回码，用同一码重试或撤回。",
            )
          : t(
              "Request failed. Check the service and retry. Local advice still works.",
              "请求失败，请核对服务后重试。本机建议仍可用。",
            ),
      );
    } finally {
      Q(false);
    }
  }
  return (
    <div>
      <label>
        {t("What happened when you asked?", "问过之后，结果怎样？")}
        <select
          value={choice}
          disabled={!!receipt || busy}
          onChange={(e) => {
            C(e.target.value);
            M("");
          }}
        >
          <option value="">{t("Not tried yet", "还没试过")}</option>
          {["clear", "unclear", "changed", "unsafe"].map((k) => (
            <option key={k} value={k}>
              {label(k)}
            </option>
          ))}
        </select>
      </label>
      {choice && (
        <>
          <p>{advice(choice)}</p>
          {add(choice)}
        </>
      )}
      {base && (
        <>
          <p>
            {t("Service", "当前服务")} · <bdi>{base}</bdi>
          </p>
          <button disabled={busy} onClick={() => run("summary")}>
            {t(
              "Load all topic summaries and match here",
              "读取全部话题汇总，在本机匹配",
            )}
          </button>
          <small>
            {t(
              "Previous 12 complete UTC weeks. Groups require 10 reports. A specific signal needs at least 10 and half the reports. Counts are responses, possibly repeated. They cannot establish employer quality, safety or odds. Rankings stay unchanged.",
              "最近 12 个完整 UTC 周。至少 10 条才展示，单项至少 10 条且占一半以上才提示该项。按提交计，可能重复。不能据此判断企业、安全性或录用概率，不改变排序。",
            )}
          </small>
          {group === null && (
            <p>
              {t(
                "No publishable group for this question yet.",
                "这道问题暂无可展示的汇总。",
              )}
            </p>
          )}
          {group && (
            <div>
              <strong>
                {group.volume} {t("reports", "条反馈")} · {label(group.signal)}
              </strong>
              <p>{advice(group.signal)}</p>
              {add(group.signal)}
            </div>
          )}
          {demo ? (
            <p>
              {t(
                "Practice only. Report real experiences from Experiences & feedback.",
                "演示只供练习。真实经历请到「经验与反馈」分享。",
              )}
            </p>
          ) : (
            choice && (
              <fieldset disabled={busy}>
                <legend>
                  {t(
                    "Optional contribution without a GitHub account",
                    "自愿贡献，无需 GitHub 账号",
                  )}
                </legend>
                <p>
                  {t(
                    "Only report a first-hand result. Preview of the categories sent",
                    "只提交亲身结果。将发送的分类",
                  )}{" "}
                  · {label(choice)} ({scenario} · {choice} · checks-v1)
                </p>
                <p>
                  {t(
                    "Also sends a random withdrawal code. The reference service stores its hash, UTC week and those categories for up to 13 weeks plus daily cleanup. Free D1 recovery copies may persist another seven days. No name, employer, job text or email is sent. Network metadata may identify you. Public summaries may be copied. No permission for training or selling individual reports.",
                    "另发送随机撤回码。参考服务仅存其摘要、UTC 周次及上述分类，保留至多 13 周后按日清理。免费 D1 恢复副本可能再保留 7 天。不发送姓名、公司、职位原文或邮件。网络信息可能关联身份，公开汇总可被复制。授权不含模型训练或出售单条反馈。",
                  )}
                </p>
                {!receipt ? (
                  <button onClick={() => R(key())}>
                    {t("Prepare withdrawal code locally", "在本机生成撤回码")}
                  </button>
                ) : (
                  <>
                    <label>
                      {t(
                        "Private withdrawal code · save before leaving",
                        "私人撤回码 · 离开前请保存",
                      )}
                      <input
                        readOnly
                        value={receipt}
                        onFocus={(e) => e.target.select()}
                      />
                    </label>
                    <a download="ApplyMentor-withdrawal.txt" referrerPolicy="no-referrer"
                      href={"data:text/plain;charset=utf-8," + encodeURIComponent(
                        [t("Keep private · Anyone with this code can withdraw the response.","请妥善保管，持码者可以撤回这条反馈。"),
                        t("Open Experiences & feedback → Withdraw an earlier response. Check the service address and paste the code.","打开经验与反馈，展开反馈区，选择撤回以前的反馈。核对服务地址并粘贴撤回码。"),
                        base, receipt].join("\n")
                      )}>
                      {t("Save code and service address privately (.txt)", "保存撤回码和服务地址到本机（.txt）")}
                    </a>
                    <label>
                      <input
                        type="checkbox"
                        checked={saved}
                        onChange={(e) => S(e.target.checked)}
                      />
                      {t(
                        "I saved the service address and code. Anyone with it can withdraw. This page will forget it.",
                        "我已保存服务地址和撤回码。持码者可撤回，离开本页后不会保留。",
                      )}
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={ok}
                        onChange={(e) => O(e.target.checked)}
                      />
                      {t(
                        "I agree to storage for grouped public results and improving these checks.",
                        "我同意按上述方式保存，用于公开分组汇总和改进核实建议。",
                      )}
                    </label>
                    <button
                      disabled={sent || !ok || !saved}
                      onClick={() => run("report")}
                    >
                      {t("Submit this result", "提交这条反馈")}
                    </button>
                    <button
                      onClick={() => {
                        R("");
                        D(false);
                        M("");
                        S(false);
                        O(false);
                      }}
                    >
                      {t(
                        "Discard code here (does not withdraw)",
                        "清除本页撤回码（不会撤回）",
                      )}
                    </button>
                  </>
                )}
              </fieldset>
            )
          )}
          <details>
            <summary>
              {t("Withdraw an earlier response", "撤回以前的反馈")}
            </summary>
            <label>
              {t("Withdrawal code", "撤回码")}
              <input
                autoComplete="off"
                type="password"
                value={withdraw}
                onChange={(e) => W(e.target.value)}
              />
            </label>
            <button
              disabled={busy || !valid(withdraw.trim())}
              onClick={() => run("withdraw")}
            >
              {t("Withdraw from this service", "从该服务撤回")}
            </button>
            <small>
              {t(
                "Use the original service. Cached copies and previously exported results may remain.",
                "请使用原服务。已缓存或导出的副本可能保留。",
              )}
            </small>
          </details>
          <p role="status">{msg}</p>
          {sent && (
            <p>
              {t(
                "Your code remains above until you leave. Use it under Withdraw an earlier response.",
                "离开前仍可查看上方撤回码。可在「撤回以前的反馈」使用。",
              )}
            </p>
          )}
        </>
      )}
    </div>
  );
}

const trialChoices = {
  found: ["I found someone worth contacting", "找到了值得联系的人"],
  insufficient: ["I need more evidence", "依据还不够"],
  stuck: ["I got stuck", "没走通"],
} as const;
type Choice = keyof typeof trialChoices;
type Trial = { receipt: string; outcome: Choice; sent: boolean };

// The receipt belongs to the current tab and service only, never to a lead.
function previousTrial(storageKey: string): Trial | null {
  try {
    const row = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    if (
      row &&
      typeof row.receipt === "string" &&
      valid(row.receipt) &&
      typeof row.outcome === "string" &&
      Object.hasOwn(trialChoices, row.outcome)
    )
      return {
        receipt: row.receipt,
        outcome: row.outcome,
        sent: row.sent === true,
      };
  } catch {
    /* A disabled store must not block the demo. */
  }
  return null;
}

export function RecruitDemoFeedback({
  t,
}: {
  t: (en: string, zh: string) => string;
}) {
  const [base] = useState(serviceOrigin);
  // The official Pages route and Worker share receipts, including old tabs.
  const storageKey = "applymentor.recruit-demo-v1:" + (base === pagesOrigin ? workerOrigin : base);
  const [trial, setTrial] = useState(() => previousTrial(storageKey));
  const [choice, choose] = useState<Choice>();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<
    "withdrawn" | "failed" | "storage" | "unavailable"
  >();
  const [open, setOpen] = useState(false);
  const outcome = trial?.outcome ?? choice;
  if (!base) return null;
  const label = (c: Choice) => t(trialChoices[c][0], trialChoices[c][1]);
  async function send(withdraw: boolean) {
    if (busy || !outcome || (withdraw && !trial)) return;
    const record = trial ?? { receipt: key(), outcome, sent: false };
    // Save before posting so a reload or lost response can reuse the same code.
    if (!trial) {
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(record));
      } catch {
        setStatus("storage");
        return;
      }
      setTrial(record);
    }
    setBusy(true);
    setStatus(undefined);
    try {
      const receipt = record.receipt;
      if (withdraw) {
        if ((await request(base, "withdraw", { receipt })).removed !== true)
          throw Error();
        sessionStorage.removeItem(storageKey);
        setTrial(null);
        choose(undefined);
        setStatus("withdrawn");
      } else {
        const result = await request(base, "report", {
          scenario: "recruit-demo",
          outcome,
          consent: "recruit-demo-v1",
          receipt,
        });
        if (result.accepted !== true) throw Error();
        const saved = { ...record, sent: true };
        sessionStorage.setItem(storageKey, JSON.stringify(saved));
        setTrial(saved);
      }
    } catch (error) {
      if (!trial && error instanceof Error && error.message === "400") {
        sessionStorage.removeItem(storageKey);
        setTrial(null);
        setStatus("unavailable");
      } else setStatus("failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <details
      className="rec-trial"
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>
        {trial
          ? trial.sent
            ? t("Feedback sent · view or withdraw", "已反馈 · 查看或撤回")
            : t("Check feedback delivery", "查看反馈送达情况")
          : t("How did the search go? (optional)", "找人顺利吗？（选填）")}
      </summary>
      {open && (
        <div className="rec-trial-body">
          {!trial && (
            <fieldset disabled={busy}>
              <legend>
                {t(
                  "Did you find a match in the sample role?",
                  "这个示例岗位找到了合适的人吗？",
                )}
              </legend>
              {(Object.keys(trialChoices) as Choice[]).map((c) => (
                <label key={c}>
                  <input
                    type="radio"
                    name="trial"
                    checked={choice === c}
                    onChange={() => {
                      choose(c);
                      setStatus(undefined);
                    }}
                  />
                  {label(c)}
                </label>
              ))}
            </fieldset>
          )}
          {outcome && (
            <>
              <strong>
                {trial?.sent ? t("Sent", "已提交") : t("Preview", "发送预览")} ·{" "}
                {label(outcome)}
              </strong>
              <small>{base}</small>
              <p>
                {t(
                  "Only your choice, the demo tag, consent version and a random withdrawal code go to this service to improve the demo. No candidate data or notes. The host can see your IP.",
                  "仅向该服务发送选项、演示标记、授权版本和随机撤回码，用于改进演示。不会发送人选资料或笔记。服务商能看到 IP。",
                )}
              </p>
              <p>
                {t(
                  "Kept up to 13 weeks plus cleanup. Save the code before closing this tab.",
                  "反馈最多保留 13 周后按日清理。请在关闭标签页前保存撤回码。",
                )}{" "}
                <a
                  href={
                    "https://github.com/fangnster/applymentor/blob/main/docs/" +
                    t("feedback.md", "feedback.zh-CN.md")
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  {t("Privacy and withdrawal", "隐私与撤回")}
                </a>
              </p>
              {trial && (
                <label>
                  {t("Private withdrawal code", "私人撤回码")}
                  <input
                    readOnly
                    value={trial.receipt}
                    onFocus={(e) => e.target.select()}
                  />
                </label>
              )}
            </>
          )}
          <div role="status">
            {busy
              ? t("Please wait…", "处理中…")
              : status === "unavailable"
                ? t(
                    "This service does not accept demo feedback. You can continue the demo.",
                    "该服务暂不接受演示反馈，可以继续试用。",
                  )
                : status === "failed"
                  ? t(
                      "Request not confirmed. Keep the code and try again.",
                      "请求未确认，请保留撤回码后重试。",
                    )
                  : status === "storage"
                    ? t(
                        "Tab storage unavailable. Nothing sent.",
                        "标签页无法保存撤回码，未发送。",
                      )
                    : status === "withdrawn"
                      ? t("Feedback withdrawn.", "已撤回反馈。")
                      : trial?.sent
                        ? t(
                            "Thanks for helping improve the demo.",
                            "感谢你帮我们改进演示。",
                          )
                        : trial
                          ? t(
                              "Delivery unknown. Retry with the same code or withdraw.",
                              "未确认送达，可以用原码重试或撤回。",
                            )
                          : null}
          </div>
          <div className="rec-trial-actions">
            {!trial?.sent && (
              <button
                type="button"
                className="primary"
                disabled={!outcome || busy}
                onClick={() => send(false)}
              >
                {trial
                  ? t("Retry with same code", "用原码重试")
                  : t("Agree and send feedback", "同意并发送反馈")}
              </button>
            )}
            {trial ? (
              <button type="button" disabled={busy} onClick={() => send(true)}>
                {t("Withdraw feedback", "撤回反馈")}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  choose(undefined);
                  setStatus(undefined);
                  setOpen(false);
                }}
              >
                {t("Skip", "跳过")}
              </button>
            )}
          </div>
        </div>
      )}
    </details>
  );
}
