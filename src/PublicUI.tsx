import { campaign, localLink } from "../analytics/channels.js";
import { ToolContent } from "./ToolEntry";
import React, { useRef } from "react";
import {
  LockKeyhole,
  Users,
  BriefcaseBusiness,
  MessageSquare,
  Heart,
  Star,
  ThumbsUp,
  Moon,
  Sun,
  Globe,
  ArrowRight,
  BookOpen,
  Layers,
  X,
} from "lucide-react";
import { count, hosted, homeLink } from "./usage";
import { channels } from "./Funding";
import "./publicUI.css";

type Text = (en: string, zh: string) => string;
type Props = { zh: boolean; t: Text; toggle: () => void };
const base = "https://applymentor-web.pages.dev/";
export const publicPath = (page: string) =>
  (location.protocol === "file:" ? base : "./") + page;
export const guideURL = (hiring: boolean, zh: boolean) =>
  localLink(
    publicPath(
      (hiring ? "recruiting" : "job-search") + (zh ? "-zh.html" : "-en.html"),
    ),
  );

const Install = React.lazy(() => import("./InstallOptions").catch(() => ({ default: () => null })));
const Usage = React.lazy(() =>
  import("./UsagePanel").catch(() => ({ default: () => null })),
);
const project = "https://github.com/fangnster/applymentor";
const discussion = project + "/discussions/1";
export function SupportLinks({ t, guide = false }) {
  const actions = [
    [
      Star,
      project,
      t("Star", "加星"),
      t("On the repository, select Star.", "在仓库首页点击 Star。"),
    ],
    [
      ThumbsUp,
      discussion + "#discussion-11494747",
      t("Like", "点赞"),
      t("React with 👍 on the feedback post.", "在反馈帖下方选择 👍 表情。"),
    ],
    [
      MessageSquare,
      discussion + "#issue-comment-box",
      t("Comment", "留言"),
      t(
        "Tell us which step helped or got in the way.",
        "说说哪一步有帮助，或哪里卡住了。",
      ),
    ],
  ];
  return (
    <div className={guide ? "support-guide" : "support-links"}>
      {actions.map(([Icon, href, label, hint]: any) => (
        <a
          key={href}
          href={href}
          title={hint}
          onClick={href === project ? () => count("star") : undefined}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon aria-hidden="true" />
          <span>
            {label}
            {guide && <small>{hint}</small>}
          </span>
        </a>
      ))}
    </div>
  );
}

function CommunityActions({
  t,
  zh,
  privacy,
}: Pick<Props, "t" | "zh"> & { privacy: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const label = t("Community", "互动");
  return (
    <div className="am-tools">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        onClick={() => ref.current?.showModal()}
      >
        <MessageSquare />
        <span>{label}</span>
      </button>
      <dialog
        className="support-dialog"
        ref={ref}
        aria-label={t("Support on GitHub", "在 GitHub 支持千里策")}
      >
        <div className="spread">
          <strong>{t("Support on GitHub", "在 GitHub 支持千里策")}</strong>
          <button
            type="button"
            aria-label={t("Close", "关闭")}
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
        </div>
        <SupportLinks t={t} guide />
        <p>
          {t(
            "GitHub interactions are public. Keep résumés, contact details and keys out of comments.",
            "GitHub 互动公开可见。留言请勿附上简历、联系方式或密钥。",
          )}
        </p>
        {privacy && (
          <button
            type="button"
            className="plain"
            onClick={() => {
              ref.current?.close();
              count("settings");
              window.scrollTo(0, 0);
            }}
          >
            {t("Usage privacy", "使用统计隐私")}
          </button>
        )}
      </dialog>
      {channels.length > 0 && (
        <a
          className="btn"
          onClick={() => count("support")}
          href={
            channels[0].name === "Support"
              ? publicPath(zh ? "support-zh.html" : "support-en.html")
              : channels[0].url
          }
          target="_blank"
          rel="noopener noreferrer"
        >
          <Heart />
          {t("Sponsor", "赞助")}
        </a>
      )}
    </div>
  );
}

type Section = "community" | "home" | "recruit" | "seeker" | "other";
export function useTheme() {
  const [dark, set] = React.useState(() => {
    try {
      return localStorage.getItem("theme") === "dark";
    } catch {
      return document.documentElement.dataset.theme === "dark";
    }
  });
  React.useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    const sync = () => set(document.documentElement.dataset.theme === "dark");
    const storage = (e: StorageEvent) => {
      if (e.key === "theme") set(e.newValue === "dark");
    };
    addEventListener("applymentor-theme", sync);
    addEventListener("storage", storage);
    return () => {
      removeEventListener("applymentor-theme", sync);
      removeEventListener("storage", storage);
    };
  }, [dark]);
  return {
    dark,
    theme: () => {
      const next = dark ? "light" : "dark";
      try {
        localStorage.setItem("theme", next);
      } catch {
        /* use in memory */
      }
      document.documentElement.dataset.theme = next;
      dispatchEvent(new Event("applymentor-theme"));
    },
  };
}

