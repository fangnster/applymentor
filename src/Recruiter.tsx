import { deferredPanel, BackupInput, WorkspaceNotice } from "./WorkspaceUI";
import { readBackup } from "./workspaceFiles";
import { rememberFocus } from "./roleFocus";
import { assignmentFocus, RecruitTrail } from "./RecruitNavigation";
import { lastWorkspace } from "./lastWorkspace";
import { Opening } from "./Opening";
import { PublicHeader, WorkspaceHelp } from "./PublicUI";
import {
  webBase,
  browserWorkspace,
  emptyRecruiting,
  forgetWorks,
  StaleWorkspace,
  InvalidRecords,
  validRecruiting,
  backupLimit,
} from "./webRecruit";
import {
  PanelLeft,
  RotateCcw,
  BriefcaseBusiness,
  Search,
  Users,
  CalendarClock,
  Settings,
  Sun,
  Moon,
  Bell,
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { Brand, download, Support, WorkspaceSupport } from "./common";
import { type RecruitingState, today, recruiterExample, due } from "./recruiting";
import "./recruiter.css";
export { takeRecruitDraft } from "./QuickSourcing";
import { QuickSourcing } from "./QuickSourcing";

const RoleForm = deferredPanel(() => import("./RecruitDetails").then(m => m.RoleForm));
const SearchRole = deferredPanel(() => import("./RecruitDetails").then(m => m.SearchRole));
const Outreach = deferredPanel(() => import("./RecruitDetails").then(m => m.Outreach));
const Contacts = deferredPanel(() => import("./RecruitDetails").then(m => m.Contacts));
const RemoteSearch = deferredPanel(() => import("./RecruitChannels").then(m => m.RemoteSearch));
const Channels = deferredPanel(() => import("./RecruitChannels").then(m => m.Channels));

const RecruitDemoFeedback = React.lazy(() =>
  import("./Feedback")
    .then(({ RecruitDemoFeedback }) => ({ default: RecruitDemoFeedback }))
    .catch(() => ({ default: ({ t }) => <small>{t("Feedback unavailable", "反馈暂不可用")}</small> })),
);

type T = (en: string, zh: string) => string;
type Save = (s: RecruitingState) => Promise<boolean>;
const sessionKey = "applymentor.recruiting.demo.v1";

function ShareRole({ t }: { t: T }) {
  const [status, setStatus] = useState<"copied" | "manual">();
  const link =
    "https://fangnster.github.io/applymentor/" +
    t("?lang=en", "?lang=zh") + "#/demo-recruit/role/inference";
  return (
    <div className="rec-share">
      <button
        type="button"
        className="plain"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(link);
            setStatus("copied");
          } catch {
            setStatus("manual");
          }
        }}
      >
        {status === "copied"
          ? t("Sample link copied", "已复制示例链接")
          : t("Copy sample link", "复制示例链接")}
      </button>
      {status === "manual" && (
        <label>
          {t("Copy this public link", "请手动复制公开链接")}
          <input readOnly value={link} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </div>
  );
}

