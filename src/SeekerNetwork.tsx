import { ToolButton } from "./ToolEntry";
import { mainlandLinks, domestic } from "./jobMarkets";
import { boardName, isListLink } from "./domesticJobs";
import React, { useState, useRef, useEffect } from "react";
import { ExternalLink, Wifi } from "lucide-react";
import { employerName, type T, searchTerm, origin, validRecords } from "./webJobs";
import {
  safeQuery,
  inHK,
  indexUrl,
  publicPosting,
  type SearchResult,
} from "./jobSearch";
import { defaults, endpoint } from "./seekerModels";
export const cacheKey = "applymentor.web.seeker.lastSearch.v1";
export type Snapshot = {
  time: number;
  term: string;
  city: string;
  site: string;
  refresh?: boolean;
  partial?: boolean;
  result: SearchResult;
};
export function remember(s: Snapshot) {
  try {
    const text = JSON.stringify(s);
    if (text.length > 350000) return false;
    localStorage.setItem(cacheKey, text);
    return true;
  } catch {
    return false;
  }
}
export function recent(): Snapshot | null {
  try {
    const raw = localStorage.getItem(cacheKey);
    if (!raw || raw.length > 350000) return null;
    const s = JSON.parse(raw);
    if (Number.isSafeInteger(s.time) && s.time < Date.now() - 7 * 86400000) {
      localStorage.removeItem(cacheKey);
      return null;
    }
    const sources = new Set(["LinkedIn", "JobsDB", "Employer", ...domestic]);
    if (
      (s.result.indexFailed !== undefined && typeof s.result.indexFailed !== "boolean") ||
      (s.result.linkedinIssue !== undefined &&
        !["network", "timeout"].includes(s.result.linkedinIssue)) ||
      (s.result.rateLimited !== undefined &&
        typeof s.result.rateLimited !== "boolean") ||
      (s.result.maimaiPages !== undefined &&
        (!Number.isSafeInteger(s.result.maimaiPages) ||
          s.result.maimaiPages < 1 ||
          s.result.maimaiPages > 1000)) ||
      (s.result.maimaiNext !== undefined &&
        (!Number.isSafeInteger(s.result.maimaiNext) ||
          s.result.maimaiNext < 2 ||
          s.result.maimaiNext > 1000)) ||
      (s.partial !== undefined && typeof s.partial !== "boolean") ||
      (s.refresh !== undefined && typeof s.refresh !== "boolean") ||
      !Number.isSafeInteger(s.time) ||
      s.time > Date.now() + 60000 ||
      ![s.term, s.city, s.site].every(
        (x) => typeof x === "string" && x.length <= 100,
      ) ||
      !safeQuery(s.term, s.city) ||
      (s.site && !sources.has(s.site)) ||
      !Array.isArray(s.result.hits) ||
      !s.result.hits.length ||
      ![s.result.searched, s.result.unavailable].every(
        (a) => Array.isArray(a) && a.every((x) => sources.has(x)),
      )
    )
      return null;
    s.result.hits = s.result.hits.filter(
      (j) =>
        j.cachedAt === undefined ||
        (Number.isSafeInteger(j.cachedAt) &&
          j.cachedAt <= s.time &&
          j.cachedAt >= Date.now() - 7 * 86400000),
    );
    if (!s.result.hits.length) return null;
    const jobs = s.result.hits.map((j, i) => ({
      ...j,
      id: "cache-" + i,
      note: "",
      stage: 0,
      next: "",
      applied: "",
      answers: ["", "", ""],
      cv: "",
    }));
    if (
      !validRecords({ resume: "", jobs }) ||
      !jobs.every(
        (j) =>
          (publicPosting(j.url) || !!employerName(j.url) ||
            (!j.url && !!j.listUrl && isListLink(j.listUrl))) &&
          sources.has(boardName(j)) &&
          typeof j.indexed === "string" &&
          /^\d{4}-\d\d-\d\d$/.test(j.indexed) &&
          typeof j.related === "boolean" &&
          (j.ageMinutes === null || Number.isFinite(j.ageMinutes)),
      )
    )
      return null;
    return s;
  } catch {
    return null;
  }
}
type Diagnostic = "ok" | "limit" | "unknown" | "failed";
async function probe(url: string, signal: AbortSignal): Promise<Diagnostic> {
  try {
    const search = url === indexUrl;
    const r = await fetch(url, {
      method: "POST",
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      redirect: "error",
      signal,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: search
        ? JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "tools/list",
            params: {},
          })
        : "{}",
    });
    if (r.status === 429) return "limit";
    if (search)
      return r.ok && (await r.text()).includes("web_fetch") ? "ok" : "unknown";
    // An unauthenticated empty request should stop at the authentication check.
    if (r.status === 401) return "ok";
    if (r.status === 400 && url.includes("dashscope.aliyuncs.com")) {
      const detail = await r.json();
      if (/must provide a model parameter/i.test(detail?.error?.message || ""))
        return "ok";
    }
    return "unknown";
  } catch {
    return "failed";
  }
}
export function NetworkPanel({
  t,
  term,
  city,
  expand,
}: {
  t: T;
  term: string;
  city: string;
  expand: boolean;
}) {
  const [open, setOpen] = useState(false),
    [states, setStates] = useState<Diagnostic[]>([]),
    [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (expand) setOpen(true);
  }, [expand]);
  const services = [
    [t("Search · Parallel", "搜索 · Parallel"), indexUrl],
    ["DeepSeek", endpoint(defaults)],
    [
      t("Qwen · Beijing", "通义千问 · 北京"),
      endpoint({ ...defaults, provider: "qwen" }),
    ],
  ];
  async function check() {
    if (busy) return;
    const ctrl = new AbortController();
    abort.current = ctrl;
    setBusy(true);
    setStates([]);
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      setStates(
        await Promise.all(services.map(([, url]) => probe(url, ctrl.signal))),
      );
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  }
  const labels = {
    ok: t("Reachable", "可连接"),
    limit: t("Rate limited", "已限流"),
    failed: t("Unreachable or browser blocked", "无法连接或浏览器受限"),
    unknown: t("Responded, check service", "有响应，请核对服务"),
  };
  const q = safeQuery(term, city) ? searchTerm(term) : "";
  const links = [
    [
      t("Bank of China (HK)", "中银香港"),
      "https://careers.pageuppeople.com/798/cw/en/search/?search-keyword=" +
        encodeURIComponent(q),
    ],
    [t("HSBC", "汇丰银行"), "https://portal.careers.hsbc.com/careers"],
    [
      t("AIA Hong Kong", "友邦香港"),
      t(
        "https://www.aia.com.hk/en/about-aia/careers",
        "https://www.aia.com.hk/zh-cn/about-aia/careers",
      ),
    ],
  ];
  return (
    <details
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
      className="ws-connect"
    >
      <summary>
        <Wifi />{" "}
        {t(
          inHK(city)
            ? "Check connection · Hong Kong employer sites"
            : "Check connection",
          inHK(city) ? "检测网络 · 香港雇主直招" : "检测网络",
        )}
      </summary>
      <div className="ws-tools">
        <button type="button" disabled={busy} onClick={check}>
          {busy
            ? t("Testing…", "检测中…")
            : t("Check connection", "检测当前网络")}
        </button>
        <small>
          {t(
            "Checks the search service and both model endpoints. No key, résumé or model inference. Reachability does not guarantee job access.",
            "仅探测搜索和两个模型接口，不带密钥、简历，不生成回答。连通不代表原站能投递。",
          )}
        </small>
      </div>
      {states.length > 0 && (
        <div role="status" className="ws-tools">
          {states.map((v, i) => (
            <span className="ws-tag" key={i}>
              {services[i][0]} · {labels[v]}
            </span>
          ))}
        </div>
      )}
      {inHK(city) && (
        <>
          <p>
            {t(
              "If the boards are unavailable, try employer sites. The Bank of China link includes your search term. Check for open positions there.",
              "原站打不开时，可直接查雇主官网。中银香港链接带上当前职位词，其他入口请在官网搜索。",
            )}
          </p>
          <div className="ws-tools">
            {links.map(([label, href]) => (
              <a key={href} href={href} target="_blank" rel="noreferrer">
                {label} <ExternalLink />
              </a>
            ))}
          </div>
        </>
      )}
    </details>
  );
}

