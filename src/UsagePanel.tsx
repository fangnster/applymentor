import React, { useState, useLayoutEffect } from "react";
import { listen, type Area, type Action } from "./usage";
import "./usage.css";

// Only a test query can select QA. No campaign value, URL or browser ID is sent.
const qa = new URLSearchParams(location.search).get("am_test") === "1";
const key = "applymentor.usage.v1" + (qa ? ".qa" : "");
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
function stop() {
  for (const c of pending) c.abort();
}
async function post(area: Area, metric: Action | "open", extra: string[] = []) {
  if (choice() !== "yes") return false;
  const c = new AbortController();
  pending.add(c);
  const timer = setTimeout(() => c.abort(), 5000);
  try {
    const res = await fetch("https://applymentor-web.pages.dev/v1/usage", {
      method: "POST",
      body: JSON.stringify([qa ? "qa" : "live", area, metric, ...extra]),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      cache: "no-store",
      keepalive: true,
      signal: c.signal,
    });
    return res.status === 204;
  } catch {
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
export default function UsagePanel({ area, zh }: { area: Area; zh: boolean }) {
  const t = (en: string, cn: string) => (zh ? cn : en);
  const [state, set] = useState(choice);
  const [editing, edit] = useState(false);
  const [error, fail] = useState(false);
  useLayoutEffect(() => {
    opened(area);
    function update() {
      set(choice());
      if (choice() !== "yes") stop();
    }
    const remove = listen((action, scope) => {
      if (action === "settings") {
        update();
        edit(true);
        return;
      }
      if (!scope || area === scope) measured(area, action);
    });
    window.addEventListener("storage", update);
    return () => {
      remove();
      window.removeEventListener("storage", update);
    };
  }, [area]);
  function decide(allow: boolean) {
    try {
      if (allow && blocked()) {
        set("blocked");
        return;
      }
      const was = choice();
      localStorage.setItem(key, allow ? "yes" : "no");
      if (!allow) {
        stop();
        localStorage.removeItem(dateKey);
        localStorage.removeItem(key + ".search");
        localStorage.removeItem(key + ".save");
      }
      if (allow && was !== "yes") opened(area);
      fail(false);
      set(choice());
      edit(false);
    } catch {
      fail(true);
    }
  }
  if (!editing && state !== "ask") return null;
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
                "Count visits, searches, saves and support clicks. No search terms, résumés or candidate details.",
                "只统计访问、搜索、保存和支持按钮次数，不传搜索词、简历或人选资料。",
              )}
        </span>
        <details>
          <summary>{t("Privacy details", "隐私说明")}</summary>
          <p>
            {t(
              "This site remembers your choice and the first and last counted dates locally. The recruiter workspace flags the first search and first shortlist addition per browser each day. It sends only fixed categories including source, workspace, search success, and day-seven returns. No account, cookies, full URLs or tracking IDs. Cloudflare processes connection metadata including IP, possibly abroad. We store only daily totals and trim to 90 days on the next active day. Turn off under Community → Usage privacy. Past totals cannot be separated.",
              "本站在本机记住选择、首次和上次计数日期。猎头端会在本机按天标记首次搜索和首次加入候选名单。仅发固定类别，包括来源、工作台、搜索是否有结果和第七天回访。统计不带账号、Cookie、完整网址或跟踪编号。Cloudflare 处理 IP 等连接信息，可能跨境。项目只存每日合计，在下一个有数据的日期清理超过 90 天的记录。可在「互动 → 使用统计隐私」关闭。已合并的计数无法单独撤回。",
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
        {state !== "blocked" && state !== "yes" && (
          <button type="button" onClick={() => decide(true)}>
            {t("Allow counts", "同意统计")}
          </button>
        )}
        {state !== "no" && (
          <button type="button" onClick={() => decide(false)}>
            {state === "yes" || state === "blocked"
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
