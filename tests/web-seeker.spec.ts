import { test, expect, type Page } from "./public-browser";
import { readFile } from "node:fs/promises";
const web = "./?lang=zh#/web-seeker";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function openArchive(p:Page){
  await button(p,"使用指南").click();
  await button(p,"离线职位库").click();
}
const key = "applymentor.web.jobseeker.v1";
test("browser job search, private edit, practice, backup and restore", async ({
  page: p,
}) => {
  const errors = [],
    requests = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (r.method() !== "GET" || /\/api\/|PRIVATE|^https:/.test(r.url()))
      requests.push(r.url());
  });
  await p.goto("./?lang=zh");
  await p
    .locator('.am-role a[href="#/web-seeker"]')
    .first()
    .click();
  await openArchive(p);
  await expect(p.locator(".ws-job")).toHaveCount(8);
  await p.getByLabel("职位或公司").fill("信用分析師");
  await p.getByLabel("工作地点").fill("香港");
  await p.getByLabel("职位来源").selectOption("LinkedIn");
  await expect(p.locator(".ws-job")).toHaveCount(3);
  await button(p, "固收研究").click();
  await expect(p.locator(".ws-job")).toHaveCount(2);
  await p.getByLabel("职位或公司").fill("Asian High Yield");
  await expect(p.locator(".ws-job")).toHaveCount(1);
  await expect(p.getByRole("link", { name: "LinkedIn" })).toHaveAttribute(
    "href",
    /keywords=Asian\+High\+Yield&location=Hong\+Kong/,
  );
  await button(p, "收藏并准备").click();
  await button(p, "修改简历").click();
  await button(p, "导入简历").click();
  const txt =
    "PRIVATE\n独立研究高收益债发行人，支持保险投资决策。\n研究计划\n信用评级模型拟将加入其他数据。";
  await p.locator(".ws-file input").setInputFiles({
    name: "cv.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(txt),
  });
  await expect(
    p.getByRole("textbox", { name: "简历底稿", exact: true }),
  ).toHaveValue(txt);
  await button(p, "保存底稿").click();
  await expect(p.locator(".ws-excerpt")).toHaveCount(1);
  await button(p, "用底稿起草").click();
  await button(p, "定位原句").click();
  const editor = p.getByLabel("编辑正文");
  await expect
    .poll(() =>
      editor.evaluate((el: HTMLTextAreaElement) =>
        el.value.slice(el.selectionStart, el.selectionEnd),
      ),
    )
    .toContain("高收益债");
  await editor.fill("PRIVATE draft");
  await p.locator('[data-topic="resume"]').click();
  await expect(p.locator(".am-exercise")).toContainText("SQL");
  await p.keyboard.press("Escape");
  await expect(editor).toHaveValue("PRIVATE draft");
  await button(p, "预览").click();
  await expect(p.locator(".ws-paper")).toHaveText("PRIVATE draft");
  await button(p, "面试准备").click();
  await button(p, "下一题").click();
  await expect(p.locator("h2")).toContainText("回收率");
  await p.getByLabel("我的回答").fill("PRIVATE answer");
  await p.locator('[data-topic="practice"]').click();
  await expect(p.locator(".am-exercise")).toContainText("债券回收率");
  await expect(p.locator(".am-exercise")).not.toContainText("偿债压力");
  await p.keyboard.press("Escape");
  await p.getByLabel("面试方向").selectOption("credit");
  await p.getByLabel("我的回答").fill("PRIVATE practice");
  await p.locator('[data-topic="practice"]').click();
  await p.locator(".am-exercise summary").click();
  await expect(p.locator(".am-exercise details")).toContainText("缺口 200");
  await p.keyboard.press("Escape");
  await expect(p.getByLabel("我的回答")).toHaveValue("PRIVATE practice");
  await p.getByLabel("面试方向").selectOption("bonds");
  await button(p, "下一题").click();
  await expect(p.getByLabel("我的回答")).toHaveValue("PRIVATE answer");
  await button(p, "投递跟踪").click();
  await p.getByLabel("申请进度").selectOption("2");
  await p.getByLabel("下次跟进").fill("2020-10-30");
  await p.getByLabel("跟进记录").fill("PRIVATE note");
  await p.reload();
  await p.locator("nav button").nth(1).click();
  await p.getByLabel("按进度筛选").selectOption("due");
  await p.locator(".ws-saved").click();
  await expect(p.getByLabel("跟进记录")).toHaveValue("PRIVATE note");
  await expect(p.getByLabel("投递日期")).not.toHaveValue("");
  await button(p, "修改简历").click();
  await expect(editor).toHaveValue("PRIVATE draft");
  await button(p, "面试准备").click();
  await button(p, "第 2 题").click();
  await expect(p.getByLabel("我的回答")).toHaveValue("PRIVATE answer");
  await button(p, "简历与数据").click();
  await expect(p.locator("textarea")).toHaveValue(txt);
  await p.getByText(/备份、恢复与清除/).click();
  const downloading = p.waitForEvent("download");
  await button(p, "导出已保存资料").click();
  const bytes = await readFile(await (await downloading).path());
  p.on("dialog", (d) => d.accept());
  await button(p, "清除求职资料").click();
  await expect(p.locator("textarea")).toHaveValue("");
  const restore = p.getByLabel("恢复备份");
  await restore.setInputFiles({
    name: "data.json",
    mimeType: "application/json",
    buffer: bytes,
  });
  await expect(p.locator("textarea")).toHaveValue(txt);
  const bad = JSON.parse(bytes.toString());
  bad.data.jobs[0].url = "javascript:alert(1)";
  await restore.setInputFiles({
    name: "data.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(bad)),
  });
  await expect(p.getByRole("alert")).toContainText("无效");
  await expect(p.locator("textarea")).toHaveValue(txt);
  expect(errors).toEqual([]);
  expect(requests).toEqual([]);
});
test("manual posting duplication, mobile layout, language and file imports", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 360, height: 740 });
  await p.goto(web);
  await openArchive(p);
  await p.getByLabel("职位或公司").fill("unrelated");
  await button(p, "重置筛选").click();
  await p.getByLabel("职位来源").selectOption("JobsDB");
  await expect(p.locator(".ws-job")).toHaveCount(5);
  await p.locator(".ws-job").first().getByRole("button").click();
  await button(p, "找工作").click();
  await button(p, "粘贴职位").click();
  const paste = p.getByLabel("岗位描述");
  await paste.fill(
    "职位：分析师\n公司：机构\n职位链接：https://hk.jobsdb.com/job/96395001?ref=test\n信用债研究",
  );
  await expect(p.getByLabel("面试方向")).toHaveValue("bonds");
  await button(p, "收藏并准备").click();
  await expect(p.getByRole("status")).toContainText("已收藏");
  await button(p, "找工作").click();
  await button(p, "粘贴职位").click();
  await button(p, "清空表单").click();
  await paste.fill("职位：风控\n公司：虚构银行\n负责交易对手风险");
  await p.getByLabel("原文链接", { exact: false }).fill("http://example.org");
  await button(p, "收藏并准备").click();
  await expect(p.getByRole("alert")).toContainText("https");
  await p.getByLabel("原文链接", { exact: false }).fill("");
  await button(p, "收藏并准备").click();
  await button(p, "EN").click();
  await button(p, "Interview practice").click();
  await expect(p.locator("h2")).toContainText("counterparty");
  for (const name of ["Tailor résumé", "Résumé & data", "Find jobs"]) {
    await button(p, name).click();
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    if (name === "Résumé & data") {
      for (const ext of ["docx", "pdf"]) {
        const file = p.locator(".ws-file input");
        await file.setInputFiles("public/examples/resume-zh." + ext);
        await expect(p.getByRole("status")).toContainText("Text extracted");
        expect(
          (await p.locator("textarea").inputValue()).length,
        ).toBeGreaterThan(50);
        await p.locator("textarea").fill("");
      }
    }
  }
  expect(
    await p.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)).jobs.length,
      key,
    ),
  ).toEqual(2);
});
test("do not overwrite a second tab or unreadable records", async ({
  page: p,
}) => {
  await p.goto(web);
  await openArchive(p);
  await p.evaluate((k) => localStorage.setItem(k, "invalid"), key);
  await p.locator(".ws-job").first().getByRole("button").click();
  await expect(p.getByRole("alert")).toBeVisible();
  await p.reload();
  await expect(p.getByRole("alert")).toBeVisible();
  expect(await p.evaluate((k) => localStorage.getItem(k), key)).toEqual(
    "invalid",
  );
});
const service = "https://mcp.parallel.ai/mcp";
const tavilySearch = "https://api.tavily.com/search";
const exaSearch = "https://mcp.exa.ai/mcp";
// Offline fixtures must never leak test searches to a live backup.
test.beforeEach(async ({page}) => {
  for (const url of [tavilySearch, exaSearch, "https://boards-api.greenhouse.io/**", "https://ats.openout.mihoyo.com/**", "https://api.smartrecruiters.com/**", "https://applymentor-web.pages.dev/v1/hk-openings"])
    await page.route(url, r => r.fulfill({status:503}));
});
// Existing board fixtures are independent of the changing public directory.
test.beforeEach(async ({page}) => {
  await page.route("**/employer-jobs.json", r=>r.fulfill({json:{jobs:[]}}));
});
const time = new Date().toISOString();
const packets = (results: any[]) =>
  "event: message\ndata: " +
  JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    result: { content: [{ type: "text", text: JSON.stringify({ results }) }] },
  }) +
  "\n\n";
const listLI =
  "* [Corporate Credit Analyst](https://hk.linkedin.com/jobs/view/bank-credit-analyst-111111?ref=abc)\n### Corporate Credit Analyst\n#### [Demo Bank](https://hk.linkedin.com/company/example)\nHong Kong SAR\n22 hours ago\n* [Credit Analyst](https://hk.linkedin.com.evil.invalid/jobs/view/222)\n#### [Wrong](https://example.org)\nHong Kong\n1 day ago";
const listJD =
  "### [Senior Credit Analyst](https://hk.jobsdb.com/job/333333?tracking=123)\nat [Sample Finance](https://hk.jobsdb.com/jobs)\nThis is a Full time job\nHong Kong SAR\n* Bond investments\n3d ago\n### [Credit Research](https://hk.jobsdb.com/job/444444)\nat [Other](https://hk.jobsdb.com/jobs)\n2d ago";
