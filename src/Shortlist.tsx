import { LocationFilter, useLocationFilter } from "./LocationFilter";
import React, { useState } from "react";
import {
  type Role,
  type RecruitingState,
  type Lead,
  type Contact,
  baselineKeys,
  profileKey,
  origin,
  identities,
  criteria,
  coverage,
  due,
  today,
} from "./recruiting";
import { suggestions } from "./webRecruit";
import type { Translate as T } from "./verification";

export function Calibration({ role, t }: { role?: Role; t: T }) {
  const [text, change] = useState(role?.baseline || "");
  const ids = baselineKeys(text);
  const skipped = text
    .split(/\r?\n/)
    .filter((v) => v.trim() && !profileKey(v)).length;
  return (
    <details className="am-calibrate">
      <summary>
        {t("Screening terms & existing profiles", "核对重点与原名单")} ·{" "}
        {ids.size}
      </summary>
      <label>
        {t("Terms to check, separated by commas", "重点核对词，逗号分隔")}
        <input
          name="criteria"
          maxLength={480}
          defaultValue={role?.criteria || ""}
          placeholder="vLLM, ROCm, KV cache"
        />
      </label>
      <small>
        {t(
          "Up to 8 terms. Leave blank for role suggestions. Term mentions are not a skills assessment.",
          "最多 8 项，留空按岗位提取。仅查原文提及，不代表具备技能。",
        )}
      </small>
      <label>
        {t(
          "Existing shortlist · one GitHub or LinkedIn profile URL per line",
          "原名单 · 每行一个 GitHub 或 LinkedIn 个人主页",
        )}
        <textarea
          name="baseline"
          value={text}
          onChange={(e) => change(e.currentTarget.value)}
          maxLength={12000}
          placeholder="https://github.com/example"
        />
      </label>
      <small>
        {ids.size}{" "}
        {t(
          "unique profiles · local only, included in backup. No names or email addresses.",
          "个可比对的主页 · 仅本地使用，随备份导出。不要填写姓名或邮箱。",
        )}
      </small>
      {!!skipped && (
        <p role="alert">
          {t("Unrecognized lines excluded on save", "保存时忽略无法识别的行")} ·{" "}
          {skipped}
        </p>
      )}
    </details>
  );
}
export function calibrated(f: FormData) {
  return {
    baseline: [...baselineKeys(String(f.get("baseline") || ""))].join("\n"),
    criteria: String(f.get("criteria") || "").trim(),
  };
}

