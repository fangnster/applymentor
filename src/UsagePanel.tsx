import { increments, receipt } from "../analytics/events.js";
import React, { useState, useLayoutEffect } from "react";
import {
  listen,
  consumeHomeLink,
  forgetFlow,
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
const stepsKey = key + ".steps";
const channelKey = key + ".channels";
function channelChoice() {
  try {
    return localStorage.getItem(channelKey);
  } catch {
    return "no";
  }
}
const progressKey = key + ".progress";
function stepChoice() {
  try {
    return localStorage.getItem(stepsKey);
  } catch {
    return "no";
  }
}
function enabledDay() {
  return choice() === "yes" && stepChoice() === "yes"
    ? beijingDay()
    : undefined;
}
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
// Never copy arbitrary campaign values, referrer paths or local storage strings
// into a request. Prefer an explicit public channel over browser hints.
const campaigns = [
  "github",
  "profile",
  "linkedin",
  "v2ex",
  "devto",
  "juejin",
  "eleduck",
  "x",
  "2ai",
  "ai55",
  "atb",
  "maimai",
  "reddit",
  "class",
  "phd",
];
const labels = new Set([...campaigns, "direct", "search", "other"]);
function attribution() {
  const tags = new URLSearchParams(location.search).getAll("utm_source");
  const tag = tags.length === 1 ? tags[0].toLowerCase() : "";
  if (campaigns.includes(tag)) return tag;
  if (!document.referrer) return "direct";
  let ref: URL;
  try {
    ref = new URL(document.referrer);
  } catch {
    return "direct";
  }
  if (
    ref.hostname === "fangnster.pages.dev" ||
    (ref.hostname === "fangnster.github.io" &&
      !/^\/applymentor(?:\/|$)/i.test(ref.pathname) &&
      (ref.origin === location.origin || ref.pathname !== "/"))
  )
    return "profile";
  // The backup receives only the origin on most cross-site navigations.
  if (
    ref.origin === location.origin ||
    ref.hostname === "fangnster.github.io" ||
    ref.hostname === "applymentor-web.pages.dev"
  )
    return "direct";
  for (const [label, domain] of [
    ["github", "github.com"],
    ["linkedin", "linkedin.com"],
    ["linkedin", "lnkd.in"],
    ["v2ex", "v2ex.com"],
    ["devto", "dev.to"],
    ["juejin", "juejin.cn"],
    ["eleduck", "eleduck.com"],
    ["x", "x.com"],
    ["x", "twitter.com"],
    ["x", "t.co"],
    ["2ai", "2ai.tools"],
    ["ai55", "ai55.cc"],
    ["atb", "newsweekly.aitobox.com"],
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
// Only the fixed, anonymous counter tuples are eligible for delivery.
type EventRow = (string | number)[];
type Metric = Action | "open" | NoteMetric;
type Item = {
  area: Area;
  metric: Metric;
  extra: EventRow;
  day: number;
  flow: boolean;
  viaHome: boolean;
  channelAllowed: boolean;
  source?: string;
};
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
let generation = 0;
function stop() {
  generation++;
  forgetFlow();
  clearTimeout(timer);
  timer = undefined;
  buffer.length = 0;
  clearTimeout(retryTimer);
  try {
    for (const name of queued()) localStorage.removeItem(name);
  } catch {
    /* storage unavailable */
  }
  for (const c of pending) c.abort();
  until = 0;
  busyDay = -1;
}
const beijingDay = () => Math.floor((Date.now() + 28800000) / 86400000);
type Progress = { day: number; home?: boolean; source?: string } & Partial<
  Record<
    "recruit" | "seeker",
    {
      via: "flow_home" | "flow_other";
      step: "open" | "search" | "result" | "save";
    }
  >
>;
function progress(day: number): Progress {
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey) || "null");
    if (saved?.day === day) return saved;
  } catch {
    /* fail closed on missing prerequisites */
  }
  return { day };
}
// Only the first ordered transition for each side can add a counter.
// The first entrance fixes the source even if the user switches tabs later.
function advance(state: Progress, { area, metric, viaHome }: Item) {
  if (area === "home") {
    if (state.home || metric !== "open") return;
    state.home = true;
    return "flow_home";
  }
  const at = state[area];
  if (metric === "open" && !at) {
    const via = viaHome && state.home === true ? "flow_home" : "flow_other";
    state[area] = { via, step: "open" };
    return via;
  }
  if (!at || (at.via !== "flow_home" && at.via !== "flow_other")) return;
  if (
    (metric === "search" && at.step === "open") ||
    (metric === "result" && at.step === "search") ||
    (metric === "save" && at.step === "result")
  ) {
    at.step = metric;
    return at.via;
  }
}
function post(
  area: Area,
  metric: Metric,
  extra: EventRow = [],
  linked = false,
  viaHome = false,
) {
  if (choice() !== "yes" || quotaPaused()) return;
  if (
    busyDay === beijingDay() &&
    !["search", "save", "open", "result"].includes(metric)
  )
    return;
  buffer.push({
    area,
    metric,
    extra,
    day: beijingDay(),
    flow: linked && enabledDay() !== undefined,
    viaHome,
    channelAllowed: channelChoice() === "yes",
    source: metric === "open" ? attribution() : undefined,
  });
  // A tab can be destroyed without pagehide. A successful save must
  // reach storage before the click handler returns, even with a busy lock.
  if (metric === "save" || buffer.length >= 12 || document.hidden) seal();
  else timer ??= window.setTimeout(flush, 900);
}

// At most 24 unconfirmed batches. Each token belongs to one immutable
// delivery only. A lost response must never generate a different token.
const prefix = key + ".outbox.";
const inFlight = new Set<string>();
let retryTimer: number | undefined;
function queued() {
  const names: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const name = localStorage.key(i);
    if (name?.startsWith(prefix)) names.push(name);
  }
  return names;
}
function quotaPaused() {
  try {
    return (
      paused() &&
      Number(localStorage.getItem(pauseKey)) >=
        (beijingDay() + 1) * 86400000 - 28800000
    );
  } catch {
    return true;
  }
}
function permitted(rows: EventRow[]) {
  return (
    Array.isArray(rows) &&
    rows.length > 0 &&
    rows.length <= 12 &&
    rows.every((row) => {
      if (!increments(row) || row[0] !== (qa ? "qa" : "live")) return false;
      if (/^(note_|forum_)/.test(String(row[2])) && noteChoice() !== "yes")
        return false;
      const flag = String(row.at(-1));
      return (
        !flag.startsWith("flow_") ||
        (stepChoice() === "yes" &&
          (!flag.includes(":") || channelChoice() === "yes"))
      );
    })
  );
}
function deliver(name: string, body: string) {
  if (inFlight.has(name) || choice() !== "yes" || paused()) return;
  inFlight.add(name);
  void transmit(body)
    .then((ack) => {
      if (ack && localStorage.getItem(name) === body)
        localStorage.removeItem(name);
    })
    .catch(() => {})
    .finally(() => {
      inFlight.delete(name);
      scheduleRetry();
    });
}
function scheduleRetry() {
  clearTimeout(retryTimer);
  try {
    if (choice() !== "yes" || !queued().length) return;
    const wait = Math.max(
      15000,
      Number(localStorage.getItem(pauseKey) || 0) - Date.now() + 100,
    );
    retryTimer = window.setTimeout(restore, Math.min(wait, 86400000));
  } catch {
    /* storage unavailable */
  }
}
function restore() {
  try {
    if (choice() !== "yes") {
      stop();
      return;
    }
    const day = beijingDay();
    for (const name of queued()) {
      const body = localStorage.getItem(name);
      if (!body) continue;
      try {
        const envelope = JSON.parse(body);
        const [date, id, rows] = envelope;
        if (
          Array.isArray(envelope) &&
          envelope.length === 3 &&
          (date === day || date === day - 1) &&
          receipt(id) &&
          name === prefix + id &&
          permitted(rows) &&
          JSON.stringify(envelope) === body
        ) {
          if (inFlight.size < 4) deliver(name, body);
          continue;
        }
      } catch {
        /* discard malformed records without transmitting them */
      }
      localStorage.removeItem(name);
    }
    scheduleRetry();
  } catch {
    /* no impact on workspace */
  }
}

