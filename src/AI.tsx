import { Capabilities } from "./Capabilities";
import { useEffect, useState, useRef } from "react";

async function api(
  path: string,
  body?: any,
  method = body === undefined ? "GET" : "POST",
) {
  const response = await fetch("/api/v1/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok)
    throw Error(
      typeof result.detail === "string"
        ? result.detail
        : "Check inputs / 请检查输入",
    );
  return result;
}
const blank = {
  id: "",
  name: "",
  base: "",
  model: "",
  key: "",
  storage: "session",
  forget: false,
  default: true,
  inputPrice: "",
  outputPrice: "",
  maxOutput: 2048,
};
const number = (x: any) => (x === "" || x == null ? null : Number(x));
const usd = (n: number) => (n == null ? "—" : "$" + Number(n.toPrecision(7)));
export default function AI({ s, t }: any) {
  const [data, set] = useState<any>(),
    [message, note] = useState(""),
    [busy, wait] = useState(false),
    [form, edit] = useState<any>(blank),
    [limits, budget] = useState<any>({}),
    [models, list] = useState<string[]>([]),
    [ids, select] = useState<string[]>([]),
    [resume, include] = useState(false),
    [review, show] = useState<any>(),
    [instruction, write] = useState(
      t(
        "Assess fit, list missing evidence and suggest one interview question.",
        "评估岗位匹配度，列出缺少的证据，并建议一道面试题。",
      ),
    );
  const sequence = useRef(0);
  const modelRequest = useRef(0);
  function clearModels() {
    modelRequest.current++;
    list([]);
  }
  async function refresh(init = false) {
    const id = ++sequence.current;
    const [providers, usage, budgets, batches, tasks] = await Promise.all(
      ["providers", "usage", "budgets", "batches", "tasks"].map((x) => api(x)),
    );
    if (id !== sequence.current) return;
    set({ ...providers, usage, budgets, batches, tasks });
    if (init) budget(budgets);
  }
  useEffect(() => {
    refresh(true).catch(() =>
      note(
        t("Start the local server to manage AI.", "请启动本地服务以管理 AI。"),
      ),
    );
  }, []);
  const active =
    data?.tasks.some((x: any) => x.status === "running") ||
    data?.batches.some((x: any) => ["queued", "running"].includes(x.status));
  useEffect(() => {
    if (!active) return;
    const id = setInterval(
      () => refresh().catch(() => note(t("Refresh failed.", "刷新失败。"))),
      1800,
    );
    return () => clearInterval(id);
  }, [active]);
  async function run(fn: () => Promise<any>) {
    wait(true);
    note("");
    try {
      const result = await fn();
      note(typeof result === "string" ? result : t("Updated.", "已更新。"));
    } catch (e) {
      note(String(e));
    } finally {
      await refresh().catch(() =>
        note(
          t(
            "Refresh failed. Check status before retrying.",
            "刷新失败，请先核对状态再重试。",
          ),
        ),
      );
      wait(false);
    }
  }
  const change = (key: string, value: any) => {
    if (key === "base") clearModels();
    edit({ ...form, [key]: value, ...(key === "base" ? { key: "" } : {}) });
  };
  function choose(p: any = blank) {
    edit({
      ...blank,
      ...p,
      key: "",
      storage: p.storage === "keyring" ? "keyring" : "session",
      default: !p.id || data.default === p.id,
    });
    clearModels();
  }
  const spec = { jobs: ids, instruction, resume };
  const states: any = {
    queued: "待执行",
    running: "执行中",
    completed: "已完成",
    paused: "已暂停",
    cancelled: "已取消",
    failed: "失败",
    interrupted: "已中断",
    stale: "来源已变化",
    finished_with_errors: "部分任务未完成",
  };
  const status = (v: string) => t(v.replaceAll("_", " "), states[v] || v);
  const label = (k: string) =>
    ({
      name: t("Provider name", "服务名称"),
      base: t("Base URL including API version", "接口地址（含版本）"),
      model: t("Model ID", "模型 ID"),
      inputPrice: t("Input USD / 1M tokens", "每百万输入 token 美元价"),
      outputPrice: t("Output USD / 1M tokens", "每百万输出 token 美元价"),
      maxOutput: t("Maximum output tokens", "最大输出 token 数"),
    })[k];
  if (!data)
    return (
      <>
        <h1>{t("AI & budget", "模型与预算")}</h1>
        <p role="status">
          {message || t("Loading AI settings…", "正在读取 AI 设置…")}
        </p>

        {message && (
          <button
            onClick={() => {
              note("");
              refresh(true).catch(() =>
                note(
                  t(
                    "Check the local service and retry.",
                    "请检查本地服务后重试。",
                  ),
                ),
              );
            }}
          >
            {t("Retry", "重试")}
          </button>
        )}
      </>
    );
  const current = data.providers.find((p: any) => p.id === data.default);
  const priced =
    current && current.inputPrice != null && current.outputPrice != null;
  const moneyCap = data.budgets.daily || data.budgets.monthly;
  const capped =
    moneyCap || data.budgets.dailyTokens || data.budgets.monthlyTokens;
  const ready = capped && (!moneyCap || priced);
  return (
    <>
      <h1>{t("AI & budget", "模型与预算")}</h1>
      <p>
        {t(
          "Calls start only when requested. Review the provider’s data policy and prices first.",
          "仅在明确操作后发起请求。请先核对服务商的数据政策和价格。",
        )}
      </p>
      <p className="notice">
        {data.providers.length
          ? t(
              "Model settings saved. Tracking still uses 0 AI tokens.",
              "已保存模型配置。日常跟踪仍消耗 0 个 AI token。",
            )
          : t(
              "No model configured. Local matching, notice checks and practice still work.",
              "尚未配置模型。本机匹配、通知识别和练习照常可用。",
            )}{" "}
        {t(
          "Tests and approved calls use input and output tokens. Each role in a batch is a separate call.",
          "测试连接和确认调用会用到输入、输出 token。批量分析每个岗位单独调用。",
        )}
      </p>
      <Capabilities t={t} compact />
      {message && (
        <div
          role="status"
          className="box"
          style={{ position: "sticky", top: 8, zIndex: 2 }}
        >
          {message}{" "}
          <button onClick={() => note("")}>{t("Dismiss", "关闭")}</button>
        </div>
      )}
      {/* Keep the open request history mounted while status messages change. */}
      <div className="grid" key="provider-and-usage">
        <div>
          <section className="box">
            <h2>{t("Model providers", "模型服务")}</h2>
            {data.providers.map((p: any) => (
              <div className="spaced" key={p.id}>
                <strong>
                  {p.name} · {p.model}
                </strong>{" "}
                {data.default === p.id && t("· Default", "· 默认")}
                <small>
                  {p.base} · {p.storage}{" "}
                  {p.needsKey && t("· Re-enter key", "· 请重新输入密钥")}
                </small>
                <div className="actions left">
                  {p.id !== "environment" && (
                    <button onClick={() => choose(p)}>
                      {t("Edit", "编辑")}
                    </button>
                  )}
                  {data.default !== p.id && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        run(async () => {
                          show(null);
                          await api("providers/default", {
                            id: p.id,
                            revision: p.revision,
                          });
                        })
                      }
                    >
                      {t("Make default", "设为默认")}
                    </button>
                  )}
                  <button
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        choose(p.id === "environment" ? blank : p);
                        const request = modelRequest.current;
                        const r = await api("providers/models", {
                          id: p.id,
                          revision: p.revision,
                        });
                        if (request !== modelRequest.current) return "";
                        list(r.models);
                        return (
                          t("Available models", "可用模型") +
                          " · " +
                          r.models.length
                        );
                      })
                    }
                  >
                    {t("List models", "查看模型")}
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (
                        confirm(
                          t(
                            "Send “Reply OK.” to this model? Charges may apply.",
                            "发送“Reply OK.”测试模型？可能产生费用。",
                          ),
                        )
                      )
                        run(async () => {
                          await api("providers/test", {
                            id: p.id,
                            revision: p.revision,
                          });
                          return t("Model responded.", "模型已响应。");
                        });
                    }}
                  >
                    {t("Test (may cost money)", "测试（可能收费）")}
                  </button>
                  {p.id !== "environment" && (
                    <button
                      disabled={busy}
                      onClick={() => {
                        if (
                          confirm(
                            t(
                              "Remove this provider and its key?",
                              "删除该服务及密钥？",
                            ),
                          )
                        )
                          run(async () => {
                            await api("providers/" + p.id, undefined, "DELETE");
                            choose();
                            show(null);
                          });
                      }}
                    >
                      {t("Remove", "删除")}
                    </button>
                  )}
                </div>
              </div>
            ))}
            <h3>
              {form.id
                ? t("Edit provider", "编辑服务")
                : t("Add provider", "添加服务")}
            </h3>
            <form
              autoComplete="off"
              onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  await api("providers", {
                    ...form,
                    inputPrice: number(form.inputPrice),
                    outputPrice: number(form.outputPrice),
                  });
                  choose();
                  show(null);
                });
              }}
            >
              {[
                "name",
                "base",
                "model",
                "maxOutput",
                "inputPrice",
                "outputPrice",
              ].map((k, i) => (
                <label key={k}>
                  {label(k)}
                  <input
                    required={i < 4}
                    type={i >= 3 ? "number" : "text"}
                    min={i === 3 ? 1 : 0}
                    step={i === 3 ? 1 : "any"}
                    placeholder={
                      k === "base"
                        ? "https://example.org/v1"
                        : i > 3
                          ? t("Unknown", "未知")
                          : ""
                    }
                    value={form[k] ?? ""}
                    onChange={(e) => change(k, e.target.value)}
                  />
                  {k === "model" && models.length > 0 && (
                    <select
                      aria-label={t("Available models", "可用模型")}
                      value=""
                      onChange={(e) => change("model", e.target.value)}
                    >
                      <option value="">
                        {t("Choose a listed model", "从列表选择模型")}
                      </option>
                      {models.map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                  )}
                </label>
              ))}
              <label>
                {t("Your API key (optional)", "自己的 API 密钥（可选）")}
                <input
                  type="password"
                  autoComplete="new-password"
                  value={form.key}
                  onChange={(e) => change("key", e.target.value)}
                />
              </label>
              <small>
                {t(
                  "Blank keeps the existing key on the same endpoint. Changing the endpoint drops it. Enter a key again to change storage.",
                  "留空保留同一地址的密钥。更换地址会移除旧密钥。更换存储方式时请重新输入。",
                )}
              </small>
              <label>
                {t("Store new key in", "新密钥保存位置")}
                <select
                  value={form.storage}
                  onChange={(e) => change("storage", e.target.value)}
                >
                  <option value="session">
                    {t("Server memory until restart", "服务内存（重启后失效）")}
                  </option>
                  <option value="keyring">
                    {t("OS keyring", "系统密钥环")}
                  </option>
                </select>
              </label>
              {form.id && !form.key && (
                <label>
                  <input
                    type="checkbox"
                    checked={form.forget}
                    onChange={(e) => change("forget", e.target.checked)}
                  />
                  {t("Forget saved key", "移除已保存的密钥")}
                </label>
              )}
              <label>
                <input
                  type="checkbox"
                  checked={form.default}
                  onChange={(e) => change("default", e.target.checked)}
                />
                {t("Use as default", "设为默认")}
              </label>
              <button className="primary" disabled={busy}>
                {t("Save provider", "保存服务")}
              </button>{" "}
              {form.id && (
                <button type="button" onClick={() => choose()}>
                  {t("New provider", "新增服务")}
                </button>
              )}
            </form>
          </section>
        </div>
        <aside>
          <section className="box">
            <h2>{t("Usage & limits", "用量与限额")}</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  await api(
                    "budgets",
                    {
                      daily: number(limits.daily),
                      monthly: number(limits.monthly),
                      dailyTokens: number(limits.dailyTokens),
                      monthlyTokens: number(limits.monthlyTokens),
                    },
                    "PUT",
                  );
                  show(null);
                });
              }}
            >
              {["day", "month"].map((period, i) => {
                const u = data.usage[period],
                  k = i ? "monthly" : "daily";
                return (
                  <div key={period}>
                    <h3>
                      {i ? t("This month", "本月") : t("Today", "今日")} · UTC
                    </h3>
                    <strong>
                      {usd(u.cost)} / {usd(data.budgets[k])}
                    </strong>
                    <small>
                      {u.calls} {t("calls", "次请求")} · {u.input}{" "}
                      {t("in", "输入")} / {u.output} {t("out", "输出")} tokens
                    </small>
                    <small>
                      {u.estimated} {t("estimated or reserved", "估算或预留")} ·{" "}
                      {u.unknown}{" "}
                      {t("unpriced, excluded from total", "未定价，未计入金额")}
                    </small>
                    <label>
                      {i
                        ? t("Monthly limit (USD)", "每月限额（美元）")
                        : t("Daily limit (USD)", "每日限额（美元）")}
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder={t("No limit", "无限额")}
                        value={limits[k] ?? ""}
                        onChange={(e) =>
                          budget({ ...limits, [k]: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      {i
                        ? t("Monthly token limit", "每月 token 限额")
                        : t("Daily token limit", "每日 token 限额")}
                      <input
                        type="number"
                        min="1"
                        step="1"
                        placeholder={t("No limit", "无限额")}
                        value={limits[k + "Tokens"] ?? ""}
                        onChange={(e) =>
                          budget({ ...limits, [k + "Tokens"]: e.target.value })
                        }
                      />
                    </label>
                    <small>
                      {u.input + u.output} / {data.budgets[k + "Tokens"] ?? "—"}{" "}
                      tokens · {u.uncertain}{" "}
                      {t("need verification", "条待核对")}
                    </small>
                  </div>
                );
              })}
              <button disabled={busy}>{t("Save limits", "保存限额")}</button>
            </form>
            <p>
              {t(
                "Limits cover this workspace. Unknown costs block monetary limits. Verify missing usage against the provider invoice in request history before continuing with limits.",
                "限额适用于本工作区。金额未知时会阻止有金额限额的调用。用量缺失时，请在请求记录中根据服务商账单核对后继续。",
              )}
            </p>
            <details>
              <summary>{t("Request history", "请求记录")}</summary>
              {data.usage.records.map((r: any) => (
                <div className="spaced" key={r.id}>
                  {r.provider} · {r.model} · {r.category}
                  <small>
                    {r.time} · {status(r.status)} · {r.input} / {r.output} ·{" "}
                    {r.estimated ? "≈" : ""}
                    {usd(r.cost)}
                  </small>
                  {r.verifiedAt && (
                    <small>{t("Manually verified", "已手动核对")}</small>
                  )}
                  {r.status !== "running" &&
                    (r.estimated || r.cost == null) && (
                      <details>
                        <summary>
                          {t(
                            "Verify against provider records",
                            "按服务商记录核对",
                          )}
                        </summary>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const fields = new FormData(e.currentTarget);
                            run(() =>
                              api("usage/" + r.id + "/reconcile", {
                                input: Number(fields.get("input")),
                                output: Number(fields.get("output")),
                                billed: number(fields.get("billed")),
                              }),
                            );
                          }}
                        >
                          <label>
                            {t("Actual input tokens", "实际输入 token")}
                            <input
                              name="input"
                              required
                              type="number"
                              min="0"
                              readOnly={!r.estimated}
                              defaultValue={r.estimated ? "" : r.input}
                            />
                          </label>
                          <label>
                            {t("Actual output tokens", "实际输出 token")}
                            <input
                              name="output"
                              required
                              type="number"
                              min="0"
                              readOnly={!r.estimated}
                              defaultValue={r.estimated ? "" : r.output}
                            />
                          </label>
                          <label>
                            {t("Billed USD (optional)", "实付美元（可选）")}
                            <input
                              name="billed"
                              type="number"
                              min="0"
                              step="any"
                            />
                          </label>
                          <button disabled={busy}>
                            {t("Confirm verified usage", "确认已核对用量")}
                          </button>
                        </form>
                      </details>
                    )}
                </div>
              ))}
            </details>
          </section>
        </aside>
      </div>
      <section className="box">
        <h2>{t("Review a small batch", "审核小批量任务")}</h2>
        <p>
          {t(
            "Select up to five saved jobs. Tasks run one at a time. Drafts stay separate from workspace edits.",
            "最多选择五个已保存岗位，逐个执行。草稿独立保存，不会修改工作区内容。",
          )}
        </p>
        {!ready && (
          <p>
            {t(
              "Save a token or USD limit before starting. USD limits also require both prices.",
              "请先保存 token 或金额限额。使用金额限额时还需填写两项价格。",
            )}
          </p>
        )}
        <button
          onClick={() => {
            select(s.jobs.slice(0, 3).map((j: any) => String(j.id)));
            show(null);
          }}
        >
          {t("Select first 3", "选择前 3 个")}
        </button>{" "}
        <button
          onClick={() => {
            select([]);
            show(null);
          }}
        >
          {t("Clear selection", "清空选择")}
        </button>
        <div style={{ maxHeight: 240, overflow: "auto" }}>
          {s.jobs.map((j: any) => {
            const id = String(j.id),
              checked = ids.includes(id);
            return (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!checked && ids.length >= 5}
                  onChange={() => {
                    select(
                      checked ? ids.filter((x) => x !== id) : [...ids, id],
                    );
                    show(null);
                  }}
                />{" "}
                {j.company} · {j.title}
              </label>
            );
          })}
        </div>
        <label>
          {t("Instructions", "提示词")}
          <textarea
            value={instruction}
            onChange={(e) => {
              write(e.target.value);
              show(null);
            }}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={resume}
            onChange={(e) => {
              include(e.target.checked);
              show(null);
            }}
          />
          {t(
            "Include saved résumé text with every job",
            "每个岗位都附上已保存的简历正文",
          )}
        </label>
        <button
          disabled={busy || !ids.length || !instruction.trim() || !current}
          onClick={() =>
            run(async () => show(await api("batches/preview", spec)))
          }
        >
          {t("Preview prompts & estimate", "预览提示词和费用")}
        </button>
        {review && (
          <>
            <h3>
              {review.provider.model} · {review.provider.base}
            </h3>
            {review.items.map((x: any) => (
              <div key={x.job}>
                <strong>
                  {x.label} · ≈ {usd(x.cost)}
                </strong>
                <small>
                  {x.input} / {x.output} tokens
                </small>
                <pre>{x.prompt}</pre>
              </div>
            ))}
            <p>
              {t("Estimated reservation", "预计预留")} ·{" "}
              {review.items.reduce(
                (n: number, x: any) => n + x.input + x.output,
                0,
              )}{" "}
              tokens ·{" "}
              {review.provider.inputPrice != null &&
              review.provider.outputPrice != null
                ? usd(review.items.reduce((n: number, x: any) => n + x.cost, 0))
                : "—"}
            </p>
            <button
              className="primary"
              disabled={busy || !ready}
              onClick={() =>
                run(async () => {
                  await api("batches", { ...spec, review: review.review });
                  show(null);
                })
              }
            >
              {t("Approve and send these prompts", "确认并发送以上提示词")}
            </button>
          </>
        )}
      </section>
      <h2>{t("Batches & drafts", "批次与草稿")}</h2>
      <p>
        {t(
          "Pause or cancel affects waiting jobs. An active request can finish and incur charges.",
          "暂停或取消仅影响待执行任务。已发出的请求可能完成并产生费用。",
        )}
      </p>
      {data.batches.map((b: any) => (
        <section key={b.id} className="box">
          <strong>
            {b.provider.name} · {b.provider.model} · {status(b.status)}
          </strong>
          <small>{b.time}</small>
          {b.error && <p>{b.error}</p>}
          {["queued", "running", "paused"].includes(b.status) && (
            <div className="actions left">
              {[b.status === "paused" ? "resume" : "pause", "cancel"].map(
                (a) => (
                  <button
                    key={a}
                    disabled={busy}
                    onClick={() =>
                      run(() => api("batches/" + b.id + "/" + a, {}))
                    }
                  >
                    {t(
                      a === "resume"
                        ? "Resume"
                        : a === "pause"
                          ? "Pause"
                          : "Cancel",
                      a === "resume" ? "继续" : a === "pause" ? "暂停" : "取消",
                    )}
                  </button>
                ),
              )}
            </div>
          )}
          {data.tasks
            .filter((x: any) => x.batch === b.id)
            .map((x: any) => (
              <details className="spaced" key={x.id}>
                <summary>
                  {x.label} · {status(x.status)}{" "}
                  {x.stale && t("· Earlier version", "· 历史版本")}
                </summary>
                <small>{x.version.slice(0, 12)}</small>
                {x.error && <p>{x.error}</p>}
                <pre>{x.result}</pre>
                <details>
                  <summary>{t("Reviewed prompt", "已审核提示词")}</summary>
                  <pre>{x.prompt}</pre>
                </details>
              </details>
            ))}
        </section>
      ))}
    </>
  );
}
