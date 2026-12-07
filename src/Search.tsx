import React from "react";
import { api, safe, Field } from "./common";
import { merge, samePosting } from "./domain";

import { matches } from "./match";
const boards = [
  ["greenhouse", "coinbase"],
  ["greenhouse", "discord"],
  ["greenhouse", "figma"],
  ["ashby", "ramp"],
];
export function Discover({ t, go, s, save, online, setOnline }: any) {
  const { query, location, selected, results, errors, busy, limit } = online;
  const change = (patch: any) =>
    setOnline((old: any) => ({ ...old, ...patch }));
  const scan = async () => {
    change({ busy: true, errors: [], results: null, limit: 25 });
    const targets = boards.filter(([, name]) => selected.includes(name));
    if (online.board.trim()) targets.push([online.source, online.board.trim()]);
    const responses = await Promise.all(
      targets.map(async ([source, query]) => {
        const name = query;
        try {
          return {
            jobs: (await api("scan", { source, query })).jobs,
            error: "",
          };
        } catch (e) {
          return { jobs: [], error: name + " · " + String(e) };
        }
      }),
    );
    change({
      busy: false,
      results: Array.from(
        new Map(
          responses.flatMap((r) => r.jobs).map((j) => [j.id, j]),
        ).values(),
      ),
      errors: responses.map((r) => r.error).filter(Boolean),
    });
  };
  const filtered = (results || [])
    .filter(
      (j) =>
        matches(query, j.title, j.company, j.location, j.jd) &&
        matches(location, j.location),
    )
    .sort(
      (a, b) =>
        Number(matches(query, b.title, b.company, b.location)) -
        Number(matches(query, a.title, a.company, a.location)),
    );
  return (
    <>
      <h1>{t("Find live jobs", "在线找职位")}</h1>
      <p>
        {t(
          "Search selected public company boards. Keywords stay on this device. Only jobs you choose are saved. Check eligibility on the employer site.",
          "从勾选的公司招聘板读取公开职位。关键词只在本机筛选，选择后才加入工作台。请到官网核实招聘状态和地域限制。",
        )}
      </p>
      <form
        className="box"
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy && (selected.length || online.board.trim())) scan();
        }}
      >
        <div className="two">
          <Field
            label={t("Role, company or skill", "职位、公司或技能")}
            placeholder="Backend Python"
            value={query}
            set={(query) => change({ query, limit: 25 })}
          />
          <Field
            label={t("Location or remote", "地点或远程")}
            placeholder={t("Remote", "远程")}
            value={location}
            set={(location) => change({ location, limit: 25 })}
          />
        </div>
        <div className="actions left">
          {boards.map(([, name]) => (
            <label key={name}>
              <input
                type="checkbox"
                checked={selected.includes(name)}
                disabled={busy}
                onChange={(e) =>
                  change({
                    selected: e.target.checked
                      ? [...selected, name]
                      : selected.filter((x) => x !== name),
                    results: null,
                    errors: [],
                  })
                }
              />
              {name}
            </label>
          ))}
        </div>
        <details>
          <summary>
            {t("Include a custom company board", "添加自选公司招聘板")}
          </summary>
          <div className="two">
            <label>
              {t("Board provider", "招聘平台")}
              <select
                disabled={busy}
                value={online.source}
                onChange={(e) =>
                  change({ source: e.target.value, results: null, errors: [] })
                }
              >
                {["greenhouse", "lever", "ashby"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <Field
              disabled={busy}
              label={t(
                "Company board identifier or URL",
                "公司招聘板标识或网址",
              )}
              placeholder="coinbase"
              value={online.board}
              set={(board) => change({ board, results: null, errors: [] })}
            />
          </div>
        </details>
        <div className="actions left">
          <button
            className="primary"
            disabled={busy || (!selected.length && !online.board.trim())}
          >
            {busy
              ? t("Reading boards…", "正在读取招聘板…")
              : t("Search selected boards", "搜索所选招聘板")}
          </button>
          <button type="button" onClick={() => go("sources")}>
            {t("Other boards or job URL", "其他招聘板或职位网址")}
          </button>
          <button type="button" onClick={() => go("jobs")}>
            {t("My jobs", "我的职位")}
          </button>
        </div>
      </form>
      {errors.map((e) => (
        <p role="alert" key={e}>
          {e}
        </p>
      ))}
      {results !== null && (
        <>
          <p role="status">
            {t("Matching jobs", "匹配职位")} · {filtered.length} /{" "}
            {results.length}
          </p>
          {!filtered.length && (
            <p>
              {t(
                "Try fewer words, clear the location or choose another board.",
                "请减少关键词、清空地点或更换招聘板。",
              )}
            </p>
          )}
          {filtered.slice(0, limit).map((j) => {
            const saved = s.jobs.find((x) => samePosting(x, j));
            return (
              <article className="box" key={j.id}>
                <h3>{j.title}</h3>
                <p>
                  {j.company} · {j.location}
                </p>
                <details>
                  <summary>{t("Description", "岗位描述")}</summary>
                  <pre>{j.jd}</pre>
                </details>
                <div className="actions left">
                  {safe(j.url) && (
                    <a target="_blank" rel="noreferrer" href={j.url}>
                      {t("Employer posting", "查看原职位")} ↗
                    </a>
                  )}
                  {saved ? (
                    <button onClick={() => go("job/" + saved.id)}>
                      {t("Open saved job", "打开已加入职位")}
                    </button>
                  ) : (
                    <button
                      onClick={() =>
                        save((latest: any) => ({
                          ...latest,
                          started: true,
                          jobs: merge(latest.jobs, [j]),
                        }))
                      }
                    >
                      {t("Add to my jobs", "加入我的职位")}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
          {filtered.length > limit && (
            <button onClick={() => change({ limit: limit + 25 })}>
              {t("Show more", "显示更多")}
            </button>
          )}
        </>
      )}
    </>
  );
}
export const initialOnline = () => ({
  query: "",
  location: "",
  board: "",
  source: "greenhouse",
  selected: boards.map(([, x]) => x),
  results: null,
  errors: [],
  busy: false,
  limit: 25,
});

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
  const { q = "", status = "" } = filters[page] || {};
  const update = (patch: any) =>
    setFilters({ ...filters, [page]: { q, status, ...patch } });
  const list = tasks ? priorities : s.jobs;
  const jobs = list.filter(
    (j) => (!status || j.status === status) && matches(q, j, stage(j.status)),
  );
  const links = [
    ["today", "Today", "今天"],
    ["jobs", "Jobs", "职位"],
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
          {!demo && (
            <button
              className="primary"
              onClick={() => {
                if (q.trim() && !global)
                  setOnline((old) => ({ ...old, query: q, limit: 25 }));
                go("discover");
              }}
            >
              {t("Find live jobs", "在线找职位")}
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
        {(q || status) && (
          <button onClick={() => update({ q: "", status: "" })}>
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
            row(j, [j.location, stage(j.status)].filter(Boolean).join(" · ")),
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