// Serialize scheduled batches across tabs without holding a lock for I/O.
// On unload a browser may destroy the document before a lock promise runs.
// Consume the same buffer synchronously there. A later lock sees it empty.
function flush() {
  if (!buffer.length) return;
  if (navigator.locks) void navigator.locks.request(key, seal).catch(seal);
  else seal();
}
function seal() {
  clearTimeout(timer);
  timer = undefined;
  const batch = buffer.splice(0);
  if (!batch.length || choice() !== "yes" || quotaPaused()) return;
  try {
    const day = beijingDay();
    const steps = enabledDay() === day ? progress(day) : undefined;
    const writes = new Map<string, string>();
    const rows: EventRow[] = [];
    for (const item of batch) {
      const { area, metric, extra } = item;
      if (item.day !== day) continue;
      if (/^(note_|forum_)/.test(metric) && noteChoice() !== "yes") continue;
      const row: EventRow = [qa ? "qa" : "live", area, metric, ...extra];
      const channelAllowed = item.channelAllowed && channelChoice() === "yes";
      if (metric === "open" && !writes.has(dateKey)) {
        const [first, last] = (localStorage.getItem(dateKey) || "")
          .split(",")
          .map(Number);
        if (last !== day) {
          row.push(
            item.source,
            !first ? "first" : day - first === 7 ? "d7" : "again",
          );
          // Start only with the site's first counted visit. Never infer a
          // missing source from a later tab, an old release or a new opt-in.
          if (
            channelAllowed &&
            steps &&
            item.flow &&
            !steps.home &&
            !steps.seeker &&
            !steps.recruit
          )
            steps.source = item.source;
          writes.set(dateKey, [first || day, day].join(","));
        }
      }
      if (area === "recruit" && (metric === "search" || metric === "save")) {
        const marker = key + "." + metric;
        if (
          !writes.has(marker) &&
          localStorage.getItem(marker) !== String(day)
        ) {
          row.push("daily");
          writes.set(marker, String(day));
        }
      }
      const flag = steps && item.flow && advance(steps, item);
      if (flag) {
        row.push(
          channelAllowed && labels.has(steps.source)
            ? flag + ":" + steps.source
            : flag,
        );
        writes.set(progressKey, JSON.stringify(steps));
      }
      rows.push(row);
    }
    if (!permitted(rows) || queued().length >= 24) return;
    const id = crypto.randomUUID();
    const body = JSON.stringify([day, id, rows]);
    const name = prefix + id;
    // Reserve the daily steps only after the exact retry payload is durable.
    localStorage.setItem(name, body);
    for (const [k, v] of writes) localStorage.setItem(k, v);
    deliver(name, body);
    scheduleRetry();
  } catch {
    /* private storage or quota unavailable: never block a save */
  }
}
window.addEventListener("pagehide", seal);
window.addEventListener("pageshow", (e) => {
  if (e.persisted) restore();
});
window.addEventListener("online", restore);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) seal();
  else restore();
});
restore();

