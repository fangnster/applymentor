import { test, expect, type Page } from "@playwright/test";
const main = "https://fangnster.github.io/applymentor/";
const backup = "https://applymentor-web.pages.dev/";
const b = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
// Finish delayed asset replies before the shared APIRequestContext is disposed.
test.afterEach(async ({ page }) => {
  if (!page.isClosed()) await page.unrouteAll({ behavior: "wait" });
});
async function simulate(
  p: Page,
  base: string,
  site = main,
  checked = new Date().toISOString(),
) {
  const events: string[][] = [];
  const batches: number[] = [];
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", async (r) => {
    const req = r.request(),
      u = new URL(req.url());
    if (req.url() === backup + "v1/usage") {
      const headers = await req.allHeaders();
      if (
        headers.cookie ||
        headers.referer ||
        headers.origin !== new URL(site).origin ||
        req.method() !== "POST"
      )
        errors.push("unexpected headers");
      const data = req.postDataJSON();
      const rows = data[2];
      events.push(...rows);
      batches.push(rows.length);
      return r.fulfill({
        status: 204,
        headers: { "Access-Control-Allow-Origin": new URL(site).origin },
      });
    }
    if (u.hostname === "api.github.com")
      return r.fulfill({
        json: {
          items: [
            {
              title: "Improve ROCm",
              body: "vLLM scheduler",
              html_url: "https://github.com/example/qa/pull/9",
              user: { login: "example-qa", type: "User" },
              pull_request: { merged_at: "2026-01-04T16:00:00Z" },
            },
          ],
        },
      });
    if (req.url() === backup + "live/employer-jobs.json")
      return r.fulfill({
        headers: { "Access-Control-Allow-Origin": "*" },
        json: {
          checked,
          jobs: [
            {
              title: "Credit Analyst",
              city: "Hong Kong",
              url: "https://citi.wd5.myworkdayjobs.com/en-US/2/job/Kowloon/Officer_123",
            },
          ],
        },
      });
    if (!req.url().startsWith(site)) return r.abort();
    const response = await p.request.get(
      base + u.pathname.slice(new URL(site).pathname.length - 1),
    );
    return r.fulfill({ response });
  });
  return { events, errors, batches };
}
async function settings(p: Page) {
  await b(p, "互动").click();
  await b(p, "使用统计隐私").click();
}
test("no tracking without consent, withdrawal and seven-day local dedup", async ({
  page: p,
  baseURL,
}) => {
  const { events, errors } = await simulate(p, baseURL!);
  await p.clock.setFixedTime(new Date("2026-10-01T04:00:00Z"));
  await p.goto(main + "?lang=zh&utm_source=private#/");
  await b(p, "不用了").click();
  await p.reload();
  await settings(p);
  expect(events).toEqual([]);
  await b(p, "同意统计").click();
  await expect.poll(() => events.length).toBe(1);
  await p.reload();
  await expect.poll(() => events.length).toBe(2);
  await p.clock.setFixedTime(new Date("2026-10-08T04:00:00Z"));
  await p.reload();
  await expect.poll(() => events.length).toBe(3);
  await settings(p);
  await b(p, "关闭统计").click();
  await p.reload();
  await settings(p);
  await expect(b(p, "同意统计")).toBeVisible();
  expect(errors).toEqual([]);
  expect(events).toEqual([
    ["live", "home", "open", "direct", "first", "flow_home:direct"],
    ["live", "home", "open"],
    ["live", "home", "open", "direct", "d7", "flow_home:direct"],
  ]);
});
test("browser privacy signal takes precedence over opt-in", async ({
  page: p,
  baseURL,
}) => {
  const { events } = await simulate(p, baseURL!);
  await p.addInitScript(() => {
    localStorage.setItem("applymentor.usage.v1", "yes");
    Object.defineProperty(navigator, "globalPrivacyControl", { value: true });
  });
  await p.goto(main + "?lang=zh#/");
  await settings(p);
  await expect(p.getByText(/浏览器隐私或存储/)).toBeVisible();
  await expect(b(p, "同意统计")).toHaveCount(0);
  expect(events).toEqual([]);
});
for (const [site, area, quick] of [
  [main, "seeker", false],
  [backup, "recruit", false],
  [backup, "recruit", true],
] as const) {
  test(
    "counts only explicit " + area + (quick ? " quick search" : "") + " actions without any private fields",
    async ({ page: p, baseURL }) => {
      const { events, errors, batches } = await simulate(p, baseURL!, site);
      await p
        .context()
        .addCookies([{ name: "private", value: "private", url: backup }]);
      await p.goto(site + "?lang=zh&am_test=1&utm_source=class#/web-" + area);
      await b(p, "同意统计").click();
      if (quick) {
        await p.locator("#qs-role").fill("上海大模型推理优化工程师 PrivateBrief");
        await p.route("https://api.github.com/**", r => r.fulfill({json:{items:[{
          title:"Improve KV cache", html_url:"https://github.com/vllm-project/vllm/pull/9",
          user:{type:"User",login:"private-qa"}, pull_request:{merged_at:"2026-01-04T16:00:00Z"},
        }]}}));
        await p.route("https://api.crossref.org/**", r => r.fulfill({json:{message:{items:[]}}}));
        await b(p, "不限地点 · 代码与论文").click();
        await b(p, "搜索人选").click();
        await b(p, "加入名单").click();
        await expect(p.locator(".qs-saved")).toHaveCount(1);
      } else await searchAndSave(p, area);
      await expect.poll(() => events.length).toBe(4);
      expect(batches.length).toBeLessThan(4);
      // The route records requests before the browser receives its acknowledgement.
      // Lost acknowledgements and identical retries are exercised separately below.
      await expect.poll(() => p.evaluate(() => Object.keys(localStorage)
        .filter(k => k.startsWith("applymentor.usage.v1.qa.outbox.")).length)).toBe(0);
      await p.reload();
      await expect.poll(() => events.length).toBe(5);
      expect(errors).toEqual([]);
      expect(events).toEqual([
        ["qa", area, "open", "class", "first", "flow_other:class"],
        [
          "qa",
          area,
          "search",
          ...(area === "recruit" ? ["daily"] : []),
          "flow_other:class",
        ],
        ["qa", area, "result", "flow_other:class"],
        [
          "qa",
          area,
          "save",
          ...(area === "recruit" ? ["daily"] : []),
          "flow_other:class",
        ],
        ["qa", area, "open"],
      ]);
    },
  );
}
test("failed counter cannot block saves", async ({ page: p, baseURL }) => {
  await simulate(p, baseURL!);
  await p.route(backup + "v1/usage", (r) => r.abort());
  await p.goto(main + "?lang=zh#/web-seeker");
  await b(p, "同意统计").click();
  await p.getByLabel("职位来源", { exact: true }).selectOption("Employer");
  await b(p, "香港 · 信用分析师").click();
  await b(p, "联网搜职位").click();
  await b(p, "收藏职位").first().click();
  await p.reload();
  await expect(b(p, "已收藏 · 打开")).toBeVisible();
});
test("shared recruiter entries deduplicate actions per browser and Beijing day", async ({
  page: p,
  baseURL,
}) => {
  const { events, errors } = await simulate(p, baseURL!, backup);
  for (const slug of ["recruit", "recruit-en"]) {
    await p.route(backup + slug + "?*", (r) =>
      r.fulfill({ path: "dist/" + slug + ".html" }),
    );
  }
  for (const [i, time] of ["15:00", "15:59", "16:01"].entries()) {
    const en = i === 1;
    const t = (zh: string, eng: string) => (en ? eng : zh);
    await p.clock.setFixedTime(new Date("2026-10-01T" + time + ":00Z"));
    await p.goto(
      backup +
        t("recruit", "recruit-en") +
        "?am_test=1&utm_source=linkedin&unknown=secret#wechat_redirect",
    );
    await expect(p.locator(".am-new-role")).toBeVisible();
    expect(p.url()).not.toContain("secret");
    if (!i) {
      expect(events).toEqual([]);
      await b(p, "同意统计").click();
    }
    await p
      .getByRole("link", { name: t("新建项目", "New project") })
      .click();
    await p.getByLabel(t("岗位名称", "Role title")).fill("QA " + i);
    await p
      .getByLabel(
        t("职位描述或核心要求", "Job description or essential skills"),
      )
      .fill("vLLM ROCm");
    await b(p, t("创建项目", "Create project")).click();
    await p.getByLabel(t("寻访方式", "Discovery method")).selectOption("pr");
    await b(p, "ROCm").click();
    await p.getByLabel(/GitHub 仓库|GitHub repository/).fill("example/qa");
    await b(p, t("检索真实成果", "Find contributions")).click();
    await b(p, t("查看署名和依据", "Review attribution")).first().waitFor();
    await p
      .getByText(t("凭已有依据直接加入名单", "Add directly with a source"))
      .click();
    await p.locator('input[name="name"]:visible').fill("QA " + i);
    await p.getByLabel(/来源或公开链接|Source or public link/i).fill("QA");
    await p
      .getByLabel(/经历原文摘录|Original excerpt|Evidence excerpt/i)
      .fill("Test " + i);
    await b(p, t("保存并准备联系", "Save and review outreach")).click();
    for (const action of ["save", "search"]) {
      await expect
        .poll(() =>
          events.filter((e) => e[2] === action).map((e) => e.slice(3)),
        )
        .toEqual(
          Array.from({ length: i + 1 }, (_, j) =>
            j === 1
              ? []
              : action === "search"
                ? ["daily", "flow_other:linkedin"]
                : ["daily"],
          ),
        );
    }
  }
  expect(events.every((e) => e[0] === "qa" && e[1] === "recruit")).toBe(true);
  expect(errors).toEqual([]);
  await p.unrouteAll({ behavior: "wait" });
});

