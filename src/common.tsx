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
  if (!local || location.hash.startsWith("#/demo") || location.hash.startsWith("#/web-"))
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
          <a href="#/web-recruit">{t("Recruiter workspace", "猎头工作台")}</a>
          <a href="#/web-seeker">{t("Job seeker workspace", "求职工作台")}</a>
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
              "Try a fictional example or use a real search assignment in this browser.",
              "可用虚构案例体验，或在浏览器中直接使用真实岗位。",
            )}
          </p>
          <a className="btn primary" href="#/web-recruit">{t("Use my own role", "用真实岗位找人")} →</a>{" "}
          <a className="btn" href="#/try">
            {t("Try live demo", "在线体验")}
          </a>
          <h2>{t("Job search without installation", "免安装求职版")}</h2>
          <p>{t(
            "Open the browser workspace or save the single HTML file. Search and track jobs without an account or AI key. Use the same browser and file location each time.",
            "可以直接在线使用，或保存单个 HTML 文件。不注册、不配 AI 也能搜岗位、记录投递。请固定使用同一浏览器和文件位置。",
          )}</p>
          <div className="actions">
            <a className="btn primary" href="#/web-seeker">{t("Start my job search", "免安装找工作")} →</a>
            <a className="btn" download="ApplyMentor.html" href="./ApplyMentor.html">{t("Download HTML", "下载单文件网页")}</a>
          </div>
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
              "Download the source archive and open a terminal in the extracted folder. We do not endorse third-party installers.",
              "下载源码并在解压目录中打开终端。我们不为第三方安装包背书。",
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
              "Choose “Find people for a role”, create a search role and record the client brief. Search papers or merged pull requests, check attribution and shortlist one person. Choose “Look for work” to search for jobs, tailor your résumé, track applications and practise interviews.",
              "选择「为岗位找人」，新建寻访岗位并记录委托条件。检索论文或已合并的代码贡献，核对署名后把人选加入岗位名单。选择「找工作」，搜索岗位、修改简历、跟踪投递并练习面试。",
            )}
          </p>
        </main>
      ) : (
        <>
          <main className="recruit-home">
            <section className="hero recruit-hero">
              <div className="brand-line">
                {t(
                  "Free, open source, local-first",
                  "千里策 · 免费开源，本地使用",
                )}
              </div>
              <h1>
                <span>{t("Find talent.", "帮猎头找人，")}</span>
                {zh ? "" : " "}
                <span>{t("Find your next job.", "帮求职者找工作。")}</span>
              </h1>
              <div className="role-pair">
                <div className="role-intro">
                  <h2>{t("For recruiters", "我是猎头")}</h2>
                  <p>
                    {t(
                      "Find potential candidates through arXiv papers and GitHub contributions. Check what each person did, draft a first message and schedule a follow-up.",
                      "从 arXiv 论文和 GitHub 代码贡献中寻找潜在候选人。核对每个人做过什么，起草联系话术，安排后续跟进。",
                    )}
                  </p>
                  <div className="actions">
                    <a className="btn primary" href="#/web-recruit">
                      {t("Use my own role", "用真实岗位找人")} →
                    </a>
                    <a href={recruiter}>
                      {t("Try the recruiter workspace", "试用猎头工作台")} →
                    </a>
                    <a
                      href={
                        zh ? "./recruiting-zh.html" : "./recruiting-en.html"
                      }
                    >
                      {t("Recruiting guide", "猎头指南")}
                    </a>
                  </div>
                </div>
                <div className="role-intro">
                  <h2>{t("For job seekers", "我在找工作")}</h2>
                  <p>
                    {t(
                      "Search for jobs, tailor your résumé to each role, track applications and practise interviews on your computer. No résumé upload required.",
                      "搜索合适的岗位，按职位要求修改简历，跟踪每次投递，再用投过的简历练面试。简历无需上传。",
                    )}
                  </p>
                  <div className="actions">
                    <a className="btn primary" href="#/web-seeker">{t("Start my job search", "免安装找工作")} →</a>
                    <a className="btn" href={demo + "/discover"}>
                      {t("Try the job seeker workspace · demo", "试用求职工作台 · 示例")} →
                    </a>
                    <a
                      href={
                        zh ? "./job-search-zh.html" : "./job-search-en.html"
                      }
                    >
                      {t("Job search guide", "求职指南")}
                    </a>
                  </div>
                </div>
              </div>
              <small>
                {t(
                  "Real searches save to this browser. Both demos use fictional data. No login, AI key or automatic outreach.",
                  "真实岗位保存在当前浏览器。两个演示均使用虚构资料。无需登录或 AI 密钥，不会自动联系候选人或投递简历。",
                )}{" "}
                <a href="#/features">{t("Recruiter workflow", "猎头寻访流程")}</a>{" · "}
                <a href={install}>{t("Install locally", "本地安装")}</a>
              </small>
              {local && (
                <p className="local-entry">
                  <a href="#/recruit">{t("I recruit talent", "我是猎头")}</a>
                  {" · "}
                  <a href="#/app">{t("I’m looking for work", "我在找工作")}</a>
                </p>
              )}
              <div className="role-pair role-previews">
                <figure>
                  <a href={recruiter}>
                    <img
                      src={"./recruiter-" + (zh ? "zh" : "en") + ".png"}
                      alt={t(
                        "Review the author of a sample GitHub contribution",
                        "查看示例代码贡献及署名人",
                      )}
                      width="622"
                      height={zh ? 806 : 814}
                    />
                  </a>
                  <figcaption>
                    {t(
                      "Recruiting · Check a code contribution for an inference role",
                      "猎头示例 · 为推理岗位核对一条代码贡献",
                    )}
                  </figcaption>
                </figure>
                <figure>
                  <a href="#/examples">
                    <img
                      src={"./examples/resume-" + (zh ? "zh" : "en") + ".png"}
                      alt={t(
                        "View a fictional sample résumé",
                        "查看虚构简历样例",
                      )}
                      width="990"
                      height="1400"
                    />
                  </a>
                  <figcaption>
                    {t(
                      "Job search · A résumé exported from the workspace",
                      "求职示例 · 从工作台导出的简历",
                    )}
                  </figcaption>
                </figure>
              </div>
            </section>
            <section className="features" id="features">
              <h2>
                {t(
                  "For recruiters · From a contribution to a conversation",
                  "猎头 · 从技术成果找到潜在候选人",
                )}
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
            <section className="features">
              <h2>
                {t(
                  "For job seekers · From search to interview",
                  "求职者 · 从搜索岗位到准备面试",
                )}
              </h2>
              <ol className="recruit-steps">
                <li>
                  <h3>{t("Find a role", "找合适的岗位")}</h3>
                  <p>
                    {t(
                      "Try a sample job search. Check the location and skills against your experience, then save a role to explore.",
                      "在示例职位中搜索岗位，核对地点和技能要求，保存感兴趣的职位。",
                    )}
                  </p>
                </li>
                <li>
                  <h3>{t("Tailor your résumé", "按岗位改简历")}</h3>
                  <p>
                    {t(
                      "Pick a relevant project. Explain what you changed and how you checked the result. Save the résumé version for that role.",
                      "挑一段相关项目经历，写清楚你做了什么、怎么验证结果，把这版简历和岗位一起保存。",
                    )}
                  </p>
                </li>
                <li>
                  <h3>{t("Track and practise", "跟踪投递，练习面试")}</h3>
                  <p>
                    {t(
                      "After applying on the employer’s site, update the application stage. Reopen that résumé and practise answering follow-up questions.",
                      "在招聘方网站完成投递后，更新申请阶段。面试前找回投递的简历，围绕项目经历练习回答和追问。",
                    )}
                  </p>
                </li>
              </ol>
              <div className="actions left">
                <a href={demo + "/discover"}>
                  {t("Explore sample jobs", "搜索示例岗位")} →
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
            <section className="reading">
              <h2>
                {t("Work locally, with or without AI", "本地使用，AI 可选")}
              </h2>
              <p>
                {t(
                  "In the browser, search Crossref and GitHub or review existing contacts. Install locally for integrated arXiv search and account connections. Keep your shortlist, outreach notes and follow-up dates on your own computer. Job seekers can search supported job boards and manage résumé versions locally. Both workflows work without an AI key.",
                  "网页版可查 Crossref 论文、GitHub 已合并的 PR 和已有联系人。安装后还可直接检索 arXiv 和连接账号。岗位名单、联系记录和跟进日期保存在自己的电脑上。求职者可以搜索岗位，在本机管理不同版本的简历。两端基础功能都无需模型密钥。",
                )}
              </p>
              <p>
                {t(
                  "An optional model key adds bilingual sourcing terms and first-call questions for recruiters, plus résumé rewrites for job seekers. Review the input before sending it to your provider.",
                  "配置自己的模型密钥后，猎头可以扩展双语检索词、准备首轮沟通提纲，求职者可以获取简历改写建议。调用前请核对发给模型的内容。",
                )}
              </p>
              <div className="actions left">
                <a href={install}>{t("Local setup guide", "本机安装指南")} →</a>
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
