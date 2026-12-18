import React from "react";
import { evidence, type Listing, type T } from "./webJobs";

export function PostingFit({
  job,
  resume,
  t,
  profile,
}: {
  job: Listing;
  resume: string;
  t: T;
  profile: () => void;
}) {
  const { matches, missing } = React.useMemo(
    () => evidence(job, resume, t),
    [job.title, job.summary, job.english, resume, t("en", "zh")],
  );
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
  const threshold = requirements.some((s) => years.test(s) || required.test(s));
  const total = matches.length + missing.length;
  const strong =
    matches.length >= 3 &&
    missing.length === 0 &&
    new Set(matches.map((m) => m.quote)).size >= 2;
  const label =
    total < 2 || job.summary.trim().length < 30
      ? t("Add more job requirements", "岗位信息有限，请补充要求")
      : strong
        ? threshold
          ? t(
              "Good overlap. Check the requirements below before applying",
              "经历相关，先核对下方硬性条件",
            )
          : t("Worth prioritising", "值得优先考虑")
        : matches.length
          ? t("Check gaps before applying", "核实差距后再投")
          : t("Find relevant experience first", "先找能证明能力的经历");
  return (
    <section
      className="ws-fit"
      aria-label={t("Application review", "投递建议")}
    >
      <div className="ws-row">
        <strong>{t("Should I apply?", "值得投吗？")}</strong>
        <small>{t("Local check · no API key", "本机分析 · 无需 API")}</small>
      </div>
      {!resume.trim() ? (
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
          {total > 0 && (
            <p>
              {t("Shared keywords", "简历与岗位的共同关键词")} ·{" "}
              {matches.length} / {total}
            </p>
          )}
          {!!matches.length && (
            <div className="ws-tools">
              {matches.map((m) => (
                <span className="ws-tag" key={m.name}>
                  {m.name}
                </span>
              ))}
            </div>
          )}
          {[...new Set(matches.map((m) => m.quote))].slice(0, 2).map((s) => (
            <blockquote key={s}>
              {s.length > 190 ? s.slice(0, 190) + "…" : s}
            </blockquote>
          ))}
          {!!missing.length && (
            <p>
              <b>{t("No evidence found yet", "底稿中暂未找到")}</b> ·{" "}
              {missing.join(t(", ", "、"))}
            </p>
          )}
          <small>
            {t(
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