test("search both boards, deduplicate, filter, save in place and load requirements without sharing records", async ({
  page: p,
}) => {
  const calls: string[] = [];
  await p.route(service, async (route) => {
    calls.push(route.request().postData());
    const { urls } = route.request().postDataJSON().params.arguments;
    if (!urls) return route.fulfill({body: packets([])});
    const detail = urls[0].includes("/jobs/view/");
    if (detail) await new Promise((r) => setTimeout(r, 600));
    await route.fulfill({
      contentType: "text/event-stream",
      body: packets(
        urls.map((url) => ({
          url,
          acquired_at: time,
          full_content: detail
            ? "**Responsibilities** Evaluate credit applications and monitor the credit quality of commercial borrowers in the region.\n* ### Seniority level\nNot part of the role"
            : url.includes("linkedin")
              ? listLI
              : listJD,
        })),
      ),
    });
  });
  await p.goto(web);
  await button(p, "简历与数据").click();
  await p.locator("textarea").fill("PRIVATE-RESUME");
  await button(p, "保存底稿").click();
  await button(p, "找工作").click();
  await expect(p.locator(".ws-job")).toHaveCount(0);
  expect(calls).toHaveLength(0);
  await p.getByLabel("职位关键词").fill("香港信用分析師");
  await p.getByLabel("工作地点").fill("香港");
  await button(p, "联网搜职位").click();
  const cards = p.locator(".ws-job");
  await expect(cards).toHaveCount(2);
  await expect(cards.filter({hasText:"Demo Bank"})).toHaveCount(1);
  await p.getByLabel("发布时间").selectOption("1");
  await expect(cards).toHaveCount(1);
  await p.getByLabel("发布时间").selectOption("0");
  await p.getByLabel("筛选搜索结果来源").selectOption("JobsDB");
  await expect(cards).toHaveCount(1);
  await button(p, "收藏职位").click();
  await expect(cards).toHaveCount(1);
  await p.getByLabel("筛选搜索结果来源").selectOption("LinkedIn");
  await button(p, "收藏职位").click();
  await button(p, "已收藏 · 打开").click();
  await button(p, "联网读取岗位要求").click();
  await p.getByLabel("跟进记录").fill("PRIVATE-NOTE");
  await expect(p.getByText("已保存，请对照原站核实。")).toBeVisible();
  await expect(p.locator(".ws-brief")).toContainText("commercial borrowers");
  await expect(p.locator(".ws-brief")).not.toContainText("Not part");
  await expect(p.getByLabel("跟进记录")).toHaveValue("PRIVATE-NOTE");
  expect(calls).toHaveLength(4);
  expect(calls.join("")).not.toMatch(/PRIVATE|ref=abc|tracking/);
  const lists = calls.slice(0, 3).map(call => JSON.parse(call).params.arguments.urls).filter(Boolean);
  expect(lists.map(batch => batch.length).sort()).toEqual([1,2]);
  expect(lists.flat().sort()).toEqual([
    "https://hk.linkedin.com/jobs/credit-analyst-jobs?sortBy=DD",
    "https://hk.jobsdb.com/credit-analyst-jobs",
    "https://hk.jobsdb.com/credit-analyst-jobs?sortmode=ListedDate",
  ].sort());
  await p.reload();
  await p.locator("nav button").nth(1).click();
  await expect(p.locator(".ws-saved")).toHaveCount(2);
});
test("one source stale, offline, cancellation and quota do not show sample jobs", async ({
  page: p,
}) => {
  let mode = "stale";
  await p.route(service, async (route) => {
    if (mode === "offline") return route.abort();
    if (mode === "limit") return route.fulfill({ status: 429, body: "" });
    if (mode === "wait") await new Promise((r) => setTimeout(r, 400));
    const { urls } = route.request().postDataJSON().params.arguments;
    if (!urls) return route.fulfill({body: packets([])});
    await route.fulfill({
      contentType: "application/json",
      body: packets(
        urls.map((url) => ({
          url,
          acquired_at: url.includes("jobsdb") ? "2020-01-01" : time,
          full_content: url.includes("jobsdb") ? listJD : listLI,
        })),
      ),
    });
  });
  await p.goto(web);
  await button(p, "联网搜职位").click();
  await expect(p.locator(".ws-unavailable")).toContainText("JobsDB");
  await expect(p.locator(".ws-job")).toHaveCount(1);
  mode = "limit";
  await button(p, "重新搜索").click();
  await expect(p.getByRole("alert")).toContainText("额度");
  await expect(p.locator(".ws-job")).toHaveCount(1);
  await expect(p.locator(".ws-cache")).toContainText("本机缓存");
  mode = "offline";
  await button(p, "重新搜索").click();
  await expect(p.getByRole("alert")).toContainText("检查网络");
  // An opaque failure now pauses the index. Exercise cancellation after it resumes.
  await p.clock.setFixedTime(new Date(Date.now() + 301000));
  mode = "wait";
  await button(p, "重新搜索").click();
  await button(p, "取消搜索").click();
  await p.getByLabel("职位关键词").fill("example@example.org");
  await button(p, "联网搜职位").click();
  await expect(p.getByRole("alert")).toContainText("邮箱");
  await expect(p.locator(".ws-job")).toHaveCount(0);
});
test("explicit model previews, in-memory keys, switching and failure handling", async ({
  page: p,
}) => {
  const calls = [];
  const api = async (r) => {
    const req = r.request();
    calls.push([req.url(), req.headers().authorization, req.postDataJSON()]);
    if (calls.length === 3)
      return r.fulfill({ status: 401, body: "do not show this" });
    return r.fulfill({
      json: {
        choices: [{ message: { content: "A draft to review" } }],
        usage: { total_tokens: 61 },
      },
    });
  };
  await p.route("https://api.deepseek.com/**", api);
  await p.route("https://dashscope.aliyuncs.com/**", api);
  await p.goto(web);
  await openArchive(p);
  await button(p, "收藏并准备").first().click();
  await button(p, "面试准备").click();
  await p
    .getByLabel("我的回答")
    .fill("Review credit at test@example.org or +86 13812345678.");
  await button(p, "AI 点评回答").click();
  await p.getByLabel("API 密钥").fill("demo-secret-1");
  await button(p, "下一步，预览内容").click();
  const input = p.getByLabel("发送前预览");
  await expect(input).toHaveValue(/Review credit/);
  await expect(input).not.toHaveValue(/example|13812345678/);
  await input.fill("Only this text.");
  expect(calls).toHaveLength(0);
  await button(p, "确认发送给模型").click();
  await expect(p.getByRole("dialog")).toContainText("61 tokens");
  expect(calls[0][0]).toBe("https://api.deepseek.com/chat/completions");
  expect(calls[0][1]).toBe("Bearer demo-secret-1");
  expect(calls[0][2].messages).toEqual([
    { role: "user", content: "Only this text." },
  ]);
  await button(p, "关闭").click();
  await button(p, "修改简历").click();
  await button(p, "AI 英文摘要").click();
  await button(p, "切换模型").click();
  await p.getByLabel("模型服务").selectOption("qwen");
  await expect(p.getByLabel("API 密钥")).toHaveValue("");
  await p.getByLabel("API 密钥").fill("demo-secret-2");
  await p.getByLabel("北京业务空间 ID").fill("test.example.com");
  await expect(button(p, "下一步，预览内容")).toBeDisabled();
  await p.getByLabel("北京业务空间 ID").fill("");
  await button(p, "下一步，预览内容").click();
  await button(p, "确认发送给模型").click();
  await button(p, "插入这份简历的开头").click();
  await expect(p.getByLabel("编辑正文")).toHaveValue("A draft to review");
  expect(calls[1][0]).toBe(
    "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
  );
  expect(calls[1][1]).toBe("Bearer demo-secret-2");
  expect(calls[1][2].model).toBe("qwen-plus");
  await button(p, "投递跟踪").click();
  await button(p, "AI 分析匹配").click();
  await button(p, "确认发送给模型").click();
  await expect(p.getByRole("alert")).toContainText("请检查密钥");
  await p.keyboard.press("Escape");
  await button(p, "简历与数据").click();
  await p.getByText(/备份、恢复与清除/).click();
  const pending = p.waitForEvent("download");
  await button(p, "导出已保存资料").click();
  expect(
    (await readFile(await (await pending).path())).toString(),
  ).not.toContain("demo-secret");
  expect(
    await p.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
  ).not.toContain("demo-secret");
  await p.reload();
  await button(p, "AI 设置").click();
  await expect(p.getByLabel("API 密钥")).toHaveValue("");
  expect(calls).toHaveLength(3);
});
test("optional connectivity check, cached results, transfer and merge", async ({
  page: p,
}) => {
  let replies = 0;
  await p.route("https://**/*", async (r) => {
    const req = r.request();
    expect(req.headers().authorization).toBeUndefined();
    if (req.url().startsWith("https://boards-api.greenhouse.io/")) {
      expect(req.method()).toBe("GET");
      expect(req.headers().referer).toBeUndefined();
      return r.fallback();
    }
    replies++;
    if (req.url() !== service) {
      expect(req.postData()).toBe("{}");
      return r.fulfill({ status: 401, body: "" });
    }
    const data = req.postDataJSON();
    if (data.params?.name === "web_search") return r.fulfill({body: packets([])});
    if (data.method === "tools/list")
      return r.fulfill({ json: { tools: ["web_fetch"] } });
    return r.fulfill({
      body: packets(
        data.params.arguments.urls.map((url) => ({
          url,
          acquired_at: time,
          full_content: url.includes("linkedin") ? listLI : listJD,
        })),
      ),
    });
  });
  await p.goto(web);
  await p.locator(".ws-connect summary").click();
  await button(p, "检测当前网络").click();
  await expect(
    p.locator(".ws-connect .ws-tag").filter({ hasText: "可连接" }),
  ).toHaveCount(3);
  await expect(p.getByRole("link", { name: "中银香港" })).toHaveAttribute(
    "href",
    /Credit%20Analyst/i,
  );
  await p.getByRole("checkbox",{name:/下次打开时|Refresh the last search/}).uncheck();
  await button(p, "联网搜职位").click();
  await expect(p.locator(".ws-job")).toHaveCount(2);
  await p.reload();
  await expect(p.locator(".ws-cache")).toContainText("本机缓存");
  await expect(p.locator(".ws-job")).toHaveCount(2);
  await button(p, "收藏职位").first().click();
  await button(p, "清除搜索缓存").click();
  await button(p, "简历与数据").click();
  await p.locator("textarea").fill("Current master");
  await button(p, "保存底稿").click();
  const data = await p.evaluate(
    (k) => JSON.parse(localStorage.getItem(k)),
    key,
  );
  data.resume = "Backup master";
  data.jobs[0].note = "Do not overwrite";
  data.jobs.push({
    ...data.jobs[0],
    id: "copied",
    url: "https://www.example.org/jobs/347",
    company: "Another job",
  });
  await p.getByText(/备份、恢复与清除/).click();
  p.on("dialog", (d) => d.accept());
  const upload = () =>
    p.getByLabel("合并导入新职位").setInputFiles({
      name: "data.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        JSON.stringify({ workspace: "applymentor.seeker.v1", data }),
      ),
    });
  await upload();
  await expect(p.locator(".ws-flash")).toContainText("合并完成");
  await upload();
  await expect(p.locator(".ws-flash")).toContainText("没有新增");
  const merged = await p.evaluate(
    (k) => JSON.parse(localStorage.getItem(k)),
    key,
  );
  expect(merged.resume).toBe("Current master");
  expect(merged.jobs).toHaveLength(2);
  expect(merged.jobs[1].note).toBe("");
  expect(replies).toBe(6);
});

