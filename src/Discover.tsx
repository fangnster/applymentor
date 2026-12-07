import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  Check,
  ArrowUpRight,
  Bookmark,
  ChevronDown,
} from "lucide-react";
import { boards } from "./boards";
import { Field, Logo, safe } from "./common";
import { merge, samePosting, seed, canonicalUrl } from "./domain";
import { compileSearch, indexPosting, rankPosting } from "./match";
import "./discover.css";

const defaults = ["coinbase", "discord", "figma", "ramp"];
const labels: Record<string, string> = {
  Web3: "Web3",
  AI: "人工智能",
  Engineering: "工程技术",
  Remote: "远程团队",
  "Product & Design": "产品与设计",
  Europe: "欧洲",
};
const idOf = (b: any) => b.source + "/" + b.query;
const preset = ({ query, location, scope, selected, source, board }: any) => ({
  query,
  location,
  scope,
  selected,
  source,
  board,
});
export const initialOnline = () => ({
  query: "",
  location: "",
  scope: "smart",
  source: "greenhouse",
  board: "",
  selected: boards.filter((b) => defaults.includes(b.query)).map(idOf),
  results: null,
  errors: [],
  truncated: [],
  busy: false,
  limit: 20,
  done: 0,
  total: 0,
  stopped: false,
  hideBlocked: false,
  unsaved: false,
});
export function fromPreset(value: any) {
  const start = initialOnline();
  return value
    ? {
        ...start,
        ...preset(value),
        selected: value.selected.filter((id) =>
          boards.some((b) => idOf(b) === id),
        ),
      }
    : start;
}
const empty: any[] = [];
const sample = [
  {
    id: "sample-retail",
    company: "晴川百货",
    title: "店铺运营专员",
    location: "杭州",
    jd: "要求能用 Excel 核对销售和退款数据。负责促销复盘，与客服一起排查退货原因。加分项为 SQL。",
  },
  {
    id: "sample-api",
    title: "Backend Engineer",
    company: "Maple Harbor",
    location: "Worldwide remote",
    jd: "Required: Python and PostgreSQL. Preferred: Kubernetes. Build reliable APIs and explain how you handle failed retries.",
  },
  {
    id: "sample-sales",
    title: "Account Manager",
    company: "Cedar Lane",
    location: "Toronto, Canada",
    jd: "Partner with backend engineers to support customers.",
  },
];

