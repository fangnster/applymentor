import { useEffect, useState } from "react";
import { api, safe } from "./common";
import { ModelReview } from "./Review";
import {
  newLead,
  type Role,
  type Contact,
  type RecruitingState,
} from "./recruiting";

type T = (en: string, zh: string) => string;
type Result = {
  name: string;
  channel: string;
  source: string;
  excerpt: string;
  date: string | null;
};
type Source = "hn" | "v2ex" | "linkedin" | "liepin" | "gmail" | "wecom";
type Service = "brave" | "gmail" | "whatsapp" | "wecom";
const labels = {
  v2ex: "V2EX · 求职",
  hn: "Hacker News · Who wants to be hired?",
  linkedin: "LinkedIn · Brave Search",
  liepin: "猎聘 · Brave Search",
  gmail: "Gmail",
  wecom: "WeCom / 企业微信",
  brave: "Brave Search API",
  whatsapp: "WhatsApp Business",
};
const sample: Result = {
  name: "River Chen",
  channel: "river@example.invalid",
  source: "https://example.invalid/fictional-job-seeker",
  excerpt:
    "Seeking a platform role. Built inference batching and reduced GPU serving costs.",
  date: "2026-04-09",
};
function message(e: unknown) {
  const m = String(e).replace(/^Error: /, "");
  try {
    return JSON.parse(m).detail || m;
  } catch {
    return m;
  }
}
function tools(path: string, body?: unknown, method?: string) {
  return api("recruit-tools/" + path, body, method);
}
function seedQuery(task: string) {
  const map = [
    ["推理", "inference"],
    ["后端", "backend"],
    ["前端", "frontend"],
    ["数据分析", "analytics"],
    ["机器学习", "machine learning"],
  ];
  return map.find(([k]) => task.includes(k))?.[1] || task;
}
export function RemoteSearch({
  t,
  zh,
  role,
  base,
  s,
  save,
}: {
  t: T;
  zh: boolean;
  role?: Role;
  base: string;
  s: RecruitingState;
  save: (v: RecruitingState) => Promise<boolean>;
}) {
  const demo = base === "#/demo-recruit";
  const [src, source] = useState<Source>("hn"),
    [q, query] = useState(seedQuery(role?.task || "")),
    [rows, results] = useState<Result[] | null>(null),
    [busy, B] = useState(false),
    [err, E] = useState(""),
    [suggestion, A] = useState("");
  const [target, select] = useState(role?.id || "");
  const examples = demo && src === "hn";
  const change = (v: string) => {
    query(v);
    results(null);
    E("");
  };
  const run = async (fn: () => Promise<unknown>) => {
    E("");
    try {
      await fn();
    } catch (e) {
      E(message(e));
    }
  };
  async function search() {
    B(true);
    results(null);
    await run(async () => {
      if (demo) {
        results(
          examples &&
            q
              .trim()
              .toLowerCase()
              .split(/\s+/)
              .some((w) => sample.excerpt.toLowerCase().includes(w))
            ? [sample]
            : [],
        );
        return;
      }
      results(await tools("search", { source: src, query: q.trim() }));
    });
    B(false);
  }
  async function keep(row: Result) {
    const previous = s.contacts.find(
      (c) =>
        (c.channel === row.channel && c.name === row.name) ||
        (c.name === row.name &&
          c.evidence.some((e) => e.source === row.source)),
    );
    const id = previous?.id || crypto.randomUUID();
    const contact: Contact = {
      id,
      name: row.name,
      channel: row.channel,
      evidence: [{ source: row.source, excerpt: row.excerpt, date: row.date }],
    };
    const linked = s.leads.some((l) => l.contact === id && l.role === target);
    if (
      !(await save({
        ...s,
        contacts: previous ? s.contacts : [...s.contacts, contact],
        leads: target && !linked ? [...s.leads, newLead(target, id)] : s.leads,
      }))
    )
      return;
    if (target) location.hash = base + "/lead/" + target + "/" + id;
  }
  const name = (v: Source) =>
    v === "hn"
      ? t("Hacker News · job seekers", "Hacker News · 公开求职帖")
      : labels[v];
  return (
    <section className="box rec-sourcing">
      <h2>{t("Search external sources", "外部寻访")}</h2>
      <p>
        {t(
          "Start with a skill or a project term. Review the original source before saving someone.",
          "从技能或项目关键词开始，查看本人求职帖或公开主页，再决定是否加入名单。",
        )}
      </p>
      <label>
        {t("Search source", "寻访渠道")}
        <select
          disabled={busy}
          value={src}
          onChange={(e) => {
            source(e.target.value as Source);
            results(null);
            E("");
          }}
        >
          {(
            ["hn", "v2ex", "linkedin", "liepin", "gmail", "wecom"] as Source[]
          ).map((v) => (
            <option key={v} value={v}>
              {name(v)}
            </option>
          ))}
        </select>
      </label>
      <small>
        {src === "hn"
          ? t(
              "Searches top-level candidate posts in three recent HN hiring-seeker threads. English terms work best.",
              "检索最近三期 HN 求职专帖中的候选人自述，建议用英文技能词。",
            )
          : src === "v2ex"
            ? t(
                "Search recent posts in the Chinese job-seeker feed by skills or city.",
                "检索 V2EX 求职节点最新订阅内容，输入技能或城市即可。",
              )
            : src === "gmail"
              ? t(
                  "Search your authorized recruiter mailbox, e.g. subject:inference. Shows sender and subject.",
                  "查询单独授权的猎头邮箱，例如 subject:inference。只显示发件人和主题。",
                )
              : src === "wecom"
                ? t(
                    "Search names and notes in up to 100 contacts for your authorized WeCom member.",
                    "在授权企微成员的前 100 位外部联系人中查找姓名和备注。",
                  )
                : t(
                    "Searches publicly indexed profile pages through your Brave API key. Coverage varies.",
                    "使用你自己的 Brave 搜索密钥查找公开索引的个人主页，覆盖范围取决于索引。",
                  )}
      </small>
      {(src === "linkedin" || src === "liepin") && (
        <a
          target="_blank"
          rel="noreferrer"
          href={
            src === "linkedin"
              ? "https://www.linkedin.com/search/results/people/?keywords=" +
                encodeURIComponent(q)
              : "https://www.liepin.com/"
          }
        >
          {t("Open original site", "打开原站查找")} ↗
        </a>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void search();
        }}
      >
        <label>
          {t("Keywords to send to this source", "发送给该渠道的关键词")}
          <input
            type="search"
            value={q}
            maxLength={200}
            disabled={busy}
            onChange={(e) => change(e.target.value)}
            placeholder="Python / inference / Rust"
          />
        </label>
        <button
          className="primary"
          disabled={busy || !q.trim() || (demo && !examples)}
        >
          {busy
            ? t("Searching…", "搜索中…")
            : t("Search this source", "搜索此渠道")}
        </button>
      </form>
      {!demo && (
        <details>
          <summary>{t("AI search terms", "AI 寻访关键词")}</summary>
          <ModelReview
            t={t}
            category="recruiter-search"
            label={t("Suggest search terms", "生成寻访关键词")}
            run={run}
            prompt={
              (zh
                ? "根据下面的岗位任务，给出三个可用于找人的简短中英文搜索词，不包含任何人名、邮箱或客户名："
                : "Suggest three concise bilingual skill queries for this role task. No names or contact details: ") +
              (role?.task || q)
            }
            onResult={A}
          />
          {suggestion && <p className="rec-output">{suggestion}</p>}
          <a href="#/app/ai">
            {t("Configure your model and budget", "配置自己的模型与预算")}
          </a>
        </details>
      )}
      {demo && (
        <small>
          {t(
            "Demo uses a fictional search result. Live sources run locally.",
            "演示使用虚构搜索结果。真实渠道请在本机版使用。",
          )}
        </small>
      )}
      {!demo && src !== "hn" && src !== "v2ex" && (
        <a href={base + "/channels"}>
          {t("Set up channels", "设置渠道连接")} →
        </a>
      )}
      {err && <p role="alert">{err}</p>}
      {rows && (
        <>
          <h3>
            {t("Search results", "本次搜索结果")} · {rows.length}
          </h3>
          {!rows.length && (
            <p>
              {t(
                "No results for this source. Try one skill or a broader term.",
                "此渠道没有匹配结果，请尝试单个技能词或扩大搜索范围。",
              )}
            </p>
          )}
          {!role && rows.length > 0 && (
            <label>
              {t("Save to", "保存到")}
              <select value={target} onChange={(e) => select(e.target.value)}>
                <option value="">{t("Contacts only", "仅联系人")}</option>
                {s.roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} · {r.client}
                  </option>
                ))}
              </select>
            </label>
          )}
          {rows.map((row) => {
            const saved = s.contacts.find(
              (c) =>
                (c.channel === row.channel && c.name === row.name) ||
                (c.name === row.name &&
                  c.evidence.some((e) => e.source === row.source)),
            );
            return (
              <article key={row.source} className="box rec-box">
                <h3>{row.name}</h3>
                <p>{row.excerpt}</p>
                <small>
                  {row.date}{" "}
                  {safe(row.source) ? (
                    <a href={row.source} target="_blank" rel="noreferrer">
                      {t("View original source", "查看原始出处")} ↗
                    </a>
                  ) : (
                    row.source
                  )}
                </small>
                <p>
                  {safe(row.channel)
                    ? t(
                        "Contact via the source profile",
                        "联系途径：原始资料页",
                      )
                    : row.channel}
                </p>
                <button
                  disabled={!!saved && !target}
                  onClick={() => void keep(row)}
                >
                  {target
                    ? t("Open in role shortlist", "加入并打开岗位名单")
                    : saved
                      ? t("Saved to contacts", "已保存联系人")
                      : t("Save selected contact", "保存这位联系人")}
                </button>
              </article>
            );
          })}
        </>
      )}
    </section>
  );
}

