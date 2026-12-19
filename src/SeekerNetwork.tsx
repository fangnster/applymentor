import { domestic } from "./jobMarkets";
import { boardName, isListLink } from "./domesticJobs";
import React, { useState, useEffect } from "react";
import { ExternalLink, Wifi } from "lucide-react";
import { employerName, type T, validRecords } from "./webJobs";
import {
  safeQuery,
  inHK,
  publicPosting,
  type SearchResult,
} from "./jobSearch";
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
// Only load these secondary controls when expanded. Employer requests
// should start on submit without waiting for any additional script.
const Extras = React.lazy<typeof import("./SearchExtras").default>(() => import("./SearchExtras").catch(() => ({
  default: ({t}: {t:T}) => <p role="alert">{t("Reload to retry.", "请刷新后重试。")}</p>,
})));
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
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (expand) setOpen(true);
  }, [expand]);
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
      {open && <React.Suspense fallback={t("Loading…","正在加载…")}>
        <Extras t={t} term={term} city={city} />
      </React.Suspense>}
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
  const [open, setOpen] = useState(false);
  return (
    <details className="ws-other" open={open} onToggle={e => setOpen(e.currentTarget.open)}>
      <summary>
        <ExternalLink />{" "}
        {t(
          "More job sites · Mainland China, Hong Kong & overseas",
          "更多招聘网站 · 中国大陆、香港和海外",
        )}
      </summary>
      {open && <React.Suspense fallback={t("Loading…","正在加载…")}>
        <Extras sites t={t} term={term} city={city} />
      </React.Suspense>}
    </details>
  );
}
