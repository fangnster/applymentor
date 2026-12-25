import { anywhere } from "./location";
import { LocationFilter, useLocationFilter } from "./LocationFilter";
import React, { useEffect, useRef, useState } from "react";
import { deferredPanel } from "./WorkspaceUI";
import { assignmentFocus, RecruitTrail } from "./RecruitNavigation";
import { topicNames } from "./roleFocus";
import { ToolButton, ExperienceLink } from "./ToolEntry";
import { count as usage } from "./usage";
import { Calibration, calibrated, Shortlist } from "./Shortlist";
import {
  webBase,
  warmPublicSearch,
  suggestions,
  forgetWorks,
} from "./webRecruit";
import { safe } from "./common";
import { QuickSourcing } from "./QuickSourcing";
import {
  type Contact,
  type Role,
  type Lead,
  type Evidence,
  type RecruitingState,
  stages,
  newLead,
  evidenceTerms,
  matchingEvidence,
  outreach,
  prepareReview,
  readContactsCsv,
  identities,
} from "./recruiting";

const LeadProfile = deferredPanel(() =>
  import("./ProfileCheck").then((m) => m.LeadProfile),
);
const RecruitVerification = deferredPanel(() =>
  import("./RecruitVerification").then((m) => m.RecruitVerification),
);
const RecruitResearch = deferredPanel(() =>
  import("./RecruitResearch").then((m) => m.RecruitResearch),
);
const RemoteSearch = deferredPanel(() =>
  import("./RecruitChannels").then((m) => m.RemoteSearch),
);
const ChannelOutreach = deferredPanel(() =>
  import("./RecruitChannels").then((m) => m.ChannelOutreach),
);

type T = (en: string, zh: string) => string;
type Save = (s: RecruitingState) => Promise<boolean>;

