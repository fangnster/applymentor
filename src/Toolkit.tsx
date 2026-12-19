import {
  recentFocus,
  rememberFocus,
  focusKey,
  detectTopic,
  type Topic as Focus,
} from "./roleFocus";
import { Direction } from "./ToolEntry";
import { caseFor } from "./roleTools";
import React, { useEffect, useState } from "react";
import { guideURL } from "./PublicUI";
import { matches } from "./match";
import { ToolButton, type Topic } from "./ToolEntry";
import "./toolkit.css";

type Text = (en: string, zh: string) => string;
type Example = Exclude<Topic, "sites">;
const questions = (t: Text, focus: Focus = "other") => ({
  screen: [
    focus === "other"
      ? t("What evidence should I look for?", "找人看什么，初筛怎么问？")
      : caseFor(focus, t).skill + t(" · What should I ask?", "，初筛怎么问？"),
    t("Screening", "初筛清单"),
  ],
  verify: [
    t(
      "What did this paper’s author contribute?",
      "如何核实论文作者的个人贡献？",
    ),
    t("Checklist", "核实清单"),
  ],
  outreach: [
    t("How do I start the conversation?", "第一次联系人选怎么说？"),
    t("Template", "话术模板"),
  ],
  resume: [
    t(
      "How do I describe my part in a project?",
      "怎么写清自己在项目中的贡献？",
    ),
    t("Rewrite", "改写示例"),
  ],
  practice: [
    t("Case · ", "案例 · ") + caseFor(focus, t).skill,
    t("Practice", "面试练习"),
  ],
});
type Side = "recruiter" | "seeker";
function SuggestionsFor({ t, side }: { t: Text; side: Side }) {
  const [recent, setRecent] = useState(() => recentFocus(side));
  const [preview, choose] = useState<Focus | null>(null);
  const focus = preview ?? recent ?? "other";
  useEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key === null || e.key === focusKey(side)) {
        setRecent(recentFocus(side));
        choose(null);
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [side]);
  const hiring = side === "recruiter",
    tools = questions(t, focus);
  const topics: Example[] = hiring
    ? ["screen", "outreach"]
    : ["resume", "practice"];
  return (
    <div>
      <div className="am-direction">
        <h2>
          {hiring
            ? t("For recruiters", "猎头找人")
            : t("For job seekers", "求职准备")}
        </h2>
        <Direction {...{ t, side }} value={focus} change={choose} />
      </div>
      <small>
        {recent && recent === focus && focus !== "other"
          ? t("Based on your last role here", "按本站最近岗位推荐")
          : focus !== "other"
            ? t(
                "Preview only · Your records stay unchanged",
                "仅预览，不修改工作台记录",
              )
            : t(
                "Pick a focus or open a role in the workspace",
                "可手选方向，也可先在工作台打开岗位",
              )}
        {recent && (
          <button
            className="link am-forget"
            type="button"
            onClick={() => {
              rememberFocus(side, null);
              setRecent(recentFocus(side));
              choose(null);
            }}
          >
            {t("Forget focus", "清除推荐记录")}
          </button>
        )}
      </small>
      {topics.map((topic) => (
        <ToolButton key={topic} t={t} topic={topic} focus={focus}>
          <span>{tools[topic][0]}</span>
          <strong>{tools[topic][1]} →</strong>
        </ToolButton>
      ))}
    </div>
  );
}
function Suggestions({ t }: { t: Text }) {
  return (
    <>
      <div className="am-suggestions">
        <SuggestionsFor t={t} side="recruiter" />
        <SuggestionsFor t={t} side="seeker" />
      </div>
      <nav className="am-tool-nav" aria-label={t("More tools", "更多工具")}>
        <a href="#/library">{t("All resources", "全部工具与资源")}</a>
        <a href="#/community">{t("Experiences & feedback", "经验与反馈")}</a>
      </nav>
    </>
  );
}

