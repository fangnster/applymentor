import { ProfileMatches, LocationFilter } from "./LocationFilter";
import { anywhere, activePlace, countryName } from "./location";
import { ToolButton } from "./ToolEntry";
import { count as usage, startSearch, fromSearch } from "./usage";
import { handles } from "./verification";
import {
  webBase,
  cachedWorks,
  forgetWorks,
  rememberWorks,
  type PublicWork as Work,
  suggestions,
  searchPublic,
  locatedWorks,
  type BioMatch,
  warmPublicSearch,
  samePaperTitle,
  supportingChange,
} from "./webRecruit";
import { useEffect, useRef, useState } from "react";
import { api } from "./common";
import {
  linkedInProfile,
  identities,
  baselineKeys,
  profileKey,
  criteria,
  mentionsEvidence,
  newLead,
  roleKeywords,
  type Role,
  type Contact,
  type Evidence,
  type RecruitingState,
} from "./recruiting";

type T = (en: string, zh: string) => string;
type Source = "paper" | "pr";
const platform = (method: Source) => (method === "pr" ? "GitHub" : "Crossref");
const workSource = (work: Work): Source =>
  work.source.startsWith("https://github.com/") ? "pr" : "paper";
type Props = {
  visible?: boolean;
  role: Role;
  contact?: Contact;
  s: RecruitingState;
  t: T;
  save: (state: RecruitingState) => Promise<boolean>;
  base: string;
};
const peopleSearch = (q: string) =>
  "https://www.linkedin.com/search/results/people/?keywords=" +
  encodeURIComponent(q.trim());
const norm = (s: string) => s.trim().toLocaleLowerCase();