export function Channels({ t, demo }: { t: T; demo: boolean }) {
  const [state, S] = useState<Record<string, boolean>>({}),
    [notice, N] = useState(""),
    [busy, B] = useState(false),
    [auth, A] = useState("");
  const refresh = async () => S(await tools("channels"));
  useEffect(() => {
    if (demo) return;
    const load = () => {
      refresh().catch((e) => N(message(e)));
    };
    load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [demo]);
  const run = async (fn: () => Promise<void>) => {
    B(true);
    N("");
    try {
      await fn();
      await refresh();
    } catch (e) {
      N(message(e));
    } finally {
      B(false);
    }
  };
  return (
    <>
      <h1>{t("Channel connections", "渠道连接")}</h1>
      <p>
        {t(
          "Authorize the accounts used for recruiting. Search and save individual results from External search.",
          "在这里授权猎头使用的账号，再到「外部寻访」检索和保存选中的人选。",
        )}
      </p>
      <p role="status">{notice}</p>
      {(["gmail", "wecom", "whatsapp", "brave"] as Service[]).map((k) => (
        <details className="box rec-box" key={k}>
          <summary>
            {labels[k]} ·{" "}
            {state[k]
              ? k === "brave"
                ? t("Key set", "已配置密钥")
                : t("Connected", "已连接")
              : t("Set up", "待配置")}
          </summary>
          <p>
            {k === "gmail"
              ? t(
                  "Read-only Gmail OAuth, separate from the applicant account. Configure a Google Desktop OAuth client on the local server first.",
                  "单独授权猎头 Gmail，只读搜索邮件。先在本机服务配置 Google 桌面 OAuth 客户端。",
                )
              : k === "wecom"
                ? t(
                    "WeCom customer-contact app: enter Corp ID, member UserID and app secret.",
                    "企业微信客户联系：填写企业 ID、获授权成员 UserID 及可调用客户联系的应用 Secret。",
                  )
                : k === "whatsapp"
                  ? t(
                      "Read approved outreach templates from your WhatsApp Business Account. Use click-to-chat to review and send personally.",
                      "连接 WhatsApp Business 账号读取已批准的话术模板。在 WhatsApp 客户端核对号码后发送。",
                    )
                  : t(
                      "Bring your Brave Search API key for indexed profile searches; provider charges may apply.",
                      "配置自己的 Brave Search API 密钥以检索公开主页，搜索服务可能计费。",
                    )}
          </p>
          {demo ? (
            <small>
              {t(
                "Connect real accounts in the local workspace.",
                "请在本机工作台连接真实账号。",
              )}
            </small>
          ) : state[k] ? (
            <button
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await tools("channels/" + k, undefined, "DELETE");
                  if (k === "gmail") A("");
                })
              }
            >
              {t("Disconnect", "断开连接")}
            </button>
          ) : k === "gmail" ? (
            <>
              <button
                disabled={busy}
                onClick={() =>
                  run(async () =>
                    A((await tools("channels/gmail/authorize", {})).url),
                  )
                }
              >
                {t("Start Gmail authorization", "开始 Gmail 授权")}
              </button>
              {auth && (
                <a href={auth} target="_blank" rel="noreferrer">
                  {t("Continue at Google", "前往 Google 授权")} ↗
                </a>
              )}
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = e.currentTarget;
                const data = Object.fromEntries(new FormData(f));
                void run(async () => {
                  await tools("channels/" + k, data);
                  f.reset();
                });
              }}
            >
              {k !== "brave" && (
                <label>
                  {k === "wecom" ? "Corp ID" : "WhatsApp Business Account ID"}
                  <input name="account" required maxLength={180} />
                </label>
              )}
              {k === "wecom" && (
                <label>
                  {t("Member UserID", "成员 UserID")}
                  <input name="member" required maxLength={180} />
                </label>
              )}
              <label>
                {k === "brave"
                  ? "Brave API key"
                  : k === "wecom"
                    ? "WeCom Secret"
                    : "Meta access token"}
                <input
                  name="secret"
                  type="password"
                  autoComplete="off"
                  required
                  maxLength={4096}
                />
              </label>
              <small>
                {t(
                  "Held in local server memory until disconnect or restart.",
                  "凭据只保存在本机服务内存中，断开或重启即清除。",
                )}
              </small>
              <button disabled={busy}>
                {k === "brave"
                  ? t("Use this key", "使用此密钥")
                  : t("Verify and connect", "验证并连接")}
              </button>
            </form>
          )}
        </details>
      ))}
      <p>
        {t(
          "Personal accounts: open WhatsApp with an international number, or copy the message and open WeChat from an outreach record.",
          "个人账号：在联系记录中输入国际号码打开 WhatsApp；个人微信可复制话术并打开客户端，手动选择好友。",
        )}
      </p>
    </>
  );
}