async function transmit(body: string) {
  const version = generation;
  const c = new AbortController();
  pending.add(c);
  const timer = setTimeout(() => c.abort(), 5000);
  try {
    const res = await fetch("https://applymentor-web.pages.dev/v1/usage", {
      method: "POST",
      body,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      cache: "no-store",
      keepalive: true,
      signal: c.signal,
    });
    if (version !== generation) return false;
    if (res.status === 410 || res.status === 400) return true;
    if (res.status !== 204) {
      pause(res.status === 429 ? undefined : 15 * 60000);
      return false;
    }
    const hint = res.headers.get("X-Usage-Pressure");
    if (hint === "high") pause();
    else if (hint === "busy") busyDay = beijingDay();
    return true;
  } catch {
    // Navigation can reject fetch just before pagehide. Don't leave a
    // 15-minute outage marker for the next document in that case.
    const backoff = () => {
      if (version === generation && !document.hidden) {
        pause(15 * 60000);
        scheduleRetry();
      }
    };
    if (c.signal.aborted) backoff();
    else window.setTimeout(backoff, 250);
    return false;
  } finally {
    clearTimeout(timer);
    pending.delete(c);
  }
}
function opened(area: Area) {
  post(area, "open", [], true, consumeHomeLink(area));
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
  const [steps, setSteps] = useState(stepChoice);
  const [channels, setChannels] = useState(channelChoice);
  const [editing, edit] = useState(false);
  const [error, fail] = useState(false);
  useLayoutEffect(() => {
    function update() {
      set(choice());
      setNotes(noteChoice());
      setSteps(stepChoice());
      setChannels(channelChoice());
      if (stepChoice() !== "yes") forgetFlow();
      if (choice() !== "yes") stop();
    }
    const remove = listen((action, scope, linked) => {
      if (action === "settings") {
        update();
        edit(true);
        return;
      }
      if (area !== "community" && (!scope || area === scope))
        post(area, action, [], linked);
    }, enabledDay);
    if (area !== "community" && stepChoice() !== null) opened(area);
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
  const inForum = area === "community";
  const offerChannels = !inForum && steps === "yes";
  const scope = inForum ? notes : offerChannels ? channels : steps;
  const extend = state === "yes" && scope === null && !editing;
  function decide(allow: boolean) {
    try {
      if (allow && blocked()) {
        set("blocked");
        return;
      }
      const was = choice();
      if (!extend) localStorage.setItem(key, allow ? "yes" : "no");
      const all = was !== "yes" || (!extend && !allow);
      if (all || inForum) localStorage.setItem(notesKey, allow ? "yes" : "no");
      if (all || (!inForum && !offerChannels))
        localStorage.setItem(stepsKey, allow ? "yes" : "no");
      if (all || !inForum)
        localStorage.setItem(channelKey, allow ? "yes" : "no");
      setSteps(stepChoice());
      setChannels(channelChoice());
      setNotes(noteChoice());
      if (!allow && !extend) {
        stop();
        localStorage.removeItem(progressKey);
        localStorage.removeItem(pauseKey);
        localStorage.removeItem(dateKey);
        localStorage.removeItem(key + ".search");
        localStorage.removeItem(key + ".save");
      }
      if (!inForum && choice() === "yes" && (was !== "yes" || steps === null))
        opened(area);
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
            : offerChannels && state === "yes" && channels !== "yes"
              ? t(
                  "Also group daily steps by the first channel of the day, such as GitHub? Starts on the next counted day. Only categories, day and a single-use delivery token are sent. You can keep your current settings.",
                  "是否按当天首次访问渠道（如 GitHub）汇总转化？从下一个统计日生效，只发固定类别、日期和一次性批次号。可以保留原设置。",
                )
              : !inForum && state === "yes" && steps !== "yes"
                ? t(
                    "Also count daily steps by first channel from entry to search, results and saving? This browser checks the order locally. Only categories, day and a single-use delivery token are sent. You can keep your earlier settings.",
                    "是否增加按首次来源渠道汇总的每日转化统计？本机判断进入、搜索、看到结果和保存的顺序，只发固定类别、日期和一次性批次号。可保留原设置。",
                  )
                : t(
                    "Count visits, workspace actions, daily steps checked on this device by first channel and community reading, sharing and feedback by perspective and public note number. No search terms, résumés or feedback text.",
                    "统计访问、工作台操作及按首次渠道汇总的每日转化步骤，按求职或猎头视角、公开卡号统计经验阅读与分享。反馈仅计提交成功次数，不传搜索词、简历或反馈内容。",
                  )}
        </span>
        <details>
          <summary>{t("Privacy details", "隐私说明")}</summary>
          <p>
            {t(
              "For daily steps this site stores only the latest counted day, first channel, entry category and furthest step per workspace locally. Only a new save from live results completes a path. A read means four visible seconds. Copies and GitHub draft clicks are separate. No selected role, outcome or withdrawal code is sent to analytics. This site remembers your choice and the first and last counted dates locally, plus a temporary pause deadline if counters are overloaded. The recruiter workspace flags the first search and first shortlist addition per browser each day. Unconfirmed counts are kept locally for retry through the next Beijing day. Each batch sends fixed categories, a day and a random receipt number. No account, cookies, full URLs or tracking IDs. Cloudflare processes connection metadata including IP, possibly abroad. On active days we remove receipts older than yesterday and daily totals older than 90 days. Turn off under Community → Usage privacy. Past totals cannot be separated.",
              "每日转化在本站本机仅记最近一个统计日、首次来源类别及两个工作台的入口类别和最远一步，只有从新搜索结果中成功新增收藏或入选才算完成。卡片前台可见 4 秒计阅读，复制与打开 GitHub 草稿分开计。统计不收岗位选择、反馈选项或撤回码。本站在本机记住选择、首次和上次计数日期。遇到限流或故障时还会记住暂停统计的截止时间。猎头端会在本机按天标记首次搜索和首次加入候选名单。未确认的统计会在本机暂存，最迟补发至北京时间次日。每批仅发固定类别、统计日和随机回执号。统计不带账号、Cookie、完整网址或跟踪编号。Cloudflare 处理 IP 等连接信息，可能跨境。后台在有数据的日期清理前天及更早的回执和超过 90 天的每日合计。可在「互动 → 使用统计隐私」关闭。已合并的计数无法单独撤回。",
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
          (state === "yes" && scope !== "yes")) && (
          <button type="button" onClick={() => decide(true)}>
            {state === "yes"
              ? inForum
                ? t("Include community", "同意增加广场统计")
                : offerChannels
                  ? t("Include channels", "同意增加渠道统计")
                  : t("Include daily steps", "同意增加转化统计")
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