export function RecruitResearch({
  visible = true,
  role,
  contact,
  s,
  t,
  save,
  base,
}: Props) {
  const web = base === webBase;
  const demo = base === "#/demo-recruit";
  function example(): Work {
    const paper = kind === "paper";
    return {
      source: paper
        ? t("Sample paper · Orbit Lab", "示例论文 · Orbit 实验室")
        : t(
            "Sample merged PR · inference-runtime #42",
            "示例已合并 PR · inference-runtime #42",
          ),
      title: paper
        ? t("Batch scheduling for lower inference cost", "用批调度降低推理成本")
        : t(
            "Batch short requests in the inference scheduler",
            "在推理调度器中合并短请求",
          ),
      excerpt: paper
        ? t(
            "The paper compares cost per request at a fixed latency target on a simulated workload.",
            "作者用模拟负载，比较了相同延迟目标下的单次请求成本。",
          )
        : t(
            "The patch groups short requests in the scheduler. The benchmark reports latency on synthetic traffic.",
            "这次改动在调度器中合并了短请求。基准测试记录了模拟流量下的延迟。",
          ),
      authors: paper
        ? [t("Alex Yu", "余舟"), t("Morgan He", "何晏")]
        : [t("Morgan He", "何晏")],
      date: "2026-04-09",
    };
  }
  const keywords = web ? suggestions(role) : roleKeywords(role);
  const verifiedHandle = contact ? handles(contact)[0] : "";
  const [bios, setBios] = useState<BioMatch[]>([]);
  const [place, setPlace] = useState(anywhere);
  const located = activePlace(place);
  const canCache = web && !contact && !located;
  const [cache, setCache] = useState(() =>
    canCache ? cachedWorks(role.id) : null,
  );
  const [cached, setCached] = useState(!!cache);
  const [auto, setAuto] = useState(cache?.refresh ?? true);
  const [cacheError, setCacheError] = useState(false);
  const reconnect = useRef(!!cache?.refresh);
  const refreshEnabled = useRef(auto);
  const background = useRef(false);
  const [method, K] = useState<Source | "linkedin" | "both">(
    cache?.method || (canCache ? "both" : "paper"),
  );
  const active = useRef<AbortController | null>(null);
  const [pending, setPending] = useState<Source[]>([]);
  const [failed, setFailed] = useState<Source[]>([]);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!pending.length) {
      setSlow(false);
      return;
    }
    const timer = setTimeout(() => setSlow(true), 3000);
    return () => clearTimeout(timer);
  }, [!!pending.length]);
  const [quota, setQuota] = useState("");
  const [offline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    addEventListener("online", update);
    addEventListener("offline", update);
    update();
    return () => {
      removeEventListener("online", update);
      removeEventListener("offline", update);
    };
  }, []);
  const [stopped, setStopped] = useState(false);
  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (!visible || offline || !reconnect.current) return;
    const timer = setTimeout(() => {
      if (!reconnect.current || !refreshEnabled.current || active.current)
        return;
      reconnect.current = false;
      const stored = cachedWorks(role.id);
      if (navigator.onLine && stored?.refresh && stored.time === cache?.time)
        void search(true);
    }, 250);
    return () => clearTimeout(timer);
  }, [visible, offline]);
  function stop() {
    active.current?.abort();
    active.current = null;
    setPending([]);
    setStopped(true);
  }
  const [query, Q] = useState(
    cache?.query || (contact || web ? "" : keywords[0] || ""),
  );
  const [repo, R] = useState(cache?.repo || ""),
    [busy, B] = useState(false),
    [error, E] = useState("");
  const [works, W] = useState<Work[] | null>(cache?.rows || null),
    [work, A] = useState<Work | null>(null);
  const kind = method === "both" && work ? workSource(work) : method;
  const isSupport = (v: Work) => workSource(v) === "pr" && supportingChange(v);
  const [filter, setFilter] = useState<Source | "all">("all");
  const filtered =
    filter === "all" ? works : works?.filter((v) => workSource(v) === filter);
  const [hideSupport, setHideSupport] = useState(false);
  const supportCount =
    web && (method === "pr" || method === "both")
      ? filtered?.filter(isSupport).length || 0
      : 0;
  const baseline = baselineKeys(role.baseline);
  const hasGithub = [...baseline].some((v) =>
    v.startsWith("https://github.com/"),
  );
  const [hideKnown, hide] = useState(false);
  const account = (v: Work) =>
    workSource(v) === "pr" ? profileKey("@" + v.authors[0]) : "";
  const localAccounts = new Map<string, string>();
  if (works?.length && !contact) {
    const here = new Set(
      s.leads.filter((l) => l.role === role.id).map((l) => l.contact),
    );
    for (const c of s.contacts)
      for (const key of identities(c)) {
        if (!localAccounts.has(key) || here.has(c.id))
          localAccounts.set(
            key,
            here.has(c.id)
              ? t("Already shortlisted", "本岗位已入选")
              : t("Saved contact", "已有联系人"),
          );
      }
  }
  const known = (v: Work) =>
    baseline.has(account(v)) || localAccounts.has(account(v));
  const uniqueAccounts = (rows?: Work[] | null) =>
    new Set(rows?.map(account).filter(Boolean)).size;
  const countKnown = uniqueAccounts(filtered?.filter(known));
  const focus = criteria(role, keywords);
  const filteredWorks =
    supportCount && hideSupport
      ? filtered?.filter((v) => !isSupport(v))
      : filtered;
  const visibleWorks = hideKnown
    ? filteredWorks?.filter((v) => !known(v))
    : filteredWorks;
  const exactPaper =
    web &&
    method === "paper" &&
    works?.some((v) => samePaperTitle(query, v.title));
  const [name, N] = useState(""),
    [link, L] = useState(""),
    [quote, X] = useState("");
  const [publicName, setPublicName] = useState("");
  const [assessment, setAssessment] = useState("");
  const [gitInfo, setGitInfo] = useState<{
    name: string;
    location: string;
    company: string;
    url: string;
    linkedin: string;
  } | null>(null);
  async function loadGitInfo() {
    if (!work) return;
    B(true);
    E("");
    try {
      const info = await api(
        "recruit-tools/github-profile/" + encodeURIComponent(work.authors[0]),
      );
      setGitInfo(info);
      setPublicName(info.name);
      if (info.linkedin) L(info.linkedin);
    } catch (error) {
      const quota = String(error).includes("rate limit");
      E(
        (quota
          ? t("GitHub API rate limit reached. ", "GitHub API 查询额度已用完。")
          : "") +
          t(
            "Could not load the public profile. Open the author’s GitHub page or keep the verified PR username.",
            "暂时无法自动读取公开资料。可打开作者的 GitHub 主页核对，也可以直接用 PR 署名保存。",
          ),
      );
    } finally {
      B(false);
    }
  }
  function importSelection(data: DataTransfer) {
    const fragment = document.createElement("template");
    fragment.innerHTML = data.getData("text/html");
    const anchors = Array.from(fragment.content.querySelectorAll("a[href]"))
      .map((a) => ({
        url: linkedInProfile(a.getAttribute("href") || ""),
        label: a.textContent?.trim() || "",
      }))
      .filter((a) => a.url);
    const plain = data.getData("text/plain");
    const urls = [
      ...new Set([
        ...anchors.map((a) => a.url),
        ...[
          ...(plain + " " + data.getData("text/uri-list")).matchAll(
            /https?:\/\/[^\s<>]+/g,
          ),
        ]
          .map((m) => linkedInProfile(m[0]))
          .filter(Boolean),
      ]),
    ];
    if (urls.length !== 1) {
      E(
        t(
          "Copy a single personal profile link or one linked result.",
          "请复制一位人选的主页链接或带链接的单条结果。",
        ),
      );
      return;
    }
    const url = urls[0];
    L(url);
    E("");
    const label = anchors.find((a) => a.url === url && a.label)?.label;
    if (!contact && kind === "linkedin" && label) N(label.slice(0, 240));
    const excerpt = plain
      .split(/\r?\n/)
      .filter(
        (line) =>
          line.trim() &&
          line.trim() !== label &&
          !line.trim().startsWith("https://"),
      )
      .join("\n");
    if (excerpt && excerpt !== label) X(excerpt.slice(0, 2400));
  }
  function reset() {
    setBios([]);
    reconnect.current = false;
    setCached(false);
    if (active.current) stop();
    setStopped(false);
    setFailed([]);
    setQuota("");
    setFilter("all");
    setHideSupport(false);
    hide(false);
    setPublicName("");
    setAssessment("");
    setGitInfo(null);
    W(null);
    A(null);
    N("");
    L("");
    X("");
    E("");
  }
  async function search(refresh = false, retry = false) {
    if (active.current || busy || method === "linkedin") return;
    const same =
      !located &&
      cache &&
      cachedWorks(role.id)?.time === cache.time &&
      cache.method === method &&
      cache.query === query.trim() &&
      cache.repo === (method === "pr" ? repo.trim() : "")
        ? cache
        : null;
    if (!refresh && !retry) reset();
    else {
      setFailed([]);
      setQuota("");
      setStopped(false);
      E("");
    }
    if (web && same && !retry) {
      W(same.rows);
      setCached(true);
    }
    if (web && !navigator.onLine) {
      setOffline(true);
      if (same && refreshEnabled.current) reconnect.current = true;
      return;
    }
    background.current = refresh;
    if (web) {
      const found = refresh ? undefined : startSearch("recruit");
      const publicMethod = method;
      function storeResult(rows: Work[], partial: boolean) {
        const next = {
          role: role.id,
          method: publicMethod,
          partial,
          query: query.trim(),
          repo: method === "pr" ? repo.trim() : "",
          time: Date.now(),
          refresh: refreshEnabled.current,
          rows: rows.map((row) => ({ ...row })),
        };
        if (rememberWorks(next)) {
          setCache(next);
          setCacheError(false);
        } else setCacheError(true);
      }
      const fresh: Work[] = retry
        ? (works || []).filter((v) => !failed.includes(workSource(v)))
        : [];
      let early: Work[] = [];
      const remaining = new Set<Source>();
      function merged() {
        if (!same) return [...fresh];
        const retained = same.rows
          .filter((v) => remaining.has(workSource(v)))
          .map((v) => ({ ...v, cachedAt: v.cachedAt ?? same.time }));
        return [...fresh, ...retained];
      }
      const controller = new AbortController();
      active.current = controller;
      const sources: Source[] = retry
        ? failed
        : located
          ? ["pr"]
          : method === "both"
            ? ["pr", "paper"]
            : [method];
      sources.forEach((source) => remaining.add(source));
      setPending(sources);
      await Promise.all(
        sources.map(async (source) => {
          try {
            const rows: Work[] = located
              ? await locatedWorks(
                  place,
                  query.trim(),
                  method === "pr" ? repo.trim() : "",
                  controller.signal,
                  setBios,
                )
              : await searchPublic(
                  source,
                  query.trim(),
                  method === "pr" ? repo.trim() : "",
                  controller.signal,
                  same
                    ? undefined
                    : (rows) => {
                        if (controller.signal.aborted || fresh.length) return;
                        found?.(rows.filter((r) => !r.cachedAt));
                        early = rows;
                        W(rows);
                      },
                );
            if (controller.signal.aborted) return;
            found?.(rows.filter((r) => !r.cachedAt));
            if (source === "pr" && early.length) {
              fresh.unshift(...rows);
              early = [];
            } else fresh.push(...rows);
            remaining.delete(source);
            W([...early, ...merged()]);
            if (canCache && !refresh && remaining.size && fresh.length)
              storeResult(merged(), true);
          } catch (err) {
            if (controller.signal.aborted) return;

            if (source === "pr" && early.length) {
              // The first complete PRs remain useful even if the rest of the stream fails.
              fresh.push(...early);
              early = [];
              W(merged());
              if (canCache && !refresh) storeResult(merged(), true);
            }
            if (String(err) === "Error: repo")
              E(
                t(
                  "Use owner/repository or leave it blank.",
                  "请填 所有者/仓库名，或留空。",
                ),
              );
            else if (String(err) === "Error: 422" && method === "pr")
              E(
                t(
                  "GitHub rejected this query. Check the repository name, public access and search syntax.",
                  "GitHub 未接受检索条件。请检查仓库名、公开访问权限和检索语法。",
                ),
              );
            else {
              if (
                source === "pr" &&
                err instanceof Error &&
                err.message.startsWith("quota:")
              )
                setQuota(err.message.slice(6));
              setFailed((prev) => [...prev, source]);
            }
          } finally {
            if (!controller.signal.aborted)
              setPending((prev) => prev.filter((item) => item !== source));
          }
        }),
      );
      if (active.current !== controller || controller.signal.aborted) return;
      active.current = null;
      if (refresh) {
        const stored = cachedWorks(role.id);
        if (
          remaining.size === sources.length ||
          !stored?.refresh ||
          stored.time !== cache?.time
        )
          return;
        setCached(false);
      }
      if (remaining.size === sources.length) return;
      setCached(false);
      const rows = merged();
      if (canCache && rows.length) {
        storeResult(rows, remaining.size > 0);
      } else if (same && !remaining.size) {
        forgetWorks(role.id);
        setCache(null);
      }
      return;
    }
    B(true);
    try {
      W(
        await api("recruit-tools/artifacts", {
          kind,
          keywords: query.trim(),
          repository: repo.trim(),
          author: kind === "paper" ? contact?.name || "" : "",
        }),
      );
    } catch (e) {
      let msg = String(e).replace(/^Error: /, "");
      try {
        msg = JSON.parse(msg).detail || msg;
      } catch {}
      E(msg);
    } finally {
      B(false);
    }
  }
  async function keep() {
    const person = (contact?.name || publicName.trim() || name).trim(),
      profile = linkedInProfile(link);
    if ((link.trim() && !profile) || (kind === "linkedin" && !profile)) {
      E(
        t("Use a LinkedIn /in/ profile URL.", "请填写领英 /in/ 个人主页链接。"),
      );
      return;
    }
    if (!person || (!work && kind !== "linkedin")) return;
    const authorship =
      kind === "paper"
        ? t("Co-author", "论文署名")
        : t("PR author", "PR 提交人");
    const evidence: Evidence[] = work
      ? [
          {
            source: work.source,
            date: work.date,
            excerpt:
              authorship +
              " · " +
              (kind === "paper" ? (contact ? name : person) : work.authors[0]) +
              " · " +
              work.title +
              (work.excerpt ? "\n" + work.excerpt : "") +
              (assessment.trim()
                ? "\n" + t("Recruiter note: ", "顾问核对：") + assessment.trim()
                : ""),
          },
        ]
      : [];
    if (gitInfo)
      evidence.push({
        source: gitInfo.url,
        date: null,
        excerpt: [gitInfo.name, gitInfo.company, gitInfo.location]
          .filter(Boolean)
          .join(" · "),
      });
    if (profile)
      evidence.push({
        source: profile,
        date: null,
        excerpt:
          quote.trim() ||
          t(
            "Profile identity checked by recruiter.",
            "猎头已人工核对主页身份。",
          ),
      });
    const sameProfile = profile
      ? s.contacts.find((c) =>
          [c.channel, ...c.evidence.map((e) => e.source)].some(
            (u) => linkedInProfile(u) === profile,
          ),
        )
      : undefined;
    if (contact && sameProfile && sameProfile.id !== contact.id) {
      E(
        t(
          "This profile already belongs to a different contact.",
          "该主页已属于另一位联系人，请核实身份。",
        ),
      );
      return;
    }
    const github =
      !demo && work && kind === "pr"
        ? "https://github.com/" + work.authors[0]
        : "";
    if (
      github &&
      verifiedHandle &&
      norm(work.authors[0]) !== norm(verifiedHandle)
    ) {
      E(
        t(
          "This PR belongs to another GitHub account. Check the author before adding evidence.",
          "此 PR 的提交账号与已保存的 GitHub 账号不同，无法直接归入此人。",
        ),
      );
      return;
    }
    const githubOwners = github
      ? s.contacts.filter((c) => identities(c).includes(github.toLowerCase()))
      : [];
    if (
      githubOwners.length > 1 ||
      (githubOwners.length &&
        (contact || sameProfile) &&
        (contact || sameProfile)?.id !== githubOwners[0].id)
    ) {
      E(
        t(
          "Profile links belong to different contacts. Verify identities before saving.",
          "主页对应不同联系人，请先核对身份，未合并记录。",
        ),
      );
      return;
    }
    const prev =
      contact ||
      sameProfile ||
      githubOwners[0] ||
      s.contacts.find(
        (c) =>
          (github &&
            (c.channel === github ||
              c.evidence.some(
                (e) => e.source === github || e.source === work?.source,
              ))) ||
          (work &&
            norm(c.name) === norm(person) &&
            c.evidence.some((e) => e.source === work.source)),
      );
    if (
      github &&
      prev &&
      handles(prev).some((h) => h !== norm(work!.authors[0]))
    ) {
      E(
        t(
          "Conflicting GitHub accounts. Check identity first.",
          "GitHub 账号冲突，请先核对身份。",
        ),
      );
      return;
    }
    const id = prev?.id || crypto.randomUUID();
    const merged = [...(prev?.evidence || [])];
    for (const e of evidence)
      if (
        !merged.some(
          (old) => old.source === e.source && old.excerpt === e.excerpt,
        )
      )
        merged.push(e);
    const record = {
      id,
      name: prev?.name || person,
      channel: prev?.channel || profile || github,
      ...(prev?.location || work?.location || gitInfo?.location
        ? { location: prev?.location || work?.location || gitInfo?.location }
        : {}),
      evidence: merged,
    };
    const linked = s.leads.some((l) => l.role === role.id && l.contact === id);
    if (
      await save({
        ...s,
        contacts: prev
          ? s.contacts.map((c) => (c.id === id ? record : c))
          : [...s.contacts, record],
        leads: linked ? s.leads : [...s.leads, newLead(role.id, id)],
      })
    ) {
      reset();
      if (web && !linked) usage("save", "recruit", fromSearch(work));
      if (!contact) location.hash = base + "/lead/" + role.id + "/" + id;
    }
  }
  const selectWork = (v: Work) => {
    A(v);
    setPublicName("");
    setAssessment("");
    setGitInfo(null);
    E("");
    L("");
    X("");
    N(
      contact
        ? v.authors.find(
            (a) =>
              norm(a) ===
              norm(
                ((method === "pr" ||
                  (method === "both" && workSource(v) === "pr")) &&
                  verifiedHandle) ||
                  contact.name,
              ),
          ) || ""
        : v.authors.length === 1
          ? v.authors[0]
          : "",
    );
  };
  return (
    <section className="box rec-box">
      <fieldset disabled={busy} className={web ? "web-research" : undefined}>
        <h2>
          {contact
            ? t("Verify another source", "核对更多来源")
            : t("Find people by their work", "按项目成果找人")}
        </h2>
        <label>
          {t("Discovery method", "寻访方式")}
          <select
            aria-label={t("Discovery method", "寻访方式")}
            disabled={busy}
            value={method}
            onChange={(e) => {
              reset();
              const selected = e.target.value as typeof method;
              if (selected === "paper") setPlace(anywhere);
              K(selected);
              if (web) warmPublicSearch(selected);
            }}
          >
            {web && (
              <option value="both">
                {t(
                  "GitHub + Crossref · code and papers",
                  "GitHub + Crossref · 代码和论文一起查",
                )}
              </option>
            )}
            <option value="paper">
              {web
                ? t("Crossref papers and authors", "Crossref 论文与作者")
                : t("arXiv papers and authors", "arXiv 论文与作者")}
            </option>
            <option value="pr">
              {t("Merged GitHub contributions", "GitHub 已合并贡献")}
            </option>
            {!demo && (
              <option value="linkedin">
                {t(
                  "LinkedIn people search and profile capture",
                  "领英站内找人并关联主页",
                )}
              </option>
            )}
          </select>
        </label>
        {demo ? (
          <div>
            <p>
              {t(
                "Explore a fictional work sample. Install locally to search live sources.",
                "试用下列虚构成果。安装到本机后可检索真实来源。",
              )}
            </p>
            <button
              onClick={() => {
                reset();
                W([example()]);
              }}
            >
              {kind === "paper"
                ? t("Explore sample paper", "查看示例论文")
                : t("Explore sample pull request", "查看示例代码贡献")}
            </button>
          </div>
        ) : (
          <form
            onFocus={web ? () => warmPublicSearch(method) : undefined}
            onSubmit={(e) => {
              e.preventDefault();
              if (kind !== "linkedin") void search();
            }}
          >
            {method === "pr" && (
              <label>
                {web
                  ? t("GitHub repository (optional)", "GitHub 仓库（选填）")
                  : t("GitHub repository", "GitHub 仓库")}
                <input
                  required={!web}
                  maxLength={160}
                  value={repo}
                  placeholder="vllm-project/vllm"
                  onChange={(e) => {
                    reset();
                    R(e.target.value);
                  }}
                />
              </label>
            )}
            {web && method === "pr" && verifiedHandle && (
              <button
                type="button"
                onClick={() => {
                  reset();
                  Q("author:" + verifiedHandle);
                }}
              >
                {t("Use this author", "填入该提交人")} · @{verifiedHandle}
              </button>
            )}
            <label>
              {web && !located && (
                <small>
                  {method === "both"
                    ? t(
                        "Only the public terms below go to both GitHub and Crossref. Review either source as it arrives.",
                        "仅将下方公开检索词发给 GitHub 和 Crossref。哪边先返回，就能先核对。",
                      )
                    : t(
                        "Choose a skill or type a term. Only the public query goes to the selected site.",
                        "选技能词或手动输入，仅向所选网站发送检索条件。",
                      )}
                </small>
              )}
              {t("Public search terms", "公开检索词")}
              <input
                maxLength={160}
                value={query}
                placeholder={
                  web
                    ? t("e.g. KV cache routing", "例如 KV cache routing")
                    : undefined
                }
                aria-label={t("Public search terms", "公开检索词")}
                disabled={busy}
                onChange={(e) => {
                  reset();
                  Q(e.target.value);
                }}
              />
            </label>
            {web && !contact && method !== "paper" && (
              <LocationFilter
                t={t}
                place={place}
                linked={method === "linkedin"}
                onChange={(p) => {
                  reset();
                  setPlace(p);
                }}
              />
            )}
            {kind === "linkedin" ? (
              <a
                href={peopleSearch(
                  web
                    ? [query, place.city, countryName(place.country)]
                        .filter(Boolean)
                        .join(" ")
                    : contact?.name || query,
                )}
                target="_blank"
                rel="noreferrer"
              >
                {t("Search people on LinkedIn", "打开领英人才搜索")} ↗
              </a>
            ) : (
              <>
                {!web && (
                  <small>
                    {kind === "paper" && contact && !web
                      ? t("arXiv author query: ", "发送给 arXiv 的作者：") +
                        contact.name
                      : t(
                          "Only the visible query is sent to the selected public source.",
                          "仅将以上检索条件发送给所选公开来源。",
                        )}
                  </small>
                )}
                {canCache && (
                  <label className="research-auto">
                    <input
                      type="checkbox"
                      checked={auto}
                      onChange={(event) => {
                        const enabled = event.currentTarget.checked;
                        setAuto(enabled);
                        refreshEnabled.current = enabled;
                        if (!enabled && background.current && active.current)
                          stop();
                        if (
                          cache &&
                          cachedWorks(role.id)?.time === cache.time
                        ) {
                          const updated = { ...cache, refresh: enabled };
                          if (rememberWorks(updated)) setCache(updated);
                          else setCacheError(true);
                        }
                      }}
                    />
                    <small>
                      {t(
                        "Automatically refresh public keywords when I reopen this assignment. Last search kept locally for 7 days.",
                        "下次打开此岗位找人时，自动重查公开关键词。上次搜索在本机保留 7 天。",
                      )}
                    </small>
                  </label>
                )}
                <button
                  className={web ? "primary" : undefined}
                  disabled={
                    busy ||
                    !!pending.length ||
                    (!query.trim() && !(contact && !web && kind === "paper"))
                  }
                >
                  {busy || !!pending.length
                    ? t("Searching…", "查询中…")
                    : t("Find contributions", "检索真实成果")}
                </button>
              </>
            )}
            {keywords.length > 0 && (
              <div className="actions research-terms">
                {keywords.map((k) => (
                  <button
                    type="button"
                    disabled={busy}
                    key={k}
                    aria-pressed={
                      web
                        ? (" " + query + " ").includes(" " + k + " ")
                        : undefined
                    }
                    onClick={() => {
                      reset();
                      if (!web) Q(k);
                      else {
                        const full = " " + query.trim() + " ",
                          chip = " " + k + " ";
                        Q(
                          (full.includes(chip)
                            ? full.replace(chip, " ")
                            : full + k
                          )
                            .trim()
                            .slice(0, 160),
                        );
                      }
                    }}
                  >
                    {k}
                  </button>
                ))}
              </div>
            )}
          </form>
        )}
        {web && offline && (
          <p role="status">
            {t(
              "Offline. You can review local results or add evidence manually.",
              "当前离线，可核对本机结果或手动录入依据。",
            )}
          </p>
        )}
        {!located && cache && method !== "linkedin" && (
          <div className="actions">
            <small role="status">
              {cached
                ? pending.length
                  ? t("Local results · refreshing", "上次结果 · 正在后台更新")
                  : t("Local results", "上次结果 · 本机缓存")
                : t("Last search saved locally", "本机已缓存上次搜索")}{" "}
              {!cached && !work && !works?.length && !pending.length && (
                <button
                  type="button"
                  onClick={() => {
                    reset();
                    K(cache.method);
                    Q(cache.query);
                    R(cache.repo);
                    W(cache.rows);
                    setCached(true);
                  }}
                >
                  {t("Restore last results", "查看上次结果")}
                </button>
              )}
              {cache.partial && t(" · Partial results ", " · 部分结果 ")}·{" "}
              {new Date(cache.time).toLocaleString()}
            </small>
            <button
              type="button"
              className="plain"
              onClick={() => {
                if (!forgetWorks(role.id)) {
                  setCacheError(true);
                  return;
                }
                reset();
                setCache(null);
                setCacheError(false);
                Q("");
                R("");
              }}
            >
              {t("Forget search", "清除搜索缓存")}
            </button>
          </div>
        )}
        {cacheError && (
          <p role="alert">
            {t("Could not update the search cache.", "未能更新本机搜索缓存。")}
          </p>
        )}
        {!!pending.length && (
          <div className="actions">
            <span role="status">
              {t("Checking ", "正在查 ")}
              {pending.map(platform).join(" + ")}…
              {slow &&
                (works?.length
                  ? t(
                      " You can review the results below now.",
                      " 可先核对下方结果。",
                    )
                  : t(
                      " Slow connection. Try the source links below.",
                      " 连接较慢，可先打开下方网站。",
                    ))}
            </span>
            <button type="button" onClick={stop}>
              {t("Cancel search", "取消搜索")}
            </button>
          </div>
        )}
        {stopped && (
          <p role="status">
            {works?.length
              ? t(
                  "Stopped. Showing results so far.",
                  "已停止搜索，仅显示已返回的成果。",
                )
              : t("Search cancelled.", "已取消搜索。")}
          </p>
        )}
        {!!failed.length && (
          <p role="alert">
            {failed.map(platform).join(" + ")} ·{" "}
            {t(
              "Search unavailable or rate limited. Try the original site or add a source manually.",
              "暂时无法查询或已达限额。请打开原站检索，或手动录入来源。",
            )}
            {quota &&
              t(" GitHub quota resets at ", " GitHub 限额恢复时间约为 ") +
                quota}
            {!work && !pending.length && !offline && (
              <button type="button" onClick={() => void search(false, true)}>
                {t("Retry failed sources", "仅重试失败来源")}
              </button>
            )}
          </p>
        )}
        {web &&
          !contact &&
          (method === "linkedin" || slow || !!failed.length) && (
            <p className="rec-banner">
              {t(
                "If a site redirects or times out, search manually on ",
                "若领英跳转或连接超时，可自行前往 ",
              )}
              <a
                href="https://www.liepin.com/"
                target="_blank"
                rel="noreferrer"
              >
                {t("Liepin", "猎聘")}
              </a>
              {" / "}
              <a href="https://maimai.cn/" target="_blank" rel="noreferrer">
                {t("Maimai", "脉脉")}
              </a>
              {t(
                ". Sign-in may be required. Save verified links manually.",
                " 检索，可能需要登录。核对后用「手动录入依据」保存链接。",
              )}
            </p>
          )}
        {web && (
          <div className="actions">
            {query.trim() &&
              method !== "linkedin" &&
              (method === "both" ? ["pr", "paper"] : [method]).map((target) => (
                <a
                  key={target}
                  rel="noreferrer"
                  target="_blank"
                  href={
                    target === "pr"
                      ? "https://github.com/search?type=pullrequests&q=" +
                        encodeURIComponent(
                          "is:pr is:merged " +
                            (method === "pr" && repo.trim()
                              ? "repo:" + repo.trim() + " "
                              : "") +
                            query.trim(),
                        )
                      : "https://arxiv.org/search/?searchtype=all&query=" +
                        encodeURIComponent(query.trim())
                  }
                >
                  {target === "pr"
                    ? t("Open GitHub search", "打开 GitHub 检索")
                    : t("Search on arXiv", "去 arXiv 检索")}{" "}
                  ↗
                </a>
              ))}
            {!contact && query.trim() && method !== "linkedin" && (
              <a
                target="_blank"
                rel="noreferrer"
                href={
                  "https://search.gitee.com/?q=" +
                  encodeURIComponent(
                    query
                      .trim()
                      .replace(/\b(?:in|is|repo|author):\S+/gi, "")
                      .trim() || query.trim(),
                  ) +
                  "&type=repository"
                }
              >
                {t("Find projects on Gitee", "去 Gitee 找项目")} ↗
              </a>
            )}
            {!contact && (
              <button
                type="button"
                className="plain"
                onClick={() => {
                  const manual =
                    document.querySelector<HTMLDetailsElement>("#web-manual");
                  if (manual) {
                    manual.open = true;
                    manual.scrollIntoView({ block: "center" });
                    manual.querySelector("input")?.focus();
                  }
                }}
              >
                {t("Enter evidence manually", "手动录入依据")} →
              </button>
            )}
          </div>
        )}
        {located && !work && (
          <ProfileMatches
            t={t}
            bios={bios.filter(
              (b) => !works?.some((w) => w.authors[0] === b.login),
            )}
          />
        )}
        {works && (
          <>
            <p role="status">
              {t("Works found", "找到成果")} · {works.length}
            </p>
            {web && !contact && !work && uniqueAccounts(filtered) > 0 && (
              <small role="status">
                {t("Distinct GitHub accounts", "GitHub 去重账号")} ·{" "}
                {uniqueAccounts(filtered)}
                {" · "}
                {t("Known", "已知")} {countKnown}
                {" · "}
                {t("Visible", "当前显示")} {uniqueAccounts(visibleWorks)}
              </small>
            )}
            {!located && method === "both" && !work && works.length > 0 && (
              <div className="actions">
                {(["all", "pr", "paper"] as const).map((source) => {
                  const count =
                    source === "all"
                      ? works.length
                      : works.filter((v) => workSource(v) === source).length;
                  return (
                    <button
                      key={source}
                      type="button"
                      aria-pressed={filter === source}
                      disabled={!count}
                      onClick={() => {
                        setFilter(source);
                        setHideSupport(false);
                        hide(false);
                      }}
                    >
                      {source === "all"
                        ? t("All sources", "全部来源")
                        : platform(source)}{" "}
                      · {count}
                    </button>
                  );
                })}
              </div>
            )}
            {web &&
              !works.length &&
              !bios.length &&
              !pending.length &&
              !stopped &&
              !failed.length && (
                <p>
                  {t(
                    "No results. Try fewer terms or search the original site.",
                    "没有结果，请减少关键词或使用原站检索。",
                  )}
                </p>
              )}
            {web &&
              !work &&
              method === "paper" &&
              works.length > 0 &&
              !exactPaper && (
                <p className="rec-banner">
                  {t(
                    "Related papers only. No title in these results matches the full query. Check the title and authors or try arXiv.",
                    "本页为相关论文，没有题名与检索词完全一致的记录。请核对题名和署名，或去 arXiv 检索。",
                  )}
                </p>
              )}
            {!work && supportCount > 0 && (
              <button
                type="button"
                aria-pressed={hideSupport}
                onClick={() => setHideSupport(!hideSupport)}
              >
                {hideSupport
                  ? t("Show all", "显示全部")
                  : t(
                      "Hide likely docs, tests and maintenance by title",
                      "隐藏疑似文档、测试和维护改动（按标题）",
                    )}{" "}
                · {supportCount}
              </button>
            )}
            {!work && !contact && (countKnown > 0 || hideKnown) && (
              <button
                type="button"
                aria-pressed={hideKnown}
                onClick={() => hide(!hideKnown)}
              >
                {hideKnown
                  ? t("Include known accounts", "恢复已知账号")
                  : t("Hide known accounts", "隐藏已知账号")}{" "}
                · {countKnown}
              </button>
            )}
            {(hideSupport || hideKnown) && !work && !visibleWorks?.length && (
              <p>
                {t(
                  "All results are hidden. Show all to inspect them.",
                  "本页结果均已隐藏，可点“显示全部”逐条核实。",
                )}
              </p>
            )}
            {(!web || !work) &&
              visibleWorks?.map((v) => (
                <article key={v.source} className="rec-evidence">
                  {v.location && <small>GitHub · {v.location}</small>}
                  {v.cachedAt && (
                    <small>
                      {t("Local result from ", "上次结果 · ")}
                      {new Date(v.cachedAt).toLocaleString()}
                    </small>
                  )}
                  {method === "both" && (
                    <p>
                      <small>
                        {workSource(v) === "pr"
                          ? t("GitHub · Merged PR", "GitHub · 已合并 PR")
                          : t("Crossref · Paper", "Crossref · 论文")}
                      </small>
                    </p>
                  )}
                  {web &&
                    workSource(v) === "paper" &&
                    samePaperTitle(query, v.title) && (
                      <p>
                        <strong>{t("Title match", "题名一致")}</strong>
                      </p>
                    )}
                  {web && isSupport(v) && (
                    <p>
                      <small>
                        {t(
                          "Possible supporting change. Check the files.",
                          "可能是文档、测试或维护类改动，请核对变更文件。",
                        )}
                      </small>
                    </p>
                  )}
                  {web &&
                    workSource(v) === "pr" &&
                    /\bproposal\b/i.test(v.excerpt) && (
                      <p>
                        <small>
                          {t(
                            "This PR mentions a proposal. It may also include code.",
                            "摘要提到提案，可能也有代码实现。",
                          )}{" "}
                          <a
                            href={v.source + "/files"}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {t("Inspect files", "查看改动文件")} ↗
                          </a>
                        </small>
                      </p>
                    )}
                  {demo ? (
                    <strong>{v.title}</strong>
                  ) : (
                    <a href={v.source} target="_blank" rel="noreferrer">
                      {v.title}
                    </a>
                  )}
                  <p>
                    {v.date} · {v.authors.slice(0, 6).join(", ")}
                    {v.authors.length > 6 ? " …" : ""}
                  </p>
                  {!contact &&
                    account(v) &&
                    (localAccounts.has(account(v)) || hasGithub) && (
                      <p className="rec-status">
                        {[
                          localAccounts.get(account(v)),
                          baseline.has(account(v))
                            ? t("On original list", "原名单已有")
                            : hasGithub
                              ? t(
                                  "GitHub account not listed",
                                  "原名单未见该 GitHub 账号",
                                )
                              : "",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  {!!focus.length && (
                    <small>
                      {t("Source mentions", "原文提及")} ·{" "}
                      {focus
                        .filter((term) =>
                          mentionsEvidence([v.title, v.excerpt], term),
                        )
                        .join(" / ") || t("No focus terms", "未见重点词")}
                    </small>
                  )}
                  <div>
                    <button onClick={() => selectWork(v)}>
                      {t("Review attribution", "查看署名和依据")}
                    </button>
                  </div>
                </article>
              ))}
          </>
        )}
        {(work || kind === "linkedin") && (
          <div
            className="box rec-box"
            key={work?.source || kind}
            ref={
              web && work
                ? (el) => {
                    if (el && !el.dataset.shown) {
                      el.dataset.shown = "1";
                      el.scrollIntoView({ block: "start" });
                    }
                  }
                : undefined
            }
          >
            {work && (
              <>
                {web && (
                  <button
                    type="button"
                    onClick={() => {
                      A(null);
                      N("");
                      L("");
                      X("");
                      setAssessment("");
                      setPublicName("");
                    }}
                  >
                    ← {t("All results", "返回全部结果")}
                  </button>
                )}
                {kind === "paper" && (
                  <ToolButton t={t} topic="verify">
                    {t(
                      "Checklist · Verify an author’s contribution",
                      "核实清单 · 论文作者的个人贡献",
                    )}
                  </ToolButton>
                )}
                <h3>{work.title}</h3>
                {web && (
                  <div className="actions">
                    <a href={work.source} target="_blank" rel="noreferrer">
                      {t("Check original source", "核对原始来源")} ↗
                    </a>
                    {kind === "pr" && (
                      <>
                        <a
                          href={work.source + "/files"}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {t("Check changed files", "核对变更文件")} ↗
                        </a>
                        <a
                          href={
                            work.source.replace(/\/pull\/\d+$/, "/pulls") +
                            "?q=" +
                            encodeURIComponent(
                              "is:pr is:merged author:" + work.authors[0],
                            )
                          }
                          target="_blank"
                          rel="noreferrer"
                        >
                          {t(
                            "Same author in this repo",
                            "同一提交人的其他合并记录",
                          )}{" "}
                          ↗
                        </a>
                      </>
                    )}
                  </div>
                )}
                {work.excerpt ? (
                  <p>{work.excerpt}</p>
                ) : (
                  <p>
                    {t(
                      "No source excerpt available. Open the original work to check its scope.",
                      "该成果没有可用摘录，请打开原文核对改动范围。",
                    )}
                  </p>
                )}
                <label>
                  {t("Attributed author", "成果署名")}
                  <select
                    aria-label={t("Attributed author", "成果署名")}
                    value={name}
                    onChange={(e) => {
                      N(e.target.value);
                      setAssessment("");
                      L("");
                      X("");
                    }}
                  >
                    <option value="">
                      {t("Choose the author", "选择署名人")}
                    </option>
                    {work.authors.map((a, i) => (
                      <option key={i} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t(
                    "Recruiter assessment and open questions",
                    "顾问核对与待问问题",
                  )}
                  <textarea
                    disabled={!name}
                    value={assessment}
                    maxLength={2000}
                    onChange={(e) => setAssessment(e.target.value)}
                    placeholder={t(
                      "Which requirement does this support? What remains to verify?",
                      "对应哪项岗位要求？哪些还需核实？",
                    )}
                  />
                </label>
              </>
            )}
            {!demo && kind === "pr" && work && (
              <>
                <a
                  href={
                    "https://github.com/" + encodeURIComponent(work.authors[0])
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  {t(
                    "Open PR author’s GitHub profile",
                    "打开 PR 提交人的 GitHub 主页",
                  )}{" "}
                  ↗
                </a>
                {!contact && (
                  <label>
                    {t(
                      "Display name verified on public profile (optional)",
                      "公开主页核实的显示名（选填）",
                    )}
                    <input
                      maxLength={240}
                      value={publicName}
                      onChange={(e) => setPublicName(e.target.value)}
                      placeholder={work.authors[0]}
                    />
                  </label>
                )}
                {!web && (
                  <button type="button" onClick={() => void loadGitInfo()}>
                    {t(
                      "Read author’s public GitHub profile",
                      "读取作者公开 GitHub 资料",
                    )}
                  </button>
                )}
                {gitInfo && (
                  <p>
                    {[gitInfo.name, gitInfo.company]
                      .filter(Boolean)
                      .join(" · ")}{" "}
                    · {gitInfo.location || t("Location unknown", "地点未知")} ·{" "}
                    {gitInfo.linkedin
                      ? t("Author-listed LinkedIn profile", "作者公开关联领英")
                      : t(
                          "No public LinkedIn link returned",
                          "没有读到公开领英链接",
                        )}
                  </p>
                )}
              </>
            )}
            {!demo && work && name && (
              <a
                href={peopleSearch(publicName.trim() || name)}
                target="_blank"
                rel="noreferrer"
              >
                {t("Check this author on LinkedIn", "去领英核对这位作者")} ↗
              </a>
            )}
            {!demo && (
              <>
                <label>
                  {t(
                    "Paste or drop one LinkedIn result",
                    "粘贴或拖入一条领英人选结果",
                  )}
                  <input
                    placeholder={t(
                      "Review the extracted name, profile and selected text below",
                      "在下方核对提取的姓名、主页和选中内容",
                    )}
                    onPaste={(e) => {
                      e.preventDefault();
                      importSelection(e.clipboardData);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      importSelection(e.dataTransfer);
                    }}
                    onDragOver={(e) => e.preventDefault()}
                  />
                </label>
                {kind === "linkedin" && !contact && (
                  <label>
                    {t("Name shown on profile", "主页显示的姓名")}
                    <input
                      value={name}
                      maxLength={240}
                      onChange={(e) => N(e.target.value)}
                    />
                  </label>
                )}
                <label>
                  {t("Verified LinkedIn profile URL", "已核对的领英主页链接")}
                  <input
                    type="url"
                    maxLength={600}
                    value={link}
                    placeholder="https://www.linkedin.com/in/…"
                    onChange={(e) => L(e.target.value)}
                  />
                </label>
              </>
            )}
            {(link || kind === "linkedin") && (
              <label>
                {t(
                  "Relevant profile excerpt (optional)",
                  "主页相关经历摘录（选填）",
                )}
                <textarea
                  maxLength={2400}
                  value={quote}
                  onChange={(e) => X(e.target.value)}
                />
              </label>
            )}
            <p>
              <small>
                {kind === "linkedin"
                  ? t(
                      "Check the profile matches the person and keep the relevant experience.",
                      "请核对主页是否属于此人，并保留与岗位有关的经历。",
                    )
                  : contact
                    ? t(
                        "Check the selected author is this contact before attaching the work.",
                        "请先核对所选署名与当前联系人是同一人，再关联成果。",
                      )
                    : kind === "pr"
                      ? t(
                          "A merged pull request identifies its submitter. Check scope and production impact separately.",
                          "已合并的 PR 可核对提交人，改动范围和生产环境效果需另外核实。",
                        )
                      : t(
                          "A shared publication confirms authorship. Verify individual contributions and interest separately.",
                          "论文署名可证明参与，个人分工和求职意愿需要另行核实。",
                        )}
              </small>
            </p>
            <button
              disabled={
                (!name.trim() && !(kind === "linkedin" && contact)) ||
                (kind === "linkedin" && !link.trim())
              }
              onClick={() => void keep()}
            >
              {contact
                ? t("Confirm and attach evidence", "确认并关联依据")
                : t("Confirm person and add to role", "确认人选并加入本岗位")}
            </button>
          </div>
        )}
        {error && <p role="alert">{error}</p>}
      </fieldset>
    </section>
  );
}
