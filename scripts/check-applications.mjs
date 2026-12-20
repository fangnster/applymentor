// Public pages only, with no account, candidate data, submission or challenge retries.
// Daily observations are keyed by the hiring site and public requisition number.
import { chromium } from "playwright";
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { pathToFileURL } from "node:url";
const contact =
  "https://www.asia.ccb.com/hongkong/aboutus/career_opportunities/how_to_apply.html";
const gateway =
  "https://secure.dc5.pageuppeople.com/apply/798/gateway/default.aspx";
const targets = new Set([
  "citi.wd5.myworkdayjobs.com/2",
  "smithweb.wd108.myworkdayjobs.com/SMITH2",
  "spgi.wd5.myworkdayjobs.com/SPGI_Careers",
  "dbs.wd3.myworkdayjobs.com/DBS_Careers",
]);
const day = 86400000;
export function plan(jobs, now = Date.now()) {
  const groups = new Map();
  for (const j of jobs.slice(0, 2000)) {
    if (
      j.city !== "Hong Kong" ||
      typeof j.url !== "string" ||
      j.url.length > 500 ||
      !/credit (?:portfolio |risk |research )?analyst|analyst, credit market research|credit risk manager \((?:large )?corporate credit\)/i.test(
        j.title,
      ) ||
      !(Date.parse(j.checked) <= now && now - Date.parse(j.checked) < 7 * day)
    )
      continue;
    const bo =
      /^https:\/\/careers\.pageuppeople\.com\/798\/cw\/en\/job\/(\d{5,10})\/[a-z0-9-]+$/.exec(
        j.url,
      );
    const wd =
      /^https:\/\/([a-z0-9]+\.wd\d+\.myworkdayjobs\.com)\/en-US\/([\w-]+)\/job\/[\w,-]+\/[\w.,&()+-]+_([\w-]+)$/.exec(
        j.url,
      );
    if (!bo && !(wd && targets.has(wd[1] + "/" + wd[2]))) continue;
    const group = bo ? "pageup/798" : wd[1] + "/" + wd[2],
      id = bo ? bo[1] : wd[3];
    if (!/^[a-zA-Z0-9-]{1,40}$/.test(id)) continue;
    if (!groups.has(group)) groups.set(group, new Map());
    groups
      .get(group)
      .set(id, { url: j.url, key: group + "/" + id, id, bo: !!bo });
  }
  // Rotate oversized lists, always serial within a site.
  return [...groups.values()].map((group) => {
    const rows = [...group.values()],
      start = Math.floor(now / day) % rows.length;
    return rows.slice(start).concat(rows.slice(0, start)).slice(0, 5);
  });
}
export function contactSeen(text) {
  return (
    /contact the recruitment team/i.test(text) &&
    /\brecruithk@asia\.ccb\.com\b/i.test(text)
  );
}
export function canRead(url, method, host, bo) {
  const u = new URL(url);
  if (
    u.protocol !== "https:" ||
    u.port ||
    u.username ||
    u.password ||
    method !== "GET"
  )
    return false;
  return (
    u.hostname === host ||
    (bo
      ? u.hostname === "secure.dc5.pageuppeople.com"
      : /\.(?:myworkday\.com|myworkdaycdn\.com(?:\.cn)?)$/.test(u.hostname))
  );
}

