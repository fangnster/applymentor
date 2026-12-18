import { Progress } from "./Mentor";
import { Capabilities } from "./Capabilities";
import React, { useState as use, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  BriefcaseBusiness,
  Columns3,
  UserRound,
  Sprout,
  Settings,
  Search,
  Bell,
  Sparkles,
  ChevronRight,
  CalendarDays,
  Plus,
  BookOpen,
  ArrowRight,
  Globe,
  Sun,
  Moon,
  Mail,
  RotateCcw,
  PanelLeft,
  Check,
  Clock,
  ExternalLink,
} from "lucide-react";
import {
  Site,
  Brand,
  Support,
  WorkspaceSupport,
  Field,
  Library,
  Logo,
  api,
  local,
  download,
  safe,
} from "./common";
import { blank, seed, evaluate, merge, pack, ics, nextAction } from "./domain";
import { Profile, Sources, SettingsPage, Assistant, Growth } from "./panels";
import { Detail } from "./detail";
import "./style.css";
import { SearchPage } from "./Search";
import { Discover, initialOnline, fromPreset } from "./Discover";
import { normalizeInterviews } from "./Interviews";
import AI from "./AI";
import Connections from "./Connections";
import Recruiter, { StartWorkspace, lastWorkspace } from "./Recruiter";
import { Opening } from "./Opening";
const WebSeeker = React.lazy<typeof import("./WebSeeker").default>(() =>
  import("./WebSeeker").catch(() => ({
    default: ({ zh }: { zh: boolean }) => <Opening zh={zh} failed />,
  })),
);
const pages = ["today", "jobs", "applications", "profile", "growth"],
  icons = [House, BriefcaseBusiness, Columns3, UserRound, Sprout];
const names = ["Today", "Jobs", "Applications", "Profile", "Growth"],
  cn = ["今天", "职位", "申请", "档案", "成长"];
