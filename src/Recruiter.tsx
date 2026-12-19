import { suggested as roleDirection, rememberFocus, topicNames } from "./roleFocus";
import { ToolButton, ExperienceLink } from "./ToolEntry";
import { count as usage } from "./usage";
import { Calibration, calibrated, Shortlist } from "./Shortlist";
import { lastWorkspace } from "./lastWorkspace";
import { Opening } from "./Opening";
import { PublicHeader, WorkspaceHelp } from "./PublicUI";
import { RecruitVerification } from "./RecruitVerification";
import {
  webBase,
  warmPublicSearch,
  browserWorkspace,
  emptyRecruiting,
  forgetWorks,
  StaleWorkspace,
  InvalidRecords,
  validRecruiting,
  backupLimit,
  suggestions,
} from "./webRecruit";
import {
  Plus,
  PanelLeft,
  ChevronRight,
  RotateCcw,
  BriefcaseBusiness,
  Search,
  Users,
  CalendarClock,
  Settings,
  Sun,
  Moon,
  Bell,
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { Brand, download, safe, Support, WorkspaceSupport } from "./common";
import {
  type Contact,
  type Role,
  type Lead,
  type Evidence,
  type RecruitingState,
  stages,
  newLead,
  today,
  recruiterExample,
  evidenceTerms,
  matchingEvidence,
  outreach,
  prepareReview,
  readContactsCsv,
  identities,
  due,
} from "./recruiting";
import "./recruiter.css";
import { RecruitResearch } from "./RecruitResearch";
import { RemoteSearch, Channels, ChannelOutreach } from "./RecruitChannels";

const RecruitDemoFeedback = React.lazy(() =>
  import("./Feedback")
    .then(({ RecruitDemoFeedback }) => ({ default: RecruitDemoFeedback }))
    .catch(() => ({ default: ({ t }) => <small>{t("Feedback unavailable", "反馈暂不可用")}</small> })),
);

type T = (en: string, zh: string) => string;
type Save = (s: RecruitingState) => Promise<boolean>;
const sessionKey = "applymentor.recruiting.demo.v1";

function ShareRole({ t }: { t: T }) {
  const [status, setStatus] = useState<"copied" | "manual">();
  const link =
    "https://fangnster.github.io/applymentor/" +
    t("?lang=en", "?lang=zh") + "#/demo-recruit/role/inference";
  return (
    <div className="rec-share">
      <button
        type="button"
        className="plain"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(link);
            setStatus("copied");
          } catch {
            setStatus("manual");
          }
        }}
      >
        {status === "copied"
          ? t("Sample link copied", "已复制示例链接")
          : t("Copy sample link", "复制示例链接")}
      </button>
      {status === "manual" && (
        <label>
          {t("Copy this public link", "请手动复制公开链接")}
          <input readOnly value={link} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </div>
  );
}

