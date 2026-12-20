// Public, manual browser observations. Record only the board and public job ID,
// never a session URL. A login screen is not a completed application.
// Keep the original check time when rebuilding or refreshing the jobs index.
export const applicationChecks = [
  { key: "ccb/contact", result: "email", checked: "2026-12-20T12:34:00+08:00" },
  {
    checked: "2026-12-20T10:41:00+08:00",
    result: "blocked",
    key: "pageup/798/499856",
  },
  {
    checked: "2026-12-20T11:43:00+08:00",
    result: "blocked",
    key: "pageup/798/499910",
  },
  {
    checked: "2026-12-20T11:58:00+08:00",
    result: "blocked",
    key: "pageup/798/500201",
  },
  {
    checked: "2026-12-20T11:59:00+08:00",
    result: "blocked",
    key: "pageup/798/500211",
  },
  {
    checked: "2026-12-20T10:43:00+08:00",
    result: "blocked",
    key: "pageup/798/500241",
  },
  {
    checked: "2026-12-20T11:45:00+08:00",
    result: "limited",
    key: "citi.wd5.myworkdayjobs.com/2/25860107",
  },
  {
    checked: "2026-12-20T11:43:00+08:00",
    result: "limited",
    key: "citi.wd5.myworkdayjobs.com/2/25868186",
  },
  {
    checked: "2026-12-20T11:59:00+08:00",
    result: "limited",
    key: "citi.wd5.myworkdayjobs.com/2/25874093",
  },
  {
    checked: "2026-12-20T11:58:00+08:00",
    result: "limited",
    key: "citi.wd5.myworkdayjobs.com/2/25897436",
  },
  {
    checked: "2026-12-20T12:00:00+08:00",
    result: "login",
    key: "smithweb.wd108.myworkdayjobs.com/SMITH2/REQ-2376",
  },
  {
    checked: "2026-12-20T11:59:00+08:00",
    result: "limited",
    key: "spgi.wd5.myworkdayjobs.com/SPGI_Careers/331536-1",
  },
] as const;

// Keep only structured, bounded evidence. Never reuse arbitrary text, links,
// session IDs or email addresses from either a website or yesterday's feed.
export type Check = {
  key: string;
  result: "email" | "login" | "blocked" | "limited";
  checked: string;
};
export const lifetime = (c: Check) =>
  (c.result === "login" || c.result === "email" ? 7 : 1) * 86400000;
const roleKey =
  /^(?:pageup\/798\/\d{5,10}|(?:citi\.wd5\.myworkdayjobs\.com\/2|smithweb\.wd108\.myworkdayjobs\.com\/SMITH2|spgi\.wd5\.myworkdayjobs\.com\/SPGI_Careers|dbs\.wd3\.myworkdayjobs\.com\/DBS_Careers)\/[a-zA-Z0-9-]{1,40})$/;
export function validChecks(input: unknown, now: number): Check[] {
  if (!Array.isArray(input) || input.length > 64) return [];
  const clean: Check[] = [];
  for (const row of input) {
    if (!row || typeof row.key !== "string" || typeof row.checked !== "string")
      continue;
    const { key, result, checked } = row;
    if (
      !(key === "ccb/contact"
        ? result === "email"
        : roleKey.test(key) && ["login", "limited", "blocked"].includes(result))
    )
      continue;
    const time = Date.parse(checked);
    if (!(time <= now && now - time < lifetime(row))) continue;
    clean.push({ key, result, checked: new Date(time).toISOString() });
  }
  return clean;
}
export function mergeChecks(previous: unknown, fresh: unknown, now: number) {
  const keep = new Map<string, Check>();
  for (const check of [
    ...validChecks(previous, now),
    ...validChecks(fresh, now),
  ]) {
    const old = keep.get(check.key);
    if (!old || check.checked > old.checked) keep.set(check.key, check);
  }
  return [...keep.values()]
    .sort((a, b) => b.checked.localeCompare(a.checked))
    .slice(0, 64);
}
