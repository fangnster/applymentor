import { useState } from "react";
import {
  today,
  type Contact,
  type Role,
  type Lead,
  type RecruitingState,
} from "./recruiting";
import {
  handles,
  pull,
  inspectPull,
  inspectCommit,
  related,
  interview,
  fileKind,
  type Review,
  type Translate,
  type Inspection,
  type Related,
} from "./verification";

type Props = {
  role: Role;
  contact: Contact;
  lead: Lead;
  s: RecruitingState;
  t: Translate;
  save: (s: RecruitingState) => Promise<boolean>;
};
function label(source: string) {
  return pull(source)?.label || source;
}
function initial(source: string, contact: Contact, lead: Lead): Review {
  const saved = lead.reviews?.find((v) => v.source === source);
  if (saved) return saved;
  const evidence = contact.evidence.find((e) => e.source === source);
  return {
    source,
    title: (
      evidence?.excerpt
        .split("\n")[0]
        .replace(
          /^(?:Co-author|论文署名|PR author|PR 提交人) · [^·]+ · /,
          "",
        ) || label(source)
    ).slice(0, 320),
    login: "",
    account: "",
    files: "",
    sha: "",
    signals: "",
    checked: "",
    notes: "",
    outcome: "pending",
  };
}
export function RecruitVerification({
  role,
  contact,
  lead,
  t,
  s,
  save,
}: Props) {
  const reviews = lead.reviews || [];
  const sources = [
    ...new Set([
      ...contact.evidence.map((e) => e.source),
      ...reviews.map((v) => v.source),
    ]),
  ];
  const [draftCard, setCard] = useState(() =>
    initial(sources.find((s) => pull(s)) || sources[0] || "", contact, lead),
  );
  const card =
    draftCard.source || !sources.length
      ? draftCard
      : initial(sources[0], contact, lead);
  const [pr, setPr] = useState<Inspection>();
  const [others, setOthers] = useState<Related[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [custom, setCustom] = useState("");
  const [sha, setSha] = useState("");
  const [filter, setFilter] = useState("");
  const [baseRepo, setBaseRepo] = useState("");
  const [anchor, setAnchor] = useState<{ account: string; login: string }>();
  const ids = handles(contact);
  const known = anchor || reviews.find((v) => v.account);
  const source = pull(card.source);
  const lookup = pr || (source && card.account ? card : undefined);
  const handle = known?.login || ids[0];
  const statuses = {
    pending: t("Not interviewed", "尚未面试"),
    clarify: t("Needs evidence", "需要补证"),
    supported: t("Answer supported", "回答有依据"),
    conflict: t("Discrepancy to check", "存在疑点"),
  };
  const checks = reviews.filter(
    (v) => v.account && v.account === (known?.account || card.account) && v.sha,
  );
  const repoCount = new Set(
    checks.map((v) => pull(v.source)!.repo.toLowerCase()),
  ).size;
  function change(v: Partial<Review>) {
    setCard({ ...card, ...v });
    setDirty(true);
    setSaved(false);
  }
  function selectSource(url: string) {
    if (
      dirty &&
      !confirm(
        t("Discard unsaved verification edits?", "放弃尚未保存的核验修改？"),
      )
    )
      return false;
    setCard(initial(url, contact, lead));
    setPr(undefined);
    setSha("");
    setDirty(false);
    setSaved(false);
    setError("");
    return true;
  }
  async function run(fn: () => Promise<void>) {
    setError("");
    setBusy(true);
    setSaved(false);
    try {
      await fn();
    } catch (e) {
      const reason = e instanceof Error ? e.message : "";
      setError(
        reason.startsWith("quota:")
          ? t(
              "GitHub quota used up. Try again after ",
              "GitHub 查询额度已用完，预计恢复时间为 ",
            ) + reason.slice(6)
          : reason === "identity"
            ? t(
                "Account mismatch. No evidence attached.",
                "账号与已有记录不一致，未关联。",
              )
            : reason === "source"
              ? t(
                  "Use a public, merged GitHub PR with a personal account.",
                  "请核对公开 GitHub PR 链接、合并状态及个人账号。",
                )
              : ["403", "429"].includes(reason)
                ? t(
                    "GitHub access or rate limit. Try later or review the source manually.",
                    "GitHub 访问受限或已达限额。请稍后再试，或手动核对原始记录。",
                  )
                : t(
                    "Could not check GitHub. Retry or open the source manually.",
                    "暂时无法核对 GitHub，请重试或手动查看原始记录。",
                  ),
      );
    } finally {
      setBusy(false);
    }
  }
  async function check(url: string) {
    if (
      ids.length > 1 ||
      (known && ids.length && known.login.toLowerCase() !== ids[0])
    )
      throw Error("identity");
    const result = await inspectPull(
      url,
      ids[0] || known?.login || "",
      known?.account || "",
    );
    if (url !== card.source && !selectSource(url)) return;
    setAnchor({ login: result.login, account: result.account });
    setPr(result);
    const choice =
      result.choices.find((v) => v.sha === initial(url, contact, lead).sha) ||
      result.choices[0];
    setSha(choice?.sha || "");
    if (choice) await loadCommit(result, choice.sha);
    else if (!initial(url, contact, lead).sha)
      change({
        ...initial(url, contact, lead),
        title: result.title,
        ...(card.source === url
          ? { notes: card.notes, outcome: card.outcome }
          : {}),
      });
  }
  async function loadCommit(item: Inspection, id: string) {
    const commit = await inspectCommit(item, id);
    setCard((old) => ({
      ...(old.source === item.source
        ? old
        : initial(item.source, contact, lead)),
      ...commit,
      source: item.source,
      title: item.title,
      login: item.login,
      account: item.account,
      checked: today(),
    }));
    setDirty(true);
    setSaved(false);
  }
  const files = card.files ? card.files.split("\n") : [];
  const count = (kind: string) =>
    files.filter((f) => fileKind(f) === kind).length;
  const commitLink =
    source && card.sha
      ? "https://github.com/" + source.repo + "/commit/" + card.sha
      : "";
  const questions = interview(role, card.title, card.files, t);
  const filtered = (others || []).filter((row) =>
    (row.title + " " + label(row.source))
      .toLowerCase()
      .includes(filter.trim().toLowerCase()),
  );
  const outside = filtered.filter(
    (row) => pull(row.source)!.repo.toLowerCase() !== baseRepo,
  );
  const inside = filtered.filter((row) => !outside.includes(row));
  const signals = card.signals.split(" ");
  function renderRows(list: Related[]) {
    return list.map((row) => (
      <div className="verify-item" key={row.source}>
        <span>
          <a href={row.source} target="_blank" rel="noreferrer">
            {label(row.source)} ↗
          </a>{" "}
          · {row.date}
          <br />
          {row.title}
        </span>
        <button
          type="button"
          aria-label={t("Inspect ", "核对 ") + label(row.source)}
          disabled={row.source === card.source}
          onClick={() => void run(() => check(row.source))}
        >
          {t("Inspect", "核对")} #{pull(row.source)!.number}
        </button>
      </div>
    ));
  }
  return (
    <details className="box rec-box verify-panel">
      <summary>
        {t(
          "Cross-project, contribution & interview checks",
          "跨项目验证 · 个人贡献验证 · 技术面试验证",
        )}{" "}
        {reviews.length > 0 && (
          <small>
            {" "}
            · {reviews.length} {t("saved", "条已保存")}
          </small>
        )}
      </summary>
      <fieldset disabled={busy}>
        <p className="rec-status">
          {t(
            "Only on request, GitHub receives the public account, repo and PR or commit reference. No AI key, messages or résumé uploads.",
            "点击查询才向 GitHub 发送公开账号、仓库、PR 或提交编号。无需 AI 密钥，不发送消息或上传简历。",
          )}
        </p>
        {(sources.length > 0 || card.source) && (
          <label>
            {t("Source to verify", "选择核验依据")}
            <select
              value={card.source}
              onChange={(e) => selectSource(e.target.value)}
            >
              {[...new Set([...sources, card.source])].map((u) => (
                <option value={u} key={u}>
                  {label(u)}
                  {reviews.some((v) => v.source === u) ? " ✓" : ""}
                </option>
              ))}
            </select>
          </label>
        )}
        {source && (
          <div className="actions">
            <button
              type="button"
              className="primary"
              onClick={() => void run(() => check(card.source))}
            >
              {t("Check public contributions", "核对公开贡献")}
            </button>
            <a
              href={card.source.replace(/\/$/, "") + "/commits"}
              target="_blank"
              rel="noreferrer"
            >
              {t("Original commits", "原始提交")} ↗
            </a>
          </div>
        )}
        <details open={!source && !card.account}>
          <summary>
            {t("Check a public PR link", "输入公开 PR 链接核对")}
          </summary>
          <label>
            {t(
              "Confirm this account belongs to the person before saving.",
              "保存前请确认账号属于此人。",
            )}
            <input
              placeholder="https://github.com/owner/repo/pull/123"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
            />
          </label>
          <button
            type="button"
            disabled={!pull(custom.trim())}
            onClick={() =>
              void run(() => check(custom.trim().replace(/\/$/, "")))
            }
          >
            {t("Check this link", "核对这个链接")}
          </button>
        </details>
        {error && <p role="alert">{error}</p>}
        {error && handle && (
          <a
            target="_blank"
            rel="noreferrer"
            href={
              "https://github.com/search?type=pullrequests&q=" +
              encodeURIComponent("is:pr is:merged is:public author:" + handle)
            }
          >
            {t("Review this account on GitHub", "去 GitHub 手动核对同账号贡献")}{" "}
            ↗
          </a>
        )}
        {busy && <p role="status">{t("Checking…", "正在核对…")}</p>}
        {(source || pr) && (
          <section>
            <h3>{t("Personal contribution", "个人贡献验证")}</h3>
            {!pr && !card.sha && (
              <small>
                {t(
                  "Check the author’s individual commits, excluding merges.",
                  "从 PR 中找同账号的具体提交，排除合并分支操作。",
                )}
              </small>
            )}
            {pr && (
              <>
                <p>
                  @{pr.login} · {t("Same account", "同账号")}{" "}
                  {pr.choices.length} / {pr.count} · {t("Merge", "合并")}{" "}
                  {pr.merges} · {t("Other", "其他账号")} {pr.other} ·{" "}
                  {t("Unknown", "未识别")} {pr.unknown}
                </p>
                {pr.partial && (
                  <p>
                    {t(
                      "Only the first 100 commits were checked.",
                      "仅核对前 100 次提交。",
                    )}
                  </p>
                )}
                {pr.choices.length ? (
                  <label>
                    {t("Inspect a non-merge commit", "选择非合并提交核对")}
                    <small>
                      {t(
                        "Sorted by PR title similarity. Check the diff before crediting the work.",
                        "按与 PR 标题的相似度排列，归因前请核对改动。",
                      )}
                    </small>
                    <select
                      value={sha}
                      onChange={(e) => {
                        const id = e.target.value;
                        setSha(id);
                        void run(() => loadCommit(pr, id));
                      }}
                    >
                      {pr.choices.map((v) => (
                        <option value={v.sha} key={v.sha}>
                          {v.sha.slice(0, 7)} · {v.subject}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <p>
                    {t(
                      "No linked non-merge commit in this sample. Inspect manually.",
                      "本页未找到关联到该账号的非合并提交，请人工核对。",
                    )}
                  </p>
                )}
              </>
            )}
            {!!card.sha && (
              <div className="verify-proof">
                <b>{card.title}</b>
                <p>
                  {card.checked} · @{card.login} ·{" "}
                  <a href={commitLink} target="_blank" rel="noreferrer">
                    {card.sha.slice(0, 7)} ↗
                  </a>{" "}
                  {pr && sha !== card.sha && t("Previous result", "上次结果")}
                </p>
                <details>
                  <summary>
                    {t("Files by path", "按文件路径初分")} · {t("Code", "源码")}{" "}
                    {count("code")} · {t("Tests", "测试")} {count("test")} ·{" "}
                    {t("Docs/examples/CI", "文档/示例/CI")} {count("support")} ·{" "}
                    {t("Other", "其他")} {count("other")}
                  </summary>
                  {files.map((f) => (
                    <div key={f}>
                      <code>{f}</code>
                    </div>
                  ))}
                </details>
                <small>
                  {signals.includes("limited") &&
                    t("Partial file list. ", "文件未展示完全。")}
                  {signals.includes("partial") &&
                    t("Partial history. ", "提交列表不完整。")}
                  {signals.includes("mixed") &&
                    t(
                      "Other or unidentified contributors. ",
                      "含其他账号或未识别提交。",
                    )}
                  {signals.includes("shared") &&
                    t("Co-author trailer. ", "有共同署名。")}
                  {signals.includes("ai") &&
                    t("AI assistance mentioned. ", "有 AI 辅助标注。")}
                  {t(
                    "Check the diff and division of work. Account attribution alone cannot establish ownership.",
                    "请查看差异并确认分工，账号一致无法证明独立完成。",
                  )}
                </small>
              </div>
            )}
          </section>
        )}
        {(source || others) && (
          <section>
            <h3>{t("Cross-project check", "跨项目验证")}</h3>
            <p>
              {t("Saved for the same account", "同账号已保存")} · {repoCount}{" "}
              {t("repositories", "个仓库")} / {checks.length} PR
            </p>
            {!!checks.length && (
              <div className="actions">
                {checks.map((item) => (
                  <button
                    type="button"
                    key={item.source}
                    aria-pressed={item.source === card.source}
                    onClick={() => selectSource(item.source)}
                  >
                    {label(item.source)}
                  </button>
                ))}
              </div>
            )}
            {repoCount > 1 && (
              <details>
                <summary>
                  {t("Compare saved projects", "比较已保存的项目")}
                </summary>
                {checks.map((v) => (
                  <div key={v.source} className="rec-evidence">
                    <b>{label(v.source)}</b> · {v.checked}
                    <br />
                    {v.title}
                    <br />
                    <small>
                      {statuses[v.outcome]} ·{" "}
                      {v.notes || t("Ownership still open", "本人分工待核对")}
                    </small>
                  </div>
                ))}
                <p>
                  {t(
                    "Which decisions carried over to the other project? What changed with the workload?",
                    "两个项目中哪些决策可以复用？负载改变后又做了哪些调整？",
                  )}
                </p>
              </details>
            )}
            <button
              type="button"
              disabled={!lookup}
              onClick={() =>
                lookup &&
                void run(async () => {
                  setOthers(undefined);
                  setFilter("");
                  setBaseRepo(pull(lookup.source)!.repo.toLowerCase());
                  setOthers(await related(lookup));
                })
              }
            >
              {t("Find this account’s other PRs", "查同账号其他贡献")}
            </button>
            {!lookup && (
              <small>
                {t(" Check the original PR first.", " 请先核对公开贡献。")}
              </small>
            )}
            {others && (
              <>
                <p>
                  {t(
                    "Up to 50 recent merged PRs. Compare responsibilities across repos, including forks.",
                    "从近期最多 50 条合并记录中筛选。仓库可能是分支项目，需核对职责是否独立。",
                  )}
                </p>
                <label>
                  {t(
                    "Filter locally by repository or topic",
                    "在结果中筛选仓库或技术词",
                  )}
                  <input
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  />
                </label>
                <details open={outside.length > 0}>
                  <summary>
                    {t("Other repos", "其他仓库")} · {outside.length}
                  </summary>
                  <div className="verify-scroll">{renderRows(outside)}</div>
                </details>
                <details>
                  <summary>
                    {baseRepo} · {inside.length}
                  </summary>
                  <div className="verify-scroll">{renderRows(inside)}</div>
                </details>
              </>
            )}
          </section>
        )}
        {card.source && (
          <section>
            <h3>{t("Technical interview", "技术面试验证")}</h3>
            <small>
              {card.title} ·{" "}
              {t(
                "Local prompts. Record what the person actually explains.",
                "本地生成追问，请按实际回答记录。",
              )}
            </small>
            <ol>
              {questions.map(([question, hint], i) => (
                <li key={i}>
                  {question}
                  <br />
                  <small>{hint}</small>
                </li>
              ))}
            </ol>
            <label>
              {t("Interview assessment", "面试核对结果")}
              <select
                value={card.outcome}
                onChange={(e) =>
                  change({ outcome: e.target.value as Review["outcome"] })
                }
              >
                {Object.entries(statuses).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t(
                "Contribution, answers and open questions",
                "个人分工、回答与待核实项",
              )}
              <textarea
                value={card.notes}
                maxLength={12000}
                onChange={(e) => change({ notes: e.target.value })}
              />
            </label>
            <div className="actions">
              <button
                type="button"
                className="primary"
                disabled={
                  (!!pr && sha !== card.sha) ||
                  (card.outcome !== "pending" && !card.notes.trim())
                }
                onClick={async () => {
                  const next = { ...card, checked: card.checked || today() };
                  const updated = [
                    ...reviews.filter(
                      (v) =>
                        v.source.toLowerCase() !== card.source.toLowerCase(),
                    ),
                    next,
                  ];
                  if (
                    await save({
                      ...s,
                      leads: s.leads.map((l) =>
                        l === lead ? { ...lead, reviews: updated } : l,
                      ),
                    })
                  ) {
                    setSaved(true);
                    setDirty(false);
                  }
                }}
              >
                {t("Save role check", "保存本岗位核验")}
              </button>
              <small role="status">
                {saved
                  ? t("Check saved", "核验已保存")
                  : dirty
                    ? t("Unsaved", "尚未保存")
                    : ""}
              </small>
            </div>
            <small>
              {t(
                "One record per source. Save replaces its previous check. Interview conclusions need notes. Does not change outreach status.",
                "每项来源保存一份，重新保存会替换该项。面试结论需附记录，不改变联系状态。",
              )}
            </small>
          </section>
        )}
      </fieldset>
    </details>
  );
}