test("community only counts visible notes and successful actions, scoped by perspective", async ({
  page: p,
  baseURL,
}) => {
  const { events, errors } = await simulate(p, baseURL!);
  await p.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await p.setViewportSize({ width: 390, height: 840 });
  await p.goto(main + "?lang=zh&am_test=1&private=secret#/community/seeker");
  const card = p.locator(".am-reading");
  const heading = card.locator("h3");
  const view = () =>
    heading.evaluate((e) => e.scrollIntoView({ block: "center" }));
  await view();
  await p.waitForTimeout(4250);
  expect(events).toEqual([]);
  await b(p, "同意统计").click();
  await card.locator("input").fill("private_person");
  await card.locator("input").fill("");
  await view();
  await p.waitForTimeout(700);
  await card.locator(".am-reading-nav button").click();
  await view();
  await expect.poll(() => events.length, { timeout: 6500 }).toBe(1);
  expect(events[0]).toEqual(["qa", "seeker", "note_read", 3]);
  await card.locator(".am-takeaway button").click();
  await p.locator("#story-plan").fill("private_plan");
  await card.locator(".am-copy-note summary").click();
  await card.locator(".am-copy-note button").click();
  await card.locator(".am-copy-note button").click();
  await expect.poll(() => events.length).toBe(3);
  expect(events.slice(1)).toEqual([
    ["qa", "seeker", "note_plan", 3],
    ["qa", "seeker", "note_copy", 3],
  ]);
  await p.locator(".am-focus-row button").last().click();
  await card.locator(".am-copy-note summary").click();
  await card.locator(".am-copy-note button").click();
  await expect
    .poll(() => events.at(-1))
    .toEqual(["qa", "recruit", "note_copy", 1]);
  await card.locator(".am-share-brief summary").click();
  await card
    .locator(".am-share-brief a")
    .evaluate((a) => a.addEventListener("click", (e) => e.preventDefault()));
  await card.locator(".am-share-brief a").click();
  await expect
    .poll(() => events.at(-1))
    .toEqual(["qa", "recruit", "forum_draft"]);
  await settings(p);
  await b(p, "关闭统计").click();
  await view();
  await p.waitForTimeout(4250);
  expect(events.length).toBe(5);
  expect(JSON.stringify(events)).not.toMatch(/private|secret/);
  expect(errors).toEqual([]);
});