export function ChannelOutreach({
  t,
  zh,
  role,
  c,
  draft,
  setDraft,
  evidence,
  appendNote,
  demo,
}: {
  t: T;
  zh: boolean;
  role: Role;
  c: Contact;
  draft: string;
  setDraft: (v: string) => void;
  evidence: string;
  appendNote: (v: string) => void;
  demo: boolean;
}) {
  const [callPrep, setCallPrep] = useState("");
  const [notice, N] = useState(""),
    [response, R] = useState(""),
    [templates, S] = useState<any[]>([]),
    [number, P] = useState(/^\+[\d ()-]+$/.test(c.channel) ? c.channel : "");
  const run = async (fn: () => Promise<unknown>) => {
    N("");
    try {
      await fn();
    } catch (e) {
      N(message(e));
    }
  };
  const email = /^[^\s<>@?,;:&]+@[\w.-]+\.[a-z]+$/i.test(c.channel)
    ? c.channel
    : "";
  const redact = (text: string) =>
    text
      .split(c.name)
      .join("[…]")
      .replace(
        /[\w.%+-]+@[\w.-]+\.[a-z]{2,}|https?:\/\/\S+|\+?\d[\d ()-]{7,}\d/gi,
        "[…]",
      );
  const context = [redact(role.task), redact(evidence).slice(0, 5000)].join(
    "\n",
  );
  const digits = number.replace(/[ ()-]/g, "");
  const valid = /^\+[1-9]\d{6,14}$/.test(digits);
  return (
    <section className="box rec-box">
      <h2>{t("Contact via a channel", "通过渠道联系")}</h2>
      {!demo && (
        <>
          <ModelReview
            t={t}
            run={run}
            category="recruiter-outreach"
            label={t("AI outreach draft", "AI 起草联系语")}
            disabled={!evidence.trim()}
            prompt={
              (zh
                ? "以下是岗位任务和一条未经核实的原文。写一句可直接给候选人看的开场白，询问是否愿意了解公开岗位。不要添加内部笔记、推断意愿、宣称受托或杜撰联系方式。"
                : "Use the role task and the selected unverified excerpt to draft a short candidate-facing opener. Ask permission to share the role. Omit internal notes, inferred interest, invented details and claims of a mandate.") +
              "\n" +
              context
            }
            onResult={R}
          />
          {response && (
            <>
              <p className="rec-output">{response}</p>
              <button onClick={() => setDraft(response)}>
                {t("Use suggestion as draft", "将此建议用作草稿")}
              </button>
            </>
          )}
          <ModelReview
            t={t}
            run={run}
            category="recruiter-call-prep"
            label={t("AI first-call questions", "AI 准备首通电话")}
            disabled={!evidence.trim()}
            prompt={
              (zh
                ? "按岗位任务和这条摘录，分别列出已知事实、仍缺的信息及三个中性追问，覆盖个人分工、实际结果和岗位意愿。仅供顾问内部备谈，每个推断标为待确认。"
                : "Prepare private first-call notes from the role and selected excerpt. Separate documented facts from gaps. Give three neutral questions about ownership, measured results and interest. Mark inferences as unverified.") +
              "\n" +
              context
            }
            onResult={setCallPrep}
          />
          {callPrep && (
            <>
              <p className="rec-output">{callPrep}</p>
              <button
                onClick={() => {
                  appendNote(callPrep);
                  setCallPrep("");
                }}
              >
                {t("Add to private notes", "加入内部沟通记录")}
              </button>
            </>
          )}
          <button
            onClick={() =>
              run(async () => {
                const list = await tools("whatsapp/templates");
                S(list);
                if (!list.length)
                  N(
                    t(
                      "No approved templates in this account.",
                      "此账号没有可用的已批准模板。",
                    ),
                  );
              })
            }
          >
            {t(
              "Read WhatsApp Business templates",
              "读取 WhatsApp Business 模板",
            )}
          </button>
          {templates.map((v) => (
            <details key={v.name + v.language}>
              <summary>
                {v.name} · {v.language}
              </summary>
              <p>{v.text}</p>
              <button onClick={() => setDraft(v.text)}>
                {t("Use template in draft", "套用到草稿")}
              </button>
            </details>
          ))}
        </>
      )}
      <label>
        {t("WhatsApp number with country code", "WhatsApp 国际号码")}
        <input
          type="tel"
          placeholder="+86 …"
          value={number}
          onChange={(e) => P(e.target.value)}
        />
      </label>
      {!demo && (
        <div className="actions">
          {valid && (
            <a
              target="_blank"
              rel="noreferrer"
              href={
                "https://wa.me/" +
                digits.slice(1) +
                "?text=" +
                encodeURIComponent(draft)
              }
            >
              {t("Open WhatsApp chat", "打开 WhatsApp 会话")} ↗
            </a>
          )}
          <a
            href={
              "mailto:" +
              encodeURIComponent(email) +
              "?subject=" +
              encodeURIComponent(role.title) +
              "&body=" +
              encodeURIComponent(draft)
            }
          >
            {t("Compose email", "打开邮件草稿")}
          </a>
          <button
            onClick={() =>
              run(async () => {
                await navigator.clipboard.writeText(draft);
                N(
                  t(
                    "Draft copied. Open WeChat and choose the contact.",
                    "话术已复制。打开微信后请选择对应好友。",
                  ),
                );
              })
            }
            disabled={!draft}
          >
            {t("Copy for WeChat", "复制到微信")}
          </button>
          <a href="weixin://">{t("Open WeChat", "打开微信")}</a>
        </div>
      )}
      <p role="status">{notice}</p>
    </section>
  );
}
