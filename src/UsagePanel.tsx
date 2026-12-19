import React, { useState, useLayoutEffect } from "react";
import {
  listen,
  connectNotes,
  type Area,
  type Action,
  type NoteMetric,
} from "./usage";
import "./usage.css";

// Only a test query can select QA. No campaign value, URL or browser ID is sent.
const qa = new URLSearchParams(location.search).get("am_test") === "1";
const key = "applymentor.usage.v1" + (qa ? ".qa" : "");
const notesKey = key + ".notes";
function noteChoice() {
  try {
    return localStorage.getItem(notesKey);
  } catch {
    return "no";
  }
}
const dateKey = key + ".dates";
const blocked = () =>
  navigator.doNotTrack === "1" ||
  (navigator as Navigator & { globalPrivacyControl?: boolean })
    .globalPrivacyControl === true;
function choice() {
  try {
    if (blocked()) return "blocked";
    const v = localStorage.getItem(key);
    return v === "yes" || v === "no" ? v : "ask";
  } catch {
    return "blocked";
  }
}
function attribution() {
  const tag = new URLSearchParams(location.search).get("utm_source");
  if (
    [
      "github",
      "profile",
      "linkedin",
      "v2ex",
      "maimai",
      "reddit",
      "class",
      "phd",
    ].includes(tag)
  )
    return tag;
  if (!document.referrer) return "direct";
  const ref = new URL(document.referrer);
  if (
    ref.hostname === "fangnster.github.io" &&
    !ref.pathname.startsWith("/applymentor/")
  )
    return "profile";
  if (ref.origin === location.origin) return "direct";
  for (const [label, domain] of [
    ["github", "github.com"],
    ["linkedin", "linkedin.com"],
    ["v2ex", "v2ex.com"],
    ["maimai", "maimai.cn"],
    ["reddit", "reddit.com"],
    ["search", "bing.com"],
    ["search", "google.com"],
    ["search", "baidu.com"],
  ]) {
    if (ref.hostname === domain || ref.hostname.endsWith("." + domain))
      return label;
  }
  return "other";
}
const pending = new Set<AbortController>();
// A bounded, memory-only buffer. Never replay actions or persist a payload.
type EventRow = (string | number)[];
type Item = { row: EventRow; done: (ok: boolean) => void };
const buffer: Item[] = [];
let timer: number | undefined;
const pauseKey = key + ".pause";
let until = 0;
let busyDay = -1;
function paused() {
  try {
    return (
      Math.max(until, Number(localStorage.getItem(pauseKey)) || 0) > Date.now()
    );
  } catch {
    return true;
  }
}
function pause(ms?: number) {
  if (choice() !== "yes") return;
  const midnight = (beijingDay() + 1) * 86400000 - 28800000;
  until = Math.max(until, ms ? Date.now() + ms : midnight);
  try {
    localStorage.setItem(pauseKey, String(until));
  } catch {
    /* keep the in-memory pause */
  }
}
function stop() {
  clearTimeout(timer);
  timer = undefined;
  buffer.splice(0).forEach((item) => item.done(false));
  for (const c of pending) c.abort();
  until = 0;
  busyDay = -1;
}
function post(
  area: Area,
  metric: Action | "open" | NoteMetric,
  extra: (string | number)[] = [],
): Promise<boolean> {
  if (choice() !== "yes" || paused()) return Promise.resolve(false);
  if (busyDay === beijingDay() && !["search", "save", "open"].includes(metric))
    return Promise.resolve(false);
  return new Promise((done) => {
    buffer.push({ row: [qa ? "qa" : "live", area, metric, ...extra], done });
    if (buffer.length >= 12 || document.hidden) flush();
    else timer ??= window.setTimeout(flush, 900);
  });
}
function flush() {
  clearTimeout(timer);
  timer = undefined;
  const batch = buffer.splice(0);
  if (!batch.length) return;
  if (
    choice() !== "yes" ||
    paused() ||
    pending.size >= 2 ||
    (noteChoice() !== "yes" &&
      batch.some(({ row }) => /^(note_|forum_)/.test(String(row[2]))))
  ) {
    batch.forEach((item) => item.done(false));
    return;
  }
  void transmit(batch.map((item) => item.row)).then((ok) =>
    batch.forEach((item) => item.done(ok)),
  );
}
window.addEventListener("pagehide", flush);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) flush();
});

