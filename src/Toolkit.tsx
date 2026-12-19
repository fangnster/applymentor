import React, { useEffect, useState } from "react";
import { guideURL } from "./PublicUI";
import { matches } from "./match";
import { ToolButton, type Topic } from "./ToolEntry";
import "./toolkit.css";

type Text = (en: string, zh: string) => string;
type Example = Exclude<Topic, "sites">;
const questions = (t: Text) => ({
  verify: [
    t(
      "What did this paper’s author contribute?",
      "如何核实论文作者的个人贡献？",
    ),
    t("Checklist", "核实清单"),
  ],
  outreach: [
    t("How do I approach an engineer?", "第一次联系技术候选人怎么说？"),
    t("Template", "话术模板"),
  ],
  resume: [
    t(
      "How do I describe my part in a project?",
      "怎么写清自己在项目中的贡献？",
    ),
    t("Rewrite", "改写示例"),
  ],
  credit: [
    t(
      "Can the borrower cover its debt payments?",
      "信用分析师如何判断偿债压力？",
    ),
    t("Practice", "面试练习"),
  ],
});

function Suggestions({ t }: { t: Text }) {
  const tools = questions(t);
  const groups: [string, Example[]][] = [
    [t("For recruiters", "猎头找人"), ["verify", "outreach"]],
    [t("For job seekers", "求职准备"), ["resume", "credit"]],
  ];
  return (
    <>
      <div className="am-suggestions">
        {groups.map(([title, topics]) => (
          <div key={title}>
            <h2>{title}</h2>
            {topics.map((topic) => (
              <ToolButton key={topic} t={t} topic={topic}>
                <span>{tools[topic][0]}</span>
                <strong>{tools[topic][1]} →</strong>
              </ToolButton>
            ))}
          </div>
        ))}
      </div>
      <nav className="am-tool-nav" aria-label={t("More tools", "更多工具")}>
        <a href="#/library">{t("All resources", "全部工具与资源")}</a>
        <a href="#/community">{t("Experiences & feedback", "经验与反馈")}</a>
      </nav>
    </>
  );
}

function Exercise({ t, topic }: { t: Text; topic: Example }) {
  const [copied, notify] = useState("");
  const [question, label] = questions(t)[topic];
  const checks = [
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
  const prompt = t(
    "Fictional case · A firm has $3m in unrestricted cash and expects $4m of cash flow available for debt service. It owes $8m of principal and $1m of interest in the next year. Can it cover payments without refinancing?",
    "模拟案例 · 一家公司有可动用现金 300 万元，预计未来一年可用于还债的现金流为 400 万元，同期到期本金 800 万元、利息 100 万元。不续贷，够不够还？",
  );
  const text = {
    verify: checks.map((c) => "□ " + c).join("\n"),
    outreach: t(
      "Hi [name], I saw your name on [paper or project]. I’m helping a team hire a [role] to tackle [specific challenge]. Did you work on [part of the project]? If that sounds relevant, may I send the scope, location and salary range?",
      "你好，[称呼]，我在[论文或项目]中看到了你的署名。我们在帮一个团队找[岗位]，主要解决[具体问题]。想请教一下，[相关工作]是你负责的吗？如果方向合适，我把职责、地点和薪资范围发你看看，可以吗？",
    ),
    resume: t(
      "I owned [task] in [project]. I used [method] to [action]. Against [baseline], [outcome] changed from [before] to [after], measured by [source].",
      "在[项目]中，我负责[具体任务]，用[方法]完成[动作]。对比[基准]，[指标]从[原值]变为[新值]，可通过[记录或作品]核实。",
    ),
    credit: prompt,
  }[topic];
  return (
    <div className="am-exercise">
      <small>{label}</small>
      <h2>{question}</h2>
      {topic === "verify" ? (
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
                {t(
                  "Before · Helped automate weekly reports.",
                  "原句 · 参与周报自动化项目。",
                )}
              </p>
              <p>
                {t(
                  "Example · I wrote a SQL check for duplicate orders. Over four weekly runs, review time fell from two hours to 30 minutes per report.",
                  "虚构示例 · 我编写了识别重复订单的 SQL 校验脚本。连续四周复核，单份周报核对耗时从 2 小时降到 30 分钟。",
                )}
              </p>
            </>
          )}
          <p className="am-sample">{text}</p>
          {topic === "credit" ? (
            <>
              <p>
                {t(
                  "Try a 45-second answer. State the gap, then ask one follow-up question.",
                  "先用 45 秒说出判断和资金缺口，再追问一个关键问题。",
                )}
              </p>
              <details>
                <summary>{t("Compare your answer", "展开参考思路")}</summary>
                <p>
                  {t(
                    "Cash available totals $7m against $9m due, leaving a $2m shortfall. If projected cash flow halves, the gap doubles to $4m.",
                    "可用资金 300 + 400 = 700 万元，应付本息 800 + 100 = 900 万元，缺口 200 万元。如果预计现金流减半，缺口扩大到 400 万元。",
                  )}
                </p>
                <p>
                  {t(
                    "When do collections arrive relative to maturities? Check monthly cash flows and whether a committed credit line can be drawn in time.",
                    "回款在还款日之前还是之后？先核对逐月现金流，再确认已承诺的授信能否及时提取。",
                  )}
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
          {topic === "verify"
            ? t("Copy checklist", "复制核实清单")
            : topic === "credit"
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
  t,
  zh,
  web,
}: {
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
  return <Exercise t={t} topic={mode} />;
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
    credit: "Interview",
  };
  const english = questions((en) => en),
    chinese = questions((_, zh) => zh);
  const topics = (Object.keys(topicCategories) as Example[]).filter(
    (id) =>
      (!cat || topicCategories[id] === cat) &&
      matches(
        q,
        id,
        ...english[id],
        ...chinese[id],
        categories[topicCategories[id]],
      ),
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
              <ToolButton key={id} topic={id} t={t}>
                <span>
                  {questions(t)[id][1]} · {questions(t)[id][0]}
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