test("legacy consent does not extend to community and accepted feedback sends only a total", async ({
  page: p,
  baseURL,
}) => {
  const { events, errors } = await simulate(p, baseURL!, backup);
  await p.addInitScript(() =>
    localStorage.setItem("applymentor.usage.v1.qa", "yes"),
  );
  let sent = 0;
  await p.route(backup + "v1/report", (r) =>
    r.fulfill({ json: { accepted: ++sent === 2 } }),
  );
  await p.goto(backup + "?lang=en&am_test=1#/community/recruiter");
  await b(p, "Keep previous scope").click();
  await p.locator(".am-takeaway button").click();
  await p.reload();
  await expect(b(p, "Include community")).toHaveCount(0);
  await p.locator(".am-right .am-tools button").first().click();
  await b(p, "Usage privacy").click();
  await b(p, "Include community").click();
  const f = p.locator(".starter-check .feedback");
  await f.locator("summary").first().click();
  await f.getByLabel(/What happened/).selectOption("changed");
  await f.getByText("Prepare withdrawal code locally").click();
  await f.getByLabel(/I saved/).check();
  await f.getByLabel(/I agree/).check();
  const submit = f.getByText("Submit this result");
  await submit.click();
  await expect(f.getByText(/Delivery uncertain/)).toBeVisible();
  expect(events).toEqual([]);
  await submit.click();
  await expect
    .poll(() => events)
    .toEqual([["qa", "recruit", "forum_feedback"]]);
  expect(errors).toEqual([]);
});