function Exercise({
  t,
  topic,
  focus,
}: {
  t: Text;
  topic: Example;
  focus: Focus;
}) {
  const [copied, notify] = useState("");
  const [question, label] = questions(t, focus)[topic];
  const card = caseFor(focus, t);
  const checklist = topic === "verify" || topic === "screen";
  const checks =
    topic === "screen"
      ? [
          t("Search terms to try", "可尝试的检索词") + " · " + card.terms,
          t("Look for ", "可核对的材料 · ") + card.proof,
          t(
            "Separate individual work from team results. Ask for an example without sensitive details.",
            "区分个人贡献与团队成果，允许口述匿名案例，不索取内部材料。",
          ),
          t("Ask", "初筛追问") + " · " + card.probe,
          t(
            "Confirm what may be shared and with whom before recommending someone.",
            "推荐前确认可披露的内容和接收方。",
          ),
        ]
      : [
          t(
            "Match the paper title and DOI. Check affiliation and co-authors to rule out a namesake.",
            "用标题和 DOI 找到论文原文，对照机构和合作者，排除同名作者。",
          ),
          t(
            "Find the author contribution statement. Record the exact task and section. Author order alone is inconclusive.",
            "查作者贡献声明，记下任务和原文位置。仅凭署名顺序无法确定分工。",
          ),
          t(
            "If code is public, confirm account ownership and inspect the actual changes in the linked pull request.",
            "有公开代码时，先确认账号归属，再看关联 PR 中本人提交的具体改动。",
          ),
          t(
            "Ask what they owned and how they tested it. Mark missing evidence as unconfirmed. Ask permission before sharing.",
            "追问本人负责哪一步、怎样验证结果。没有证据的标为待核实，转发前确认披露范围。",
          ),
        ];
  const list = checks.map((c) => "□ " + c).join("\n");
  const text = {
    verify: list,
    screen: list,
    outreach: t(
      "Hi [name], I’m hiring for a [role] focused on [specific challenge]. I saw [public work] and wanted to ask about your part in it. May I send the scope, location and pay range?",
      "你好，[称呼]，看到你参与了[公开成果]。我们在找[岗位]，正好要解决[具体问题]。方便聊聊你负责的部分吗？我可以先把职责、地点和薪资范围发给你。",
    )
      .replace(
        "[specific challenge]",
        focus === "other" ? "[specific challenge]" : card.skill.toLowerCase(),
      )
      .replace(
        "[具体问题]",
        focus === "other" ? "[具体问题]" : card.skill + "方面的问题",
      ),
    resume: t(
      "I owned [task] in [project]. I used [method] to [action]. Against [baseline], [outcome] changed from [before] to [after], measured by [source].",
      "在[项目]中，我负责[具体任务]，用[方法]完成[动作]。对比[基准]，[指标]从[原值]变为[新值]，可通过[记录或作品]核实。",
    ),
    practice: t("Fictional case · ", "模拟案例 · ") + card.prompt,
  }[topic];
  return (
    <div className="am-exercise">
      <small>{label}</small>
      <h2>{question}</h2>
      {checklist ? (
        <>
          <p>
            {t(
              "Use this as a scratch checklist. Closing clears the ticks. Copy the blank list for a review.",
              "逐项对照。关闭后勾选清空，可复制空白清单到自己的记录。",
            )}
          </p>
          {checks.map((c) => (
            <label key={c}>
              <input type="checkbox" />
              {c}
            </label>
          ))}
        </>
      ) : (
        <>
          {topic === "resume" && (
            <>
              <p>
                {t("Before · Helped with ", "原句 · 参与了") +
                  card.skill +
                  t(" work.", "相关工作。")}
              </p>
              <p>
                {t("Fictional example · ", "虚构示例 · ")}
                {card.example}
              </p>
              <p>
                {t("Evidence to check · ", "可核实依据 · ")}
                {card.proof}
              </p>
            </>
          )}
          <p className="am-sample">{text}</p>
          {topic === "outreach" && (
            <p>
              {t("Follow up if interested · ", "对方感兴趣后再追问 · ")}
              {card.probe}
            </p>
          )}
          {topic === "practice" ? (
            <>
              <p>
                {t(
                  "Answer aloud in 45 seconds. Give a decision and the evidence you need.",
                  "先用 45 秒口答，说出你的判断和需要核实的依据。",
                )}
              </p>
              <details>
                <summary>{t("Compare your answer", "展开参考思路")}</summary>
                <p>{card.reasoning}</p>
                <p>
                  {t("Follow-up · ", "追问 · ")}
                  {card.probe}
                </p>
              </details>
            </>
          ) : (
            <p>
              {topic === "resume"
                ? t(
                    "Replace the brackets with facts. If you have no metrics, name a verifiable deliverable.",
                    "只填能核实的事实。没有数字时，写清交付物和验收方式。",
                  )
                : t(
                    "Replace the brackets and verify the source first. Copying does not send a message or replace your draft.",
                    "先核实出处，替换方括号里的内容。复制不会发消息，也不会覆盖话术草稿。",
                  )}
            </p>
          )}
        </>
      )}
      <div className="actions">
        <button
          type="button"
          className="primary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              notify(t("Copied", "已复制"));
            } catch {
              notify(
                t(
                  "Select the text above to copy manually.",
                  "请选择上方文字手动复制。",
                ),
              );
            }
          }}
        >
          {checklist
            ? t("Copy checklist", "复制核实清单")
            : topic === "practice"
              ? t("Copy question", "复制题目")
              : t("Copy template", "复制模板")}
        </button>
        <small role="status">{copied}</small>
      </div>
    </div>
  );
}

