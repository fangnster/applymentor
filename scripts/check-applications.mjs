// Public pages only, with no account, candidate data, submission or challenge retries.
// Daily observations are keyed by the hiring site and public requisition number.
import { chromium } from "playwright";
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { pathToFileURL } from "node:url";
const contact =
  "https://www.asia.ccb.com/hongkong/aboutus/career_opportunities/how_to_apply.html";
const gateway =
  "https://secure.dc5.pageuppeople.com/apply/798/gateway/default.aspx";
import { roleKey } from "../src/applicationSites.mjs";
const day = 86400000;
const china =
  /^(?:上海|北京|深圳|广州|杭州|南京|成都|武汉|苏州|西安|Shanghai|Beijing|Shenzhen|Guangzhou|Hangzhou|Nanjing|Chengdu|Wuhan|Suzhou|Xi'an)$/;
const focus =
  /credit (?:portfolio |risk |research )?analyst|analyst, credit market research|credit risk manager \((?:large )?corporate credit\)|credit analysis|数据分析|data analyst/i;
// jobs.py checks the directory, matching detail and recruitment mailbox in
// one pass. Never renew a previous posting on an outage or retain an address.
export function directoryChecks(directory, now = Date.now()) {
  const at = Date.parse(directory.checked);
  if (!(at <= now && now - at < day)) return [];
  return directory.jobs.flatMap(j => {
    if (j.source !== "chiyu" || j.checked !== directory.checked ||
        j.city !== "Hong Kong" || !/credit/i.test(j.title)) return [];
    const key = roleKey(j.url);
    return key.startsWith("chiyu/")
      ? [{key, checked: new Date(at).toISOString(), result:"email"}] : [];
  }).slice(0, 12);
}
export function plan(jobs, now = Date.now(), previous = []) {
  const last = new Map(
    previous
      .filter((c) => ["form", "login", "email"].includes(c.result))
      .map((c) => [c.key, Date.parse(c.checked)]),
  );
  const groups = new Map();
  for (const j of jobs.slice(0, 2000)) {
    if (
      !j ||
      typeof j.title !== "string" ||
      !j.title.trim() ||
      j.title.length > 250 ||
      !(Date.parse(j.checked) <= now && now - Date.parse(j.checked) < 7 * day)
    )
      continue;
    const key = roleKey(j.url, j.title);
    if (!key || key.startsWith("chiyu/")) continue;
    const board = key.split("/")[0],
      wd = board.endsWith(".myworkdayjobs.com"),
      bo = board === "pageup";
    const hk = j.city === "Hong Kong",
      broker = /^(htsc|htisec|mizuhogroup)\./.test(board);
    const domestic =
      !wd && !bo && !["bocom", "hsbc", "standard", "gh"].includes(board);
    if (
      domestic
        ? !china.test(j.city)
        : !hk &&
          (!china.test(j.city) ||
            !(board === "gh" || board === "hsbc" || board.startsWith("citi.")))
    )
      continue;
    const priority =
      focus.test(j.title) ||
      (hk && ["standard", "hsbc"].includes(board) && /credit/i.test(j.title));
    if (
      !priority &&
      !(
        domestic ||
        broker ||
        (hk &&
          (["hsbc", "standard"].includes(board) ||
            /^(mufgub|manulife|dbs)\./.test(board))) ||
        (/credit|信贷/i.test(j.title) && ["hsbc", "gh"].includes(board))
      )
    )
      continue;
    const site = new URL(j.url).hostname;
    if (!groups.has(site)) groups.set(site, new Map());
    groups.get(site).set(key, {
      url: j.url,
      key,
      board,
      wd,
      bo,
      domestic,
      id: key.split("/").at(-1),
      title: j.title,
      city: j.city,
      priority,
    });
  }
  // Interleave sites so one slow application system cannot monopolise the run.
  const rotate = (rows) => {
    const start = Math.floor(now / day) % (rows.length || 1);
    return rows.slice(start).concat(rows.slice(0, start));
  };
  const queues = rotate([...groups.values()]).map((group) => {
    const rows = [...group.values()];
    const quota =
      rows[0].bo || rows[0].board.startsWith("citi.")
        ? 5
        : rows[0].wd && rows[0].city === "Hong Kong"
          ? 4
          : 2;
    // Rotate within each priority class, checking previously unseen roles first.
    const oldestFirst = (jobs) =>
      rotate(jobs).sort(
        (a, b) => (last.get(a.key) || 0) - (last.get(b.key) || 0),
      );
    return [
      ...oldestFirst(rows.filter((j) => j.priority)),
      ...oldestFirst(rows.filter((j) => !j.priority)),
    ].slice(0, quota);
  });
  // Cover each site before taking extra jobs. Keep the existing 85 s wall budget.
  queues.sort(
    (a, b) =>
      Number(b[0].city === "Hong Kong") - Number(a[0].city === "Hong Kong"),
  );
  let budget = 48;
  for (let i = 0; i < 5; i++)
    for (const q of queues) if (q[i] && budget-- <= 0) q.length = i;
  return queues.filter((q) => q.length);
}
export function contactSeen(text) {
  return (
    /contact the recruitment team/i.test(text) &&
    /\brecruithk@asia\.ccb\.com\b/i.test(text)
  );
}
const assets = {
  "jobs.bilibili.com": [
    "s1.hdslb.com",
    "passport.bilibili.com",
    "api.bilibili.com",
  ],
  "careers.tencent.com": ["cdn.multilingualres.hr.tencent.com"],
  "job.xiaohongshu.com": [
    "fe-static.xhscdn.com",
    "ep-efficiency-s1.xhscdn.com",
  ],
  "job-boards.greenhouse.io": ["job-boards.cdn.greenhouse.io"],
};
const ats = [
  "lf-package-cn.feishucdn.com",
  "lf3-cdn-tos.bytescm.com",
  "lf3-atsx-tob.feishucdn.com",
  "lf3-static.bytednsdoc.com",
];
const closed =
  /no longer (?:available|accepting)|applications (?:have )?closed|position has been filled|job (?:has expired|not found)|access denied|security check|verify you are human|职位已(?:下线|关闭|过期)|停止招聘|已停止投递|安全验证|访问受限/i;
const clean = (s) => s.normalize("NFKC").replace(/\s+/g, "").toLowerCase();
export function matchesDetail(text, job) {
  const t = clean(text);
  return (
    !closed.test(text) &&
    t.includes(clean(job.title)) &&
    (t.includes(clean(job.city)) ||
      (job.city === "Hong Kong" && /\bHK\b|香港/.test(text)))
  );
}
async function inspectDetail(p, job, remaining, visit) {
  const host = new URL(job.url).hostname;
  if (job.board === "bocom") {
    const anchor = new URL(job.url).hash;
    const cell = p.locator("td.description" + anchor);
    if (p.url() !== job.url || (await cell.count()) !== 1) return;
    const text = await cell.innerText({ timeout: remaining() });
    const first = await cell
      .locator("p")
      .first()
      .innerText({ timeout: remaining() });
    if (closed.test(text) || clean(first) !== clean(job.title)) return;
    const links = await cell
      .locator('a[href^="mailto:"]')
      .evaluateAll((links) =>
        links.some(
          (a) =>
            /^mailto:recruit_\d+@bankcomm\.com\.hk$/i.test(
              a.getAttribute("href"),
            ) &&
            a.textContent.trim().toLowerCase() ===
              a.href.slice(7).toLowerCase(),
        ),
      );
    return links ? "email" : undefined;
  }
  const gh = job.board === "gh";
  const btn = p
    .locator(
      gh
        ? "form input#email:visible"
        : job.domestic
          ? "button:visible, a:visible"
          : "a.apply:visible",
    )
    .filter(
      gh
        ? {}
        : {
            hasText: job.domestic
              ? /^\s*(投递|申请岗位|投递简历)\s*$/
              : /^\s*Apply now\s*»?\s*$/i,
          },
    )
    .first();
  await btn.waitFor({ timeout: remaining() });
  // Some shells show Apply before the title and location have hydrated.
  if (job.domestic)
    await p.waitForFunction(
      ({ title, city }) => {
        const clean = (s) =>
          s.normalize("NFKC").replace(/\s+/g, "").toLowerCase();
        const body = clean(document.body.innerText);
        return body.includes(clean(title)) && body.includes(clean(city));
      },
      { title: job.title, city: job.city },
      { timeout: remaining() },
    );
  if (
    p.url() !== job.url ||
    !matchesDetail(
      await p.locator("body").innerText({ timeout: remaining() }),
      job,
    ) ||
    !(await btn.isEnabled())
  )
    return;
  if (gh) {
    const form = p.locator("form:visible:has(input#email:visible)").first();
    if (
      (await form.locator("input#first_name:visible").count()) &&
      (await form.locator("input#last_name:visible").count()) &&
      (await form.locator("input[type=file]").count()) &&
      (await form.getByText(/submit application/i).count())
    )
      return "form";
    return;
  }
  if (job.domestic) {
    if (job.board === "bytedance") {
      const later = p.getByText("稍后再说", { exact: true }).first();
      if (await later.isVisible())
        await later.click({ timeout: Math.min(2000, remaining()) });
    }
    // Empty context, explicit sign-in offered, never click inside a form or a one-click control.
    if (
      !(await p
        .getByText(/^登录$/)
        .filter({ visible: true })
        .count()) ||
      (await btn.evaluate((e) => !!e.closest("form") || !!e.form))
    )
      return "entry";
    if (
      !(await btn.click({ timeout: Math.min(4500, remaining()) }).then(
        () => true,
        () => false,
      ))
    )
      return p.url() === job.url && (await btn.isVisible())
        ? "entry"
        : undefined;
    const login = p
      .getByText(/获取验证码|短信登录|QQ账号登录|手机号登录/)
      .first();
    if (
      !(await login.waitFor({ timeout: Math.min(6000, remaining()) }).then(
        () => true,
        () => false,
      ))
    )
      return "entry";
    const gateText = await p
      .locator("body")
      .innerText({ timeout: remaining() });
    if (/系统异常|网络异常|network error|请稍后重试/i.test(gateText))
      return "entry";
    const dest = new URL(p.url());
    const expected = job.board === "bilibili" ? "passport.bilibili.com" : host;
    if (
      dest.hostname === expected &&
      /^\/(?:(?:experienced|index)\/)?login(?:\.html)?\/?$/.test(
        dest.pathname,
      ) &&
      !closed.test(await p.locator("body").innerText({ timeout: remaining() }))
    )
      return "login";
    return;
  }
  const ref = await btn.getAttribute("href", { timeout: remaining() });
  const target = new URL(ref, job.url);
  if (
    target.origin !== new URL(job.url).origin ||
    target.pathname !== "/talentcommunity/apply/" + job.id + "/"
  )
    return;
  // Discard tracking parameters and never follow a generic home page.
  if (
    !(await visit(target.origin + target.pathname)) ||
    new URL(p.url()).pathname !== target.pathname
  )
    return;
  const text = await p.locator("body").innerText({ timeout: remaining() });
  if (
    !closed.test(text) &&
    /sign in|log in|create account/i.test(text) &&
    (await p
      .locator("input[type=password]:visible,input[type=email]:visible")
      .count())
  )
    return "login";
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
    assets[host]?.includes(u.hostname) ||
    ([
      "nio.jobs.feishu.cn",
      "moonton.jobs.feishu.cn",
      "careers.dewu.com",
      "jobs.bytedance.com",
    ].includes(host) &&
      ats.includes(u.hostname)) ||
    (bo
      ? u.hostname === "secure.dc5.pageuppeople.com"
      : host.endsWith(".myworkdayjobs.com") &&
        /\.(?:myworkday\.com|myworkdaycdn\.com(?:\.cn)?)$/.test(u.hostname))
  );
}

