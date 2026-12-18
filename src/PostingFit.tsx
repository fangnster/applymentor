import React from "react";
import { ExperienceNotes, NoteEditor } from "./ExperienceNotes";
import { evidence, type Listing, type T } from "./webJobs";

export function PostingFit({
  job,
  resume,
  t,
  profile,
  notes = [],
  saveNotes,
}: {
  job: Listing;
  resume: string;
  t: T;
  profile: () => void;
  notes?: string[];
  saveNotes: (next: string[]) => boolean;
}) {
  const { matches, missing, review } = React.useMemo(
    () => evidence(job, resume, t, notes),
    [job.title, job.summary, job.english, resume, notes, t("en", "zh")],
  );
  function preview(next: string[]) {
    const updated = evidence(job, resume, t, next);
    const changes = updated.review.items.flatMap((item) => {
      const prev = review.items.find((old) => old.name === item.name);
      return prev?.status === item.status
        ? []
        : [
            item.name +
              " · " +
              (item.status === "direct"
                ? t("direct evidence", "有直接依据")
                : item.status === "related"
                  ? t("related only", "仅有相关经验")
                  : t("no evidence", "待补证据")),
          ];
    });
    const added = missing.filter((term) => !updated.missing.includes(term));
    if (changes.length)
      return t("Preview · ", "保存后 · ") + changes.join(t(", ", "、"));
    if (added.length)
      return (
        t("New terms only · ", "仅新增共同词 · ") + added.join(t(", ", "、"))
      );
    return t(
      "No change to this role’s evidence yet.",
      "这条经历暂未改变当前职位的匹配依据。",
    );
  }
  const editor = { notes, saveNotes, t, preview };
  // Do not treat a calendar year, a company award or keyword coverage as
  // evidence that a candidate meets a stated minimum.
  const requirements = job.summary
    .split(/[。；;\n]|\.\s+/)
    .map((s) => s.trim().replace(/^[*\-\s]+/, ""))
    .filter(
      (s) => s && !/荣获|成立于|创立于|founded in|award.winning/i.test(s),
    );
  const years =
    /(?:^|[^\d])(\d{1,2})\s*(?:\+?\s*(?:years?\b|年(?:以上|及以上|相关|工作|经验)))/i;
  const required =
    /\b(?:must|required|mandatory|degree|Cantonese|visa|fluent|proficient)\b|本科|硕士|碩士|粵語|粤语|必须|签证|精通|熟练/i;
  const checks = [
    ...new Set(
      requirements
        .filter((s) => years.test(s) || required.test(s))
        .map((s) => (s.length > 145 ? s.slice(0, 145) + "…" : s)),
    ),
  ].slice(0, 4);
  const total = matches.length + missing.length;
  const duties = review.items;
  const label =
    job.summary.trim().length < 30 ||
    (job.fromSearch && job.summary.length <= 500 && !checks.length)
      ? t("Add more job requirements", "岗位信息有限，请补充要求")
      : review.level === "aligned"
        ? t(
            "Relevant work found. Check other requirements",
            "已识别的职责有依据，再核对其他要求",
          )
        : review.level === "check"
          ? t(
              "Check the gaps in these duties first",
              "部分职责有依据，先核实专项经验",
            )
          : review.level === "weak"
            ? t(
                "No direct evidence of the core duties yet",
                "核心职责缺少直接证据，先补实例",
              )
            : t(
                "Check the original duties before deciding",
                "需对照岗位原文判断",
              );
  return (
    <section
      className="ws-fit"
      aria-label={t("Application review", "投递建议")}
    >
      <div className="ws-row">
        <strong>{t("Should I apply?", "值得投吗？")}</strong>
        <small>{t("Local check · no API key", "本机分析 · 无需 API")}</small>
      </div>
      {!resume.trim() && !notes.length ? (
        <>
          <p>
            {t(
              "Compare this job with your master résumé. Your draft posting stays here.",
              "导入简历底稿，看看哪些要求已有经历支撑。当前职位草稿会保留。",
            )}
          </p>
          <button type="button" onClick={profile}>
            {t("Add résumé and compare", "导入简历并对照")}
          </button>
        </>
      ) : (
        <>
          <b>{label}</b>
          {duties.map((item) => (
            <details key={item.name} className="ws-duty">
              <summary>
                <b>{item.name}</b> ·{" "}
                {item.status === "direct"
                  ? t("Direct evidence", "有直接依据")
                  : item.status === "related"
                    ? t("Related only", "仅有相关经验")
                    : t("Not documented", "待补证据")}
                {item.optional && t(" (preferred)", "（加分项）")}
              </summary>
              <p>
                <b>{t("Job posting", "岗位原文")}</b> · {item.requirement}
              </p>
              {item.quote && (
                <blockquote>
                  <b>
                    {item.status === "direct"
                      ? notes.some((s) => s.includes(item.quote))
                        ? t("Added experience", "补充经历原文")
                        : t("Résumé", "简历原文")
                      : t("Related, not proof", "相关线索，不能直接证明")}
                  </b>{" "}
                  · {item.quote}
                </blockquote>
              )}
              {item.status !== "direct" && (
                <p>
                  {t(
                    "Check for a specific example of this duty. Add it only if you performed it.",
                    "核对是否亲自做过这项工作。有实例再写明对象、职责和结果。",
                  )}
                </p>
              )}
              {item.status !== "direct" && (
                <NoteEditor {...editor} focus={item.name} />
              )}
            </details>
          ))}
          <ExperienceNotes {...editor} />
          {!duties.length && total > 0 && (
            <p>
              {t("Shared keywords", "简历与岗位的共同关键词")} ·{" "}
              {matches.length} / {total}
            </p>
          )}
          {!!duties.length && !!matches.length && (
            <small>
              {t("Shared terms only", "仅供参考的共同词")} ·{" "}
              {matches.map((m) => m.name).join(t(", ", "、"))}
            </small>
          )}
          {!duties.length && !!matches.length && (
            <div className="ws-tools">
              {matches.map((m) => (
                <span className="ws-tag" key={m.name}>
                  {m.name}
                </span>
              ))}
            </div>
          )}
          {!duties.length &&
            [...new Set(matches.map((m) => m.quote))]
              .slice(0, 2)
              .map((s) => (
                <blockquote key={s}>
                  {s.length > 190 ? s.slice(0, 190) + "…" : s}
                </blockquote>
              ))}
          {!!missing.length && (
            <p>
              <b>
                {notes.length
                  ? t("Still not documented", "仍未找到依据")
                  : t("No evidence found yet", "底稿中暂未找到")}
              </b>{" "}
              · {missing.join(t(", ", "、"))}
            </p>
          )}
          <small>
            {duties.length
              ? t(
                  "Expand a duty to compare the posting and résumé. Check tenure, tools and qualifications separately.",
                  "展开查看岗位和简历原文。请另行核实专项年限、工具和资格，未找到证据不代表没有经验。",
                )
              : t(
                  "Keyword clues only. Verify requirements and experience yourself.",
                  "依据中英文关键词和简历原句初筛，未命中可能是措辞不同。请自行核对硬性条件。",
                )}
          </small>
        </>
      )}
      {!!checks.length && (
        <div>
          <b>{t("Check the original requirements", "重点核对原文")}</b>
          <ul>
            {checks.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