async function searchAndSave(p: Page, area: string) {
  if (area === "seeker") {
    await p.getByLabel("职位来源", { exact: true }).selectOption("Employer");
    await b(p, "香港 · 信用分析师").click();
    await b(p, "联网搜职位").click();
    await b(p, "收藏职位").first().click();
  } else {
    await p.getByRole("link", { name: "新建项目" }).click();
    await p.getByLabel("岗位名称").fill("推理优化工程师");
    await p
      .getByLabel("职位描述或核心要求")
      .fill("优化 vLLM ROCm 批处理，降低延迟。");
    await p.getByLabel("客户代号").fill("Private QA");
    await b(p, "创建项目").click();
    await p.getByLabel("寻访方式").selectOption("pr");
    await b(p, "ROCm").click();
    await p.getByLabel(/GitHub 仓库/).fill("example/qa");
    await b(p, "检索真实成果").click();
    await b(p, "查看署名和依据").first().click();
    await b(p, "确认人选并加入本岗位").click();
  }
}
for (const [area, fault] of [
  ["seeker", "429"],
  ["recruit", "429"],
  ["seeker", "503"],
  ["seeker", "timeout"],
  ["recruit", "503"],
  ["recruit", "timeout"],
  ["seeker", "high"],
]) {
  test(
    area + " can search and save while usage is unavailable: " + fault,
    async ({ page: p, baseURL }) => {
      const { errors } = await simulate(p, baseURL!, backup);
      let attempts = 0;
      await p.route(backup + "v1/usage", async (r) => {
        attempts++;
        if (fault === "timeout") {
          await new Promise((resolve) => setTimeout(resolve, 5300));
          return r.abort().catch(() => {});
        }
        return r.fulfill(
          fault === "high"
            ? { status: 204, headers: { "X-Usage-Pressure": "high" } }
            : { status: Number(fault) },
        );
      });
      await p.goto(backup + "?lang=zh#/web-" + area);
      await b(p, "同意统计").click();
      await expect.poll(() => attempts).toBe(1);
      const paused = () =>
        p.evaluate(
          () =>
            Number(localStorage.getItem("applymentor.usage.v1.pause")) >
            Date.now(),
        );
      if (fault !== "timeout") await expect.poll(paused).toBe(true);
      await searchAndSave(p, area);
      if (area === "seeker") await expect(b(p, "已收藏 · 打开")).toBeVisible();
      else await expect(p.getByLabel("联系话术")).toBeVisible();
      await expect.poll(paused, { timeout: 6500 }).toBe(true);
      const before = attempts;
      await p.reload();
      if (area === "seeker") await expect(b(p, "已收藏 · 打开")).toBeVisible();
      else
        await expect(
          p.getByText("example-qa", { exact: true }).first(),
        ).toBeVisible();
      await p.waitForTimeout(1100);
      expect(attempts).toBe(before);
      expect(errors).toEqual([]);
    },
  );
}
test("turning off counts discards a pending batch before the page closes", async ({
  page: p,
  baseURL,
}) => {
  const { events } = await simulate(p, baseURL!, backup);
  await p.goto(backup + "?lang=zh#/web-seeker");
  await b(p, "同意统计").click();
  await settings(p);
  await b(p, "关闭统计").click();
  await p.reload();
  await p.waitForTimeout(1100);
  expect(events).toEqual([]);
});

test("busy signal prioritizes searches and saves and high pressure expires at Beijing midnight", async ({
  page: p,
  baseURL,
}) => {
  const start = "2026-10-01T15:30:00Z";
  await simulate(p, baseURL!, backup, start);
  const batches = [];
  await p.route(backup + "v1/usage", (r) => {
    const rows = r.request().postDataJSON()[2];
    batches.push((Array.isArray(rows[0]) ? rows : [rows]).map((row) => row[2]));
    return r.fulfill({
      status: 204,
      headers: { "X-Usage-Pressure": batches.length === 1 ? "busy" : "high" },
    });
  });
  await p.clock.setFixedTime(new Date(start));
  await p.goto(backup + "?lang=zh#/web-seeker");
  await b(p, "同意统计").click();
  await expect.poll(() => batches.length).toBe(1);
  await searchAndSave(p, "seeker");
  await expect
    .poll(() => batches)
    .toEqual([["open"], ["search", "result", "save"]]);
  await expect
    .poll(() =>
      p.evaluate(() => localStorage.getItem("applymentor.usage.v1.pause")),
    )
    .toBe(String(Date.parse("2026-10-01T16:00:00Z")));
  await p.clock.setFixedTime(new Date("2026-10-01T16:01:00Z"));
  await p.reload();
  await expect.poll(() => batches.length).toBe(3);
  expect(batches[2]).toEqual(["open"]);
});

