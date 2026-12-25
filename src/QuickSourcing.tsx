import { ProfileMatches, LocationFilter } from "./LocationFilter";
import { anywhere, activePlace } from "./location";
import { deferredPanel } from "./WorkspaceUI";
import {
  withProfile,
  sameAccountSites,
  routeForShanghai,
  type ProfessionalProfile,
} from "./verification";
import { useLayoutEffect, useEffect, useMemo, useRef, useState } from "react";
import { Check, Search, Plus, ArrowUpRight } from "lucide-react";
import {
  identities,
  newLead,
  type Role,
  type RecruitingState,
  type Contact,
} from "./recruiting";
import {
  searchPublic,
  locatedWorks,
  type BioMatch,
  regionalWorks,
  regionalTerms,
  type Area,
  suggestions,
  warmPublicSearch,
  webBase,
  type PublicWork,
} from "./webRecruit";
import {
  plans,
  prospects,
  regionalProspects,
  titleSignal,
  type Prospect,
  type Plan,
} from "./sourcingPlan";
import { count, fromSearch, startSearch } from "./usage";

type Props = {
  s: RecruitingState;
  save: (s: RecruitingState) => Promise<boolean>;
  t: (en: string, zh: string) => string;
  role?: Role;
  onList?: () => void;
};
const ProfileCheck = deferredPanel(() =>
  import("./ProfileCheck").then((m) => m.ProfileCheck),
);

type Source = "pr" | "paper" | Area;
type Result = { items: PublicWork[]; state: "loading" | "done" | "error" };
type Batch = Partial<Record<Source, Result>>;
const pending = (): Result => ({ items: [], state: "loading" });

function matches(c: Contact, person: Prospect, name: string) {
  if (person.code)
    return identities(c).includes("https://github.com/" + name.toLowerCase());
  return c.evidence.some(
    (e) =>
      e.source === person.hits[0].work.source &&
      ["Co-author", "论文署名"].some((label) =>
        e.excerpt.startsWith(label + " · " + name + " · "),
      ),
  );
}

// A one-shot handoff. Never restore the draft in an assignment or after navigation.
let pendingDraft:
  { text: string; focus: boolean; start: number; end: number } | undefined;
function clearDraft() {
  pendingDraft = undefined;
  window.removeEventListener("hashchange", clearDraft);
}
export function takeRecruitDraft(field: HTMLTextAreaElement) {
  const focus = field === document.activeElement;
  if (!field.value && !focus) return;
  pendingDraft = {
    text: field.value,
    focus,
    start: field.selectionStart,
    end: field.selectionEnd,
  };
  window.addEventListener("hashchange", clearDraft);
}