// Only localize built-in values. Preserve all authored notes, leads and drafts.
function loadDemo(zh: boolean) {
  const raw = sessionStorage.getItem(sessionKey);
  const sample = recruiterExample(zh);
  if (!raw) return sample;
  const saved: RecruitingState = JSON.parse(raw);
  const other = recruiterExample(!zh);
  const role = saved.roles.find((r) => r.id === "inference");
  if (role) {
    if (role.title === other.roles[0].title) role.title = sample.roles[0].title;
    if (role.task === other.roles[0].task) role.task = sample.roles[0].task;
  }
  const lin = saved.contacts.find((c) => c.id === "lin");
  if (lin) {
    const original = other.contacts[0],
      translated = sample.contacts[0];
    if (lin.name === original.name) lin.name = translated.name;
    if (lin.channel === original.channel) lin.channel = translated.channel;
    for (const item of lin.evidence) {
      if (
        item.source === original.evidence[0].source &&
        item.excerpt === original.evidence[0].excerpt
      ) {
        item.source = translated.evidence[0].source;
        item.excerpt = translated.evidence[0].excerpt;
      }
    }
  }
  return saved;
}
export function StartWorkspace({
  t,
  zh,
  local,
}: {
  t: T;
  zh: boolean;
  local: boolean;
}) {
  const [checking, C] = useState(local);
  useEffect(() => {
    if (!local) return;
    let active = true;
    const resume = async () => {
      const last = localStorage.getItem("applymentor.mode");
      if (last === "recruit" || last === "app") {
        location.replace(lastWorkspace(false, last === "recruit"));
        return;
      }
      try {
        const resp = await fetch("/api/v1/workspaces");
        if (resp.ok && (await resp.json()).hasApplicant && active) {
          location.replace("#/app");
          return;
        }
      } catch {
        /* Show both choices if storage is offline. */
      }
      if (active) C(false);
    };
    void resume();
    return () => {
      active = false;
    };
  }, [local]);
  return (
    <main className="rec-start">
      <Brand zh={zh} />
      <h1>{t("What brings you here?", "今天想做什么？")}</h1>
      {checking ? (
        <p>{t("Opening workspace…", "正在打开工作台…")}</p>
      ) : (
        <div className="rec-choices">
          <article className="box rec-box">
            <h2>{t("Technical recruiting", "猎头寻访")}</h2>
            <p>
              {t(
                "Check project evidence, draft an introduction and schedule your next conversation.",
                "核对候选人的项目依据，准备开场白，安排下次跟进。",
              )}
            </p>
            <a className="btn primary" href="#/recruit">{t("Find people for a role", "为岗位找人")}</a>
          </article>
          <article className="box rec-box">
            <h2>{t("Job search", "个人求职")}</h2>
            <p>
              {t(
                "Find a role, select relevant projects, tailor a résumé and practise an interview.",
                "从找岗位、挑经历开始，按岗位改简历，再练一轮面试。",
              )}
            </p>
            <a className="btn" href="#/app">{t("Look for work", "找工作")}</a>
            <a className="btn primary" href="#/web-seeker">{t("Online job search", "联网求职")} →</a>
          </article>
        </div>
      )}
    </main>
  );
}
export default function Recruiter({
  t,
  zh,
  demo,
  web = false,
  toggle,
  theme,
  dark,
  hash,
}: {
  t: T;
  zh: boolean;
  demo: boolean;
  web?: boolean;
  toggle: () => void;
  theme: () => void;
  dark: boolean;
  hash: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [hash]);
  const base = web ? webBase : demo ? "#/demo-recruit" : "#/recruit";
  const [, , page = "roles", id, contactId] = hash.split("/");
  const [s, S] = useState<RecruitingState | null>(null),
    [error, E] = useState(""),
    [status, V] = useState(""),
    [busy, B] = useState(false);
  const tag = useRef(""),
    lock = useRef(false);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (demo) {
          S(loadDemo(zh));
          return;
        }
        if (web) {
          const { revision, state } = await browserWorkspace();
          if (active) {
            tag.current = revision;
            S(state);
          }
          return;
        }
        const resp = await fetch("/api/v1/recruiting");
        if (!resp.ok) throw Error();
        const state = await resp.json();
        if (active) {
          tag.current = resp.headers.get("ETag") || "";
          S(state);
        }
      } catch {
        if (active)
          E(
            web
              ? t(
                  "Cannot open browser storage. Check site data permissions and reopen this workspace. Your saved records have not been replaced.",
                  "无法打开浏览器存储，请检查网站数据权限后重新打开工作台。未覆盖原有资料。",
                )
              : t(
                  "Could not open recruiter records. Reload to retry.",
                  "未能打开猎头资料，请刷新重试。",
                ),
          );
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [demo, web, demo && zh]);
  useEffect(() => {
    V("");
  }, [hash]);
  useEffect(() => {
    if (!busy) return;
    const guard = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener("beforeunload", guard);
    return () => removeEventListener("beforeunload", guard);
  }, [busy]);
  const save: Save = async (data) => {
    if (lock.current) return false;
    lock.current = true;
    B(true);
    E("");
    V("");
    try {
      if (demo) sessionStorage.setItem(sessionKey, JSON.stringify(data));
      else if (web) {
        const result = await browserWorkspace({
          revision: tag.current,
          state: data,
        });
        if (!data.roles.length || data.roles.length < (s?.roles.length || 0)) rememberFocus("recruiter", null);
        tag.current = result.revision;
      } else {
        const resp = await fetch("/api/v1/recruiting", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "If-Match": tag.current,
          },
          body: JSON.stringify(data),
        });
        if (resp.status === 409) {
          E(
            t(
              "Another tab changed these records. Copy your edits, then reload.",
              "另一个标签页已更新资料。请先复制当前编辑，再刷新。",
            ),
          );
          return false;
        }
        if (!resp.ok) throw Error();
        tag.current = resp.headers.get("ETag") || "";
      }
      S(data);
      V(
        demo
          ? t("Saved in demo tab", "已保存在演示标签页")
          : web
            ? t("Saved in this browser", "已保存到此浏览器")
            : t("Saved locally", "已保存在本机"),
      );
      return true;
    } catch (err) {
      E(
        err instanceof StaleWorkspace
          ? t(
              "Another tab changed this workspace. Copy your edits and reload.",
              "其他标签页已更新，请复制当前编辑后刷新。",
            )
          : err instanceof InvalidRecords
            ? t(
                "Check required fields, length, dates and consent.",
                "请检查必填内容、长度、日期和披露授权。",
              )
            : web
              ? t(
                  "Could not save. Check site storage permissions and available space. Export your saved data before leaving.",
                  "未保存。请检查浏览器存储权限和空间，离开前请导出已有资料。",
                )
              : t(
                  "Save failed. Check the fields and try again.",
                  "保存失败，请核对字段后重试。",
                ),
      );
      return false;
    } finally {
      lock.current = false;
      B(false);
    }
  };
  async function restoreBackup(file: File) {
    try {
      const b = await readBackup(file, backupLimit);
      if (b.workspace !== "recruiting" || b.version !== 1 || !validRecruiting(b.state))
        throw Error();
      if (
        confirm(t("Replace recruiter records with this backup?", "用这份备份替换当前猎头资料？")) &&
        (await save(b.state))
      ) forgetWorks();
    } catch {
      E(t("Invalid recruiter backup.", "无效的猎头备份。"));
    }
  }
  const role = s?.roles.find((r) => r.id === id),
    contact = s?.contacts.find((c) => c.id === contactId),
    lead = s?.leads.find((l) => l.role === id && l.contact === contactId);
  const activeFocus = role && assignmentFocus(role);
  React.useLayoutEffect(() => {
    if (web && activeFocus && (page === "role" || page === "lead")) rememberFocus("recruiter", activeFocus);
  }, [web, id, activeFocus, page]);
  const follow =
    s?.leads
      .filter((l) => l.stage !== "closed" && l.stage !== "placed" && l.next)
      .sort((a, b) => a.next!.localeCompare(b.next!)) || [];
  useEffect(() => {
    function keySearch(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        location.hash = base + "/sourcing";
      }
    }
    window.addEventListener("keydown", keySearch);
    return () => window.removeEventListener("keydown", keySearch);
  }, [base]);
  const rolesName = t("Search assignments", "寻访岗位"),
    people = t("Contacts", "联系人"),
    tasks = t("Follow-ups", "待跟进");
  const nav = (slug: string, label: string, Icon: typeof Search) => (
    <a
      className={web ? "am-tab" : "btn rail-destination"}
      aria-current={
        page === slug ||
        (slug === "roles" && ["role", "lead", "new"].includes(page))
          ? "page"
          : undefined
      }
      href={base + "/" + slug}
    >
      <Icon aria-hidden="true" />
      {label}
    </a>
  );
  if (web && !s && !error) return <Opening zh={zh} hiring />;
  return (
    <div
      className={web ? "shell recruit am-surface am-recruit" : "shell recruit"}
    >
      {web ? (
        <PublicHeader
          {...{ zh, t, toggle }}
          section="recruit"
        >
          {nav("roles", rolesName, BriefcaseBusiness)}
          {nav("sourcing", t("External search", "外部寻访"), Search)}
          {nav("contacts", people, Users)}
          {nav("follow", tasks, CalendarClock)}
          {nav("backup", t("Data & backup", "数据与备份"), Settings)}
        </PublicHeader>
      ) : (
        <aside
          className={"rail" + (menuOpen ? " shown" : "")}
          aria-label={t("Recruiter navigation", "猎头导航")}
        >
          <Brand zh={zh} />
          <div className="rail-navigation">
            <a className="community-link" href={lastWorkspace(demo, false)}>
              {t("Switch to job seeker", "切换到求职工作台")}{" "}
              <span aria-hidden="true">→</span>
            </a>
          {nav("roles", rolesName, BriefcaseBusiness)}
          {nav("sourcing", t("External search", "外部寻访"), Search)}
          {nav("contacts", people, Users)}
          {nav("follow", tasks, CalendarClock)}
        </div>
        <WorkspaceSupport t={t} />
        {nav("channels", t("Channels", "渠道连接"), Settings)}
      </aside>)}
      <div className="body">
        {!web && <header className="bar">
          <button
            className="mobile"
            aria-expanded={menuOpen}
            aria-label={t("Menu", "菜单")}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <PanelLeft />
          </button>
          {demo ? (
            <>
              <strong className="demo">
                {t("Demo · fictional data", "演示 · 虚构数据")}
              </strong>
              <button
                aria-label={t("Reset demo", "重置演示")}
                title={t("Reset demo", "重置演示")}
                onClick={() => {
                  if (
                    confirm(
                      t(
                        "Reset the fictional recruiter demo in this tab?",
                        "重置本标签页里的虚构猎头案例？",
                      ),
                    )
                  ) {
                    void save(recruiterExample(zh)).then((ok) => {
                      if (ok) location.hash = base;
                    });
                  }
                }}
              >
                <RotateCcw />
              </button>
              <a href="#/install">{t("Install", "安装")} ↗</a>
            </>
          ) : (
            <strong>{t("Recruiter workspace", "猎头工作台")}</strong>
          )}
          {!web && (
            <small className="save-status" role="status">
              {busy ? t("Saving…", "保存中…") : status}
            </small>
          )}
          <div className="grow" />
          <Support t={t} mobile />
          <button
            aria-label={t("Search", "搜索")}
            onClick={() => (location.hash = base + "/sourcing")}
          >
            <Search />
            <span className="wide">
              {t("Search for people", "搜索人选")}　⌘ K
            </span>
          </button>
          <button onClick={toggle} aria-label={zh ? "EN" : "中文"}>
            {zh ? "EN" : "中"}
          </button>
          <button aria-label={t("Theme", "切换主题")} onClick={theme}>
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            className="plain"
            aria-label={t("Follow-up tasks", "跟进待办")}
            onClick={() => (location.hash = base + "/follow")}
          >
            <Bell />
          </button>
          <button
            className="avatar"
            aria-label={t("Open contacts", "查看联系人")}
            onClick={() => (location.hash = base + "/contacts")}
          >
            <Users />
          </button>
        </header>}
        <main className="work rec-layout">
          {web && (
            <WorkspaceHelp t={t} zh={zh} hiring status={busy ? t("Saving…", "保存中…") : status || t("Records stay in this browser · Back up regularly","仅此浏览器保存 · 请定期备份")}>
              <ol>
                <li>{t("Enter a role and check the search terms. For a Shanghai LLM inference role, choose “Find near Shanghai”.","输入岗位，核对公开检索词。找上海大模型推理工程师时，点「上海优先找人」。")}</li>
                <li>{t("Check the author and original work. Use “Check site & CV” on a linked site to compare experience, city and contact links.","核对原文和署名。找到个人站点后，点「核验网站与履历」，对照工作城市、经历和公开联系入口。")}</li>
                <li>{t("The first shortlist action creates a local assignment. Edit the draft and set a follow-up date. Nothing is sent automatically.","首次加入名单会在本机建岗。修改话术，保存跟进日期。系统不会自动发消息。")}</li>
              </ol>
              <small>{t("Export a backup in Data & backup before switching browsers or devices.","换设备或浏览器前，请在「数据与备份」导出备份。")}</small>
            </WorkspaceHelp>
          )}
          {s && !(page === "role" && role && web) && (
            <RecruitTrail {...{base, t}} role={page === "lead" ? role : undefined}
              title={page === "new" ? t("New assignment","新建岗位")
                : page === "contacts" ? people
                : page === "follow" ? tasks
                : page === "sourcing" ? t("External search","外部寻访")
                : page === "channels" ? t("Channels","渠道")
                : page === "backup" ? t("Data & backup","数据与备份")
                : page === "lead" && contact ? t("Review & follow up · ","核实与跟进 · ") + contact.name
                : page === "role" && role ? role.title : rolesName} />
          )}
          {demo && (
            <div className="rec-banner rec-demo">
              <a href={webBase}>{t("Use my own role", "用真实岗位找人")} →</a>
              <span>
                {t(
                  "Fictional demo · use sample details only.",
                  "虚构演示 · 请仅填写虚构资料。",
                )}
              </span>
              <ShareRole key={String(zh)} t={t} />
              <React.Suspense fallback={null}><RecruitDemoFeedback t={t} /></React.Suspense>
            </div>
          )}
          <WorkspaceNotice error={error} scrollToError />
          {!s ? null : (
            <fieldset
              disabled={busy}
              key={page + "/" + (id || "") + "/" + (contactId || "")}
            >
              {web && page === "sourcing" ? (
                <>
                  <h1>{t("Find people", "搜索人选")}</h1>
                  <QuickSourcing {...{s,save,t}} />
                  {s.roles.length>0 && <h2>{t("Resume an assignment","继续已有岗位")}</h2>}
                  {s.roles.map((r) => (
                    <a
                      key={r.id}
                      className="rec-row"
                      href={base + "/role/" + r.id + "/find"}
                    >
                      {r.title} · {r.client} →
                    </a>
                  ))}
                </>
              ) : page === "sourcing" ? (
                <RemoteSearch {...{ s, t, save, base, zh }} />
              ) : page === "channels" && !web ? (
                <Channels {...{ t, demo }} />
              ) : page === "contacts" ? (
                <>
                  {role && (
                    <a href={base + "/role/" + role.id}>
                      ← {t("Return to role", "返回岗位")} · {role.title}
                    </a>
                  )}
                  <a href={base + "/sourcing"}>
                    {t("Find new people online", "去外部渠道找新人")} →
                  </a>
                  <Contacts {...{ s, t, save, web }} />
                </>
              ) : page === "new" ? (
                <>
                  <h1>{t("New search assignment", "新建寻访岗位")}</h1>
                  {web && (
                    <p>
                      {t(
                        "Paste a real brief. Use an alias and omit confidential details. You choose which search terms to send later.",
                        "粘贴真实 JD，建议使用代号并去掉保密信息。下一步由你选择公开检索词。",
                      )}
                    </p>
                  )}
                  <RoleForm
                    web={web}
                    t={t}
                    create={async (r) => {
                      if (await save({ ...s, roles: [...s.roles, r] }))
                        location.hash = base + "/role/" + r.id;
                    }}
                  />
                </>
              ) : page === "role" && role ? (
                <SearchRole key={role.id} {...{ role, s, t, save, base, zh }} />
              ) : page === "lead" && role && contact && lead ? (
                <>
                  <Outreach
                    base={base}
                    demo={demo}
                    {...{ s, t, zh, save }}
                    r={role}
                    c={contact}
                    l={lead}
                  />
                </>
              ) : page === "follow" ? (
                <>
                  <h1>{tasks}</h1>
                  {!follow.length && (
                    <p>
                      {t(
                        "Save a next follow-up date in an outreach record to see it here.",
                        "在联系记录里保存下次跟进日期，即会显示在这里。",
                      )}
                    </p>
                  )}
                  {follow.map((l) => (
                    <a
                      className="rec-row"
                      key={l.role + l.contact}
                      href={base + "/lead/" + l.role + "/" + l.contact}
                    >
                      <strong>
                        {s.contacts.find((c) => c.id === l.contact)?.name}
                      </strong>
                      <span>
                        {s.roles.find((r) => r.id === l.role)?.title} · {l.next}
                        {l.next! <= today() ? t(" · Due", " · 待处理") : ""}
                      </span>
                    </a>
                  ))}
                </>
              ) : (
                <>
                  {web && page === "backup" ? (
                    <>
                      <a href={base}>← {rolesName}</a>
                      <h1>{t("Data & backup", "数据与备份")}</h1>
                      <p>
                        {t(
                          "This browser profile stores records without a password. No cloud sync. Clearing site data or closing a private window can erase them. Use a trusted device and protect your exported file.",
                          "资料未单独加密，只保存在这个浏览器的当前用户下，不做云同步。清除网站数据或关闭隐私窗口可能丢失资料。请使用可信设备，妥善保管导出的文件。",
                        )}
                      </p>
                      <p>
                        {rolesName} · {s.roles.length}　{people} ·{" "}
                        {s.contacts.length}　{tasks} · {follow.length}
                      </p>
                    </>
                  ) : (
                    <>
                      <h1>{web?t("Find people by their work","从代码和论文中找人"):rolesName}</h1>
                      {web ? <>
                        <QuickSourcing {...{s,save,t}} />
                        {s.roles.length>0 && <h2>{rolesName}</h2>}
                      </> : <div>
                        <p>{t("Start with the problem your client needs someone to solve.","从客户需要这个人解决的问题开始。")}</p>
                        <a className="btn primary" href={base + "/new"}>{t("New search assignment", "新建寻访岗位")}</a>
                      </div>}
                      {s.roles.map((r) => (
                        <a
                          className="rec-row"
                          href={base + "/role/" + r.id}
                          key={r.id}
                        >
                          <strong>{r.title}</strong>
                          {s.leads.some((l) => l.role === r.id && due(l)) && (
                            <b>
                              {t("Due today or overdue", "今日及逾期")} ·{" "}
                              {
                                s.leads.filter((l) => l.role === r.id && due(l))
                                  .length
                              }
                            </b>
                          )}
                          <span>
                            {r.client} ·{" "}
                            {web
                              ? t("Shortlisted", "已入选") +
                                " " +
                                s.leads.filter((l) => l.role === r.id).length
                              : r.task}{" "}
                            →
                          </span>
                        </a>
                      ))}
                    </>
                  )}
                  {!demo && (!web || page === "backup") && (
                    <details open={web || undefined} className="box rec-box">
                      <summary>{t("Recruiter backup", "猎头资料备份")}</summary>
                      <button
                        onClick={() =>
                          download(
                            "applymentor-recruiting.json",
                            JSON.stringify(
                              { workspace: "recruiting", version: 1, state: s },
                              null,
                              web ? 0 : 2,
                            ),
                          )
                        }
                      >
                        {t("Export recruiter data", "导出猎头资料")}
                      </button>
                      <BackupInput
                        label={t("Restore recruiter backup", "恢复猎头备份")}
                        onFile={restoreBackup}
                      />
                    </details>
                  )}
                  {web && page === "backup" && (
                    <div className="box rec-box">
                      <h3>{t("Clear this workspace", "清空网页版资料")}</h3>
                      <p>
                        {t(
                          "Export a backup first. Desktop and demo records are separate.",
                          "建议先导出备份。不会影响桌面版或虚构演示。",
                        )}
                      </p>
                      <button
                        disabled={!s.contacts.length && !s.roles.length}
                        onClick={async () => {
                          if (
                            confirm(
                              t(
                                "Permanently erase all roles, contacts and follow-ups in this browser workspace?",
                                "确认永久删除此网页版的全部岗位、联系人和跟进记录？",
                              ),
                            ) &&
                            (await save(emptyRecruiting()))
                          ) {
                            forgetWorks();
                            location.hash = base;
                          }
                        }}
                      >
                        {t("Delete browser records", "删除网页版本地资料")}
                      </button>
                    </div>
                  )}
                </>
              )}
            </fieldset>
          )}
        </main>
      </div>
    </div>
  );
}