test("desktop launcher and full workspace lead to the same online job records", async ({
  page: p,
}) => {
  await p.route("**/api/v1/workspaces", (route) =>
    route.fulfill({ json: { hasApplicant: false } }),
  );
  await p.goto("./?lang=zh#/start");
  const launch = p.getByRole("link", { name: /联网求职/ });
  await launch.click();
  await openArchive(p);
  await button(p, "收藏并准备").first().click();
  await p.getByLabel("跟进记录").fill("Desktop test");
  await p.getByRole("link", { name: "返回完整桌面工作台" }).click();
  await expect(p).toHaveURL(/#\/app/);
  await launch.click();
  await p.locator("nav button").nth(1).click();
  await p.locator(".ws-saved").click();
  await expect(p.getByLabel("跟进记录")).toHaveValue("Desktop test");
});

test("legacy job bookmark opens in both languages and separates board links from search", async ({
  page: p,
}) => {
  const sent = [];
  p.on("request", (r) => {
    if (r.isNavigationRequest()) return;
    const u = new URL(r.url());
    if (!/^https?:$/.test(u.protocol)) return;
    // The legacy bookmark loads the normal app shell and its static assets.
    if (
      u.origin !== new URL(p.url()).origin ||
      r.method() !== "GET" ||
      u.search ||
      u.pathname.includes("/api/") ||
      /test(?:%40|@)example/i.test(u.href)
    ) sent.push(r.url());
  });
  await p.setViewportSize({ width: 375, height: 780 });
  for (const lang of ["en", "zh"]) {
    await p.goto("./ApplyMentor.html?lang=" + lang);
    const zh = lang === "zh";
    await button(p, zh ? "使用指南" : "User guide").click();
    await expect(p.locator("#ws-how")).toContainText("DeepSeek");
    await p.locator(".ws-other summary").click();
    const title = p.getByLabel(zh ? "职位关键词" : "Job title");
    await title.fill("香港信用分析师");
    const links = p.locator(".ws-other a");
    await expect(links).toHaveCount(8);
    await p.locator('[data-topic="sites"]').click();
    await expect(p.locator(".am-sites a")).toHaveCount(9);
    await expect(p.locator('.am-sites a[href*="?"]')).toHaveCount(0);
    await p.keyboard.press("Escape");
    // The native close event unmounts the extra directory asynchronously.
    await expect(p.locator(".am-sites")).toHaveCount(0);
    await expect(links).toHaveCount(8);
    await expect(title).toHaveValue("香港信用分析师");
    const urls = (
      await links.evaluateAll((a) =>
        a.map((e) => (e as HTMLAnchorElement).href),
      )
    ).map((x) => new URL(x));
    expect(urls.map((u) => u.hostname)).toEqual([
      "www.liepin.com",
      "we.51job.com",
      "www.zhipin.com",
      "h3.maimai.cn",
      "sou.zhaopin.com",
      "hk.indeed.com",
      "www.efinancialcareers.hk",
      "www.seek.com.au",
    ]);
    expect(urls[0].searchParams.get("key")).toBe("信用分析师");
    expect(urls[5].searchParams.get("q")).toBe("Credit Analyst");
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await title.fill("test@example.org");
    await expect(links).toHaveCount(0);
    await expect(p.locator(".ws-links a")).toHaveCount(0);
  }
  expect(sent).toEqual([]);
});

test("Shanghai checks city, matching, deep links, list-only leads and cached saves", async ({
  page: p,
}) => {
  const calls = [];
  await p.route(service, async (r) => {
    const { name, arguments: a } = r.request().postDataJSON().params;
    calls.push(a);
    let rows;
    if (name === "web_fetch") {
      rows = a.urls.map((url) => ({
        url,
        acquired_at: time,
        full_content: url.includes("liepin.com")
          ? "[数据分析师 【 上海-浦东 】 20k](https://www.liepin.com/job/123456789.shtml?pgRef=private)\n\n示例一\n\n[数据分析师 【 杭州 】 30k](https://www.liepin.com/a/8234567.shtml)\n\n外地企业"
          : url.includes("51job.com")
            ? "投递\n数据分析师\n2万\n上海·黄浦区\nSQL\n[示例二 互联网 民营](https://jobs.51job.com/all/coA1.html)"
            : listLI
                .replaceAll(
                  "Corporate Credit Analyst",
                  "Sr Analyst Business Analytics",
                )
                .replaceAll("Hong Kong SAR", "Shanghai, China"),
      }));
    } else if (a.objective.includes("51job")) {
      rows = [
        {
          url: "https://jobs.51job.com/shanghai/100000001.html?ref=private",
          title: "数据分析师招聘 | 上海 | 2万 | 示例三",
          excerpts: ["分析订单"],
        },
      ];
    } else {
      rows = [
        {
          url: "https://www.zhipin.com/job_detail/ABC123abcdefgh.html?ref=private",
          title: "「数据分析师招聘」_示例四招聘",
          excerpts: ["地点：上海，要求：本科"],
        },
        {
          url: "https://www.zhipin.com/job_detail/ABC123abcdefgz.html",
          title: "「数据分析师招聘」_上海异地公司招聘",
          excerpts: ["地点：杭州，要求：本科"],
        },
        {
          url: "https://www.zhipin.com/job_detail/ABC123abcdefgy.html",
          title: "「数据分析师招聘」_已下架招聘",
          excerpts: ["地点：上海，职位已关闭"],
        },
        {
          url: "https://www.zhipin.com.evil.invalid/job_detail/ABC123abcdefgx.html",
          title: "「数据分析师招聘」_伪造招聘",
          excerpts: ["地点：上海，要求：本科"],
        },
        {
          url: "https://www.zhipin.com/job_detail/ABC123abcdefgw.html",
          title: "「数据分析培训讲师招聘」_培训公司招聘",
          excerpts: ["地点：上海，要求：本科"],
        },
      ];
    }
    await r.fulfill({ contentType: "text/event-stream", body: packets(rows) });
  });
  await p.goto(web);
  await p.getByLabel("职位关键词").fill("上海数据分析师");
  const citySources = p.getByLabel("职位来源", { exact: true }).locator("option");
  await expect(citySources.first()).toHaveText("企业直招 + 招聘平台");
  await expect(citySources).toHaveCount(8);
  await expect(p.getByLabel("工作地点")).toHaveValue("上海");
  await p.getByRole("checkbox",{name:/下次打开时|Refresh the last search/}).uncheck();
  await button(p, "联网搜职位").click();
  await expect(button(p, "重新搜索")).toBeVisible();
  expect(calls).toHaveLength(6);
  const batches = calls.filter(c => c.urls).map(c => c.urls);
  expect(batches).toHaveLength(4);
  for (const urls of batches)
    expect(new Set(urls.map(url => new URL(url).hostname)).size).toBe(1);
  expect(batches.flat().find(url => url.includes("linkedin.com"))).toContain(
    "keywords=Data+Analyst&location=Shanghai",
  );
  const cards = p.locator(".ws-job");
  await expect(cards).toHaveCount(3);
  for (const name of ["示例一", "示例三", "示例四"]) {
    const card = cards.filter({ hasText: name });
    await expect(card.locator("a")).not.toHaveAttribute("href", /private/);
    await card.getByRole("button", { name: "收藏职位" }).click();
  }
  await button(p, "相关岗位 · 1").click();
  await expect(cards).toContainText("Business Analytics");
  await button(p, "仅列表线索 · 1").click();
  await expect(cards).toContainText("示例二");
  await button(p, "收藏职位").click();
  await button(p, "已收藏 · 打开").click();
  await expect(button(p, "联网读取岗位要求")).toHaveCount(0);
  await expect(p.getByText(/这条线索没有单独/)).toBeVisible();
  await button(p, "面试准备").click();
  await expect(p.getByRole("heading", { level: 2 })).toContainText("转化率");
  await p.reload();
  await expect(p.locator(".ws-cache")).toContainText("本机缓存");
  await expect(cards).toHaveCount(3);
  await p.getByLabel("筛选搜索结果来源").selectOption("BOSS 直聘");
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText("已收藏");
  await expect(p.getByLabel("发布时间")).toBeDisabled();
  await p.locator("nav button").nth(1).click();
  await expect(p.locator(".ws-saved")).toHaveCount(4);
  expect(calls).toHaveLength(6);
});
test("OpenAI and Claude use separate protocols, approved preview only, no shared secrets", async ({
  page: p,
}) => {
  const requests = [];
  await p.route("https://**/*", (r) => {
    const req = r.request();
    requests.push({
      url: req.url(),
      headers: req.headers(),
      body: req.postDataJSON(),
    });
    return r.fulfill({
      json: req.url().includes("api.openai.com")
        ? {
            choices: [{ message: { content: "Ready" } }],
            usage: { total_tokens: 15 },
          }
        : {
            content: [
              { type: "thinking", thinking: "hide me" },
              { type: "text", text: "First" },
              { type: "text", text: "Second" },
            ],
            usage: { input_tokens: 10, output_tokens: 7 },
            stop_reason: "end_turn",
          },
    });
  });
  await p.goto("./ApplyMentor.html?lang=zh");
  await button(p, "AI 设置").click();
  const provider = p.getByLabel("模型服务"),
    secret = p.getByLabel("API 密钥");
  await provider.selectOption("openai");
  await secret.fill("demo-only-openai");
  await expect(p.locator("dialog[open] a")).toHaveAttribute(
    "href",
    "https://platform.openai.com/api-keys",
  );
  await button(p, "测试连接").click();
  await expect(p.locator("dialog[open]")).toContainText("15 tokens");
  expect(requests[0].url).toBe("https://api.openai.com/v1/chat/completions");
  expect(requests[0].headers.authorization).toBe("Bearer demo-only-openai");
  expect(requests[0].body.messages[0].content).toBe("Reply only OK.");
  expect(requests[0].body.store).toBe(false);
  expect(requests[0].body.enable_thinking).toBeUndefined();
  await provider.selectOption("claude");
  await expect(secret).toHaveValue("");
  await expect(p.locator("dialog[open] a")).toHaveAttribute(
    "href",
    "https://platform.claude.com/settings/keys",
  );
  await secret.fill("demo-only-anthropic");
  await button(p, "本页启用").click();
  await openArchive(p);
  await button(p, "收藏并准备").first().click();
  await button(p, "AI 分析匹配").click();
  await p.getByLabel("发送前预览").fill("Approved text");
  expect(requests).toHaveLength(1);
  await button(p, "确认发送给模型").click();
  await expect(p.locator("dialog[open]")).toContainText("17 tokens");
  await expect(p.getByLabel("模型建议")).toHaveValue("First\nSecond");
  expect(requests[1].url).toBe("https://api.anthropic.com/v1/messages");
  expect(requests[1].headers["x-api-key"]).toBe("demo-only-anthropic");
  expect(requests[1].headers.authorization).toBeUndefined();
  expect(requests[1].headers["anthropic-version"]).toBe("2023-06-01");
  expect(requests[1].body.messages).toEqual([
    { role: "user", content: "Approved text" },
  ]);
  expect(JSON.stringify(requests[1])).not.toContain("demo-only-openai");
  expect(
    await p.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
  ).not.toContain("demo-only");
});
test("both hosted entry points keep the recruiter and job seeker paths separate", async ({
  page: p,
}) => {
  for (const [lang, entry] of [
    ["zh", "./ApplyMentor.html?lang=zh"],
    ["en", "./?lang=en#/web-seeker"],
  ]) {
    await p.goto(entry);
    await p.setViewportSize({ width: 390, height: 840 });
    const recruiter = p.locator('.am-mainnav a[href*="#/web-recruit"]');
    await expect(recruiter).toBeInViewport();
    const next = p.waitForEvent("popup");
    await recruiter.click();
    const tab = await next;
    await expect(tab).toHaveURL(new RegExp("lang=" + lang + "#/web-recruit$"));
    await expect(tab.locator(".shell.recruit")).toBeVisible();
    await expect(
      tab.locator('.am-mainnav a[href="#/web-seeker"]'),
    ).toHaveCount(1);
    await expect(p.locator(".ws-query")).toBeVisible();
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await tab.close();
  }
});

test("Maimai saves one city-matched vacancy, removes trackers and ignores articles, recruiter identity and stale entries", async ({
  page: p,
}) => {
  const href = "https://maimai.cn/n/job/geo/Abc1234567890_-1234567";
  const calls: string[][] = [];
  await p.route(service, async (r) => {
    const { urls } = r.request().postDataJSON().params.arguments;
    calls.push(urls);
    const card = (title: string, city: string, url: string) =>
      "[## " +
      title +
      " 28k-55k·16薪 " +
      city +
      " 3-5年 本科及以上 示例科技 IT/互联网·游戏开发 100~500人 查看职位](" +
      url +
      ")";
    const rows = urls.map((url: string) => ({
      url,
      acquired_at: time,
      full_content:
        url === href
          ? "# 资深数据分析\n上海 · 闵行区 本科及以上 3-5年\nPRIVATE-RECRUITER\nHR·示例科技\n## 职位描述\n负责构建运营数据分析体系，整理、统计、分析业务数据。结合用户生命周期建立指标体系与实验框架，推动业务改善，设计数据看板并独立向管理层提出建议。\n## 职位地址\nPRIVATE-ADDRESS\n## 公司信息\n### 示例科技"
          : [
              card("资深数据分析", "上海", href + "?ref=PRIVATE"),
              card("上海数据分析师", "北京", href.slice(0, -1) + "8"),
              card("数据分析师已下架", "上海", href.slice(0, -1) + "9"),
              card(
                "数据分析师",
                "上海",
                "https://maimai.cn/article/detail?fid=123",
              ),
              card("数据分析师", "上海", href.replace(".cn/", ".cn.fake.com/")),
              card("Java开发", "上海", href.slice(0, -1) + "6"),
            ].join("\n"),
    }));
    await r.fulfill({ contentType: "text/event-stream", body: packets(rows) });
  });
  await p.goto(web);
  await p.getByLabel("职位关键词").fill("Shanghai Data Analyst");
  await p.getByLabel("职位来源", { exact: true }).selectOption("脉脉");
  await p.getByRole("checkbox",{name:/下次打开时|Refresh the last search/}).uncheck();
  await button(p, "联网搜职位").click();
  await expect(p.locator(".ws-job")).toHaveCount(1);
  expect(
    calls[0].every(
      (url) =>
        new URL(url).hostname === "h3.maimai.cn" &&
        new URL(url).searchParams.get("city") === "上海",
    ),
  ).toBeTruthy();
  await expect(p.locator(".ws-job a")).toHaveAttribute("href", href);
  await expect(p.locator(".ws-job")).toContainText("示例科技 · 上海");
  await button(p, "收藏职位").click();
  await p.reload();
  await expect(p.locator(".ws-cache")).toContainText("本机缓存");
  await button(p, "已收藏 · 打开").click();
  await button(p, "联网读取岗位要求").click();
  await expect(p.locator(".ws-brief")).toContainText("运营数据分析体系");
  expect(calls).toHaveLength(2);
  expect(calls[1]).toEqual([href]);
  expect(await p.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "PRIVATE",
  );
});

test("English Maimai pagination merges a new batch, survives failure and stops at the last page", async ({
  page: p,
}) => {
  let count = 0;
  await p.route(service, async (r) => {
    const { urls } = r.request().postDataJSON().params.arguments;
    count++;
    if (count === 2) return r.abort();
    const page = count === 1 ? 6 : 7;
    const url = urls.find((u) => u.endsWith("page=" + page));
    const card = (n: number) =>
      "[## Data Analyst " +
      n +
      " 20k-30k 上海 3-5年 本科及以上 示例公司 查看职位](https://maimai.cn/n/job/geo/Abc1234567890_-123456" +
      n +
      ")";
    await r.fulfill({
      contentType: "text/event-stream",
      body: packets([
        {
          url,
          acquired_at: time,
          full_content: [
            card(1),
            card(page === 6 ? 1 : 2),
            "第 " + page + " 页，共 7 页",
          ].join("\n"),
        },
      ]),
    });
  });
  await p.goto("./ApplyMentor.html?lang=en");
  await p.getByLabel("Job title").fill("Shanghai Data Analyst");
  await p
    .getByLabel("Source", { exact: true })
    .selectOption({ label: "Maimai" });
  await p.getByRole("checkbox",{name:/下次打开时|Refresh the last search/}).uncheck();
  await button(p, "Search jobs").click();
  await expect(p.locator(".ws-job")).toHaveCount(1);
  await button(p, "Check more Maimai listings").click();
  await expect(p.getByRole("alert")).toBeVisible();
  await expect(p.locator(".ws-job")).toHaveCount(1);
  await button(p, "Check more Maimai listings").click();
  await expect(p.locator(".ws-job")).toHaveCount(2);
  await expect(button(p, "Check more Maimai listings")).toHaveCount(0);
  await p.reload();
  await expect(p.locator(".ws-cache")).toContainText("Local results");
  await expect(p.locator(".ws-job")).toHaveCount(2);
  expect(count).toBe(3);
});

test("partial domestic throttling is visible alongside usable results",async({page:p})=>{
  await p.route(service,async r=>{
    const {name,arguments:a}=r.request().postDataJSON().params;
    if(name==="web_search")return r.fulfill({status:429,body:""});
    const hits=a.urls.map(url=>({url,acquired_at:new Date().toISOString(),full_content:url.includes("liepin.com")?"[数据分析师 【 上海-浦东 】 20k](https://www.liepin.com/job/123456789.shtml)\n\n示例公司":"no records"}));
    return r.fulfill({contentType:"text/event-stream",body:packets(hits)})
  });
  await p.goto(web);
  await p.getByLabel("职位关键词").fill("上海数据分析师");
  const citySources = p.getByLabel("职位来源", { exact: true }).locator("option");
  await expect(citySources.first()).toHaveText("企业直招 + 招聘平台");
  await expect(citySources).toHaveCount(8);
  await button(p,"联网搜职位").click();
  await expect(p.getByText(/部分请求被限流/)).toBeVisible();
  await expect(button(p,"重新搜索")).toBeEnabled();
  await expect(p.locator(".ws-unavailable")).toHaveCount(1);
  await expect(p.locator(".ws-job").first()).toContainText("示例公司");
})

test("a slower board cannot block saving, override a filter or revive cancelled jobs", async ({
  page: p,
}) => {
  let release: () => void;
  let gate = new Promise<void>((done) => {
    release = done;
  });
  await p.route(service, async (route) => {
    const { urls } = route.request().postDataJSON().params.arguments;
    if (!urls) return route.fulfill({body: packets([])});
    const slow = urls[0].includes("jobsdb");
    if (slow) await gate;
    await route.fulfill({
      body: packets(
        urls.map((url) => ({
          url,
          acquired_at: time,
          full_content: slow ? listJD : listLI,
        })),
      ),
    });
  });
  await p.goto(web);
  await button(p, "联网搜职位").click();
  await expect(p.locator(".ws-job")).toContainText("Demo Bank");
  await expect(p.getByText(/正在查 JobsDB/)).toBeVisible();
  expect(await p.evaluate(()=>JSON.parse(localStorage.getItem("applymentor.web.seeker.lastSearch.v1")).partial)).toBe(true);
  await expect(p.locator(".ws-unavailable")).toHaveCount(0);
  await button(p, "收藏职位").click();
  await p.getByLabel("筛选搜索结果来源").selectOption("LinkedIn");
  release();
  await expect(button(p, "重新搜索")).toBeEnabled();
  await expect(p.getByLabel("筛选搜索结果来源")).toHaveValue("LinkedIn");
  await expect(button(p, "已收藏 · 打开")).toBeVisible();
  await p.getByLabel("筛选搜索结果来源").selectOption("");
  await expect(p.locator(".ws-job")).toHaveCount(2);
  gate = new Promise<void>((done) => {
    release = done;
  });
  await button(p, "重新搜索").click();
  await expect(button(p, "已收藏 · 打开")).toBeVisible();
  await button(p, "取消搜索").click();
  release();
  await expect(p.getByText(/已停止搜索/)).toBeVisible();
  await expect(p.locator(".ws-job")).toHaveCount(1);
  await button(p, "上海 · 数据分析师").click();
  await expect(p.locator(".ws-job")).toHaveCount(0);
});

test("mainland queue caps parallel requests and cancels queued work", async ({
  page: p,
}) => {
  let release: () => void;
  const gate = new Promise<void>((done) => {
    release = done;
  });
  const seen: string[] = [];
  await p.route(service, async (route) => {
    const { name, arguments: a } = route.request().postDataJSON().params;
    seen.push(name === "web_search" ? "index" : new URL(a.urls[0]).hostname);
    await gate;
    await route.fulfill({ body: packets([]) });
  });
  await p.goto(web);
  await button(p, "上海 · 数据分析师").click();
  await button(p, "联网搜职位").click();
  await expect.poll(() => seen.length).toBe(4);
  expect(seen.sort()).toEqual([
    "h3.maimai.cn",
    "index",
    "index",
    "www.liepin.com",
  ]);
  await button(p, "取消搜索").click();
  release();
  await p.getByLabel("职位来源", { exact: true }).selectOption("LinkedIn");
  await button(p, "联网搜职位").click();
  await expect(button(p, "重新搜索")).toBeEnabled();
  expect(seen.slice(4)).toEqual(["www.linkedin.com"]);
  await expect(p.locator(".ws-unavailable")).toContainText("LinkedIn");
  await expect(p.locator(".ws-unavailable")).not.toContainText("猎聘");
});

test("HK search rejects bad previews, restores local cards before automatic refresh, and retains them offline", async ({
  page: p,
}) => {
  const key = "applymentor.web.seeker.lastSearch.v1";
  let release: () => void;
  let gate = new Promise<void>((done) => {
    release = done;
  });
  let generation = 0;
  let previews = 0;
  const quick = {
    url: "https://www.linkedin.com/jobs/view/111111?tracking=secret",
    title:
      "Corporate Credit Analyst at Demo Bank — Hong Kong SAR | LinkedIn Jobs",
    excerpts: [
      "### Corporate Credit Analyst\n\n[Demo Bank](https://hk.linkedin.com/company/demo) Hong Kong SAR\n\nApply",
    ],
  };
  await p.route(service, async (route) => {
    const { urls } = route.request().postDataJSON().params.arguments;
    if (!urls) {
      previews++;
      return route.fulfill({
        body: packets([
          quick,
          quick,
          {
            ...quick,
            url: "https://www.linkedin.com.evil.invalid/jobs/view/999999",
          },
          {
            ...quick,
            url: "https://www.linkedin.com/jobs/view/222222",
            title: quick.title.replace("Demo Bank", "Other"),
          },
          {
            ...quick,
            url: "https://www.linkedin.com/jobs/view/333333",
            excerpts: [...quick.excerpts, "No longer accepting applications"],
          },
          {
            ...quick,
            url: "https://www.linkedin.com/jobs/view/444444",
            title: quick.title.replace("Hong Kong", "Singapore"),
          },
        ]),
      });
    }
    await gate;
    if (generation === 2) return route.abort();
    return route.fulfill({
      body: packets(
        urls.map((url) => ({
          url,
          acquired_at: time,
          full_content: url.includes("linkedin")
            ? listLI
            : listJD.replace(
                "Sample Finance",
                generation ? "New Finance" : "Sample Finance",
              ),
        })),
      ),
    });
  });
  await p.goto(web);
  await button(p, "联网搜职位").click();
  const cards = p.locator(".ws-job");
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText("公开摘要");
  expect(await p.evaluate(k=>localStorage.getItem(k),key)).toBeNull();
  await expect(cards.locator("a")).toHaveAttribute(
    "href",
    "https://www.linkedin.com/jobs/view/111111",
  );
  await button(p, "收藏职位").click();
  release();
  await expect(button(p, "重新搜索")).toBeEnabled();
  await expect(cards).toHaveCount(2);
  await expect(cards.filter({ hasText: "公开摘要" })).toHaveCount(0);
  generation = 1;
  gate = new Promise<void>((done) => {
    release = done;
  });
  await p.reload();
  await expect(p.locator(".ws-cache")).toContainText("正在后台更新");
  await expect(cards.filter({ hasText: "Sample Finance" })).toHaveCount(1);
  await expect(button(p, "已收藏 · 打开")).toBeVisible();
  release();
  await expect(cards.filter({ hasText: "New Finance" })).toHaveCount(1);
  expect(previews).toBe(1);
  generation = 2;
  await p.reload();
  await expect(p.getByRole("alert")).toBeVisible();
  await expect(cards.filter({ hasText: "New Finance" })).toHaveCount(1);
  await button(p, "清除搜索缓存").click();
  expect(await p.evaluate((k) => localStorage.getItem(k), key)).toBeNull();
  await expect(cards).toHaveCount(0);
});

test("a failed source keeps its previous timestamp alongside fresh jobs, and expired data cannot reconnect", async ({
  page: p,
}) => {
  let calls = 0,
    refreshing = false;
  await p.route(service, async (route) => {
    calls++;
    const { urls } = route.request().postDataJSON().params.arguments;
    if (!urls) return route.fulfill({ body: packets([]) });
    if (refreshing && urls[0].includes("jobsdb")) return route.abort();
    await route.fulfill({
      body: packets(
        urls.map((url) => ({
          url,
          acquired_at: time,
          full_content: url.includes("jobsdb")
            ? listJD
            : listLI.replace(
                "Demo Bank",
                refreshing ? "New Bank" : "Demo Bank",
              ),
        })),
      ),
    });
  });
  await p.goto(web);
  await button(p, "联网搜职位").click();
  await expect(button(p, "重新搜索")).toBeEnabled();
  refreshing = true;
  await p.reload();
  await expect(
    p.locator(".ws-job").filter({ hasText: "New Bank" }),
  ).toHaveCount(1);
  await expect(p.locator(".ws-unavailable")).toContainText("JobsDB");
  await expect(
    p.locator(".ws-job").filter({ hasText: "Sample Finance" }),
  ).toContainText("上次结果");
  const key = "applymentor.web.seeker.lastSearch.v1";
  await p.evaluate((k) => {
    const data = JSON.parse(localStorage.getItem(k));
    data.time -= 8 * 86400000;
    localStorage.setItem(k, JSON.stringify(data));
  }, key);
  await p.reload();
  await expect(button(p, "联网搜职位")).toBeEnabled();
  await expect(p.locator(".ws-job")).toHaveCount(0);
  expect(await p.evaluate((k) => localStorage.getItem(k), key)).toBeNull();
  expect(calls).toBe(5);
});

test("slow LinkedIn list uses one alternate, keeps JobsDB and ignores late data", async ({
  page: p,
}) => {
  const lists: string[] = [];
  let release: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await p.route(service, async (route) => {
    const url = route.request().postDataJSON().params.arguments.urls?.[0];
    if (!url) return route.fulfill({ body: packets([]) });
    const jobs = url.includes("jobsdb");
    if (!jobs) lists.push(url);
    const primary = url.startsWith("https://hk.linkedin.com/");
    if (primary) await gate;
    return route.fulfill({
      body: packets([
        {
          url,
          acquired_at: time,
          full_content: jobs
            ? listJD
            : primary
              ? listLI.replace("Demo Bank", "Late Bank")
              : listLI,
        },
      ]),
    });
  });
  await p.goto(web);
  await button(p, "联网搜职位").click();
  await expect(p.locator(".ws-job")).toContainText("Sample Finance");
  await button(p, "收藏职位").click();
  expect(lists).toHaveLength(1);
  await expect(button(p, "重新搜索")).toBeEnabled({ timeout: 10000 });
  release();
  expect(lists).toEqual([
    "https://hk.linkedin.com/jobs/credit-analyst-jobs?sortBy=DD",
    "https://www.linkedin.com/jobs/search/?keywords=Credit+Analyst&location=Hong+Kong&sortBy=DD",
  ]);
  await expect(p.locator(".ws-job")).toHaveCount(2);
  await expect(button(p, "已收藏 · 打开")).toBeVisible();
  await expect(
    p.locator(".ws-job").filter({ hasText: "Demo Bank" }),
  ).toHaveCount(1);
});

test("LinkedIn transient error recovers once, quota or cancellation does not retry", async ({
  page: p,
}) => {
  let status = 503;
  let calls = 0;
  let release: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await p.route(service, async (route) => {
    const url = route.request().postDataJSON().params.arguments.urls?.[0];
    if (!url) return route.fulfill({ body: packets([]) });
    calls++;
    if (!status) await gate;
    if (calls === 2)
      return route.fulfill({
        body: packets([{ url, acquired_at: time, full_content: listLI }]),
      });
    return route.fulfill({ status: status || 503, body: "" });
  });
  await p.goto(web);
  await p.getByLabel("职位来源", { exact: true }).selectOption("LinkedIn");
  await button(p, "联网搜职位").click();
  await expect(p.locator(".ws-job")).toContainText("Demo Bank");
  expect(calls).toBe(2);
  status = 429;
  await button(p, "重新搜索").click();
  await expect(p.getByRole("alert")).toContainText("额度");
  expect(calls).toBe(3);
  status = 0;
  await button(p, "重新搜索").click();
  await expect.poll(() => calls).toBe(4);
  await button(p, "取消搜索").click();
  release();
  await expect(button(p, "联网搜职位")).toBeEnabled();
  expect(calls).toBe(4);
});

test("a completed index reply is usable even when the event stream stays open", async ({
  page: p,
}) => {
  const url = "https://hk.linkedin.com/jobs/credit-analyst-jobs?sortBy=DD";
  const reply = packets([{ url, acquired_at: time, full_content: listLI }]);
  await p.addInitScript(
    ({ service, reply }) => {
      const request = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        if (input !== service) return request(input, init);
        const stream = new ReadableStream({
          start(controller) {
            const enc = new TextEncoder();
            controller.enqueue(
              enc.encode(
                ': hello\r\ndata: {"id":0}\r\n\r\n' + reply.slice(0, 40),
              ),
            );
            controller.enqueue(enc.encode(reply.slice(40)));
          },
        });
        return new Response(stream, {
          headers: { "content-type": "text/event-stream; charset=utf-8" },
        });
      };
    },
    { service, reply },
  );
  await p.goto(web);
  await p.getByLabel("职位来源", { exact: true }).selectOption("LinkedIn");
  await button(p, "联网搜职位").click();
  await expect(p.locator(".ws-job")).toContainText("Demo Bank");
  await expect(button(p, "重新搜索")).toBeEnabled();
});

