import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
const web = "./?lang=zh#/web-seeker";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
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
    .getByRole("link", { name: /免安装找工作/ })
    .first()
    .click();
  await button(p, "查看离线示例").click();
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
  await button(p, "预览").click();
  await expect(p.locator(".ws-paper")).toHaveText("PRIVATE draft");
  await button(p, "面试准备").click();
  await button(p, "下一题").click();
  await expect(p.locator("h2")).toContainText("回收率");
  await p.getByLabel("我的回答").fill("PRIVATE answer");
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
  await button(p, "查看离线示例").click();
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
  await button(p, "English").click();
  await button(p, "Practise").click();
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
  await button(p, "查看离线示例").click();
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
  await expect(cards.first()).toContainText("Demo Bank");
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
  expect(calls).toHaveLength(2);
  expect(calls.join("")).not.toMatch(/PRIVATE|ref=abc|tracking/);
  expect(JSON.parse(calls[0]).params.arguments.urls).toEqual([
    "https://hk.linkedin.com/jobs/credit-analyst-jobs",
    "https://hk.jobsdb.com/credit-analyst-jobs",
    "https://hk.jobsdb.com/credit-analyst-jobs?sortmode=ListedDate",
  ]);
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
  await expect(p.locator(".ws-job")).toHaveCount(0);
  mode = "offline";
  await button(p, "联网搜职位").click();
  await expect(p.getByRole("alert")).toContainText("检查网络");
  mode = "wait";
  await button(p, "联网搜职位").click();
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
  await button(p, "查看离线示例").click();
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
    replies++;
    expect(req.headers().authorization).toBeUndefined();
    if (req.url() !== service) {
      expect(req.postData()).toBe("{}");
      return r.fulfill({ status: 401, body: "" });
    }
    const data = req.postDataJSON();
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
  await button(p, "联网搜职位").click();
  await expect(p.locator(".ws-job")).toHaveCount(2);
  await p.reload();
  await button(p, "查看上次结果").click();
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
  expect(replies).toBe(4);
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
  await button(p, "查看离线示例").click();
  await button(p, "收藏并准备").first().click();
  await p.getByLabel("跟进记录").fill("Desktop test");
  await p.getByRole("link", { name: "返回完整桌面工作台" }).click();
  await expect(p).toHaveURL(/#\/app/);
  await launch.click();
  await p.locator("nav button").nth(1).click();
  await p.locator(".ws-saved").click();
  await expect(p.getByLabel("跟进记录")).toHaveValue("Desktop test");
});

test("single-file edition opens in both languages and separates board links from search", async ({
  page: p,
}) => {
  const sent = [];
  p.on("request", (r) => {
    if (!r.isNavigationRequest() && r.url().startsWith("https:"))
      sent.push(r.url());
  });
  await p.setViewportSize({ width: 375, height: 780 });
  for (const lang of ["en", "zh"]) {
    await p.goto("./ApplyMentor.html?lang=" + lang);
    const zh = lang === "zh";
    await button(p, zh ? "使用说明" : "Quick start").click();
    await expect(p.locator("#ws-how")).toContainText("DeepSeek");
    await p.locator(".ws-other summary").click();
    const title = p.getByLabel(zh ? "职位关键词" : "Job title");
    await title.fill("香港信用分析师");
    const links = p.locator(".ws-other a");
    await expect(links).toHaveCount(7);
    const urls = (
      await links.evaluateAll((a) =>
        a.map((e) => (e as HTMLAnchorElement).href),
      )
    ).map((x) => new URL(x));
    expect(urls.map((u) => u.hostname)).toEqual([
      "www.liepin.com",
      "we.51job.com",
      "www.zhipin.com",
      "sou.zhaopin.com",
      "hk.indeed.com",
      "www.efinancialcareers.hk",
      "www.seek.com.au",
    ]);
    expect(urls[0].searchParams.get("key")).toBe("信用分析师");
    expect(urls[4].searchParams.get("q")).toBe("Credit Analyst");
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
