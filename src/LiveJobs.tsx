import {
  OtherBoards,
  NetworkPanel,
  remember,
  recent,
  cacheKey,
} from "./SeekerNetwork";
import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  ArrowRight,
  Bookmark,
  Check,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import {
  ageLabel,
  publicPosting,
  readRequirements,
  searchBoards,
  safeQuery,
  inHK,
  type SearchResult,
  type Hit,
} from "./jobSearch";
import {
  boardLinks,
  origin,
  topicNames,
  type Listing,
  type T,
} from "./webJobs";
type Props = {
  t: T;
  onSave: (job: Listing) => void;
  isSaved: (job: Listing) => boolean;
  showExamples: () => void;
};
export function LiveJobs({ t, onSave, isSaved, showExamples }: Props) {
  const [cache, setCache] = useState(recent);
  const [noCache, warnCache] = useState(false);
  const [cached, viewCached] = useState(false);
  const [term, setTerm] = useState("Credit Analyst"),
    [city, setCity] = useState("Hong Kong"),
    [site, setSite] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null),
    [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false),
    [related, showRelated] = useState(false);
  const [only, setOnly] = useState(""),
    [days, setDays] = useState(0);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  function reset() {
    active.current?.abort();
    active.current = null;
    setBusy(false);
    setResult(null);
    warnCache(false);
    viewCached(false);
    setProblem("");
    setOnly("");
    setDays(0);
    showRelated(false);
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    reset();
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    const timer = setTimeout(() => controller.abort(), 40000);
    try {
      const response = await searchBoards(term, city, site, controller.signal);
      if (active.current !== controller) return;
      setResult(response);
      if (response.hits.length) {
        const latest = { term, city, site, time: Date.now(), result: response };
        if (remember(latest)) setCache(latest);
        else warnCache(true);
      }
      showRelated(!response.hits.some((j) => !j.related));
    } catch (err) {
      if (active.current === controller)
        setProblem(
          controller.signal.aborted
            ? "timeout"
            : err instanceof Error
              ? err.message
              : "network",
        );
    } finally {
      clearTimeout(timer);
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  const filtered = (result?.hits || []).filter(
    (j) =>
      (!only || origin(j.url) === only) &&
      (!days ||
        (j.ageMinutes !== null &&
          Date.parse(j.indexed) + 86400000 - j.ageMinutes * 60000 >=
            Date.now() - days * 86400000)),
  );
  const count = filtered.filter((j) => !j.related).length;
  const jobs = filtered.filter((j) => j.related === related);
  const sameRole = (j: Hit) =>
    j.title.toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g, "");
  const duplicate = (j: Hit, i: number) =>
    jobs
      .slice(0, i)
      .some(
        (other) =>
          sameRole(other) === sameRole(j) &&
          other.company.split(/[ (]/)[0].toLowerCase() ===
            j.company.split(/[ (]/)[0].toLowerCase(),
      );
  const issues: Record<string, string> = {
    storage: t("Cannot clear browser storage.", "浏览器无法清除缓存。"),
    timeout: t(
      "Search timed out. Retry with one source.",
      "查询超时，可以选一个平台重试。",
    ),
    fields: t(
      "Enter a role and a location only. Leave out URLs and personal details.",
      "请填写职位词和地点，勿输入网址、电话或邮箱。",
    ),
    limit: t(
      "The public search quota is exhausted. Try later or check the original sites.",
      "公共搜索额度暂时用完，请稍后重试或查看原站。",
    ),
    format: t(
      "The index format has changed. Check the original sites.",
      "无法识别索引格式，请查看原站。",
    ),
  };
  function save(hit: Hit) {
    const { title, company, city, url, summary, english, topic } = hit;
    onSave({
      title,
      company,
      city,
      url,
      summary,
      english,
      topic,
      fromSearch: true,
    });
  }
  return (
    <>
      <form className="ws-search ws-live" onSubmit={submit}>
        <div className="ws-query">
          <label>
            <Search />
            <input
              type="search"
              aria-label={t("Job title", "职位关键词")}
              placeholder={t("Job title", "职位关键词")}
              maxLength={90}
              required
              value={term}
              onChange={(e) => {
                reset();
                setTerm(e.target.value);
              }}
            />
          </label>
          <input
            type="search"
            aria-label={t("Location", "工作地点")}
            placeholder={t("Location", "工作地点")}
            maxLength={70}
            required
            value={city}
            onChange={(e) => {
              reset();
              setCity(e.target.value);
              if (!inHK(e.target.value) && site === "JobsDB") setSite("");
            }}
          />
          <select
            aria-label={t("Source", "职位来源")}
            value={site}
            onChange={(e) => {
              reset();
              setSite(e.target.value);
            }}
          >
            <option value="">
              {inHK(city) ? "LinkedIn + JobsDB" : "LinkedIn"}
            </option>
            <option>LinkedIn</option>
            <option disabled={!inHK(city)}>JobsDB</option>
          </select>
          <button className="primary" type="submit" disabled={busy}>
            {busy ? (
              t("Searching…", "搜索中…")
            ) : result ? (
              <>
                <RefreshCw />
                {t("Refresh", "重新搜索")}
              </>
            ) : (
              <>
                <Search />
                {t("Search jobs", "联网搜职位")}
              </>
            )}
          </button>
        </div>
        <div className="ws-row ws-chips">
          <small>{t("Try", "试试")}</small>
          {[
            "Credit Analyst",
            "Fixed Income Analyst",
            "Credit Risk Analyst",
            "Data Analyst",
            "Software Engineer",
          ].map((word) => (
            <button
              key={word}
              type="button"
              aria-pressed={term === word}
              onClick={() => {
                if (term !== word) {
                  reset();
                  setTerm(word);
                }
              }}
            >
              {word}
            </button>
          ))}
        </div>
        <small>
          {t(
            "Search sends only the role, location and selected board URLs to the Parallel public index. No résumé or account. Results may lag. The last successful search is cached here.",
            "点击搜索后，仅将含职位词和地点的公开招聘页网址发给 Parallel 搜索服务。不会传送简历或账号资料。索引可能滞后。仅缓存最近一次有结果的搜索。",
          )}{" "}
          <a
            href="https://parallel.ai/privacy-policy"
            target="_blank"
            rel="noreferrer"
          >
            {t("Privacy", "隐私说明")}
          </a>
        </small>
        <div className="ws-row ws-links">
          <b>{t("Check the source", "原站核对")}</b>
          {safeQuery(term, city) &&
            boardLinks(term, city)
              .filter(([name]) => name !== "JobsDB" || inHK(city))
              .map(([name, url]) => (
                <a key={name} href={url} target="_blank" rel="noreferrer">
                  {name}
                  <ExternalLink />
                </a>
              ))}
          {!inHK(city) && (
            <small>
              {t("JobsDB here covers Hong Kong only.", "JobsDB 仅支持香港。")}
            </small>
          )}
          <button
            type="button"
            className="plain"
            onClick={() => {
              reset();
              showExamples();
            }}
          >
            {t("Offline examples", "查看离线示例")}
          </button>
        </div>
      </form>
      <OtherBoards t={t} term={term} city={city} />
      <NetworkPanel
        t={t}
        city={city}
        term={term}
        expand={!!problem || !!result?.unavailable.length}
      />
      {noCache && (
        <p role="status">
          {t(
            "Storage unavailable. This search was not cached.",
            "未能在本机缓存本次结果，请检查存储空间。",
          )}
        </p>
      )}
      {cache && !busy && (!result?.hits.length || cached) && (
        <div className="ws-row ws-cache">
          <small>
            {cached
              ? t("Saved results, not a live query", "本机缓存，非本次联网查询")
              : t("Last saved search", "上次查询，保存在本机")}{" "}
            · {cache.term} · {cache.city} ·{" "}
            {new Date(cache.time).toLocaleString()}
          </small>
          <div className="ws-tools">
            {!cached && (
              <button
                onClick={() => {
                  reset();
                  setTerm(cache.term);
                  setCity(cache.city);
                  setSite(cache.site);
                  viewCached(true);
                  setResult(cache.result);
                  showRelated(!cache.result.hits.some((j) => !j.related));
                }}
              >
                {t("View saved results", "查看上次结果")}
              </button>
            )}
            <button
              className="plain"
              onClick={() => {
                try {
                  localStorage.removeItem(cacheKey);
                  setCache(null);
                  if (cached) reset();
                } catch {
                  setProblem("storage");
                }
              }}
            >
              {t("Forget search", "清除搜索缓存")}
            </button>
          </div>
        </div>
      )}
      {busy && (
        <div role="status" className="ws-row ws-card ws-count">
          <span>
            {t(
              "Looking up public listings…",
              "正在查询公开职位，通常需要几秒钟…",
            )}
          </span>
          <button onClick={reset}>{t("Cancel", "取消搜索")}</button>
        </div>
      )}
      {problem && (
        <div role="alert">
          {issues[problem] ||
            t(
              "Search unavailable. Check your connection or open the original sites.",
              "暂时无法联网查询，请检查网络或打开原站。",
            )}
        </div>
      )}
      {result && (
        <>
          {result.unavailable.length > 0 && (
            <p className="ws-unavailable">
              {result.unavailable.join("、")}
              {t(
                " · No readable recent list. The site may restrict access or the index may be stale. Check the original site.",
                " 暂无可读取的近期列表，可能受访问限制或索引过旧。请到原站核对。",
              )}
            </p>
          )}
          {result.unavailable.length < result.searched.length && (
            <>
              <div className="ws-row ws-count">
                <div className="ws-tools">
                  <button
                    aria-pressed={!related}
                    onClick={() => showRelated(false)}
                  >
                    {t("Title matches", "直接匹配")} · {count}
                  </button>
                  <button
                    aria-pressed={related}
                    onClick={() => showRelated(true)}
                  >
                    {t("Related", "相关岗位")} · {filtered.length - count}
                  </button>
                </div>
                <div className="ws-tools">
                  {result.searched.length > 1 && (
                    <select
                      aria-label={t(
                        "Filter results by source",
                        "筛选搜索结果来源",
                      )}
                      value={only}
                      onChange={(e) => {
                        setOnly(e.target.value);
                        showRelated(false);
                      }}
                    >
                      <option value="">{t("Both sources", "全部来源")}</option>
                      {result.searched.map((name) => (
                        <option key={name}>{name}</option>
                      ))}
                    </select>
                  )}
                  <select
                    aria-label={t("Age", "发布时间")}
                    value={days}
                    onChange={(e) => setDays(Number(e.target.value))}
                  >
                    <option value={0}>{t("Newest first", "最新优先")}</option>
                    {[1, 7, 30].map((d) => (
                      <option key={d} value={d}>
                        {t("Past " + d + " days", "近 " + d + " 天")}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <small className="ws-disclaimer">
                {t(
                  "Public results only. Times are estimates based on the indexed list. Verify availability on the original site.",
                  "仅含公开列表可见的岗位。发布时间按索引日期与原页标注估算，是否仍在招请以原站为准。",
                )}
              </small>
              {jobs.length === 0 && (
                <div className="ws-card">
                  <h3>{t("No matches in this view", "当前筛选下暂无结果")}</h3>
                  <p>
                    {t(
                      "Try another role, source or time range.",
                      "可以切换匹配范围、来源或时间，也可以换个关键词再搜。",
                    )}
                  </p>
                </div>
              )}
              <div className="ws-grid">
                {jobs.map((j, i) => (
                  <article key={j.url} className="ws-card ws-job">
                    <div className="ws-row">
                      <span className="ws-tag">{origin(j.url)}</span>
                      <small>{ageLabel(j, t)}</small>
                    </div>
                    <h3>{j.title}</h3>
                    {duplicate(j, i) && (
                      <small>
                        {t("Possible repeat posting", "疑似重复发布，请核对")}
                      </small>
                    )}
                    <div className="ws-org">
                      {j.company} · {j.city}
                    </div>
                    <p>
                      {j.summary ||
                        t(
                          "Open the posting to check requirements and application details.",
                          "请打开原文核对工作职责及申请要求。",
                        )}
                    </p>
                    <small>
                      {j.topic !== "other"
                        ? topicNames(t)[j.topic] + " · "
                        : ""}
                      {t("Indexed ", "索引日期 ")}
                      {j.indexed}
                    </small>
                    <div className="ws-row">
                      <a
                        className="ws-out"
                        href={j.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t("View posting", "查看原文")}
                        <ExternalLink />
                      </a>
                      <button
                        className={isSaved(j) ? "" : "primary"}
                        onClick={() => save(j)}
                      >
                        {isSaved(j) ? (
                          <>
                            <Check />
                            {t("Saved · Open", "已收藏 · 打开")}
                            <ArrowRight />
                          </>
                        ) : (
                          <>
                            <Bookmark />
                            {t("Save job", "收藏职位")}
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}

export function JobRequirements({
  url,
  t,
  save,
}: {
  url: string;
  t: T;
  save: (summary: string) => boolean;
}) {
  const latest = useRef(save);
  latest.current = save;
  const [status, set] = useState("");
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  if (!publicPosting(url)) return null;
  async function load() {
    const controller = new AbortController();
    active.current = controller;
    set("busy");
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const result = await readRequirements(url, controller.signal);
      if (!controller.signal.aborted)
        set(latest.current(result) ? "saved" : "failed");
      else set("failed");
    } catch (e) {
      set(e instanceof Error ? e.message : "failed");
    } finally {
      clearTimeout(timer);
    }
  }
  return (
    <div className="ws-tools">
      <button disabled={status === "busy"} onClick={load}>
        {status === "busy"
          ? t("Reading…", "读取中…")
          : t("Load job requirements", "联网读取岗位要求")}
      </button>
      <small>
        {!status
          ? t(
              "Sends only the public posting URL to Parallel. Replaces the job summary if successful.",
              "只向 Parallel 发送这条公开职位网址。成功后用岗位要求替换摘要。",
            )
          : status === "busy"
            ? ""
            : status === "saved"
              ? t(
                  "Saved. Check against the original posting.",
                  "已保存，请对照原站核实。",
                )
              : status === "closed"
                ? t(
                    "This posting appears closed. Check the source.",
                    "原页显示招聘可能已结束，请核对。",
                  )
                : t(
                    "Could not load. Original record unchanged.",
                    "暂时无法读取，原记录未改动。",
                  )}
      </small>
    </div>
  );
}