// These links never enter the index reader. The user chooses whether to leave the app.
export function OtherBoards({
  term,
  city,
  t,
}: {
  term: string;
  city: string;
  t: T;
}) {
  const safe = safeQuery(term, city);
  const cn = term
    .trim()
    .replace(/^香港\s*/, "")
    .replace(/^credit analyst$/i, "信用分析师");
  const key = encodeURIComponent(cn);
  const en = searchTerm(term);
  const slug = encodeURIComponent(
    en
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, ""),
  );
  const mainland = [
    ...mainlandLinks(term, city),
    ["智联招聘", "https://sou.zhaopin.com/?kw=" + key],
  ];
  const international = [
    [
      "Indeed",
      "https://" +
        (inHK(city) ? "hk" : "www") +
        ".indeed.com/jobs?" +
        new URLSearchParams({
          q: en,
          l: inHK(city) ? "Hong Kong" : city.trim(),
        }),
    ],
    [
      "eFinancialCareers · HK",
      "https://www.efinancialcareers.hk/" +
        (slug ? "jobs/" + slug + "/in-hong-kong" : ""),
    ],
    ["SEEK · AU", "https://www.seek.com.au/" + (slug ? slug + "-jobs" : "")],
  ];
  return (
    <details className="ws-other">
      <summary>
        <ExternalLink />{" "}
        {t(
          "More job sites · Mainland China, Hong Kong & overseas",
          "更多招聘网站 · 中国大陆、香港和海外",
        )}
      </summary>
      {!safe ? (
        <p>
          {t(
            "Enter only a job title and location to open job sites.",
            "请只输入职位和地点，去掉网址及联系方式。",
          )}
        </p>
      ) : (
        <>
          <small>
            {t(
              "Maimai opens its public city list for supported mainland cities. Other sites receive job keywords where supported. Check the city there. A site may require sign-in or verification. Use Add a posting to save a role here.",
              "脉脉打开公开列表，支持的大陆城市可直接筛选。其他网站按支持情况带上职位词和地点。请在原站确认城市，部分网站需登录或验证。看中后回到这里点「粘贴职位」保存。",
            )}
          </small>
          {[mainland, international].map((list, i) => (
            <div className="ws-tools" key={i}>
              <b>
                {i
                  ? t("Hong Kong & overseas", "香港及海外")
                  : t("Mainland China", "中国大陆")}
              </b>
              {list.map(([name, url]) => (
                <a href={url} key={name} target="_blank" rel="noreferrer">
                  {name === "脉脉" ? t("Maimai", "脉脉") : name}
                  <ExternalLink />
                </a>
              ))}
            </div>
          ))}
          <ToolButton t={t} topic="sites">{t("More employer and research job boards", "更多企业与科研招聘网站")}</ToolButton>
        </>
      )}
    </details>
  );
}
