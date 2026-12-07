import { jobRisks } from "./signals";
import { Safety, TextSafety } from "./FieldNotes";
import { Suggestion } from "./MailStage";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./connections.css";
import { instant } from "./Interviews";

async function api(path = "", data?: unknown) {
  const res = await fetch(
    "/api/v1/connections" + path,
    data === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
  );
  const value = await res.json();
  if (!res.ok)
    throw Error(
      typeof value.detail === "string"
        ? value.detail
        : "Check the inputs / 请检查输入",
    );
  return value;
}

export default function Connections({
  state,
  stage,
  initialJobId,
  save,
  zh,
}: {
  state: any;
  stage: (x: string) => string;
  initialJobId?: string;
  save: (next: any) => void;
  zh: boolean;
}) {
  const t = (a: string, b: string) => (zh ? b : a);
  const jobs = state.jobs || [],
    profile = state.profile || {};
  const [id, select] = useState(initialJobId || jobs[0]?.id || ""),
    job = jobs.find((j: any) => j.id === id) || jobs[0];
  const [info, set] = useState<any>({}),
    [message, note] = useState(""),
    [working, wait] = useState(false);
  const [form, edit] = useState<Record<string, string>>({}),
    [file, attach] = useState<File>(),
    [auth, link] = useState("");
  const [matches, candidates] = useState<any[]>([]);
  const [reply, responding] = useState<any>(null);
  const [body, display] = useState<any>(null);
  const [busy, slots] = useState<any[] | null>(null);
  const [reviewing, showReview] = useState<{
    summary: string;
    action: string;
    resolve: (approved: boolean) => void;
  } | null>(null);
  const [ack, Ack] = useState(false);
  const decide = (ok: boolean) => {
    reviewing?.resolve(ok);
    Ack(false);
    showReview(null);
  };
  const refresh = async () => set(await api());
  useEffect(() => {
    refresh().catch(() =>
      note(
        t(
          "Start the local server to use connections.",
          "请启动本地服务以使用连接。",
        ),
      ),
    );
  }, []);
  async function run(fn: () => Promise<string>, mutation = false) {
    wait(true);
    note("");
    try {
      note(await fn());
    } catch (e) {
      note(
        String(e) +
          (mutation
            ? t(
                " Check Google before repeating.",
                " 重复操作前请先检查 Google。",
              )
            : ""),
      );
    } finally {
      // Keep controls locked until they reflect the latest connection state.
      await refresh().catch(() => {});
      wait(false);
    }
  }
  const field = (key: string, label: string, type = "text", fallback = "") => (
    <label>
      {label}
      <input
        type={type}
        value={form[key] ?? fallback}
        onChange={(e) => {
          edit({ ...form, [key]: e.target.value });
          if (type === "datetime-local") slots(null);
        }}
      />
    </label>
  );
  async function includePDF(file: File | undefined, payload: any) {
    if (!file) return "\n" + t("No attachment", "无附件");
    if (file.size > 5 * 1024 ** 2) throw Error("PDF ≤ 5 MiB");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const hash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    )
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("");
    let raw = "";
    for (let i = 0; i < bytes.length; i += 8192)
      raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
    Object.assign(payload, { filename: file.name, attachment: btoa(raw) });
    return "\nPDF · " + file.name + " · " + file.size + " B\nSHA-256 · " + hash;
  }
  const [resume, setResume] = useState<File>();
  const latest = useRef<any>(null);
  useLayoutEffect(() => {
    latest.current = { state, save };
    return () => {
      latest.current = null;
    };
  }, [state, save]);
  function updateJob(
    change: (current: any, workspace: any) => { job: any; patch?: any },
  ) {
    const active = latest.current;
    if (!active || !job) return;
    const workspace = active.state;
    const current = workspace.jobs.find((j: any) => j.id === job.id);
    if (!current) return;
    const changed = change(current, workspace);
    active.save({
      ...workspace,
      ...changed.patch,
      jobs: workspace.jobs.map((j: any) =>
        j.id === current.id ? changed.job : j,
      ),
    });
  }
  const times = () => ({
    start: instant(
      form.start,
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    ),
    end: instant(form.end, Intl.DateTimeFormat().resolvedOptions().timeZone),
  });
  const labels: Record<string, string> = {
    assist: t(
      "Share fields and optional résumé with the posting",
      "向招聘网站提供字段和可选简历",
    ),
    send: t("Send email", "发送邮件"),
    cancel: t("Cancel event", "取消日程"),
    draft: t("Create Gmail draft", "创建 Gmail 草稿"),
    create: t("Create calendar entry", "在自己的日历创建日程"),
    move: t("Reschedule and notify guests", "改期并通知参与者"),
  };
  const review = (action: string) =>
    run(async () => {
      let payload: any = { action },
        summary = "";
      Object.assign(payload, {
        to: form.to || "",
        subject: form.subject || "",
        body: form.body || "",
      });
      summary = [payload.to, payload.subject, payload.body].join("\n");
      if (reply) {
        const { threadId, messageId, references } = reply;
        Object.assign(payload, {
          reply: reply.id,
          threadId,
          messageId,
          references,
        });
        summary =
          t("Reply in thread", "在线程内回复") +
          " · " +
          threadId +
          " · " +
          messageId +
          "\n" +
          summary;
      }
      summary += await includePDF(file, payload);
      const { token, duplicate } = await api("/preview", payload);
      if (
        duplicate &&
        !window.confirm(
          t(
            "An identical request was attempted. Check Google first. Continue to review a repeat?",
            "曾执行过相同请求，请先核对 Google。仍要审核重复操作吗？",
          ) +
            "\n" +
            duplicate.status +
            " · " +
            new Date(duplicate.at).toLocaleString(),
        )
      )
        return t("Canceled", "已取消");
      if (
        !(await new Promise<boolean>((resolve) =>
          showReview({ summary, action, resolve }),
        ))
      )
        return t("Canceled", "已取消");
      const result = await api("/confirm", {
        token,
        payload,
        repeat: Boolean(duplicate),
      });
      updateJob((current) => ({
        job: {
          ...current,
          events: [
            ...(current.events || []),
            [result.at, labels[action], result.id, reply?.threadId]
              .filter(Boolean)
              .join(" · "),
          ],
        },
      }));
      return t("Completed · ", "已完成 · ") + result.id;
    }, true);
  const defaultQuery = job?.company
    ? 'newer_than:90d "' + job.company + '"'
    : "";
  const rows = state.mailByJob?.[job?.id] || [];
  const suggest = (m: any) =>
    m.confirmed &&
    job && (
      <Suggestion
        text={m.subject}
        job={job}
        t={t}
        stage={stage}
        apply={(status, event) =>
          updateJob((current) => ({
            job:
              current.status !== job.status
                ? current
                : {
                    ...current,
                    status,
                    events: [
                      ...(current.events || []),
                      new Date().toISOString() + " · Gmail · " + event,
                    ],
                  },
          }))
        }
      />
    );
  function unlink(id?: string) {
    display(null);
    if (reply && (!id || reply.id === id)) {
      responding(null);
      attach(undefined);
      edit({ ...form, to: "", subject: "", body: "" });
    }
    save({
      ...state,
      mailByJob: {
        ...state.mailByJob,
        [job.id]: rows.filter((m: any) => id && m.id !== id),
      },
    });
  }
  const readBody = (m: any) => (
    <>
      {" "}
      <button
        disabled={!info.gmail || !info.enabled?.gmail}
        onClick={() =>
          run(async () => {
            if (
              !window.confirm(
                t(
                  "Fetch this full message from Gmail and show plain text temporarily?",
                  "从 Gmail 获取此邮件全文并临时显示纯文本？",
                ) +
                  "\n" +
                  m.sender +
                  " · " +
                  m.subject,
              )
            )
              return "";
            display({
              id: m.id,
              ...(await api("/body", { id: m.id, consent: true })),
            });
            return "";
          })
        }
      >
        {t("Read body…", "读取正文…")}
      </button>
      <TextSafety t={t} text={m.subject} />
      {body?.id === m.id && <TextSafety t={t} text={body.text} />}
      {body?.id === m.id && (
        <>
          <pre>
            {body.text ||
              t(
                "No inline plain text. Open Gmail.",
                "无内嵌纯文本，请打开 Gmail。",
              )}
          </pre>
          <button onClick={() => display(null)}>{t("Hide", "隐藏")}</button>
        </>
      )}
    </>
  );
  const reviewRisks = reviewing
    ? jobRisks(
        job,
        [
          reviewing.summary,
          body?.text,
          ...rows.filter((m) => m.confirmed).map((m) => m.subject),
        ].join("\n"),
      )
    : [];
  return (
    <div className="connections">
      <h1>{t("Connections", "外部连接")}</h1>
      {reviewing && (
        <dialog
          className="cx-review"
          aria-label={labels[reviewing.action]}
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => decide(false)}
        >
          <h3>{labels[reviewing.action]}</h3>
          <Safety t={t} codes={reviewRisks} />
          {reviewRisks.length > 0 && (
            <label>
              <input
                type="checkbox"
                checked={ack}
                onChange={(e) => Ack(e.target.checked)}
              />
              {t(
                "I independently checked the destination and reviewed what will be shared.",
                "我已独立核实接收方，并检查将要提供的内容。",
              )}
            </label>
          )}
          <pre>{reviewing.summary}</pre>
          <button autoFocus onClick={() => decide(false)}>
            {t("Cancel", "取消")}
          </button>
          <button
            disabled={
              (reviewRisks.length > 0 && !ack) ||
              (!!job?.safetyHold &&
                ["send", "assist"].includes(reviewing.action))
            }
            onClick={() => decide(true)}
          >
            {t("Confirm", "确认")} · {labels[reviewing.action]}
          </button>
        </dialog>
      )}
      <p>
        {t(
          "Optional tools run on the local server. Google setup instructions are in docs/integrations.md.",
          "以下可选工具需要本地服务。Google 配置见 docs/integrations.md。",
        )}
      </p>
      <p>
        {t(
          "Enable only the services you use. Disabling keeps local credentials. Disconnect to remove them.",
          "请按需启用。停用会保留本地凭据，断开连接可删除凭据。",
        )}
      </p>
      {["gmail", "calendar", "browser"].map((s) => (
        <label className="cx-toggle" key={s}>
          <input
            type="checkbox"
            disabled={working || !info.enabled}
            checked={!!info.enabled?.[s]}
            onChange={(e) => {
              const enabled = e.target.checked;
              run(async () => {
                await api("/enable/" + s, { enabled });
                link("");
                if (s === "calendar") slots(null);
                if (s === "gmail") {
                  display(null);
                  candidates([]);
                }
                return "";
              });
            }}
          />
          {t("Enable ", "启用 ")}
          {s === "browser"
            ? t("browser form assistance", "浏览器填表")
            : s === "gmail"
              ? "Gmail"
              : "Google Calendar"}
        </label>
      ))}
      <div className="cx-actions">
        {(["gmail", "calendar"] as const).map((s) => (
          <button
            key={s}
            disabled={working || (!info[s] && !info.enabled?.[s])}
            onClick={() =>
              run(async () => {
                link("");
                if (info[s]) {
                  if (
                    window.confirm(
                      t(
                        "Remove the local token? Saved matches remain.",
                        "删除本机令牌？已保存的匹配结果将保留。",
                      ),
                    )
                  ) {
                    await api("/disconnect/" + s, {});
                    if (s === "gmail") {
                      candidates([]);
                      display(null);
                      if (reply) {
                        responding(null);
                        attach(undefined);
                        edit({ ...form, to: "", subject: "", body: "" });
                      }
                    } else slots(null);
                  }
                  return "";
                }
                link((await api("/connect/" + s, {})).url);
                return t(
                  "Open Google below, authorize, then refresh here.",
                  "请打开下方 Google 链接，授权后在此刷新。",
                );
              })
            }
          >
            {info[s] ? t("Disconnect ", "断开 ") : t("Connect ", "连接 ")}
            {s === "gmail" ? "Gmail" : "Google Calendar"}
          </button>
        ))}
        <button
          disabled={working}
          onClick={() =>
            run(async () => {
              link("");
              await refresh();
              return t("Updated", "已刷新");
            })
          }
        >
          {t("Refresh", "刷新")}
        </button>
      </div>
      {info.repair && (
        <p>
          {t(
            "A saved connection is incomplete or uses disabled storage. Disconnect it and reconnect.",
            "连接未完成或存储方式已禁用，请断开并重新连接。",
          )}
        </p>
      )}
      {info.storage === "file" && (
        <p>
          {t(
            "File storage enabled. Google tokens are stored as plaintext with owner-only permissions.",
            "已启用文件存储。Google 令牌以明文保存，仅限文件所有者访问。",
          )}
        </p>
      )}
      {auth && (
        <a href={auth} target="_blank" rel="noreferrer">
          {t("Open Google authorization", "打开 Google 授权")}
        </a>
      )}
      {info.last?.status && (
        <p>
          {t("Last operation", "最近操作")} · {labels[info.last.action]} ·{" "}
          {info.last.status} · {new Date(info.last.at).toLocaleString()} ·{" "}
          {info.last.id || info.last.event}
        </p>
      )}
      <div className="cx-status" role="status">
        {working
          ? t(
              "Working… Stay here until the result is saved.",
              "处理中，请留在此页直到结果保存。",
            )
          : message}
      </div>
      <Safety
        t={t}
        codes={jobRisks(
          job,
          rows
            .filter((m) => m.confirmed)
            .map((m) => m.subject)
            .join("\n"),
        )}
      />
      {job?.safetyHold && (
        <p role="status">
          {t(
            "Sending and filling paused. Review the safety check on the job page to resume.",
            "发信和填表已暂停。请在职位详情核实后解除暂停。",
          )}
        </p>
      )}
      <fieldset disabled={working}>
        <label>
          {t("Related job", "关联职位")}
          <select
            value={job?.id || ""}
            onChange={(e) => {
              select(e.target.value);
              candidates([]);
              display(null);
              responding(null);
              edit({});
              slots(null);
              attach(undefined);
              setResume(undefined);
            }}
          >
            {jobs.map((j: any) => (
              <option key={j.id} value={j.id}>
                {j.company} · {j.title}
              </option>
            ))}
          </select>
        </label>
        <details open>
          <summary>{t("Match Gmail messages", "匹配 Gmail 邮件")}</summary>
          <p>
            {t(
              "Search up to 15 message headers. Only messages you confirm are saved. Linking pauses follow-ups. Check the subject suggestion separately before changing the stage. No background polling or AI tokens. Body access is separate.",
              "最多搜索 15 封邮件的邮件头。仅保存手动确认的邮件。关联后暂停跟进。请再核对主题建议，单独确认才改阶段。不后台轮询，不消耗 AI token。读取正文需另行确认。",
            )}
          </p>
          {field(
            "query",
            t("Gmail search", "Gmail 搜索"),
            "text",
            defaultQuery,
          )}
          <button
            disabled={!job || !info.gmail || !info.enabled?.gmail}
            onClick={() =>
              run(async () => {
                const found = await api("/search", {
                  query: form.query ?? defaultQuery,
                });
                candidates(found);
                display(null);
                return String(found.length) + t(" matches", " 条匹配");
              })
            }
          >
            {t("Search headers", "搜索邮件头")}
          </button>
          {matches.map((m) => (
            <article key={m.id}>
              <p>
                {m.subject}
                <br />
                {m.sender} · {m.date}
              </p>
              {readBody(m)}
              {rows
                .filter((row: any) => row.id === m.id && row.confirmed)
                .map((row: any) => (
                  <div key={row.id}>{suggest(row)}</div>
                ))}
              <button
                disabled={rows.some((r: any) => r.id === m.id && r.confirmed)}
                onClick={() =>
                  updateJob((current, w) => ({
                    job: {
                      ...current,
                      followPaused: true,
                      events: [
                        ...(current.events || []),
                        new Date().toISOString() + " · Gmail · " + m.subject,
                      ],
                    },
                    patch: {
                      mailByJob: {
                        ...w.mailByJob,
                        [current.id]: [
                          ...(w.mailByJob?.[current.id] || []).filter(
                            (r: any) => r.id !== m.id,
                          ),
                          { ...m, confirmed: true },
                        ],
                      },
                    },
                  }))
                }
              >
                {t("Confirm contact and link to ", "确认联系并关联到 ")}
                {job?.company} · {job?.title}
              </button>
            </article>
          ))}
          {rows.length > 0 && (
            <button onClick={() => unlink()}>
              {t("Clear local matches", "清除本地匹配")}
            </button>
          )}
          {rows.map((m: any) => (
            <article key={m.id}>
              <p>
                <strong>
                  {m.confirmed
                    ? t("Linked", "已关联")
                    : t(
                        "Legacy match · search again to confirm",
                        "历史匹配，请重新搜索确认",
                      )}
                </strong>{" "}
                · {m.subject}
                <br />
                {m.sender} · {m.date}
              </p>
              {!matches.some((x) => x.id === m.id) && suggest(m)}
              {!matches.some((x) => x.id === m.id) && readBody(m)}
              <button onClick={() => unlink(m.id)}>
                {t("Unlink", "取消关联")}
              </button>
              {m.confirmed && m.threadId && m.messageId && (
                <button
                  onClick={() => {
                    responding(m);
                    attach(undefined);
                    edit({
                      ...form,
                      to: m.replyTo,
                      subject: m.subject,
                      body: "",
                    });
                  }}
                >
                  {t("Reply in thread below", "在下方回复此线程")}
                </button>
              )}
            </article>
          ))}
        </details>
        <details open={!!reply} key={reply?.id || "compose"}>
          <summary>{t("Compose in Gmail", "撰写 Gmail 邮件")}</summary>
          {reply && (
            <p>
              {t("Reply to", "回复")} {reply.sender} · {reply.threadId}{" "}
              <button
                onClick={() => {
                  responding(null);
                  attach(undefined);
                  edit({ ...form, to: "", subject: "", body: "" });
                }}
              >
                {t("Start separate message", "改写新邮件")}
              </button>
            </p>
          )}
          {field("to", t("Recipient", "收件人"), "email")}
          {reply ? (
            <p>{reply.subject}</p>
          ) : (
            field("subject", t("Subject", "主题"))
          )}
          <label>
            {t("Message", "正文")}
            <textarea
              aria-label={t("Message", "正文")}
              rows={7}
              value={form.body || ""}
              onChange={(e) => edit({ ...form, body: e.target.value })}
            />
          </label>
          <label>
            PDF ≤ 5 MiB
            <input
              key={job?.id}
              type="file"
              accept=".pdf"
              onChange={(e) => attach(e.target.files?.[0])}
            />
          </label>
          <p>
            {t(
              "Sending leaves any saved draft in Gmail.",
              "发送后已保存的 Gmail 草稿仍会保留。",
            )}
          </p>
          {["draft", "send"].map((a) => (
            <button
              key={a}
              disabled={
                !info.gmail ||
                !info.enabled?.gmail ||
                (a === "send" && job?.safetyHold)
              }
              onClick={() => review(a)}
            >
              {labels[a]}…
            </button>
          ))}
        </details>
        <details>
          <summary>{t("Primary calendar", "主日历")}</summary>
          <p>{Intl.DateTimeFormat().resolvedOptions().timeZone}</p>
          {field("start", t("Start", "开始"), "datetime-local")}
          {field("end", t("End", "结束"), "datetime-local")}
          <button
            disabled={!info.calendar || !info.enabled?.calendar}
            onClick={() =>
              run(async () => {
                slots(null);
                slots(await api("/busy", times()));
                return "";
              })
            }
          >
            {t("Check availability", "检查空闲时间")}
          </button>
          {busy &&
            (busy.length ? (
              busy.map((b) => (
                <p key={b.start}>
                  {t("Busy", "忙碌")} · {new Date(b.start).toLocaleString()} –{" "}
                  {new Date(b.end).toLocaleString()}
                </p>
              ))
            ) : (
              <p>{t("No busy intervals returned.", "未发现忙碌时段。")}</p>
            ))}
          <p>
            {t(
              "Open a job’s interview section to create, move, check or cancel its Google events.",
              "请进入职位的面试区创建、改期、核对或取消 Google 日程。",
            )}
          </p>
        </details>
        <details>
          <summary>
            {t(
              "Greenhouse and Lever form assistance",
              "Greenhouse 与 Lever 辅助填表",
            )}
          </summary>
          <p>
            {t(
              "Requires local Playwright and Chromium. Keep the server running. The site may collect values as you type. Review every field and submit yourself.",
              "需要本地 Playwright 和 Chromium。请保持服务运行。网站可能在填写时收集信息，请逐项核对并自行提交。",
            )}
          </p>
          {field("url", t("Direct posting URL", "职位直链"), "url", job?.url)}
          {field("name", t("Name", "姓名"), "text", profile.name)}
          {field("email", t("Email", "邮箱"), "email", profile.email)}
          {field("location", t("Location", "所在地"), "text", profile.location)}
          <label>
            {t(
              "Optional résumé PDF · up to 5 MiB",
              "可选简历 PDF · 最大 5 MiB",
            )}
            <input
              key={job?.id}
              type="file"
              accept=".pdf"
              onChange={(e) => setResume(e.target.files?.[0])}
            />
          </label>
          <button
            disabled={!info.enabled?.browser || job?.safetyHold}
            onClick={() =>
              run(async () => {
                const values = {
                  url: form.url ?? job?.url ?? "",
                  name: form.name ?? profile.name ?? "",
                  email: form.email ?? profile.email ?? "",
                  location: form.location ?? profile.location ?? "",
                };
                const attachment = await includePDF(resume, values);
                const { token, target } = await api("/assist/preview", values);
                const summary = [
                  t(
                    "The site may receive these details and the file immediately, before submission.",
                    "提交前网站就可能收到这些信息及文件。",
                  ),
                  target,
                  values.url,
                  t("Name · ", "姓名 · ") + values.name,
                  t("Email · ", "邮箱 · ") + values.email,
                  t("Location · ", "所在地 · ") + values.location,
                  attachment,
                ].join("\n");
                if (
                  !(await new Promise<boolean>((resolve) =>
                    showReview({ summary, action: "assist", resolve }),
                  ))
                )
                  return t("Canceled", "已取消");
                const result = await api("/assist", {
                  payload: values,
                  token,
                  confirmed: true,
                });
                return (
                  (resume
                    ? result.attached
                      ? t(
                          "PDF selected. Verify the upload. ",
                          "已选择 PDF，请核对上传结果。",
                        )
                      : t(
                          "PDF skipped. Attach manually. ",
                          "已跳过 PDF，请手动添加。",
                        )
                    : "") +
                  result.filled +
                  t(
                    " fields filled. Review and submit in Chromium.",
                    " 个字段已填写。请在 Chromium 中核对并自行提交。",
                  )
                );
              })
            }
          >
            {t("Open and fill…", "打开并填写…")}
          </button>
        </details>
      </fieldset>
    </div>
  );
}