export default function Toolkit({
  mode,
  focus,
  t,
  zh,
  web,
}: {
  focus?: Focus;
  mode: Topic | "home" | "library";
  t: Text;
  zh?: boolean;
  web?: boolean;
}) {
  if (mode === "home") return <Suggestions t={t} />;
  if (mode === "sites" || mode === "library")
    return (
      <Library
        t={t}
        zh={zh ?? t("en", "zh") === "zh"}
        web={web}
        sites={mode === "sites"}
      />
    );
  return <GuidedTool t={t} topic={mode} initial={focus ?? "other"} />;
}
function GuidedTool({
  t,
  topic,
  initial,
}: {
  t: Text;
  topic: Example;
  initial: Focus;
}) {
  const [value, choose] = useState(initial);
  return (
    <>
      {topic !== "verify" && (
        <div className="am-switch">
          <Direction
            t={t}
            side={
              topic === "outreach" || topic === "screen"
                ? "recruiter"
                : "seeker"
            }
            value={value}
            change={choose}
          />
        </div>
      )}
      <Exercise key={value} t={t} topic={topic} focus={value} />
    </>
  );
}
type Resource = {
  category: string;
  title: string;
  zhTitle: string;
  body: string;
  zhBody: string;
  url?: string;
};
function Library({
  t,
  zh,
  web = false,
  sites,
}: {
  t: Text;
  zh: boolean;
  web?: boolean;
  sites: boolean;
}) {
  const [items, set] = useState<Resource[]>([]),
    [cat, C] = useState(""),
    [copied, notify] = useState(""),
    [q, Q] = useState(""),
    [err, E] = useState(false);
  const categories = {
    Sourcing: t("Sourcing & verification", "猎头寻访与核实"),
    Resume: t("Résumé", "简历"),
    Email: t("Email templates", "邮件模板"),
    Interview: t("Interview questions", "面试题"),
    Practice: t("Practice plans", "练习计划"),
    Guide: t("Application checks", "求职核对清单"),
    Research: t("PhD & research", "博士与科研"),
    Board: t("Find jobs", "招聘平台"),
  };
  useEffect(() => {
    const abort = new AbortController();
    fetch("./library.json", { signal: abort.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((data: Resource[]) => {
        if (!Array.isArray(data) || !data.length) throw Error();
        set(data);
      })
      .catch(() => {
        if (!abort.signal.aborted) E(true);
      });
    return () => abort.abort();
  }, []);
  if (sites)
    return (
      <div className="am-sites">
        <h2>{t("More job sites", "更多招聘网站")}</h2>
        <p>
          {t(
            "Open a site and search there. Your keywords stay here.",
            "打开原站后自行搜索，这些链接不携带搜索词。",
          )}
        </p>
        {err ? (
          <p role="alert">{t("List unavailable", "列表暂不可用")}</p>
        ) : !items.length ? (
          <p role="status">{t("Loading…", "加载中…")}</p>
        ) : (
          ["Board", "Research"].map((k) => (
            <div key={k}>
              <h3>{categories[k]}</h3>
              {items
                .filter(
                  (i) =>
                    i.category === k &&
                    i.url &&
                    /^https:\/\//.test(i.url) &&
                    !["猎聘", "前程无忧", "BOSS 直聘", "脉脉"].includes(
                      i.zhTitle,
                    ),
                )
                .map((i) => (
                  <a
                    href={i.url}
                    target="_blank"
                    rel="noreferrer"
                    key={i.title}
                  >
                    {zh ? i.zhTitle : i.title} ↗
                  </a>
                ))}
            </div>
          ))
        )}
      </div>
    );
  const topicCategories = {
    verify: "Sourcing",
    outreach: "Sourcing",
    resume: "Resume",
    practice: "Interview",
    screen: "Sourcing",
  };
  const direction = detectTopic(q);
  const recruiter = recentFocus("recruiter") ?? "other";
  const seeker = recentFocus("seeker") ?? "other";
  const focusFor = (id: Example): Focus =>
    direction !== "other"
      ? direction
      : id === "screen" || id === "outreach"
        ? recruiter
        : seeker;
  const topics = (Object.keys(topicCategories) as Example[]).filter(
    (id) =>
      (!cat || topicCategories[id] === cat) &&
      (matches(
        q,
        id,
        ...questions((en) => en, focusFor(id))[id],
        ...questions((_, zh) => zh, focusFor(id))[id],
        categories[topicCategories[id]],
      ) ||
        (id !== "verify" && direction !== "other")),
  );
  const found = items.filter(
    (i) =>
      (!cat || i.category === cat) &&
      matches(
        q,
        i.title,
        i.zhTitle,
        i.body,
        i.zhBody,
        i.url,
        i.category,
        categories[i.category],
      ),
  );
  return (
    <div className="am-library">
      <h1>
        {web
          ? t("Recruiting & job search tools", "招聘与求职工具库")
          : t("Resource library", "求职资源库")}
      </h1>
      <p>
        {t(
          "Find a hiring site, check a contribution or copy a template. Replace the brackets with your own facts.",
          "找招聘网站、核对研究成果，或复制一份模板。使用前请把方括号内容换成真实经历。",
        )}
      </p>
      {web && (
        <nav className="actions" aria-label={t("Guides", "使用指南")}>
          <a href="#/community">{t("Experiences & feedback", "经验与反馈")}</a>
          <a href={guideURL(false, zh)}>{t("Job seeker guide", "求职指南")}</a>
          <a href={guideURL(true, zh)}>{t("Recruiter guide", "猎头指南")}</a>
          <a href="#/examples">{t("Résumé samples", "中英文简历样例")}</a>
          <a href="#/capabilities">
            {t("Core features & AI", "基础功能与 AI")}
          </a>
        </nav>
      )}
      <div className="am-library-filter">
        <select
          aria-label={t("Category", "资源类别")}
          value={cat}
          onChange={(e) => {
            C(e.target.value);
            notify("");
          }}
        >
          <option value="">{t("All categories", "全部分类")}</option>
          {Object.entries(categories).map(([k, label]) => (
            <option key={k} value={k}>
              {String(label)}
            </option>
          ))}
        </select>
        <input
          type="search"
          aria-label={t("Search library", "搜索资源库")}
          placeholder={t("Search resources", "搜索资源")}
          value={q}
          onChange={(e) => {
            Q(e.target.value);
            notify("");
          }}
        />
      </div>
      {err && (
        <p role="alert">
          {t(
            "Library unavailable. Reload to try again.",
            "资源库暂不可用，请刷新重试。",
          )}
        </p>
      )}
      <div className="am-result-count">
        <span role="status">
          {items.length
            ? found.length +
              topics.length +
              " / " +
              (items.length + Object.keys(topicCategories).length)
            : err
              ? ""
              : t("Loading…", "正在加载…")}{" "}
          {copied}
        </span>
        {(q || cat) && (
          <button
            className="link"
            onClick={() => {
              Q("");
              C("");
              notify("");
            }}
          >
            {t("Clear filters", "清除筛选")}
          </button>
        )}
      </div>
      {!found.length && !topics.length && items.length > 0 && (
        <p>{t("No matching resources", "没有匹配的资源")}</p>
      )}
      {Object.keys(categories).map((k) => {
        const group = found.filter((r) => r.category === k);
        const featured = topics.filter((id) => topicCategories[id] === k);
        return group.length || featured.length ? (
          <section key={k}>
            <h2>{categories[k]}</h2>
            {featured.map((id) => (
              <ToolButton key={id} topic={id} t={t} focus={focusFor(id)}>
                <span>
                  {questions(t, focusFor(id))[id][1]} ·{" "}
                  {questions(t, focusFor(id))[id][0]}
                </span>
                <span aria-hidden="true">→</span>
              </ToolButton>
            ))}
            {group.map((i) => {
              const title = zh ? i.zhTitle : i.title,
                body = zh ? i.zhBody : i.body;
              return (
                <details key={i.title}>
                  <summary>{title}</summary>
                  <p>{body}</p>
                  {i.url && /^https:\/\//.test(i.url) && (
                    <a href={i.url} target="_blank" rel="noopener noreferrer">
                      {new URL(i.url).hostname} ↗
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(body);
                        notify(t("Copied", "已复制") + " · " + title);
                      } catch {
                        notify(
                          t("Select and copy manually", "请手动选中文字复制"),
                        );
                      }
                    }}
                  >
                    {t("Copy", "复制")}
                  </button>
                  {copied.endsWith(title) && <small>{copied}</small>}
                </details>
              );
            })}
          </section>
        ) : null;
      })}
    </div>
  );
}