// Only localize built-in values. Preserve all authored notes, leads and drafts.
function loadDemo(zh: boolean) {
  const raw = sessionStorage.getItem(sessionKey);
  const sample = recruiterExample(zh);
  if (!raw) return sample;
  const saved: RecruitingState = JSON.parse(raw);
  const other = recruiterExample(!zh);
  const role = saved.roles.find((r) => r.id === "inference");
  if (role) {
    if (role.title === other.roles[0].title) role.title = sample.roles[0].title;
    if (role.task === other.roles[0].task) role.task = sample.roles[0].task;
  }
  const lin = saved.contacts.find((c) => c.id === "lin");
  if (lin) {
    const original = other.contacts[0],
      translated = sample.contacts[0];
    if (lin.name === original.name) lin.name = translated.name;
    if (lin.channel === original.channel) lin.channel = translated.channel;
    for (const item of lin.evidence) {
      if (
        item.source === original.evidence[0].source &&
        item.excerpt === original.evidence[0].excerpt
      ) {
        item.source = translated.evidence[0].source;
        item.excerpt = translated.evidence[0].excerpt;
      }
    }
  }
  return saved;
}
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
function RoleForm({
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
          label={t("Job description or essential skills", "职位描述或核心要求")}
          required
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
      <button className="primary">{t("Create search", "创建寻访岗位")}</button>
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
function Contacts({
  s,
  t,
  save,
  web,
}: {
  web?: boolean;
  s: RecruitingState;
  t: T;
  save: Save;
}) {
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
      evidence: ev.source ? [ev] : [],
    };
    if (await save({ ...s, contacts: [...s.contacts, c] })) {
      form.reset();
      N(t("Contact saved.", "联系人已保存。"));
    }
  };
  return (
    <>
      <h1>{t("Contacts", "联系人")}</h1>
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
          <EvidenceFields t={t} />
          <button className="primary">{t("Save contact", "保存联系人")}</button>
        </form>
      </details>
      <details className="box rec-box">
        <summary>{t("Import contacts CSV", "导入联系人 CSV")}</summary>
        <p>
          {t(
            "UTF-8 headers: name,channel,source,excerpt,date. Only name is required. Use YYYY-MM-DD.",
            "UTF-8 表头：姓名,联系方式,来源,依据,日期。仅姓名列必填，有摘录需填来源。日期格式 YYYY-MM-DD。",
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
                  JSON.stringify([c.name, c.channel, c.evidence]);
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
      {s.contacts
        .filter((c) =>
          [c.name, c.channel, ...c.evidence.map((e) => e.excerpt)]
            .join(" ")
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
        .map((c) => (
          <details className="box rec-box" key={c.id}>
            <summary>{c.name}</summary>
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
function RecruitTrail({ base, t, title, role, back }: {
  base: string; t: (en: string, zh: string) => string; title: string;
  role?: { id: string; title: string }; back?: () => void;
}) {
  return (
    <div className="ws-trail" role="navigation" aria-label={t("Current location", "当前位置")}>
      <a className="plain" href={base + "/roles"}>{t("Recruiter workspace","猎头工作台")}</a>
      <ChevronRight aria-hidden />
      {role && <>
        {back ? <button type="button" className="plain ws-trail-job" title={role.title} onClick={back}>{role.title}</button>
          : <a className="plain ws-trail-job" title={role.title} href={base + "/role/" + role.id}>← {role.title}</a>}
        <ChevronRight aria-hidden />
      </>}
      <strong aria-current="page" title={title}>{title}</strong>
    </div>
  );
}

function assignmentFocus(role: Role) {
  return roleDirection({
    title: role.title,
    summary: [role.task, role.intake].filter(Boolean).join("\n"),
  });
}

function SearchRole({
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
  const found = s.contacts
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
        <div className="web-nav" role="navigation" aria-label={t("Assignment", "当前寻访岗位")}>
          <RecruitTrail {...{base, t, role}} title={tabs.find(([key]) => key === view)![1]}
            back={() => {setView("list"); window.scrollTo(0,0)}} />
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
              {title}{k === "list" && " · " + leads.length}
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
                    location.hash = base;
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
        <RecruitResearch visible={!web || view === "search"} {...{ role, s, t, save, base }} />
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
        {found.map(({ c, hits }) => (
          <article className="box rec-box" key={c.id}>
            <h3>{c.name}</h3>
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
function Outreach({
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
        onClick={(e) => {if ((e.target as Element).closest("button")) confirmSave(false)}}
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
          confirmSave(await save({
            ...s,
            leads: s.leads.map((x) => (x === l ? updated : x)),
          }));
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
        <ToolButton t={t} topic="outreach" focus={assignmentFocus(r)}>{t("Template · First contact", "话术模板 · 第一次联系")}</ToolButton>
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
        {outreachSaved && <small role="status">{t("Outreach saved. No message sent.","联系记录已保存，未发送消息。")}</small>}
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
export function StartWorkspace({
  t,
  zh,
  local,
}: {
  t: T;
  zh: boolean;
  local: boolean;
}) {
  const [checking, C] = useState(local);
  useEffect(() => {
    if (!local) return;
    let active = true;
    const resume = async () => {
      const last = localStorage.getItem("applymentor.mode");
      if (last === "recruit" || last === "app") {
        location.replace(lastWorkspace(false, last === "recruit"));
        return;
      }
      try {
        const resp = await fetch("/api/v1/workspaces");
        if (resp.ok && (await resp.json()).hasApplicant && active) {
          location.replace("#/app");
          return;
        }
      } catch {
        /* Show both choices if storage is offline. */
      }
      if (active) C(false);
    };
    void resume();
    return () => {
      active = false;
    };
  }, [local]);
  return (
    <main className="rec-start">
      <Brand zh={zh} />
      <h1>{t("What brings you here?", "今天想做什么？")}</h1>
      {checking ? (
        <p>{t("Opening workspace…", "正在打开工作台…")}</p>
      ) : (
        <div className="rec-choices">
          <article className="box rec-box">
            <h2>{t("Technical recruiting", "猎头寻访")}</h2>
            <p>
              {t(
                "Check project evidence, draft an introduction and schedule your next conversation.",
                "核对候选人的项目依据，准备开场白，安排下次跟进。",
              )}
            </p>
            <a className="btn primary" href="#/recruit">{t("Find people for a role", "为岗位找人")}</a>
          </article>
          <article className="box rec-box">
            <h2>{t("Job search", "个人求职")}</h2>
            <p>
              {t(
                "Find a role, select relevant projects, tailor a résumé and practise an interview.",
                "从找岗位、挑经历开始，按岗位改简历，再练一轮面试。",
              )}
            </p>
            <a className="btn" href="#/app">{t("Look for work", "找工作")}</a>
            <a className="btn primary" href="#/web-seeker">{t("Online job search", "联网求职")} →</a>
          </article>
        </div>
      )}
    </main>
  );
}
export default function Recruiter({
  t,
  zh,
  demo,
  web = false,
  toggle,
  theme,
  dark,
  hash,
}: {
  t: T;
  zh: boolean;
  demo: boolean;
  web?: boolean;
  toggle: () => void;
  theme: () => void;
  dark: boolean;
  hash: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [hash]);
  const base = web ? webBase : demo ? "#/demo-recruit" : "#/recruit";
  const [, , page = "roles", id, contactId] = hash.split("/");
  const [s, S] = useState<RecruitingState | null>(null),
    [error, E] = useState(""),
    [status, V] = useState(""),
    [busy, B] = useState(false);
  const tag = useRef(""),
    lock = useRef(false);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (demo) {
          S(loadDemo(zh));
          return;
        }
        if (web) {
          const { revision, state } = await browserWorkspace();
          if (active) {
            tag.current = revision;
            S(state);
          }
          return;
        }
        const resp = await fetch("/api/v1/recruiting");
        if (!resp.ok) throw Error();
        const state = await resp.json();
        if (active) {
          tag.current = resp.headers.get("ETag") || "";
          S(state);
        }
      } catch {
        if (active)
          E(
            web
              ? t(
                  "Cannot open browser storage. Check site data permissions and reopen this workspace. Your saved records have not been replaced.",
                  "无法打开浏览器存储，请检查网站数据权限后重新打开工作台。未覆盖原有资料。",
                )
              : t(
                  "Could not open recruiter records. Reload to retry.",
                  "未能打开猎头资料，请刷新重试。",
                ),
          );
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [demo, web, demo && zh]);
  useEffect(() => {
    V("");
  }, [hash]);
  useEffect(() => {
    if (!busy) return;
    const guard = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener("beforeunload", guard);
    return () => removeEventListener("beforeunload", guard);
  }, [busy]);
  const save: Save = async (data) => {
    if (lock.current) return false;
    lock.current = true;
    B(true);
    E("");
    V("");
    try {
      if (demo) sessionStorage.setItem(sessionKey, JSON.stringify(data));
      else if (web) {
        const result = await browserWorkspace({
          revision: tag.current,
          state: data,
        });
        if (!data.roles.length || data.roles.length < (s?.roles.length || 0)) rememberFocus("recruiter", null);
        tag.current = result.revision;
      } else {
        const resp = await fetch("/api/v1/recruiting", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "If-Match": tag.current,
          },
          body: JSON.stringify(data),
        });
        if (resp.status === 409) {
          E(
            t(
              "Another tab changed these records. Copy your edits, then reload.",
              "另一个标签页已更新资料。请先复制当前编辑，再刷新。",
            ),
          );
          return false;
        }
        if (!resp.ok) throw Error();
        tag.current = resp.headers.get("ETag") || "";
      }
      S(data);
      V(
        demo
          ? t("Saved in demo tab", "已保存在演示标签页")
          : web
            ? t("Saved in this browser", "已保存到此浏览器")
            : t("Saved locally", "已保存在本机"),
      );
      return true;
    } catch (err) {
      E(
        err instanceof StaleWorkspace
          ? t(
              "Another tab changed this workspace. Copy your edits and reload.",
              "其他标签页已更新，请复制当前编辑后刷新。",
            )
          : err instanceof InvalidRecords
            ? t(
                "Check required fields, length, dates and consent.",
                "请检查必填内容、长度、日期和披露授权。",
              )
            : web
              ? t(
                  "Could not save. Check site storage permissions and available space. Export your saved data before leaving.",
                  "未保存。请检查浏览器存储权限和空间，离开前请导出已有资料。",
                )
              : t(
                  "Save failed. Check the fields and try again.",
                  "保存失败，请核对字段后重试。",
                ),
      );
      return false;
    } finally {
      lock.current = false;
      B(false);
    }
  };
  const role = s?.roles.find((r) => r.id === id),
    contact = s?.contacts.find((c) => c.id === contactId),
    lead = s?.leads.find((l) => l.role === id && l.contact === contactId);
  const activeFocus = role && assignmentFocus(role);
  React.useLayoutEffect(() => {
    if (web && activeFocus && (page === "role" || page === "lead")) rememberFocus("recruiter", activeFocus);
  }, [web, id, activeFocus, page]);
  const follow =
    s?.leads
      .filter((l) => l.stage !== "closed" && l.stage !== "placed" && l.next)
      .sort((a, b) => a.next!.localeCompare(b.next!)) || [];
  useEffect(() => {
    function keySearch(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        location.hash = base + "/sourcing";
      }
    }
    window.addEventListener("keydown", keySearch);
    return () => window.removeEventListener("keydown", keySearch);
  }, [base]);
  const rolesName = t("Search assignments", "寻访岗位"),
    people = t("Contacts", "联系人"),
    tasks = t("Follow-ups", "待跟进");
  const nav = (slug: string, label: string, Icon: typeof Search) => (
    <a
      className={web ? "am-tab" : "btn rail-destination"}
      aria-current={
        page === slug ||
        (slug === "roles" && ["role", "lead", "new"].includes(page))
          ? "page"
          : undefined
      }
      href={base + "/" + slug}
    >
      <Icon aria-hidden="true" />
      {label}
    </a>
  );
  if (web && !s && !error) return <Opening zh={zh} hiring />;
  return (
    <div
      className={web ? "shell recruit am-surface am-recruit" : "shell recruit"}
    >
      {web ? (
        <PublicHeader
          {...{ zh, t, toggle }}
          section="recruit"
          standalone={location.protocol === "file:"}
        >
          {nav("roles", rolesName, BriefcaseBusiness)}
          {nav("sourcing", t("External search", "外部寻访"), Search)}
          {nav("contacts", people, Users)}
          {nav("follow", tasks, CalendarClock)}
          {nav("backup", t("Data & backup", "数据与备份"), Settings)}
        </PublicHeader>
      ) : (
        <aside
          className={"rail" + (menuOpen ? " shown" : "")}
          aria-label={t("Recruiter navigation", "猎头导航")}
        >
          <Brand zh={zh} />
          <div className="rail-navigation">
            <a className="community-link" href={lastWorkspace(demo, false)}>
              {t("Switch to job seeker", "切换到求职工作台")}{" "}
              <span aria-hidden="true">→</span>
            </a>
          {nav("roles", rolesName, BriefcaseBusiness)}
          {nav("sourcing", t("External search", "外部寻访"), Search)}
          {nav("contacts", people, Users)}
          {nav("follow", tasks, CalendarClock)}
        </div>
        <WorkspaceSupport t={t} />
        {nav("channels", t("Channels", "渠道连接"), Settings)}
      </aside>)}
      <div className="body">
        {!web && <header className="bar">
          <button
            className="mobile"
            aria-expanded={menuOpen}
            aria-label={t("Menu", "菜单")}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <PanelLeft />
          </button>
          {demo ? (
            <>
              <strong className="demo">
                {t("Demo · fictional data", "演示 · 虚构数据")}
              </strong>
              <button
                aria-label={t("Reset demo", "重置演示")}
                title={t("Reset demo", "重置演示")}
                onClick={() => {
                  if (
                    confirm(
                      t(
                        "Reset the fictional recruiter demo in this tab?",
                        "重置本标签页里的虚构猎头案例？",
                      ),
                    )
                  ) {
                    void save(recruiterExample(zh)).then((ok) => {
                      if (ok) location.hash = base;
                    });
                  }
                }}
              >
                <RotateCcw />
              </button>
              <a href="#/install">{t("Install", "安装")} ↗</a>
            </>
          ) : (
            <strong>{t("Recruiter workspace", "猎头工作台")}</strong>
          )}
          {!web && (
            <small className="save-status" role="status">
              {busy ? t("Saving…", "保存中…") : status}
            </small>
          )}
          <div className="grow" />
          <Support t={t} mobile />
          <button
            aria-label={t("Search", "搜索")}
            onClick={() => (location.hash = base + "/sourcing")}
          >
            <Search />
            <span className="wide">
              {t("Search for people", "搜索人选")}　⌘ K
            </span>
          </button>
          <button onClick={toggle} aria-label={zh ? "EN" : "中文"}>
            {zh ? "EN" : "中"}
          </button>
          <button aria-label={t("Theme", "切换主题")} onClick={theme}>
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            className="plain"
            aria-label={t("Follow-up tasks", "跟进待办")}
            onClick={() => (location.hash = base + "/follow")}
          >
            <Bell />
          </button>
          <button
            className="avatar"
            aria-label={t("Open contacts", "查看联系人")}
            onClick={() => (location.hash = base + "/contacts")}
          >
            <Users />
          </button>
        </header>}
        <main className="work rec-layout">
          {web && (
            <WorkspaceHelp t={t} zh={zh} hiring status={busy ? t("Saving…", "保存中…") : status || t("Records stay in this browser · Back up regularly","仅此浏览器保存 · 请定期备份")}>
              <ol>
                <li>{t("Create a search assignment with the role title and requirements. Use an alias for the client.","在「寻访岗位」新建岗位，填写名称和要求。客户可用代号。")}</li>
                <li>{t("Search with public keywords. Open a paper or merged GitHub pull request, select an author and note what you still need to verify.","只用公开关键词检索。查看论文或 GitHub 已合并的 PR，选署名人，写下待核实的问题。")}</li>
                <li>{t("Add the person to your shortlist. Edit the draft and save a date in Follow-ups. Nothing is sent automatically.","确认人选并加入名单，修改联系话术，保存跟进日期。在「待跟进」查看，系统不会自动发消息。")}</li>
              </ol>
              <small>{t("Export a backup in Data & backup before switching browsers or devices.","换设备或浏览器前，请在「数据与备份」导出备份。")}</small>
            </WorkspaceHelp>
          )}
          {s && !(page === "role" && role && web) && (
            <RecruitTrail {...{base, t}} role={page === "lead" ? role : undefined}
              title={page === "new" ? t("New assignment","新建岗位")
                : page === "contacts" ? people
                : page === "follow" ? tasks
                : page === "sourcing" ? t("External search","外部寻访")
                : page === "channels" ? t("Channels","渠道")
                : page === "backup" ? t("Data & backup","数据与备份")
                : page === "lead" && contact ? t("Review & follow up · ","核实与跟进 · ") + contact.name
                : page === "role" && role ? role.title : rolesName} />
          )}
          {demo && (
            <div className="rec-banner rec-demo">
              <a href={webBase}>{t("Use my own role", "用真实岗位找人")} →</a>
              <span>
                {t(
                  "Fictional demo · use sample details only.",
                  "虚构演示 · 请仅填写虚构资料。",
                )}
              </span>
              <ShareRole key={String(zh)} t={t} />
              <React.Suspense fallback={null}><RecruitDemoFeedback t={t} /></React.Suspense>
            </div>
          )}
          {error && (
            <p
              role="alert"
              className="warning"
              ref={(el) => el?.scrollIntoView({ block: "nearest" })}
            >
              {error}
            </p>
          )}
          {!s ? null : (
            <fieldset
              disabled={busy}
              key={page + "/" + (id || "") + "/" + (contactId || "")}
            >
              {web && page === "sourcing" ? (
                <>
                  <h1>{t("Choose a role to search", "选择岗位开始寻访")}</h1>
                  <p>
                    {t(
                      "Search papers or merged pull requests and save only the people you verify.",
                      "查论文或已合并的代码贡献，核对后再加入名单。",
                    )}
                  </p>
                  {s.roles.map((r) => (
                    <a
                      key={r.id}
                      className="rec-row"
                      href={base + "/role/" + r.id + "/find"}
                    >
                      {r.title} · {r.client} →
                    </a>
                  ))}
                  <a className="btn primary" href={base + "/new"}>
                    {t("New search assignment", "新建寻访岗位")}
                  </a>
                </>
              ) : page === "sourcing" ? (
                <RemoteSearch {...{ s, t, save, base, zh }} />
              ) : page === "channels" && !web ? (
                <Channels {...{ t, demo }} />
              ) : page === "contacts" ? (
                <>
                  {role && (
                    <a href={base + "/role/" + role.id}>
                      ← {t("Return to role", "返回岗位")} · {role.title}
                    </a>
                  )}
                  <a href={base + "/sourcing"}>
                    {t("Find new people online", "去外部渠道找新人")} →
                  </a>
                  <Contacts {...{ s, t, save, web }} />
                </>
              ) : page === "new" ? (
                <>
                  <h1>{t("New search assignment", "新建寻访岗位")}</h1>
                  {web && (
                    <p>
                      {t(
                        "Paste a real brief. Use an alias and omit confidential details. You choose which search terms to send later.",
                        "粘贴真实 JD，建议使用代号并去掉保密信息。下一步由你选择公开检索词。",
                      )}
                    </p>
                  )}
                  <RoleForm
                    web={web}
                    t={t}
                    create={async (r) => {
                      if (await save({ ...s, roles: [...s.roles, r] }))
                        location.hash = base + "/role/" + r.id;
                    }}
                  />
                </>
              ) : page === "role" && role ? (
                <SearchRole key={role.id} {...{ role, s, t, save, base, zh }} />
              ) : page === "lead" && role && contact && lead ? (
                <>
                  <Outreach
                    base={base}
                    demo={demo}
                    {...{ s, t, zh, save }}
                    r={role}
                    c={contact}
                    l={lead}
                  />
                </>
              ) : page === "follow" ? (
                <>
                  <h1>{tasks}</h1>
                  {!follow.length && (
                    <p>
                      {t(
                        "Save a next follow-up date in an outreach record to see it here.",
                        "在联系记录里保存下次跟进日期，即会显示在这里。",
                      )}
                    </p>
                  )}
                  {follow.map((l) => (
                    <a
                      className="rec-row"
                      key={l.role + l.contact}
                      href={base + "/lead/" + l.role + "/" + l.contact}
                    >
                      <strong>
                        {s.contacts.find((c) => c.id === l.contact)?.name}
                      </strong>
                      <span>
                        {s.roles.find((r) => r.id === l.role)?.title} · {l.next}
                        {l.next! <= today() ? t(" · Due", " · 待处理") : ""}
                      </span>
                    </a>
                  ))}
                </>
              ) : (
                <>
                  {web && page === "backup" ? (
                    <>
                      <a href={base}>← {rolesName}</a>
                      <h1>{t("Data & backup", "数据与备份")}</h1>
                      <p>
                        {t(
                          "This browser profile stores records without a password. No cloud sync. Clearing site data or closing a private window can erase them. Use a trusted device and protect your exported file.",
                          "资料未单独加密，只保存在这个浏览器的当前用户下，不做云同步。清除网站数据或关闭隐私窗口可能丢失资料。请使用可信设备，妥善保管导出的文件。",
                        )}
                      </p>
                      <p>
                        {rolesName} · {s.roles.length}　{people} ·{" "}
                        {s.contacts.length}　{tasks} · {follow.length}
                      </p>
                    </>
                  ) : (
                    <>
                      <h1>{rolesName}</h1>
                      <div className={web ? "am-new-role" : undefined}>
                      {web ? (
                        <p>
                          {t(
                            "Create an assignment, then search papers and code contributions for potential candidates.",
                            "新建岗位，从论文和代码贡献中找人。",
                          )}
                        </p>
                      ) : (
                        <p>
                          {t(
                            "Start with the problem your client needs someone to solve.",
                            "从客户需要这个人解决的问题开始。",
                          )}
                        </p>
                      )}
                      <a className="btn primary" href={base + "/new"}>
                        {web && <Plus/>}{t("New search assignment", "新建寻访岗位")}
                      </a>
                      </div>
                      {s.roles.map((r) => (
                        <a
                          className="rec-row"
                          href={base + "/role/" + r.id}
                          key={r.id}
                        >
                          <strong>{r.title}</strong>
                          {s.leads.some((l) => l.role === r.id && due(l)) && (
                            <b>
                              {t("Due today or overdue", "今日及逾期")} ·{" "}
                              {
                                s.leads.filter((l) => l.role === r.id && due(l))
                                  .length
                              }
                            </b>
                          )}
                          <span>
                            {r.client} ·{" "}
                            {web
                              ? t("Shortlisted", "已入选") +
                                " " +
                                s.leads.filter((l) => l.role === r.id).length
                              : r.task}{" "}
                            →
                          </span>
                        </a>
                      ))}
                      {web && !s.roles.length && (
                        <div className="web-steps">
                          <article>
                            <b>01</b>
                            <h3>{t("Describe the role", "粘贴岗位")}</h3>
                            <p>
                              {t(
                                "Use a client alias. Select only public keywords to search.",
                                "客户可用代号，只搜公开关键词。",
                              )}
                            </p>
                          </article>
                          <article>
                            <b>02</b>
                            <h3>{t("Check the source", "核对成果")}</h3>
                            <p>
                              {t(
                                "Check authorship and add evidence to your shortlist.",
                                "核对论文署名和代码贡献。",
                              )}
                            </p>
                          </article>
                          <article>
                            <b>03</b>
                            <h3>{t("Plan the conversation", "安排跟进")}</h3>
                            <p>
                              {t(
                                "Review the draft and set a date. Nothing is sent for you.",
                                "起草话术，定好日期，不自动发送。",
                              )}
                            </p>
                          </article>
                        </div>
                      )}
                    </>
                  )}
                  {!demo && (!web || page === "backup") && (
                    <details open={web || undefined} className="box rec-box">
                      <summary>{t("Recruiter backup", "猎头资料备份")}</summary>
                      <button
                        onClick={() =>
                          download(
                            "applymentor-recruiting.json",
                            JSON.stringify(
                              { workspace: "recruiting", version: 1, state: s },
                              null,
                              web ? 0 : 2,
                            ),
                          )
                        }
                      >
                        {t("Export recruiter data", "导出猎头资料")}
                      </button>
                      <label>
                        {t("Restore recruiter backup", "恢复猎头备份")}
                        <input
                          type="file"
                          accept=".json"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (!file) return;
                            try {
                              if (file.size > backupLimit) throw Error();
                              const b = JSON.parse(await file.text());
                              if (
                                b.workspace !== "recruiting" ||
                                b.version !== 1 ||
                                !validRecruiting(b.state)
                              )
                                throw Error();
                              if (
                                confirm(
                                  t(
                                    "Replace recruiter records with this backup?",
                                    "用这份备份替换当前猎头资料？",
                                  ),
                                )
                              ) {
                                if (await save(b.state)) forgetWorks();
                              }
                            } catch {
                              E(
                                t(
                                  "Invalid recruiter backup.",
                                  "无效的猎头备份。",
                                ),
                              );
                            }
                          }}
                        />
                      </label>
                    </details>
                  )}
                  {web && page === "backup" && (
                    <div className="box rec-box">
                      <h3>{t("Clear this workspace", "清空网页版资料")}</h3>
                      <p>
                        {t(
                          "Export a backup first. Desktop and demo records are separate.",
                          "建议先导出备份。不会影响桌面版或虚构演示。",
                        )}
                      </p>
                      <button
                        disabled={!s.contacts.length && !s.roles.length}
                        onClick={async () => {
                          if (
                            confirm(
                              t(
                                "Permanently erase all roles, contacts and follow-ups in this browser workspace?",
                                "确认永久删除此网页版的全部岗位、联系人和跟进记录？",
                              ),
                            ) &&
                            (await save(emptyRecruiting()))
                          ) {
                            forgetWorks();
                            location.hash = base;
                          }
                        }}
                      >
                        {t("Delete browser records", "删除网页版本地资料")}
                      </button>
                    </div>
                  )}
                </>
              )}
            </fieldset>
          )}
        </main>
      </div>
    </div>
  );
}
