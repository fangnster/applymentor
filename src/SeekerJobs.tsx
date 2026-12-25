import React, { useRef } from "react";
import { deferredPanel } from "./WorkspaceUI";
import { today, download } from "./workspaceFiles";
import { ToolButton, ExperienceLink } from "./ToolEntry";
import { boardName } from "./domesticJobs";
import { publicPosting } from "./jobSearch";
import { EmployerRoute } from "./LiveJobs";
import { practiceTopic, suggested, switchTrack } from "./practiceTracks";
import {
  type Records,
  type Saved,
  type Listing,
  type Topic,
  type T,
  noNotes,
  boardLinks,
  topicNames,
  stages,
  safeLink,
} from "./webJobs";
import { checked, searchListings } from "./seekerArchive";
import { evidence, questions, savedReviewer } from "./seekerReview";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  CalendarDays,
  FileText,
  MessagesSquare,
  Sparkles,
  Download,
  Search,
  BookOpen,
  ChevronRight,
  Upload,
  Trash2,
} from "lucide-react";
import { FocusPicker, missingTitle } from "./WebSeeker";

const JobRequirements = deferredPanel(() =>
  import("./JobRequirements").then((m) => m.JobRequirements),
);
const PostingFit = deferredPanel(() =>
  import("./PostingFit").then((m) => m.PostingFit),
);

function Board({ j }: { j: Listing }) {
  return boardName(j) ? (
    <span className="ws-source">{boardName(j)}</span>
  ) : null;
}
function linkTo(j: Listing, t: T) {
  if (j.listUrl && safeLink(j.listUrl))
    return (
      <a className="ws-out" href={j.listUrl} target="_blank" rel="noreferrer">
        {t("Open results", "查看原站列表")} <ExternalLink />
      </a>
    );
  return j.url && safeLink(j.url) ? (
    <a className="ws-out" href={j.url} target="_blank" rel="noreferrer">
      {t("View posting", "查看原文")} <ExternalLink />
    </a>
  ) : null;
}
const summary = (j: Listing, zh: boolean) =>
  zh ? j.summary : j.english || j.summary;

type View = { t: T; zh: boolean };
type SetValue<T> = (value: T) => void;