for (const [area, site] of [
  ["seeker", main],
  ["recruit", backup],
]) {
  test(
    "homepage funnel checks ordered live saves and de-duplicates tabs for " +
      area,
    async ({ page: p, baseURL }) => {
      const { events, errors } = await simulate(p, baseURL!, site);
      await p.goto(site + "?lang=zh&am_test=1#/");
      await b(p, "同意统计").click();
      await p.locator('.am-choices a[href="#/web-' + area + '"]').click();
      await searchAndSave(p, area);
      await expect.poll(() => events.length).toBe(5);
      expect(events.map((e) => [e[1], e[2], e.at(-1)])).toEqual([
        ["home", "open", "flow_home:direct"],
        ...["open", "search", "result", "save"].map((m) => [
          area,
          m,
          "flow_home:direct",
        ]),
      ]);
      const other = await p.context().newPage();
      const second = await simulate(other, baseURL!, site);
      await other.goto(site + "?lang=en&am_test=1#/web-" + area);
      await expect.poll(() => second.events).toEqual([["qa", area, "open"]]);
      await other.close();
      expect(errors).toEqual([]);
      await settings(p);
      await b(p, "关闭统计").click();
      expect(
        await p.evaluate(() =>
          localStorage.getItem("applymentor.usage.v1.qa.progress"),
        ),
      ).toBeNull();
      await p.reload();
      if (area === "seeker") await expect(b(p, "已收藏 · 打开")).toBeVisible();
      else await expect(p.getByLabel("联系话术")).toBeVisible();
    },
  );
}
test("legacy opt-in may decline paths independently of community", async ({
  page: p,
  baseURL,
}) => {
  const { events } = await simulate(p, baseURL!);
  await p.addInitScript(() => {
    localStorage.setItem("applymentor.usage.v1", "yes");
    localStorage.setItem("applymentor.usage.v1.notes", "yes");
  });
  await p.goto(main + "?lang=zh#/web-seeker");
  await b(p, "仅保留原统计").click();
  await searchAndSave(p, "seeker");
  await expect.poll(() => events.length).toBe(4);
  expect(JSON.stringify(events)).not.toContain("flow_");
  expect(
    await p.evaluate(() => [
      localStorage.getItem("applymentor.usage.v1.progress"),
      localStorage.getItem("applymentor.usage.v1.notes"),
    ]),
  ).toEqual([null, "yes"]);
});

test("repeated searches and a save from restored cache cannot inflate completion", async ({
  page: p,
  baseURL,
}) => {
  const { events } = await simulate(p, baseURL!);
  await p.goto(main + "?lang=zh#/web-seeker");
  await b(p, "同意统计").click();
  await p.getByLabel("职位来源", { exact: true }).selectOption("Employer");
  await b(p, "香港 · 信用分析师").click();
  await p.getByLabel(/下次打开时更新企业直招结果/).uncheck();
  for (let i = 0; i < 2; i++) {
    await b(p, i ? "重新搜索" : "联网搜职位").click();
    await expect
      .poll(() => events.filter((e) => e[2] === "result").length)
      .toBe(i + 1);
  }
  await p.reload();
  await b(p, "收藏职位").first().click();
  await expect
    .poll(() => events.filter((e) => e[2] === "save"))
    .toEqual([["live", "seeker", "save"]]);
  expect(
    events.filter((e) => e.at(-1) === "flow_other:direct").map((e) => e[2]),
  ).toEqual(["open", "search", "result"]);
});
test("simultaneous tabs share one first entry and a direct link never inherits a homepage", async ({
  page: p,
  baseURL,
}) => {
  const other = await p.context().newPage();
  const a = await simulate(p, baseURL!),
    b2 = await simulate(other, baseURL!);
  await p.goto(main + "?lang=zh#/");
  await b(p, "同意统计").click();
  await expect.poll(() => a.events.length).toBe(1);
  await Promise.all([
    p.goto(main + "?lang=zh#/web-seeker"),
    other.goto(main + "?lang=en#/web-seeker"),
  ]);
  await expect.poll(() => a.events.length + b2.events.length).toBe(3);
  expect(
    [...a.events, ...b2.events].filter(
      (e) => e[1] === "seeker" && e.length > 3,
    ),
  ).toEqual([["live", "seeker", "open", "flow_other:direct"]]);
  await other.close();
});

test("first channel survives a new tab, changed link and role until Beijing midnight", async ({
  page: p,
  baseURL,
}) => {
  const today = "2026-10-01T15:40:00Z";
  const { events, errors } = await simulate(p, baseURL!, main, today);
  await p.clock.setFixedTime(new Date(today));
  await p.goto(main + "?lang=zh&utm_source=GitHub&utm_campaign=PRIVATE#/");
  await b(p, "同意统计").click();
  await expect
    .poll(() => events)
    .toEqual([["live", "home", "open", "github", "first", "flow_home:github"]]);
  await expect
    .poll(() =>
      p.evaluate(
        () =>
          JSON.parse(
            localStorage.getItem("applymentor.usage.v1.progress") || "{}",
          ).source,
      ),
    )
    .toBe("github");
  const q = await p.context().newPage();
  const second = await simulate(q, baseURL!, main, today);
  await q.clock.setFixedTime(new Date(today));
  await q.goto(main + "?lang=zh&utm_source=linkedin#/web-seeker");
  await searchAndSave(q, "seeker");
  await expect.poll(() => second.events.length).toBe(4);
  expect(second.events.map((e) => e.at(-1))).toEqual(
    Array(4).fill("flow_other:github"),
  );
  await p.goto(main + "?lang=zh&utm_source=profile#/web-recruit");
  await searchAndSave(p, "recruit");
  await expect.poll(() => events.length).toBe(5);
  expect(events.slice(1).map((e) => e.at(-1))).toEqual(
    Array(4).fill("flow_other:github"),
  );
  expect(JSON.stringify(events)).not.toContain("PRIVATE");
  await q.close();
  await p.clock.setFixedTime(new Date("2026-10-01T16:03:00Z"));
  await p.goto(main + "?lang=zh&utm_source=class#/");
  await expect
    .poll(() => events.at(-1))
    .toEqual(["live", "home", "open", "class", "again", "flow_home:class"]);
  expect(errors).toEqual([]);
});