const get = (f: FormData, k: string) => String(f.get(k) || "").trim();
function Input({
  name,
  label,
  area = false,
  required = false,
  type = "text",
  value = "",
  maxLength,
}: {
  name: string;
  label: string;
  area?: boolean;
  required?: boolean;
  type?: string;
  value?: string;
  maxLength?: number;
}) {
  return (
    <label>
      {label}
      {area ? (
        <textarea
          name={name}
          defaultValue={value}
          required={required}
          maxLength={maxLength || 12000}
        />
      ) : (
        <input
          name={name}
          type={type}
          defaultValue={value}
          required={required}
          maxLength={maxLength || 240}
        />
      )}
    </label>
  );
}
function cite(e: Evidence, i: number) {
  return (
    <div className="rec-evidence" key={i}>
      {e.excerpt && <blockquote>{e.excerpt}</blockquote>}
      <small>
        {safe(e.source) ? (
          <a href={e.source} target="_blank" rel="noreferrer">
            {e.source} ↗
          </a>
        ) : (
          e.source
        )}
        {e.date && " · " + e.date}
      </small>
    </div>
  );
}
export function RoleForm({
  t,
  create,
  web,
}: {
  web?: boolean;
  t: T;
  create: (r: Role) => Promise<void>;
}) {
  return (
    <form
      onFocus={web ? () => warmPublicSearch("both") : undefined}
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        await create({
          id: crypto.randomUUID(),
          ...calibrated(f),
          title: get(f, "title"),
          client: get(f, "client") || t("Private client", "保密客户"),
          task:
            get(f, "task") ||
            suggestions({
              id: "",
              title: get(f, "title"),
              client: "",
              task: "",
              intake: get(f, "intake"),
            }).join(" ") ||
            get(f, "title"),
          intake: get(f, "intake"),
        });
      }}
    >
      <Input name="title" label={t("Role title", "岗位名称")} required />
      {web && (
        <Input
          name="intake"
          area
          label={t(
            "Job description or essential skills (optional)",
            "职位描述或核心要求（选填）",
          )}
        />
      )}
      {web ? (
        <Input
          name="client"
          label={t("Client alias (optional)", "客户代号（选填）")}
        />
      ) : (
        <>
          <Input
            name="client"
            label={t("Client or alias", "客户或代号")}
            required
          />
          <Input
            name="task"
            label={t(
              "What problem should this hire solve?",
              "这个人要解决什么问题？",
            )}
            required
          />
          <Input
            name="intake"
            area
            label={t(
              "Intake notes · must-haves, location, compensation and off-limits employers (optional)",
              "委托校准（选填）：硬条件、地点、薪酬范围、避访企业",
            )}
          />
        </>
      )}
      <Calibration t={t} />
      <button className="primary">{t("Create project", "创建项目")}</button>
    </form>
  );
}
function EvidenceFields({ t, required = false }: { t: T; required?: boolean }) {
  return (
    <>
      <Input
        name="source"
        label={t("Source or public link", "来源或公开链接")}
        required={required}
      />
      <Input
        name="date"
        label={t("Source date (optional)", "来源日期（选填）")}
        type="date"
      />
      <Input
        name="excerpt"
        label={t("Original evidence excerpt", "经历原文摘录")}
        area
        required={required}
      />
    </>
  );
}
function extract(f: FormData): Evidence {
  return {
    source: get(f, "source"),
    excerpt: get(f, "excerpt"),
    date: get(f, "date") || null,
  };
}
export function Contacts({
  s,
  t,
  save,
  web,
  base,
}: {
  base: string;
  web?: boolean;
  s: RecruitingState;
  t: T;
  save: Save;
}) {
  const geo = useLocationFilter();
  const [query, Q] = useState(""),
    [notice, N] = useState("");
  const add = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget,
      f = new FormData(form),
      ev = extract(f);
    if ((ev.excerpt || ev.date) && !ev.source) {
      N(t("Add the source of this evidence.", "请注明这条经历的来源。"));
      return;
    }
    const c = {
      id: crypto.randomUUID(),
      name: get(f, "name"),
      channel: get(f, "channel"),
      location: get(f, "location"),
      evidence: ev.source ? [ev] : [],
    };
    if (await save({ ...s, contacts: [...s.contacts, c] })) {
      form.reset();
      N(t("Contact saved.", "联系人已保存。"));
    }
  };
  const projects = new Map(s.roles.map(r => [r.id, r]));
  const history = new Map<string, Lead[]>();
  for (const lead of s.leads) {
    if (!history.has(lead.contact)) history.set(lead.contact, []);
    history.get(lead.contact)!.push(lead);
  }
  const matches = s.contacts.filter(c => geo.matches(c.location) &&
    [c.name, c.channel, ...c.evidence.map(e => e.excerpt)]
      .join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <>
      <div className="rec-heading">
        <h1>{t("Talent pool", "人才库")}</h1>
        <a className="btn" href={base + "/sourcing"}>{t("Find new people", "去找新人")} →</a>
      </div>
      <p>
        {t(
          "Keep only the contact details and excerpts you have permission to use.",
          "只保存有权使用的联系方式和沟通摘录。",
        )}
      </p>
      <details className="box rec-box" open={!s.contacts.length || undefined}>
        <summary>{t("Add contact", "录入联系人")}</summary>
        <form onSubmit={add}>
          <Input name="name" label={t("Contact name", "联系人姓名")} required />
          <Input name="channel" label={t("Contact details", "联系方式")} />
          <Input
            name="location"
            label={t(
              "Current location (city, country)",
              "当前所在地（城市，国家）",
            )}
          />
          <EvidenceFields t={t} />
          <button className="primary">{t("Save contact", "保存联系人")}</button>
        </form>
      </details>
      <details className="box rec-box">
        <summary>{t("Import contacts CSV", "导入联系人 CSV")}</summary>
        <p>
          {t(
            "UTF-8 headers: name,channel,source,excerpt,date,location. Only name is required. Use YYYY-MM-DD.",
            "UTF-8 表头：姓名,联系方式,来源,依据,日期,所在地。仅姓名列必填，有摘录需填来源。日期格式 YYYY-MM-DD。",
          )}
        </p>
        <label>
          {t("Choose CSV", "选择 CSV")}
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                if (file.size > 2000000) throw Error();
                const imported = readContactsCsv(await file.text());
                const sig = (c: Contact) =>
                  JSON.stringify([
                    c.name,
                    c.channel,
                    c.evidence,
                    c.location || "",
                  ]);
                const existing = new Set(s.contacts.map(sig));
                const fresh = imported.filter((c) => {
                  const key = sig(c);
                  if (existing.has(key)) return false;
                  existing.add(key);
                  return true;
                });
                if (
                  !fresh.length ||
                  (await save({ ...s, contacts: [...s.contacts, ...fresh] }))
                )
                  N(t("Imported contacts: ", "已导入联系人：") + fresh.length);
              } catch {
                N(
                  t(
                    "Check the CSV header, quoted fields, source and dates (2 MB limit).",
                    "请检查 CSV 的表头、引号、来源和日期（限 2 MB）。",
                  ),
                );
              }
            }}
          />
        </label>
      </details>
      <p role="status">{notice}</p>
      <label>
        {t("Find a contact", "查找联系人")}
        <input
          type="search"
          value={query}
          onChange={(e) => Q(e.target.value)}
        />
      </label>
      <LocationFilter t={t} local {...geo.props} />
      {!matches.length && !!s.contacts.length && (
        <div>
          <p role="status">{query.trim()
            ? t("No contacts match these filters.", "没有符合筛选条件的联系人。")
            : t("No contacts match this location.", "没有符合此地点的联系人。")}</p>
          <button type="button" onClick={() => {
            Q("");
            geo.props.onChange(anywhere);
          }}>
            {t("Reset filters", "重置筛选")}
          </button>
        </div>
      )}
      {matches.map((c) => (
          <details className="box rec-box" key={c.id}>
            <summary>
              {c.name}
              {c.location && <small> · {c.location}</small>}
            </summary>
            {history.get(c.id)?.map(l => {
              const project = projects.get(l.role);
              return project && (
                <a className="rec-row" key={l.role} href={base + "/lead/" + l.role + "/" + c.id}>
                  <strong>{project.title} · {project.client}</strong>
                  <span>{stageName(l.stage, t)} →</span>
                </a>
              );
            })}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const location = get(new FormData(e.currentTarget), "location");
                if (
                  await save({
                    ...s,
                    contacts: s.contacts.map((x) =>
                      x.id === c.id ? { ...x, location } : x,
                    ),
                  })
                )
                  N(t("Location updated.", "已更新所在地。"));
              }}
            >
              <Input
                name="location"
                value={c.location}
                label={t(
                  "Current location (city, country)",
                  "当前所在地（城市，国家）",
                )}
              />
              <button>{t("Save location", "保存所在地")}</button>
            </form>
            <p>
              {safe(c.channel) ? (
                <a href={c.channel} target="_blank" rel="noreferrer">
                  {c.channel} ↗
                </a>
              ) : (
                c.channel
              )}
            </p>
            {c.evidence.map(cite)}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget,
                  ev = extract(new FormData(form));
                if (
                  await save({
                    ...s,
                    contacts: s.contacts.map((x) =>
                      x.id === c.id
                        ? { ...x, evidence: [...x.evidence, ev] }
                        : x,
                    ),
                  })
                )
                  form.reset();
              }}
            >
              <EvidenceFields t={t} required />
              <button>{t("Add evidence", "添加依据")}</button>
              {web && (
                <button
                  type="button"
                  onClick={async () => {
                    if (
                      confirm(
                        t(
                          "Delete this person, their evidence and follow-ups across all roles?",
                          "删除此联系人、全部依据和所有关联岗位的跟进记录？",
                        ),
                      )
                    )
                      await save({
                        ...s,
                        contacts: s.contacts.filter((x) => x.id !== c.id),
                        leads: s.leads.filter((x) => x.contact !== c.id),
                      });
                  }}
                >
                  {t("Delete contact", "删除联系人")}
                </button>
              )}
            </form>
          </details>
        ))}
    </>
  );
}
export function SearchRole({
  role,
  s,
  t,
  zh,
  save,
  base,
}: {
  role: Role;
  s: RecruitingState;
  t: T;
  zh: boolean;
  save: Save;
  base: string;
}) {
  const focus = assignmentFocus(role);
  const [query, Q] = useState(role.task);
  const web = base === webBase;
  const [view, setView] = useState(
    s.leads.some((l) => l.role === role.id) && !location.hash.endsWith("/find")
      ? "list"
      : "search",
  );
  const brief = useRef<HTMLDetailsElement>(null);
  React.useLayoutEffect(() => {
    if (!web || view !== "brief" || !brief.current) return;
    brief.current.open = true;
    const title = brief.current.querySelector("input[name=title]");
    if (title && title.getBoundingClientRect().bottom > window.innerHeight) {
      brief.current.scrollIntoView({ block: "start" });
    }
  }, [view, web]);
  const tabs = [
    ["search", t("Find people", "找人")],
    ["list", t("Shortlist", "岗位名单")],
    ["contacts", t("My contacts", "已有联系人")],
    ["brief", t("Edit brief", "岗位要求")],
  ];
  const [duplicate, setDuplicate] = useState("");
  const terms = evidenceTerms(query);
  const geo = useLocationFilter();
  const found = s.contacts
    .filter((c) => geo.matches(c.location))
    .map((c) => ({ c, hits: matchingEvidence(c, terms) }))
    .filter(
      ({ c, hits }) =>
        !terms.length ||
        hits.length ||
        c.name.toLowerCase().includes(query.toLowerCase()),
    )
    .sort((a, b) => b.hits.length - a.hits.length);
  const leads = s.leads.filter((l) => l.role === role.id);
  useEffect(() => {
    if (web) Q(role.task);
  }, [web, role.task]);
  return (
    <>
      <small>{role.client}</small>
      <h1>{role.title}</h1>
      {web ? (
        <div
          className="web-nav"
          role="navigation"
          aria-label={t("Assignment", "当前招聘项目")}
        >
          <RecruitTrail
            {...{ base, t, role }}
            title={tabs.find(([key]) => key === view)![1]}
            back={() => {
              setView("list");
              window.scrollTo(0, 0);
            }}
          />
          {tabs.map(([k, title]) => (
            <button
              className="plain"
              type="button"
              key={k}
              aria-pressed={view === k}
              onClick={() => {
                setView(k);
                window.scrollTo(0, 0);
              }}
            >
              {title}
              {k === "list" && " · " + leads.length}
            </button>
          ))}
        </div>
      ) : (
        <p>{role.task}</p>
      )}
      {(!web || view === "search" || view === "list") && (
        <>
          <ToolButton t={t} topic="screen" focus={focus}>
            {t("Sourcing & screening", "寻访与初筛")} · {topicNames(t)[focus]}
          </ToolButton>
          {web && <ExperienceLink t={t} side="recruiter" />}
        </>
      )}
      <div hidden={web && view !== "brief"}>
        <details ref={brief} className="box rec-box" open={web || undefined}>
          <summary>{t("Review client brief", "核对委托条件")}</summary>
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const intake = get(form, "intake");
              await save({
                ...s,
                roles: s.roles.map((item) =>
                  item.id === role.id
                    ? {
                        ...item,
                        ...calibrated(form),
                        intake,
                        ...(web
                          ? {
                              title: get(form, "title"),
                              task: get(form, "task"),
                              client: get(form, "client"),
                            }
                          : {}),
                      }
                    : item,
                ),
              });
            }}
          >
            {web && (
              <>
                <Input
                  name="title"
                  label={t("Role title", "岗位名称")}
                  value={role.title}
                  required
                />
                <Input
                  name="client"
                  label={t("Client alias", "客户代号")}
                  value={role.client}
                  required
                />
                <Input
                  name="task"
                  label={t("Search focus", "寻访重点")}
                  value={role.task}
                  required
                />
              </>
            )}
            <Input
              name="intake"
              area
              value={role.intake || ""}
              label={t(
                "Must-haves, location, compensation and off-limits employers",
                "硬条件、地点、薪酬范围、避访企业",
              )}
            />
            <Calibration t={t} role={role} />
            <button>{t("Save brief", "保存委托条件")}</button>
            {web && (
              <button
                type="button"
                onClick={async () => {
                  if (
                    confirm(
                      t(
                        "Delete this assignment and its follow-ups? Contacts stay in your directory.",
                        "删除本岗位和对应跟进记录？联系人仍会保留。",
                      ),
                    ) &&
                    (await save({
                      ...s,
                      roles: s.roles.filter((x) => x.id !== role.id),
                      leads: s.leads.filter((x) => x.role !== role.id),
                    }))
                  ) {
                    forgetWorks(role.id);
                    location.hash = base + "/roles";
                  }
                }}
              >
                {t("Delete assignment", "删除岗位")}
              </button>
            )}
          </form>
        </details>
      </div>
      <div hidden={web && view !== "list"}>
        {!web && (
          <h2>
            {t("Shortlist", "岗位名单")} <small>{leads.length}</small>
          </h2>
        )}
        {leads.length ? (
          <Shortlist {...{ role, s, t, base, stageName }} />
        ) : (
          <p>
            {t(
              web
                ? "Find and verify a contribution to start this list."
                : "Find someone below and add them to this role.",
              web
                ? "先在「找人」中核对一项成果，再将人选加入名单。"
                : "从下面的结果选人，加入本岗位名单。",
            )}
          </p>
        )}
      </div>
      <div hidden={web && view !== "search"}>
        {web && (
          <details className="qs-more">
            <summary>
              {t("Quick search from this brief", "按本岗位要求快捷找人")}
            </summary>
            <QuickSourcing
              key={JSON.stringify([role.title, role.intake, role.task])}
              {...{ role, s, save, t }}
              onList={() => setView("list")}
            />
          </details>
        )}
        <RecruitResearch
          visible={!web || view === "search"}
          {...{ role, s, t, save, base }}
        />
        {web && (
          <details className="box rec-box" id="web-manual">
            <summary>
              {t("Add directly with a source", "凭已有依据直接加入名单")}
            </summary>
            {duplicate && (
              <p role="alert">
                {duplicate} ·{" "}
                {t(
                  "Profile already saved. Use My contacts to attach the existing record.",
                  "该主页已存在，请在「已有联系人」中使用原记录。",
                )}
              </p>
            )}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const c = {
                  id: crypto.randomUUID(),
                  name: get(f, "name"),
                  channel: get(f, "channel"),
                  evidence: [extract(f)],
                };
                const keys = identities(c);
                const existing =
                  keys.length &&
                  s.contacts.find((person) =>
                    identities(person).some((key) => keys.includes(key)),
                  );
                if (existing) {
                  setDuplicate(existing.name);
                  return;
                }
                setDuplicate("");
                if (
                  await save({
                    ...s,
                    contacts: [...s.contacts, c],
                    leads: [...s.leads, newLead(role.id, c.id)],
                  })
                ) {
                  if (web) usage("save", "recruit");
                  location.hash = base + "/lead/" + role.id + "/" + c.id;
                }
              }}
            >
              <Input
                name="name"
                label={t("Name or alias", "姓名或代号")}
                required
              />
              <Input
                name="channel"
                label={t("Contact channel (optional)", "联系渠道（选填）")}
              />
              <EvidenceFields t={t} required />
              <button className="primary">
                {t("Save and review outreach", "保存并准备联系")}
              </button>
            </form>
          </details>
        )}
      </div>
      <div hidden={web && view !== "contacts"}>
        {base !== webBase && (
          <RemoteSearch {...{ role, s, t, save, base, zh }} />
        )}
        <h2>{t("Search existing contacts", "检索已有联系人")}</h2>
        <label>
          {t("Search names or evidence", "搜索姓名或经历依据")}
          <input
            type="search"
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
        </label>
        <div className="actions">
          <button onClick={() => Q("")}>
            {t("Show all contacts", "显示全部联系人")}
          </button>
          <a href={base + "/contacts/" + role.id}>
            {t("Add contacts or evidence", "录入联系人或依据")}
          </a>
        </div>
        <LocationFilter t={t} local {...geo.props} />
        {found.map(({ c, hits }) => (
          <article className="box rec-box" key={c.id}>
            <h3>{c.name}</h3>
            {c.location && <small>{c.location}</small>}
            {hits.length ? (
              hits.map(cite)
            ) : (
              <p>
                {t(
                  "No matching evidence for this query. Verify before contacting.",
                  "当前查询尚无匹配依据，联系前请核实。",
                )}
              </p>
            )}
            {leads.some((l) => l.contact === c.id) ? (
              <a href={base + "/lead/" + role.id + "/" + c.id}>
                {t("Open outreach", "查看联系记录")} →
              </a>
            ) : (
              <button
                onClick={async () => {
                  if (
                    await save({
                      ...s,
                      leads: [...s.leads, newLead(role.id, c.id)],
                    })
                  ) {
                    if (web) usage("save", "recruit");
                    location.hash = base + "/lead/" + role.id + "/" + c.id;
                  }
                }}
              >
                {t("Add to shortlist", "加入岗位名单")}
              </button>
            )}
          </article>
        ))}
        {!found.length && (
          <p>
            {t(
              "No results. Try a shorter term or add a source excerpt.",
              "暂无结果，试试较短的关键词，或录入一条有来源的摘录。",
            )}
          </p>
        )}
      </div>
    </>
  );
}
function stageName(v: Lead["stage"], t: T) {
  return {
    shortlist: t("Shortlisted", "待联系"),
    contacted: t("Contacted", "已联系"),
    replied: t("Replied", "已回复"),
    presented: t("Presented to client", "已推荐给客户"),
    interview: t("Client interview", "客户面试"),
    offer: t("Offer", "已发录用意向"),
    placed: t("Placed", "已入职"),
    closed: t("Closed", "已结束"),
  }[v];
}
export function Outreach({
  base,
  demo,
  c,
  r,
  l,
  t,
  zh,
  save,
  s,
}: {
  demo: boolean;
  base: string;
  c: Contact;
  r: Role;
  l: Lead;
  t: T;
  zh: boolean;
  save: Save;
  s: RecruitingState;
}) {
  const [draft, D] = useState(l.draft);
  const [outreachSaved, confirmSave] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [stage, setStage] = useState(l.stage);
  const clientStage = ["presented", "interview", "offer", "placed"].includes(
    stage,
  );
  const [note, setNote] = useState(l.note),
    [next, setNext] = useState(l.next || "");
  const [idx, choose] = useState(0);
  const selected = c.evidence[idx];
  function prepare() {
    if (
      (draft || note || next) &&
      !confirm(
        t(
          "Replace the editable draft, review notes and date?",
          "替换当前话术、复核笔记和日期？",
        ),
      )
    )
      return;
    const pack = prepareReview(r, c, selected, zh, demo);
    D(pack.draft);
    setNote(pack.note);
    setNext(pack.next);
  }
  return (
    <>
      <small>
        {r.client} · {r.title}
      </small>
      <h1>{c.name}</h1>
      {s.leads.some(
        (other) => other.role !== r.id && other.contact === c.id,
      ) && (
        <details className="am-calibrate">
          <summary>
            {t(
              "Already on another assignment · check before contacting",
              "已在其他岗位中，联系前请核对历史",
            )}
          </summary>
          {s.leads
            .filter((other) => other.role !== r.id && other.contact === c.id)
            .map((other) => (
              <p key={other.role}>
                <a href={base + "/lead/" + other.role + "/" + c.id}>
                  {s.roles.find((i) => i.id === other.role)?.title} ·{" "}
                  {stageName(other.stage, t)} ↗
                </a>
              </p>
            ))}
        </details>
      )}
      <p>
        {safe(c.channel) ? (
          <a href={c.channel} target="_blank" rel="noreferrer">
            {c.channel} ↗
          </a>
        ) : (
          c.channel
        )}
      </p>
      {base === webBase && (
        <LeadProfile
          contact={c}
          brief={[r.title, r.intake].join(" ")}
          {...{ s, t, save }}
        />
      )}
      {!demo && (
        <RecruitVerification
          role={r}
          contact={c}
          lead={l}
          {...{ s, t, save }}
        />
      )}
      <h2>{t("Evidence to verify", "待核实的依据")}</h2>
      {c.evidence.length ? (
        c.evidence.map(cite)
      ) : (
        <p>{t("No documented evidence yet.", "尚无有来源的经历。")}</p>
      )}
      {!demo && (
        <details>
          <summary>
            {t("Find or attach more evidence", "查找或补充佐证")}
          </summary>
          <RecruitResearch
            role={r}
            contact={c}
            base={base}
            {...{ s, t, save }}
          />
        </details>
      )}
      <form
        className="box rec-box"
        onInput={() => confirmSave(false)}
        onClick={(e) => {
          if ((e.target as Element).closest("button")) confirmSave(false);
        }}
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const updated = {
            ...l,
            draft,
            stage: get(f, "stage") as Lead["stage"],
            note: get(f, "note"),
            next: get(f, "next") || null,
            disclosure: get(f, "disclosure"),
            consent_date: get(f, "consent_date") || null,
          };
          confirmSave(
            await save({
              ...s,
              leads: s.leads.map((x) => (x === l ? updated : x)),
            }),
          );
        }}
      >
        <h2>{t("Outreach & follow-up", "联系与跟进")}</h2>
        {!!c.evidence.length && (
          <>
            <label>
              {t("Evidence for this draft", "本次话术采用的依据")}
              <select
                value={idx}
                onChange={(e) => choose(Number(e.target.value))}
              >
                {c.evidence.map((ev, i) => (
                  <option key={i} value={i}>
                    {ev.excerpt.split("\n")[0].slice(0, 150) || ev.source}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" onClick={prepare}>
              {t("Prepare draft and review plan", "生成话术和复核安排")}
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => {
            if (
              !draft ||
              confirm(t("Replace the current draft?", "替换当前话术草稿？"))
            )
              D(
                outreach(r, { ...c, evidence: selected ? [selected] : [] }, zh),
              );
          }}
        >
          {t("Draft from evidence", "根据依据起草话术")}
        </button>
        <ToolButton t={t} topic="outreach" focus={assignmentFocus(r)}>
          {t("Template · First contact", "话术模板 · 第一次联系")}
        </ToolButton>
        <label>
          {t("Message draft", "联系话术")}
          <textarea
            name="draft"
            aria-label={t("Message draft", "联系话术")}
            maxLength={12000}
            value={draft}
            onChange={(e) => D(e.target.value)}
          />
        </label>
        <small>
          {t(
            "Review and send through your usual channel. Then record the result here.",
            "审阅后自行通过原渠道联系，再回到这里登记结果。",
          )}
        </small>
        <label>
          {t("Stage for this role", "本岗位联系状态")}
          <select
            name="stage"
            value={stage}
            onChange={(e) => setStage(e.target.value as Lead["stage"])}
          >
            {stages.map((v) => (
              <option key={v} value={v}>
                {stageName(v, t)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("Next follow-up", "下次跟进日期")}
          <input
            type="date"
            name="next"
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </label>
        <label>
          {t("Conversation notes", "沟通记录")}
          <textarea
            name="note"
            maxLength={12000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <p>
          {t(
            "Before recording a client presentation, confirm the recipient, role and material version with the candidate. This is your local record of that conversation.",
            "向客户推荐前，先与候选人确认接收方、岗位和材料版本。在这里登记沟通结果。",
          )}
        </p>
        <Input
          name="consent_date"
          type="date"
          required={clientStage}
          value={l.consent_date || ""}
          label={t("Date candidate confirmed disclosure", "本人确认披露日期")}
        />
        <Input
          required={clientStage}
          name="disclosure"
          area
          label={t(
            "Agreed recipient, role and material version",
            "候选人同意披露的接收方、岗位和材料版本",
          )}
          value={l.disclosure}
        />
        <button className="primary">
          {t("Save outreach", "保存联系记录")}
        </button>
        {outreachSaved && (
          <small role="status">
            {t(
              "Outreach saved. No message sent.",
              "联系记录已保存，未发送消息。",
            )}
          </small>
        )}
      </form>
      {l.next && l.stage !== "closed" && l.stage !== "placed" && (
        <p>
          <a href={base + "/follow"}>
            {t("View scheduled follow-ups", "查看已安排的跟进")} →
          </a>
        </p>
      )}
      {base === webBase ? (
        <button
          type="button"
          disabled={!draft.trim()}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(draft);
              setCopied(draft);
            } catch {
              document
                .querySelector<HTMLTextAreaElement>('textarea[name="draft"]')
                ?.select();
              alert(
                t(
                  "Select the message and copy it manually.",
                  "请选中话术后手动复制。",
                ),
              );
            }
          }}
        >
          {copied === draft
            ? t("Copied · not sent", "已复制，未发送")
            : t("Copy draft", "复制话术")}
        </button>
      ) : (
        <ChannelOutreach
          key={c.id + ":" + idx}
          role={r}
          {...{ c, t, zh, draft, demo }}
          evidence={selected?.excerpt || ""}
          appendNote={(value) =>
            setNote((current) => [current, value].filter(Boolean).join("\n\n"))
          }
          setDraft={D}
        />
      )}
    </>
  );
}