test("LinkedIn deadline leaves other boards usable and identifies the timeout", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    const timeout = AbortSignal.timeout.bind(AbortSignal);
    AbortSignal.timeout = (ms) => timeout(ms === 20000 ? 350 : ms);
  });
  let release: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await p.route(service, async (route) => {
    const url = route.request().postDataJSON().params.arguments.urls?.[0];
    if (!url) return route.fulfill({ body: packets([]) });
    if (url.includes("linkedin")) await gate;
    return route.fulfill({
      body: packets([{ url, acquired_at: time, full_content: listJD }]),
    });
  });
  await p.goto(web);
  await button(p, "联网搜职位").click();
  await expect(p.locator(".ws-unavailable")).toContainText(
    "LinkedIn 职位列表加载超时",
  );
  await expect(p.locator(".ws-job")).toContainText("Sample Finance");
  release();
  await button(p, "收藏职位").click();
  await expect(button(p, "已收藏 · 打开")).toBeVisible();
});

test("opaque quota errors do not retry or erase matching jobs, and pause automatic refresh", async ({
  page: p,
}) => {
  let blocked = false,
    calls = 0;
  await p.route(service, async (route) => {
    calls++;
    if (blocked) return route.abort("failed");
    const url = route.request().postDataJSON().params.arguments.urls?.[0];
    return route.fulfill({
      body: packets(
        url ? [{ url, acquired_at: time, full_content: listLI }] : [],
      ),
    });
  });
  await p.goto(web);
  await p.getByLabel("职位来源", { exact: true }).selectOption("LinkedIn");
  await button(p, "联网搜职位").click();
  await expect(p.locator(".ws-job")).toContainText("Demo Bank");
  expect(calls).toBe(2);
  blocked = true;
  await button(p, "重新搜索").click();
  await expect(p.getByRole("alert")).toContainText("公共额度受限");
  await expect(p.locator(".ws-cache")).toContainText("本机缓存");
  await expect(p.locator(".ws-job")).toContainText("Demo Bank");
  await p.reload();
  await expect(p.getByRole("alert")).toContainText("暂缓自动更新");
  expect(calls).toBe(3);
  await button(p, "上海 · 数据分析师").click();
  await button(p, "联网搜职位").click();
  await expect(p.getByRole("alert")).toContainText("公共额度受限");
  await expect(p.locator(".ws-job")).toHaveCount(0);
});

const official = "https://job-boards.greenhouse.io/flexport/jobs/123456";
const employerJobs = [
  { title: "Data Analyst", city: "Shanghai", url: official },
  { title: "Data Analyst", city: "Beijing", url: official + "7" },
  {
    title: "Data Analyst",
    city: "Shanghai",
    url: "https://job-boards.greenhouse.io.example.org/flexport/jobs/1",
  },
  {
    title: "Expired Data Analyst",
    city: "Shanghai",
    url: official + "8",
    checked: "2020-01-01",
  },
  {
    title: "Credit Analyst",
    city: "Hong Kong",
    url: "https://citi.wd5.myworkdayjobs.com/en-US/2/job/Kowloon/Officer_123",
  },
];
test("employer-only mode matches locally, saves, refreshes and does not send keywords", async ({
  page: p,
}) => {
  const outbound = [];
  p.on("request", (r) => {
    if (r.url().startsWith("https://")) outbound.push(r.url());
  });
  let count = 0;
  await p.route("**/employer-jobs.json", (r) => {
    count++;
    return r.fulfill({ json: { checked: time, jobs: employerJobs } });
  });
  await p.goto(web);
  await p.getByLabel("职位来源", { exact: true }).selectOption("Employer");
  await button(p, "上海 · 数据分析师").click();
  await button(p, "联网搜职位").click();
  const cards = p.locator(".ws-job");
  await expect(cards).toHaveCount(1);
  await expect(cards.locator("a")).toHaveAttribute("href", official);
  await expect(p.evaluate(()=>localStorage.getItem("applymentor.tools.v1.seeker"))).resolves.toBe("data");
  await button(p, "收藏职位").click();
  await p.reload();
  await expect(button(p, "已收藏 · 打开")).toBeVisible();
  await expect.poll(() => count).toBe(2);
  await expect(p.getByLabel("职位来源", { exact: true })).toHaveValue(
    "Employer",
  );
  await button(p, "香港 · 信用分析师").click();
  await button(p, "联网搜职位").click();
  await expect(cards).toContainText("Citi");
  await expect(p.evaluate(()=>localStorage.getItem("applymentor.tools.v1.seeker"))).resolves.toBe("credit");
  await p.goto("./?lang=zh#/");
  await p.locator(".am-resources summary").click();
  await expect(p.getByLabel("求职方向")).toHaveValue("credit");
  expect(outbound).toEqual([]);
});
test("employer results survive a shared quota failure", async ({ page: p }) => {
  await p.route("**/employer-jobs.json", (r) =>
    r.fulfill({ json: { checked: time, jobs: employerJobs } }),
  );
  await p.route(service, (r) => r.fulfill({ status: 429 }));
  await p.goto(web);
  await button(p, "联网搜职位").click();
  await expect(p.locator(".ws-job")).toContainText("Credit Analyst");
  await expect(p.locator(".ws-unavailable")).toContainText("限流");
  await button(p, "收藏职位").click();
  await expect(button(p, "已收藏 · 打开")).toBeVisible();
});
test("Tavily is opt-in, restricted, memory-only and never auto-refreshes", async ({
  page: p,
}) => {
  const requests = [];
  await p.route("https://**/*", (r) => {
    const req = r.request();
    requests.push([req.url(), req.postData(), req.headers().authorization]);
    return r.fulfill({
      json: {
        results: [
          {
            url: official + "?tracking=bad",
            title: "Data Analyst",
            content: "Shanghai",
          },
          { url: official + "1", title: "Data Analyst", content: "Beijing" },
          {
            url: "https://evil.invalid/job/12",
            title: "Data Analyst",
            content: "Shanghai",
          },
        ],
      },
    });
  });
  await p.goto("./?lang=en#/web-seeker");
  await p.getByLabel("Source", { exact: true }).selectOption("Tavily");
  await p.getByLabel("Job title", { exact: true }).fill("Data Analyst");
  await p.getByLabel("Location", { exact: true }).fill("Shanghai");
  await p.getByLabel("Tavily API key").fill("sample-token-not-for-use");
  expect(requests).toHaveLength(0);
  await button(p, "Search jobs").click();
  await expect(p.locator(".ws-job")).toHaveCount(1);
  await expect(p.locator(".ws-job a")).toHaveAttribute("href", official);
  await button(p, "Save job").click();
  expect(requests).toHaveLength(1);
  expect(requests[0][0]).toBe("https://api.tavily.com/search");
  expect(requests[0][1]).not.toContain("sample-token");
  expect(requests[0][2]).toBe("Bearer sample-token-not-for-use");
  expect(
    await p.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
  ).not.toContain("sample-token");
  await p.reload();
  await expect(button(p, "Search jobs")).toBeEnabled();
  expect(requests).toHaveLength(1);
});
test("bookmark hands off a single clean job and needs explicit confirmation", async ({
  page: p,
}) => {
  await p.goto(web);
  await p.locator(".ws-clip summary").click();
  const href = await p.locator(".ws-clip-link").getAttribute("href");
  expect(href).toMatch(/^javascript:/);
  await p.route("https://hk.jobsdb.com/**", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<h1>Credit Analyst</h1><input value="private"><script type="application/ld+json">{"@type":"JobPosting","title":"Credit Analyst","hiringOrganization":{"name":"Example Co"}}</script>',
    }),
  );
  await p.goto("https://hk.jobsdb.com/job/111111?session=private");
  const ready = p.context().waitForEvent("page");
  await p.evaluate((href) => {
    location.href = href;
  }, href);
  const tab = await ready;
  await expect(button(tab, "确认收藏")).toBeEnabled();
  expect(tab.url()).not.toContain("private");
  expect(await tab.evaluate((k) => localStorage.getItem(k), key)).toBeNull();
  await button(tab, "确认收藏").click();
  await expect(button(tab, "修改简历")).toBeVisible();
  const raw = await tab.evaluate((k) => localStorage.getItem(k), key);
  expect(raw).not.toContain("private");
  expect(JSON.parse(raw).jobs[0].url).toBe("https://hk.jobsdb.com/job/111111");
});

test("dropping a supported job strips tracking and rejects unrelated pages", async ({page:p})=>{
  await p.goto(web);
  async function drop(link:string){
    const dataTransfer=await p.evaluateHandle((href)=>{
      const data=new DataTransfer();
      data.setData("text/uri-list",href);
      return data;
    },link);
    await p.locator(".ws-clip").dispatchEvent("drop",{dataTransfer});
    await dataTransfer.dispose();
  }
  await drop("https://evil.invalid/?id=11");
  await expect(p.locator(".ws-clip [role=alert]")).toBeVisible();
  await drop("https://jobs.mihoyo.com/#/position/12345?source=private");
  await expect(p.locator(".ws-clip form a")).toHaveAttribute("href","https://jobs.mihoyo.com/#/position/12345");
  await drop(official+"?ref=private#tracking");
  await expect(p.locator(".ws-clip form a")).toHaveAttribute("href",official);
  await p.getByLabel("收藏职位名称").fill("Product Data Analyst");
  await button(p,"确认收藏").click();
  await expect(button(p,"修改简历")).toBeVisible();
  expect(await p.evaluate(k=>localStorage.getItem(k),key)).not.toContain("private");
});

test("expanded employer directory restricts tenants and preserves hash-based jobs", async ({page: p}) => {
  const china = [
    "https://job-boards.greenhouse.io/worldquant/jobs/1234567",
    "https://jobs.bilibili.com/social/positions/12345",
    "https://job.xiaohongshu.com/social/position/12345",
    "https://jobs.bytedance.com/experienced/position/1234567890123456789/detail",
    "https://jobs.mihoyo.com/#/position/12345",
    "https://jobs.mihoyo.com/#/position/12346",
  ];
  const hk = [
    "https://careers.pageuppeople.com/798/cw/en/job/123456/credit-analyst",
    "https://apply.careers.hsbc.com/job/Central-Credit-Analyst/12345/",
    "https://careers.fitch.group/job/Central-Credit-Analyst/12345/",
    "https://dbs.wd3.myworkdayjobs.com/en-US/DBS_Careers/job/Central/Analyst_1",
    "https://manulife.wd3.myworkdayjobs.com/en-US/MFCJH_Jobs/job/Central/Analyst_2",
    "https://boards.greenhouse.io/point72/jobs/123456?gh_jid=123456",
    "https://www.mongodb.com/careers/job/?gh_jid=123456",
    "https://job-boards.greenhouse.io/flowtraders/jobs/123456",
  ];
  const jobs = [
    ...[...china, "https://jobs.mihoyo.com/#/position/123?x=private", china[1]+"?ref=a", china[0]+"/bad"].map(
      url=>({title:"数据分析师",city:"上海",url})),
    ...[...hk,hk[5]+"9",hk[6]+"&ref=1",hk[7].replace("flowtraders","other"),hk[0].replace("798","799"),hk[3].replace("DBS_Careers","other")].map(
      url=>({title:"Credit Analyst",city:"Hong Kong",url})),
  ];
  await p.route("**/employer-jobs.json", r=>r.fulfill({json:{checked:time,jobs}}));
  await p.goto(web);
  await p.getByLabel("职位来源", {exact:true}).selectOption("Employer");
  for (const [term,links] of [["上海 · 数据分析师",china],["香港 · 信用分析师",hk]] as const) {
    await button(p, term).click();
    await button(p,"联网搜职位").click();
    const anchors=p.locator(".ws-job a");
    await expect.poll(async()=> (await anchors.evaluateAll(items=>items.map(a=>a.getAttribute("href")))).sort()).toEqual([...links].sort());
  }
});