export function PublicHeader({
  t,
  zh,
  toggle,
  section,
  entry,
  children,
}: Props & {
  section: Section;
  entry?: EntryLinks;
  children?: React.ReactNode;
}) {
  const standalone = location.protocol === "file:";
  const { dark, theme } = useTheme();
  const mode = dark
    ? t("Switch to light mode", "切换到日间模式")
    : t("Switch to dark mode", "切换到夜间模式");
  const header = useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const bar = header.current!;
    const root = document.documentElement.style;
    const measure = () =>
      root.setProperty("--am-nav-height", bar.offsetHeight + "px");
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.removeProperty("--am-nav-height");
    };
  }, []);
  const current = new URL(base);
  current.searchParams.set("lang", zh ? "zh" : "en");
  const source = campaign(new URLSearchParams(location.search));
  if (source) current.searchParams.set("utm_source", source);
  if (section === "seeker" || section === "recruit") current.hash = "/web-" + section;
  const inWork = section === "recruit" || section === "seeker";
  const target = inWork ? "_blank" : undefined;
  const href = (route: string) =>
    (standalone ? publicPath("?lang=" + (zh ? "zh" : "en")) : "") +
    "#/" +
    route;
  return (
    <>
      <div ref={header} className="am-top">
        <header className="am-width am-head">
          <a className="brand" href={href("")} target={target} rel="noreferrer">
            <svg
              viewBox="0 0 48 44"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              style={{ strokeWidth: 6.5 }}
            >
              <path d="M5 23 Q14 6 24 16 T43 11" />
              <path d="M5 35 Q14 18 24 28 T43 23" />
            </svg>
            {zh ? (
              <span className="brand-cn">
                千里策<small>ApplyMentor</small>
              </span>
            ) : (
              "ApplyMentor"
            )}
          </a>
          <nav
            aria-label={t("Main navigation", "主导航")}
            className="am-mainnav"
          >
            {(
              [
                ["home", "", t("Home", "首页")],
                [
                  "recruit",
                  "web-recruit",
                  t("Recruiter workspace", "猎头工作台"),
                ],
                [
                  "seeker",
                  "web-seeker",
                  t("Job seeker workspace", "求职工作台"),
                ],
              ] as const
            ).map(([key, route, name]) =>
              key === section ? (
                <span key={key} aria-current="page">
                  {name}
                </span>
              ) : (
                <a
                  key={key}
                  href={key !== "home" && entry ? entry[key] : href(route)}
                  onClick={(e) => {
                    if (section === "home" && key !== "home" && !entry)
                      homeLink(key, e.nativeEvent);
                  }}
                  target={target}
                  rel="noreferrer"
                >
                  {name}
                </a>
              ),
            )}
          </nav>
          <div className="am-right">
            {!standalone && section !== "other" && section !== "community" && (
              <React.Suspense fallback={null}>
                <Install t={t} compact />
              </React.Suspense>
            )}
            <button
              type="button"
              className="plain am-mode"
              aria-label={mode}
              title={mode}
              onClick={theme}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              type="button"
              className="plain am-language"
              onClick={toggle}
            >
              <Globe />
              {zh ? "EN" : "中文"}
            </button>
            <CommunityActions
              t={t}
              zh={zh}
              privacy={hosted && !standalone && section !== "other"}
            />
          </div>
        </header>
        {children && (
          <div className="am-sub">
            <nav
              className="am-tabs am-width"
              aria-label={t("Workspace navigation", "工作台导航")}
            >
              {children}
            </nav>
          </div>
        )}
      </div>
      {!standalone && !entry && (section === "home" || inWork) &&
        (location.origin === "https://fangnster.github.io" || (location.hostname === "127.0.0.1" && location.pathname.startsWith("/applymentor/"))) && (
          <aside className="am-width archive-note">
            <div>
              <strong>{t("Community edition · Maintenance ended", "社区版已停止维护")}</strong>
              {" "}{t("Your records stay here. Back up before switching sites.", "原记录保留在本站，换站前请先备份。")}
              <details>
                <summary>{t("How to move records", "如何转移记录")}</summary>
                {t("Export separately in Résumé & data and Data & backup. Back up the destination first. Restoring replaces records and the files are unencrypted.",
                   "分别在求职「简历与数据」和猎头「数据与备份」导出。导入前也请备份目标站，恢复会替换记录，文件未加密。")}
              </details>
            </div>
            <a href={current.href} rel="noopener noreferrer" target="_blank">
              {t("Open Pro for free", "免费打开专业版")} ↗
            </a>
          </aside>
        )}
      {hosted && !standalone && section !== "other" && (
        <React.Suspense fallback={null}>
          <Usage area={section} zh={zh} />
        </React.Suspense>
      )}
    </>
  );
}

