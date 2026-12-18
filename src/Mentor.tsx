import { Stories } from "./Stories";
import React from "react";
import { decisions, progressCounts } from "./application";
const github = "https://github.com/fangnster/applymentor";
export const roadmap = github + "/discussions/2";
export const story = github + "/issues/new?template=experience.md";
const external = { target: "_blank", rel: "noopener noreferrer" };
export function Decision({ j, r, t, edit, go, hasEvidence }) {
  const blocked = r.grade === "E";
  const uncertain = r.reasons.some(
    (x) => x.endsWith("_unknown") && x !== "skills_unknown",
  );
  const advice = blocked
    ? t(
        "Check the conflict before spending time on a draft.",
        "先核实下方冲突，再决定是否花时间改简历。",
      )
    : !hasEvidence
      ? t(
          "Read the posting first. Add one confirmed example to compare it with your work.",
          "先读岗位原文，再补充一段能核实的经历，看看哪些要求有依据。",
        )
      : r.requiredGaps.length
        ? t(
            "Check essential requirements with no supporting example",
            "先核实缺少经历支撑的必备项",
          ) +
          " · " +
          r.requiredGaps.join(", ")
        : uncertain
          ? t(
              "Check whether the role is open and whether the location works for you.",
              "先核对在招状态、工作地点和到岗条件。",
            )
          : !r.hits.length
            ? t(
                "No clear overlap yet. Read the original before deciding.",
                "还没有识别出明确的匹配项，请对照原文再决定。",
              )
            : t(
                "Start your draft with a concrete example for ",
                "写简历时，可以先用具体经历说明 ",
              ) + r.hits.slice(0, 3).join("、");
  return (
    <section className="decision">
      <h2>{t("Is this role worth your time?", "这个岗位值得投吗？")}</h2>
      <p>{advice}</p>
      {!hasEvidence && (
        <button onClick={() => go("profile")}>
          {t("Add an example", "补充一段经历")}
        </button>
      )}
      <div className="actions left">
        {Object.entries(decisions(t)).map(([key, label]) => (
          <button
            key={key}
            aria-pressed={j.decision === key}
            onClick={() => edit(j, { decision: j.decision === key ? "" : key })}
          >
            {label}
          </button>
        ))}
      </div>
      {(j.decision || j.decisionNote) && (
        <label>
          {t("Your reason or next question", "理由或下一步想问的问题")}
          <input
            maxLength={500}
            value={j.decisionNote || ""}
            placeholder={t(
              "For example, confirm office days before applying",
              "例如，先向招聘方确认每周到岗天数",
            )}
            onChange={(e) => edit(j, { decisionNote: e.target.value })}
          />
        </label>
      )}
      <small>
        {t(
          "Filter by your decision in Jobs. Select again to clear it. This never submits or changes the application stage.",
          "可在「职位」按决定筛选。再点一次可取消。这里只记你的判断，不改变申请阶段，也不会投递。",
        )}
      </small>
      {j.decision === "apply" && !j.submitted && (
        <button
          className="plain"
          onClick={() => document.getElementById("section-materials")?.focus()}
        >
          {t("Work on this application", "为这个岗位准备材料")} →
        </button>
      )}
    </section>
  );
}
export function Progress({ jobs, t, demo, open }) {
  const n = progressCounts(jobs);
  return (
    <section className="progress-card">
      <div className="spread">
        <b>
          {demo
            ? t("Fictional progress", "虚构案例进度")
            : t("Your search so far", "我的求职记录")}
        </b>
        <small>{t("Only in this workspace", "仅当前工作台")}</small>
      </div>
      <div className="progress-numbers">
        {[
          [t("Decided", "已判断"), n.decided, "decided"],
          [t("Worth applying", "值得投"), n.apply, "apply"],
          [t("Submitted", "已记录投递"), n.sent, "sent"],
          [t("Interviews", "有面试记录"), n.interviews, "interviews"],
          [t("Practice rounds", "保存练习次数"), n.rounds, "practiced"],
        ].map(([label, value, k]) => (
          <button key={k} onClick={() => open(k)}>
            <b>{value}</b>
            {label}
          </button>
        ))}
      </div>
      <details>
        <summary>{t("How these counts work", "这些数字怎么算？")}</summary>
        <p>
          {t(
            "The first two counts use your current decisions. Submissions require a saved submission record. Interviews count roles with an interview stage or a recorded round. These groups overlap. Practice counts saved attempts, with at most one carried over per role from older versions. Select a number to see related roles.",
            "前两项按你当前的筛选决定统计。投递只算有投递快照的岗位。面试按处于面试阶段或有面试安排的岗位数统计。各项可以重叠。练习按保存次数统计，旧版每个岗位最多带入一次。点数字可查看相关职位。",
          )}
        </p>
      </details>
      {!demo && (n.sent > 0 || n.rounds > 0) && (
        <p>
          {t("Did a decision or rehearsal help?", "哪次取舍或练习帮到了你？")}{" "}
          <a {...external} href={story}>
            {t(
              "Share a public, anonymized example on GitHub",
              "去 GitHub 分享脱敏经历",
            )}
          </a>{" "}
          · {t("Nothing is attached.", "不会附带本机记录。")}
        </p>
      )}
    </section>
  );
}
export function Community({ t }) {
  return (
    <main className="reading community">
      <h1>{t("Community stories","经验广场")}</h1>
      <p>{t("Explore practical questions, read shared experiences or make a private practice plan. Keep names, résumés and contact details out of public posts.","看看别人如何核实岗位、判断人选，挑一条经验自己试。公开分享时请去掉姓名、公司、简历和联系方式。")}</p>
      <Stories t={t} />
      <p><a {...external} href={roadmap}>{t("Suggest an improvement on GitHub","在 GitHub 建议下一步改进")} ↗</a></p>
    </main>
  );
}