test("old path consent never groups steps by channel without new permission", async ({
  page: p,
  baseURL,
}) => {
  const { events } = await simulate(p, baseURL!);
  await p.addInitScript(() => {
    localStorage.setItem("applymentor.usage.v1", "yes");
    localStorage.setItem("applymentor.usage.v1.steps", "yes");
  });
  await p.goto(main + "?lang=zh&utm_source=class#/web-seeker");
  await b(p, "仅保留原统计").click();
  await searchAndSave(p, "seeker");
  await expect.poll(() => events.length).toBe(4);
  expect(events.map((e) => e.at(-1))).toEqual(Array(4).fill("flow_other"));
  expect(
    await p.evaluate(
      () =>
        JSON.parse(localStorage.getItem("applymentor.usage.v1.progress")!)
          .source,
    ),
  ).toBeUndefined();
  await settings(p);
  await b(p, "同意增加渠道统计").click();
  await p.goto(main + "?lang=zh&utm_source=linkedin#/web-recruit");
  await expect
    .poll(() => events.at(-1))
    .toEqual(["live", "recruit", "open", "flow_other"]);
});

for (const [referer, source] of [
  ["https://fangnster.pages.dev/zh/", "profile"],
  ["https://fangnster.github.io/zh/", "profile"],
  ["https://www.linkedin.com/", "linkedin"],
  ["https://github.com/", "github"],
  ["https://lnkd.in/", "linkedin"],
  ["https://fangnster.github.io/applymentor/", "direct"],
  ["https://dev.to/", "devto"],
  ["https://juejin.cn/", "juejin"],
  ["https://eleduck.com/", "eleduck"],
  ["https://x.com/", "x"],
  ["https://2ai.tools/", "2ai"],
  ["https://ai55.cc/", "ai55"],
  ["https://newsweekly.aitobox.com/", "atb"],
  ["https://github.com.invalid/", "other"],
])
  test("referrer classification " + referer, async ({ page: p, baseURL }) => {
    const { events } = await simulate(p, baseURL!);
    await p.goto(main + "?lang=zh&utm_source=private&utm_source=class#/", {
      referer: referer + "PRIVATE",
    });
    await b(p, "同意统计").click();
    await expect
      .poll(() => events)
      .toEqual([
        ["live", "home", "open", source, "first", "flow_home:" + source],
      ]);
  });

for (const [slug, area, source] of [
  ["jobs", "seeker", "linkedin"],
  ["recruit", "recruit", "class"],
]) {
  test(
    "shared " + slug + " keeps only fixed channel labels",
    async ({ page: p, baseURL }) => {
      const { events } = await simulate(p, baseURL!, backup);
      await p.route(backup + slug + "?*", (r) =>
        r.fulfill({ path: "dist/" + slug + ".html" }),
      );
      await p.goto(
        backup +
          slug +
          "?am_test=1&utm_source=" +
          source +
          "&secret=PRIVATE#wechat_redirect",
      );
      await b(p, "同意统计").click();
      expect(p.url()).not.toContain("PRIVATE");
      await expect
        .poll(() => events)
        .toEqual([
          ["qa", area, "open", source, "first", "flow_other:" + source],
        ]);
    },
  );
}

