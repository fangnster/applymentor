import { test, expect } from "@playwright/test";
const btn = (p, name) =>
  p.getByRole("button", { name, exact: typeof name === "string" });
test("unknown and restricted routes never masquerade as Jobs", async ({
  page: p,
}) => {
  for (const [path, heading] of [
    ["demo/ai", "AI & budget"],
    ["demo/job/missing", "Job unavailable"],
    ["demo/nonsense", "Page unavailable"],
  ]) {
    await p.goto("/#/" + path);
    await expect(p.locator("main h1")).toHaveText(heading);
  }
});
test("local AI deep link, refresh, settings, keyboard search and mobile menu", async ({
  page: p,
}) => {
  await p.goto("/#/app/ai");
  await expect(p.getByLabel("Provider name")).toBeVisible();
  await p.reload();
  await expect(p.getByLabel("Daily token limit")).toBeVisible();
  await btn(p, "Settings").click();
  await btn(p, "AI providers & usage").click();
  await expect(p.getByLabel("Provider name")).toBeVisible();
  await p.keyboard.press("Control+k");
  const q = p.getByRole("searchbox");
  await expect(q).toBeFocused();
  await q.fill("模型 预算");
  await btn(p.locator("main"), "AI & budget").click();
  await expect(p.getByLabel("Provider name")).toBeVisible();
  await p.setViewportSize({ width: 390, height: 740 });
  await btn(p, "Menu").click();
  await btn(p, "Jobs").click();
  await btn(p, "Menu").click();
  await btn(p, "AI & budget").click();
  await expect(p.getByLabel("Provider name")).toBeVisible();
});
test("local search combines words, aliases and stages, handles zero and Back", async ({
  page: p,
}) => {
  await p.goto("/#/demo/jobs");
  const q = p.getByRole("searchbox");
  await q.fill("  远程   ＯＲＢＩＴ  后端 ");
  await expect(p.locator(".row")).toHaveCount(1);
  await p.locator(".row").click();
  await p.goBack();
  await expect(q).toHaveValue(/ＯＲＢＩＴ/);
  await q.fill("nonexistent");
  await expect(p.getByText("No matching jobs")).toBeVisible();
  await btn(p, "Clear filters").click();
  await expect(p.locator(".row")).toHaveCount(5);
  await p.getByLabel("Job stage").selectOption("Applied");
  await expect(p.locator(".row")).toHaveCount(1);
  await btn(p, "Search").click();
  await q.fill("reservation service");
  await btn(p, "Profile").last().click();
  await expect(p.locator("main h1")).toHaveText("Your profile");
});

