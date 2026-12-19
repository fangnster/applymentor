import React, { useState } from "react";
import type { T } from "./webJobs";
import { type Topic, topicNames } from "./roleFocus";
import { communityCount, watchNotes, notesEnabled } from "./usage";
import { repo } from "./signals";
import { readingList } from "./communityCases";

const english = topicNames((en) => en);
const chinese = topicNames((_, zh) => zh);
const labels = Object.fromEntries(
  Object.keys(english).map((key: Topic) => [key, [english[key], chinese[key]]]),
);

// Count attention to the actual summary, not the container or automatic recommendations.
function useReading(hiring: boolean, id?: number) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const element = ref.current;
    if (!element || !id || !("IntersectionObserver" in window)) return;
    let visible = false,
      disposed = false;
    let timer: number | undefined;
    function schedule() {
      window.clearTimeout(timer);
      if (
        !disposed &&
        visible &&
        notesEnabled() &&
        document.visibilityState === "visible"
      ) {
        timer = window.setTimeout(() => {
          if (document.visibilityState === "visible")
            communityCount(hiring, "note_read", id);
        }, 4000);
      }
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visible = entry.isIntersecting && entry.intersectionRatio >= 0.6;
          schedule();
        }
      },
      {
        threshold: 0.6,
        rootMargin:
          "-" +
          (document.querySelector(".am-top")?.clientHeight || 0) +
          "px 0px 0px",
      },
    );
    observer.observe(element);
    const unwatch = watchNotes(schedule);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      disposed = true;
      observer.disconnect();
      unwatch();
      document.removeEventListener("visibilitychange", schedule);
      window.clearTimeout(timer);
    };
  }, [hiring, id]);
  return ref;
}
function ShareNote({
  t,
  text,
  onCopied,
}: {
  t: T;
  text: string;
  onCopied: () => void;
}) {
  const [status, notify] = useState("");
  return (
    <details className="am-copy-note">
      <summary>
        {t("Share this note with a friend", "把这条经验分享给朋友")}
      </summary>
      <small>
        {t(
          "Only the text below will be copied. Send it yourself if you wish.",
          "只复制以下内容，不带个人笔记。复制后由你自行转发。",
        )}
      </small>
      <textarea
        readOnly
        rows={5}
        aria-label={t("Note preview", "经验卡预览")}
        value={text}
        onFocus={(e) => e.target.select()}
      />
      <button
        type="button"
        className="plain"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            onCopied();
            notify(t("Copied", "已复制"));
          } catch {
            notify(
              t(
                "Select the preview and copy manually.",
                "请选中上方预览手动复制。",
              ),
            );
          }
        }}
      >
        {t("Copy with source", "连同出处一起复制")}
      </button>{" "}
      <small role="status">{status}</small>
    </details>
  );
}
export function CommunityReading({
  t,
  focus,
  hiring,
  useTip,
}: {
  t: T;
  focus: Topic;
  hiring: boolean;
  useTip: (s: string) => boolean;
}) {
  const all = readingList(focus, hiring);
  const [query, search] = useState("");
  const [related, limit] = useState(false);
  const [setback, changePrompt] = useState(false);
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const results = all.filter((e) => {
    if (!terms.length) return true;
    const text = [
      e.source,
      e.year,
      ...e.title,
      ...e.account,
      ...e.seeker,
      ...e.recruiter,
      ...e.topics.flatMap((k) => labels[k]),
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  const focused = results.filter((e) => e.topics.includes(focus));
  const entries = related ? focused : results;
  if (terms.length) {
    const inTitle = (row: (typeof entries)[number]) =>
      terms.every((term) => row.title.join(" ").toLowerCase().includes(term));
    entries.sort((a, b) => Number(inTitle(b)) - Number(inTitle(a)));
  }
  const [index, pick] = useState(0);
  const item = entries[index];
  const reading = useReading(hiring, item?.id);
  const names = topicNames(t);
  const name = (key: Topic) =>
    key === "other" ? t("Across roles", "通用经验") : names[key];
  const matches = focused.length;
  const action = item ? t(...(hiring ? item.recruiter : item.seeker)) : "";
  // This preview is made entirely of fixed labels. Never read the practice
  // plan, testimonials, a job description or the page URL into a share link.
  const role = name(focus);
  const title =
    "[Experience] " +
    role +
    " · " +
    (hiring ? t("Recruiting", "猎头寻访") : t("Job search", "求职"));
  const body = setback
    ? hiring
      ? t(
          "The search stalled when …\nNext time I’ll confirm …",
          "这次寻访卡在……\n下次我会提前确认……",
        )
      : t(
          "What caught me off guard was …\nNext time I’ll ask …",
          "我没想到的是……\n下次我会先问……",
        )
    : hiring
      ? t(
          "One thing I checked before recommending someone was …\nWhat changed after that …",
          "推荐人选前，我多核实了……\n核实后，结果是……",
        )
      : t(
          "One question I asked was …\nThe answer changed my next step because …",
          "我问过的一句话是……\n听完回答，我决定……",
        );
  const draft = repo + "/issues/new?" + new URLSearchParams({ title, body });
  function quick() {
    const box = document.querySelector<HTMLDetailsElement>(
      ".starter-check details.feedback",
    );
    if (!box) return;
    box.open = true;
    const select = document.querySelector<HTMLSelectElement>(
      ".starter-check select",
    );
    select?.focus({ preventScroll: true });
    select?.scrollIntoView({ block: "center" });
  }
  return (
    <article className="am-reading">
      <header>
        <h2>{t("From the community", "社区经验选读")}</h2>
        <small>
          {all.length}
          {t(" sourced notes", " 条公开帖摘编")}
        </small>
      </header>
      <div className="am-case-filter">
        <input
          type="search"
          autoComplete="off"
          maxLength={100}
          value={query}
          aria-label={t("Search all notes locally", "本机搜索经验")}
          placeholder={t(
            "Search · e.g. cache, churn",
            "搜中英文，如背调、缓存",
          )}
          onChange={(e) => {
            search(e.currentTarget.value);
            pick(0);
          }}
        />
        <button
          type="button"
          className="plain"
          aria-pressed={related}
          onClick={() => {
            limit(!related);
            pick(0);
          }}
        >
          {related ? "✓ " : ""}
          {t("This focus only", "只看本方向")} · {matches}
        </button>
      </div>
      {!item ? (
        <p role="status">
          {t(
            "No matches. Try a shorter term or another focus.",
            "没找到，试试更短的关键词或其他方向。",
          )}{" "}
          <button
            type="button"
            className="link"
            onClick={() => {
              search("");
              limit(false);
              pick(0);
            }}
          >
            {t("Reset", "清除筛选")}
          </button>
        </p>
      ) : (
        <>
          <div className="am-reading-nav">
            <select
              value={index}
              aria-label={t("Browse sourced accounts", "浏览经验原文摘要")}
              onChange={(e) => pick(Number(e.currentTarget.value))}
            >
              {entries.map((e, i) => (
                <option value={i} key={e.url}>
                  {i + 1}/{entries.length} · {t(...e.title)}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="plain"
              disabled={entries.length < 2}
              onClick={() => pick((index + 1) % entries.length)}
            >
              {t("Next", "换一条")} →
            </button>
          </div>
          <div aria-live="polite">
            <div ref={reading}>
              <h3>{t(...item.title)}</h3>
              <p>{t(...item.account)}</p>
            </div>
            <small>
              {item.topics.map(name).join(" / ")} ·{" "}
              {item.language === "zh"
                ? t("Chinese", "中文")
                : t("English", "英文")}{" "}
              · {item.year} ·{" "}
              <a
                onClick={() => communityCount(hiring, "note_source", item.id)}
                href={item.url}
                rel="noopener noreferrer"
                target="_blank"
              >
                {item.source} · {t("Source", "读原帖")} ↗
              </a>
            </small>
            <div className="am-takeaway">
              <b>
                {hiring
                  ? t(
                      "ApplyMentor · Ask before referring",
                      "千里策建议 · 推荐前核对",
                    )
                  : t("ApplyMentor · Try this", "千里策建议 · 试着做一次")}
              </b>
              <p>{action}</p>
              <button
                type="button"
                className="link"
                onClick={() => {
                  if (useTip(action))
                    communityCount(hiring, "note_plan", item.id);
                }}
              >
                {t("Use in my private plan", "写入本页私人练习计划")} →
              </button>
            </div>
          </div>
          <ShareNote
            onCopied={() => communityCount(hiring, "note_copy", item.id)}
            key={item.url + t("en", "zh")}
            t={t}
            text={[
              t(...item.title),
              t(...item.account),
              item.source + " · " + item.year + " · " + item.url,
              t("ApplyMentor suggestion · ", "千里策建议 · ") + action,
            ].join("\n")}
          />
        </>
      )}
      <small>
        {t(
          "Summaries of public accounts, unverified and excluded from feedback counts. Source sites may require sign-in.",
          "经历未经独立核实，不计入站内反馈。原站可能需要登录。",
        )}
      </small>
      <section className="am-share-brief">
        <b>{t("What happened in your case?", "你遇到的情况呢？")}</b>
        <p>
          {t(
            "Asked one of the seven questions below? Pick a result for private advice. Sharing is optional.",
            "问过下方七个问题中的一个？选个结果先看建议。无需写经过，是否提交由你决定。",
          )}
        </p>
        <button type="button" className="plain" onClick={quick}>
          {t("Choose a question · no account", "选问题和结果 · 免登录")}
        </button>
        <details>
          <summary>
            {t(
              "Prefer to write one line? Preview a public GitHub draft",
              "想多说一句？预览 GitHub 公开草稿",
            )}
          </summary>
          <p>
            {t(
              "A setback is useful too. Leave out names, employers and private conversations. Only the template below goes into the GitHub URL when opened. Posting there reveals your account.",
              "没谈成也有用。请去掉姓名、企业和私聊原文。打开 GitHub 时，只有以下模板会写入网址。发布后会公开你的账号。",
            )}
          </p>
          <div
            className="am-prompts"
            role="group"
            aria-label={t("Draft type", "草稿类型")}
          >
            <button
              type="button"
              className="plain"
              aria-pressed={!setback}
              onClick={() => changePrompt(false)}
            >
              {t("What worked", "有用的做法")}
            </button>
            <button
              type="button"
              className="plain"
              aria-pressed={setback}
              onClick={() => changePrompt(true)}
            >
              {t("A setback", "踩过的坑")}
            </button>
          </div>
          <p className="am-preview">
            {title}
            {"\n"}
            {body}
          </p>
          <a
            onClick={() => communityCount(hiring, "forum_draft")}
            href={draft}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("Edit on GitHub before posting", "去 GitHub 编辑，确认后再发")} ↗
          </a>
        </details>
      </section>
    </article>
  );
}