for (const area of ["seeker", "recruit"]) {
  test(
    area + " retries the exact unacknowledged save on reopen, then forgets it",
    async ({ page: p, baseURL }) => {
      const site = area === "seeker" ? main : backup;
      const url = site + "?lang=zh&am_test=1#/web-" + area;
      const api = backup + "v1/usage";
      const pending = () =>
        p.evaluate(
          () =>
            Object.keys(localStorage).filter((k) =>
              k.startsWith("applymentor.usage.v1.qa.outbox."),
            ).length,
        );
      const { events, errors } = await simulate(p, baseURL!, site);
      let lost = "",
        release: () => void;
      const hold = new Promise<void>((done) => {
        release = done;
      });
      await p.route(api, async (r) => {
        const body = r.request().postData()!;
        if (!JSON.parse(body)[2].some((row) => row[2] === "save"))
          return r.fallback();
        if (!lost) {
          lost = body;
          await hold;
          return r.abort().catch(() => {});
        }
        expect(body).toBe(lost);
        return r.fallback();
      });
      await p.goto(url);
      await b(p, "同意统计").click();
      await searchAndSave(p, area);
      await expect.poll(() => lost).not.toBe("");
      await expect.poll(pending).toBe(1);
      await p.reload();
      release!();
      await expect
        .poll(() => events.filter((e) => e[2] === "save").length)
        .toBe(1);
      await expect.poll(pending).toBe(0);
      await p.reload();
      await p.waitForTimeout(1150);
      expect(events.filter((e) => e[2] === "save")).toHaveLength(1);
      expect(errors).toEqual([]);
    },
  );
}
test("revocation clears pending deliveries and never replays them after consent resumes", async ({
  page: p,
  baseURL,
}) => {
  const { events } = await simulate(p, baseURL!, backup);
  await p.goto(backup + "?lang=zh#/web-seeker");
  await p.route(backup + "v1/usage", (r) => r.fulfill({ status: 503 }), {
    times: 1,
  });
  await b(p, "同意统计").click();
  await searchAndSave(p, "seeker");
  const outbox = () =>
    p.evaluate(
      () =>
        Object.keys(localStorage).filter((k) => k.includes(".outbox.")).length,
    );
  await expect.poll(outbox).toBe(1);
  await settings(p);
  await b(p, "关闭统计").click();
  expect(await outbox()).toBe(0);
  await settings(p);
  await b(p, "同意统计").click();
  await p.reload();
  await expect.poll(() => events.length).toBeGreaterThan(0);
  expect(events.every((e) => e[2] === "open")).toBe(true);
});

test("closing with the usage lock busy still leaves one recoverable delivery", async ({
  page: p,
  baseURL,
}) => {
  const start = main + "?lang=zh&am_test=1#/web-seeker";
  await simulate(p, baseURL!);
  const other = await p.context().newPage();
  const { events } = await simulate(other, baseURL!);
  await p.goto(start);
  await b(p, "同意统计").click();
  await p.evaluate(
    () =>
      new Promise<void>((ready) => {
        navigator.locks.request(
          "applymentor.usage.v1.qa",
          () => new Promise(() => ready()),
        );
      }),
  );
  await p.route(backup + "v1/usage", (r) => r.abort());
  await searchAndSave(p, "seeker");
  await p.close();
  await other.goto(start);
  await expect(b(other, "已收藏 · 打开")).toBeVisible();
  await expect
    .poll(() => events.filter((row) => row[2] === "save").length)
    .toBe(1);
  expect(events.filter((row) => row[2] === "search")).toHaveLength(1);
});

for (const area of ["seeker", "recruit"] as const) {
  test(
    area + " retains opted-in first actions while the counter chunk is delayed",
    async ({ page: p, baseURL }) => {
      const { events, errors } = await simulate(p, baseURL!, backup);
      await p.addInitScript(() => {
        for (const suffix of ["", ".steps", ".channels"])
          localStorage.setItem("applymentor.usage.v1" + suffix, "yes");
      });
      let release!: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      await p.route("**/UsagePanel-*.js", async (r) => {
        await gate;
        await r.fallback();
      });
      const fallback = setTimeout(release, 9000);
      try {
        await p.goto(backup + "?lang=zh&utm_source=class#/web-" + area, {
          waitUntil: "domcontentloaded",
        });
        if (area === "seeker") await searchAndSave(p, area);
        else {
          await p.route("https://api.github.com/**", (r) =>
            r.fulfill({
              json: {
                items: [
                  {
                    title: "Improve KV cache",
                    html_url: "https://github.com/vllm-project/vllm/pull/9",
                    user: { type: "User", login: "private-qa" },
                    pull_request: { merged_at: "2026-01-04T16:00:00Z" },
                  },
                ],
              },
            }),
          );
          await p.locator("#qs-role").fill("上海大模型推理优化工程师");
          await b(p, "不限地点 · 代码与论文").click();
          await p.locator(".qs-input button").click();
          await b(p, "加入名单").first().click();
        }
        expect(events).toEqual([]);
      } finally {
        clearTimeout(fallback);
        release();
      }
      await expect
        .poll(() => events.map((e) => e[2]))
        .toEqual(["open", "search", "result", "save"]);
      expect(events.every((e) => e.at(-1) === "flow_other:class")).toBe(true);
      expect(errors).toEqual([]);
    },
  );
}

