import { decisions, inGroup } from "./application";
import React from "react";
import { Field } from "./common";
import { matches, compileSearch, rankPosting } from "./match";
export function SearchPage({
  page,
  s,
  t,
  go,
  demo,
  row,
  stage,
  priorities,
  filters,
  setOnline,
  setFilters,
}: any) {
  const global = page === "search",
    tasks = page === "tasks";
  const { q = "", status = "", group = "" } = filters[page] || {};
  const update = (patch: any) =>
    setFilters({ ...filters, [page]: { q, status, group, ...patch } });
  const list = tasks ? priorities : s.jobs;
  const relevance = compileSearch(q, "", "all");
  const jobs = list
    .filter(
      (j) =>
        inGroup(j, group) &&
        (!status || j.status === status) &&
        matches(q, j, stage(j.status)),
    )
    .map((j) => {
      const hit = relevance(j);
      return { j, rank: hit ? rankPosting(hit) : 0 };
    })
    .sort((a, b) => b.rank - a.rank)
    .map((x) => x.j);
  const links = [
    ["today", "Today", "今天"],
    ["jobs", "Jobs", "职位"],
    [
      "discover",
      demo ? "Explore sample jobs" : "Find live jobs",
      demo ? "体验职位搜索" : "在线找职位",
      "招聘 搜索 来源",
    ],
    ["applications", "Applications", "申请管理"],
    [
      "profile",
      "Profile",
      "个人档案",
      s.profile,
      s.evidence,
      s.portals,
      "resume 简历 证据 网站",
    ],
    ["growth", "Growth", "成长", s.tasks, "practice 练习"],
    ["tasks", "Next actions", "下一步", "提醒"],
    [
      "sources",
      "Add jobs",
      "添加职位",
      s.companies,
      "scan schedules 招聘板 订阅",
    ],
    ["library", "Resources", "资源库", "templates 模板 面试题"],
    ["assistant", "Assistant", "助手"],
    ["settings", "Settings", "设置与隐私", "backup restore 导出 恢复"],
    [
      "ai",
      "AI & budget",
      "模型与预算",
      "token key API 密钥 用量 限额 批处理 设置",
    ],
    ["connections", "Connections", "外部连接", "gmail calendar 邮件 日历"],
  ];
  const destinations = global
    ? links.filter((x) => matches(q, x.slice(1)))
    : [];
  return (
    <>
      <div className="spread">
        <h1>
          {tasks
            ? t("Next actions", "下一步")
            : global
              ? t("Search workspace", "搜索工作台")
              : t("Jobs", "职位")}
        </h1>
        <div className="actions left">
          {!global && (
            <button
              className="primary"
              onClick={() => {
                if (q.trim() && !global)
                  setOnline((old) => ({ ...old, query: q, limit: 25 }));
                go("discover");
              }}
            >
              {demo
                ? t("Explore sample jobs", "体验职位搜索")
                : t("Find live jobs", "在线找职位")}
            </button>
          )}
          <button onClick={() => go("sources")}>
            {t("Add jobs", "添加职位")}
          </button>
        </div>
      </div>
      <Field
        type="search"
        autoFocus={global}
        label={
          global
            ? t(
                "Search pages, profile, tasks and jobs",
                "搜索页面、档案、任务和职位",
              )
            : t(
                "Search jobs already in this workspace",
                "搜索已加入工作台的职位",
              )
        }
        placeholder={
          global
            ? t(
                "Try budget, a project or a company",
                "试试模型、项目经历或公司",
              )
            : t(
                "Role, company, skill, location or notes",
                "岗位、公司、技能、地点或备注",
              )
        }
        value={q}
        set={(q) => update({ q })}
      />
      {global && destinations.length > 0 && (
        <section>
          <h3>{t("Workspace pages", "工作台页面")}</h3>
          <div className="actions left">
            {destinations.map(([path, en, cn]) => (
              <button key={path} onClick={() => go(path)}>
                {t(en, cn)}
              </button>
            ))}
          </div>
        </section>
      )}
      <div className="actions left">
        <label>
          {t("Job stage", "职位阶段")}
          <select
            value={status}
            onChange={(e) => update({ status: e.target.value })}
          >
            <option value="">{t("All stages", "全部阶段")}</option>
            {Array.from(
              new Set<string>(
                [...list.map((j) => j.status), status].filter(Boolean),
              ),
            ).map((x) => (
              <option key={x} value={x}>
                {stage(x)}
              </option>
            ))}
          </select>
        </label>
        {page === "jobs" && (
          <label>
            {t("Decision or outcome", "筛选决定或结果")}
            <select
              value={group}
              onChange={(e) => update({ group: e.target.value })}
            >
              {Object.entries({
                "": t("All records", "全部记录"),
                undecided: t("Not decided", "还没判断"),
                decided: t("Decided", "已判断"),
                ...decisions(t),
                sent: t("Submission recorded", "已记录投递"),
                interviews: t("Interview recorded", "有面试记录"),
                notes: t("Field notes", "有随手记"),
                held: t("Safety pause", "已暂停待核实"),
                practiced: t("Practiced", "练习过"),
              }).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}
        {(q || status || group) && (
          <button onClick={() => update({ q: "", status: "", group: "" })}>
            {t("Clear filters", "清除筛选")}
          </button>
        )}
      </div>
      <h3 aria-live="polite">
        {t("Workspace jobs", "工作台职位")} · {jobs.length} / {list.length}
      </h3>
      {jobs.length ? (
        <div className="box rows">
          {jobs.map((j) =>
            row(
              j,
              [
                j.location,
                stage(j.status),
                decisions(t)[j.decision],
                j.decisionNote,
              ]
                .filter(Boolean)
                .join(" · "),
            ),
          )}
        </div>
      ) : (
        <p>
          {list.length
            ? t("No matching jobs", "没有匹配的职位")
            : t(
                "No jobs here yet. Add a job to begin.",
                "这里还没有职位，请先添加。",
              )}
        </p>
      )}
      {tasks && (
        <button onClick={() => go("growth")}>
          {t("Practice tasks", "练习任务")} ({s.tasks.length})
        </button>
      )}
    </>
  );
}
