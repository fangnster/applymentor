import { Checks } from "./Checks";
import { FieldNote, Patterns } from "./FieldNotes";
import React, { useState } from "react";
const repo = "https://github.com/fangnster/applymentor";
const query =
  "repo:" + new URL(repo).pathname.slice(1) + ' is:issue in:title "Experience"';
const browse = repo + "/issues?q=" + encodeURIComponent(query);
const external = { target: "_blank", rel: "noopener noreferrer" };
export function Stories({
  demo = false,
  t,
  add = undefined as undefined | ((text: string, source: string) => void),
}) {
  const [items, set] = useState<any[]>([]),
    [page, P] = useState(0),
    [more, M] = useState(false),
    [busy, B] = useState(false),
    [error, E] = useState(false),
    [q, Q] = useState(""),
    [sort, S] = useState("created"),
    [source, setSource] = useState(""),
    [draft, D] = useState(""),
    [done, F] = useState(false);
  async function load(n: number, order = sort) {
    B(true);
    E(false);
    try {
      const url = new URL("https://api.github.com/search/issues");
      url.search = new URLSearchParams({
        q: query,
        sort: order,
        order: "desc",
        page: String(n),
        per_page: "20",
      }).toString();
      const r = await fetch(url, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        redirect: "error",
        signal: AbortSignal.timeout(12000),
      });
      if (!r.ok) throw Error();
      const data = await r.json();
      if (!Array.isArray(data.items) || data.incomplete_results) throw Error();
      const posts = data.items.filter(
        (x) =>
          Number.isSafeInteger(x?.number) &&
          x.number > 0 &&
          /^\[Experience\]/i.test(x.title) &&
          !x.pull_request &&
          x.html_url === repo + "/issues/" + x.number,
      );
      set(posts);
      P(n);
      S(order);
      M(n * 20 < Math.min(data.total_count, 1000));
    } catch {
      E(true);
    } finally {
      B(false);
    }
  }
  const cards = items.filter((x) =>
    (x.title + " " + (x.body || ""))
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  function useTip(value: string, id = 0) {
    if (
      draft.trim() &&
      !confirm(
        t("Replace your unsaved practice plan?", "替换尚未保存的练习计划？"),
      )
    )
      return;
    setSource(id ? "story:" + id : "");
    D(value);
    document.getElementById("story-plan")?.focus();
    F(false);
  }
  const tips = [
    [
      t("Cross-border engineering interviews", "出海开发面试"),
      t(
        "Explain one public or fictional change in English. Name a constraint, an alternative you rejected and the test that could prove you wrong. Ask a peer to challenge your reasoning.",
        "用英语讲一次公开或虚构的代码改动。说清一个限制、一个放弃的方案，以及哪项测试能推翻你的判断。请同行追问一次。",
      ),
    ],
    [
      t("Screening", "筛选"),
      t(
        "Before editing my résumé, ask which office days are mandatory. Record the answer against the posting.",
        "改简历前先问清每周必须到岗几天，把答案记在对应职位里。",
      ),
    ],
    [
      t("Application", "投递"),
      t(
        "Pick one requirement. Write down my own action, the result and how I verified it. Remove unsupported claims.",
        "挑一条岗位要求，写清我做了什么、结果如何、怎么核实，删掉没有依据的表述。",
      ),
    ],
    [
      t("After an interview", "面试复盘"),
      t(
        "Rebuild one answer I struggled with. Record a 90-second version, check what I personally contributed and try again tomorrow.",
        "选一道没答好的问题，用 90 秒重答，检查有没有讲清自己的贡献，明天再练一次。",
      ),
    ],
  ];
  return (
    <section className="stories">
      <h2>{t("Learn from other searches", "求职经验广场")}</h2>
      <Checks demo={demo} t={t} useTip={useTip} canSave={!!add} />
      <small>
        {t(
          "Want to contribute? GitHub posts show your account. You can keep personal reactions in the local job note instead.",
          "想贡献经验？GitHub 投稿会显示账号。担心身份暴露时，可以只在本机职位详情记下来。",
        )}
      </small>
      <FieldNote t={t} />
      <Patterns t={t} add={add} />
      <p>
        <a
          target="_blank"
          rel="noreferrer"
          href={t(
            "?lang=en&case=tech&exercise=retry#/demo/job/demo0",
            "?lang=zh&case=developer&exercise=retry#/demo/job/demo0",
          )}
        >
          {t(
            "Try the retry interview question",
            "一起练题 · 请求超时，怎样避免重复预订？",
          )}
        </a>
        {" · "}
        <a {...external} href={browse + "%20Retry"}>
          {t("Compare public approaches", "看同行公开解法")}
        </a>
      </p>
      <p>
        {t(
          "Read a public story, ask a follow-up or react on GitHub. Try one idea and return to the thread with what changed. Include the role type and limits of the advice. Remove identifying details. Public replies show your GitHub account. Keep [Experience] at the start of the title to appear here.",
          "看看别人怎么筛选、改稿、复盘。在 GitHub 原帖点赞、追问，试过之后再回帖说说效果和适用条件。请先脱敏，公开互动会显示 GitHub 账号。发帖请保留标题开头的 [Experience]，便于广场收录。",
        )}
      </p>
      <a
        {...external}
        href={
          repo +
          "/issues/new?template=" +
          t("experience-en.md", "experience.md")
        }
      >
        {t("Share an experience", "分享我的经验")}
      </a>{" "}
      ·{" "}
      <a {...external} href={browse}>
        {t("Browse on GitHub", "去 GitHub 看全部")}
      </a>
      <p>
        {t(
          "Loading contacts GitHub only when requested. No account, model or workspace data is needed. Posts are unverified. No automatic changes to rankings or training.",
          "点击加载才会访问 GitHub 公开接口，可免登录阅读，不发送工作台资料，不消耗 AI token。帖子是个人经验，未经核实，不自动改排名或训练模型。",
        )}
      </p>
      <button disabled={busy} onClick={() => load(1)}>
        {busy
          ? t("Loading…", "加载中…")
          : page
            ? t("Refresh stories", "刷新经验")
            : t("Load public stories", "加载公开经验")}
      </button>
      {page > 0 && (
        <>
          <label>
            {t("Order", "排序")}
            <select
              disabled={busy}
              value={sort}
              onChange={(e) => load(1, e.target.value)}
            >
              <option value="created">{t("Newest", "最新发布")}</option>
              <option value="comments">
                {t("Most discussed", "讨论最多")}
              </option>
            </select>
          </label>
          <label>
            {t("Search this page locally", "在本页搜索（本机过滤）")}
            <input value={q} onChange={(e) => Q(e.target.value)} />
          </label>
        </>
      )}
      {error && (
        <p role="alert">
          {t(
            "Could not refresh. GitHub may be unavailable or rate limited. Any visible results are from the last load. Try the GitHub link or the exercises below.",
            "加载失败，可能是网络不通或 GitHub 限流。已有内容保留上次结果。可直接打开 GitHub，或先试下方练习。",
          )}
        </p>
      )}
      {page > 0 && !cards.length && (
        <p role="status">
          {q
            ? t("No match on this page.", "本页没有匹配内容。")
            : t(
                "No tagged stories on this page yet. You can share the first one.",
                "本页还没有带标记的经验，欢迎分享第一篇。",
              )}
        </p>
      )}
      {cards.map((x) => (
        <article key={x.number}>
          <h3>
            {x.title.replace(/^\[Experience\]\s*/i, "") || "#" + x.number}
          </h3>
          <small>
            #{x.number} · {String(x.created_at || "").slice(0, 10)} · 👍{" "}
            {Number(x.reactions?.["+1"] || 0)} · {t("Replies", "回复")}{" "}
            {Number(x.comments || 0)}
          </small>
          <p className="excerpt">
            {String(x.body || "").slice(0, 1600)}
            {x.body?.length > 1600 ? "…" : ""}
          </p>
          <a {...external} href={repo + "/issues/" + x.number}>
            {t("Read, react or reply on GitHub", "查看全文、点赞或追问")}
          </a>{" "}
          <button
            onClick={() =>
              useTip(
                t("From story #", "经验 #") +
                  x.number +
                  " · " +
                  t("I will try … and check …", "我准备尝试……，用……检查效果。"),
                x.number,
              )
            }
          >
            {t("Plan my own experiment", "写下我准备怎么试")}
          </button>
        </article>
      ))}
      {page > 0 && (
        <div>
          <button disabled={busy || page === 1} onClick={() => load(page - 1)}>
            {t("Previous", "上一页")}
          </button>
          {page}
          <button disabled={busy || !more} onClick={() => load(page + 1)}>
            {t("Next", "下一页")}
          </button>
        </div>
      )}
      <h3>{t("Starter exercises from the project", "内置练习示例")}</h3>
      <small>
        {t(
          "Illustrations from the project team. These are not user testimonials.",
          "以下由项目提供，与真实用户投稿分开展示。",
        )}
      </small>
      {tips.map(([name, text]) => (
        <article key={name}>
          <b>{name}</b>
          <p>{text}</p>
          <button onClick={() => useTip(text)}>
            {t("Try this exercise", "试试这条方法")}
          </button>
        </article>
      ))}
      <h3>{t("What will you try?", "把经验变成我的下一步")}</h3>
      <label>
        {t("My private practice plan", "我的私人练习计划")}
        <textarea
          rows={4}
          id="story-plan"
          maxLength={1200}
          value={draft}
          onChange={(e) => {
            D(e.target.value);
            F(false);
            if (!e.target.value) setSource("");
          }}
        />
      </label>
      {add ? (
        <button
          disabled={!draft.trim()}
          onClick={() => {
            add(draft.trim(), source);
            setSource("");
            D("");
            F(true);
          }}
        >
          {t("Save as a practice task", "保存为练习任务")}
        </button>
      ) : (
        <p>
          {t(
            "This draft disappears when you leave. Copy it, or open the experience section in Growth to save a task. Nothing is posted.",
            "离开本页会清空草稿。可复制到自己的笔记，或在工作台成长页的经验广场保存任务。不会公开发布。",
          )}
        </p>
      )}
      {done && (
        <p role="status">
          {t(
            "Added to your practice tasks above. Nothing was posted.",
            "已加入上方练习任务，未公开发布。",
          )}
        </p>
      )}
    </section>
  );
}