for (const variant of ["same", "multiple", "similar", "different city", "unrecognized company"]) {
  test("employer route distinguishes " + variant, async ({page:p})=>{
    const url = "https://online.asia.ccb.com/PersonalHKWeb/careeropportunity/actGetCareerJobList.do?lang=english&posno=CR%2FTEST";
    const row = {
      title: variant === "similar" ? "Senior Credit Analyst" : "Corporate Credit Analyst",
      city: variant === "different city" ? "Singapore" : "Hong Kong",
      url,
    };
    const jobs = [row, {...row, url:url+"2", checked:"2020-01-01"}, {...row,url:url+"&next=example.org"}];
    if(variant==="multiple") jobs.push({...row,url:url+"3"});
    await p.route("**/employer-jobs.json", r=>r.fulfill({json:{checked:time,jobs}}));
    await p.route(service, r=>{
      const urls = r.request().postDataJSON().params.arguments.urls || [];
      const bank = "China Construction Bank (Asia) Corporation Limited" + (variant==="unrecognized company"?" Partners":"");
      return r.fulfill({body:packets(urls.map(url=>({url,acquired_at:time,full_content:url.includes("linkedin")?listLI.replace("Demo Bank",bank):""})))});
    });
    await p.goto(web);
    await button(p,"香港 · 信用分析师").click();
    await button(p,"联网搜职位").click();
    const card=p.locator(".ws-job").filter({has:p.locator('.ws-out[href*="linkedin.com"]')}).first();
    await expect(card).toBeVisible();
    const match=card.locator(".ws-employer");
    if(variant==="unrecognized company") return expect(match).toHaveCount(0);
    if(variant==="different city") return expect(match.getByRole("link",{name:"企业招聘官网"})).toBeVisible();
    if(variant==="same") {
      await expect(match.getByRole("link",{name:"官网同名职位"})).toHaveAttribute("href",url);
      await card.getByRole("button",{name:"收藏职位"}).click();
      await card.getByRole("button",{name:"已收藏 · 打开"}).click();
      await expect(p.getByRole("link",{name:"官网同名职位"})).toHaveAttribute("href",url);
      return;
    }
    await expect(match.locator("summary")).toContainText(variant==="multiple"?"多个同名岗位":"官网相近岗位");
    await match.locator("summary").click();
    await expect(match.locator('a[href*="posno="]')).toHaveCount(variant==="multiple"?2:1);
    await expect(match.locator("a").first()).toHaveAttribute("href",url);
  });
}

test("manual fallback keeps company jobs, filters closed pages, excludes search summaries from the cache", async ({
  page: p,
}) => {
  const calls: string[] = [];
  await p.route("**/employer-jobs.json", (r) =>
    r.fulfill({ json: { checked: time, jobs: employerJobs } }),
  );
  await p.route(service, (r) => r.fulfill({ status: 429 }));
  await p.route(tavilySearch, (r) => {
    calls.push("tavily");
    const headers = r.request().headers();
    expect(headers.authorization).toBeUndefined();
    expect(headers["x-tavily-access-mode"]).toBe("keyless");
    const q = r.request().postDataJSON().query;
    expect(q).toContain("Hong Kong");
    expect(q).toContain("site:hk.linkedin.com/jobs/view/");
    const hit = {
      title: "Credit Analyst at Demo Bank – Hong Kong | LinkedIn",
      url: "https://hk.linkedin.com/jobs/view/723555?ref=secret",
      content: "Hong Kong",
    };
    return r.fulfill({
      json: {
        results: [
          hit,
          hit,
          {
            ...hit,
            url: hit.url.replace("723555", "723556"),
            content: "No longer accepting applications",
          },
          { ...hit, url: "https://hk.linkedin.com/jobs/credit-jobs" },
          {
            ...hit,
            url: "https://hk.linkedin.com.evil.invalid/jobs/view/999999",
          },
        ],
      },
    });
  });
  await p.route(exaSearch, (r) => {
    calls.push("exa");
    return r.abort();
  });
  await p.goto(web);
  await button(p, "联网搜职位").click();
  await expect(button(p, "重新搜索")).toBeEnabled();
  await expect(p.locator(".ws-job")).toHaveCount(1);
  await button(p,"待核实 · 1").click();
  const extra = p.locator(".ws-job").filter({ hasText: "Tavily" });
  await expect(extra.locator("a.ws-out")).toHaveAttribute(
    "href",
    "https://hk.linkedin.com/jobs/view/723555",
  );
  await expect(extra).toContainText("公开摘要");
  expect(
    await p.evaluate(() =>
      localStorage.getItem("applymentor.web.seeker.lastSearch.v1"),
    ),
  ).not.toContain("723555");
  await extra.getByRole("button", { name: "收藏职位" }).click();
  await expect(button(p, "已收藏 · 打开")).toBeVisible();
  await p.reload();
  await expect(p.locator(".ws-job")).toHaveCount(1);
  await expect(p.locator(".ws-job")).toContainText("Citi");
  expect(calls).toEqual(["tavily"]);
});

test("mainland tries Exa first, only checks canonical links, degrades on quota, respects opt-out", async ({
  page: p,
}) => {
  const calls: string[] = [];
  await p.route(service, (r) => r.fulfill({ status: 429 }));
  await p.route(tavilySearch, (r) => {
    calls.push("tavily");
    return r.fulfill({ status: 429 });
  });
  await p.route(exaSearch, (r) => {
    const { name, arguments: args } = r.request().postDataJSON().params;
    if (name === "web_fetch_exa") {
      calls.push("details");
      expect(args.urls).toEqual(["https://www.liepin.com/job/12345678.shtml"]);
      return r.fulfill({ status: 429 });
    }
    calls.push("exa");
    expect(r.request().headers().authorization).toBeUndefined();
    expect(r.request().postDataJSON().params.arguments.query).toContain(
      "上海 数据分析师",
    );
    const line =
      "Title: 【上海 数据分析师招聘】-示例银行上海招聘信息-猎聘\nURL: https://www.liepin.com/job/12345678.shtml?source=qa\nHighlights:\n工作地点：上海";
    return r.fulfill({
      contentType: "text/event-stream",
      body:
        "data: " +
        JSON.stringify({
          id: 1,
          result: {
            content: [
              { type: "text", text: line },
              {
                type: "text",
                text: line
                  .replace("12345678", "22345678")
                  .replace("地点：上海", "地点：深圳"),
              },
              {
                type: "text",
                text: line.replace("12345678", "32345678") + " 已下架",
              },
            ],
          },
        }) +
        "\n\n",
    });
  });
  await p.goto(web);
  await button(p, "上海 · 数据分析师").click();
  await button(p, "联网搜职位").click();
  await expect(p.locator(".ws-job")).toHaveCount(1);
  await expect(p.locator(".ws-job")).toContainText("Exa");
  await expect(p.locator(".ws-job a.ws-out")).toHaveAttribute(
    "href",
    "https://www.liepin.com/job/12345678.shtml",
  );
  await p.getByRole("checkbox", { name: /补查/ }).uncheck();
  await button(p, "重新搜索").click();
  await expect(p.getByRole("alert")).toContainText("额度");
  expect(calls).toEqual(["exa", "details"]);
});

test("slow primary keeps employer cards usable, then replaces a duplicate backup and ignores closed snippets", async ({
  page: p,
}) => {
  let release: () => void;
  const gate = new Promise<void>((finish) => {
    release = finish;
  });
  let exaCalls = 0;
  await p.route("**/employer-jobs.json", (r) =>
    r.fulfill({ json: { checked: time, jobs: employerJobs } }),
  );
  await p.route(service, async (r) => {
    const urls = r.request().postDataJSON().params.arguments.urls;
    if (!urls) return r.fulfill({ body: packets([]) });
    await gate;
    return r.fulfill({
      body: packets(
        urls.map((url) => ({
          url,
          acquired_at: time,
          full_content: url.includes("jobsdb") ? listJD : listLI,
        })),
      ),
    });
  });
  await p.route(tavilySearch, (r) => r.fulfill({ json: { results: [] } }));
  await p.route(exaSearch, (r) => {
    exaCalls++;
    const text =
      "Title: Corporate Credit Analyst\nURL: https://hk.linkedin.com/jobs/view/111111\nHighlights:\nDemo Bank hiring Corporate Credit Analyst in Hong Kong. Apply";
    return r.fulfill({
      json: {
        id: 1,
        result: {
          content: [
            {
              type: "text",
              text:
                text.replace("111111", "123456") +
                "\nNo longer accepting applications",
            },
            {
              type: "text",
              text: text.replace("111111", "223456").replace("Apply", ""),
            },
            { type: "text", text },
          ],
        },
      },
    });
  });
  await p.goto(web);
  await button(p, "联网搜职位").click();
  await expect(p.locator(".ws-job").first()).toContainText("Citi");
  await button(p,"待核实 · 1").click();
  await expect(p.locator(".ws-job").filter({ hasText: "Exa" })).toHaveCount(1);
  await p
    .locator(".ws-job")
    .filter({ hasText: "Exa" })
    .getByRole("button", { name: "收藏职位" })
    .click();
  release();
  await expect(button(p, "重新搜索")).toBeEnabled();
  await expect(p.locator(".ws-job")).toHaveCount(3);
  await expect(p.locator(".ws-job").filter({ hasText: "Exa" })).toHaveCount(0);
  await expect(button(p, "已收藏 · 打开")).toBeVisible();
  expect(exaCalls).toBe(1);
});

test("stopping a pending backup prevents the next provider and late writes", async ({
  page: p,
}) => {
  let release: () => void;
  const gate = new Promise<void>((done) => {
    release = done;
  });
  let exa = 0;
  await p.route(service, (r) => r.fulfill({ status: 429 }));
  await p.route(tavilySearch, async (r) => {
    await gate;
    return r.fulfill({ status: 503 });
  });
  await p.route(exaSearch, (r) => {
    exa++;
    return r.abort();
  });
  await p.goto(web);
  const request = p.waitForRequest(tavilySearch);
  await button(p, "联网搜职位").click();
  await request;
  await button(p, "取消搜索").click();
  release();
  await button(p, "上海 · 数据分析师").click();
  await expect(button(p, "联网搜职位")).toBeEnabled();
  await expect(p.locator(".ws-job")).toHaveCount(0);
  expect(exa).toBe(0);
});

test("unreadable fallback cools down across reloads and keeps queries out of session storage", async ({
  page: p,
}) => {
  const calls: string[] = [];
  await p.route(service, (r) => r.fulfill({ status: 429 }));
  await p.route(tavilySearch, (r) => {
    calls.push("Tavily");
    return r.abort();
  });
  await p.route(exaSearch, (r) => {
    calls.push("Exa");
    return r.fulfill({ json: { id: 1, result: { content: [] } } });
  });
  await p.goto(web);
  await button(p, "联网搜职位").click();
  await expect(p.getByRole("alert")).toContainText("额度");
  await p.reload();
  await button(p, "上海 · 数据分析师").click();
  await button(p, "联网搜职位").click();
  await expect(p.getByRole("alert")).toContainText("额度");
  expect(calls).toEqual(["Tavily", "Exa", "Exa"]);
  expect(await p.evaluate(() => JSON.stringify(sessionStorage))).not.toMatch(
    /Credit Analyst|上海|数据分析/,
  );
});

test("an explicit employer location ranks ahead of a board-only city", async ({page:p}) => {
  const jobs = [
    {title:"Credit Analyst", city:"Hong Kong", url:"https://careers.pageuppeople.com/798/cw/en/job/234567/credit-analyst"},
    {title:"Corporate Credit Analyst / Approver",city:"Hong Kong",url:"https://online.asia.ccb.com/PersonalHKWeb/careeropportunity/actGetCareerJobList.do?lang=english&posno=CR%2FTEST"}
  ];
  await p.route("**/employer-jobs.json",r=>r.fulfill({json:{checked:time,jobs}}));
  await p.goto(web);
  await p.getByLabel("职位来源", {exact:true}).selectOption("Employer");
  await button(p,"联网搜职位").click();
  await expect(p.locator(".ws-job").first()).toContainText("建行亚洲");
  await expect(p.locator(".ws-job").last()).toContainText("核实实际办公城市");
});

test("shared chat links open the unified seeker without a URL fragment", async ({ page: p }) => {
  for (const lang of ["zh", "en"]) {
    await p.goto("./?jobs=" + lang);
    await expect(p).toHaveURL(new RegExp("[?]lang=" + lang + "#/web-seeker$"));
    await expect(button(p, lang === "zh" ? "安装到桌面" : "Install app")).toBeVisible();
  }
  await p.goto("./?jobs=zh&lang=zh#/web-recruit");
  await expect(p).toHaveURL(/#\/web-recruit$/);
  await expect(button(p, "联网搜职位")).toHaveCount(0);
});

test("Chinese chat link boots directly with tracking removed and old WebView support", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 360, height: 700 });
  await p.addInitScript(() => {
    Object.defineProperty(AbortSignal, "any", {
      configurable: true,
      writable: true,
      value: undefined,
    });
    delete (Navigator.prototype as any).serviceWorker;
  });
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("./jobs.html?from=groupmessage&isappinstalled=0");
  await expect(p).toHaveURL(/jobs\.html\?lang=zh#\/web-seeker$/);
  await expect(p).toHaveTitle("千里策 · 求职助手");
  await expect(p.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /\/jobs-zh\.png$/,
  );
  await expect(button(p, "联网搜职位")).toBeVisible();
  expect(
    await p.evaluate(() => {
      const first = new AbortController(),
        next = new AbortController();
      const signal = AbortSignal.any([first.signal, next.signal]);
      next.abort();
      return (
        signal.aborted && document.documentElement.scrollWidth <= innerWidth
      );
    }),
  ).toBe(true);
  await button(p, "粘贴职位").click();
  await p.getByLabel("岗位描述").fill("香港信用分析师\n企业信用风险评估。");
  await button(p, "收藏并准备").click();
  await p.getByLabel("跟进记录").fill("local chat test");
  await p.goto(web);
  await p.locator(".am-tabs button").nth(1).click();
  await p.locator(".ws-saved").click();
  await expect(p.getByLabel("跟进记录")).toHaveValue("local chat test");
  expect(errors).toEqual([]);
});

test("chat entry offers same-window fallback on script failure without sharing parameters", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    Object.defineProperty(navigator, "userAgent", {
      value: "MicroMessenger/8.0",
    });
    delete (Navigator.prototype as any).serviceWorker;
  });
  const site = "https://applymentor-web.pages.dev/";
  const mirror = "https://fangnster.github.io/applymentor/";
  for (const base of [site, mirror]) {
    await p.route(base + "**", async (route) => {
      const path = route.request().url().slice(base.length).split("?")[0];
      // Fail both launch packs as well as the original script. A healthy
      // pack would recover automatically, without showing a retry link.
      if (path.startsWith("assets/start-")) return route.abort();
      if (
        base === site &&
        path.startsWith("assets/index-") &&
        path.endsWith(".js")
      )
        return route.abort();
      if (path === "live/board-jobs.json") return route.fulfill({status:404});
      if (!/^(?:assets\/)?[\w.-]+$/.test(path)) return route.abort();
      return route.fulfill({ path: "dist/" + (path === "jobs" ? "jobs.html" : path) });
    });
  }
  await p.goto(site + "jobs?from=groupmessage&private=discarded");
  await expect(p.getByRole("status")).toContainText("在浏览器打开");
  const link = p.getByRole("link", { name: /备用入口/ });
  await expect(link).toHaveAttribute("href", mirror + "jobs.html");
  await link.click();
  await expect(button(p, "联网搜职位")).toBeVisible();
  await expect(p).toHaveURL(mirror + "jobs.html?lang=zh#/web-seeker");
  // The install panel can request its lazy assets after the search button renders.
  await p.unrouteAll({ behavior: "wait" });
});