export function Shortlist({
  s,
  role,
  base,
  t,
  stageName,
}: {
  s: RecruitingState;
  role: Role;
  base: string;
  t: T;
  stageName: (stage: Lead["stage"], t: T) => string;
}) {
  const [filter, setFilter] = useState("all"),
    [query, setQuery] = useState(""),
    [picked, choose] = useState<string[]>([]);
  const baseline = baselineKeys(role.baseline),
    focus = criteria(role, suggestions(role));
  const people = new Map(s.contacts.map((c) => [c.id, c]));
  const other = new Set(
    s.leads.filter((l) => l.role !== role.id).map((l) => l.contact),
  );
  const day = today();
  const rows = s.leads
    .filter((l) => l.role === role.id)
    .map((l) => {
      const c = people.get(l.contact)!;
      const match = origin(identities(c), baseline);
      const reviews = l.reviews || [];
      const status = reviews.some((v) => v.outcome === "conflict")
        ? "conflict"
        : reviews.some((v) => v.outcome === "clarify")
          ? "clarify"
          : reviews.some((v) => v.outcome === "supported")
            ? "supported"
            : "pending";
      const active = l.stage !== "closed" && l.stage !== "placed";
      return {
        l,
        c,
        match,
        status,
        active,
        late: due(l, day),
        other: other.has(c.id),
      };
    });
  const label = {
    none: "",
    known: t("On original list", "原名单已有"),
    unlisted: t("Profile not listed", "原名单未见该账号"),
    unknown: t("Check identity", "身份待对照"),
  };
  const review = {
    conflict: t("Conflicting evidence", "依据有冲突"),
    clarify: t("Needs clarification", "需要追问"),
    supported: t("Has supporting review", "有支持记录"),
    pending: t("Not verified", "待核验"),
  };
  const filters: [string, string, (r: (typeof rows)[number]) => boolean][] = [
    ["all", t("All", "全部"), () => true],
    ["late", t("Due", "到期"), (r) => r.late],
    ["unscheduled", t("No date", "未排期"), (r) => r.active && !r.l.next],
    [
      "review",
      t("Check evidence", "待查证"),
      (r) => r.active && r.status !== "supported",
    ],
    ["other", t("Other roles", "跨岗位"), (r) => r.other],
  ];
  if (baseline.size)
    filters.push(
      [
        "unlisted",
        t("Unlisted profiles", "原名单外账号"),
        (r) => r.match === "unlisted",
      ],
      ["known", t("On list", "已在原名单"), (r) => r.match === "known"],
    );
  const comparison = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (picked.length >= 2)
      comparison.current?.scrollIntoView({ block: "start" });
  }, [picked.length]);
  const selected = rows.filter((r) => picked.includes(r.c.id));
  const geo = useLocationFilter();
  const visible = rows
    .filter((r) => geo.matches(r.c.location))
    .filter(filters.find((a) => a[0] === filter)?.[2] || filters[0][2])
    .filter((r) =>
      [
        r.c.name,
        r.c.channel,
        stageName(r.l.stage, t),
        ...r.c.evidence.map((e) => e.excerpt),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(b.late) - Number(a.late) ||
        (a.l.next || "9999").localeCompare(b.l.next || "9999"),
    );
  const [limit, more] = useState(30);
  const path = (c: Contact) => base + "/lead/" + role.id + "/" + c.id;
  const detail = (r: (typeof rows)[number], expanded = false) => {
    const { c, l, match, status } = r;
    const { hits, missing } = coverage(c, focus);
    const question =
      status === "conflict"
        ? t(
            "Resolve the conflicting sources before outreach.",
            "先回查冲突的来源，再决定是否联系。",
          )
        : missing.length
          ? t(
              "Ask for an example involving ",
              "请对方举例说明实际用过的技术和个人分工 · ",
            ) + missing[0]
          : t(
              "What did you own, what was the baseline and what changed?",
              "本人负责哪部分？基线和改进结果分别是什么？",
            );
    return (
      <article key={c.id}>
        <div className="am-line">
          <a href={path(c)} aria-label={c.name + " " + stageName(l.stage, t)}>
            <strong>{c.name}</strong>
            {c.location && <small> · {c.location}</small>}
          </a>
          <small>
            {stageName(l.stage, t)}
            {r.active && l.next ? " · " + l.next : ""}
          </small>
        </div>
        <div className="am-flags">
          {r.late && <b>{t("Due", "跟进到期")}</b>}
          {label[match] && <span>{label[match]}</span>}
          {r.other && (
            <b>
              {t("Other role · check prior outreach", "跨岗位 · 先查联系记录")}
            </b>
          )}
          <span className={status === "conflict" ? "warning" : ""}>
            {review[status]}
          </span>
        </div>
        {focus.length > 0 && (
          <p>
            {t("Mentions", "原文提及")}　{hits.join(" · ") || "—"}
            {missing.length > 0 && (
              <>
                <br />
                {t("Check", "待核对")}　{missing.join(" · ")}
              </>
            )}
          </p>
        )}
        {expanded ? (
          <>
            <p>{question}</p>
            {c.evidence.slice(0, 3).map((e, index) => (
              <p key={index}>
                {/^https:\/\//i.test(e.source) ? (
                  <a href={e.source} target="_blank" rel="noreferrer">
                    {t("Source", "来源")} {index + 1} ↗
                  </a>
                ) : (
                  t("Recorded source", "已记录来源")
                )}{" "}
                · {e.excerpt.split("\n")[0].slice(0, 130)}
              </p>
            ))}
            {!c.evidence.length && <p>{t("No evidence yet", "暂无依据")}</p>}
          </>
        ) : null}
        <div className="am-line">
          {expanded ? (
            <button
              type="button"
              onClick={() => choose(picked.filter((x) => x !== c.id))}
            >
              {t("Remove from comparison", "移出对比")}
            </button>
          ) : (
            <label>
              <input
                type="checkbox"
                checked={picked.includes(c.id)}
                disabled={picked.length >= 3 && !picked.includes(c.id)}
                onChange={(e) =>
                  choose(
                    e.currentTarget.checked
                      ? [...picked, c.id]
                      : picked.filter((x) => x !== c.id),
                  )
                }
                aria-label={t("Compare ", "对比 ") + c.name}
              />
              {t("Compare", "对比")}
            </label>
          )}
          <a href={path(c)}>{t("Review & follow up", "核实与跟进")} →</a>
        </div>
      </article>
    );
  };
  return (
    <section className="am-list">
      <div className="am-line">
        <h2>{t("Shortlist review", "名单复核")}</h2>
        <input
          type="search"
          aria-label={t("Search shortlist", "搜索岗位名单")}
          value={query}
          onChange={(e) => {
            setQuery(e.currentTarget.value);
            more(30);
          }}
          placeholder={t("Name, stage or evidence", "姓名、状态或依据")}
        />
      </div>
      <LocationFilter t={t} local {...geo.props} />
      <div className="am-filters">
        {filters.map(([k, title, test]) => (
          <button
            key={k}
            type="button"
            aria-pressed={filter === k}
            onClick={() => {
              setFilter(k);
              more(30);
            }}
          >
            {title} · {rows.filter(test).length}
          </button>
        ))}
      </div>
      <p>
        {baseline.size
          ? t(
              "Profile links only. A missing link does not establish a new person.",
              "仅比对同平台主页。未见该账号不代表一定是新人。",
            )
          : t(
              "Add existing profiles in the brief to check for overlap.",
              "在岗位要求中录入原名单主页，即可核对重复账号。",
            )}{" "}
        {t(
          "Select up to three to compare evidence.",
          "勾选 2–3 人并排对照依据。",
        )}
      </p>
      {!!selected.length && (
        <div className="am-line" ref={comparison}>
          <strong>
            {t("Selected", "已选")} {selected.length} / 3
          </strong>
          <button type="button" onClick={() => choose([])}>
            {t("Clear selection", "清空选择")}
          </button>
        </div>
      )}
      {selected.length >= 2 && (
        <div className="am-compare">{selected.map((r) => detail(r, true))}</div>
      )}
      {visible
        .slice(0, limit)
        .filter((r) => selected.length < 2 || !picked.includes(r.c.id))
        .map((r) => detail(r))}
      {!visible.length && (
        <p>
          {t("No matches", "没有符合条件的人选")}{" "}
          <button
            type="button"
            onClick={() => {
              setFilter("all");
              setQuery("");
            }}
          >
            {t("Reset", "重置筛选")}
          </button>
        </p>
      )}
      {visible.length > limit && (
        <button type="button" onClick={() => more(limit + 30)}>
          {t("Show more", "显示更多")}
        </button>
      )}
    </section>
  );
}
