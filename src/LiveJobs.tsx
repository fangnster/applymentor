import { rememberFocus, detectTopic } from "./roleFocus";
import { rankApplications, type Report, type Access } from "./applicationRank";
import { bankFeed } from "./liveEmployers";
import { hosted, startSearch, fromSearch } from "./usage";
import { refreshBoardIndex } from "./boardIndex";
import { boardName, jobKey } from "./domesticJobs";
import { mainland, roleWords, mainlandLinks } from "./jobMarkets";
import {
  OtherBoards,
  NetworkPanel,
  remember,
  recent,
  cacheKey,
} from "./SeekerNetwork";
import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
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
  extendBoard,
  indexUrl,
  safeQuery,
  sourcesFor,
  inHK,
  type SearchResult,
  type Hit,
} from "./jobSearch";
import {
  checkWorkLocation,
  validSearchKey,
  discover,
  employer,
  custom,
  supportsDirectory,
} from "./extraJobs";
import { boardLinks, indeedLink, topicNames, type Listing, type T } from "./webJobs";
// Resolve external board alternatives only after a listing needs one.
const Portal = React.lazy(() => import("./EmployerRoute").then(m => ({default:m.EmployerRoute})).catch(()=>({default:()=>null})));
export function EmployerRoute(props: { job: Listing; t: T }) {
  return <React.Suspense fallback={null}><Portal {...props} /></React.Suspense>;
}
type Props = {
  initialVisit: boolean;
  t: T;
  onSave: (job: Listing, linked: boolean) => void;
  isSaved: (job: Listing) => boolean;
};
// A timestamp only. Avoid re-spending a shared public quota on repeated
// page reloads. An explicit search is always possible.
const pauseKey = cacheKey + ".pause";
function pauseRefresh(minutes: number) {
  try {
    if (minutes)
      sessionStorage.setItem(pauseKey, String(Date.now() + minutes * 60000));
    else sessionStorage.removeItem(pauseKey);
  } catch {
    /* Storage is optional. */
  }
}
function paused() {
  try {
    const delay = Number(sessionStorage.getItem(pauseKey)) - Date.now();
    return delay > 0 && delay <= 3600000;
  } catch {
    return false;
  }
}
let entryDraft: { text: string; focus: boolean; cursor: number } | undefined;
export function takeDraft(input: HTMLInputElement) {
  const focus = document.activeElement === input;
  if (input.value || focus)
    entryDraft = { text: input.value, focus, cursor: input.selectionStart ?? input.value.length };
}
export function LiveJobs({ initialVisit, t, onSave, isSaved }: Props) {
  useEffect(() => {
    let mounted=true;
    void refreshBoardIndex()?.then(()=>{ if(mounted) tick(n=>n+1); });
    return ()=>{mounted=false;};
  }, []);
  const [draft] = useState(() => initialVisit ? entryDraft : undefined);
  const presetCity = draft && roleWords(draft.text).place;
  const [cache, setCache] = useState(recent);
  const [noCache, warnCache] = useState(false);
  const [cached, viewCached] = useState(!draft && !!cache);
  const [auto, setAuto] = useState(cache ? cache.refresh === true : true);
  const refreshEnabled = useRef(auto);
  const restoring = useRef(initialVisit && !draft && !!cache?.refresh);
  const background = useRef(false);
  const [term, setTerm] = useState(draft ? draft.text : cache?.term || t("Data Analyst", "Credit Analyst")),
    [city, setCity] = useState(presetCity || cache?.city || t("London", "Hong Kong")),
    [site, setSite] = useState(cache?.site && (cache.site === employer ||
      sourcesFor(city).includes(cache.site)) ? cache.site : "");
  const [backups, setBackups] = useState(() => {
    try {
      return localStorage.getItem(cacheKey + ".noBackup") !== "1";
    } catch {
      return true;
    }
  });
  const [searchKey, setSearchKey] = useState("");
  const market = mainland(city),
    role = roleWords(term);
  const available = sourcesFor(city);
  const directory = supportsDirectory(city);
  // Keep an explicit local-only choice when moving outside directory coverage.
  const outsideDirectory = site === employer && !directory;
  const label = (name: string) =>
    name === employer
      ? t("Employer sites", "企业直招")
      : name === "脉脉"
        ? t("Maimai", "脉脉")
        : name;
  function locationChange(value: string) {
    setCity(value);
    if (
      site &&
      site !== custom &&
      site !== employer &&
      !sourcesFor(value).includes(site)
    )
      setSite("");
  }
  // A connection hint on search intent sends no terms, cookies or request body.
  function warmIndex() {
    if (site === custom || site === employer || !navigator.onLine) return;
    const urls = [indexUrl];
    if (!site && hosted && backups && (!city || inHK(city))) urls.push(bankFeed);
    for (const url of urls) {
      const host = new URL(url).origin;
      if (document.querySelector('link[data-job-index="'+host+'"]')) continue;
      const link = document.createElement("link");
      link.rel = "preconnect";
      link.href = host;
      link.crossOrigin = "anonymous";
      link.dataset.jobIndex = host;
      document.head.appendChild(link);
    }
  }
  function editSearch() {
    form.current?.scrollIntoView({ block: "start" });
    form.current?.querySelector("input")?.focus({ preventScroll: true });
  }
  function preset(title: string, place: string) {
    reset();
    form.current?.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus({ preventScroll: true });
    setTerm(title);
    setCity(place);
    if (site !== custom && site !== employer) setSite("");
  }
  const [result, setResult] = useState<SearchResult | null>(
      draft ? null : cache?.result || null,
    ),
    [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false),
    [tab, setTab] = useState(() =>
      cache && !draft ? Math.min(...cache.result.hits.map(bucket)) : 0,
    );
  function bucket(j: Hit) {
    return j.listUrl ? 2 : j.via ? 3 : j.related ? 1 : 0;
  }
  function selectTab(n: number) {
    choseView.current = true;
    setTab(n);
  }
  function bestTab(rows: Hit[]) {
    setTab(rows.length ? Math.min(...rows.map(bucket)) : 0);
  }
  const [only, setOnly] = useState(""),
    [days, setDays] = useState(0);
  const [waiting, setWaiting] = useState<string[]>([]);
  const [stopped, setStopped] = useState(false);
  const choseView = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  useLayoutEffect(() => {
    entryDraft = undefined;
    if (!draft?.focus) return;
    const input = form.current?.querySelector("input");
    input?.focus({ preventScroll: true });
    input?.setSelectionRange(draft.cursor, draft.cursor);
  }, []);
  // Explicit answers stay in the open workspace. Opening a URL alone
  // cannot tell us whether a cross-origin application loaded.
  const reports = useRef(new Map<string, Report>());
  const [checking, setChecking] = useState("");
  const pinned = useRef<Map<string, number> | undefined>(undefined);
  function reportAccess(url: string, result: Report["result"]) {
    reports.current.set(url, { result, at: Date.now() });
    setChecking("");
  }
  const firstResults = useRef<HTMLDivElement>(null);
  const reveal = useRef(false);
  // Only move once, on a manual search. Later results, restoring a session
  // and refreshing in the background must not move a reader or reset filters.
  useLayoutEffect(() => {
    if (!reveal.current || !result?.hits.length || !firstResults.current)
      return;
    reveal.current = false;
    firstResults.current.scrollIntoView({ block: "start" });
  }, [result]);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    // Only a search run with the visible setting enabled can reconnect.
    if (!restoring.current) return;
    const timer = setTimeout(() => {
      if (!restoring.current || !refreshEnabled.current || active.current)
        return;
      restoring.current = false;
      const stored = recent();
      if (navigator.onLine && stored?.refresh && stored.time === cache?.time) {
        if (site !== employer && paused()) setProblem("paused");
        else void submit(undefined, false, true);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, []);
  function cancel() {
    reveal.current = false;
    restoring.current = false;
    active.current?.abort();
    active.current = null;
    setBusy(false);
    setWaiting([]);
  }
  function reset() {
    cancel();
    choseView.current = false;
    pinned.current = undefined;
    setChecking("");
    setStopped(false);
    setResult(null);
    warnCache(false);
    viewCached(false);
    setProblem("");
    setOnly("");
    setDays(0);
    setTab(0);
  }
  async function submit(e?: React.FormEvent, more = false, refresh = false) {
    e?.preventDefault();
    if (busy || outsideDirectory) return;
    if (!safeQuery(term, city)) return setProblem("fields");
    if (site === custom && !validSearchKey(searchKey)) return setProblem("key");
    const mark = more || refresh ? undefined : startSearch("seeker");
    if (mark) rememberFocus("seeker", detectTopic(term));
    function found(rows: Hit[]) {
      mark?.(rows.filter((r) => !r.cachedAt && !r.snippet && !r.via));
    }
    const repeat =
      !more &&
      cache &&
      cache.term === term &&
      cache.city === city &&
      cache.site === site &&
      recent()?.time === cache.time;
    if (!more && !refresh) reset();
    else setProblem("");
    reveal.current = !more && !refresh;
    if (
      reveal.current &&
      document.activeElement instanceof HTMLElement &&
      form.current?.contains(document.activeElement)
    )
      document.activeElement.blur();
    background.current = refresh;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setStopped(false);
    const extra = result?.moreJobsDB ? "JobsDB" : "脉脉";
    setWaiting(more ? [extra] : site ? [site] : available);
    function display(next: SearchResult) {
      setResult(next);
      if (!more && !choseView.current) bestTab(next.hits);
    }
    function storeResult(response: SearchResult, partial: boolean) {
      if (site === custom) return;
      // Provider summaries are transient unless explicitly saved.
      const hits = response.hits.filter((h) => !h.via && !h.boardCheckedAt && !h.directAt);
      if (!hits.length) return;
      const latest = {
        term,
        city,
        site,
        time: Date.now(),
        partial,
        result: { ...response, citiIssue: undefined, hits: hits.map(({ acquiredAt, ...hit }) => hit) },
        refresh: refreshEnabled.current,
      };
      if (remember(latest)) setCache(latest);
      else warnCache(true);
    }
    function failed(reason: string) {
      if (reason === "network" || reason === "limit" || reason === "cooling")
        pauseRefresh(reason === "limit" ? 60 : 5);
      if (repeat && recent()?.time === cache.time) {
        viewCached(true);
        display(cache.result);
      }
      setProblem(reason);
    }
    function withPrevious(next: SearchResult, pending: string[] = []) {
      if (!repeat || !cache || (!refresh && pending.length)) return next;
      const retry = new Set([...next.unavailable, ...pending]);
      const current = new Set(next.hits.map(jobKey));
      const previous = cache.result.hits
        .filter((hit) => retry.has(boardName(hit)) && !current.has(jobKey(hit)))
        .map((hit) => ({ ...hit, cachedAt: hit.cachedAt ?? cache.time }));
      return { ...next, hits: [...next.hits, ...previous] };
    }
    const timer = setTimeout(() => controller.abort(), 40000);
    try {
      const live =
        more && result
          ? await extendBoard(result, term, city, controller.signal)
          : await discover(
              term,
              city,
              site,
              controller.signal,
              (partial, pending) => {
                if (active.current !== controller) return;
                setWaiting(pending);
                if (partial.hits.length) {
                  found(partial.hits);
                  display(withPrevious(partial, pending));
                  // A user can leave with one useful board still waiting on another.
                  // Provisional LinkedIn snippets must never seed the next visit.
                  if (!repeat) {
                    const hits = partial.hits.filter(
                      (hit) => !hit.snippet || boardName(hit) !== "LinkedIn",
                    );
                    if (hits.length) storeResult({ ...partial, hits }, true);
                  }
                } else if (!repeat) {
                  setResult(null);
                }
              },
              !repeat && !paused(),
              searchKey,
              backups && !refresh,
            );
      if (active.current !== controller) return;
      if (refresh) {
        const stored = recent();
        if (!stored?.refresh || stored.time !== cache?.time) return;
      }
      found(live.hits);
      const response = withPrevious(live);
      if (
        repeat &&
        live.unavailable.length === live.searched.length &&
        !live.hits.length
      ) {
        failed(
          response.rateLimited ? "limit" : response.linkedinIssue || "network",
        );
        return;
      }
      if (site !== custom && site !== employer)
        pauseRefresh(
          response.rateLimited
            ? 60
            : response.indexFailed || response.linkedinIssue === "network"
              ? 5
              : 0,
        );
      viewCached(false);
      display(response);
      if (response.hits.length) {
        storeResult(response, false);
      }
      if (repeat && !response.hits.length && recent()?.time === cache?.time) {
        try {
          localStorage.removeItem(cacheKey);
          setCache(null);
        } catch {
          warnCache(true);
        }
      }
      if (more) {
        setDays(0);
        if (only && only !== "boards") setOnly(extra);
        bestTab(response.hits.filter((j) => boardName(j) === extra));
      }
    } catch (err) {
      if (active.current === controller)
        failed(
          controller.signal.aborted
            ? "timeout"
            : err instanceof TypeError || !(err instanceof Error)
              ? "network"
              : err.message,
        );
    } finally {
      clearTimeout(timer);
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  // Apply source and date filters before ordering direct title matches.
  const inSource = (job: Hit, source = only) =>
    source === "direct" ? !!job.directAt :
    source === "boards" ? boardName(job) !== employer : !source || boardName(job) === source;
  const now = Date.now();
  const availableHits = (result?.hits || []).filter(j => !j.boardUntil || j.boardUntil > now);
  const visibleSources = [...new Set([...(result?.searched || []),
    ...availableHits.filter(j => j.via || j.boardCheckedAt).map(boardName)])];
  const checkedCount = availableHits.filter(j => j.boardCheckedAt).length;
  const hasDates = availableHits.some(j => inSource(j) && (j.posted || j.ageMinutes !== null));
  const [, tick] = useState(0);
  function recentEnough(j: Hit, limit: number) {
    if (!limit) return true;
    const posted = j.posted ? Date.parse(j.posted + "T00:00:00+08:00")
      : j.ageMinutes === null ? NaN : Date.parse(j.indexed) - j.ageMinutes * 60000;
    return posted + 86400000 >= now - limit * 86400000;
  }
  const filtered = availableHits.filter(j => inSource(j) && recentEnough(j, days));
  const groups = [0, 1, 2, 3].map((n) => filtered.filter((j) => bucket(j) === n));
  // A pending lead can disappear when a detail is closed or a stronger
  // source supplies the same URL. Keep the active filter, leave no dead tab.
  const ranked = !tab && !cached
    ? rankApplications(groups[0], reports.current, now, pinned.current)
    : undefined;
  const expires = Math.min(ranked?.expires ?? Infinity, ...availableHits.map(j => j.boardUntil || Infinity));
  useEffect(() => {
    if (!Number.isFinite(expires)) return;
    const timer = setTimeout(() => tick(n => n + 1), Math.max(1, expires - Date.now() + 1));
    return () => clearTimeout(timer);
  }, [expires]);
  const jobs = ranked?.jobs ?? groups[tab];
  function keepOrder() {
    if (ranked) pinned.current = new Map(jobs.map((j,i) => [j.url, i]));
  }
  function accessNote(access: Access, stamp?: string, jIsBankComm = false) {
    if (stamp) {
      const label = access==="login" ? t("Reached sign-in", "进入申请登录页")
        : access==="form" ? t("Application form visible", "已看到申请表")
        : access==="inactive" ? t("Applications unavailable at last check","核验时未开放申请")
        : access==="accepting" ? t("Employer lists applications as open · sign-in unverified","招聘系统显示开放申请 · 登录待核实")
        : access==="entry" ? t("Apply button only · next step unverified", "仅见投递按钮 · 下一步待核实")
        : access==="email" && jIsBankComm ? t("Recruitment email in job description","职位原文内有招聘邮箱")
        : access==="email" ? t("Official recruitment email · How to apply","有官方招聘邮箱 · 见「投递渠道」")
        : access==="limited" ? t("Access limited (429)", "访问受限 429") : t("Access denied (403)", "访问受限 403");
      return label + t(" · Scheduled check ", " · 定时核验 ") + new Date(stamp).toLocaleDateString();
    }
    switch (access) {
      case "login": return t("Recently reached application sign-in", "近期实测可进入申请流程 · 需登录");
      case "email": return t("Official recruitment email in How to apply", "有官方招聘邮箱 · 见「投递渠道」");
      case "opened": return t("You reached the application", "你已确认能进入申请流程");
      case "failed": return t("You reported a problem opening the application", "你反馈申请页暂时打不开");
      case "blocked": return t("Recent access check returned 403", "近期实测申请页受限 · 403");
      case "limited": return t("Recent access check returned 429", "近期实测访问受限 · 429");
    }
  }
  useLayoutEffect(() => {
    if ((tab === 3 || tab === 2) && !jobs.length && filtered.length) bestTab(filtered);
  }, [tab, jobs.length, filtered.length]);
  const firstDirect = !only && !tab && (
    jobs.find(j => j.directAt && ["login","form","email","opened"].includes(ranked?.access.get(j.url) ?? ""))
    || jobs.find(j => j.directAt && !ranked?.access.has(j.url) && /^(?:Citi$|China Construction Bank|Hang Seng|HSBC|DBS|Standard Chartered)/.test(j.company))
    || jobs.find(j => j.directAt && (!ranked?.access.has(j.url) || ["entry","accepting"].includes(ranked?.access.get(j.url) ?? "")))
    || jobs.find(j => j.directAt)
  );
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
    paused: t(
      "Showing local results. Automatic checks are paused to conserve public search quota. Use Refresh or check the original sites.",
      "正在显示本机结果。为节省公共额度，暂缓自动更新。可手动重新搜索或到原站核对。",
    ),
    cooling: t("Parallel paused after a network or quota error. Check the original site or try later.","网络错误或公共额度受限，Parallel 暂停查询。可到原站核对或稍后再试。"),
    network: t(
      "The shared search index is unreachable or may be rate limited. Check your connection or use the source links above.",
      "公共索引暂时无法连接，可能是网络故障或公共额度受限。请检查网络，或点上方「原站核对」。",
    ),
    key: t("Check your Tavily API key.", "请检查 Tavily 搜索密钥。"),
    api: t(
      "Tavily is unavailable. Check your connection or try the original job site.",
      "Tavily 暂时无法连接，可到招聘原站查看。",
    ),
    apiLimit: t(
      "Tavily quota reached. Check your account or try the original job site.",
      "Tavily 额度受限，请核对账户或到招聘原站查看。",
    ),
    directory: t(
      "Employer listings are unavailable or over seven days old. Check the original sites.",
      "企业目录暂不可用或已超过 7 天，请到原站核对。",
    ),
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
  const locationHint = t(
    "Location inferred from the bank’s careers site. Confirm the actual office.",
    "地点按银行招聘站点推断，请核实实际办公城市。",
  );
  function save(hit: Hit) {
    const { title, company, city, url, summary, english, topic } = hit;
    choseView.current = true;
    onSave(
      {
        title,
        company,
        city,
        url,
        summary: summary || (checkWorkLocation(url) ? locationHint : ""),
        english,
        topic,
        fromSearch: !!url && site !== custom && boardName(hit) !== employer,
        ...(hit.listUrl ? { listUrl: hit.listUrl } : {}),
        ...(hit.snippet || hit.via ? { snippet: true } : {}),
      },
      fromSearch(hit),
    );
  }
  return (
    <>
      <form
        ref={form}
        className="ws-search ws-live"
        onSubmit={submit}
        onFocus={warmIndex}
        onKeyUp={warmIndex}
      >
        {!result && (
          <b className="ws-prompt">
            {t("Enter a job title and city, or try an example", "可直接搜索，也可以改成你的职位和城市")}
          </b>
        )}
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
                const place = roleWords(e.target.value).place;
                if (place && safeQuery(e.target.value, place))
                  locationChange(place);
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
              locationChange(e.target.value);
            }}
          />
          <select
            aria-label={t("Source", "职位来源")}
            value={site}
            onChange={(e) => {
              reset();
              setSearchKey("");
              setSite(e.target.value);
            }}
          >
            <option value="">
              {supportsDirectory(city)
                ? t("Employer sites + boards", "企业直招 + 招聘平台")
                : t("Job boards · LinkedIn", "招聘平台 · LinkedIn")}
            </option>
            {(directory || site === employer) && (
              <option value={employer}>
                {t("Employer sites only", "仅企业直招")}
              </option>
            )}
            <option value={custom}>
              {t("Tavily · own key", "Tavily · 自备密钥")}
            </option>
            {available.length > 0 &&
              available.map((name) => (
                <option key={name} value={name}>
                  {label(name)}
                </option>
              ))}
          </select>
          <button
            className="primary"
            type="submit"
            disabled={busy || outsideDirectory}
            onPointerEnter={warmIndex}
          >
            {busy ? (
              jobs.length ? (
                t(jobs.length + " shown ↓", "已显示 " + jobs.length + " 条 ↓")
              ) : (
                t("Searching…", "搜索中…")
              )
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
        {(problem === "fields" || problem === "key") && (
          <div role="alert">{issues[problem]}</div>
        )}
        <div className="ws-row ws-chips">
          <small>{t("Examples", "填入示例")}</small>
          <button
            type="button"
            aria-pressed={term === "Data Analyst" && city === "London"}
            onClick={() => preset("Data Analyst", "London")}
          >
            {t("London · Data analyst", "伦敦 · 数据分析师")}
          </button>
          <button
            type="button"
            aria-pressed={term === "Data Analyst" && city === "Shanghai"}
            onClick={() => preset("Data Analyst", "Shanghai")}
          >
            {t("Shanghai · Data analyst", "上海 · 数据分析师")}
          </button>
          <button
            type="button"
            aria-pressed={term === "Credit Analyst" && city === "Hong Kong"}
            onClick={() => preset("Credit Analyst", "Hong Kong")}
          >
            {t("Hong Kong · Credit analyst", "香港 · 信用分析师")}
          </button>
          {(market
            ? ["Software Engineer", "Product Manager"]
            : inHK(city) ? ["Fixed Income Analyst", "Credit Risk Analyst"] : ["Software Engineer", "Product Manager"]
          ).map((word) => (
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
        {market && safeQuery(term, city) && (
          <div className="ws-market">
            <b>
              {market.cn} · {role.cn}
              {role.cn !== role.en ? " / " + role.en : ""}
            </b>
            <small>
              {site ? label(site) : available.map(label).join(" · ")}
            </small>
          </div>
        )}
        {!result && !site && term && city &&
          React.createElement("am-openings", { query: term, city })}
        {site === custom ? (
          <div className="ws-secret">
            <label>
              {t("Tavily API key", "Tavily 搜索密钥")}
              <input
                type="password"
                autoComplete="off"
                maxLength={256}
                value={searchKey}
                onChange={(e) => {
                  if (problem === "key") setProblem("");
                  setSearchKey(e.target.value.trim());
                }}
              />
            </label>
            <button type="button" onClick={() => setSearchKey("")}>
              {t("Clear key", "清除密钥")}
            </button>
            <a href="https://app.tavily.com/" target="_blank" rel="noreferrer">
              {t("Get key", "获取密钥")} ↗
            </a>
            <small>
              {t(
                "Sends your role and city to Tavily when you search. Uses your quota and may cost money. Key held in memory only. No automatic refresh. Verify snippets and employer names.",
                "点击搜索才会向 Tavily 发送职位词和城市。消耗个人搜索额度，可能收费。密钥仅在当前页面内存中，不自动刷新。摘要和雇主名请回原站核实。",
              )}
            </small>
          </div>
        ) : (
          <>
            {outsideDirectory ? (
              <div className="ws-unavailable" role="status">
                <p>{t(
                  "The employer directory covers Hong Kong and selected mainland Chinese cities. Choose a different city or switch to an online search.",
                  "企业直招仅覆盖香港和部分内地城市。请更换城市，或切换到联网搜索。",
                )}</p>
                <button type="button" onClick={() => { reset(); setSite(""); }}>
                  {t("Switch to job boards", "切换到招聘平台")}
                </button>
              </div>
            ) : site === employer ? (
              <small>
                {t(
                  "Match locally against a daily directory focused on Hong Kong finance and mainland data jobs. Check the original posting. No search service or key required.",
                  "在本机匹配每日更新的公开目录，重点覆盖香港金融和内地数据岗。无需搜索服务或密钥，在招状态请以原站为准。",
                )}
              </small>
            ) : (
              <small>
                {t(
                  "Live search sends the title, city and selected sites to Parallel. Your résumé stays in this browser.",
                  "实时搜索将职位、城市和平台名发给 Parallel，简历留在本机。",
                )}{" "}
                <a
                  href="https://parallel.ai/privacy-policy"
                  target="_blank"
                  rel="noreferrer"
                >
                  {t("Privacy", "隐私说明")}
                </a>
              </small>
            )}
            {site !== custom && site !== employer && site !== "脉脉" && supportsDirectory(city) && (
              <label className="ws-auto">
                <input
                  type="checkbox"
                  checked={backups}
                  disabled={busy}
                  onChange={(e) => {
                    const enabled = e.currentTarget.checked;
                    setBackups(enabled);
                    try {
                      if (enabled)
                        localStorage.removeItem(cacheKey + ".noBackup");
                      else localStorage.setItem(cacheKey + ".noBackup", "1");
                    } catch {
                      /* Keep the choice in this tab. */
                    }
                  }}
                />
                {t(
                  "Use Exa and Tavily for extra results on manual searches (title, city and public links).",
                  "自动补查 · 手动搜索时，可用 Exa、Tavily 查职位、城市及公开职位链接，无需密钥。",
                )}
                {!site && t(" Also check employers by topic or city via public lists, including Cloudflare for Hong Kong finance.", " 同时按预设类别或城市查企业官网，香港金融职位列表经 Cloudflare 读取。")}
              </label>
            )}
            <label className="ws-auto">
              <input
                type="checkbox"
                checked={auto}
                onChange={(e) => {
                  const enabled = e.currentTarget.checked;
                  setAuto(enabled);
                  refreshEnabled.current = enabled;
                  if (!enabled && background.current) cancel();
                  if (cache && recent()?.time === cache.time) {
                    const updated = { ...cache, refresh: enabled };
                    if (remember(updated)) setCache(updated);
                    else warnCache(true);
                  }
                }}
              />
              {site === employer
                ? t(
                    "Refresh local matches when I return (7 days)",
                    "下次打开时更新企业直招结果（保留 7 天）",
                  )
                : t(
                    "Refresh the last search via Parallel when I return (7 days)",
                    "下次打开时，通过 Parallel 自动更新上次搜索（保留 7 天）",
                  )}
            </label>
          </>
        )}
        <div className="ws-row ws-links">
          <b>{t("Check the source", "原站核对")}</b>
          {safeQuery(term, city) &&
            [
              ...(market ? mainlandLinks(term, city) : []),
              ...boardLinks(term, city),
            ]
              .filter(([name]) => name !== "JobsDB" || inHK(city))
              .map(([name, url]) => (
                <a key={name} href={url} target="_blank" rel="noreferrer">
                  {label(name)}
                  <ExternalLink />
                </a>
              ))}
          {!directory && safeQuery(term, city) && (
            <a
              href={indeedLink(term, city)}
              target="_blank"
              rel="noreferrer"
            >
              Indeed <ExternalLink />
            </a>
          )}
        </div>
      </form>
      <OtherBoards t={t} term={term} city={city} />
      {site !== custom && site !== employer && (
        <NetworkPanel
          t={t}
          city={city}
          term={term}
          expand={!!problem || !!result?.unavailable.length}
        />
      )}
      {noCache && (
        <p role="status">
          {t(
            "Storage unavailable. This search was not cached.",
            "未能在本机缓存本次结果，请检查存储空间。",
          )}
        </p>
      )}
      {site !== custom && cache && (cached || !busy) && (
        <div className="ws-row ws-cache">
          <small>
            {cached
              ? busy
                ? t("Refreshing · previous search", "正在后台更新 · 上次查询")
                : t("Local results · check dates", "上次结果 · 本机缓存")
              : t("Last saved search", "上次查询，保存在本机")}{" "}
            {cache.partial && t(" · Partial results ", " · 部分结果 ")}·{" "}
            {cache.term} · {cache.city} ·{" "}
            {new Date(cache.time).toLocaleString()}
          </small>
          <div className="ws-tools">
            {!cached && !result?.hits.length && (
              <button
                onClick={() => {
                  reset();
                  setTerm(cache.term);
                  setCity(cache.city);
                  setSite(cache.site);
                  viewCached(true);
                  setResult(cache.result);
                  bestTab(cache.result.hits);
                }}
              >
                {t("View saved results", "查看上次结果")}
              </button>
            )}
            <button
              className="plain"
              onClick={() => {
                try {
                  rememberFocus("seeker", null);
                  localStorage.removeItem(cacheKey);
                  reports.current.clear();
                  setChecking("");
                  setCache(null);
                  if (cached || busy) reset();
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
      {!!result?.hits.length && (
        <div ref={firstResults} className="ws-row ws-result-head">
          <h2>{role.place ? term : term + " · " + city}</h2>
          <button
            type="button"
            className="plain"
            onClick={editSearch}
          >
            {t("Edit search", "调整搜索")}
          </button>
        </div>
      )}
      {busy && (
        <div role="status" className="ws-row ws-card ws-count ws-checking">
          <span>
            {!!result?.hits.length &&
              (result.hits.every(
                (j) => boardName(j) === employer && !j.cachedAt && !j.directAt,
              ) && !cached
                ? t(
                    "Employer index · save now · ",
                    "官网索引已匹配，可先收藏 · ",
                  )
                : t("Results ready to save · ", "可先收藏 · "))}
            {t("Checking ", "正在查 ")}
            {waiting.map(label).join(t(", ", "、"))}…
          </span>
          <button
            onClick={() => {
              if (!result) return reset();
              setStopped(true);
              cancel();
            }}
          >
            {t("Cancel", "取消搜索")}
          </button>
        </div>
      )}
      {stopped && (
        <small role="status">
          {t(
            "Stopped. Showing results so far.",
            "已停止搜索，仅显示已返回的结果。",
          )}
        </small>
      )}
      {problem && problem !== "fields" && problem !== "key" && (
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
          {result.listDeferred && (
            <small className="ws-disclaimer">
              {t("Select 51job alone to include leads without detail links.", "如需查看没有独立详情页的列表线索，请单选前程无忧搜索。")}
            </small>
          )}
          {result.moreJobsDB && !cached && (!only || only === "boards" || only === "JobsDB") && (
            <button className="plain" disabled={busy} onClick={(e) => submit(e, true)}>
              {t("Check JobsDB by date", "按发布日期补查 JobsDB")}
            </button>
          )}
          {!!result.maimaiPages && (!only || only === "boards" || only === "脉脉") && (
            <small className="ws-disclaimer">
              {t(
                "Maimai · " +
                  result.maimaiPages +
                  " public city pages checked. Only visible job titles are matched. Check other openings on Maimai.",
                "脉脉 · 已核对 " +
                  result.maimaiPages +
                  " 页公开城市列表，按职位名称匹配。更多岗位可到脉脉原站查看。",
              )}
              {result.maimaiNext &&
                !cached &&
                (site === "脉脉" || only === "脉脉") && (
                  <button
                    className="plain"
                    disabled={busy}
                    onClick={(e) => submit(e, true)}
                  >
                    {t("Check more Maimai listings", "继续搜脉脉")}
                  </button>
                )}
            </small>
          )}
          {availableHits.some(j => j.via) && (
            <p role="status" className="ws-unavailable">
              {t("Extra search results are under Verify on site or List only. Confirm on the original site.",
                "已补查到新线索，请在「待核实」或「仅列表线索」中查看，投递前到原站确认。")}
            </p>
          )}
          {result.indexFailed && !result.rateLimited && !availableHits.some(j => j.via) && (
            <p className="ws-unavailable" role="status">
              {checkedCount
                ? t(
                    `Live search unavailable. You can still open and save ${checkedCount} recently checked listings.`,
                    `实时补搜暂不可用。已核验的 ${checkedCount} 条招聘平台职位仍可查看和收藏。`,
                  )
                : t(
                    "Primary index unavailable. Check the remaining results on the original sites.",
                    "主索引暂不可用或受限，请到原站核对已显示的职位。",
                  )}
            </p>
          )}
          {result.rateLimited && (
            <p className="ws-unavailable" role="status">
              {!result.indexFailed && result.unavailable.length > 0 &&
                result.unavailable.map(label).join(t(", ", "、")) + " · "}
              {t(
                "Some requests were rate limited. These results are partial. Use the original sites above or try a single source later.",
                "部分请求被限流，结果可能不全。可点上方「原站核对」，或稍后单选一个平台再搜。",
              )}
            </p>
          )}
          {result.citiIssue && (
            <p className="ws-unavailable" role="status">
              {result.citiIssue === "limit" ? t("Citi rate limited. ", "花旗限流。")
                : result.citiIssue === "timeout" ? t("Citi timed out. ", "花旗查询超时。")
                : t("Citi unavailable. ", "花旗暂时未返回结果。")}
              <a href="https://jobs.citi.com/location/hong-kong-jobs/287/1819730/2/2" target="_blank" rel="noreferrer">
                {t("Check Citi Hong Kong", "去花旗香港官网核对")}
              </a>
            </p>
          )}
          {!result.rateLimited && result.linkedinIssue && (
            <p className="ws-unavailable" role="status">
              {result.linkedinIssue === "timeout"
                ? t(
                    "LinkedIn listings timed out. Try LinkedIn alone or check the original site.",
                    "LinkedIn 职位列表加载超时，可单选 LinkedIn 重试或到原站核对。",
                  )
                : t(
                    "The public index could not load LinkedIn. Try again later or check the original site.",
                    "公开索引未能加载 LinkedIn，请稍后重试或到原站核对。",
                  )}
            </p>
          )}
          {!result.rateLimited && !result.indexFailed &&
            result.unavailable.some(
              (name) => name !== "LinkedIn" || !result.linkedinIssue,
            ) && (
              <p className="ws-unavailable">
                {result.unavailable
                  .filter(
                    (name) => name !== "LinkedIn" || !result.linkedinIssue,
                  )
                  .map(label)
                  .join(t(", ", "、"))}
                {checkedCount
                  ? t(
                      " · Live lookup unavailable. You can still review scheduled matches below and confirm on the original site.",
                      " 实时查询暂不可用。下方仍有定时核验的职位，投递前请打开原文确认。",
                    )
                  : t(
                      " · Live lookup unavailable. Check the original site or try again later.",
                      " 实时查询暂不可用。请到原站核对或稍后重试。",
                    )}
              </p>
            )}
          {(result.hits.length > 0 ||
            result.unavailable.length < result.searched.length) && (
            <>
              <div className="ws-row ws-count">
                <div className="ws-tools">
                  <button aria-pressed={tab === 0} onClick={() => selectTab(0)}>
                    {t("Title matches", "直接匹配")} · {groups[0].length}
                  </button>
                  <button aria-pressed={tab === 1} onClick={() => selectTab(1)}>
                    {t("Related", "相关岗位")} · {groups[1].length}
                  </button>
                  {groups[3].length > 0 && (
                    <button aria-pressed={tab === 3} onClick={() => selectTab(3)}>
                      {t("Verify on site", "待核实")} · {groups[3].length}
                    </button>
                  )}
                  {result.hits.some((h) => h.listUrl) && (
                    <button
                      aria-pressed={tab === 2}
                      onClick={() => selectTab(2)}
                    >
                      {t("List only", "仅列表线索")} · {groups[2].length}
                    </button>
                  )}
                </div>
                <div className="ws-tools">
                  {visibleSources.length > 1 && (
                    <select
                      aria-label={t(
                        "Filter results by source",
                        "筛选搜索结果来源",
                      )}
                      value={only}
                      onChange={(e) => {
                        choseView.current = true;
                        const value = e.target.value;
                        setOnly(value);
                        setDays(0);
                        bestTab(availableHits.filter((j) => inSource(j, value)));
                      }}
                    >
                      <option value="">{t("All sources", "全部来源")}</option>
                      {result.searched.includes(employer) && (
                        <option value="boards">
                          {t("Job boards only", "仅招聘平台")} ·{" "}
                          {availableHits.filter((j) => inSource(j, "boards")).length}
                        </option>
                      )}
                      {availableHits.some(j => j.directAt) && (
                        <option value="direct">{t("Employer · just checked", "企业官网 · 本次直查")}</option>
                      )}
                      {visibleSources.map((name) => (
                        <option key={name} value={name}>
                          {label(name)} ·{" "}
                          {
                            availableHits.filter((j) => boardName(j) === name)
                              .length
                          }
                        </option>
                      ))}
                    </select>
                  )}
                  <select
                    aria-label={t("Age", "发布时间")}
                    disabled={!hasDates}
                    value={days}
                    onChange={(e) => {
                      choseView.current = true;
                      const limit = Number(e.target.value);
                      setDays(limit);
                      const next = availableHits.filter(j => inSource(j) && recentEnough(j, limit));
                      if (!next.some((j) => bucket(j) === tab)) bestTab(next);
                    }}
                  >
                    <option value={0}>
                      {hasDates
                        ? t("All dates", "全部时间")
                        : t("Date unknown", "发布时间未知")}
                    </option>
                    {[1, 7, 30].map((d) => (
                      <option key={d} value={d}>
                        {t(d === 1 ? "Past day" : "Past " + d + " days", "近 " + d + " 天")}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {tab === 3 && (
                <p className="ws-split">
                  {t("Search indexes may still list closed jobs. Check the original posting before applying.",
                     "搜索索引可能仍保留已停招的职位，请打开原文确认。")}
                </p>
              )}
              {tab === 2 && (
                <p className="ws-split">
                  {t(
                    "The source lists these jobs without individual links. Save a lead, then check title and company on the results page.",
                    "原站公开列表没有提供单独的职位链接。可先收藏线索，再到原站按公司和职位核对。",
                  )}
                </p>
              )}
              {firstDirect && firstDirect !== jobs[0] && (
                <button className="plain" onClick={() => {
                  choseView.current = true;
                  setOnly("direct");
                }}>
                  {t("Just checked", "企业官网本次直查")} · {firstDirect.title} · {firstDirect.company} →
                </button>
              )}
              <small className="ws-disclaimer">
                {jobs.some(j => j.boardCheckedAt)
                  ? t(
                      "Scheduled checks use the original posting date. Confirm availability on the site before applying.",
                      "定时核验职位显示原站发布日期。核验时间是最近一次看到申请或沟通入口的时间。",
                    )
                  : t(
                      "Board blocked? Look for “Same title on employer site”. Dates are estimates. Verify the opening with the employer.",
                      "原站打不开？优先看「官网同名职位」。发布时间为估算，是否在招请以企业官网为准。",
                    )}
              </small>
              {!busy && jobs.length === 0 && (
                <div className="ws-card">
                  <h3>{t("No matches in this view", "当前筛选下暂无结果")}</h3>
                  {availableHits.length ? (
                    <button type="button" onClick={() => {
                      setOnly("");
                      setDays(0);
                      bestTab(availableHits);
                      firstResults.current?.scrollIntoView({ block: "start" });
                    }}>
                      {t("Reset filters", "重置筛选")}
                    </button>
                  ) : (
                    <>
                      <p>{t("Try a broader title or a nearby city. You can also add a posting from its link.",
                        "试试更宽泛的职位词或附近城市，也可以用链接添加职位。")}</p>
                      <button type="button" onClick={editSearch}>
                        {t("Change title or city", "修改职位或城市")}
                      </button>
                    </>
                  )}
                </div>
              )}
              <div className="ws-grid" onPointerDownCapture={keepOrder} onFocusCapture={keepOrder}>
                {jobs.map((j, i) => (
                  <article key={jobKey(j)} className="ws-card ws-job" data-board-checked={j.boardCheckedAt}
                    data-access={ranked?.access.get(j.url)} data-application-checked={ranked?.stamps.get(j.url)}
                    onClickCapture={event => {
                      if (ranked && j.url && !j.cachedAt && !j.snippet &&
                          (event.target as Element).closest("a.ws-out, .ws-apply a[data-application]"))
                        setChecking(j.url);
                    }}
                    data-direct-at={!cached && !j.cachedAt ? j.directAt : undefined}
                    data-acquired-at={!cached && !j.cachedAt && !j.related && !j.snippet && j.url ? j.acquiredAt : undefined}>
                    {j.cachedAt && (
                      <small>
                        {t("Local result from ", "上次结果 · ")}
                        {new Date(j.cachedAt).toLocaleString()}
                      </small>
                    )}
                    <div className="ws-row">
                      <span className="ws-tag">{label(boardName(j))}</span>
                      <small>{j.posted ? t("Posted ", "发布于 ") + j.posted : j.older ? t("Posted 30+ days ago", "发布已满 30 天") : ageLabel(j, t)}</small>
                    </div>
                    <h3>{j.title}</h3>
                    {duplicate(j, i) && (
                      <small>
                        {t("Possible repeat posting", "疑似重复发布，请核对")}
                      </small>
                    )}
                    <div className="ws-org">
                      {j.company}{j.boardCheckedAt && j.city === "香港" ? t(" (agency)", "（招聘顾问）") : ""} · {j.city}
                    </div>
                    {ranked?.access.has(j.url) && <small className="ws-access">
                      {accessNote(ranked.access.get(j.url), ranked.stamps.get(j.url), j.url.startsWith("https://www.bankcomm.com.hk/"))}
                    </small>}
                    {j.applySeen && <small>
                      {t("Credit assessment duties · Apply link seen", "职责匹配 · 已核对授信评估职责和申请按钮")}
                    </small>}
                    <p>
                      {(j.boardCheckedAt && t(
                        "Application or contact option seen on the listing. Confirm availability before applying.",
                        "核验时原站有申请或沟通入口，投递前请再次确认在招状态。",
                      )) || j.summary ||
                        (checkWorkLocation(j.url) ? locationHint : "") ||
                        (boardName(j) === employer &&
                        j.url.includes(".myworkdayjobs.com/")
                          ? t(
                              "Workday may limit access. If the page fails, search the employer’s careers site by requisition ID ",
                              "Workday 可能限流。若打不开，可到企业招聘官网搜索职位编号 ",
                            ) + j.url.split("_").pop()
                          : t(
                              "Open the posting to check requirements and application details.",
                              "请打开原文核对工作职责及申请要求。",
                            ))}
                    </p>
                    <small>
                      {j.via &&
                        (j.via === "Tavily" || j.via === "Exa") &&
                        j.via + " · "}
                      {j.topic !== "other"
                        ? topicNames(t)[j.topic] + " · "
                        : ""}
                      {j.listUrl
                        ? t(
                            "List only · check on the board · ",
                            "仅列表线索 · 到原站核对 · ",
                          )
                        : j.snippet && !j.detailRead
                          ? t(
                              "Search snippet · verify on site · ",
                              "公开摘要 · 在招状态待核实 · ",
                            )
                          : ""}
                      {j.detailRead && t(
                        "Indexed details match · confirm vacancy on site · ",
                        "已核对索引中的岗位与地点 · 在招状态待核实 · ",
                      )}
                      {j.directAt
                        ? t("Employer · fetched ", "企业官网 · 本次直查 ") + new Date(j.directAt).toLocaleTimeString()
                        : j.boardCheckedAt
                        ? t("Scheduled check · ", "定时核验 · ") + new Date(j.boardCheckedAt).toLocaleString()
                        : (j.snippet || j.via ? t("Searched ", "搜索日期 ") : t("Indexed ", "索引日期 ")) + j.indexed}
                    </small>
                    <EmployerRoute job={j} t={t} />
                    {ranked && checking && checking === j.url && (
                      <div className="ws-application-feedback">
                        <small>{t("Did the application open? Only affects later searches here.",
                          "能进入申请流程吗？仅影响本页后续搜索。")}</small>
                        <div className="ws-tools">
                          <button type="button" onClick={()=>reportAccess(j.url,"opened")}>{t("Yes", "能进入")}</button>
                          <button type="button" onClick={()=>reportAccess(j.url,"failed")}>{t("Blocked", "打不开")}</button>
                          <button type="button" className="plain" onClick={()=>setChecking("")}>{t("Skip", "跳过")}</button>
                        </div>
                      </div>
                    )}
                    <div className="ws-row">
                      <a
                        className="ws-out"
                        href={j.url || j.listUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {j.listUrl
                          ? t("Open results", "查看原站列表")
                          : t("View posting", "查看原文")}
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