// Read a first-party, anonymous job detail, never a search hit's own API URL.
// Workday appends "-N" to some public slugs but may omit it on the requisition.
export function workdayDetail(job) {
  if (
    !job.wd ||
    job.city !== "Hong Kong" ||
    roleKey(job.url, job.title) !== job.key
  )
    return;
  const u = new URL(job.url);
  const path = u.pathname.replace(/^\/en-US\//, "/");
  return u.origin + "/wday/cxs/" + u.hostname.split(".")[0] + path;
}
export function workdayEvidence(job, data, now = Date.now()) {
  if (!workdayDetail(job) || !data || data.userAuthenticated === true) return;
  const j = data.jobPostingInfo;
  if (
    !j ||
    typeof j.title !== "string" ||
    clean(j.title) !== clean(job.title) ||
    typeof j.externalUrl !== "string" ||
    j.country?.descriptor !== "Hong Kong"
  )
    return;
  const page = new URL(job.url),
    parts = page.pathname.replace(/^\/en-US\//, "/").split("/");
  const canonical = j.externalUrl.replace(
    page.origin + "/en-US/",
    page.origin + "/",
  );
  if (
    typeof j.jobPostingSiteId !== "string" ||
    j.jobPostingSiteId.toLowerCase() !== parts[1].toLowerCase() ||
    j.jobPostingId !== parts.at(-1) ||
    canonical !==
      page.origin + "/" + j.jobPostingSiteId + "/" + parts.slice(2).join("/")
  )
    return;
  if (
    !job.board.startsWith("htsc.") &&
    !(
      j.jobReqId === job.id ||
      (/-\d+$/.test(job.id) && j.jobReqId === job.id.replace(/-\d+$/, ""))
    )
  )
    return;
  // Explicitly revoked access must replace any earlier login observation.
  if (j.posted === false || j.canApply === false || Date.parse(j.endDate) < now)
    return "inactive";
  if (j.endDate && !Number.isFinite(Date.parse(j.endDate))) return;
  if (j.posted === true && j.canApply === true) return "accepting";
}

export async function verify(browser, job, deadline = Infinity, run = {}) {
  const context = await browser.newContext({
    locale: job.domestic ? "zh-CN" : "en-US",
    serviceWorkers: "block",
  });
  const p = await context.newPage();
  const host = new URL(job.url).hostname;
  let blocked, partial;
  const sameApplication = () =>
    new URL(p.url()).pathname.replace(/\/applyManually$/, "") ===
    new URL(job.url).pathname + "/apply";
  const started = Date.now();
  const remaining = () =>
    Math.max(
      1,
      Math.min(deadline, started + (job.wd || job.bo ? 24000 : 14000)) -
        Date.now(),
    );
  try {
    await context.route("**/*", (r) => {
      const req = r.request();
      if (
        ((job.board === "bocom" ||
          (job.bo && new URL(req.url()).hostname === host)) &&
          req.resourceType() !== "document") ||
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
    const detail = workdayDetail(job);
    if (detail) {
      // One small read replaces loading the full job site twice. Do not
      // proceed to the browser login route after a refusal or a mismatch.
      const res = await p.goto(detail, {
        waitUntil: "commit",
        timeout: Math.min(8500, remaining()),
      });
      if (
        !res?.ok() ||
        blocked ||
        res.url() !== detail ||
        !res.headers()["content-type"]?.includes("application/json") ||
        Number(res.headers()["content-length"]) > 524288
      )
        return blocked;
      const body = await res.body();
      if (body.length > 524288) return;
      partial = workdayEvidence(job, JSON.parse(body.toString("utf8")));
      if (!partial || partial === "inactive") return partial;
    } else if (job.board === "bocom") {
      // The static vacancy list does not need slow third-party resources.
      const result = await p.goto(job.url, {
        waitUntil: "commit",
        timeout: remaining(),
      });
      if (!result?.ok() || blocked) return blocked;
      await p
        .locator("td.description" + new URL(job.url).hash + " a[href^=mailto]")
        .first()
        .waitFor({ state: "attached", timeout: remaining() });
    } else if (!(await visit(job.url))) return blocked;
    if (!job.bo && !job.wd) {
      const result = await inspectDetail(p, job, remaining, visit);
      return blocked || result;
    }
    if (job.bo) {
      if (
        (
          await p
            .locator("#job-content .job-externalJobNo")
            .first()
            .textContent({ timeout: remaining() })
        )?.trim() !== job.id
      )
        return;
      if (
        p.url() !== job.url ||
        !(await p
          .locator("#job-content > h2")
          .first()
          .evaluate(
            (e, title) => e.innerText.trim().replace(/\s+/g, " ") === title,
            job.title,
          )) ||
        closed.test(await p.locator("body").innerText({ timeout: remaining() }))
      )
        return;
      const link = await p
        .locator("#job-content a.apply-link")
        .first()
        .getAttribute("href", { timeout: remaining() });
      const target =
        gateway +
        "?c=apply&lJobID=" +
        job.id +
        "&lJobSourceTypeID=796&sLanguage=en";
      if (link !== target) return;
      partial = "entry";
      // Public detail and gateway are different origins. After a gateway
      // failure, stop all gateway requests but still inspect public buttons.
      if (run.gatewayPaused) return partial;
      run.gatewayPaused = true;
      run.justPaused = true;
      if (!(await visit(target))) return blocked || partial;
    } else {
      if (!detail) {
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
      }
      // Read the public application route only. No documents, account or form submission.
      if (!(await visit(job.url + "/apply"))) return blocked || partial;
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
          !sameApplication() ||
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
        !sameApplication() ||
        !/step 1 of|start your application|my information/i.test(text))
    )
      return;
    if (job.bo && new URL(p.url()).hostname !== "secure.dc5.pageuppeople.com")
      return;
    if (/sign in|log in|create account|e-?mail address/i.test(text)) {
      if (job.bo) run.gatewayPaused = false;
      return "login";
    }
    return partial;
  } catch {
    return blocked || partial;
  } finally {
    await context.close().catch(() => {});
  }
}

export async function collect(browser, jobs, check = verify, previous = []) {
  const run = {};
  const out = [];
  const add = (key, result) =>
    out.push({ key, result, checked: new Date().toISOString() });
  const timeout = Date.now() + 85000;
  const tasks = plan(jobs, Date.now(), previous);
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
  let attempted = 0;
  const pending = tasks.map((q) => q.slice());
  async function worker() {
    while (pending.length && Date.now() + 1200 < timeout) {
      const queue = pending.shift(),
        job = queue.shift();
      attempted++;
      if (job.bo) run.justPaused = false;
      const result = await check(browser, job, timeout, run).catch(
        () => undefined,
      );
      if (result) add(job.key, result);
      // A blocked, unrecognised or incomplete page stops this site for the day.
      if (
        queue.length &&
        (["email", "login", "form", "accepting", "inactive"].includes(result) ||
          (job.bo &&
            run.gatewayPaused &&
            (run.justPaused || result === "entry")))
      )
        pending.push(queue);
    }
  }
  await Promise.allSettled([contactTask, ...Array.from({ length: 5 }, worker)]);
  console.log(
    "Application checks:",
    tasks.reduce((n, g) => n + g.length, 0),
    "candidates,",
    attempted,
    "attempts + one contact,",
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
    let previous = [];
    try {
      const feed = JSON.parse(readFileSync(process.argv[3], "utf8"));
      if (
        Array.isArray(feed.applicationChecks) &&
        feed.applicationChecks.length <= 64
      )
        previous = feed.applicationChecks.filter(
          (c) =>
            typeof c?.key === "string" &&
            Date.parse(c.checked) <= Date.now() &&
            Date.now() - Date.parse(c.checked) < 7 * day,
        );
    } catch {
      /* First run or unavailable old feed. */
    }
    const directory = JSON.parse(readFileSync("public/employer-jobs.json", "utf8"));
    const rows = [
      ...directoryChecks(directory),
      ...await collect(browser, directory.jobs, verify, previous),
    ].slice(0, 64);
    const dest = process.argv[2];
    writeFileSync(dest + ".tmp", JSON.stringify(rows));
    renameSync(dest + ".tmp", dest);
  } finally {
    await browser.close();
  }
}