function useFit(jobs: any[], s: any) {
  const key = JSON.stringify({
    profile: {
      location: s.profile.location,
      preferences: s.profile.preferences,
      visa: s.profile.visa,
      confirmed: s.profile.confirmed,
      resume: s.profile.confirmed ? s.profile.resume : "",
    },
    evidence: s.evidence.filter((e) => e.confirmed),
  });
  const worker = useRef<Worker | null>(null),
    sent = useRef(new Map()),
    [fits, set] = useState(new Map()),
    [failed, fail] = useState(false);
  useEffect(() => {
    set(new Map());
    sent.current.clear();
    fail(false);
    try {
      const w = new Worker(new URL("./fit.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.current = w;
      w.onmessage = (e) =>
        set((prev) => {
          const next = new Map(prev);
          for (const [id, fit] of e.data) next.set(id, fit);
          return next;
        });
      w.onerror = () => fail(true);
      w.postMessage(JSON.parse(key));
      return () => {
        w.terminate();
        worker.current = null;
      };
    } catch {
      fail(true);
    }
  }, [key]);
  useEffect(() => {
    if (!jobs.length) {
      sent.current.clear();
      set(new Map());
      return;
    }
    const added = jobs.filter((j) => sent.current.get(j.id) !== j);
    for (const j of added) sent.current.set(j.id, j);
    if (added.length) worker.current?.postMessage({ jobs: added });
  }, [jobs, key]);
  return { fits, failed };
}
function Sources({ online, change, t, zh }: any) {
  const { selected, busy } = online;
  const [group, G] = useState(""),
    [filter, F] = useState("");
  const visible = boards.filter(
    (b) =>
      (!group || b.group === group) &&
      [b.name, b.query, b.source]
        .join(" ")
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
  );
  const update = (ids: string[]) =>
    change({
      selected: [...new Set(ids)],
      results: null,
      errors: [],
      truncated: [],
      stopped: false,
    });
  return (
    <details className="pick">
      <summary>
        <SlidersHorizontal /> {t("Choose sources", "选择来源")} ·{" "}
        {selected.length} / {boards.length}
        {online.board.trim() ? " + 1" : ""} <ChevronDown />
      </summary>
      <fieldset disabled={busy}>
        <div className="two">
          <Field
            label={t("Find a source", "查找来源")}
            value={filter}
            set={F}
          />
          <label>
            {t("Collection", "分类")}
            <select value={group} onChange={(e) => G(e.target.value)}>
              <option value="">{t("All sources", "全部来源")}</option>
              {[...new Set(boards.map((b) => b.group))].map((name) => (
                <option key={name} value={name}>
                  {zh ? labels[name] || name : name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="actions left">
          <button
            type="button"
            onClick={() => update([...selected, ...visible.map(idOf)])}
          >
            {t("Select visible", "选中当前列表")} ({visible.length})
          </button>
          <button type="button" onClick={() => update([])}>
            {t("Clear selection", "清空选择")}
          </button>
        </div>
        <div className="source-list">
          {visible.map((b) => (
            <label key={idOf(b)}>
              <input
                type="checkbox"
                aria-label={b.query === "latest" ? b.name : b.query}
                checked={selected.includes(idOf(b))}
                onChange={(e) =>
                  update(
                    e.target.checked
                      ? [...selected, idOf(b)]
                      : selected.filter((x) => x !== idOf(b)),
                  )
                }
              />
              <span>
                {b.name}
                <small>{b.source}</small>
              </span>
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
                value={online.source}
                onChange={(e) =>
                  change({
                    source: e.target.value,
                    results: null,
                    errors: [],
                    truncated: [],
                  })
                }
              >
                {["greenhouse", "lever", "ashby"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <Field
              label={t(
                "Company board identifier or URL",
                "公司招聘板标识或网址",
              )}
              placeholder="coinbase"
              value={online.board}
              set={(board) =>
                change({ board, results: null, errors: [], truncated: [] })
              }
            />
          </div>
        </details>
      </fieldset>
    </details>
  );
}
function FitLine({ fit, t }: any) {
  if (!fit) return null;
  const why: any = {
    closed: t("Closed", "已关闭"),
    expired: t("Deadline passed", "已截止"),
    ineligible: t("Marked ineligible", "已标记不符合条件"),
    location_conflict: t("Location conflict", "地域冲突"),
    visa_conflict: t("Sponsorship conflict", "签证条件冲突"),
    location_unknown: t("Check location", "需核实地域"),
    visa_unknown: t("Check sponsorship", "需核实签证"),
  };
  const flags = (fit.reasons || []).map((x) => why[x]).filter(Boolean);
  return (
    <div className="fit-line">
      {flags.length > 0 && (
        <span className={"pill g" + fit.grade}>{flags.join(" · ")}</span>
      )}
      {fit.hits.length > 0 && (
        <span className="proof">
          <Check /> {t("In your evidence", "已有证据")} ·{" "}
          {fit.hits.slice(0, 4).join(", ")}
        </span>
      )}
      {!!fit.requiredGaps?.length && (
        <span>
          {t("Required, no evidence yet", "必备，待补证据")} ·{" "}
          {fit.requiredGaps.slice(0, 3).join(", ")}
        </span>
      )}
    </div>
  );
}

export function Discover({ t, zh, go, s, save, online, setOnline, demo }: any) {
  const { query, location, scope, selected, errors, busy, limit } = online;
  const current = useRef<AbortController | null>(null);
  const change = (patch: any) =>
    setOnline((old: any) => ({ ...old, ...patch }));
  const stop = () => {
    current.current?.abort();
    current.current = null;
    change({ busy: false, stopped: true });
  };
  useEffect(
    () => () => {
      if (current.current) stop();
    },
    [],
  );
  const targets: any[] = boards.filter((b) => selected.includes(idOf(b)));
  if (online.board.trim())
    targets.push({
      source: online.source,
      query: online.board.trim(),
      name: online.board.trim(),
    });
  const scan = async (retry = false) => {
    if (busy || demo) return;
    const queue = retry
      ? errors.map((x) => x.board)
      : [...new Map(targets.map((b) => [idOf(b), b])).values()];
    const controller = new AbortController();
    current.current = controller;
    change({
      busy: true,
      stopped: false,
      errors: [],
      results: retry ? online.results : [],
      truncated: retry ? online.truncated : [],
      limit: 20,
      total: queue.length,
      done: 0,
    });
    const update = (fn: any) =>
      setOnline((old) => (controller.signal.aborted ? old : fn(old)));
    const consume = async () => {
      while (queue.length && !controller.signal.aborted) {
        const board = queue.shift();
        try {
          const r = await fetch("/api/v1/scan", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ source: board.source, query: board.query }),
            signal: controller.signal,
          });
          const data = await r.json();
          if (!r.ok || !Array.isArray(data.jobs))
            throw Error(
              typeof data.detail === "string"
                ? data.detail
                : "HTTP " + r.status,
            );
          update((old) => ({
            ...old,
            done: old.done + 1,
            results: [
              ...new Map(
                [...old.results, ...data.jobs].map((j) => [j.id, j]),
              ).values(),
            ],
            truncated: data.truncated
              ? [...old.truncated, board.name]
              : old.truncated,
          }));
        } catch (e) {
          update((old) => ({
            ...old,
            done: old.done + 1,
            errors: [...old.errors, { board, message: String(e) }],
          }));
        }
      }
    };
    await Promise.all(
      Array.from({ length: Math.min(3, queue.length) }, consume),
    );
    if (current.current === controller) {
      current.current = null;
      change({ busy: false });
    }
  };
  const examples = useMemo(
    () => [...seed(s.demoIndex || 0).jobs, ...sample],
    [s.demoIndex],
  );
  const jobs = demo ? examples : online.results || empty;
  const { fits, failed } = useFit(jobs, s);
  const indexed = useMemo(
    () => jobs.map((j) => ({ j, index: indexPosting(j) })),
    [jobs],
  );
  const hits = useMemo(() => {
    const find = compileSearch(query, location, scope);
    return indexed
      .map(({ j, index }) => ({ j, hit: find(j, index) }))
      .filter((x) => x.hit);
  }, [indexed, query, location, scope]);
  const savedById = useMemo(() => {
    const byId = new Map(s.jobs.map((j) => [j.id, j]));
    const byRef = new Map<string, any>(),
      byUrl = new Map<string, any[]>();
    for (const j of s.jobs) {
      if (j.requisitionId) byRef.set(j.platform + "/" + j.requisitionId, j);
      for (const url of [j.url, ...(j.links || [])].filter(Boolean)) {
        const key = canonicalUrl(url);
        byUrl.set(key, [...(byUrl.get(key) || []), j]);
      }
    }
    for (const j of jobs) {
      if (byId.has(j.id)) continue;
      const saved =
        (j.requisitionId && byRef.get(j.platform + "/" + j.requisitionId)) ||
        byUrl.get(canonicalUrl(j.url || ""))?.find((x) => samePosting(x, j));
      if (saved) byId.set(j.id, saved);
    }
    return byId;
  }, [jobs, s.jobs]);
  const filtered = useMemo(
    () =>
      hits
        .map(({ j, hit }) => {
          const saved = savedById.get(j.id),
            fit = fits.get(j.id);
          return { j, hit, saved, fit, rank: rankPosting(hit, fit) };
        })
        .filter(
          (x) =>
            (!online.hideBlocked || x.fit?.grade !== "E") &&
            (!online.unsaved || !x.saved),
        )
        .sort(
          (a, b) =>
            b.rank - a.rank ||
            a.j.title.localeCompare(b.j.title) ||
            a.j.company.localeCompare(b.j.company),
        ),
    [hits, savedById, fits, online.hideBlocked, online.unsaved],
  );
  const changed =
    JSON.stringify(preset(online)) !== JSON.stringify(s.searchPreset);
  const haveProof =
    (s.profile.confirmed && s.profile.resume) ||
    s.evidence.some((e) => e.confirmed);
  return (
    <div className="discover">
      <h1>
        {demo
          ? t("Explore sample jobs", "体验职位搜索")
          : t("Find live jobs", "在线找职位")}
      </h1>
      <p>
        {demo && s.demoIndex === 3
          ? t(
              "Search for 运营 in 杭州. Compare the retail role with the internship and check the original requirements.",
              "试搜「运营」，地点填「杭州」。比较两个正式岗位和一个实习岗位，看看哪些要求能用自己的经历说明。",
            )
          : demo
            ? t(
                "Fictional roles and evidence. Try backend, then compare a location restriction with a skill gap.",
                "这里使用虚构岗位和经历。试搜「后端」，对比地域限制和技能缺口。",
              )
            : t(
                "Read public listings, then refine them here. Your keywords and résumé stay on this device during search.",
                "从公开招聘板读取职位，再在本机筛选。搜索时不会发送你的关键词或简历。",
              )}
      </p>
      {!demo && (
        <p>
          {t(
            "Already found a posting? Built-in feeds mainly cover international roles.",
            "内置来源以海外岗位为主。在国内招聘网站看到合适的职位，可以直接添加。",
          )}{" "}
          <button onClick={() => go("sources")}>
            {t("Paste a posting", "粘贴国内或其他职位")}
          </button>
        </p>
      )}
      {demo && zh && s.demoIndex !== 3 && (
        <p>
          想练习中文求职？可在<a href="#/demo/settings">演示设置</a>选择「林晓 ·
          电商运营」。切换会重置本次虚构练习。
        </p>
      )}
      <form
        className="box search-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy && targets.length) scan();
        }}
      >
        <div className="query-line">
          <Field
            label={t("Role, company or skill", "职位、公司或技能")}
            type="search"
            placeholder={
              demo && s.demoIndex === 3
                ? "运营 Excel -实习"
                : t("Backend Python -intern", "后端 Python -实习")
            }
            value={query}
            set={(query) => change({ query, limit: 20 })}
          />
          <Field
            label={t("Location or remote", "地点或远程")}
            type="search"
            placeholder={t("Remote, Canada…", "远程、加拿大…")}
            value={location}
            set={(location) => change({ location, limit: 20 })}
          />
          <label>
            {t("Search in", "搜索范围")}
            <select
              aria-label={t("Search in", "搜索范围")}
              value={scope}
              onChange={(e) => change({ scope: e.target.value, limit: 20 })}
            >
              <option value="smart">
                {t("Role and skills", "岗位与技能")}
              </option>
              <option value="title">{t("Title only", "仅职位名称")}</option>
              <option value="all">{t("Full description", "含全文")}</option>
            </select>
          </label>
        </div>
        <small>
          {scope === "smart"
            ? t(
                "Common role names must appear in the title. Skills can appear in the description. ",
                "常见岗位词匹配标题，技能也查正文。",
              )
            : ""}
          {t(
            "Use quotes for a phrase or -intern to exclude a title word.",
            "用引号匹配短语，用 -实习 排除标题词。",
          )}
        </small>
        {!demo && (
          <>
            <Sources {...{ online, change, t, zh }} />
            <small className="chosen">
              {targets.map((x) => x.name).join(" · ") ||
                t("Choose at least one source.", "请至少选择一个来源。")}
            </small>
            {targets.some((x) => x.source === "arbeitnow") && (
              <p>
                {t(
                  "European listings, first page from",
                  "欧洲职位仅取首页，来源为",
                )}{" "}
                <a
                  href="https://www.arbeitnow.com/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Arbeitnow ↗
                </a>
              </p>
            )}
            <div className="actions left">
              <button className="primary" disabled={busy || !targets.length}>
                <Search />
                {busy
                  ? t("Reading boards…", "正在读取招聘板…")
                  : t("Search selected boards", "搜索所选招聘板")}
              </button>
              {busy && (
                <button type="button" onClick={stop}>
                  {t("Stop", "停止")}
                </button>
              )}
              <button
                type="button"
                disabled={!changed || !targets.length}
                onClick={() =>
                  save((old: any) => ({ ...old, searchPreset: preset(online) }))
                }
              >
                <Bookmark />
                {changed
                  ? t("Remember search", "记住搜索条件")
                  : t("Search remembered", "已记住搜索条件")}
              </button>
              {s.searchPreset && (
                <button
                  type="button"
                  className="link"
                  onClick={() => save(({ searchPreset, ...rest }: any) => rest)}
                >
                  {t("Forget", "取消记忆")}
                </button>
              )}
            </div>
            <small>
              {t(
                "Remembering restores one search on this device. It never schedules requests.",
                "记住后，下次打开会恢复这组条件，仍由你决定何时联网。",
              )}
            </small>
          </>
        )}
      </form>
      {errors.map(({ board, message }) => (
        <p role="alert" key={idOf(board)}>
          {board.name} · {message}
        </p>
      ))}
      {!!errors.length && !busy && (
        <button onClick={() => scan(true)}>
          {t("Retry failed sources", "只重试失败来源")}
        </button>
      )}
      {!!online.truncated.length && (
        <p>
          {t("Partial listings", "仅返回部分职位")} ·{" "}
          {online.truncated.join(", ")}
        </p>
      )}
      {(demo || online.results !== null) && (
        <>
          <div className="spread result-head">
            <h2 role="status">
              {t("Matching jobs", "匹配职位")} · {filtered.length} /{" "}
              {jobs.length}
            </h2>
            {!demo && (
              <small>
                {online.stopped
                  ? t("Stopped", "已停止")
                  : t("Sources checked", "已检查来源")}{" "}
                · {online.done}/{online.total}
              </small>
            )}
          </div>
          <small>
            {t(
              "Title matches and confirmed evidence rank higher. Known conflicts move down. Always verify eligibility.",
              "标题命中和已确认的证据会提高排序，明确冲突的职位靠后。申请前仍需核实资格。",
            )}
          </small>
          {!failed && fits.size < jobs.length && (
            <small>
              {t("Checking evidence locally", "正在本机核对证据")} · {fits.size}
              /{jobs.length}
            </small>
          )}
          {!haveProof && (
            <p>
              <button className="link" onClick={() => go("profile")}>
                {t(
                  "Confirm profile evidence to personalize results",
                  "确认档案证据，按个人经历匹配",
                )}
              </button>
            </p>
          )}
          {failed && (
            <p role="alert">
              {t(
                "Evidence review unavailable. Showing text matches.",
                "证据分析暂不可用，当前按关键词显示。",
              )}
            </p>
          )}
          <div className="actions left result-options">
            <label>
              <input
                type="checkbox"
                checked={online.hideBlocked}
                onChange={(e) => change({ hideBlocked: e.target.checked })}
              />
              {t("Hide known conflicts", "隐藏明确冲突")}
            </label>
            <label>
              <input
                type="checkbox"
                checked={online.unsaved}
                onChange={(e) => change({ unsaved: e.target.checked })}
              />
              {t("Not saved yet", "只看未加入")}
            </label>
            <button
              className="link"
              onClick={() =>
                change({
                  query: "",
                  location: "",
                  scope: "smart",
                  hideBlocked: false,
                  unsaved: false,
                  limit: 20,
                })
              }
            >
              {t("Clear filters", "清除筛选")}
            </button>
          </div>
          {!filtered.length && !busy && (
            <p>
              {t(
                "No matches. Remove a term, widen to full text or try another source.",
                "没有匹配项。试试减少关键词、改为含全文，或选择其他来源。",
              )}
            </p>
          )}
          {filtered.slice(0, limit).map(({ j, hit, saved, fit }) => (
            <article key={j.id} className="posting">
              <div className="posting-head">
                <Logo name={j.company || "?"} />
                <div className="grow">
                  <h3>{j.title}</h3>
                  <div>
                    {j.company} ·{" "}
                    {j.location || t("Location unspecified", "地点未注明")}
                  </div>
                </div>
                {saved ? (
                  <button onClick={() => go("job/" + saved.id)}>
                    {t("Open saved job", "打开已加入职位")}
                  </button>
                ) : (
                  <button
                    className="soft"
                    onClick={() =>
                      save((latest: any) => ({
                        ...latest,
                        started: true,
                        jobs: merge(latest.jobs, [j]),
                      }))
                    }
                  >
                    <Bookmark />
                    {t("Add to my jobs", "加入我的职位")}
                  </button>
                )}
              </div>
              <FitLine fit={fit} t={t} />
              {!!hit.body.length && (
                <small>
                  {t("Matched in description", "正文命中")} ·{" "}
                  {hit.body.join(", ")}
                </small>
              )}
              <div className="posting-foot">
                <details>
                  <summary>{t("Description", "岗位描述")}</summary>
                  <pre>
                    {j.jd ||
                      t(
                        "Read the original listing for details.",
                        "请查看原职位详情。",
                      )}
                  </pre>
                </details>
                {!demo && safe(j.url) && (
                  <a target="_blank" rel="noreferrer" href={j.url}>
                    {j.platform === "arbeitnow"
                      ? "Arbeitnow"
                      : t("Employer posting", "查看原职位")}{" "}
                    <ArrowUpRight />
                  </a>
                )}
              </div>
            </article>
          ))}
          {filtered.length > limit && (
            <button onClick={() => change({ limit: limit + 20 })}>
              {t("Show more", "显示更多")}
            </button>
          )}
        </>
      )}
      <div className="actions left spaced">
        <button onClick={() => go("jobs")}>{t("My jobs", "我的职位")}</button>
        {!demo && (
          <button onClick={() => go("sources")}>
            {t("Paste a job or watch a board", "粘贴职位或订阅招聘板")}
          </button>
        )}
      </div>
    </div>
  );
}