for (const width of [390, 1360]) {
  test(
    "first direct jobs scroll into view once and remain saveable at " + width,
    async ({ page: p }) => {
      await p.setViewportSize({ width, height: 850 });
      const row = {
        title: "Officer, Credit Analysis – 1 year contract",
        city: "Hong Kong",
        url: official,
      };
      await p.route("**/employer-jobs.json", (r) =>
        r.fulfill({
          json: {
            checked: time,
            jobs: [
              row,
              row,
              { ...row, city: "Shanghai", url: official + "1" },
              {
                ...row,
                title: "Officer, Credit Analysis Sales",
                url: official + "2",
              },
              { ...row, title: "Credit Card Analyst", url: official + "3" },
              {
                ...row,
                title: "Credit Analyst",
                url: official + "4",
                checked: "2020-02-01",
              },
            ],
          },
        }),
      );
      let release: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      await p.route(service, async (route) => {
        const { urls } = route.request().postDataJSON().params.arguments;
        if (!urls) return route.fulfill({ body: packets([]) });
        await gate;
        return route.fulfill({
          body: packets(
            urls.map((url) => ({
              url,
              acquired_at: time,
              full_content: url.includes("jobsdb") ? listJD : listLI,
            })),
          ),
        });
      });
      await p.goto(web);
      await p.getByLabel("职位关键词").fill("香港信用分析师");
      await button(p, "联网搜职位").click();
      const cards = p.locator(".ws-job");
      await expect(cards).toHaveCount(1);
      await expect(cards).toContainText(row.title);
      await expect(cards.locator("h3")).toBeInViewport({ ratio: 1 });
      await expect(button(p, "收藏职位")).toBeInViewport({ ratio: 1 });
      await button(p, "收藏职位").click();
      await button(p, "调整搜索").click();
      await expect(p.getByLabel("职位关键词")).toBeFocused();
      release();
      await expect(button(p, "重新搜索")).toBeEnabled();
      await expect(cards).toHaveCount(3);
      await expect(button(p, "已收藏 · 打开")).toHaveCount(1);
      await expect(p.getByLabel("职位关键词")).toBeInViewport({ ratio: 1 });
    },
  );
}

test("a complete verified extract can be used before the duplicate structured payload", async ({
  page: p,
}) => {
  const url = "https://hk.linkedin.com/jobs/credit-analyst-jobs?sortBy=DD";
  const packet = {
    extract_id: "extract_demo",
    results: [{ url, acquired_at: time, full_content: listLI }],
  };
  await p.addInitScript(
    ({ service, packet }) => {
      const original = window.fetch;
      window.fetch = async (input, init) => {
        if (input !== service) return original(input, init);
        const body = JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: {
            content: [{ type: "text", text: JSON.stringify(packet) }],
            isError: false,
            structuredContent: packet,
          },
        });
        const split = body.indexOf('"structuredContent"') + 9;
        const stream = new ReadableStream({
          start(c) {
            const enc = new TextEncoder();
            c.enqueue(
              enc.encode("event: message\r\ndata: " + body.slice(0, split)),
            );
            c.enqueue(
              enc.encode(body.slice(split, body.lastIndexOf('"results"'))),
            );
          },
          cancel() {
            (window as any).cancelledDuplicate = true;
          },
        });
        return new Response(stream, {
          headers: { "content-type": "text/event-stream" },
        });
      };
    },
    { service, packet },
  );
  await p.goto(web);
  await p.getByLabel("职位来源", { exact: true }).selectOption("LinkedIn");
  await button(p, "联网搜职位").click();
  await expect(p.locator(".ws-job")).toContainText("Demo Bank");
  await expect(button(p, "重新搜索")).toBeEnabled();
  expect(await p.evaluate(() => (window as any).cancelledDuplicate)).toBe(true);
});

test("first-load draft preserves ongoing Chinese composition and requires explicit search", async ({ page: p }) => {
  let resume: () => void;
  const gate = new Promise<void>(resolve => { resume = resolve; });
  const searches: string[] = [];
  await p.route("**/assets/WebSeeker-*.js", async r => { await gate; await r.continue(); });
  await p.route(service, r => { searches.push(r.request().url()); return r.abort(); });
  await p.goto("./jobs.html", {waitUntil:"commit"});
  const draft = p.locator("#job-draft");
  await draft.fill("上海数据");
  await draft.dispatchEvent("compositionstart");
  const loaded = p.waitForResponse(/assets\/WebSeeker-[\w-]+\.js$/);
  resume();
  await loaded;
  await draft.fill("上海数据分析师");
  await draft.dispatchEvent("compositionend");
  const input = p.locator(".ws-query input").first();
  await expect(input).toHaveValue("上海数据分析师");
  await expect(p.locator(".ws-query input").last()).toHaveValue("上海");
  await expect(input).toBeFocused();
  expect(searches).toEqual([]);
  expect(decodeURIComponent(p.url())).not.toContain("上海");
  await expect(draft).toHaveCount(0);
});

test("mainland detail reads reject closed, stale and conflicting jobs while preserving the employer feed", async ({page:p}) => {
  const heading = "【上海 数据分析师招聘】-示例商行上海招聘信息-猎聘";
  const url = (id:number) => "https://www.liepin.com/job/" + (1000000+id) + ".shtml";
  const details = (id:number) => "# " + heading + "\nURL: " + url(id) + "\n\n" + heading +
    "\n数据分析师 12-15k 上海-徐汇区 3年以上 本科 招1人 今日更新\n职位介绍\n负责银行数据模型搭建及数据质量监测与分析报告。";
  await p.route("**/employer-jobs.json", r => r.fulfill({json:{checked:time,jobs:employerJobs}}));
  await p.route(service, r => r.fulfill({status:429}));
  await p.route(exaSearch, r => {
    const req = r.request().postDataJSON().params;
    const lookup = req.name === "web_fetch_exa";
    if(lookup) expect(req.arguments.urls).toEqual([1,2,3,4,5].map(url));
    const text = lookup ? [details(1),details(2).replace("上海-","深圳-"),
      details(3)+"\n职位已关闭",details(4).replace("今日","90天前"),
      details(5).replace("示例商行","另一公司")].join("\n\n")
      : [1,2,3,4,5,6].map(i => "Title: "+heading+"\nURL: "+url(i)+"?private=no\nHighlights:\n工作地点：上海"+(i===6?" 90天前更新":"")).join("\n");
    return r.fulfill({json:{id:1,result:{content:[{type:"text",text}]}}});
  });
  await p.goto(web);
  await button(p,"上海 · 数据分析师").click();
  await button(p,"联网搜职位").click();
  await expect(button(p,"重新搜索")).toBeEnabled();
  await p.getByLabel("筛选搜索结果来源").selectOption("boards");
  await expect(p.locator(".ws-job")).toHaveCount(1);
  await expect(p.locator(".ws-job")).toContainText("已核对索引中的岗位与地点");
  await expect(p.locator(".ws-job")).toContainText("上海-徐汇区");
  await expect(p.locator(".ws-job a.ws-out")).toHaveAttribute("href", url(1));
  await button(p,"收藏职位").click();
  await expect(button(p,"已收藏 · 打开")).toBeVisible();
  await p.getByLabel("筛选搜索结果来源").selectOption("");
  await expect(p.locator(".ws-job")).toHaveCount(1);
  await expect(button(p,"待核实 · 1")).toBeVisible();
  expect(await p.evaluate(()=>localStorage.getItem("applymentor.web.seeker.lastSearch.v1"))).not.toContain("liepin.com");
});

test("HK financial results require dated Hong Kong detail links and consistent titles", async ({page:p})=>{
  const item = "Title: Credit Analyst | Hong Kong HK\nURL: https://www.efinancialcareers.hk/jobs-Hong_Kong-Hong_Kong-Credit_Analyst.id25457861\nPublished: "+time+"\nHighlights:\n# Credit Analyst\n\n Sample Bank Hong Kong \n\n Posted yesterday";
  await p.route(service,r=>r.fulfill({status:429}));
  await p.route(tavilySearch,r=>r.fulfill({status:429}));
  await p.route(exaSearch,r=>r.fulfill({json:{id:1,result:{content:[item,
    item.replace(time,"2020-04-01T00:00:00.000Z"),item.replace("Sample Bank Hong Kong","Other Bank Singapore"),
    item+"\nApplications closed",item.replace("# Credit Analyst","# Analyst"),
    item.replace("careers.hk/","careers.hk.evil.invalid/")].map((s,i)=>({type:"text",text:s.replace("25457861",String(25457861+i))}))}}}));
  await p.goto(web);
  await button(p,"联网搜职位").click();
  await expect(button(p,"重新搜索")).toBeEnabled();
  const cards=p.locator(".ws-job").filter({hasText:"eFinancialCareers"});
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText("Sample Bank");
  await expect(cards).toContainText("公开摘要");
});

test("slow mainland lookup does not block Tavily or resurrect a closed detail", async ({page:p}) => {
  let release:()=>void;
  const gate=new Promise<void>(resolve=>{release=resolve});
  const url="https://www.liepin.com/job/123456789.shtml";
  const title="【上海 数据分析师招聘】-示例银团上海招聘信息-猎聘";
  const calls:string[]=[];
  await p.route(service,r=>r.fulfill({status:429}));
  await p.route("**/employer-jobs.json",r=>r.fulfill({json:{checked:time,jobs:employerJobs}}));
  await p.route(exaSearch,async r=>{
    const lookup=r.request().postDataJSON().params.name==="web_fetch_exa";
    calls.push(lookup?"details":"search");
    if (!lookup) await gate;
    const text=lookup?"# "+title+"\nURL: "+url+"\n该职位已暂停招聘":"Title: "+title+"\nURL: "+url+"\nHighlights:\n工作地点：上海";
    await r.fulfill({json:{id:1,result:{content:[{type:"text",text}]}}});
  });
  await p.route(tavilySearch,r=>{
    calls.push("tavily");
    return r.fulfill({json:{results:[{url,title,content:"工作地点：上海"}]}});
  });
  await p.goto(web);
  await button(p,"上海 · 数据分析师").click();
  await button(p,"联网搜职位").click();
  await button(p,"待核实 · 1").click();
  await expect(p.locator(".ws-job")).toContainText("示例银团");
  release();
  await expect(button(p,"重新搜索")).toBeEnabled();
  await expect(p.locator(".ws-job")).toHaveCount(1);
  await expect(p.locator(".ws-job")).toContainText("Flexport");
  await expect(p.getByRole("button",{name:/待核实 ·/})).toHaveCount(0);
  expect(calls).toEqual(["search","tavily","details"]);
});

test("daily board matches reject invalid, expired and duplicate entries and skip seven-day history", async ({ page: p, baseURL }) => {
  const mirror = "https://applymentor-web.pages.dev";
  const now = Date.now();
  const item = {
    title: "Credit Analyst", company: "Hays", city: "香港",
    checked: new Date(now).toISOString(), posted: new Date(now - 86400000).toISOString().slice(0, 10),
    until: new Date(now + 3600000).toISOString(), url: "https://www.hays.com.hk/job-detail/credit-analyst_1234567",
  };
  const feed: string[] = [];
  await p.route("**/*", async r => {
    const u = new URL(r.request().url());
    if (u.origin !== mirror) return r.fulfill({ status: 503 });
    if (u.pathname === "/v1/board-jobs") {
      feed.push(u.href);
      return r.fulfill({ json: {checked: item.checked, jobs: [
        ...Array(80).fill({...item, city:"北京"}), // valid feeds can exceed the old 56-row cap
        item, item, {...item, url:item.url+"1", until:item.checked},
        {...item, url:item.url+"2", city:"上海"},
        {...item, url:item.url+"3", title:"Credit Card Analyst"},
        {...item, url:item.url.replace("hk/","hk.evil.invalid/")},
      ]}});
    }
    if (u.pathname.endsWith("employer-jobs.json")) return r.fulfill({json:{jobs:[]}});
    return r.fulfill({response: await p.request.get(baseURL + u.pathname)});
  });
  await p.goto(mirror+"/?lang=zh#/web-seeker");
  await p.getByLabel("职位关键词").fill("香港信用分析师");
  await p.getByLabel("工作地点").fill("香港");
  await button(p, "联网搜职位").click();
  const cards = p.locator(".ws-job");
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText("定时核验");
  await expect(cards).toContainText("招聘顾问");
  await expect(cards.locator("a.ws-out")).toHaveAttribute("href", item.url);
  expect(feed).toEqual([mirror+"/v1/board-jobs"]);
  await button(p, "收藏职位").click();
  expect(await p.evaluate(k=>localStorage.getItem(k),key)).toContain(item.url);
  await p.reload();
  await expect(p.locator(".ws-live")).toBeVisible();
  await expect(cards).toHaveCount(0);
  // Finish in-flight lazy asset routes before Playwright disposes p.request.
  await p.unrouteAll({ behavior: "wait" });
});

test("job link filters public openings before hydration without sending a search", async ({ page: p }) => {
  const { sharePage } = await import("../scripts/share-jobs.mjs");
  const now = Math.floor(Date.now()/1000);
  const url = "https://www.liepin.com/job/123456789.shtml";
  const html = sharePage(await readFile("dist/index.html", "utf8"), "jobs", {
    names: [["南京","Nanjing"], ["上海","Shanghai"]],
    roles: [["数据分析师","Data Analyst"]],
    cards: [
      [0,[0],"数据分析师","样例</script><i>公司",url,now + 300,""],
      [0,[0],"已过期","过期公司",url+"1",now - 1,""],
      [1,[0],"Data Analyst","上海公司",url+"2",now + 300,""],
    ],
    built: now,
  });
  const sent:string[]=[];
  p.on("request", r=>{if(r.method()!=="GET") sent.push(r.url())});
  let release:()=>void;
  const held=new Promise<void>(r=>release=r);
  await p.route("**/jobs.html",r=>r.fulfill({body:html,contentType:"text/html; charset=utf-8"}));
  await p.route("**/assets/WebSeeker-*.js",async r=>{await held;await r.continue()});
  await p.setViewportSize({width:390,height:844});
  await p.goto("./jobs.html",{waitUntil:"commit"});
  const draft=p.locator("#job-draft"), links=p.locator("am-openings a");
  try {
    await draft.fill("Nanjing Data Analyst");
    await expect(links).toHaveCount(1);
    await expect(links).toHaveAttribute("href",url);
    await expect(links).toContainText("样例</script><i>公司");
    await expect(links.locator("i")).toHaveCount(0);
    await draft.fill("南京Java开发");
    await expect(links).toHaveCount(0);
    await draft.fill("南京数据分析师");
    await expect(links).toBeInViewport();
    expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  } finally {release!()}
  await expect(p.locator(".ws-query input").first()).toHaveValue("南京数据分析师");
  await expect(links).toHaveAttribute("href",url);
  await p.getByLabel("工作地点").fill("上海");
  await expect(links).toHaveCount(0);
  expect(sent).toEqual([]);
  expect(decodeURIComponent(p.url())).not.toContain("南京");
});

