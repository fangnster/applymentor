import { PublicHeader, RoleHome, SupportLinks, guideURL } from "./PublicUI";
export { SupportLinks } from "./PublicUI";
import { Funding } from "./Funding";
import { matches } from "./match";
import React, { useState, useEffect } from "react";
import { Star, X, Search, ChevronRight, BookOpen } from "lucide-react";
const Community = React.lazy(() =>
  import("./Mentor")
    .then(({ Community }) => ({ default: Community }))
    .catch(() => ({
      default: ({ t }) => (
        <a href={location.href} onClick={(e) => { e.preventDefault(); location.reload(); }}>
          {t("Reload community", "重新加载经验广场")}
        </a>
      ),
    })),
);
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
  if (
    !local ||
    location.hash.startsWith("#/demo") ||
    location.hash.startsWith("#/web-")
  )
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
type Resource = {
  category: string;
  title: string;
  zhTitle: string;
  body: string;
  zhBody: string;
  url?: string;
};
export function Library({ t, zh, web = false }: any) {
  const [items, set] = useState<Resource[]>([]),
    [cat, C] = useState(""),
    [copied, notify] = useState(""),
    [q, Q] = useState(""),
    [err, E] = useState(false);
  const categories = {
    Board: t("Find jobs", "招聘平台"),
    Research: t("PhD & research", "博士与科研"),
    Sourcing: t("Sourcing & verification", "猎头寻访与核实"),
    Resume: t("Résumé", "简历"),
    Email: t("Email templates", "邮件模板"),
    Interview: t("Interview questions", "面试题"),
    Practice: t("Practice plans", "练习计划"),
    Guide: t("Application checks", "求职核对清单"),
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
      <h1>{t("Resource library", "求职资源库")}</h1>
      <p>
        {t(
          "Find a hiring site, check a contribution or copy a template. Replace the brackets with your own facts.",
          "找招聘网站、核对研究成果，或复制一份模板。使用前请把方括号内容换成真实经历。",
        )}
      </p>
      {web && (
        <nav className="actions" aria-label={t("Guides", "使用指南")}>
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
            ? found.length + " / " + items.length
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
      {!found.length && items.length > 0 && (
        <p>{t("No matching resources", "没有匹配的资源")}</p>
      )}
      {Object.keys(categories).map((k) => {
        const group = found.filter((r) => r.category === k);
        return group.length ? (
          <section key={k}>
            <h2>{categories[k]}</h2>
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
  if (
    ![
      "community",
      "examples",
      "library",
      "install",
      "features",
      "capabilities",
    ].includes(route)
  )
    return <RoleHome {...{ t, zh, toggle }} />;
  return (
    <div className="am-surface">
      <PublicHeader {...{ t, zh, toggle }} section="other" />
      <div className="site am-secondary">
        {route === "community" ? (
          <React.Suspense fallback={<p role="status">{t("Loading…", "加载中…")}</p>}>
            <Community t={t} />
          </React.Suspense>
        ) : route === "examples" ? (
          <main className="reading">
            <h1>{t("Résumé examples", "中英文简历样例")}</h1>
            <ResumeExample key={zh ? "zh" : "en"} {...{ t, zh }} />
            <a href="#/web-seeker">
              {t("Job seeker workspace", "求职工作台")} →
            </a>
          </main>
        ) : route === "library" ? (
          <main className="reading">
            <Library {...{ t, zh }} web />
          </main>
        ) : route === "install" ? (
          <main className="reading">
            <h1>{t("Run it on your computer", "在本机运行")}</h1>
            {local && (
              <nav className="actions">
                <a className="btn" href="#/recruit">
                  {t("I recruit talent", "我是猎头")}
                </a>
                <a className="btn" href="#/app">
                  {t("I’m looking for work", "我在找工作")}
                </a>
              </nav>
            )}
            <h2>{t("Job search without installation", "免安装求职版")}</h2>
            <p>
              {t(
                "Open the browser workspace or save the single HTML file. Search and track jobs without an account or AI key. Use the same browser and file location each time.",
                "可以直接在线使用，或保存单个 HTML 文件。不注册、不配 AI 也能搜岗位、记录投递。请固定使用同一浏览器和文件位置。",
              )}
            </p>
            <div className="actions">
              <a className="btn primary" href="#/web-seeker">
                {t("Start my job search", "免安装找工作")} →
              </a>
              <a
                className="btn"
                download="ApplyMentor.html"
                href="./ApplyMentor.html"
              >
                {t("Download HTML", "下载单文件网页")}
              </a>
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
        ) : route === "capabilities" ? (
          <main className="reading" id="capabilities">
            <h1>{t("Online features & AI", "在线版基础功能与 AI")}</h1>
            <h2>{t("Without an AI key", "不配 AI 密钥")}</h2>
            <p>
              {t(
                "Job seekers can search, save roles, edit a résumé, record applications and practise interviews. Recruiters can check paper authors and merged contributions, draft outreach and schedule follow-ups.",
                "求职可以搜岗位、收藏、改简历、记投递和练面试。猎头可以查论文与代码贡献、核实署名、起草联系话术和安排跟进。",
              )}
            </p>
            <h2>{t("Optional AI for job seekers", "求职版可选 AI")}</h2>
            <p>
              {t(
                "Choose DeepSeek, Qwen, OpenAI or Claude in AI settings for fit analysis, an English summary or interview feedback. Your provider may charge for requests. Review the preview before sending. It may include your entire résumé.",
                "在「AI 设置」中选择 DeepSeek、通义千问、OpenAI 或 Claude，用于匹配分析、英文摘要和面试点评。服务商可能收费，预览可能包含整份简历，确认前请删除敏感信息。",
              )}
            </p>
            <p>
              {t(
                "Search sends your query to external indexes. Keep private information out of search terms. Export a backup before clearing this browser.",
                "联网查询会将检索词发送给外部服务，请勿输入隐私信息。清理浏览器前记得备份。",
              )}
            </p>
            <div className="actions">
              <a href={guideURL(false, zh)}>
                {t("Job seeker guide", "求职指南")}
              </a>
              <a href={guideURL(true, zh)}>
                {t("Recruiter guide", "猎头指南")}
              </a>
            </div>
          </main>
        ) : (
          <>
            <main className="reading">
              <section id="features">
                <h1>{t("Recruiter workflow", "猎头寻访流程")}</h1>
                <ol className="recruit-steps">
                  <li>
                    {t(
                      "Create a role and choose public search terms.",
                      "新建寻访岗位，选取公开检索词。",
                    )}
                  </li>
                  <li>
                    {t(
                      "Check authorship on papers and code contributions.",
                      "从论文和代码贡献核对个人经历。",
                    )}
                  </li>
                  <li>
                    {t(
                      "Draft an introduction and set a follow-up date.",
                      "写联系话术，安排下次跟进。",
                    )}
                  </li>
                </ol>
                <a className="btn primary" href="#/web-recruit">
                  {t("Try online", "在线体验")}
                </a>
              </section>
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
          <a href="#/community">{t("Stories", "经验广场")}</a>
          <a href={repo + (zh ? "/blob/main/README.zh-CN.md" : "")}>GitHub ↗</a>
        </footer>
      </div>
    </div>
  );
}