export function QuickSourcing({ s, save, t, role, onList }: Props) {
  const input = useRef<HTMLTextAreaElement>(null);
  const [brief, setBrief] = useState(
    role
      ? [role.title, role.intake || role.task].join("\n")
      : (pendingDraft?.text ?? ""),
  );
  useLayoutEffect(() => {
    const draft = pendingDraft;
    clearDraft();
    if (input.current && draft?.focus) {
      input.current.focus({ preventScroll: true });
      input.current.setSelectionRange(draft.start, draft.end);
    }
  }, []);
  const [custom, setCustom] = useState("");
  const [index, select] = useState(0);
  const [batch, setBatch] = useState<Batch>();
  const [roleId, setRole] = useState(role?.id);
  const [bylines, pick] = useState<Record<string, string>>({});
  const token = useRef<AbortController>(undefined);
  const results = useRef<HTMLDivElement>(null);
  const reveal = useRef(false);
  const [pages, setPages] = useState<Map<number, string>>();
  const [pageStatus, setPageStatus] = useState("");
  const [world, setWorld] = useState(false);
  const [group, filter] = useState("all");
  const [, refreshChecks] = useState(0);
  const profiles = useRef(new Map<string, ProfessionalProfile>());
  const stable = useRef<string[]>([]);
  const text = brief.trim();
  const options = useMemo(
    () =>
      plans(text, suggestions({ title: text, id: "", client: "", task: "" })),
    [text],
  );
  const manual = !options.length || index === options.length;
  const plan: Plan = manual
    ? { query: custom.trim(), repo: "", paper: custom.trim() }
    : options[index];
  const title = text.split("\n")[0].slice(0, 240);
  const [bios, setBios] = useState<BioMatch[]>([]);
  const [place, setPlace] = useState(anywhere);
  const located = activePlace(place);
  const canLocate = !located && !!plan.topic && /上海|shanghai/i.test(text);
  const regional = canLocate && !world;
  const sourceLabel = (s: Source) =>
    s === "pr"
      ? "GitHub"
      : s === "paper"
        ? "Crossref"
        : s === "shanghai"
          ? t("Shanghai", "上海")
          : t("Nearby", "周边");
  const current = s.roles.find((r) =>
    roleId
      ? r.id === roleId
      : r.title === title &&
        r.intake === text &&
        (r.client === "Private client" || r.client === "保密客户"),
  );
  const shortlist = s.leads.filter((l) => l.role === current?.id);
  const rows = batch ? Object.values(batch).flatMap((r) => r.items) : [];
  const rank = (items: PublicWork[]) =>
    regional ? regionalProspects(items, plan.query) : prospects(items, plan);
  const people = rank(rows);
  const localCount = people.filter(
    (p) => p.hits[0].work.area === "shanghai",
  ).length;
  const groups = {
    city: t("Confirm city", "先问城市"),
    ask: t("Ask first", "可先询问"),
    move: t("Relocation", "先问异地"),
    review: t("Check further", "待补证"),
    hold: t("Hold", "暂缓"),
  };
  const status = (p: Prospect) => routeForShanghai(profiles.current.get(p.id));
  if (stable.current.length) {
    const position = (p: Prospect) =>
      stable.current.includes(p.id) ? stable.current.indexOf(p.id) : Infinity;
    people.sort((a, b) => position(a) - position(b));
  }
  const running =
    batch && Object.values(batch).some((r) => r.state === "loading");
  const codes = people.filter((p) => p.code).length;
  useEffect(() => () => token.current?.abort(), []);
  useEffect(() => {
    if (!reveal.current || (!people.length && running)) return;
    reveal.current = false;
    results.current?.scrollIntoView({ block: "start" });
  }, [people.length, running]);
  const hasSite = (p: Prospect) => pages?.has(p.hits[0].work.accountId);
  const matchesGroup = (p: Prospect) =>
    group === "all" || (group === "site" ? hasSite(p) : group === status(p));
  async function findSites() {
    const signal = token.current?.signal;
    if (!signal || running || pageStatus === "checking") return;
    setPageStatus("checking");
    const result = await sameAccountSites(
      people.map((p) => ({
        login: p.hits[0].work.authors[0],
        id: p.hits[0].work.accountId,
      })),
      signal,
    );
    if (signal.aborted) return;
    setPages(result.sites);
    setPageStatus(result.partial ? "partial" : "done");
  }
  function reset() {
    setBios([]);
    reveal.current = false;
    token.current?.abort();
    setBatch(undefined);
    filter("all");
    profiles.current.clear();
    pick({});
    stable.current = [];
  }
  function edit(value: string) {
    reset();
    setBrief(value);
    setWorld(false);
    setCustom("");
    select(0);
    setRole(role?.id);
  }
  function run(retry?: Source) {
    if (!plan.query || !text || running) return;
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
    token.current?.abort();
    const controller = new AbortController();
    token.current = controller;
    if (!retry) {
      profiles.current.clear();
      reveal.current = true;
      pick({});
      stable.current = [];
    }
    setPages(undefined);
    setPageStatus("");
    if (group === "site") filter("all");
    const report = startSearch("recruit");
    const sources: Source[] = retry
      ? [retry]
      : located
        ? ["pr"]
        : regional
          ? ["shanghai", "nearby"]
          : ["pr", "paper"];
    if (!retry) filter("all");
    setBatch(
      retry && batch
        ? { ...batch, [retry]: pending() }
        : Object.fromEntries(sources.map((k) => [k, pending()])),
    );

    // Fetch both small account indexes immediately, but give Shanghai
    // first use of the connection for the much larger pull request bodies.
    let release: () => void;
    const localReady =
      regional && !retry
        ? new Promise<void>((resolve) => {
            release = resolve;
          })
        : undefined;
    for (const source of sources) {
      function show(items: PublicWork[], state: Result["state"]) {
        if (controller.signal.aborted) return;
        if (source === "shanghai" && localReady) release();
        report(rank(items).flatMap((p) => p.hits.map((h) => h.work)));
        setBatch((old) => old && { ...old, [source]: { items, state } });
      }
      const partial = (items: PublicWork[]) => show(items, "loading");
      const request = located
        ? locatedWorks(place, plan.query, plan.repo, controller.signal, setBios)
        : source === "nearby" || source === "shanghai"
          ? regionalWorks(
              source,
              controller.signal,
              partial,
              source === "nearby" ? localReady : undefined,
            )
          : searchPublic(
              source,
              source === "pr" ? plan.query : plan.paper,
              plan.repo,
              controller.signal,
              partial,
            );
      request
        .then((items) => show(items, "done"))
        .catch(() => {
          if (source === "shanghai" && localReady) release();
          if (!controller.signal.aborted)
            setBatch(
              (old) =>
                old && { ...old, [source]: { ...old[source], state: "error" } },
            );
        });
    }
  }
  async function add(person: Prospect, name: string, existing?: Contact) {
    if (!name || shortlist.some((l) => l.contact === existing?.id)) return;
    stable.current = people.map((p) => p.id);
    const target = current || {
      id: crypto.randomUUID(),
      title,
      client: t("Private client", "保密客户"),
      intake: text,
      task: [plan.repo, plan.query].filter(Boolean).join(" ").slice(0, 240),
    };
    const contact = existing || {
      id: crypto.randomUUID(),
      name,
      channel: person.code ? "https://github.com/" + name : "",
      evidence: [],
    };
    const label = person.code
      ? t("PR author", "PR 提交人")
      : t("Co-author", "论文署名");
    const extra = person.hits
      .filter((h) => !contact.evidence.some((e) => e.source === h.work.source))
      .map(({ work: w }) => ({
        source: w.source,
        date: w.date,
        excerpt:
          [label, name, w.title].join(" · ") +
          (w.area
            ? "\n" +
              sourceLabel(w.area) +
              t(
                " · index match only, verify work location",
                " · 仅地点索引命中，到岗待确认",
              )
            : "") +
          (w.excerpt ? "\n" + w.excerpt : ""),
      }));
    const updated = {
      ...contact,
      ...(!existing?.location && person.hits[0].work.location
        ? { location: person.hits[0].work.location }
        : {}),
      evidence: [...contact.evidence, ...extra],
    };
    const checked = profiles.current.get(person.id);
    const saved =
      checked && checked.source === person.hits[0].work.source
        ? withProfile(updated, checked, t)
        : updated;
    if (
      await save({
        roles: current ? s.roles : [target, ...s.roles],
        contacts: existing
          ? s.contacts.map((c) => (c.id === existing.id ? saved : c))
          : [...s.contacts, saved],
        leads: [...s.leads, newLead(target.id, contact.id)],
      })
    ) {
      setRole(target.id);
      count(
        "save",
        "recruit",
        person.hits.some((h) => fromSearch(h.work)),
      );
    }
  }
  const example = t(
    "LLM inference optimization engineer",
    "上海大模型推理优化工程师",
  );
  const shown = people.reduce((n, p) => n + p.hits.length, 0);
  const list = current && (
    <a onClick={onList} href={webBase + "/role/" + current.id}>
      {t("View shortlist", "查看名单")} · {shortlist.length} →
    </a>
  );
  return (
    <section className="qs">
      <form
        className="am-new-role qs-form"
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        {!role && (
          <div className="qs-top">
            <label htmlFor="qs-role">
              {t("Job title or description", "岗位名称或职位描述")}
            </label>
            {text ? (
              <button
                type="button"
                className="plain"
                onClick={() => {
                  edit("");
                  setPlace(anywhere);
                  input.current?.focus();
                }}
              >
                {t("New search", "换个岗位")}
              </button>
            ) : null}
          </div>
        )}
        <div className="qs-input">
          {!role && (
            <textarea
              id="qs-role"
              ref={input}
              rows={2}
              maxLength={12000}
              value={brief}
              onFocus={() => warmPublicSearch("both")}
              placeholder={t("e.g. LLM inference engineer", "例如，" + example)}
              onChange={(e) => edit(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing &&
                  plan.query &&
                  text &&
                  !running
                ) {
                  e.preventDefault();
                  run();
                }
              }}
            />
          )}
          {text && manual && (
            <input
              aria-label={t("Public search terms", "自定义公开检索词")}
              aria-describedby={!plan.query ? "qs-skill-hint" : undefined}
              value={custom}
              placeholder={t(
                "Enter public skills, e.g. PyTorch",
                "请补充公开技术词，如 PyTorch",
              )}
              maxLength={160}
              onChange={(e) => {
                reset();
                setCustom(e.currentTarget.value);
              }}
            />
          )}
          {!text && !role ? (
            <button
              key="example"
              type="button"
              className="primary"
              onClick={() => edit(example)}
            >
              {t("Try an example", "填入示例岗位")}
            </button>
          ) : (
            <button
              key="search"
              type="submit"
              className="primary"
              disabled={!text || !plan.query || running}
            >
              <Search />
              {running
                ? t("Searching…", "搜索中…")
                : regional
                  ? t("Find near Shanghai", "上海优先找人")
                  : t("Find people", "搜索人选")}
            </button>
          )}
        </div>
        {text && manual && !plan.query && (
          <small id="qs-skill-hint" role="status">
            {t(
              "Add a public skill such as Python or React to enable search. Your job description stays here.",
              "请在上方补充可公开的技术词（如 Python 或 React）后再搜索。岗位原文留在本机。",
            )}
          </small>
        )}
        <LocationFilter
          t={t}
          place={place}
          onChange={(p) => {
            reset();
            setPlace(p);
          }}
        />
        {canLocate && (
          <div className="qs-options qs-area">
            {t("Search scope", "寻访范围")}
            <button
              type="button"
              aria-pressed={regional}
              onClick={() => {
                reset();
                setWorld(false);
              }}
            >
              {t("Shanghai + nearby", "上海及周边")}
            </button>
            <button
              type="button"
              aria-pressed={!regional}
              onClick={() => {
                reset();
                setWorld(true);
              }}
            >
              {t("Global · code & papers", "不限地点 · 代码与论文")}
            </button>
          </div>
        )}
        {text && options.length > 0 && (
          <div className="qs-options">
            {regional ? t("Rank by", "优先看") : t("Search focus", "检索方向")}
            {options.map((p, i) => (
              <button
                key={p.query}
                type="button"
                aria-pressed={i === index}
                onClick={() => {
                  reset();
                  select(i);
                  setCustom("");
                }}
              >
                {t(p.query, p.topic || p.query)}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={manual}
              onClick={() => {
                reset();
                select(options.length);
              }}
            >
              {t("Custom", "自定义")}
            </button>
          </div>
        )}
        {regional ? (
          <small className="qs-public">
            <span>
              {t(
                "GitHub public search only · Shanghai first, then Suzhou, Wuxi, Hangzhou and Nanjing. Checks the returned accounts against merged code.",
                "仅向 GitHub 发送上海、苏州、无锡、杭州、南京的地点词和公开技术词，再用返回的账号核对合并记录。",
              )}
            </span>
            <span>{regionalTerms} · vLLM / SGLang / LMDeploy</span>
          </small>
        ) : text && plan.query ? (
          <small className="qs-public">
            <span>
              {located
                ? t("Public terms", "公开检索词")
                : t("Only these terms will be sent", "仅发送以下公开检索词")}
            </span>
            <span>
              GitHub · {[plan.repo, plan.query].filter(Boolean).join(" / ")}
            </span>
            {!located && <span>Crossref · {plan.paper}</span>}
          </small>
        ) : (
          !text && (
            <small>
              {t(
                "Search GitHub and research papers. Review the terms before you start. No AI key needed.",
                "输入岗位或填入示例，核对检索词后再搜。无需 AI 密钥，岗位原文留在本机。",
              )}
            </small>
          )
        )}
        {!role && (
          <div className="qs-foot">
            <small>
              {batch
                ? t(
                    "Shortlisted candidates are saved to a local project.",
                    "加入名单的人选会保存在本机招聘项目中。",
                  )
                : current
                ? t(
                    "Using the existing local assignment.",
                    "将加入已有的招聘项目。",
                  )
                : t(
                    "Shortlist someone to create a local project automatically.",
                    "首次加入名单时，自动在本机创建招聘项目。",
                  )}
            </small>
            {!batch && list}
          </div>
        )}
      </form>
      {batch && (
        <div ref={results} className="qs-results">
          <div className="qs-top">
            <h2 aria-live="polite">
              <span>
                {regional
                  ? sourceLabel("shanghai")
                  : located
                    ? t("Merged PR authors", "已合并 PR 作者")
                    : t("GitHub accounts", "代码贡献者")}{" "}
                · {regional ? localCount : codes}
              </span>
              {!located && (
                <span>
                  {regional ? sourceLabel("nearby") : t("Papers", "相关论文")} ·{" "}
                  {regional ? codes - localCount : people.length - codes}
                </span>
              )}
            </h2>
            {list}
            <button
              type="button"
              className="plain"
              onClick={() => {
                results.current?.previousElementSibling?.scrollIntoView({ block: "start" });
                input.current?.focus({ preventScroll: true });
              }}
            >
              {t("Edit search", "调整检索")}
            </button>
          </div>
          <small className="qs-note">
            <span>
              {regional
                ? t(
                    "Location index matches only. Check the profile and ask about Shanghai availability.",
                    "地点来自公开索引抽样。请核验主页，再确认上海到岗意愿。",
                  )
                : /上海|shanghai/i.test(text)
                  ? t(
                      "Shanghai availability, ownership and interest are unverified.",
                      "是否能在上海工作、个人分工及求职意愿待核实。",
                    )
                  : t(
                      "Check personal contribution, location and interest separately.",
                      "个人分工、所在地和求职意愿需另行核实。",
                    )}
            </span>
            {!regional && rows.length > shown && (
              <span>
                {t("Filtered works · ", "已过滤弱相关成果 · ") +
                  (rows.length - shown)}
              </span>
            )}
          </small>
          <div
            className="qs-progress"
            data-region={regional ? "yes" : "no"}
            role="status"
          >
            {(Object.keys(batch) as Source[]).map(
              (k) =>
                batch[k].state !== "done" && (
                  <p key={k} className="qs-state">
                    {sourceLabel(k)}
                    {batch[k].state === "loading" ? (
                      regional ? (
                        t(
                          " · checking accounts and PRs…",
                          " · 核对账号与代码中…",
                        )
                      ) : (
                        t(" is still searching…", " 检索中…")
                      )
                    ) : (
                      <>
                        {" "}
                        {regional
                          ? t("partial or unavailable", "未能完整返回")
                          : t("unavailable", "暂不可用")}{" "}
                        <button
                          className="plain"
                          type="button"
                          disabled={running}
                          onClick={() => run(k)}
                        >
                          {t("Retry source", "重试此来源")}
                        </button>
                      </>
                    )}
                  </p>
                ),
            )}
          </div>
          {located && (
            <ProfileMatches
              t={t}
              bios={bios.filter(
                (b) =>
                  !people.some((p) => p.hits[0].work.authors[0] === b.login),
              )}
            />
          )}
          {!running &&
            !people.length &&
            !bios.length &&
            !Object.values(batch).some((r) => r.state === "error") && (
              <p>
                {located
                  ? t(
                      "No matching profiles in this GitHub sample. Try a broader location or skill.",
                      "本次 GitHub 抽样中没有符合所在地的人选，试试扩大地区或技能范围。",
                    )
                  : t(
                      "No evidence to show. Try another focus or use a public skill in English.",
                      "暂未找到可展示的相关依据，可换个方向，或自定义英文技术词重试。",
                    )}
              </p>
            )}
          {regional && people.length > 0 && (
            <div className="qs-options qs-routes">
              <button
                type="button"
                aria-pressed={group === "all"}
                onClick={() => filter("all")}
              >
                {t("All", "全部")} {people.length}
              </button>
              {Object.entries(groups)
                .filter(
                  ([k]) =>
                    k !== "city" || people.some((p) => status(p) === "city"),
                )
                .map(([k, name]) => (
                  <button
                    type="button"
                    key={k}
                    aria-pressed={group === k}
                    onClick={() => filter(k)}
                  >
                    {name} {people.filter((p) => status(p) === k).length}
                  </button>
                ))}
              {!running && !!pages?.size && (
                <button
                  type="button"
                  aria-pressed={group === "site"}
                  onClick={() => filter("site")}
                >
                  {t("Same-account sites", "有同账号网站")} {pages.size}
                </button>
              )}
              {!running && pageStatus !== "done" && (
                <button
                  className="qs-sites"
                  type="button"
                  disabled={pageStatus === "checking"}
                  onClick={findSites}
                >
                  {pageStatus === "checking"
                    ? t("Checking sites…", "查找中…")
                    : pageStatus === "partial"
                      ? t("Partial · retry site check", "部分未返回，重查网站")
                      : t("Find GitHub Pages sites", "补查同账号个人网站")}
                </button>
              )}
              {!running && pageStatus === "done" && !pages?.size && (
                <small>
                  {t(
                    "No matching GitHub Pages found",
                    "未找到同账号的 GitHub Pages",
                  )}
                </small>
              )}
            </div>
          )}
          {regional && group !== "all" && !people.some(matchesGroup) && (
            <p>
              {t(
                "No one here yet. Check profiles in All.",
                "本组暂无人选，回到「全部」核验资料。",
              )}
            </p>
          )}
          {people.map((person) => {
            const { work, reason } = person.hits[0];
            const signal = plan.topic && titleSignal(work.title, t);
            const name = person.code
              ? work.authors[0]
              : bylines[person.id] || "";
            const found = name
              ? s.contacts.filter((c) => matches(c, person, name))
              : [];
            const saved = shortlist.some((l) =>
              found.some((c) => c.id === l.contact),
            );
            const ambiguous =
              found.length > 1 ||
              (!person.code &&
                name &&
                work.authors.filter((a) => a === name).length > 1);
            return (
              <article
                className="qs-person"
                key={person.id}
                hidden={regional && !matchesGroup(person)}
              >
                <div className="qs-detail">
                  {work.location && <small>GitHub · {work.location}</small>}
                  <div className="qs-who">
                    {person.code ? (
                      <a
                        href={"https://github.com/" + name}
                        target="_blank"
                        rel="noreferrer"
                      >
                        @{name}
                      </a>
                    ) : (
                      <strong>
                        {name || work.authors.slice(0, 2).join(" · ")}
                        {!name && work.authors.length > 2
                          ? t(" et al.", " 等")
                          : ""}
                      </strong>
                    )}
                    <small>
                      {person.code
                        ? t("Merged PR", "已合并代码")
                        : t("Paper byline", "论文署名")}{" "}
                      ·{" "}
                      {person.hits.length > 1
                        ? person.hits.length + " PR · "
                        : ""}
                      {work.date}
                    </small>
                  </div>
                  {work.area && (
                    <div className="qs-region">
                      <span>
                        {sourceLabel(work.area)} ·{" "}
                        {t("index match", "索引命中")}
                      </span>
                      <b>{groups[status(person)]}</b>
                    </div>
                  )}
                  <span className="qs-match">
                    {person.code ? work.source.split("/")[4] + " · " : ""}
                    {[
                      regional ? reason : t(reason, plan.topic || reason),
                      signal,
                    ]
                      .filter((v, i, a) => v && a.indexOf(v) === i)
                      .join(" · ")}
                  </span>
                  <a
                    className="qs-source"
                    href={work.source}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {work.title} <ArrowUpRight />
                  </a>
                  {person.hits.length > 1 && (
                    <details>
                      <summary>
                        {t("More contributions", "其他相关贡献")} ·{" "}
                        {person.hits.length - 1}
                      </summary>
                      {person.hits.slice(1).map(({ work: w }) => (
                        <a
                          className="qs-source"
                          key={w.source}
                          href={w.source}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {w.title} ↗
                        </a>
                      ))}
                    </details>
                  )}
                  {person.code && (
                    <ProfileCheck
                      key={regional ? work.accountId : work.source}
                      login={name}
                      source={work.source}
                      accountId={work.accountId}
                      site={regional ? pages?.get(work.accountId) : undefined}
                      brief={text}
                      t={t}
                      onChecked={(value) => {
                        refreshChecks((n) => n + 1);
                        if (
                          group !== "all" &&
                          group !== "site" &&
                          value &&
                          group !== routeForShanghai(value)
                        )
                          filter("all");
                        if (value) profiles.current.set(person.id, value);
                        else {
                          stable.current = people.map((p) => p.id);
                          profiles.current.delete(person.id);
                        }
                      }}
                      onSave={
                        saved && found.length === 1
                          ? (value) =>
                              save({
                                ...s,
                                contacts: s.contacts.map((c) =>
                                  c.id === found[0].id
                                    ? withProfile(c, value, t)
                                    : c,
                                ),
                              })
                          : undefined
                      }
                    />
                  )}
                  {!person.code && (
                    <select
                      aria-label={t("Select a paper author", "选择论文署名人")}
                      value={name}
                      onFocus={() => {
                        stable.current = people.map((p) => p.id);
                      }}
                      onChange={(e) => {
                        stable.current = people.map((p) => p.id);
                        pick({
                          ...bylines,
                          [person.id]: e.currentTarget.value,
                        });
                      }}
                    >
                      <option value="">
                        {t("Select a paper author", "选择要加入的署名人")}
                      </option>
                      {work.authors.map((a, i) => (
                        <option key={i} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <button
                  className={saved ? "qs-saved" : ""}
                  type="button"
                  disabled={!name || saved || !!ambiguous}
                  onClick={() => add(person, name, found[0])}
                >
                  {saved ? (
                    <>
                      <Check />
                      {t("Shortlisted", "已加入名单")}
                    </>
                  ) : ambiguous ? (
                    t("Check identity", "请先核对身份")
                  ) : (
                    <>
                      <Plus />
                      {t("Shortlist", "加入名单")}
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
