import { jobRisks } from "./signals";
import { Safety } from "./FieldNotes";
import React, { useState } from "react";
import { mailSignal, canSuggest } from "./noticeRules";
export function Suggestion({ text, job, t, stage, apply }) {
  const signal = mailSignal(text);
  const codes = jobRisks(job, text);
  if (codes.length)
    return (
      <>
        <Safety t={t} codes={codes} />
        <p>
          {t(
            "Stage suggestions paused. Verify independently and update manually.",
            "已暂停阶段建议，请独立核实后手动更新。",
          )}
        </p>
      </>
    );
  if (!signal)
    return (
      <small>
        {t(
          "No single clear signal. Check the latest message and set the stage manually.",
          "没有识别到单一明确信号。请核对最新通知，手动选择阶段。",
        )}
      </small>
    );
  const { status, phrase } = signal;
  return (
    <div className="mail-signal">
      <p>
        {t("Matched wording", "识别到")}「{phrase}」 ·{" "}
        {status === "Receipt"
          ? t("Possible receipt", "可能是投递回执")
          : stage(status)}
      </p>
      {status === "Receipt" ? (
        <p>
          {job.submitted
            ? t(
                "A submission is already recorded.",
                "已有投递快照，无需重复登记。",
              )
            : t(
                "Verify the version sent in the job’s application materials and record the confirmed submission there.",
                "到职位的申请材料中核对实际投递版本，再登记已确认投递。回执不会自动生成快照。",
              )}
        </p>
      ) : job.status === status ? (
        <small>{t("Already at this stage.", "当前已是这个阶段。")}</small>
      ) : !canSuggest(job.status, status) ? (
        <small>
          {t(
            "This may be older or conflict with the current outcome. Check manually.",
            "可能是旧消息或与当前结果冲突，请手动核实。",
          )}
        </small>
      ) : (
        <>
          <small>
            {t(
              "Check the sender, date and role. Only the stage and timeline change. No reply, calendar event or acceptance.",
              "请核对发件人、时间和岗位。确认只改阶段并记入时间线，不发信、不约面、不接受录用。",
            )}
          </small>
          <button
            onClick={() =>
              apply(
                status,
                t("Confirmed from notice", "核对通知后确认") +
                  " · " +
                  stage(job.status) +
                  " → " +
                  stage(status),
              )
            }
          >
            {t("Confirm stage", "确认阶段")} · {job.company} {job.title} ·{" "}
            {stage(job.status)} → {stage(status)}
          </button>
        </>
      )}
    </div>
  );
}
export function NoticeReview({ j, s, t, stage, edit, go, demo }) {
  const [text, set] = useState("");
  const linked = (s.mailByJob?.[j.id] || []).filter((m) => m.confirmed);
  const props = {
    job: j,
    t,
    stage,
    apply: (status, event) => edit(j, { status }, event),
  };
  return (
    <div className="notice-review">
      <p>
        {t(
          "Stage tracking uses 0 AI tokens. Recording a submission or scheduling a local interview updates its stage. For other news, check a notice below or choose the stage yourself. Accepting an offer is always your decision.",
          "跟踪阶段消耗 0 个 AI token。登记投递、保存本机面试安排时会更新阶段。其他进展可在下方核对通知，或直接手选。收到录用和接受录用分开记录。",
        )}
      </p>
      <details id="section-notice" tabIndex={-1}>
        <summary>
          {t(
            "Check a notice locally · no AI",
            "从通知判断阶段 · 本机识别，不用 AI",
          )}
        </summary>
        <p>
          {t(
            "Paste one current sentence from any mailbox or job platform. Leave out names, links and quoted history. This field is temporary and is never sent to a model or saved in the workspace.",
            "可粘贴 QQ、163、Outlook、招聘平台或其他渠道的最新通知。只取关键一句，删去姓名、链接和历史引用。此栏不写入工作台，不发送给模型。",
          )}
        </p>
        <label>
          {t("Notice excerpt", "通知摘句")}
          <textarea
            autoComplete="off"
            spellCheck={false}
            maxLength={1500}
            rows={2}
            value={text}
            placeholder={t(
              "Interview invitation for the design role",
              "例如，运营专员二轮面试邀请",
            )}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        {text.trim() && (
          <>
            <Suggestion {...props} text={text} />
            <button onClick={() => set("")}>
              {t("Clear excerpt", "清空摘句")}
            </button>
          </>
        )}
        <p>
          {t(
            "Gmail is optional and needs separate Google authorization. Search manually, link the correct message and review the subject suggestion. There is no background mailbox scan, even with an AI key.",
            "Gmail 需单独配置 Google 授权。手动搜索并关联邮件后，可按主题判断。即使配了 AI 密钥，也不会后台扫描邮箱。",
          )}
        </p>
        {linked.map((m) => (
          <article key={m.id}>
            <b>{m.subject}</b>
            <p>
              {m.sender} · {m.date}
            </p>
            <Suggestion {...props} text={m.subject} />
          </article>
        ))}
        {demo ? (
          <small>
            {t(
              "Gmail is available only in the local installation.",
              "演示版可试粘贴，连接 Gmail 需安装本机版。",
            )}
          </small>
        ) : (
          <button onClick={() => go("connections/" + j.id)}>
            {t("Find Gmail notices", "查找 Gmail 通知")}
          </button>
        )}
      </details>
    </div>
  );
}