test("hosted rejection stops the queue, runs a backup despite scheduled matches and respects Retry-After", async ({ page: p, baseURL }) => {
  const mirror = "https://applymentor-web.pages.dev";
  let calls = 0, backups = 0;
  const now = Date.now();
  const jobs = [1,2,3].map(n => ({
    company:"公司"+n,title:"数据分析师",city:"南京",url:"https://www.liepin.com/job/123456"+n+".shtml",
    checked: time, posted:new Date(now-86400000).toISOString().slice(0,10),
    until:new Date(now+3600000).toISOString(),
  }));
  await p.route("**/*", async r => {
    const u = new URL(r.request().url());
    if (u.href === service) {
      calls++;
      return r.fulfill({status:429,headers:{"Retry-After":"610","Access-Control-Expose-Headers":"Retry-After"}});
    }
    if (u.href === exaSearch) {
      const method = r.request().postDataJSON().params.name;
      if(method === "web_search_exa") backups++;
      const text = method === "web_search_exa"
        ? "Title: 【南京 数据分析师招聘】-示例银行南京招聘信息-猎聘\nURL: https://www.liepin.com/job/8723456.shtml\nHighlights:\n工作地点：南京" : "";
      return r.fulfill({json:{id:1,result:{content:[{type:"text",text}]}}});
    }
    if (u.origin !== mirror) return r.fulfill({status:503});
    if (u.pathname === "/v1/board-jobs") return r.fulfill({json:{checked:time,jobs}});
    if (u.pathname.endsWith("employer-jobs.json")) return r.fulfill({json:{jobs:[]}});
    return r.fulfill({response: await p.request.get(baseURL + u.pathname)});
  });
  await p.goto(mirror+"/?lang=zh#/web-seeker");
  await p.getByLabel("职位关键词").fill("南京数据分析师");
  await button(p,"联网搜职位").click();
  await expect(button(p,"待核实 · 1")).toBeVisible();
  await expect(button(p,"直接匹配 · 3")).toBeVisible();
  expect([calls,backups]).toEqual([1,1]);
  await expect(button(p,"重新搜索")).toBeEnabled();
  await p.getByRole("checkbox",{name:/补查/}).uncheck();
  await button(p,"重新搜索").click();
  await expect(button(p,"重新搜索")).toBeEnabled();
  await expect(button(p,"待核实 · 1")).toHaveCount(0);
  expect([calls,backups]).toEqual([1,1]);
  expect(await p.evaluate(()=>Number(sessionStorage.getItem('applymentor.backoff.Parallel'))-Date.now())).toBeGreaterThan(580000);
  await p.unrouteAll({behavior:"wait"});
});

test("a blocked JobsDB search only saves dated matching list leads from the selected site", async ({page:p})=>{
  let calls = 0;
  const url = "https://hk.jobsdb.com/credit-analyst-jobs";
  await p.route(service,r=>{calls++;return r.abort()});
  await p.route(tavilySearch,()=>{throw Error("JobsDB lists must not query Tavily")});
  await p.route(exaSearch,r=>{
    const request=r.request().postDataJSON().params;
    expect(request.name).toBe("web_fetch_exa");
    expect(request.arguments.urls).toEqual([url]);
    const lead="Listed two days ago\n\nCredit Analyst\n\nat Sample Bank\n\nThis is a Full time job\n\nCentral, Hong Kong\n\n2d ago";
    const header="# Credit Analyst Jobs in Hong Kong | Jobsdb\nURL: "+url+"\n\n";
    const text=header+[lead, lead.replace("2d","80d").replace("Sample","Expired"),lead.replace("Central, Hong Kong","Singapore"),lead.replace("Credit Analyst","Marketing Officer"),lead+"\nApplications closed"].join("\n");
    return r.fulfill({json:{id:1,result:{content:[{type:"text",text},{type:"text",text:header.replace("hk.jobsdb.com","hk.jobsdb.com.invalid")+lead.replace("Sample","Other")}]}}});
  });
  await p.goto(web);
  await p.getByLabel("职位来源",{exact:true}).selectOption("JobsDB");
  await button(p,"联网搜职位").click();
  await expect(button(p,"仅列表线索 · 1")).toBeVisible();
  await expect(button(p,"直接匹配 · 0")).toBeVisible();
  await expect(p.locator(".ws-job .ws-out")).toHaveAttribute("href",url);
  await button(p,"收藏职位").click();
  await expect(button(p,"已收藏 · 打开")).toBeVisible();
  await p.reload();
  await p.getByLabel("职位来源",{exact:true}).selectOption("JobsDB");
  await button(p,"联网搜职位").click();
  await expect(button(p,"仅列表线索 · 1")).toBeVisible();
  await expect(button(p,"已收藏 · 打开")).toBeVisible();
  expect(calls).toBe(1);
});

test("direct hiring board reads are private, validated, deduplicated and never restored as live", async ({page:p})=>{
  const url = "https://job-boards.greenhouse.io/flexport/jobs/123456";
  const row = {id:123456, title:"Data Analyst",location:{name:"Shanghai, China"},absolute_url:url};
  const reads: string[] = [];
  await p.route("**/employer-jobs.json", r => r.fulfill({json:{checked:time,jobs:[
    {title:"Data Analyst",city:"Shanghai",url},
    {title:"Data Analyst II",city:"Shanghai",url:url+"8"},
  ]}}));
  await p.route(service, r => r.fulfill({status:429}));
  await p.route("https://boards-api.greenhouse.io/**", async r=>{
    const req = r.request();
    reads.push(req.url());
    expect(req.method()).toBe("GET");
    expect(req.headers().referer).toBeUndefined();
    await r.fulfill({json:{jobs:[row,row,
      {...row,id:123457,absolute_url:url.replace("6","7"),location:{name:"Beijing"}},
      {...row,id:123458,absolute_url:url.replace("6","8"),title:"Marketing Director"},
      {...row,id:123459,absolute_url:url.replace("6","9").replace("flexport","unknown")},
      {...row,id:987654,absolute_url:"https://example.org/jobs/987654"},
    ]}});
  });
  await p.goto(web);
  await p.getByLabel("职位关键词").fill("上海数据分析师");
  await button(p,"联网搜职位").click();
  await expect(button(p,"重新搜索")).toBeEnabled();
  await expect(p.locator("[data-direct-at]")).toHaveCount(1);
  await expect(p.locator("[data-direct-at]")).toContainText("本次直查");
  await expect(p.locator(".ws-job")).toHaveCount(2);
  await p.reload();
  await expect(p.locator(".ws-job")).toHaveCount(1);
  await expect(p.locator("[data-direct-at]")).toHaveCount(0);
  await p.getByLabel(/自动补查/).uncheck();
  await button(p,"重新搜索").click();
  await expect(button(p,"重新搜索")).toBeEnabled();
  await expect(p.locator("[data-direct-at]")).toHaveCount(0);
  expect(reads).toEqual(["https://boards-api.greenhouse.io/v1/boards/flexport/jobs"]);
});

test("hosted JobsDB displays one list first and merges date ordering only on request",async({page:p,baseURL})=>{
  const mirror="https://applymentor-web.pages.dev";
  const batches:string[][]=[];
  await p.route("**/*",async r=>{
    const u=new URL(r.request().url());
    if(u.href===service){
      const urls=r.request().postDataJSON().params.arguments.urls;
      batches.push(urls);
      return r.fulfill({body:packets(urls.map((url:string)=>({
        url,acquired_at:time,full_content:url.includes("?") ? listJD+"\n"+listJD.replace("333333","888888") : listJD,
      })))});
    }
    if(u.origin!==mirror)return r.fulfill({status:503});
    if(u.pathname==="/v1/board-jobs")return r.fulfill({json:{jobs:[]}});
    return r.fulfill({response:await p.request.get(baseURL+u.pathname)});
  });
  await p.goto(mirror+"/?lang=zh#/web-seeker");
  await p.getByLabel("职位关键词").fill("香港信用分析师");
  await p.getByLabel("职位来源",{exact:true}).selectOption("JobsDB");
  await button(p,"联网搜职位").click();
  await expect(p.locator("[data-acquired-at]")).toHaveCount(1);
  const list="https://hk.jobsdb.com/credit-analyst-jobs";
  expect(batches).toEqual([[list]]);
  await button(p,"按发布日期补查 JobsDB").click();
  await expect(p.locator("[data-acquired-at]")).toHaveCount(2);
  expect(batches).toEqual([[list],[list+"?sortmode=ListedDate"]]);
  await expect(button(p,"按发布日期补查 JobsDB")).toHaveCount(0);
  await p.reload();
  await expect(p.locator(".ws-job")).toHaveCount(2);
  await expect(p.locator("[data-acquired-at]")).toHaveCount(0);
  // Reload can show cached results before the last local asset has been fulfilled.
  await p.unrouteAll({ behavior: "wait" });
});

test("hosted search defers only list-only 51job leads after a direct board match",async({page:p,baseURL})=>{
  const mirror="https://applymentor-web.pages.dev";
  let lists=0, details=0;
  await p.route("**/*",async r=>{
    const u=new URL(r.request().url());
    if(u.href===service){
      const {name,arguments:a}=r.request().postDataJSON().params;
      if(name==="web_search"){
        if(JSON.stringify(a).includes("51job.com"))details++;
        return r.fulfill({body:packets([])});
      }
      if(a.urls[0].includes("we.51job.com"))lists++;
      return r.fulfill({body:packets(a.urls.map((url:string)=>({
        url,acquired_at:time,full_content:url.includes("liepin.com")
          ? "[数据分析师 【 上海-浦东 】 20k](https://www.liepin.com/job/123456789.shtml)\n\n示例公司" : "no jobs found",
      })))});
    }
    if(u.origin!==mirror)return r.fulfill({status:503});
    if(u.pathname==="/v1/board-jobs"||u.pathname.endsWith("employer-jobs.json"))return r.fulfill({json:{jobs:[]}});
    return r.fulfill({response:await p.request.get(baseURL+u.pathname)});
  });
  await p.goto(mirror+"/?lang=zh#/web-seeker");
  await p.getByLabel("职位关键词").fill("上海数据分析师");
  await button(p,"联网搜职位").click();
  await expect(button(p,"重新搜索")).toBeEnabled();
  await expect(p.locator(".ws-job")).toContainText("示例公司");
  await expect(p.getByText(/请单选前程无忧/)).toBeVisible();
  expect(lists).toBe(0);
  expect(details).toBe(1);
  await p.getByLabel("职位来源",{exact:true}).selectOption("前程无忧");
  await p.locator(".ws-live button[type=submit]").click();
  await expect.poll(()=>lists).toBe(1);
});

test("direct mainland matches require public status, correct city, title and employer ID",async({page:p})=>{
  const games="https://ats.openout.mihoyo.com/ats-portal/v1/job/list";
  const bosch="https://api.smartrecruiters.com/v1/companies/BoschGroup/postings";
  const row={id:"9107",jobNature:"全职",title:"游戏数据分析师",addressDetailList:[{addressDetail:"上海"}]};
  const id="744000123456789";
  const engineer={id,visibility:"PUBLIC",company:{identifier:"BoschGroup"},name:"Senior Data Analyst",
    ref:bosch+"/"+id,location:{city:"Shanghai",country:"cn",remote:false}};
  await p.route(service,r=>r.fulfill({status:429}));
  await p.route(games,r=>{
    expect(r.request().postDataJSON()).toEqual({jobName:"数据分析",pageNo:1,pageSize:20,channelDetailIds:[1],hireType:0});
    expect(r.request().headers().referer).toBeUndefined();
    return r.fulfill({json:{code:0,data:{list:[row,row,{...row,id:"111",addressDetailList:[{addressDetail:"苏州"}]},
      {...row,id:"113",jobNature:"实习"},{...row,id:"114",title:"产品销售经理"}]}}});
  });
  await p.route(bosch+"**",r=>r.fulfill({json:{content:[engineer,
    {...engineer,id:"744000123456781",ref:bosch+"/744000123456781",visibility:"PRIVATE"},
    {...engineer,id:"744000123456782",ref:bosch+"/744000123456782",location:{...engineer.location,remote:true}},
  ]}}));
  await p.goto(web);
  await p.getByLabel("职位关键词").fill("上海数据分析师");
  await button(p,"联网搜职位").click();
  await expect(button(p,"重新搜索")).toBeEnabled();
  await expect(p.locator("[data-direct-at]")).toHaveCount(2);
  const rows=await p.locator("[data-direct-at] .ws-out").evaluateAll(els=>els.map(e=>e.getAttribute("href")).sort());
  expect(rows).toEqual(["https://jobs.mihoyo.com/#/position/9107","https://jobs.smartrecruiters.com/BoschGroup/"+id]);
});

test("Hong Kong manual search streams bank roles, rejects stale feeds and never sends search text to the bank feed",async({page:p,baseURL})=>{
  const mirror="https://applymentor-web.pages.dev";
  let reads=0;
  await p.route("**/*",async r=>{
    const u=new URL(r.request().url());
    if(u.href===service)return r.fulfill({status:429});
    if(u.origin!==mirror)return r.fulfill({status:503});
    if(u.pathname==="/v1/hk-openings"){
      reads++;
      expect(u.search).toBe("");
      expect(r.request().method()).toBe("GET");
      expect(r.request().headers().referer).toBeUndefined();
      const batch=(id:string,title:string,source:string,age=0)=>JSON.stringify({source,readAt:Date.now()-age,rows:[{id,title}]})+"\n";
      return r.fulfill({headers:{"cache-control":"no-store"},body:
        JSON.stringify({source:"bochk",readAt:Date.now(),rows:[
          {id:"/798/cw/en/job/100001/credit",title:"Credit Risk Manager (Corporate Credit)",apply:true,gateway:true},
          {id:"/798/cw/en/job/100002/credit",title:"Credit Analyst"},
        ]})+"\n"+
        JSON.stringify({source:"hsbc",readAt:Date.now(),rows:[
          {id:"/job/Central-Analyst/33/",title:"Credit Analyst",brand:"hangseng"},
          {id:"/job/Central-Analyst/32/",title:"Senior Credit Analyst"},
        ]})+"\n"+
        batch("/job/One-Island-East/Credit_WD123","Credit Analyst","dbs")+
        batch("/job/Mumbai/Credit_WD888","Credit Analyst","dbs")+
        batch("/job/Central-Analyst/34/","Credit Analyst","standard")+
        batch("/job/Hong-Kong/Analyst_R123","Credit Analyst","htisec")+
        batch("CR/AAA","Corporate Credit Analyst","ccb")+
        batch("CR/ABC","Credit Analyst","ccb",3600000)+batch("CR/ABA","Sales","ccb")+
        batch("/job/HK/Analyst_999","Officer, Credit Analyst","citi")+
        batch("/job/Central-HK/Credit_331536-1","Senior Analyst, Credit Market Research","spgi")+
        batch("/job/Hong-Kong/FICC_","FICC - Credit Sales","htsc")+
        batch("/job/Mumbai/Credit_21","Hong Kong Credit Analyst","mizuhogroup")+
        batch("/job/Hong-Kong/Analyst_77026","Investment Analyst - Equity Research","troweprice")+
        batch("/job/Kowloon-Bay-Hong-Kong/Credit_REQ-2376","Senior Credit Analyst / Credit Supervisor","smithweb")+
        batch("/en/job/hong-kong-sar/credit/49841/123","Senior Credit Associate","moodys")+
        batch("/job/Hong-Kong/Analyst_123","Credit Analyst","__proto__")+
        batch("https://example.invalid","Credit Analyst","citi")});
    }
    if(u.pathname==="/v1/board-jobs"||u.pathname.endsWith("employer-jobs.json"))return r.fulfill({json:{jobs:[]}});
    return r.fulfill({response:await p.request.get(baseURL+u.pathname)});
  });
  await p.goto(mirror+"/?lang=zh#/web-seeker");
  await p.getByLabel("职位关键词").fill("香港信用分析师");
  await button(p,"联网搜职位").click();
  await expect(p.locator("[data-direct-at]")).toHaveCount(10);
  await expect(p.getByText(/职责匹配 · 已核对授信/)).toBeVisible();
  await p.locator(".ws-apply summary").filter({hasText:"100001"}).click();
  await expect(p.getByRole("link",{name:"尝试进入中银香港申请页"})).toHaveAttribute("href","https://secure.dc5.pageuppeople.com/apply/798/gateway/default.aspx?c=apply&lJobID=100001&lJobSourceTypeID=796&sLanguage=en");
  await expect(p.locator("[data-direct-at] .ws-org").filter({hasText:"恒生银行"})).toHaveCount(1);
  await expect(button(p,"重新搜索")).toBeEnabled();
  await p.locator("[data-direct-at]").first().getByRole("button",{name:"收藏职位"}).click();
  await expect(button(p,"已收藏 · 打开")).toBeVisible();
  await p.getByLabel("职位来源",{exact:true}).selectOption("JobsDB");
  await p.locator(".ws-live button[type=submit]").click();
  await expect(p.locator(".ws-live button[type=submit]")).toBeEnabled();
  await expect(p.locator("[data-direct-at]")).toHaveCount(0);
  expect(reads).toBe(1);
  await p.unrouteAll({behavior:"wait"});
});