type EntryLinks = { seeker: string; recruit: string };

function useEntryLinks(zh: boolean) {
  const current = () => document.documentElement.dataset.amEntry;
  const [site, set] = React.useState(current);
  React.useLayoutEffect(() => {
    const sync = () => set(current());
    window.addEventListener("am-entry", sync);
    sync();
    return () => window.removeEventListener("am-entry", sync);
  }, []);
  if (site !== "cloudflare") return;
  const source = campaign(new URLSearchParams(location.search));
  function destination(name: string) {
    const url = new URL(name, base);
    if (name === "jobs" && !zh) url.searchParams.set("lang", "en");
    if (source) url.searchParams.set("utm_source", source);
    return url.href;
  }
  return {
    site,
    seeker: destination("jobs"),
    recruit: destination(zh ? "recruit" : "recruit-en"),
    guide: (hiring: boolean) =>
      destination((hiring ? "recruiting" : "job-search") + (zh ? "-zh" : "-en")),
  };
}

function OriginalSite({ zh, t, role }: Pick<Props, "t" | "zh"> & { role?: "seeker" | "recruit" }) {
  if (location.origin !== "https://applymentor-web.pages.dev") return null;
  const url = new URL("https://fangnster.github.io/applymentor/");
  url.searchParams.set("lang", zh ? "zh" : "en");
  const source = campaign(new URLSearchParams(location.search));
  if (source) url.searchParams.set("utm_source", source);
  if (role) url.hash = "/web-" + role;
  return (
    <p className="am-previous">
      {t("Saved work on GitHub Pages? Use the same browser.", "以前在 GitHub Pages 保存过资料？请用原来的浏览器。")}{" "}
      <a href={url.href} rel="noopener noreferrer" target="_blank">
        {t("Open the original site", "回到原站查看")} ↗
      </a>
    </p>
  );
}