const now = () => new Date().toISOString();
function preference(key: string, value?: string) {
  try {
    if (value !== undefined) localStorage.setItem(key,value);
    return localStorage.getItem(key);
  } catch { return null; }
}
function Root() {
  const [outdated, flag] = use(false);
  useEffect(() => {
    if (!local || location.hash.startsWith("#/web-")) return;
    const script = document
      .querySelector('script[type="module"][src*="assets/index-"]')
      ?.getAttribute("src");
    if (!script) return;
    const check = async () => {
      if (location.hash.startsWith("#/web-")) return;
      try {
        const r = await fetch("/", { cache: "no-store" });
        if (r.ok && !(await r.text()).includes(script)) flag(true);
      } catch {
        /* Keep the open workspace usable while offline. */
      }
    };
    addEventListener("focus", check);
    addEventListener("hashchange", check);
    return () => {
      removeEventListener("focus", check);
      removeEventListener("hashchange", check);
    };
  }, []);
  const requestedLanguage = new URLSearchParams(location.search).get("lang");
  const [hash, H] = use(location.hash),
    [zh, Z] = use(
      (
        (requestedLanguage === "zh" || requestedLanguage === "en"
          ? requestedLanguage
          : null) ||
        preference("language") ||
        navigator.language
      )
        .toLowerCase()
        .startsWith("zh"),
    ),
    [dark, D] = use(preference("theme") === "dark");
  useEffect(() => {
    const change = () => {
      H(location.hash);
      const lang = new URLSearchParams(location.search).get("lang");
      if (lang === "en" || lang === "zh") Z(lang === "zh");
    };
    addEventListener("popstate", change);
    addEventListener("hashchange", change);
    return () => {
      removeEventListener("hashchange", change);
      removeEventListener("popstate", change);
    };
  }, []);
  const [, route = "", rawPage, id] = hash.split("/");
  const page = (rawPage || "today").split("?")[0].toLowerCase();
  useEffect(() => {
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", tDescription(zh));
    document.documentElement.lang = zh ? "zh-CN" : "en";
    document.title = zh
      ? "千里策 · 开源猎头与求职工作台 | ApplyMentor"
      : "ApplyMentor · Technical recruiting and job search";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    if (
      hash === "#/demo/job/demo0" &&
      new URLSearchParams(location.search).get("exercise") === "retry"
    ) {
      const section = document.getElementById("section-practice");
      section?.focus();
      section?.scrollIntoView();
      return;
    }
    if (route === "features" || route === "capabilities")
      document.getElementById(route)?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [hash, zh, dark]);
  const t = (a: string, b: string) => (zh ? b : a),
    props = {
      t,
      zh,
      toggle: () => {
        preference("language",zh ? "en" : "zh");
        const url = new URL(location.href);
        url.searchParams.set("lang", zh ? "en" : "zh");
        if (
          route === "demo" &&
          ["developer", "tech", "retail"].includes(
            url.searchParams.get("case") || "",
          )
        ) {
          url.searchParams.set("case", zh ? "tech" : "developer");
          if (page === "job" && !/^demo[0-2]$/.test(id || ""))
            url.hash = "/demo/discover";
          location.assign(url.toString());
          return;
        }
        history.replaceState(history.state, "", url);
        Z(!zh);
      },
      dark,
      theme: () => {
        preference("theme",dark ? "light" : "dark");
        D(!dark);
      },
      route,
      page,
      id,
    };
  useEffect(() => {
    if (!["app", "demo", "recruit", "demo-recruit"].includes(route)) return;
    if (!route.startsWith("demo") && !local) return;
    sessionStorage.setItem("applymentor.last.#/" + route, hash);
    if (local && !route.startsWith("demo"))
      localStorage.setItem("applymentor.mode", route);
  }, [hash, route]);
  if (route === "try" || (route === "start" && !local)) return <Site {...props}/>;
  if (route === "start") return <StartWorkspace {...{ t, zh, local }} />;
  if (route === "web-seeker")
    return <React.Suspense fallback={<Opening zh={zh} />}><WebSeeker zh={zh} toggle={props.toggle} /></React.Suspense>;
  if (route === "web-recruit" || route === "demo-recruit" || (route === "recruit" && local))
    return (
      <Recruiter
        key={route}
        {...props}
        hash={hash}
        demo={route === "demo-recruit"}
        web={route === "web-recruit"}
      />
    );
  if (route === "demo" || (route === "app" && local))
    return (
      <>
        {outdated && (
          <div role="alert" className="warning">
            {t(
              "Update available. Save drafts before reloading.",
              "发现新版本，请保存草稿后刷新。",
            )}{" "}
            <button onClick={() => location.reload()}>
              {t("Reload", "刷新")}
            </button>
          </div>
        )}
        <Workspace
          key={
            route +
            (route === "demo" &&
            !new URLSearchParams(location.search).has("case")
              ? zh
                ? "zh"
                : "en"
              : "")
          }
          {...props}
          demo={route === "demo"}
        />
      </>
    );
  if ((route === "app" || route === "recruit") && !local)
    return (
      <main className="reading">
        <Brand zh={zh} />
        <h1>{t("Local workspace required", "请使用本地工作台")}</h1>
        <p>
          {t(
            "This link opens the installed app. To work in the browser instead, choose a workspace. Local installation data will stay separate.",
            "这个链接用于本机安装版。也可选择下面的免安装工作台，安装版资料不会自动带入网页。",
          )}
        </p>
        <div className="actions">
          <a className="btn primary" href="#/web-recruit">{t("Recruiter workspace", "猎头工作台")}</a>
          <a className="btn" href="#/web-seeker">{t("Job seeker workspace", "求职工作台")}</a>
        </div>
        <a href="#/install">{t("Install locally", "本地安装")}</a>
      </main>
    );
  return <Site {...props} />;
}
const tDescription = (zh: boolean) =>
  zh
    ? "千里策是本地开源的技术人才寻访与求职工作台。猎头从 arXiv 论文和 GitHub 代码贡献找人、核对依据和跟进，求职者找岗位、改简历、跟踪投递、练面试。简历无需上传，AI 可选。"
    : "ApplyMentor helps recruiters find candidates via arXiv and GitHub. Job seekers find jobs, tailor résumés, track applications and practise interviews locally.";
function retryExample(n: number) {
  const sample = seed(n === 4 ? 4 : 0);
  sample.jobs[0].jd = "APIs. " + sample.jobs[0].jd;
  return sample;
}
function Workspace(props: any) {
  const { demo, preview, page, id, t, zh, toggle, dark, theme } = props;
  // Explicit public tours keep independent drafts even when opened in the same tab.
  const scenario = new URLSearchParams(location.search).get("case");
  const challenge =
    new URLSearchParams(location.search).get("exercise") === "retry";
  const slot = challenge
    ? "fiction.retry." + scenario
    : scenario === "developer" || scenario === "retail" || scenario === "tech"
      ? "fiction." + scenario
      : "fiction.default." + (zh ? "zh" : "en");
  const initialCase =
    scenario === "developer"
      ? 4
      : scenario === "retail"
        ? 3
        : scenario === "tech"
          ? 0
          : zh
            ? 3
            : 0;
  const [s, S] = use<any>(() =>
      demo
        ? preview
          ? seed(zh ? 4 : 0)
          : JSON.parse(sessionStorage.getItem(slot) || "null") ||
            (challenge ? retryExample(initialCase) : seed(initialCase))
        : null,
    ),
    [error, E] = use(""),
    [busy, B] = use(false),
    [menu, M] = use(false),
    [filters, setFilters] = use({}),
    [online, setOnline] = use(() => {
      const track = new URLSearchParams(location.search).get("focus") || "";
      return {
        ...initialOnline(),
        track: demo && ["data", "apps", "core"].includes(track) ? track : "",
      };
    }),
    [filter, F] = use(""),
    [saved, V] = use("");
  const queue = useRef(Promise.resolve()),
    rev = useRef(0),
    current = useRef(s),
    etag = useRef(""),
    epoch = useRef(0);
  const generation = epoch.current;
  const stateRequest = async (method = "GET", body?: any) => {
    const res = await fetch(
      method === "RESTORE" ? "/api/v1/restore" : "/api/v1/state",
      {
        method: method === "RESTORE" ? "POST" : method,
        headers: {
          "Content-Type": "application/json",
          ...(method === "GET" ? {} : { "If-Match": etag.current }),
        },
        body: body ? JSON.stringify(body) : undefined,
      },
    );
    if (!res.ok)
      throw Error(
        res.status === 409
          ? t(
              "Another tab changed these records. Export your unsaved workspace in Settings before reloading.",
              "其他标签页已修改数据，请先在设置中导出未保存的工作台再刷新。",
            )
          : await res.text(),
      );
    etag.current = res.headers.get("ETag") || "";
    return res.json();
  };
  const clear = async () => {
    await queue.current;
    await stateRequest("DELETE");
    epoch.current++;
    V("");
    location.replace("#/app");
    location.reload();
  };
  const go = (p: string) => {
    M(false);
    if (p === "search")
      document
        .querySelector<HTMLInputElement>('main input[type="search"]')
        ?.focus();
    location.hash = "/" + (demo ? "demo" : "app") + "/" + p;
  };
  useEffect(() => {
    if (!demo)
      stateRequest()
        .then((x) => {
          setOnline(fromPreset(x.searchPreset));
          current.current = { ...blank(), ...x };
          S(current.current);
        })
        .catch((e) => E(String(e)));
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!preview && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        go("search");
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  const save = (value: any) => {
    if (generation !== epoch.current) return;
    const next = typeof value === "function" ? value(current.current) : value;
    current.current = next;
    S(next);
    E("");
    if (demo) {
      sessionStorage.setItem(slot, JSON.stringify(next));
      return;
    }
    const n = ++rev.current;
    V(t("Saving…", "保存中…"));
    queue.current = queue.current
      .then(() => (n === rev.current ? stateRequest("PUT", next) : undefined))
      .then(() => {
        if (n === rev.current) V(t("Saved locally", "已保存在本机"));
      })
      .catch((e) => {
        E(String(e));
        V(t("Unsaved · keep this tab open", "未保存，请勿关闭"));
      });
  };
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (
        saved &&
        saved !== t("Saved locally", "已保存在本机") &&
        !["Saved locally", "已保存在本机"].includes(saved)
      ) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [saved]);
  const run = async (fn: () => any) => {
    B(true);
    E("");
    try {
      await fn();
    } catch (e) {
      E(String(e));
      window.scrollTo(0, 0);
    } finally {
      B(false);
    }
  };
  const ready = !!s;
  useEffect(() => {
    if (!ready || demo) return;
    let active = true,
      checking = false;
    const sync = async () => {
      if (checking) return;
      checking = true;
      try {
        const cursor = current.current.scanCursors?.last || "0";
        const { items } = await api(
          "inbox?after=" + encodeURIComponent(cursor),
        );
        if (active && items.length)
          save((latest) => ({
            ...latest,
            jobs: merge(
              latest.jobs,
              items.map((x) => x.job),
            ),
            scanCursors: { last: String(items.at(-1).seq) },
          }));
      } catch {
        if (active)
          E(
            t(
              "Could not refresh watched jobs. Check the local service.",
              "无法刷新订阅职位，请检查本地服务。",
            ),
          );
      } finally {
        checking = false;
      }
    };
    sync();
    const timer = setInterval(() => {
      sync();
      S({ ...current.current });
    }, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [ready, demo, generation]);
  if (!s)
    return (
      <main className="reading">
        <Brand zh={zh} />
        <p>{error || t("Opening workspace…", "正在打开…")}</p>
        {error && (
          <a href="#/install">
            {t("Start the local server first", "请先启动本地服务")}
          </a>
        )}
      </main>
    );
  const edit = (j: any, patch: any, event?: string) =>
    save((latest) => ({
      ...latest,
      jobs: latest.jobs.map((x) =>
        x.id !== j.id
          ? x
          : {
              ...x,
              ...patch,
              ...(event
                ? { events: [...(x.events || []), now() + " · " + event] }
                : {}),
            },
      ),
    }));
  const grade = (j: any, g = evaluate(j, s).grade) => {
    return (
      g +
      " · " +
      (zh
        ? ["优先", "值得申请", "待核实", "补充证据", "暂缓"]
        : ["Prioritize", "Consider", "Verify", "Build evidence", "Pass"])[
        "ABCDE".indexOf(g)
      ]
    );
  };
  const reset = (n = 0) => {
    save(seed(n));
    go("today");
  };
  const ctx = {
    ...props,
    s,
    save,
    go,
    run,
    edit,
    grade,
    reset,
    queue,
    clear,
    restore: async (v: any) => {
      await queue.current;
      const result = await stateRequest("RESTORE", { version: 1, state: v });
      epoch.current++;
      setFilters({});
      setOnline(fromPreset(v.searchPreset));
      current.current = v;
      S(v);
      V(t("Saved locally", "已保存在本机"));
      alert(
        result.snapshot
          ? t(
              "Restored. Previous workspace saved at ",
              "恢复成功。原工作台快照保存在 ",
            ) + result.snapshot
          : t("Restored", "已恢复"),
      );
    },
  };
  const selected = s.jobs.find((j) => j.id === id),
    job = selected && normalizeInterviews(selected),
    apps = s.jobs.filter((j) => !["New", "Archived"].includes(j.status)),
    upcoming = apps
      .map((j) => normalizeInterviews(j))
      .filter((j) => j.when && Date.parse(j.when) > Date.now())
      .sort((a, b) => Date.parse(a.when) - Date.parse(b.when))[0];
  const row = (j: any, label?: string, badge?: string) => {
    const g = evaluate(j, s).grade;
    return (
      <button className="row" key={j.id} onClick={() => go("job/" + j.id)}>
        <Logo name={j.company} />
        <span className="grow">
          <b>
            {j.company} · {j.title}
          </b>
          <small>{label || j.location}</small>
        </span>
        <span className={"pill g" + g}>
          {badge || reminder(j) || grade(j, g)}
        </span>
        <ChevronRight />
      </button>
    );
  };
  const reminder = (j: any) =>
    ({
      follow: t(
        "Review follow-up · check recent replies first",
        "检查近期回复，再决定是否跟进",
      ),
      verify: t("Check receipt before retrying", "重试前核实回执"),
      interview: t("Interview within 24 hours", "24 小时内有面试"),
    })[nextAction(j)];
  const priorities = s.jobs
    .map((j) => normalizeInterviews(j))
    .filter(
      (j) =>
        (j.decision !== "pass" ||
          j.submitted ||
          nextAction(j) ||
          !["New", "Saved", "Preparing", "Review"].includes(j.status)) &&
        !["Archived", "Rejected", "Withdrawn", "Accepted"].includes(j.status),
    )
    .sort(
      (a, b) =>
        Number(!!nextAction(b)) - Number(!!nextAction(a)) ||
        Number(!!b.when) - Number(!!a.when) ||
        Number(a.status === "New") - Number(b.status === "New"),
    );
  const groups = [
    ["Saved", "Preparing", "Review"],
    ["Applied", "Uncertain"],
    ["Interview", "Screen", "Assessment"],
    ["Offer", "Accepted"],
    ["Rejected", "Withdrawn"],
  ];
  const labels = zh
    ? ["准备中", "已申请 / 待核实", "面试 / 笔试", "录用", "结束"]
    : ["Preparing", "Applied / pending", "Interviewing", "Offer", "Closed"];
  const stage = (x: string) =>
    zh
      ? {
          New: "新发现",
          Saved: "已收藏",
          Preparing: "准备中",
          Review: "待审核",
          Applied: "已申请",
          Uncertain: "待核实",
          Interview: "面试",
          Screen: "初筛",
          Assessment: "笔试",
          Offer: "录用",
          Accepted: "已接受",
          Rejected: "已拒绝",
          Withdrawn: "已撤回",
          Archived: "已归档",
        }[x] || x
      : x;
  const nav = (p: string, I: any, label: string) => (
    <button
      key={p}
      aria-current={page === p ? "page" : undefined}
      className={page === p ? "active" : ""}
      onClick={() => {
        F("");
        go(p);
      }}
    >
      <I />
      {label}
    </button>
  );
  const title = s.profile.name.split(" ")[0];
  const today = () => (
    <>
      <h1>
        {title
          ? (preview || demo
              ? t("Good morning, ", "早上好，")
              : t("Welcome, ", "你好，")) + title
          : t("Your next move", "下一步")}
      </h1>
      <p>{t("Here’s what to focus on today.", "今天优先处理这些事项。")}</p>
      {!preview && (
        <Progress
          jobs={s.jobs}
          t={t}
          demo={demo}
          open={(group) => {
            setFilters({ ...filters, jobs: { group, q: "", status: "" } });
            go("jobs");
          }}
        />
      )}
      <div className="grid">
        <section>
          <h3>
            {t("Today’s priorities", "今日重点")}{" "}
            <span className="count">{priorities.slice(0, 3).length}</span>
          </h3>
          <div className="box rows">
            {priorities
              .slice(0, 3)
              .map((j) =>
                row(
                  j,
                  reminder(j) ||
                    (j.status === "Interview"
                      ? t("Prepare for the interview", "准备面试")
                      : j.status === "Applied"
                        ? t(
                            "Check for replies or plan a follow-up",
                            "检查回复或安排跟进",
                          )
                        : j.status === "Uncertain"
                          ? t(
                              "Check the receipt before retrying",
                              "重试前核实回执",
                            )
                          : t(
                              "Review fit and tailor your résumé",
                              "审核匹配并定制简历",
                            )),
                  stage(j.status),
                ),
              )}
            {!priorities.length && (
              <div className="pad">
                <p>
                  {t(
                    "Start with a job description or a public job board.",
                    "从一份职位描述或公开招聘来源开始。",
                  )}
                </p>
                <button className="primary" onClick={() => go("sources")}>
                  {t("Add first job", "添加第一个职位")}
                </button>
              </div>
            )}
          </div>
          <h3>{t("Quick actions", "快捷操作")}</h3>
          <div className="actions left">
            <button onClick={() => go("sources")}>
              <Plus />
              {t("Add a job", "添加职位")}
            </button>
            <button onClick={() => go("growth")}>
              <Sprout />
              {t("Practice", "练习")}
            </button>
            <button onClick={() => go("library")}>
              <BookOpen />
              {t("Resources", "资源")}
            </button>
          </div>
          <h3>{t("New opportunities", "新机会")}</h3>
          {s.jobs
            .filter((j) => j.status === "New")
            .slice(0, 4)
            .map((j) => row(j))}
        </section>
        <aside>
          <div className="box">
            <div className="spread">
              <b>
                {t("Job pipeline", "申请进度")}{" "}
                <span className="count">{apps.length}</span>
              </b>
              <button
                className="link"
                onClick={() => {
                  F("");
                  go("applications");
                }}
              >
                {t("View all", "全部")} →
              </button>
            </div>
            {groups.map((g, i) => (
              <button
                className="stat"
                key={i}
                onClick={() => {
                  F(String(i));
                  go("applications");
                }}
              >
                <i
                  style={{
                    background: [
                      "#9764ef",
                      "#6488ff",
                      "#e7a32e",
                      "#35ba80",
                      "#aeb4c0",
                    ][i],
                  }}
                />
                {labels[i]}
                <span className="grow" />
                {apps.filter((j) => g.includes(j.status)).length}
                <ChevronRight />
              </button>
            ))}
          </div>
          <div className="box">
            <b>{t("Upcoming interview", "下一场面试")}</b>
            {upcoming ? (
              <>
                <div className="line spaced">
                  <Logo name={upcoming.company} />
                  <span>
                    <b>{upcoming.company}</b>
                    <small>{new Date(upcoming.when).toLocaleString()}</small>
                  </span>
                </div>
                <button
                  className="soft"
                  onClick={() => go("job/" + upcoming.id)}
                >
                  <BookOpen />
                  {t("Prepare for interview", "准备面试")}
                </button>
              </>
            ) : (
              <p>
                {t(
                  "Confirmed interviews will appear here.",
                  "确认面试后将在此显示。",
                )}
              </p>
            )}
          </div>
        </aside>
      </div>
    </>
  );
  const guide = demo && !preview && !s.hideGuide && page === "today";
  return (
    <div className={"shell " + (preview ? "preview" : "")}>
      <aside className={"rail " + (menu ? "shown" : "")}>
        <Brand zh={zh} />
        <div className="rail-navigation">
          {!preview && (
            <a
              className="community-link"
              href={lastWorkspace(demo, true)}
              onClick={(e) => {
                if (
                  !demo &&
                  saved &&
                  !["Saved locally", "已保存在本机"].includes(saved)
                ) {
                  e.preventDefault();
                  E(
                    t(
                      "Finish saving your changes before switching.",
                      "请先保存当前修改，再切换工作台。",
                    ),
                  );
                }
              }}
            >
              {t("Switch to recruiter", "切换到猎头工作台")} →
            </a>
          )}
          {!preview && !demo && (
            <a href="#/web-seeker" className="community-link" onClick={e => {
              if (saved && !["Saved locally", "已保存在本机"].includes(saved)) {
                e.preventDefault();
                E(t("Save first.", "请先保存当前修改。"));
              }
            }}>
              {t("Online job search", "联网求职")} →
            </a>
          )}
          {pages.map((p, i) => nav(p, icons[i], (zh ? cn : names)[i]))}
          <hr />
          {nav(
            "discover",
            Globe,
            demo ? t("Sample search", "模拟找职位") : t("Discover", "找新职位"),
          )}
          {nav("library", BookOpen, t("Resources", "资源库"))}
          {!preview && nav("assistant", Sparkles, t("Ask", "助手"))}
          {nav("ai", Sparkles, t("AI & budget", "模型与预算"))}
          {!demo && nav("connections", Mail, t("Connections", "外部连接"))}
          {!preview && (
            <a className="community-link" href="#/community">
              {t("Stories & roadmap", "经验广场与计划")} →
            </a>
          )}
        </div>
        {!preview && <WorkspaceSupport t={t} />}
        {nav("settings", Settings, t("Settings", "设置"))}
      </aside>
      <div className="body">
        <header className="bar">
          <button className="mobile" aria-label="Menu" onClick={() => M(!menu)}>
            <PanelLeft />
          </button>
          {demo && !preview && (
            <>
              <strong className="demo">
                {t("Demo · fictional data", "演示 · 虚构数据")}
              </strong>
              <button
                title="Reset demo"
                aria-label="Reset demo"
                onClick={() => reset(s.demoIndex)}
              >
                <RotateCcw />
              </button>
              <a href="#/install">{t("Install", "安装")} ↗</a>
            </>
          )}
          <small className="save-status" aria-live="polite">
            {saved}
          </small>
          <div className="grow" />
          {!preview && <Support t={t} mobile />}
          <button aria-label="Search" onClick={() => go("search")}>
            <Search />
            <span className="wide">
              {t("Search workspace", "搜索工作台")}　⌘ K
            </span>
          </button>
          {!preview && (
            <>
              <button onClick={toggle}>{zh ? "EN" : "中"}</button>
              <button aria-label="Theme" onClick={theme}>
                {dark ? <Sun /> : <Moon />}
              </button>
            </>
          )}
          <button
            aria-label="Tasks"
            className="plain"
            onClick={() => go("tasks")}
          >
            <Bell />
          </button>
          <button
            aria-label="Profile"
            className="avatar"
            onClick={() => go("profile")}
          >
            {title?.[0] || "+"}
          </button>
        </header>
        <main className="work" key={page + id}>
          {error && (
            <div role="alert" className="warning">
              {error}{" "}
              {["Unsaved · keep this tab open", "未保存，请勿关闭"].includes(
                saved,
              ) && (
                <button onClick={() => save(s)}>
                  {t("Retry save", "重试保存")}
                </button>
              )}
            </div>
          )}
          {busy && <p role="status">{t("Working…", "处理中…")}</p>}
          {guide && (
            <div className="notice spread">
              <span>
                {s.demoIndex === 4
                  ? t(
                      "Compare two remote Go jobs. Check eligibility before rehearsing the retry question in English.",
                      "同样写 Go，为什么一个远程岗位不适合住在深圳的陈屿？核对地域后，用英语练一次接口重试题。",
                    )
                  : s.demoIndex === 3
                    ? t(
                        "Try the retail case. Select evidence, save a résumé and practice explaining a change in returns.",
                        "用林晓的虚构经历试一次。挑选与电商运营相关的经历，保存简历，再练习解释退货率为什么变化。",
                      )
                    : t(
                        "Try the 3-minute tour. Start with a remote role that has a location restriction.",
                        "三分钟体验。从一个有地域限制的远程岗位开始。",
                      )}
              </span>
              <button
                className="primary"
                onClick={() =>
                  go(s.demoIndex === 3 ? "job/demo0" : "job/demo1")
                }
              >
                {t("Start tour", "开始体验")} →
              </button>
              <button onClick={() => save({ ...s, hideGuide: true })}>
                {t("Explore freely", "自由体验")}
              </button>
            </div>
          )}
          {!demo && !s.started && page === "today" ? (
            <div className="welcome">
              <h1>{t("Start your job search", "开始求职")}</h1>
              <p>
                {t(
                  "Start with recent V2EX threads or international employer boards. You can also paste one role you already found. No résumé or AI key is needed to start.",
                  "先搜 V2EX 中文招聘帖或海外开发团队，也可以直接粘贴已找到的岗位。开始时无需导入简历或配置 AI 密钥。",
                )}
              </p>
              <button className="primary" onClick={() => go("discover")}>
                {t("Find live jobs", "在线找职位")}
              </button>{" "}
              <button onClick={() => go("sources")}>
                {t("Check one posting", "先判断一个岗位值不值得投")}
              </button>
              <p>
                {t(
                  "Paste a posting you already have. Check restrictions first, then add one real example. No résumé file is needed to start.",
                  "粘贴你正在考虑的招聘信息，先核对硬性条件，再补充一段真实经历。开始时无需导入整份简历。",
                )}
              </p>
              <Capabilities t={t} compact />
              <button onClick={() => go("profile")}>
                {t("Build my profile", "建立档案")}
              </button>{" "}
              <a className="btn" href="#/demo">
                {t("Try fictional data", "体验虚构案例")}
              </a>
            </div>
          ) : page === "today" ? (
            today()
          ) : page === "job" && job ? (
            <Detail key={job.id} {...ctx} j={job} stage={stage} />
          ) : page === "profile" ? (
            <Profile {...ctx} />
          ) : page === "sources" ? (
            <Sources {...ctx} />
          ) : page === "ai" && !demo ? (
            <AI {...ctx} />
          ) : page === "settings" ? (
            <SettingsPage {...ctx} />
          ) : page === "assistant" ? (
            <Assistant {...ctx} />
          ) : page === "growth" ? (
            <Growth {...ctx} />
          ) : page === "library" ? (
            <Library {...ctx} />
          ) : page === "connections" && !demo ? (
            <Connections
              stage={stage}
              initialJobId={id}
              state={s}
              save={save}
              zh={zh}
            />
          ) : page === "applications" ? (
            <>
              <div className="spread">
                <h1>{t("Applications", "申请管理")}</h1>
                <button onClick={() => F("")}>
                  {t("All stages", "全部阶段")}
                </button>
              </div>
              <p>
                {t("Confirmed submissions", "确认投递")} ·{" "}
                {s.jobs.filter((j) => j.submitted).length}　
                {t("Interviews recorded", "已登记面试")} ·{" "}
                {s.jobs.reduce(
                  (n, j) => n + normalizeInterviews(j).interviews.length,
                  0,
                )}
                　{t("Current offers", "当前 Offer")} ·{" "}
                {s.jobs.filter((j) => j.status === "Offer").length}
              </p>
              <p>
                {t(
                  "Open a role for documents, messages, interviews and its timeline.",
                  "打开职位查看材料、邮件、面试和时间线。",
                )}
              </p>
              <div className="board">
                {groups.map((g, i) =>
                  filter === "" || filter === String(i) ? (
                    <section key={i}>
                      <h3>{labels[i]}</h3>
                      {apps
                        .filter((j) => g.includes(j.status))
                        .map((j) => row(j, j.title, stage(j.status)))}
                    </section>
                  ) : null,
                )}
              </div>
            </>
          ) : page === "discover" ? (
            <Discover {...ctx} online={online} setOnline={setOnline} />
          ) : ["jobs", "tasks", "search"].includes(page) ? (
            <SearchPage
              {...ctx}
              page={page}
              row={row}
              stage={stage}
              priorities={priorities}
              setOnline={setOnline}
              filters={filters}
              setFilters={setFilters}
            />
          ) : demo && ["ai", "connections"].includes(page) ? (
            <>
              <h1>
                {page === "ai"
                  ? t("AI & budget", "模型与预算")
                  : t("Connections", "外部连接")}
              </h1>
              <p>
                {t(
                  "The fictional demo cannot use credentials or live services. Open the local workspace to continue.",
                  "虚构演示不接收密钥，也不连接真实服务。请进入本地工作台。",
                )}
              </p>
              <a
                className="btn primary"
                href={
                  "http://127.0.0.1:8765/?lang=" +
                  (zh ? "zh" : "en") +
                  "#/app/" +
                  page
                }
              >
                {t("Open local workspace", "打开本地工作台")}
              </a>{" "}
              <a href="#/install">{t("Install locally", "本地安装")}</a>
            </>
          ) : (
            <>
              <h1>
                {page === "job"
                  ? t("Job unavailable", "找不到该职位")
                  : t("Page unavailable", "找不到该页面")}
              </h1>
              <p>
                {t(
                  "Check the address or reload to get the latest interface.",
                  "请检查地址，或刷新以加载最新界面。",
                )}
              </p>
              <button onClick={() => go("today")}>{t("Today", "今天")}</button>
              <button onClick={() => location.reload()}>
                {t("Reload", "刷新")}
              </button>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<Root />);
