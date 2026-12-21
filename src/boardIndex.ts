import { updateChecks } from "./applicationRank";
import { hosted } from "./usage";
import { hkCity, mainland, titleMatch } from "./jobMarkets";
import { detectTopic } from "./webJobs";
import type { Hit } from "./jobSearch";

type BoardJob = {
  checked: string;
  posted: string;
  until: string;
  title: string;
  company: string;
  city: string;
  url: string;
};
export type Feed = { checked: string; jobs: BoardJob[]; applicationChecks?: unknown };
declare const __PUBLIC_BOARD_JOBS__: Feed | null;
const hour = 3600000;
let latest =
  typeof __PUBLIC_BOARD_JOBS__ === "undefined" ? null : __PUBLIC_BOARD_JOBS__;
updateChecks(latest?.applicationChecks);
// A slow or failed employer chunk must not remove a listing the user just saw.
// An older shell can load newer JS. Never mix verification generations.
const early = (globalThis as typeof globalThis & { __amFirstBoard?: Feed }).__amFirstBoard;
if (latest && early && latest.checked === early.checked && Array.isArray(early.jobs)) {
  const known = new Set(latest.jobs.map((j) => j.url));
  const jobs = [...latest.jobs, ...early.jobs.filter((j) => !known.has(j.url))];
  if (jobs.length <= 192) latest = { ...latest, jobs };
}
let inflight: Promise<void> | undefined;
let retry = 0;

export function matches(
  feed: Feed | null,
  term: string,
  city: string,
  now: number,
): Hit[] {
  const target = hkCity(city) ? "香港" : mainland(city)?.cn;
  const hits: Hit[] = [];
  if (!target || !feed || !Array.isArray(feed.jobs) || feed.jobs.length > 192)
    return hits;
  const seen = new Set<string>();
  for (const row of feed.jobs) {
    if (
      !row ||
      row.city !== target ||
      typeof row.url !== "string" ||
      row.url.length > 500 ||
      typeof row.company !== "string" ||
      !row.company ||
      row.company.length > 100 ||
      typeof row.title !== "string" ||
      !row.title ||
      row.title.length > 150 ||
      seen.has(row.url) ||
      titleMatch(term, row.title) !== 2
    )
      continue;
    if (
      typeof row.checked !== "string" ||
      typeof row.until !== "string" ||
      typeof row.posted !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(row.posted)
    )
      continue;
    const checked = Date.parse(row.checked);
    if (!(Date.parse(row.posted + "T00:00:00+08:00") <= checked)) continue;
    const until = Date.parse(row.until);
    if (!(
      checked <= now + 300000 &&
      now < until &&
      until <= checked + 30 * hour
    ))
      continue;
    const allowed =
      target === "香港"
        ? (row.company === "Hays" &&
            /^https:\/\/www\.hays\.com\.hk\/job-detail\/[a-z0-9%-]+_\d{5,12}$/.test(
              row.url,
            )) ||
          (row.company === "Michael Page" &&
            /^https:\/\/www\.michaelpage\.com\.hk\/job-detail\/[a-z0-9-]+\/ref\/jn-\d{6}-\d+$/.test(
              row.url,
            ))
        : /^https:\/\/www\.liepin\.com\/job\/\d{5,14}\.shtml$/.test(row.url);
    if (!allowed) continue;
    seen.add(row.url);
    hits.push({
      title: row.title,
      company: row.company,
      city: row.city,
      url: row.url,
      summary: "",
      english: "",
      topic: detectTopic(row.title),
      related: false,
      indexed: row.checked.slice(0, 10),
      ageMinutes: null,
      boardCheckedAt: checked,
      boardUntil: until,
      posted: row.posted,
    });
  }
  // Keep campus-only listings visible after unrestricted roles.
  const campus = (hit: Hit) =>
    Number(/校招|应届|实习|internship|graduate programme/i.test(hit.title));
  return hits.sort((a, b) => campus(a) - campus(b));
}

// Only hydrate the same build. Never replace a newer refresh with a lazy chunk.
export function expandBoardIndex(feed: Feed | null) {
  if (feed && latest && feed.checked === latest.checked && feed.jobs.length <= 192)
    latest = feed;
}

export const boardMatches = (term: string, city: string) =>
  matches(latest, term, city, Date.now());

// Same fixed public feed for every query. Never block local matches on Cloudflare.
export function refreshBoardIndex() {
  if (!hosted || !navigator.onLine) return;
  if (inflight) return inflight;
  if (Date.now() < retry) return;
  const time = latest && Date.parse(latest.checked);
  if (time && Date.now() >= time && Date.now() - time < 20 * hour) return;
  retry = Date.now() + 5 * 60000;
  inflight = (async () => {
    const mirror = location.hostname === "applymentor-web.pages.dev";
    const path = mirror ? "/v1/board-jobs" : "./live/board-jobs.json";
    for (const file of mirror
      ? [path, "https://fangnster.github.io/applymentor/live/board-jobs.json"]
      : [path]) {
      try {
        const r = await fetch(file, {
          credentials: "omit",
          referrerPolicy: "no-referrer",
          redirect: "error",
          signal: AbortSignal.timeout(1800),
        });
        if (!r.ok) continue;
        const feed = await r.json();
        const checked = Date.parse(feed?.checked);
        const age = Date.now() - checked;
        if (
          !(age >= -300000 && age < 30 * hour) ||
          !Array.isArray(feed.jobs) ||
          feed.jobs.length > 192 ||
          (time && time > checked)
        )
          continue;
        updateChecks(feed.applicationChecks);
        latest = feed;
        retry = Date.now() + 30 * 60000;
        return;
      } catch {
        /* Scheduled data is optional. Keep direct search independent. */
      }
    }
  })().finally(() => {
    inflight = undefined;
  });
  return inflight;
}
