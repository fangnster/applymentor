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
  Globe,
  BookOpen,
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
export function Site({ t, zh, toggle, route }: any) {
  const demo = zh
      ? "?lang=zh&case=developer#/demo"
      : "?lang=en&case=tech#/demo",
    install = "#/install",
    recruiter = "#/demo-recruit/role/inference";
  return (
    <div className="site">
      <header>
        <Brand zh={zh} />
        <nav>
          <a href="#/features">{t("Recruiter workflow", "猎头寻访流程")}</a>
          <a href={demo}>{t("Job seeker demo", "求职者体验")}</a>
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
            <a href={repo + "/archive/refs/heads/main.zip"}>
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
            href={
              "http://127.0.0.1:8765/?lang=" + (zh ? "zh" : "en") + "#/start"
            }
          >
            {t("Open local workspace", "打开本地工作台")} ↗
          </a>
          <h2>3 · {t("Choose your workspace", "选择工作台")}</h2>
          <p>
            {t(
              "Choose “I recruit talent”, create a search role and record the client brief. Search papers or merged pull requests, check attribution and shortlist one person. For a personal job search, choose “I’m looking for work”.",
              "选择「我是猎头」，新建寻访岗位并记录委托条件。检索论文或已合并的代码贡献，核对署名后把人选加入岗位名单。管理自己的求职进度请选择「我在找工作」。",
            )}
          </p>
        </main>
      ) : (
        <>
          <main className="recruit-home">
            <section className="hero recruit-hero">
              <div>
                <div className="brand-line">
                  {t(
                    "ApplyMentor · Technical recruiting",
                    "千里策 · 技术猎头工作台",
                  )}
                </div>
                <h1>
                  {t(
                    "Find the people behind the work.",
                    "从技术成果，找到做过这件事的人。",
                  )}
                </h1>
                <p>
                  {t(
                    "ApplyMentor is a local, open-source recruiting workspace. Find engineers through arXiv papers and merged GitHub pull requests. Check their contributions before you reach out.",
                    "千里策是本地开源的技术猎头工作台。要找做过推理优化的工程师？从 arXiv 论文或 GitHub 已合并的代码改动开始，核对贡献，再带着具体问题联系对方。",
                  )}
                </p>
                <div className="actions">
                  <a className="btn primary" href={recruiter}>
                    {t("Try the recruiter workspace", "试用猎头工作台")} →
                  </a>
                  <a className="btn" href={install}>
                    {t("Install locally", "本地安装")}
                  </a>
                </div>
                <small>
                  {t(
                    "Fictional role and candidates · No login or AI key · No messages sent",
                    "虚构岗位与人选 · 免登录、免 AI 密钥 · 体验中不会发消息",
                  )}
                </small>
                {local ? (
                  <p className="local-entry">
                    <a href="#/recruit">{t("I recruit talent", "我是猎头")}</a>{" "}
                    ·{" "}
                    <a href="#/app">
                      {t("I’m looking for work", "我在找工作")}
                    </a>
                  </p>
                ) : (
                  <p className="local-entry">
                    <a href={demo}>
                      {t(
                        "Here to find a job? Open the job seeker demo",
                        "来找工作？进入求职者体验",
                      )}{" "}
                      →
                    </a>
                  </p>
                )}
              </div>
              <figure>
                <a href={recruiter}>
                  <img
                    src={"./recruiter-" + (zh ? "zh" : "en") + ".png"}
                    alt={t(
                      "Recruiter demo showing a technical contribution and its author",
                      "猎头演示中核对技术成果及其署名的界面",
                    )}
                  />
                </a>
                <figcaption>
                  {t(
                    "Inside the demo · Reviewing a contribution for the inference role",
                    "工作台实景 · 为推理岗位核对一条技术贡献",
                  )}
                </figcaption>
              </figure>
            </section>
            <section className="features" id="features">
              <h2>
                {t("Work through one search", "跟着一个岗位走完寻访流程")}
              </h2>
              <ol className="recruit-steps">
                <li>
                  <h3>{t("Find a contribution", "从成果找人")}</h3>
                  <p>
                    {t(
                      "Open the inference role. Under “Find people by their work”, explore the sample paper or merged pull request.",
                      "进入推理平台工程师岗位，在「按项目成果找人」中查看示例论文或已合并的代码贡献。",
                    )}
                  </p>
                </li>
                <li>
                  <h3>
                    {t(
                      "Check the person and the evidence",
                      "核对署名，加入名单",
                    )}
                  </h3>
                  <p>
                    {t(
                      "Choose a listed author. Read the excerpt, then record a question in “Recruiter assessment and open questions”. For the sample PR, ask how latency changed under real traffic.",
                      "选择署名人，读成果摘录，在「顾问核对与待问问题」写下想核实的事。例如，示例 PR 只测了模拟流量，可以问线上延迟如何。",
                    )}
                  </p>
                </li>
                <li>
                  <h3>{t("Draft and follow up", "起草话术，安排跟进")}</h3>
                  <p>
                    {t(
                      "Generate an editable opener from the evidence. Set a follow-up date, save the record and find it again in Follow-ups.",
                      "用所选依据生成可编辑的话术，设定下次跟进日期并保存。在「待跟进」里找回这条记录。",
                    )}
                  </p>
                </li>
              </ol>
              <p>
                <a href={recruiter}>
                  {t("Open the inference role", "打开推理平台工程师样例岗")} →
                </a>
              </p>
            </section>
            <section className="reading">
              <h2>{t("Use it on a real assignment", "用在真实委托上")}</h2>
              <p>
                {t(
                  "Install the workspace to search live arXiv papers and merged GitHub pull requests or review your existing contacts. Keep your shortlist, outreach notes and follow-up dates on your own computer. Drafts and reminders work without a model key.",
                  "安装后，可以检索 arXiv 论文和 GitHub 已合并的 PR，也可以从已有联系人里找人。岗位名单、联系记录和跟进日期保存在自己的电脑上。基础拟稿和跟进无需模型密钥。",
                )}
              </p>
              <p>
                {t(
                  "With your own model key, you can expand bilingual search terms and prepare questions for a first call. Review the input before sending it to your provider.",
                  "配置自己的模型密钥后，可以扩展双语检索词、准备首轮沟通提纲；调用前可核对发送给模型的内容。",
                )}
              </p>
              <div className="actions left">
                <a href={zh ? "./recruiting-zh.html" : "./recruiting-en.html"}>
                  {t(
                    "How to source engineers from papers and code",
                    "猎头指南 · 从论文和代码贡献找人",
                  )}{" "}
                  →
                </a>
                <a href={install}>{t("Local setup guide", "本机安装指南")} →</a>
              </div>
              <h2>{t("Looking for your next role?", "你是来找工作的？")}</h2>
              <p>
                {t(
                  "The free job seeker workspace brings together job discovery, résumé tailoring, applications and interview practice. Your résumé stays on your computer.",
                  "独立的免费求职工作台可以找岗位、改简历、跟踪投递和练面试，简历无需上传。",
                )}
              </p>
              <div className="actions">
                <a href={demo}>
                  {t("Open the job seeker demo", "体验求职工作台")} →
                </a>
                <a href={zh ? "./job-search-zh.html" : "./job-search-en.html"}>
                  {t("Job search guide", "求职指南")}
                </a>
                <a href="#/examples">{t("Résumé examples", "简历样例")}</a>
                <a href={zh ? "./tours/zh.html" : "./tours/en.html"}>
                  {t("Job seeker walkthrough", "求职演示视频")}
                </a>
                <a href="#/capabilities">
                  {t(
                    "Compare basic and AI features",
                    "基础功能与 AI 有什么区别？",
                  )}
                </a>
              </div>
            </section>
            {route === "capabilities" && <Capabilities t={t} />}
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
          </main>
        </>
      )}
      <footer>
        <Brand zh={zh} />
        <a href="#/library">
          <BookOpen />
          {t("Resources", "资源")}
        </a>
        {route !== "install" && (
          <a href="#/try">{t("Try live demo", "在线体验")}</a>
        )}
        <a href={repo + (zh ? "/blob/main/README.zh-CN.md" : "")}>GitHub ↗</a>
      </footer>
    </div>
  );
}