async function transmit(rows: EventRow[]) {
  const c = new AbortController();
  pending.add(c);
  const timer = setTimeout(() => c.abort(), 5000);
  try {
    const res = await fetch("https://applymentor-web.pages.dev/v1/usage", {
      method: "POST",
      body: JSON.stringify(rows.length === 1 ? rows[0] : rows),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      cache: "no-store",
      keepalive: true,
      signal: c.signal,
    });
    if (res.status !== 204) {
      pause(res.status === 429 ? undefined : 15 * 60000);
      return false;
    }
    const hint = res.headers.get("X-Usage-Pressure");
    if (hint === "high") pause();
    else if (hint === "busy") busyDay = beijingDay();
    return true;
  } catch {
    pause(15 * 60000);
    return false;
  } finally {
    clearTimeout(timer);
    pending.delete(c);
  }
}
// Only the date of each first action stays here. No browser identifier is sent.
const beijingDay = () => Math.floor((Date.now() + 28800000) / 86400000);
let queue = Promise.resolve();
function measured(area: Area, action: Action) {
  if (choice() !== "yes") return;
  if (area !== "recruit" || (action !== "search" && action !== "save")) {
    void post(area, action);
    return;
  }
  const marker = key + "." + action;
  async function run() {
    if (choice() !== "yes") return;
    const day = String(beijingDay());
    const first = localStorage.getItem(marker) !== day;
    if (
      (await post(area, action, first ? ["daily"] : [])) &&
      first &&
      choice() === "yes"
    )
      localStorage.setItem(marker, day);
  }
  if (navigator.locks)
    void navigator.locks.request(marker, run).catch(() => {});
  else queue = queue.then(run).catch(() => {});
}
function opened(area: Area) {
  if (choice() !== "yes") return;
  async function run() {
    if (choice() !== "yes") return;
    const day = beijingDay();
    const [first, last] = (localStorage.getItem(dateKey) || "")
      .split(",")
      .map(Number);
    if (last === day) return post(area, "open");
    const kind = !first ? "first" : day - first === 7 ? "d7" : "again";
    if ((await post(area, "open", [attribution(), kind])) && choice() === "yes")
      localStorage.setItem(dateKey, [first || day, day].join(","));
  }
  // Serialize two tabs opening on the same day without a persistent identifier.
  (navigator.locks ? navigator.locks.request(key, run) : run()).catch(() => {});
}
export default function UsagePanel({
  area,
  zh,
}: {
  area: Area | "community";
  zh: boolean;
}) {
  const t = (en: string, cn: string) => (zh ? cn : en);
  const [state, set] = useState(choice);
  const [notes, setNotes] = useState(noteChoice);
  const [editing, edit] = useState(false);
  const [error, fail] = useState(false);
  useLayoutEffect(() => {
    if (area !== "community") opened(area);
    function update() {
      set(choice());
      setNotes(noteChoice());
      if (choice() !== "yes") stop();
    }
    const remove = listen((action, scope) => {
      if (action === "settings") {
        update();
        edit(true);
        return;
      }
      if (area !== "community" && (!scope || area === scope))
        measured(area, action);
    });
    window.addEventListener("storage", update);
    return () => {
      remove();
      window.removeEventListener("storage", update);
    };
  }, [area]);
  useLayoutEffect(() => {
    if (area !== "community" || state !== "yes" || notes !== "yes") return;
    return connectNotes((role, metric, id) => {
      if (choice() !== "yes" || noteChoice() !== "yes") return;
      void post(role, metric, id === undefined ? [] : [id]);
    });
  }, [area, state, notes]);
  // Older consent covered workspace actions only. Allow users to keep that scope.
  const extend =
    area === "community" && state === "yes" && notes === null && !editing;
  function decide(allow: boolean) {
    try {
      if (allow && blocked()) {
        set("blocked");
        return;
      }
      const was = choice();
      if (!extend) localStorage.setItem(key, allow ? "yes" : "no");
      localStorage.setItem(notesKey, allow ? "yes" : "no");
      setNotes(noteChoice());
      if (!allow && !extend) {
        stop();
        localStorage.removeItem(pauseKey);
        localStorage.removeItem(dateKey);
        localStorage.removeItem(key + ".search");
        localStorage.removeItem(key + ".save");
      }
      if (allow && was !== "yes" && area !== "community") opened(area);
      fail(false);
      set(choice());
      edit(false);
    } catch {
      fail(true);
    }
  }
  if (!editing && !extend && state !== "ask") return null;
  return (
    <section
      className="am-usage am-width"
      aria-label={t("Usage privacy", "使用统计隐私")}
    >
      <div>
        <strong>
          {qa ? t("Test counts · ", "测试计数 · ") : ""}
          {t("Optional usage counts", "自愿参与使用统计")}
        </strong>
        <span>
          {state === "blocked"
            ? t(
                "Blocked by browser privacy or storage settings.",
                "浏览器隐私或存储设置已阻止统计。",
              )
            : t(
                "Count visits, workspace actions and community reading, sharing and feedback by perspective and public note number. No search terms, résumés or feedback text.",
                "统计访问和工作台操作，按求职或猎头视角、公开卡号统计经验阅读与分享。反馈仅计提交成功次数，不传搜索词、简历或反馈内容。",
              )}
        </span>
        <details>
          <summary>{t("Privacy details", "隐私说明")}</summary>
          <p>
            {t(
              "A read means four visible seconds. Copies and GitHub draft clicks are separate. No selected role, outcome or withdrawal code is sent to analytics. This site remembers your choice and the first and last counted dates locally, plus a temporary pause deadline if counters are overloaded. The recruiter workspace flags the first search and first shortlist addition per browser each day. It sends only fixed categories including source, workspace, search success, and day-seven returns. No account, cookies, full URLs or tracking IDs. Cloudflare processes connection metadata including IP, possibly abroad. We store only daily totals and trim to 90 days on the next active day. Turn off under Community → Usage privacy. Past totals cannot be separated.",
              "卡片前台可见 4 秒计阅读，复制与打开 GitHub 草稿分开计。统计不收岗位选择、反馈选项或撤回码。本站在本机记住选择、首次和上次计数日期。遇到限流或故障时还会记住暂停统计的截止时间。猎头端会在本机按天标记首次搜索和首次加入候选名单。仅发固定类别，包括来源、工作台、搜索是否有结果和第七天回访。统计不带账号、Cookie、完整网址或跟踪编号。Cloudflare 处理 IP 等连接信息，可能跨境。项目只存每日合计，在下一个有数据的日期清理超过 90 天的记录。可在「互动 → 使用统计隐私」关闭。已合并的计数无法单独撤回。",
            )}
          </p>
        </details>
        {error && (
          <p role="alert">
            {t("Could not save your preference.", "无法保存选择。")}
          </p>
        )}
      </div>
      <div>
        {(state === "ask" ||
          state === "no" ||
          (state === "yes" && notes !== "yes")) && (
          <button type="button" onClick={() => decide(true)}>
            {state === "yes"
              ? t("Include community", "同意增加广场统计")
              : t("Allow counts", "同意统计")}
          </button>
        )}
        {state !== "no" && (
          <button type="button" onClick={() => decide(false)}>
            {extend
              ? t("Keep previous scope", "仅保留原统计")
              : state === "yes" || state === "blocked"
                ? t("Turn off", "关闭统计")
                : t("No thanks", "不用了")}
          </button>
        )}
        {editing && (
          <button type="button" onClick={() => edit(false)}>
            {t("Close", "关闭")}
          </button>
        )}
      </div>
    </section>
  );
}
