import type { Hit } from "./jobSearch";
import { applicationChecks } from "./applicationChecks.ts";

export type Report = { at: number; result: "opened" | "failed" };
const day = 86400000;
const observations = new Map<string, (typeof applicationChecks)[number]>(
  applicationChecks.map((check) => [check.key, check]),
);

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
  if (
    mailbox.test(job.url) &&
    job.url.split("posno=")[1].replaceAll("%2F", "/").length <= 60
  )
    return "email";
  const check = observations.get(requisition(job.url));
  if (!check) return;
  const age = now - Date.parse(check.checked);
  // Do not extend transient access failures to other postings on the host.
  if (age >= 0 && age < (check.result === "login" ? 7 : 1) * day)
    return check.result;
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
  for (const job of rows) {
    const route = applicationAccess(job, reports, now);
    if (route) access.set(job.url, route);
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
  return { jobs, access };
}