export function OfflineArchive({
  t,
  zh,
  examples,
  term,
  setTerm,
  city,
  setCity,
  site,
  setSite,
  topic,
  setTopic,
  existing,
  saveListing,
}: View & {
  examples: SetValue<boolean>;
  term: string;
  setTerm: SetValue<string>;
  city: string;
  setCity: SetValue<string>;
  site: string;
  setSite: SetValue<string>;
  topic: string;
  setTopic: SetValue<string>;
  existing: (job: Listing) => Saved | undefined;
  saveListing: (job: Listing) => void;
}) {
  const topics = topicNames(t);
  const results = searchListings(term, city, site, topic);
  return (
    <>
      <button className="plain" onClick={() => examples(false)}>
        <ArrowLeft />
        {t("Back to online search", "返回联网搜索")}
      </button>
      <small>
        {t(
          "This archive contains Hong Kong finance roles. For other fields, return to online search.",
          "离线库仅收录香港金融岗位，其他方向请返回联网搜索。",
        )}
      </small>
      <div className="ws-search">
        <div className="ws-query">
          <label>
            <Search />
            <input
              type="search"
              aria-label={t("Job or company", "职位或公司")}
              placeholder={t("Job or company", "职位或公司")}
              maxLength={100}
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
          </label>
          <input
            type="search"
            aria-label={t("Location", "工作地点")}
            value={city}
            placeholder={t("Location", "工作地点")}
            maxLength={80}
            onChange={(e) => setCity(e.target.value)}
          />
          <select
            aria-label={t("Source", "职位来源")}
            value={site}
            onChange={(e) => setSite(e.target.value)}
          >
            <option value="">{t("All sources", "全部来源")}</option>
            <option>LinkedIn</option>
            <option>JobsDB</option>
          </select>
        </div>
        <div className="ws-row ws-chips">
          {["", "bonds", "institutions", "loans"].map((k) => (
            <button
              key={k}
              aria-pressed={topic === k}
              onClick={() => setTopic(k)}
            >
              {k ? topics[k as Topic] : t("All tracks", "全部方向")}
            </button>
          ))}
        </div>
        <div className="ws-row ws-links">
          <b>{t("Search live", "原站核对")}</b>
          {boardLinks(term, city).map(([name, url]) => (
            <a key={name} href={url} target="_blank" rel="noreferrer">
              {name}
              <ExternalLink />
            </a>
          ))}
          <small>
            {t(
              "Switch to online search to save results directly.",
              "返回联网搜索可直接收藏查询结果。",
            )}
          </small>
        </div>
      </div>
      <div className="ws-row ws-count">
        <h2>
          {t(
            "Offline archive · Hong Kong credit jobs",
            "离线职位库 · 香港信用分析岗位",
          )}{" "}
          <span>{results.length}</span>
        </h2>
        <small>
          {t("Curated on ", "收录于 ")}
          {checked}
          {t(
            " · Check availability at source",
            " · 非实时，以原站在招状态为准",
          )}
        </small>
      </div>
      {!results.length && (
        <div className="ws-card">
          <h3>{t("No local matches", "本地收录中没有匹配项")}</h3>
          <p>
            {t(
              "Try the live search links above, or reset these filters.",
              "请点击上方原站链接查最新职位，或重置筛选。",
            )}
          </p>
          <button
            onClick={() => {
              setTerm("");
              setCity("Hong Kong");
              setTopic("");
              setSite("");
            }}
          >
            {t("Clear filters", "重置筛选")}
          </button>
        </div>
      )}
      <div className="ws-grid">
        {results.map((j) => (
          <article className="ws-card ws-job" key={j.url}>
            <div className="ws-row">
              <span className="ws-tag">{topics[j.topic]}</span>
              <Board j={j} />
            </div>
            <h3>{j.title}</h3>
            <div className="ws-org">
              {j.company} · {j.city}
            </div>
            <p>{summary(j, zh)}</p>
            <div className="ws-row">
              {linkTo(j, t)}
              <button
                className={existing(j) ? "" : "primary"}
                onClick={() => saveListing(j)}
              >
                {existing(j)
                  ? t("Open saved job", "打开已存职位")
                  : t("Save & prepare", "收藏并准备")}
                <ArrowRight />
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

export function SavedJobs({
  t,
  zh,
  data,
  stageFilter,
  setStageFilter,
  go,
  open,
}: View & {
  data: Records;
  stageFilter: string;
  setStageFilter: SetValue<string>;
  go: SetValue<"discover" | "add">;
  open: SetValue<Saved>;
}) {
  const notes = data.experience;
  const status = stages(t);
  const reviewSaved = React.useMemo(
    () =>
      data.resume.trim() || notes?.length
        ? savedReviewer(data.resume, notes ?? [], t)
        : null,
    [data.resume, notes, zh],
  );
  function savedFit(job: Listing) {
    if (!reviewSaved || job.summary.trim().length < 30) return null;
    const { items } = reviewSaved(job);
    const core = items.filter((i) => !i.optional);
    if (!core.length) return null;
    const count = core.filter((i) => i.status === "direct").length;
    return (
      <small className="ws-match-count">
        {t("Duties with evidence", "有依据的职责")} · {count}/{core.length}
      </small>
    );
  }
  const due = (j: Saved) => j.next && j.stage < 4 && j.next <= today();
  const tracked = data.jobs
    .filter((j) =>
      stageFilter === "due"
        ? due(j)
        : stageFilter === "" || String(j.stage) === stageFilter,
    )
    .sort((a, b) => (a.next || "9999").localeCompare(b.next || "9999"));
  return (
    <>
      <div className="ws-row">
        <h1>{t("My jobs", "我的职位")}</h1>
        <select
          aria-label={t("Filter by stage", "按进度筛选")}
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
        >
          <option value="">{t("All stages", "全部进度")}</option>
          <option value="due">
            {t("Due", "待跟进")} · {data.jobs.filter(due).length}
          </option>
          {status.map((v, i) => (
            <option key={i} value={i}>
              {v}
            </option>
          ))}
        </select>
      </div>
      {!tracked.length && (
        <div className="ws-card">
          {data.jobs.length ? (
            <>
              <p>{stageFilter === "due"
                ? t("No follow-ups due today.", "今天没有到期的跟进。")
                : t("No jobs at this stage.", "这个阶段还没有职位。")}</p>
              <button onClick={() => setStageFilter("")}>
                {t("Show all jobs", "查看全部职位")} · {data.jobs.length}
              </button>
            </>
          ) : (
            <>
              <p>{t("Save a job to tailor your résumé, practice interviews and track your application here.",
                "收藏职位后，就能在这里改简历、练面试和跟进投递。")}</p>
              <div className="ws-row">
                <button className="primary" onClick={() => go("discover")}>
                  {t("Browse roles", "去看职位")} <ArrowRight />
                </button>
                <button onClick={() => go("add")}>{t("Add a posting", "粘贴职位")}</button>
              </div>
            </>
          )}
        </div>
      )}
      {tracked.map((j) => (
        <button className="ws-card ws-saved" key={j.id} onClick={() => open(j)}>
          <div>
            <b>{j.title}</b>
            <small>
              {[
                j.company,
                j.city,
                boardName(j) === "脉脉" ? t("Maimai", "脉脉") : boardName(j),
                j.listUrl ? t("List only", "仅列表线索") : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
            {missingTitle(j.title) && j.url && (
              <small className="ws-bookmark-url">{j.url}</small>
            )}
            {savedFit(j)}
          </div>
          <span className="ws-tag">{status[j.stage]}</span>
          {j.next && j.stage < 4 && (
            <span className={due(j) ? "ws-due" : ""}>
              <CalendarDays /> {j.next}
            </span>
          )}
          <ChevronRight />
        </button>
      ))}
    </>
  );
}

export function JobDetail({
  t,
  zh,
  current,
  data,
  revise,
  edit,
  jobTabs,
  panel,
  panels,
  tab,
  choose,
  tell,
  review,
  reviewText,
  practice,
  setPractice,
  setAI,
  go,
  saveNotes,
  remove,
}: View & {
  current: Saved;
  data: Records;
  revise: SetValue<Saved>;
  edit: (patch: Partial<Saved>) => boolean | undefined;
  jobTabs: React.RefObject<HTMLDivElement>;
  panel: SetValue<number>;
  panels: string[];
  tab: number;
  choose: SetValue<number>;
  tell: SetValue<string>;
  review: SetValue<boolean>;
  reviewText: boolean;
  practice: number;
  setPractice: SetValue<number>;
  setAI: SetValue<Parameters<typeof import("./seekerModels").prepare>>;
  go: SetValue<"profile">;
  saveNotes: (next: string[]) => boolean;
  remove: () => void;
}) {
  const id = current.id;
  const status = stages(t);
  const notes = data.experience ?? noNotes;
  const toolFocus = practiceTopic(current);
  const questionTitle = useRef<HTMLHeadingElement>(null);
  function nextQuestion() {
    setPractice(practice + 1);
    requestAnimationFrame(() =>
      questionTitle.current?.scrollIntoView({ block: "nearest" }),
    );
  }
  const perJob = React.useMemo(
    () => evidence(current, data.resume, t, notes),
    [
      id,
      data.resume,
      notes,
      zh,
      current?.summary,
      current?.title,
      current?.english,
    ],
  );
  const qa = questions(current, t);
  function aiAction() {
    // Supplemental entries stay out of AI requests unless deliberately added to a draft.
    const snippets = evidence(current, current.cv || data.resume, t).hits.slice(
      0,
      3,
    );
    setAI([
      tab,
      t,
      current.title + " · " + current.company,
      summary(current, zh),
      snippets.join("\n"),
      qa[practice][0],
      current.answers[practice],
    ]);
  }
  return (
    <>
      <div className="ws-row ws-detail-title">
        <h1>{current.title}</h1>
        <button onClick={() => revise(current)}>
          {t("Edit job", "编辑职位")}
        </button>
      </div>
      {missingTitle(current.title) && current.url && (
        <small className="ws-bookmark-url">{current.url}</small>
      )}
      <div className="ws-row ws-org">
        <span>
          {[current.company, current.city].filter(Boolean).join(" · ")}
        </span>
        {linkTo(current, t)}
      </div>
      <EmployerRoute job={current} t={t} />
      {summary(current, zh) ? (
        <p className="ws-brief">{summary(current, zh)}</p>
      ) : (
        <small>
          {t(
            "No description yet. Use Edit job to add text or a screenshot. You can already track this job and practise.",
            "暂缺正文。点「编辑职位」可补充文字或截图，现在就能跟踪进度和练面试。",
          )}
        </small>
      )}
      {current.listUrl && (
        <p>
          {t(
            "This listing had no individual link. Find the company and title on the original results page.",
            "这条线索没有单独的职位链接。请到原站列表按公司和职位核对。",
          )}
        </p>
      )}
      {current.snippet && (
        <p>
          {t(
            "This public snippet may be stale. Check the posting before applying.",
            "该条来自公开摘要，投递前请在原站核对是否仍在招聘。",
          )}
        </p>
      )}
      {current.fromSearch && publicPosting(current.url) && (
        <JobRequirements
          key={current.id}
          url={current.url}
          t={t}
          save={(text) =>
            edit({
              summary: text,
              english: "",
              topic:
                current.focus || current.answers.some(Boolean)
                  ? practiceTopic(current)
                  : suggested({ title: current.title, summary: text }),
            })
          }
        />
      )}
      <div ref={jobTabs} className="ws-tabs">
        {panels.map((name, i) => {
          const Icon = [CalendarDays, FileText, MessagesSquare][i];
          return (
            <button
              key={i}
              aria-pressed={tab === i}
              onClick={() => {
                choose(i);
                tell("");
                review(false);
              }}
            >
              <Icon />
              {name}
            </button>
          );
        })}
        <button className="ws-ai-button" onClick={aiAction}>
          <Sparkles />
          {
            [
              t("Check fit", "AI 分析匹配"),
              t("English profile", "AI 英文摘要"),
              t("Review answer", "AI 点评回答"),
            ][tab]
          }
        </button>
      </div>
      <small>
        {t(
          "Edits save in this browser. Apply on the original site and update your status here.",
          "修改自动保存到本浏览器。请去原站投递，再回来手动更新进度。",
        )}
      </small>
      {tab === 0 && (
        <PostingFit
          job={current}
          resume={data.resume}
          notes={notes}
          saveNotes={saveNotes}
          t={t}
          profile={() => go("profile")}
        />
      )}
      {tab === 0 && (
        <div className="ws-card ws-form">
          {current.stage === 0 && !current.cv && (
            <p>
              {t(
                "Start with Tailor résumé. After applying on the original site, come back to record a date and a follow-up.",
                "建议先点「修改简历」。去原站申请后，回来记录投递日期和下次跟进时间。",
              )}
            </p>
          )}
          <div className="ws-dates">
            <label>
              {t("Stage", "申请进度")}
              <select
                value={current.stage}
                onChange={(e) => {
                  const stage = Number(e.target.value);
                  edit({
                    stage,
                    applied:
                      stage === 2 && !current.applied
                        ? today()
                        : current.applied,
                  });
                }}
              >
                {status.map((v, i) => (
                  <option key={i} value={i}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Applied on", "投递日期")}
              <input
                type="date"
                max={today()}
                value={current.applied}
                onChange={(e) => edit({ applied: e.target.value })}
              />
            </label>
            <label>
              {t("Next follow-up", "下次跟进")}
              <input
                type="date"
                value={current.next}
                onChange={(e) => edit({ next: e.target.value })}
              />
            </label>
          </div>
          <small>
            {t(
              "Open My jobs → Due to review follow-ups. No notifications are sent.",
              "在「我的职位 → 待跟进」查看到期事项，不会发送通知。",
            )}
          </small>
          <label>
            {t("Notes", "跟进记录")}
            <textarea
              rows={5}
              maxLength={8000}
              placeholder={t(
                "What happened? What’s next?",
                "上次沟通了什么？下一步要做什么？",
              )}
              value={current.note}
              onChange={(e) => edit({ note: e.target.value })}
            />
          </label>
          <div className="ws-row">
            <button className="primary" onClick={() => panel(1)}>
              {t("Prepare résumé", "准备这份简历")}
              <ArrowRight />
            </button>
            <button
              className="plain"
              onClick={() => {
                if (
                  confirm(
                    t(
                      "Remove this job, its résumé and practice answers?",
                      "删除该职位、对应简历和练习记录？",
                    ),
                  )
                )
                  remove();
              }}
            >
              <Trash2 />
              {t("Remove job", "删除职位")}
            </button>
          </div>
        </div>
      )}
      {tab === 1 && (
        <div className="ws-edit">
          <section className="ws-card ws-form">
            <div className="ws-row">
              <h2>{t("Résumé for this job", "这份工作的简历")}</h2>
              <button onClick={() => go("profile")}>
                <Upload />
                {data.resume
                  ? t("Edit master", "修改底稿")
                  : t("Import résumé", "导入简历")}
              </button>
            </div>
            {data.resume && (
              <button
                onClick={() => {
                  if (
                    !current.cv ||
                    confirm(
                      t(
                        "Replace this version with the master?",
                        "用底稿替换该职位已编辑的版本？",
                      ),
                    )
                  ) {
                    edit({ cv: data.resume });
                    review(false);
                  }
                }}
              >
                {current.cv
                  ? t("Reset from master", "从底稿重新起草")
                  : t("Start from master", "用底稿起草")}
              </button>
            )}
            {!reviewText && (
              <ToolButton t={t} topic="resume" focus={toolFocus}>
                {t(
                  "Example · Describe your contribution",
                  "改写示例 · 写清个人贡献",
                )}
              </ToolButton>
            )}
            {!reviewText && (
              <label>
                {t("Edit text", "编辑正文")}
                <textarea
                  rows={19}
                  maxLength={90000}
                  value={current.cv}
                  placeholder={t(
                    "Import your résumé or write here. Tailor the summary and experience to this role.",
                    "先导入简历或直接在这里写。把相关经历放在前面，写清你的行动和结果。",
                  )}
                  onChange={(e) => edit({ cv: e.target.value })}
                />
              </label>
            )}
            <article className={"ws-paper" + (reviewText ? " visible" : "")}>
              {current.cv}
            </article>
            <div className="ws-tools">
              <button
                disabled={!current.cv.trim()}
                onClick={() => review(!reviewText)}
              >
                {reviewText ? t("Edit", "继续编辑") : t("Preview", "预览")}
              </button>
              <button
                disabled={!current.cv.trim()}
                className="primary"
                onClick={() => window.print()}
              >
                {t("Print / Save PDF", "打印 / 存为 PDF")}
              </button>
              <button
                disabled={!current.cv.trim()}
                onClick={() =>
                  download(
                    current.company.replace(/[^\p{L}\p{N} -]/gu, "") +
                      "-CV.txt",
                    current.cv,
                  )
                }
              >
                <Download />
                TXT
              </button>
            </div>
            <small>
              {t(
                "Text only. Check names, dates and sensitive details before sharing.",
                "仅保留文字，导出前请核对姓名、时间和敏感信息。",
              )}
            </small>
          </section>
          <aside className="ws-card ws-form">
            <h2>{t("Relevant evidence", "底稿里的相关经历")}</h2>
            <p>
              {data.resume
                ? t(
                    "Matched by keywords. Check each excerpt, then adapt it to show what you did and the outcome.",
                    "按岗位关键词提取原句。核实后写明自己做了什么、结果如何，研究计划不能当成成果。",
                  )
                : t(
                    "Import your master résumé to find relevant examples.",
                    "导入底稿后，可在这里找到与岗位要求相关的原句。",
                  )}
            </p>
            {perJob.hits.map((line) => (
              <div key={line} className="ws-excerpt">
                {notes.some((s) => s.includes(line)) && (
                  <b>{t("Added experience · ", "补充经历 · ")}</b>
                )}
                {line}
                <button
                  className="plain"
                  onClick={() => {
                    const area =
                      document.querySelector<HTMLTextAreaElement>(
                        ".ws-edit textarea",
                      );
                    if (!area) return;
                    let pos = current.cv.indexOf(line);
                    if (pos < 0) {
                      const value = (current.cv + "\n" + line).trimStart();
                      if (!edit({ cv: value })) return;
                      pos = value.lastIndexOf(line);
                    }
                    requestAnimationFrame(() => {
                      area.focus();
                      area.setSelectionRange(pos, pos + line.length);
                      area.scrollIntoView({ block: "center" });
                    });
                  }}
                  disabled={reviewText}
                >
                  {current.cv.includes(line)
                    ? t("Select in draft", "定位原句")
                    : t("Add to draft", "加入简历")}
                </button>
              </div>
            ))}
            {data.resume && !perJob.hits.length && (
              <p>
                {t(
                  "No matching lines. Check your wording against the job description.",
                  "没有找到对应原句，请对照岗位描述手动核实。",
                )}
              </p>
            )}
            {data.resume && perJob.missing.length > 0 && (
              <small>
                {t(
                  "Not explicit in your records. Verify before adding — ",
                  "未明确提及，请核实后再补充　",
                )}
                {perJob.missing.join(" / ")}
              </small>
            )}
            <button onClick={() => panel(2)}>
              {t("Start practising", "开始练面试")}
              <ArrowRight />
            </button>
          </aside>
        </div>
      )}
      {tab === 2 && (
        <section className="ws-card ws-form">
          <div className="ws-practice-head">
            <FocusPicker
              t={t}
              value={practiceTopic(current)}
              change={(focus) => {
                if (edit(switchTrack(current, focus))) setPractice(0);
              }}
            />
            <small>
              {t(
                "Each focus keeps its own answers. Switch back to continue.",
                "不同方向的回答分开保存，切回来可继续练习。",
              )}
            </small>
          </div>
          <div className="ws-tools">
            {qa.map((_, i) => (
              <button
                key={i}
                aria-pressed={practice === i}
                onClick={() => setPractice(i)}
              >
                {t("Question " + (i + 1), "第 " + (i + 1) + " 题")}
                {current.answers[i].trim() && <Check />}
              </button>
            ))}
          </div>
          <h2 ref={questionTitle}>{qa[practice][0]}</h2>
          <p>{qa[practice][1]}</p>
          <ToolButton t={t} topic="practice" focus={toolFocus}>
            {t("Worked case", "实战案例")} · {topicNames(t)[toolFocus]}
          </ToolButton>
          <ExperienceLink t={t} side="seeker" />
          {current.cv && (
            <details>
              <summary>
                <BookOpen />
                {t("Review your résumé for this job", "对照这份工作的简历")}
              </summary>
              <p className="ws-brief">{current.cv}</p>
            </details>
          )}
          <label>
            {t("My answer", "我的回答")}
            <textarea
              maxLength={8000}
              rows={7}
              value={current.answers[practice]}
              onChange={(e) =>
                edit({
                  focus: practiceTopic(current),
                  answers: current.answers.map((v, i) =>
                    i === practice ? e.target.value : v,
                  ),
                })
              }
            />
          </label>
          <div className="ws-row">
            <small>
              {t(
                "Self-check · What evidence supports your conclusion? What would change it?",
                "自查 · 什么证据支持这个结论？什么情况会改变你的判断？",
              )}
            </small>
            <button
              className="primary"
              onClick={() => (practice < 2 ? nextQuestion() : panel(0))}
            >
              {practice < 2
                ? t("Next question", "下一题")
                : t("Back to tracking", "回到投递跟踪")}
              <ArrowRight />
            </button>
          </div>
        </section>
      )}
    </>
  );
}