test("a mobile visitor can try both examples without consenting or starting a search", async ({
  page: p,
  baseURL,
}) => {
  const { events } = await simulate(p, baseURL!, backup);
  await p.setViewportSize({ width: 375, height: 667 });
  await p.goto(backup + "?lang=zh#/web-seeker");
  await b(p, "同意统计").waitFor();
  await expect(b(p, "联网搜职位")).toBeInViewport({ ratio: 1 });
  await b(p, "上海 · 数据分析师").click();
  await expect(p.getByLabel("工作地点", { exact: true })).toHaveValue(
    "Shanghai",
  );
  await expect(b(p, "联网搜职位")).toBeFocused();
  await p.goto(backup + "?lang=zh#/web-recruit");
  await b(p, "不用了").waitFor();
  await expect(b(p, "填入示例岗位")).toBeInViewport({ ratio: 1 });
  await b(p, "填入示例岗位").click();
  await expect(b(p, "上海优先找人")).toBeEnabled();
  await expect(p.locator(".qs-public")).toContainText("GitHub");
  await p.locator("#qs-role").fill("Unrecognised private role");
  await expect(p.getByText(/请在上方补充/)).toBeVisible();
  await p.getByLabel("自定义公开检索词").fill("Rust");
  await expect(b(p, "搜索人选")).toBeEnabled();
  await b(p, "同意统计").click();
  await expect.poll(() => events.map((e) => e[2])).toEqual(["open"]);
  expect(events[0][1]).toBe("recruit");
});

test("invalid fields, missing private key and preset changes do not count as searches", async ({
  page: p,
  baseURL,
}) => {
  const { events } = await simulate(p, baseURL!, main);
  await p.goto(main + "?lang=zh#/web-seeker");
  await b(p, "同意统计").click();
  await p.getByLabel("职位关键词", { exact: true }).fill("test@example.org");
  await b(p, "联网搜职位").click();
  await expect(p.locator(".ws-live [role=alert]")).toContainText(
    "请填写职位词",
  );
  await b(p, "香港 · 信用分析师").click();
  await p.getByLabel("职位来源", { exact: true }).selectOption("Tavily");
  await b(p, "联网搜职位").click();
  await expect(p.locator(".ws-live [role=alert]")).toContainText("Tavily");
  await searchAndSave(p, "seeker");
  await expect
    .poll(() => events.map((e) => e[2]))
    .toEqual(["open", "search", "result", "save"]);
});

test("opting in after a completed search never replays it", async ({
  page: p,
  baseURL,
}) => {
  const { events } = await simulate(p, baseURL!, backup);
  await p.goto(backup + "?lang=zh#/web-seeker");
  await searchAndSave(p, "seeker");
  await expect(b(p, "已收藏 · 打开")).toBeVisible();
  expect(events).toEqual([]);
  await b(p, "同意统计").click();
  await expect
    .poll(() => events)
    .toEqual([
      ["live", "seeker", "open", "direct", "first", "flow_other:direct"],
    ]);
  await b(p, "重新搜索").click();
  await expect
    .poll(() => events.map((e) => e[2]))
    .toEqual(["open", "search", "result"]);
});

for (const [slug, area, source] of [
  ["job-search", "seeker", "phd"],
  ["recruiting", "recruit", "class"],
]) {
  test(
    "Chinese guide on the alternate site attributes the first " +
      area +
      " open after consent",
    async ({ page: p, baseURL }) => {
      const { events, errors } = await simulate(p, baseURL!, backup);
      await p.route(backup + slug + "-zh?*", (r) =>
        r.fulfill({ path: "dist/" + slug + "-zh.html" }),
      );
      await p.goto(
        backup + slug + "-zh?utm_source=" + source + "&private=discard",
      );
      await p.locator("a.try").click();
      await expect(p).toHaveURL(
        backup + "?lang=zh&utm_source=" + source + "#/web-" + area,
      );
      await expect(b(p, "同意统计")).toBeVisible();
      expect(events).toEqual([]);
      await b(p, "同意统计").click();
      await expect
        .poll(() => events)
        .toEqual([
          ["live", area, "open", source, "first", "flow_other:" + source],
        ]);
      expect(errors).toEqual([]);
    },
  );
}

// This is intentionally outside page.route: Chromium may send a keepalive
// request after navigation destroys the page. The browser itself must deny it.
test("unmocked traffic cannot leave the isolated browser", async ({browser}, info) => {
  const context = await browser.newContext({serviceWorkers:"allow"});
  try {
    const page = await context.newPage();
    const args = info.project.use.launchOptions?.args || [];
    expect(args).toContain("--proxy-server=http://127.0.0.1:9");
    expect(args.some(arg => arg.startsWith("--host-resolver-rules=") && arg.includes("MAP * ~NOTFOUND"))).toBe(true);
    await expect(page.goto("https://analytics.invalid/")).rejects.toThrow(/ERR_PROXY_CONNECTION_FAILED|ERR_NAME_NOT_RESOLVED/);
  } finally {
    await context.close();
  }
});