export function RoleHome({ t, zh, toggle }: Props) {
  const entry = useEntryLinks(zh);
  const [opened, reveal] = React.useState(false);
  return (
    <div className="am-surface am-landing">
      <PublicHeader {...{ t, zh, toggle }} section="home" entry={entry} />
      <main className="am-width">
        <div className="am-intro">
          <h1>
            <span>{t("Find talent.", "帮猎头找人，")}</span>
            {!zh && " "}
            <span>{t("Find your next job.", "帮求职者找工作。")}</span>
          </h1>
          <p>
            {t(
              "No account or AI key needed. Your records stay in this browser.",
              "打开即用，无需注册或 AI 密钥。记录保存在当前浏览器。",
            )}
          </p>
          {entry && (
            <div className="am-entry">
              <span>
                {t("New here? Try Pro for free. This community edition is no longer maintained.", "首次使用推荐免费专业版。本站社区版已停止维护。")}
              </span>
              <button type="button" className="plain" onClick={() => dispatchEvent(new Event("am-stay"))}>
                {t("Stay on this site", "留在本站")}
              </button>
            </div>
          )}
        </div>
        <div className="am-roles">
          {[true, false].map((hiring) => {
            const Icon = hiring ? Users : BriefcaseBusiness;
            const title = hiring
              ? t("For recruiters", "我是猎头")
              : t("For job seekers", "我在找工作");
            return (
              <section className="am-role" key={title} aria-label={title}>
                <div className="am-symbol">
                  <Icon />
                </div>
                <h2>{title}</h2>
                <p>
                  {zh ? (
                    hiring ? (
                      <>
                        从论文和代码贡献中找人。
                        <br />
                        核实经历，写话术，安排跟进。
                      </>
                    ) : (
                      <>
                        找职位，改简历，跟踪投递。
                        <br />
                        按岗位练面试，简历无需上传。
                      </>
                    )
                  ) : hiring ? (
                    "Find candidates through GitHub and research papers. Check their work, draft a message and schedule a follow-up."
                  ) : (
                    "Save jobs, tailor your résumé and track applications. Practice interviews for each role without uploading your résumé."
                  )}
                </p>
                <div className="am-choices">
                  <a
                    className="btn primary"
                    href={entry ? (hiring ? entry.recruit : entry.seeker) : hiring ? "#/web-recruit" : "#/web-seeker"}
                    rel="noreferrer"
                    onClick={(e) => {
                      if (!entry) homeLink(hiring ? "recruit" : "seeker", e.nativeEvent);
                    }}
                  >
                    {t(hiring ? "Find candidates" : "Find jobs", "在线体验")}
                    <ArrowRight />
                  </a>
                  <a
                    className="btn"
                    rel="noreferrer"
                    href={entry ? entry.guide(hiring) : guideURL(hiring, zh)}
                  >
                    <BookOpen />
                    {t("User guide", "使用指南")}
                  </a>
                </div>
              </section>
            );
          })}
        </div>
        <OriginalSite zh={zh} t={t} />
        <details className="am-resources" onToggle={(e) => { if (e.currentTarget.open) reveal(true); }}>
          <summary>
            <Layers />
            <b>{t("Practical toolkit", "实战工具箱")}</b>
            <span>{t("Outreach, verification and interview practice", "话术模板、核实清单与面试案例")}</span>
          </summary>
          {opened && <ToolContent t={t} mode="home" />}
        </details>
      </main>
    </div>
  );
}

export function WorkspaceHelp({
  t,
  zh,
  hiring = false,
  status,
  children,
}: Pick<Props, "zh" | "t"> & {
  hiring?: boolean;
  status: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <div className="am-help">
        <span role={hiring ? "status" : undefined}>
          <LockKeyhole />
          {status}
        </span>
        <button
          type="button"
          className="am-guide"
          aria-expanded={open}
          aria-controls="ws-how"
          onClick={() => setOpen(!open)}
        >
          <BookOpen />
          {open ? t("Hide guide", "收起指南") : t("User guide", "使用指南")}
        </button>
      </div>
      <div hidden={!open} id="ws-how" className="am-instructions">
        {children}
        <a
          href={guideURL(hiring, zh)}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("Read the full guide", "查看完整指南")} ↗
        </a>
        <OriginalSite zh={zh} t={t} role={hiring ? "recruit" : "seeker"} />
      </div>
    </>
  );
}
