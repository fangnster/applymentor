import { Funding } from "./Funding";
import { Community } from "./Mentor";
import { Capabilities } from "./Capabilities";
import { matches } from "./match";
import React, { useState, useEffect } from "react";
import {
  Star,
  ThumbsUp,
  MessageSquare,
  X,
  Search,
  ChevronRight,
  Download,
  Play,
  Globe,
  BookOpen,
  ShieldCheck,
  Layers,
  Compass,
} from "lucide-react";
export const repo =
  import.meta.env.VITE_REPOSITORY_URL ||
  "https://github.com/fangnster/applymentor";
export const local = ["localhost", "127.0.0.1", "[::1]"].includes(
  location.hostname,
);
export async function api(
  path: string,
  body?: any,
  method?: string,
  blob = false,
) {
  if (!local || location.hash.startsWith("#/demo"))
    throw Error("Local workspace required");
  const file = body instanceof FormData;
  const r = await fetch("/api/v1/" + path, {
    method: method || (body ? "POST" : "GET"),
    headers: file ? {} : { "Content-Type": "application/json" },
    body: file ? body : JSON.stringify(body),
  });
  if (!r.ok) throw Error((await r.text()).slice(0, 350) || r.statusText);
  return blob ? r.blob() : r.json();
}
export function download(name: string, data: any) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export const safe = (x: string) =>
  /^https?:\/\//i.test(x || "") ? x : undefined;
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
export function WorkspaceSupport({ t }) {
  return (
    <div className="rail-support">
      <strong>{t("Support on GitHub", "在 GitHub 支持千里策")}</strong>
      <SupportLinks t={t} />
      <small>{t("Public and optional", "公开互动 · 自愿支持")}</small>
    </div>
  );
}
export function Support({ t, mobile = false }) {
  const ref = React.useRef<HTMLDialogElement>(null);
  const label = t("Support on GitHub", "在 GitHub 支持千里策");
  return (
    <>
      <button
        className={"support-open" + (mobile ? " mobile-support" : "")}
        aria-label={label}
        title={label}
        aria-haspopup="dialog"
        onClick={() => ref.current?.showModal()}
      >
        <Star aria-hidden="true" />
        <span>{t("Support", "支持")}</span>
      </button>
      <dialog className="support-dialog" aria-label={label} ref={ref}>
        <div className="spread">
          <b>{label}</b>
          <button
            aria-label={t("Close", "关闭")}
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
        </div>
        <p>
          {t(
            "If this free project helped, pick any action below. Sign in and confirm on GitHub. Support is optional.",
            "如果这个免费开源项目帮到了你，任选一种方式就好。请在 GitHub 登录后自行操作，完全自愿。",
          )}
        </p>
        <SupportLinks t={t} guide />
        <Funding t={t} />
        <p>
          {t(
            "These actions are public. The links carry no workspace data. Keep personal details, résumés and keys out of comments.",
            "这些互动是公开的。链接不会携带工作台资料，留言请勿贴出个人信息、简历或密钥。",
          )}
        </p>
      </dialog>
    </>
  );
}
export function Brand({ zh = false }) {
  return (
    <a className="brand" href="#/">
      <img src="./mark.svg" alt="" />
      {zh ? (
        <span className="brand-cn">
          千里策<small>ApplyMentor</small>
        </span>
      ) : (
        "ApplyMentor"
      )}
    </a>
  );
}
export function Logo({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="logo"
      style={{
        background:
          {
            O: "#7154de",
            F: "#148765",
            E: "#dd642b",
            B: "#3976eb",
            P: "#bc4783",
          }[name[0]] || "#466a86",
      }}
    >
      {name[0]}
    </span>
  );
}
export function Field({ label, value, set, area = false, ...props }: any) {
  const Tag = area ? "textarea" : "input";
  return (
    <label>
      {label}
      <Tag
        value={value || ""}
        onChange={(e) => set(e.target.value)}
        {...props}
      />
    </label>
  );
}
export function Library({ t, zh }: any) {
  const [items, set] = useState<any[]>([]),
    [cat, C] = useState(""),
    [copied, notify] = useState(""),
    [q, Q] = useState(""),
    [err, E] = useState("");
  useEffect(() => {
    fetch("./library.json")
      .then((r) => r.json())
      .then(set)
      .catch(() => E(t("Library unavailable", "资源库暂不可用")));
  }, []);
  const found = items.filter(
    (i) =>
      (!cat || i.category === cat) &&
      matches(q, i.title, i.zhTitle, i.body, i.zhBody, i.url, i.category),
  );
  return (
    <>
      <h1>{t("Resource library", "求职资源库")}</h1>
      <p>
        {t(
          "Public directories, templates and practice prompts. Check eligibility with the employer.",
          "公开资源、模板与练习。雇佣资格请与雇主核实。",
        )}
      </p>
      <div className="line">
        <select
          aria-label={t("Category", "资源类别")}
          value={cat}
          onChange={(e) => C(e.target.value)}
        >
          <option value="">{t("All categories", "全部分类")}</option>
          {[...new Set(items.map((i) => i.category))].map((k) => (
            <option key={k} value={k}>
              {zh
                ? {
                    Interview: "面试",
                    Track: "跟踪",
                    Letter: "求职信",
                    Email: "邮件",
                    Resume: "简历",
                    Application: "投递",
                    Board: "招聘平台",
                    Guide: "指南",
                    Practice: "练习",
                  }[k] || k
                : k}
            </option>
          ))}
        </select>
        <input
          aria-label={t("Search library", "搜索资源库")}
          placeholder={t("Search resources", "搜索资源")}
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
      </div>
      {err && <p role="alert">{err}</p>}
      <p role="status">
        {found.length} / {items.length} {copied}
      </p>
      {!found.length && items.length > 0 && (
        <p>{t("No matching resources", "没有匹配的资源")}</p>
      )}
      {(q || cat) && (
        <button
          onClick={() => {
            Q("");
            C("");
            notify("");
          }}
        >
          {t("Clear filters", "清除筛选")}
        </button>
      )}
      {found.map((i) => (
        <details key={i.category + i.title}>
          <summary>{(zh && i.zhTitle) || i.title}</summary>
          <pre>{(zh && i.zhBody) || i.body}</pre>
          {safe(i.url) && (
            <a href={i.url} target="_blank" rel="noreferrer">
              {i.url} ↗
            </a>
          )}{" "}
          <button
            onClick={async (e) => {
              const button = e.currentTarget;
              try {
                await navigator.clipboard.writeText((zh && i.zhBody) || i.body);
                notify(t("Copied", "已复制"));
                button.focus();
              } catch {
                notify(
                  t(
                    "Copy unavailable. Select the text manually.",
                    "无法访问剪贴板，请手动选择文字。",
                  ),
                );
              }
            }}
          >
            {t("Copy", "复制")}
          </button>
        </details>
      ))}
    </>
  );
}
export function ResumeExample({ t, zh }) {
  const [choice, choose] = useState("");
  const lang = choice || (zh ? "zh" : "en");
  const base = "./examples/resume-" + lang;
  return (
    <div className="resume-example">
      <div>
        <h3>
          {t("One application in two languages", "同一段经历，两种简历写法")}
        </h3>
        <p>
          {t(
            "A fictional retail specialist investigated returns. Notice how the résumé separates the problem, the candidate’s contribution and the limits of the results.",
            "这份虚构的电商运营简历，写的是一次退货分析。先交代为什么查，再写自己做了什么，最后说明结果怎样统计，以及促销可能带来的影响。",
          )}
        </p>
        <p>
          {t(
            "Use the Word file as a starting point. Replace all examples with your own facts. If you lack a metric, describe what changed and how you checked it.",
            "可下载 Word 作为底稿。请替换所有示例内容。没有可靠数字时，写清交付了什么、谁在使用、怎么验证即可。",
          )}
        </p>
        <label>
          {t("Sample language", "样例语言")}
          <select value={lang} onChange={(e) => choose(e.target.value)}>
            <option value="zh">简体中文</option>
            <option value="en">English</option>
          </select>
        </label>
        <div className="actions left">
          <a className="btn primary" href={base + ".pdf"} download>
            {t("Download PDF", "下载 PDF")}
          </a>
          <a className="btn" href={base + ".docx"} download>
            {t("Edit in Word", "下载 Word")}
          </a>
        </div>
        <a href={base + ".png"} target="_blank" rel="noreferrer">
          {t("Open full-size image", "查看高清图片")} ↗
        </a>
      </div>
      <a href={base + ".png"} target="_blank" rel="noreferrer">
        <img
          loading="lazy"
          src={base + ".png"}
          alt={t(
            "Fictional e-commerce résumé",
            "电商运营简历样例，仅含虚构资料",
          )}
        />
      </a>
    </div>
  );
}
export function Site({ t, zh, toggle, route, preview }: any) {
  const demo = zh
      ? "?lang=zh&case=developer#/demo"
      : "?lang=en&case=tech#/demo",
    install = "#/install";
  return (
    <div className="site">
      <header>
        <Brand zh={zh} />
        <nav>
          <a href="#/features">{t("Features", "功能")}</a>
          <a href="#/examples">{t("Résumés", "简历样例")}</a>
          <a href="#/library">{t("Resources", "资源")}</a>
          <a href="#/community">{t("Stories", "经验广场")}</a>
          <a href={install}>{t("Quick start", "快速开始")}</a>
        </nav>
        <div className="line">
          <button className="plain" onClick={toggle}>
            <Globe />
            {zh ? "EN" : "中文"}
          </button>
          <Support t={t} />
        </div>
      </header>
      {route === "community" ? (
        <Community t={t} local={local} />
      ) : route === "examples" ? (
        <main className="reading">
          <h1>{t("Résumé examples", "中英文简历样例")}</h1>
          <ResumeExample key={zh ? "zh" : "en"} {...{ t, zh }} />
          <a href={demo + "/discover"}>
            {t("Try with a fictional job", "选一个虚构职位试写简历")} →
          </a>
        </main>
      ) : route === "library" ? (
        <main className="reading">
          <Library {...{ t, zh }} />
        </main>
      ) : route === "install" ? (
        <main className="reading">
          <h1>{t("Run it on your computer", "在本机运行")}</h1>
          <p>
            {t(
              "The interactive demo needs no installation. Your real workspace runs on your computer.",
              "在线演示免安装。真实工作台在本机运行。",
            )}
          </p>
          <a className="btn primary" href="#/try">
            {t("Try live demo", "在线体验")}
          </a>
          <h2>1 · {t("Get the source", "获取源码")}</h2>
          <p>
            <a href="#/community">{t("Community & roadmap", "社区与计划")}</a>
            <a href={repo + "/releases"}>
              {t("Download source", "下载源码")} ↗
            </a>{" "}
            ·{" "}
            <a
              href={
                repo + "/blob/main/" + (zh ? "README.zh-CN.md" : "README.md")
              }
            >
              {t("English setup guide", "中文安装说明")}
            </a>{" "}
            ·{" "}
            {t(
              "Download the source archive and open a terminal in the extracted folder. We publish source only and do not endorse other installers.",
              "下载源码并在解压目录中打开终端。本项目仅提供源码，不为其他安装包背书。",
            )}
          </p>
          <h2>2 · {t("Start the workspace", "启动工作台")}</h2>
          <p>
            {t(
              "Use Node.js 22.13+ and Python 3.11+ on macOS or Linux. Setup downloads dependencies.",
              "在 macOS 或 Linux 上准备 Node.js 22.13+ 和 Python 3.11+。首次安装需要下载依赖。",
            )}
          </p>
          <pre className="box">bash start.sh</pre>
          <a
            href={"http://127.0.0.1:8765/?lang=" + (zh ? "zh" : "en") + "#/start"}
          >
            {t("Open local workspace", "打开本地工作台")} ↗
          </a>
          <h2>3 · {t("Start with one job", "从一个职位开始")}</h2>
          <p>
            {t(
              "Add a résumé, confirm your experience and paste a job description. Rule-based checks work offline. Optional AI, mail and calendar require separate configuration. See the included local and integration guides.",
              "在「个人档案」导入简历，核对经历。打开「职位 → 添加职位」，粘贴一条招聘信息。进入该职位，挑选经历、编辑简历并保存版本。收到面试邀请后，再回到同一职位练习。以上步骤无需模型、邮箱或日历。",
            )}
          </p>
        </main>
      ) : (
        <>
          <section className="hero">
            <div className="brand-line">
              {t("ApplyMentor · Open source", "千里策 · 免费开源")}
            </div>
            <h1>{t("Technical hiring and job search, on your computer.", "做自己的伯乐")}</h1>
            <p>
              {t(
                "Recruiters can start with a paper or code contribution and follow a candidate through client interviews. Job seekers can find roles, tailor résumés, track applications and practise interviews.",
                "猎头可以从论文或代码贡献找到人，核对依据，跟进到客户面试。求职者可以找岗位、改简历、跟踪投递和练面试。",
              )}
              <br />
              <strong>
                {t(
                  "No résumé upload required. AI is optional.",
                  "简历无需上传，AI 可选。",
                )}
              </strong>
            </p>
            <div
              className="actions"
              aria-label={t("Choose workspace", "选择工作台")}
            >
              <a className="btn primary" href={local ? "#/app" : demo}>
                {t("I’m looking for work", "我在找工作")}
              </a>
              <a className="btn" href={local ? "#/recruit" : "#/demo-recruit"}>
                {t("I recruit talent", "我是猎头")}
              </a>
            </div>
            <div className="actions">
              <a className="btn" href="#/try">
                <Play fill="currentColor" />
                {t("Try live demo", "在线体验")}
              </a>
              <a className="btn" href={install}>
                <Download />
                {t("Install locally", "本地安装")}
              </a>
            </div>
            <div className="intro-links">
              {t(
                "Open source · Local storage · Optional AI",
                "免费开源 · 无需密钥即可开始 · 投递由你确认",
              )}
              <br />
              <a href="#/capabilities">
                {t(
                  "Compare basic and AI features",
                  "基础功能与 AI 有什么区别？",
                )}
              </a>
              <br />
              <a href={zh ? "./tours/zh.html" : "./tours/en.html"}>
                {t("Watch the walkthrough", "观看中文演示视频")}
              </a>
              {" · "}
              <a href="#/examples">
                {t("See Chinese and English résumés", "先看中英文简历样例")} →
              </a>
            </div>
            {local && !import.meta.env.DEV && (
              <a className="openlocal" href="#/start">
                {t("Open local workspace", "打开本地工作台")} →
              </a>
            )}
          </section>
          <p>
            <a
              href={
                "?lang=" +
                (zh ? "zh&case=developer" : "en&case=tech") +
                "&focus=apps#/demo/discover"
              }
            >
              {t(
                "Try AI and data roles · spot a suspicious request",
                "试搜 AI 和数据岗 · 找出可疑招聘要求",
              )}{" "}
              →
            </a>
          </p>
          <div className="hero-support">
            <span>
              {t(
                "Helpful? Support us on GitHub",
                "觉得有用？在 GitHub 支持千里策",
              )}
            </span>
            <SupportLinks t={t} />
          </div>
          <Funding t={t} />
          <div className="first-role">
            <strong>
              {t("Would you apply to this job?", "这份工作，值得投吗？")}
            </strong>
            <p>
              {t(
                "Try a fictional backend role. Check hiring restrictions, select project evidence and explain how you prevent duplicate bookings.",
                "用虚构的预约服务项目试一次。核对招聘范围，挑选简历依据，再回答「请求超时重试时，怎样避免重复预订？」",
              )}
            </p>
            <a
              className="btn primary"
              href={
                zh
                  ? "?lang=zh&case=developer#/demo/job/demo0"
                  : "?lang=en&case=tech#/demo/job/demo0"
              }
            >
              {t("Review one job", "用一个岗位试试")} →
            </a>
          </div>
          <div className="frame">
            <div inert>{preview}</div>
            <a aria-label={t("Open interactive demo", "打开在线体验")} href="#/try" />
          </div>
          <Capabilities t={t} />
          <section className="features" id="features">
            <h2>
              {t("From a job post to an interview", "从一条招聘信息到一场面试")}
            </h2>
            <div className="three">
              {[
                [
                  Compass,
                  t("Which jobs deserve time?", "哪些岗位值得投？"),
                  t(
                    "Check location and essential skills first. Save a shortlist and mark questions for the recruiter.",
                    "先看工作地点和硬性要求，再对照自己的经历。把值得投的岗位留下，拿不准的条件记下来问招聘方。",
                  ),
                ],
                [
                  Layers,
                  t("What can you show?", "简历该写什么？"),
                  t(
                    "Connect job requirements to projects you can explain. Keep the exact résumé you submitted.",
                    "挑一两件和岗位最相关的事，写清你做了什么、结果如何。核对事实，保存实际投递的版本。",
                  ),
                ],
                [
                  ShieldCheck,
                  t("What will they ask?", "面试会怎么追问？"),
                  t(
                    "Reopen the résumé you sent. Explain a decision, answer a follow-up and try again after reviewing your first answer.",
                    "打开当时投递的简历，练习解释一次选择。回答追问后，对照上次记录，把没讲清的地方再练一遍。",
                  ),
                ],
              ].map(([I, h, p]: any) => (
                <article key={h}>
                  <I />
                  <h3>{h}</h3>
                  <p>{p}</p>
                </article>
              ))}
            </div>
          </section>
          <section className="reading">
            <ResumeExample key={zh ? "zh" : "en"} {...{ t, zh }} />
            <h2>{t("Before you start", "开始之前")}</h2>
            {[
              [
                t(
                  "Can I use a posting from another site?",
                  "在国内招聘网站看到职位，怎么用？",
                ),
                t(
                  "In the local app, open Jobs, then Add jobs. Paste a description you may use, keep the original link and remove private contact details. Discover can also read recent public V2EX threads. Other Chinese platforms open separately.",
                  "本机版打开「职位 → 添加职位」，粘贴你有权使用的岗位描述，保留原链接，去掉招聘方私人联系方式。「找新职位」也可直接读取 V2EX 酷工作近期公开帖。BOSS 直聘、猎聘和电鸭需要到原站查看。",
                ),
              ],
              [
                t("Can I try it without an account?", "体验需要账号吗？"),
                t(
                  "Yes. The demo uses fictional data and scripted results. No email is sent. Use the local app for your own documents.",
                  "演示使用虚构数据和预设结果，不会发送邮件。真实资料请使用本地应用。",
                ),
              ],
              [
                t("Where does my data go?", "数据会去哪里？"),
                t(
                  "The workspace stores records locally. Live job sources, connected Google services and an optional model receive data when you use them. No usage analytics by default.",
                  "工作台本地存储。使用在线招聘源、Google 服务或模型时，会向相应服务发送必要数据。默认无使用追踪。",
                ),
              ],
              [
                t("What does it cost?", "如何收费？"),
                t(
                  "The source is MIT licensed. A model provider may charge separately. The demo and local rule checks need no paid key.",
                  "使用 MIT 许可。模型服务可能单独收费。演示和本地规则检查无需付费密钥。",
                ),
              ],
            ].map(([a, b]) => (
              <details key={a}>
                <summary>{a}</summary>
                <p>{b}</p>
              </details>
            ))}
          </section>
        </>
      )}
      <footer>
        <Brand zh={zh} />
        <a href="#/library">
          <BookOpen />
          {t("Resources", "资源")}
        </a>
        <a href={repo + (zh ? "/blob/main/README.zh-CN.md" : "")}>GitHub ↗</a>
      </footer>
    </div>
  );
}