test("Citi limit is visible without blocking other real-time employer results",async({page:p,baseURL})=>{
  const mirror="https://applymentor-web.pages.dev";
  await p.route("**/*",async r=>{
    const u=new URL(r.request().url());
    if(u.origin!==mirror)return r.fulfill({status:503});
    if(u.pathname==="/v1/hk-openings"){
      const readAt=Date.now();
      return r.fulfill({headers:{"cache-control":"no-store"},body:[
        {source:"ccb",readAt,status:"ok",rows:[{id:"CR/XXX",title:"Credit Analyst"}]},
        {source:"citi",readAt,status:"limit",rows:[]},
        {source:"citijobs",readAt,status:"ok",rows:[{title:"Senior Credit Analyst",id:"/job/kowloon/credit/287/123"}]},
      ].map(b=>JSON.stringify(b)+"\n").join("")});
    }
    if(u.pathname==="/v1/board-jobs"||u.pathname.endsWith("employer-jobs.json"))return r.fulfill({json:{jobs:[]}});
    return r.fulfill({response:await p.request.get(baseURL+u.pathname)});
  });
  await p.goto(mirror+"/?lang=zh#/web-seeker");
  await p.getByLabel("职位关键词").fill("香港信用分析师");
  await button(p,"联网搜职位").click();
  await expect(p.locator("[data-direct-at]")).toHaveCount(2);
  await expect(p.locator('[data-direct-at] a[href="https://jobs.citi.com/job/kowloon/credit/287/123"]')).toHaveCount(1);
  await expect(p.getByText("花旗限流。",{exact:false})).toBeVisible();
  await expect(p.getByRole("link",{name:"去花旗香港官网核对"})).toHaveAttribute("href",/^https:\/\/jobs\.citi\.com\/location\/hong-kong-jobs\//);
  // Give late module fetches a chance to finish before the request context closes.
  await expect(button(p,"重新搜索")).toBeEnabled();
  await p.unrouteAll({behavior:"wait"});
});

test("official HK application options keep distinct requisitions and never mark a job as applied",async({page:p})=>{
  const bank="https://careers.pageuppeople.com/798/cw/en/job/123456/credit-analyst";
  const base="https://citi.wd5.myworkdayjobs.com/en-US/2/job/Kowloon--Hong-Kong/Officer--Credit-Analyst_";
  const ccb="https://online.asia.ccb.com/PersonalHKWeb/careeropportunity/actGetCareerJobList.do?lang=english&posno=CR%2FTEST";
  const chiyu="https://www.chiyubank.com/cyben/index/fxwl/gzjh/credit_approval/1234567890123456789/index.shtml";
  const jobs=[bank,base+"10000001",base+"10000002",ccb,chiyu,chiyu+"?redirect=other"].map(url=>({url,city:"Hong Kong",title:"Credit Analyst"}));
  await p.setViewportSize({width:375,height:840});
  await p.addInitScript(()=>Object.defineProperty(navigator,"clipboard",{value:{writeText:async()=>{throw Error("denied")}}}));
  await p.route("**/employer-jobs.json",r=>r.fulfill({json:{checked:time,jobs}}));
  await p.goto(web);
  await p.getByLabel("职位来源",{exact:true}).selectOption("Employer");
  await button(p,"联网搜职位").click();
  const card=(url:string)=>p.locator(".ws-job").filter({has:p.locator('a.ws-out[href="'+url+'"]')});
  await expect(p.locator(".ws-apply")).toHaveCount(5);
  await card(chiyu).locator(".ws-apply summary").click();
  await expect(card(chiyu).locator(".ws-apply a")).toHaveAttribute("href","https://www.chiyubank.com/cyben/index/fxwl/gzjh/index.shtml");
  await expect(card(chiyu).getByRole("button",{name:"复制职位编号"})).toHaveCount(0);
  await expect(card(chiyu+"?redirect=other")).toHaveCount(0);
  for(const id of ["10000001","10000002"]){
    const c=card(base+id);
    await c.locator("summary").filter({hasText:id}).click();
    await expect(c.locator('.ws-apply a').first()).toHaveAttribute("href",base.replace("/en-US/","/")+id+"/apply");
    await c.getByRole("button",{name:"复制职位编号"}).click();
    await expect(c.locator(".ws-apply input")).toHaveValue(id);
  }
  await card(ccb).locator(".ws-apply summary").click();
  await expect(card(ccb).locator(".ws-apply a")).toHaveAttribute("href",/^https:\/\/www\.asia\.ccb\.com\/hongkong\/.*how_to_apply\.html$/);
  await card(ccb).getByRole("button",{name:"复制英文询问话术"}).click();
  await expect(card(ccb).locator(".ws-apply input")).toHaveValue(/reference CR\/TEST still open/);
  await card(bank).locator(".ws-apply summary").click();
  await expect(card(bank).locator(".ws-apply a").first()).toHaveAttribute("href",bank.replace(".com/798/",".com/mob/798/"));
  await expect(card(bank).locator('.ws-apply a[href*="secure.dc5"]')).toHaveCount(0);
  expect(await p.evaluate(()=>document.body.scrollWidth<=innerWidth+1)).toBeTruthy();
  await card(bank).getByRole("button",{name:"收藏职位",exact:true}).click();
  await card(bank).getByRole("button",{name:"已收藏 · 打开",exact:true}).click();
  await p.locator(".ws-apply:visible summary").click();
  const before=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)!).jobs[0].stage,key);
  expect(before).toBe(0);
  await p.context().route("https://careers.pageuppeople.com/**",r=>r.fulfill({status:403,body:"test block"}));
  const popup=p.waitForEvent("popup");
  await p.locator(".ws-apply:visible a").first().click();
  const tab=await popup;
  await expect(tab).toHaveURL(bank.replace(".com/798/",".com/mob/798/"));
  await tab.close();
  expect(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)!).jobs[0].stage,key)).toBe(before);
});

test("direct matches prefer the official contact and keep local application checks separate from submissions",async({page:p})=>{
  const checked="2026-12-20T12:45:00+08:00";
  await p.clock.setFixedTime(new Date(checked));
  const base="https://citi.wd5.myworkdayjobs.com/en-US/2/job/Kowloon--Hong-Kong/Credit-Analyst_";
  const ccb="https://online.asia.ccb.com/PersonalHKWeb/careeropportunity/actGetCareerJobList.do?lang=english&posno=CR%2F";
  const jobs=[base+"10000001",base+"10000002",ccb+"TEST",ccb+"RELATED",ccb+"OTHER"].map((url,i)=>({
    url,city:"Hong Kong",title:i===3?"Credit Manager":i===4?"Sales":"Credit Analyst",
  }));
  await p.setViewportSize({width:375,height:840});
  await p.route("**/employer-jobs.json",r=>r.fulfill({json:{checked,jobs}}));
  await p.context().route("https://citi.wd5.myworkdayjobs.com/**",r=>r.fulfill({body:"Apply"}));
  await p.goto(web);
  await p.getByLabel("职位来源",{exact:true}).selectOption("Employer");
  const search=async()=>{
    await p.locator('.ws-live button[type=submit]').click();
    await expect(p.locator('.ws-live button[type=submit]')).toBeEnabled();
  };
  await search();
  const cards=p.locator(".ws-job:visible");
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).toHaveAttribute("data-access","email");
  const target=cards.nth(2);
  const popup=p.waitForEvent("popup");
  await target.locator(".ws-out").click();
  await (await popup).close();
  await expect(target).not.toHaveAttribute("data-access","opened");
  await target.getByRole("button",{name:"能进入",exact:true}).click();
  await expect(target).toHaveAttribute("data-access","opened");
  await expect(cards.first()).toHaveAttribute("data-access","email");
  await search();
  await expect(cards.first()).toHaveAttribute("data-access","opened");
  await expect(cards.first().locator(".ws-out")).toHaveAttribute("href",base+"10000002");
  await expect(cards.nth(1)).toHaveAttribute("data-access","email");
  await expect(cards.nth(2)).not.toHaveAttribute("data-access","opened");
  expect(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)??"{}").jobs?.length??0,key)).toBe(0);
  expect(await p.evaluate(()=>document.body.scrollWidth<=innerWidth+1)).toBeTruthy();
  await p.reload();
  await expect(p.locator('[data-access="opened"]')).toHaveCount(0);
});

for(const site of ["https://applymentor-web.pages.dev","https://fangnster.github.io/applymentor"]){
  test("scheduled evidence arrives after search without blocking results or requesting application pages "+site,async({page:p,baseURL})=>{
    const primary="https://applymentor-web.pages.dev";
    const origin=new URL(site).origin;
    const board=primary+(origin===primary?"/v1/board-jobs":"/live/board-jobs.json");
    const employer=primary+"/live/employer-jobs.json";
    const seen:string[]=[];
    const headers={"Access-Control-Allow-Origin":"*"};
    const citi="https://citi.wd5.myworkdayjobs.com/en-US/2/job/Kowloon/Credit_";
    const jobs=["70000001","70000002"].map(id=>({title:"Credit Analyst",city:"Hong Kong",url:citi+id}));
    let release:()=>void;
    const gate=new Promise<void>(resolve=>{release=resolve});
    let reads=0;
    const outside:string[]=[];
    await p.route("**/*",async r=>{
      const u=new URL(r.request().url());
      if(/-jobs\.json$/.test(u.pathname)||u.pathname.endsWith("/v1/board-jobs")){
        seen.push(u.href);
        const h=await r.request().allHeaders();
        expect(h.cookie).toBeUndefined();
        expect(h.referer).toBeUndefined();
      }
      if(u.href===board){
        reads++;
        await gate;
        const checked=new Date().toISOString();
        return r.fulfill({headers,json:{checked,jobs:[],applicationChecks:[
          {checked,key:"citi.wd5.myworkdayjobs.com/2/70000002",result:"login"},
          {checked,key:"citi.wd5.myworkdayjobs.com/2/70000001",result:"limited"},
        ]}});
      }
      if(u.href===employer)return r.fulfill({headers,json:{checked:time,jobs}});
      if(u.origin!==origin){outside.push(u.hostname);return r.fulfill({status:503});}
      return r.fulfill({response:await p.request.get(baseURL+u.pathname.replace(/^\/applymentor/,""))});
    });
    try{
      await p.goto(site+"/?lang=zh#/web-seeker");
      await p.getByLabel("职位来源",{exact:true}).selectOption("Employer");
      await button(p,"联网搜职位").click();
      const cards=p.locator(".ws-job:visible");
      await expect(cards).toHaveCount(2);
      await expect(cards.first().locator(".ws-out")).toHaveAttribute("href",citi+"70000001");
      release();
      await expect(cards.first()).toHaveAttribute("data-access","login");
      await expect(cards.first().locator(".ws-access")).toContainText("定时核验");
      await expect(cards.first().locator(".ws-out")).toHaveAttribute("href",citi+"70000002");
      await expect(cards.last()).toHaveAttribute("data-access","limited");
      expect(reads).toBe(1);
      expect(seen.sort()).toEqual([board,employer].sort());
      expect(outside.filter(h=>h.includes("myworkdayjobs.com"))).toEqual([]);
    }finally{release();await p.unrouteAll({behavior:"wait"});}
  });
}

test("English job search keeps local-only intent and restores a saved overseas job", async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  const queries: string[] = [];
  await p.route(service, async (r) => {
    const { urls = [] } = r.request().postDataJSON().params.arguments;
    queries.push(...urls);
    await r.fulfill({
      contentType: "text/event-stream",
      body: packets(urls.map((url: string) => ({
        url, acquired_at: time,
        full_content: "* [Data Analyst](https://www.linkedin.com/jobs/view/data-analyst-123456)\n### Data Analyst\n#### [Example Team](https://www.linkedin.com/company/example)\nLondon, United Kingdom\n3 days ago",
      }))),
    });
  });
  await p.goto("./?lang=en#/");
  await p.getByRole("link", { name: "Find jobs", exact: true }).click();
  const source = p.getByLabel("Source", { exact: true });
  const city = p.getByLabel("Location", { exact: true });
  await expect(city).toHaveValue("London");
  await expect(source.locator('option[value="Employer"]')).toHaveCount(0);
  await expect(p.locator(".ws-links a").filter({ hasText: "Indeed" })).toHaveAttribute("href", /uk\.indeed\.com\/jobs\?q=Data\+Analyst&l=London/);
  await button(p, "Hong Kong · Credit analyst").click();
  for (const box of await p.locator(".ws-auto input").all()) {
    expect((await box.boundingBox())!.width).toBeGreaterThanOrEqual(16);
  }
  await source.selectOption({ label: "Employer sites only" });
  await button(p, "London · Data analyst").click();
  await expect(button(p, "Search jobs")).toBeDisabled();
  await city.press("Enter");
  await button(p, "Switch to job boards").click();
  expect(queries).toHaveLength(0);
  await p.locator(".ws-auto input").uncheck();
  await button(p, "Search jobs").click();
  await expect(p.locator(".ws-job")).toHaveCount(1);
  expect(queries.some((url) => new URL(url).searchParams.get("location") === "London")).toBe(true);
  await p.getByLabel("Age", { exact: true }).selectOption("1");
  await button(p, "Reset filters").click();
  await button(p, "Save job").click();
  await p.getByRole("button", { name: /^My jobs/ }).click();
  await p.getByLabel("Filter by stage").selectOption("due");
  await button(p, "Show all jobs · 1").click();
  await expect(p.locator(".ws-saved")).toContainText("Data Analyst");
  const before = queries.length;
  await p.goto("./?lang=zh#/web-seeker");
  await expect(p.locator(".ws-query input").last()).toHaveValue("London");
  await expect(p.locator(".ws-job")).toHaveCount(1);
  await expect(p.locator(".ws-auto input")).not.toBeChecked();
  expect(queries).toHaveLength(before);
});

test("English mobile manual posting, application, résumé preview and interview survive reopening", async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 700 });
  await p.goto("./?lang=en#/web-seeker");
  const saved = p.locator(".am-tabs button").nth(1);
  await saved.click();
  await button(p, "Add a posting").click();
  await p.locator(".ws-capture-fields input").first().fill("Software engineer");
  await button(p, "Save & prepare").click();
  await button(p, "Application").click();
  const stage = p.locator(".ws-dates select");
  await stage.selectOption({ label: "Applied" });
  await expect(p.getByLabel("Applied on")).not.toHaveValue("");
  await p.getByLabel("Next follow-up").fill("2035-01-02");
  await button(p, "Tailor résumé").click();
  await p.getByLabel("Edit text").fill("Built a sample booking API.");
  await button(p, "Preview").click();
  await expect(p.locator(".ws-paper.visible")).toContainText("booking API");
  await button(p, "Interview practice").click();
  await p.getByLabel("My answer").fill("I tested retries.");
  await button(p, "Next question").click();
  expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await p.reload();
  await saved.click();
  await p.locator(".ws-saved").click();
  await button(p, "Application").click();
  await expect(stage).toHaveValue("2");
  await expect(p.getByLabel("Next follow-up")).toHaveValue("2035-01-02");
  await button(p, "Tailor résumé").click();
  await expect(p.getByLabel("Edit text")).toHaveValue("Built a sample booking API.");
  await button(p, "Interview practice").click();
  await expect(p.getByLabel("My answer")).toHaveValue("I tested retries.");
});