test("public site, FAQ, resource categories, search, copy and installation", async ({
  page: p,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await p.goto("/");
  await p.getByRole("link", { name: "Features", exact: true }).click();
  for (const item of await p.locator("details").all()) {
    await item.locator("summary").click();
    await expect(item.locator("p")).toBeVisible();
  }
  await p.getByRole("link", { name: "Resources" }).first().click();
  const category = p.getByLabel("Category"),
    query = p.getByLabel("Search library");
  await expect(p.locator("details")).toHaveCount(239);
  for (const value of await category
    .locator("option")
    .allTextContents()
    .then((a) => a.slice(1))) {
    await category.selectOption(value);
    await expect(p.locator("details").first()).toBeVisible();
  }
  await query.fill("no such record zxzx");
  await expect(p.getByText("No matching resources")).toBeVisible();
  await btn(p, "Clear filters").click();
  await query.fill("LinkedIn alerts");
  const item = p.locator("details").filter({ hasText: "Set separate alerts" });
  await item.locator("summary").click();
  await expect(item.locator("a")).toHaveAttribute("href", /linkedin.com/);
  await item.getByRole("button", { name: "Copy" }).click();
  expect(await p.evaluate(() => navigator.clipboard.readText())).toContain(
    "Set separate alerts",
  );
  await p.getByRole("link", { name: "Quick start" }).click();
  await expect(p.getByText("bash start.sh")).toBeVisible();
  await p.getByRole("link", { name: "Try live demo" }).click();
  await expect(p.getByRole("link",{name:"Find people for a role"})).toBeVisible();
  await p.getByRole("link",{name:"Look for work"}).click();
  await expect(btn(p, /Start tour/)).toBeVisible();
});
test("dashboard stage drill-down, all stages, reminders, shortcuts and theme", async ({
  page: p,
}) => {
  await p.goto("/#/demo");
  await btn(p, "Explore freely").click();
  await p.locator(".stat").nth(1).click();
  await expect(p.locator(".board section")).toHaveCount(1);
  await btn(p, "All stages").click();
  await expect(p.locator(".board section")).toHaveCount(5);
  await btn(p, "Today").click();
  await btn(p, "Prepare for interview").click();
  await expect(p).toHaveURL(/job\/demo3/);
  await btn(p, "Tasks").click();
  await expect(p.locator("main h1")).toHaveText("Next actions");
  await p.getByRole("button", { name: /Practice tasks/ }).click();
  await expect(p).toHaveURL(/growth/);
  await btn(p, "Today").click();
  await btn(p, "Add a job").click();
  await btn(p, "View sample jobs").click();
  await expect(p.locator(".row")).toHaveCount(5);
  await btn(p, "Theme").click();
  await expect(p.locator("html")).toHaveAttribute("data-theme", "dark");
});
test("live discovery handles partial failures, filters before saving and persists only selected roles", async ({
  page: p,
  request,
}) => {
  const state = async () => request.get("/api/v1/state");
  const previous = await state();
  const original = await previous.json();
  const calls: string[] = [];
  await p.route("**/api/v1/scan", (route) => {
    const { query } = route.request().postDataJSON();
    calls.push(query);
    return query === "discord"
      ? route.fulfill({ status: 502, json: { detail: "Board unavailable" } })
      : route.fulfill({
          json: {
            jobs: [
              {
                id: "sample-" + query,
                title: "Backend Engineer",
                company: query,
                location: "Remote",
                jd: "Python",
                url: "https://example.invalid/jobs/" + query,
              },
            ],
          },
        });
  });
  try {
    await p.goto("/#/app/jobs");
    await btn(p, "Find live jobs").click();
    await p.getByLabel("Role, company or skill").fill("后端 Python");
    await p.getByLabel("Location or remote").fill("远程");
    await p.locator(".pick>summary").click();
    await p.getByLabel("ramp").uncheck();
    await btn(p, "Search selected boards").click();
    await expect(p.getByRole("alert")).toContainText("Board unavailable");
    expect(calls.sort()).toEqual(["coinbase", "discord", "figma"]);
    await expect(p.locator("article")).toHaveCount(2);
    await p.getByLabel("Role, company or skill").fill("nothing matches");
    await expect(p.locator("article")).toHaveCount(0);
    await p.getByLabel("Role, company or skill").fill("figma");
    await p.locator("article summary").click();
    await expect(p.locator("article pre")).toHaveText("Python");
    await btn(p, "Add to my jobs").click();
    await expect(p.getByText("Saved locally", { exact: true })).toBeVisible();
    await btn(p, "Open saved job").click();
    await p.reload();
    await expect(p).toHaveURL(/sample-figma/);
    const jobs = (await (await state()).json()).jobs;
    expect(jobs.some((j) => j.id === "sample-figma")).toBeTruthy();
    expect(jobs.some((j) => j.id === "sample-coinbase")).toBeFalsy();
  } finally {
    await p.close();
    await request.put("/api/v1/state", {
      headers: { "If-Match": (await state()).headers().etag },
      data: original,
    });
  }
});

test("model service failure keeps the correct heading and can be retried", async ({
  page: p,
}) => {
  await p.route(
    "**/api/v1/budgets",
    (route) => route.fulfill({ status: 503, json: { detail: "Unavailable" } }),
    { times: 1 },
  );
  await p.goto("/#/app/ai");
  await expect(p.locator("main h1")).toHaveText("AI & budget");
  await btn(p, "Retry").click();
  await expect(p.getByLabel("Daily token limit")).toBeVisible();
});
test("custom board receives only its identifier and local keywords carry over", async ({
  page: p,
}) => {
  const sent: any[] = [];
  await p.route("**/api/v1/scan", (r) => {
    sent.push(r.request().postDataJSON());
    return r.fulfill({ json: { jobs: [] } });
  });
  await p.goto("/#/app/jobs");
  await p.getByRole("searchbox").fill("private phrase");
  await btn(p, "Find live jobs").click();
  await expect(p.getByLabel("Role, company or skill")).toHaveValue(
    "private phrase",
  );
  await p.locator(".pick>summary").click();
  await btn(p, "Clear selection").click();
  await expect(btn(p, "Search selected boards")).toBeDisabled();
  await p.getByText("Include a custom company board").click();
  await p.getByLabel("Board provider").selectOption("lever");
  await p.getByLabel("Company board identifier or URL").fill("example");
  await btn(p, "Search selected boards").click();
  await expect(p.getByRole("status")).toContainText("0 / 0");
  expect(sent).toEqual([{ source: "lever", query: "example" }]);
});
test("PDF, DOCX and Markdown imports show extracted text before acceptance", async ({
  page: p,
  request,
}) => {
  await p.goto("/#/app/profile");
  for (const format of ["pdf", "docx", "md"]) {
    const text = "Fictional project " + format;
    const buffer =
      format === "md"
        ? Buffer.from(text)
        : await (
            await request.post("/api/v1/export", { data: { format, text } })
          ).body();
    await p.getByLabel(/Import résumé/).setInputFiles({
      name: "sample." + format,
      mimeType: "application/octet-stream",
      buffer,
    });
    await expect(p.getByLabel(/Check extraction/)).toHaveValue(
      new RegExp(text),
    );
    await btn(p, "Discard").click();
    await expect(p.getByLabel(/Check extraction/)).toHaveCount(0);
  }
});
test("an updated bundle warns without discarding an open draft", async ({
  page: p,
}) => {
  await p.goto("/#/app/jobs");
  await p.getByRole("searchbox").fill("keep me");
  await p.route("**/", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<script src="./assets/index-new.js"></script>',
    }),
  );
  await p.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(btn(p, "Reload")).toBeVisible();
  await expect(p.getByRole("searchbox")).toHaveValue("keep me");
});

