import type { Hit } from "./jobSearch";
import {
  applicationChecks,
  lifetime,
  validChecks,
  type Check,
} from "./applicationChecks.ts";

export type Report = { at: number; result: "opened" | "failed" };
const day = 86400000;
const observations = new Map<string, Check>(
  applicationChecks.map((c) => [c.key, c]),
);
const scheduled = new Map<string, Check>();
export function updateChecks(rows: unknown, now = Date.now()) {
  for (const c of validChecks(rows, now)) {
    if (
      Date.parse(c.checked) >
      Date.parse(scheduled.get(c.key)?.checked || "1970-01-01")
    )
      scheduled.set(c.key, c);
  }
}
function checkFor(job: Hit, now: number) {
  const key =
    mailbox.test(job.url) &&
    job.url.split("posno=")[1].replaceAll("%2F", "/").length <= 60
      ? "ccb/contact"
      : requisition(job.url);
  const manual = observations.get(key),
    auto = scheduled.get(key);
  const check =
    auto && (!manual || Date.parse(auto.checked) > Date.parse(manual.checked))
      ? auto
      : manual;
  if (!check) return;
  const at = Date.parse(check.checked),
    expires = at + lifetime(check);
  if (at <= now && expires > now)
    return { check, expires, automatic: check === auto };
}

// Match the public CCB Asia job detail route only. The bank publishes a
// recruitment contact for this board, not a promise to accept a résumé.
const mailbox =
  /^https:\/\/online\.asia\.ccb\.com\/PersonalHKWeb\/careeropportunity\/actGetCareerJobList\.do\?lang=english&posno=[A-Z0-9-]+(?:%2F[A-Z0-9-]+)*$/;

// Employers may edit a title slug. Keep the hiring site and tenant in
// the key so identical job numbers at different employers never collide.
function requisition(url: string) {
  const page =
    /^https:\/\/careers\.pageuppeople\.com\/798\/cw\/en\/job\/(\d{5,10})\/[a-z0-9-]+$/.exec(
      url,
    );
  if (page) return "pageup/798/" + page[1];
  const wd =
    /^https:\/\/([a-z0-9-]+\.wd\d+\.myworkdayjobs\.com)\/(?:en-US\/)?([\w-]+)\/job\/[\w,.-]+\/[\w.,&()%-]+_([a-zA-Z0-9-]+)$/.exec(
      url,
    );
  return wd ? wd[1] + "/" + wd[2] + "/" + wd[3] : "";
}

export function applicationAccess(
  job: Hit,
  reports: ReadonlyMap<string, Report>,
  now: number,
) {
  if (
    !job.url ||
    job.related ||
    job.via ||
    job.listUrl ||
    job.snippet ||
    job.cachedAt
  )
    return;
  const report = reports.get(job.url);
  if (report && now >= report.at && now - report.at < day) return report.result;
  return checkFor(job, now)?.check.result;
}
export type Access = ReturnType<typeof applicationAccess> | undefined;

export function rankApplications(
  rows: Hit[],
  reports: ReadonlyMap<string, Report>,
  now: number,
  pinned?: ReadonlyMap<string, number>,
) {
  // Linear stable partition of already-filtered title matches. No network
  // calls or scans of the full directory on the rendering path.
  const priority: Hit[] = [],
    normal: Hit[] = [],
    restricted: Hit[] = [];
  const access = new Map<string, Access>();
  const stamps = new Map<string, string>();
  let expires = Infinity;
  for (const job of rows) {
    const route = applicationAccess(job, reports, now);
    if (route) {
      access.set(job.url, route);
      if (route !== "opened" && route !== "failed") {
        const entry = checkFor(job, now);
        if (entry?.automatic) stamps.set(job.url, entry.check.checked);
        if (entry) expires = Math.min(expires, entry.expires);
      }
    }
    if (route === "email" || route === "login" || route === "opened")
      priority.push(job);
    else if (route) restricted.push(job);
    else normal.push(job);
  }
  const jobs = [...priority, ...normal, ...restricted];
  // After a reader interacts, retain existing positions and append newcomers.
  if (pinned) {
    const order = (j: Hit) => pinned.get(j.url) ?? Infinity;
    jobs.sort((a, b) => (order(a) === order(b) ? 0 : order(a) - order(b)));
  }
  return { jobs, access, stamps, expires };
}
