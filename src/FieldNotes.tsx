import React, { useState } from "react";
import {
  aggregate,
  bases,
  publicDraft,
  repo,
  riskCodes,
  topics,
  tracks,
  warnings,
} from "./signals";
function label(t, pair) {
  return t(pair[0], pair[1]);
}
export function Safety({
  t,
  codes = [],
  compact = false,
  always = false,
  job = null as any,
  edit = null as any,
}) {
  if (!codes.length && !always) return null;
  return (
    <section
      className={"safety-check" + (codes.length ? " flagged" : "")}
      aria-label={t("Recruitment safety", "招聘安全核查")}
    >
      {codes.length > 0 && (
        <>
          <strong>
            {t("Pause and verify independently", "先暂停，独立核实")}
          </strong>
          {codes.map((k) => (
            <p key={k}>
              <b>{label(t, warnings[k])}</b>
              {!compact && " · " + t(warnings[k][2], warnings[k][3])}
            </p>
          ))}
        </>
      )}
      {!compact && (
        <>
          <details open={codes.length > 0}>
            <summary>
              {t("Before sharing information", "交资料前怎么核实")}
            </summary>
            <p>
              {t(
                "Find the employer’s official careers site yourself. Confirm the opening and recruiter using a separately obtained contact. Check the exact domain. Never pay for a job. A keyword match can be wrong and a missed warning does not establish safety.",
                "自行查找雇主官网和公开联系方式，交叉确认岗位、招聘人和完整域名。不要只用对方给的链接或电话。不要为获得工作付钱。关键词可能误报或漏报，没有提醒也不代表安全。",
              )}
            </p>
            <p>
              {t(
                "If exposed, stop contact, preserve records, contact your bank or payment provider promptly, revoke exposed credentials and report to the platform and local authorities. Do not post evidence publicly.",
                "如已受损，停止联系，保存证据，尽快联系银行或支付机构，撤销泄露的密钥并修改密码，向平台和当地警方举报。在中国大陆可拨打 110。不要公开上传证据。",
              )}
            </p>
          </details>
          {job && (
            <label className="line">
              <input
                type="checkbox"
                checked={!!job.safetyHold}
                onChange={(e) => edit(job, { safetyHold: e.target.checked })}
              />
              {t(
                "Pause Gmail sending and assisted filling for this job in this app. External sites and actions already underway are unaffected.",
                "对此岗位暂停本应用的 Gmail 发信和辅助填表，核实后可取消。外部网站和进行中的操作不受影响。",
              )}
            </label>
          )}
        </>
      )}
    </section>
  );
}
export function TextSafety({ t, text }) {
  return <Safety t={t} codes={riskCodes(text || "")} />;
}
function Choices({ t, caption, options, value, set }) {
  return (
    <label>
      {caption}
      <select value={value} onChange={(e) => set(e.target.value)}>
        <option value="">{t("Choose…", "请选择")}</option>
        {Object.keys(options).map((k) => (
          <option key={k} value={k}>
            {label(t, options[k])}
          </option>
        ))}
      </select>
    </label>
  );
}
export function FieldNote({
  t,
  j = null as any,
  edit = null as any,
  demo = false,
}) {
  const [draft, D] = useState({ track: "", topic: "", basis: "" }),
    [consent, C] = useState(false),
    [preview, P] = useState(false);
  const value = j
    ? {
        track: j.noteTrack || "",
        topic: j.noteTopic || "",
        basis: j.noteBasis || "",
      }
    : draft;
  const set = (key, v) => {
    P(false);
    C(false);
    if (j)
      edit(j, {
        [{ track: "noteTrack", topic: "noteTopic", basis: "noteBasis" }[key]]:
          v,
      });
    else D({ ...draft, [key]: v });
  };
  const post = publicDraft(value, consent);
  const url = post
    ? repo + "/issues/new?" + new URLSearchParams(post).toString()
    : "";
  return (
    <details className="field-note">
      <summary>
        {j
          ? t(
              "Jot a private reaction · optionally share tags",
              "随手记一句 · 默认私密，可选分享标签",
            )
          : t(
              "Leave a quick observation without telling your whole story",
              "不写长故事，也能说一句",
            )}
      </summary>
      {j && (
        <>
          <label>
            {t("Private note", "我的私下记录")}
            <textarea
              rows={2}
              maxLength={1000}
              autoComplete="off"
              spellCheck={false}
              placeholder={t(
                "What felt off or worked well? Leave names and secrets out.",
                "哪句话让你觉得不靠谱？也可以只记一个值得借鉴的细节。不要填身份信息或密钥。",
              )}
              value={j.fieldNote || ""}
              onChange={(e) => edit(j, { fieldNote: e.target.value })}
            />
          </label>
          <small>
            {demo
              ? t(
                  "Fictional demo only. Use invented text.",
                  "演示记录仅用于练习，请用虚构内容。",
                )
              : t(
                  "Saved with this job, including local backups. Find it in Jobs using the field notes filter. The note never goes into the public draft.",
                  "随职位保存在本机，包含在备份中。可在「职位」按随手记筛选。私下记录不会进入公开草稿。",
                )}
          </small>
        </>
      )}
      <p>
        {t(
          "Pick three tags. A hunch belongs under impression. The question below can help you check it.",
          "选三个标签就够了。怀疑岗位只是挂着收简历？可以标为个人感受，再用下方问题去核实。",
        )}
      </p>
      <Choices
        t={t}
        caption={t("Role family", "岗位方向")}
        options={tracks}
        value={value.track}
        set={(v) => set("track", v)}
      />
      <Choices
        t={t}
        caption={t("What stood out?", "哪一点值得说？")}
        options={topics}
        value={value.topic}
        set={(v) => set("topic", v)}
      />
      <Choices
        t={t}
        caption={t("How do you know?", "依据来自哪里？")}
        options={bases}
        value={value.basis}
        set={(v) => set("basis", v)}
      />
      {Object.hasOwn(topics, value.topic) && (
        <p className="notice">
          {t(topics[value.topic][2], topics[value.topic][3])}
        </p>
      )}
      {j && (
        <button
          type="button"
          onClick={() => {
            if (
              confirm(
                t(
                  "Clear this local note and tags? Public posts and older backups are unchanged.",
                  "清除此岗位的本机记录和标签？已发布的帖子和旧备份不会被删除。",
                ),
              )
            ) {
              edit(j, {
                fieldNote: "",
                noteTopic: "",
                noteTrack: "",
                noteBasis: "",
              });
              C(false);
              P(false);
            }
          }}
        >
          {t("Clear private note and tags", "清除本机随手记和标签")}
        </button>
      )}
      {demo ? (
        <p>
          {t(
            "Demo posts cannot be published. Use Experiences & feedback to contribute a real observation.",
            "演示案例不能直接投稿。真实观察可在「经验与反馈」单独分享。",
          )}
        </p>
      ) : (
        <>
          <label className="line">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                C(e.target.checked);
                P(false);
              }}
            />
            {t(
              "Optional. Include these tags in public aggregate counts and exports.",
              "可选，同意将这三个标签计入公开汇总并允许导出汇总。",
            )}
          </label>
          <button disabled={!post} onClick={() => P(!preview)}>
            {preview
              ? t("Hide preview", "收起预览")
              : t("Preview public tags", "预览准备公开的标签")}
          </button>
          {preview && post && (
            <div className="public-preview">
              <strong>{post.title}</strong>
              <pre>{post.body}</pre>
              <p>
                {t(
                  "Opening GitHub sends the above draft in the URL. Your browser may keep it. Publishing there shows your account, tags and any text you add publicly, even without consent to aggregate. Check before submitting. Edit to correct, or close to leave future counts. Copies already exported may remain.",
                  "打开 GitHub 才把上方草稿放入网址，浏览器可能保留记录。仍需你在那里提交。即使不参加统计，发布后账号、标签和补充文字也公开。可编辑纠错，关闭帖子后退出后续汇总，已导出的副本可能保留。",
                )}
              </p>
              <a
                className="btn"
                target="_blank"
                rel="noopener noreferrer"
                href={url}
              >
                {t("Review on GitHub", "去 GitHub 核对，自己决定是否发布")} ↗
              </a>
            </div>
          )}
        </>
      )}
    </details>
  );
}
export function Patterns({
  t,
  add = undefined as undefined | ((text: string, source: string) => void),
}) {
  const [report, R] = useState<any>(null),
    [busy, B] = useState(false),
    [failed, F] = useState(false),
    [saved, S] = useState("");
  async function load() {
    B(true);
    F(false);
    R(null);
    S("");
    try {
      const now = Date.now(),
        since = new Date(now - 90 * 86400000).toISOString().slice(0, 10);
      const q =
        "repo:" +
        new URL(repo).pathname.slice(1) +
        ' is:issue is:open in:title "Experience" "Pulse" created:>=' +
        since;
      const r = await fetch(
        "https://api.github.com/search/issues?" +
          new URLSearchParams({
            q,
            sort: "created",
            order: "desc",
            per_page: "100",
          }),
        {
          credentials: "omit",
          referrerPolicy: "no-referrer",
          redirect: "error",
          signal: AbortSignal.timeout(12000),
        },
      );
      if (!r.ok) throw Error();
      const data = await r.json();
      if (!Array.isArray(data.items) || data.incomplete_results) throw Error();
      R({
        format: "ApplyMentor-1",
        asOf: new Date(now).toISOString(),
        windowDays: 90,
        limit: 100,
        partial: data.total_count > data.items.length,
        unit: "distinct GitHub accounts per tag combination, self-reported, minimum 3",
        groups: aggregate(data.items, now).map((g) => ({
          ...g,
          check: { en: topics[g.topic][2], zh: topics[g.topic][3] },
        })),
        caveat:
          "Self-selected observations. Checks are editorial prompts. Refresh before reuse. Do not infer employer safety or prevalence.",
      });
    } catch {
      F(true);
    } finally {
      B(false);
    }
  }
  function exportCounts() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
    );
    a.download = "community-patterns.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  return (
    <details className="field-note">
      <summary>{t("What keeps coming up?", "哪些问题反复出现？")}</summary>
      <p>
        {t(
          "On request, read up to 100 recent open GitHub observations from the last 90 days. Only opted-in tags count. Each account counts once per combination. Show a group at three accounts. Self-reports can be incomplete or wrong. No employer scores, hiring probabilities or automatic ranking changes.",
          "点击后读取 GitHub 近 90 天最新最多 100 条未关闭的短评候选。只统计授权标签，同一账号在同一组合最多计一次，满 3 个账号才展示。自愿反馈有偏差，账号也不等于独立真人。结果仅供追问，不给企业打分，不改变匹配排序。",
        )}
      </p>
      <button disabled={busy} onClick={load}>
        {busy
          ? t("Checking…", "核对中…")
          : t("Check public patterns", "查看公开汇总")}
      </button>
      {failed && (
        <p role="alert">
          {t(
            "GitHub could not return a complete page. Try again later.",
            "GitHub 暂时无法返回完整页面，请稍后再试。",
          )}
        </p>
      )}
      {report && (
        <>
          <p role="status">
            {report.asOf.slice(0, 10)} UTC ·{" "}
            {report.groups.length
              ? t("Groups meeting the threshold", "达到展示门槛的组合")
              : t(
                  "No group meets the threshold in this sample. This does not establish safety.",
                  "本次样本暂无达到门槛的组合，不能据此判断岗位安全。",
                )}
            {report.partial && t(" · First 100 only", " · 仅取最新 100 条")}
          </p>
          {report.groups.map((g) => {
            const text = t(topics[g.topic][2], topics[g.topic][3]);
            return (
              <article key={[g.track, g.topic, g.basis].join("-")}>
                <b>
                  {label(t, tracks[g.track])} · {label(t, topics[g.topic])}
                </b>
                <p>
                  {label(t, bases[g.basis])} · {g.accounts}{" "}
                  {t("accounts", "个账号")}
                </p>
                <p>{text}</p>
                {add && (
                  <button
                    disabled={saved === text}
                    onClick={() => {
                      add(text, "community");
                      S(text);
                    }}
                  >
                    {saved === text
                      ? t("Added", "已加入")
                      : t(
                          "Add this check to my tasks",
                          "把核实建议加入我的任务",
                        )}
                  </button>
                )}
              </article>
            );
          })}
          {report.groups.length > 0 && (
            <>
              <button onClick={exportCounts}>
                {t(
                  "Export aggregate JSON for my own tools",
                  "导出汇总 JSON 给自己的工具",
                )}
              </button>
              <small>
                {t(
                  "Contains categories, counts, suggested checks and the sample window. No accounts, posts or private workspace data.",
                  "含分类、计数、核实建议和统计范围，不含账号、帖子原文或工作台资料。",
                )}
              </small>
            </>
          )}
        </>
      )}
    </details>
  );
}