async function verify(browser, job) {
  const context = await browser.newContext({
    locale: "en-US",
    serviceWorkers: "block",
  });
  const p = await context.newPage();
  const host = new URL(job.url).hostname;
  let blocked;
  const started = Date.now();
  const remaining = () => Math.max(1, 29000 - (Date.now() - started));
  try {
    await context.route("**/*", (r) => {
      const req = r.request();
      if (
        !canRead(req.url(), req.method(), host, job.bo) ||
        ["font", "image", "media"].includes(req.resourceType())
      )
        return r.abort();
      return r.continue();
    });
    p.on("response", (r) => {
      const u = new URL(r.url());
      if (![host, "secure.dc5.pageuppeople.com"].includes(u.hostname)) return;
      if (
        !(r.request().isNavigationRequest() && r.frame() === p.mainFrame()) &&
        !/^\/wday\/cxs\/[^/]+\/[^/]+\/(approot|job)(\/|$)/.test(u.pathname)
      )
        return;
      if (r.status() === 403 || r.status() === 429)
        blocked = r.status() === 429 ? "limited" : "blocked";
    });
    const visit = async (url) => {
      const res = await p.goto(url, {
        waitUntil: "domcontentloaded",
        timeout: remaining(),
      });
      return (
        res?.ok() && !blocked && new URL(p.url()).origin === new URL(url).origin
      );
    };
    if (!(await visit(job.url))) return blocked;
    if (job.bo) {
      if (
        (
          await p
            .locator(".job-externalJobNo")
            .first()
            .textContent({ timeout: remaining() })
        )?.trim() !== job.id
      )
        return;
      const link = await p
        .locator("a.apply-link")
        .first()
        .getAttribute("href", { timeout: remaining() });
      const target =
        gateway +
        "?c=apply&lJobID=" +
        job.id +
        "&lJobSourceTypeID=796&sLanguage=en";
      if (link !== target || !(await visit(target))) return blocked;
    } else {
      await p
        .getByText(job.id, { exact: true })
        .first()
        .waitFor({ timeout: remaining() });
      if (
        blocked ||
        !(await p
          .getByText(/^Apply$/i)
          .first()
          .isVisible())
      )
        return blocked;
      // Read the public application route only. No documents, account or form submission.
      if (!(await visit(job.url + "/apply"))) return blocked;
      const choice = p.getByText("Apply Manually", { exact: true }).first();
      const fields = p
        .locator(
          "input[type=password]:visible, input[data-automation-id=email]:visible",
        )
        .first();
      await choice.or(fields).first().waitFor({ timeout: remaining() });
      // Some tenants ask how to start. Select only the manual path on the
      // verified job's start screen, with non-GET requests disabled.
      if (await choice.isVisible()) {
        if (
          !new URL(p.url()).pathname
            .replace(/\/applyManually$/, "")
            .endsWith("_" + job.id + "/apply") ||
          !(await p
            .getByText("Start Your Application", { exact: true })
            .first()
            .isVisible())
        )
          return;
        await choice.click({ timeout: remaining() });
      }
    }
    await p
      .locator(
        "input[type=email]:visible, input[data-automation-id=email]:visible, input[type=password]:visible",
      )
      .first()
      .waitFor({ timeout: remaining() });
    const text = await p.locator("body").innerText({ timeout: remaining() });
    if (blocked) return blocked;
    if (
      /no longer (?:available|accepting)|applications (?:have )?closed|position has been filled|job (?:has expired|not found)|access denied/i.test(
        text,
      )
    )
      return;
    if (
      !job.bo &&
      (new URL(p.url()).hostname !== host ||
        !new URL(p.url()).pathname
          .replace(/\/applyManually$/, "")
          .endsWith("_" + job.id + "/apply") ||
        !/step 1 of|start your application|my information/i.test(text))
    )
      return;
    if (job.bo && new URL(p.url()).hostname !== "secure.dc5.pageuppeople.com")
      return;
    if (/sign in|log in|create account|e-?mail address/i.test(text))
      return "login";
  } catch {
    return blocked;
  } finally {
    await context.close().catch(() => {});
  }
}

export async function collect(browser, jobs, check = verify) {
  const out = [];
  const add = (key, result) =>
    out.push({ key, result, checked: new Date().toISOString() });
  const timeout = Date.now() + 85000;
  const tasks = plan(jobs);
  const contactTask = (async () => {
    const ctx = await browser.newContext({ serviceWorkers: "block" });
    try {
      const p = await ctx.newPage();
      await p.route("**/*", (r) =>
        r.request().url() === contact && r.request().method() === "GET"
          ? r.continue()
          : r.abort(),
      );
      const res = await p.goto(contact, {
        timeout: 12000,
        waitUntil: "domcontentloaded",
      });
      if (
        res?.ok() &&
        p.url() === contact &&
        contactSeen(await p.locator("body").innerText({ timeout: 2000 }))
      )
        add("ccb/contact", "email");
    } finally {
      await ctx.close();
    }
  })();
  await Promise.allSettled([
    contactTask,
    ...tasks.map(async (rows) => {
      for (const job of rows) {
        if (Date.now() > timeout) break;
        const result = await check(browser, job);
        if (result) add(job.key, result);
        // Unknown, challenge or limit: never keep probing the same board.
        if (result !== "login") break;
      }
    }),
  ]);
  console.log(
    "Application checks:",
    tasks.reduce((n, g) => n + g.length, 0),
    "candidates,",
    out.length,
    "observations",
    out.map((x) => x.result).join(","),
  );
  return out;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const rows = await collect(
      browser,
      JSON.parse(readFileSync("public/employer-jobs.json", "utf8")).jobs,
    );
    const dest = process.argv[2];
    writeFileSync(dest + ".tmp", JSON.stringify(rows));
    renameSync(dest + ".tmp", dest);
  } finally {
    await browser.close();
  }
}