test("each Chinese destination has its own visible heading and fits desktop and mobile", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("/#/app/ai");
  await btn(p, "中").click();
  for (const width of [390, 1280]) {
    await p.setViewportSize({ width, height: 844 });
    for (const [path, title] of Object.entries({
      "app/ai": "模型与预算",
      "app/discover": "在线找职位",
      "app/sources": "添加职位",
      "app/search": "搜索工作台",
      "app/profile": "个人档案",
      "app/growth": "成长",
      "app/settings": "设置与隐私",
      "app/connections": "外部连接",
      "app/assistant": "工作台助手",
      "app/tasks": "下一步",
      "demo/jobs": "职位",
      "demo/applications": "申请管理",
      "demo/job/demo0": "电商运营专员",
      library: "求职资源库",
      install: "在本机运行",
    })) {
      await p.goto("/#/" + path);
      await expect(p.locator("h1")).toHaveText(title);
      await expect(p.locator("h1")).toBeVisible();
      expect
        .soft(
          await p.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          ),
          path + " at " + width,
        )
        .toBeLessThanOrEqual(0);
    }
  }
  expect(errors).toEqual([]);
});

test("fictional discovery explains evidence, filters conflicts and separates title from body", async ({
  page: p,
}) => {
  const external: string[] = [];
  p.on("request", (r) => {
    if (r.url().includes("/api/")) external.push(r.url());
  });
  await p.goto("/#/demo/discover");
  const q = p.getByLabel("Role, company or skill");
  const maple = p.locator("article").filter({ hasText: "Maple Harbor" });
  await expect(maple).toContainText("In your evidence");
  await expect(
    p.locator("article").filter({ hasText: "Fern Atlas" }),
  ).toContainText("Location conflict");
  await p.getByLabel("Hide known conflicts").check();
  await expect(p.getByText("Fern Atlas")).toHaveCount(0);
  await q.fill("后端工程师");
  await expect(p.getByText("Cedar Lane", { exact: false })).toHaveCount(0);
  await p.getByLabel("Search in", { exact: true }).selectOption("all");
  await expect(p.getByText(/Cedar Lane/)).toBeVisible();
  await maple.getByRole("button", { name: "Add to my jobs" }).click();
  await maple.getByRole("button", { name: "Open saved job" }).click();
  await expect(p.locator("h1")).toHaveText("Backend Engineer");
  expect(external).toEqual([]);
});
test("remember one search, restore without requests and forget", async ({
  page: p,
  request,
}) => {
  const path = "/api/v1/state",
    previous = await (await request.get(path)).json();
  const sent: string[] = [];
  await p.route("**/api/v1/scan", (r) => {
    sent.push(r.request().url());
    return r.abort();
  });
  try {
    await p.goto("/#/app/discover");
    await p.getByLabel("Role, company or skill").fill("Rust -intern");
    await p.getByLabel("Location or remote").fill("Europe");
    await p.locator(".pick>summary").click();
    await btn(p, "Clear selection").click();
    await p.getByLabel("Collection").selectOption("Web3");
    await p.getByRole("button", { name: /Select visible/ }).click();
    await btn(p, "Remember search").click();
    await expect(p.getByText("Saved locally", { exact: true })).toBeVisible();
    await p.reload();
    await expect(p.getByLabel("Role, company or skill")).toHaveValue(
      "Rust -intern",
    );
    await expect(p.getByLabel("Location or remote")).toHaveValue("Europe");
    await expect(p.locator(".chosen")).toContainText("Binance");
    expect(sent).toEqual([]);
    const state = await request.get(path);
    const body = await state.json();
    expect(body.searchPreset.scope).toBe("smart");
    const restored = await request.post("/api/v1/restore", {
      headers: { "If-Match": state.headers().etag },
      data: { version: 1, state: body },
    });
    expect(restored.ok()).toBeTruthy();
    await p.reload();
    await btn(p, "Forget").click();
    await expect(p.getByText("Saved locally", { exact: true })).toBeVisible();
    await p.reload();
    await expect(p.getByLabel("Role, company or skill")).toHaveValue("");
  } finally {
    await p.close();
    await request.put(path, {
      headers: { "If-Match": (await request.get(path)).headers().etag },
      data: previous,
    });
  }
});
test("source scans stream results, retry only failures and keep finished rows on stop", async ({
  page: p,
}) => {
  let retry = false,
    hold = false,
    release: any;
  const gate = new Promise<void>((r) => (release = r));
  const calls: string[] = [];
  await p.route("**/api/v1/scan", async (r) => {
    const { query } = r.request().postDataJSON();
    calls.push(query);
    if (hold && query === "discord") await gate;
    if (query === "discord" && !retry)
      return r.fulfill({ status: 502, json: { detail: "Unavailable" } });
    return r.fulfill({
      json: {
        truncated: query === "figma",
        jobs: [
          {
            id: query,
            title: "Engineer",
            company: query,
            jd: "Python",
            location: "Remote",
            url: "https://example.invalid/jobs/" + query,
          },
        ],
      },
    });
  });
  await p.goto("/#/app/discover");
  await btn(p, "Search selected boards").click();
  await expect(btn(p, "Retry failed sources")).toBeVisible();
  await expect(p.locator("article")).toHaveCount(3);
  await expect(p.getByText(/Partial listings/)).toBeVisible();
  retry = true;
  await btn(p, "Retry failed sources").click();
  await expect(p.locator("article")).toHaveCount(4);
  expect(calls).toHaveLength(5);
  expect(calls.at(-1)).toBe("discord");
  hold = true;
  await btn(p, "Search selected boards").click();
  await expect(p.locator("article")).toHaveCount(3);
  await btn(p, "Stop").click();
  release();
  await expect(p.getByText(/Stopped/)).toBeVisible();
  await expect(p.locator("article")).toHaveCount(3);
});
test("Chinese source shortcut requests only V2EX and lets the reader verify the employer", async ({
  page: p,
  request,
}) => {
  const state = () => request.get("/api/v1/state");
  const original = await (await state()).json();
  try {
    const requests: any[] = [];
    await p.route("**/api/v1/scan", (r) => {
      requests.push(r.request().postDataJSON());
      return r.fulfill({
        json: {
          jobs: [
            {
              id: "thread1",
              platform: "v2ex",
              company: "",
              title: "深圳 Go 后端",
              location: "深圳",
              jd: "Go and SQL",
              url: "https://www.v2ex.com/t/123",
              requisitionId: "123",
            },
          ],
        },
      });
    });
    await p.goto("/#/app/discover");
    await btn(p, "Chinese developer posts").click();
    await btn(p, "Search selected boards").click();
    await btn(p, "Add to my jobs").click();
    expect(requests).toEqual([{ source: "v2ex", query: "latest" }]);
    await btn(p, "Open saved job").click();
    await p.getByLabel("Employer in the original post").fill("Fictional team");
    await expect(p.getByText("Saved locally").first()).toBeVisible();
    await p.reload();
    await expect(p.getByLabel("Employer in the original post")).toHaveValue(
      "Fictional team",
    );
  } finally {
    await p.close();
    expect(
      (
        await request.put("/api/v1/state", {
          headers: { "If-Match": (await state()).headers().etag },
          data: original,
        })
      ).ok(),
    ).toBeTruthy();
  }
});
