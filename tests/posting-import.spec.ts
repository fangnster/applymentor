import { test, expect, type Page } from "@playwright/test";

const web = "./?lang=zh#/web-seeker";
const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
// The saved job panel can announce its loading state alongside the save confirmation.
const expectSavedLocally = (page: Page) =>
  expect(page.locator('.ws-flash[role="status"]')).toHaveText(
    "已存入本浏览器，未投递。",
  );
const detail = "https://hk.jobsdb.com/job/12345678";
const service = "https://mcp.parallel.ai/mcp";

test("read one public posting, compare a private résumé, save and recover the draft", async ({
  page,
}) => {
  const sent: string[] = [];
  await page.route("https://**/*", (r) => {
    sent.push(r.request().postData() || "");
    if (r.request().url() !== service) return r.abort();
    const results = [
      {
        url: detail,
        title: "Credit Analyst Job in Kowloon - Jobsdb",
        acquired_at: new Date().toISOString(),
        full_content:
          "# Credit Analyst\nExample Bank Ltd\n[View all jobs](https://example.com)\nResponsibilities\nEvaluate corporate credit proposals and monitor commercial lending risk for banking clients. Complete risk assessment and financial analysis.\nDegree holder with at least 5 years of experience.",
      },
    ];
    return r.fulfill({
      json: {
        id: 1,
        result: {
          content: [{ type: "text", text: JSON.stringify({ results }) }],
        },
      },
    });
  });
  await page.goto(web);
  await press(page, "粘贴职位");
  const field = page.getByLabel("岗位描述");
  await field.fill(detail + "?key=NEVER_SEND#private");
  await expect(page.getByRole("button", { name: "收藏并准备" })).toBeEnabled();
  expect(sent).toHaveLength(0);
  await press(page, "读取职位");
  await expect(page.getByLabel("公司", { exact: true })).toHaveValue(
    "Example Bank Ltd",
  );
  await press(page, "导入简历并对照");
  await page
    .getByLabel("简历底稿", { exact: true })
    .fill(
      "PRIVATE\n在银行从事企业信用风险评估与企业授信工作。\n撰写授信报告，分析企业财务报表。",
    );
  await press(page, "保存底稿");
  const fit = page.getByLabel("投递建议");
  await expect(fit).toContainText("风险评估");
  await expect(fit).toContainText("5 years");
  await expect(fit).not.toContainText("值得优先考虑");
  await press(page, "收藏并准备");
  await expect(page.locator("h1:visible")).toHaveText("Credit Analyst");
  await press(page, "修改简历");
  await press(page, "面试准备");
  expect(sent).toHaveLength(1);
  expect(JSON.parse(sent[0]).params.arguments.urls).toEqual([detail]);
  expect(sent[0]).not.toMatch(/NEVER_SEND|PRIVATE|private|简历/);
});

test("blocked and non-job links fall back without submitting a URL as the job", async ({
  page,
}) => {
  const sent: string[] = [];
  await page.route("https://**/*", (r) => {
    sent.push(r.request().postData());
    return r.fulfill({ status: 429 });
  });
  await page.goto(web);
  await press(page, "粘贴职位");
  const field = page.getByLabel("岗位描述");
  for (const value of [
    "https://hk.jobsdb.com.example.org/job/12345678",
    "https://localhost/job/12345678",
    "https://www.liepin.com/zhaopin/?city=020",
    "http://www.linkedin.com/jobs/view/123456",
  ]) {
    await field.fill(value);
    await expect(page.getByRole("button", { name: "读取职位" })).toHaveCount(0);
  }
  const url = "https://www.liepin.com/job/12345678.shtml";
  await field.fill(url + "?session=secret");
  await press(page, "读取职位");
  await expect(page.locator(".ws-capture [role=status]")).toContainText(
    "已保留链接",
  );
  await field.fill(
    "数据分析师 22-35k\n示例科技有限公司\n上海-静安区\n使用 SQL、Python 开发可视化指标体系和数据仓库。",
  );
  await expect(page.getByLabel("职位名称", { exact: true })).toHaveValue(
    "数据分析师",
  );
  await expect(page.getByLabel("原文链接", { exact: false })).toHaveValue(url);
  await expect(page.locator("form.ws-form").getByLabel("工作地点")).toHaveValue(
    "上海",
  );
  await press(page, "导入简历并对照");
  await page
    .getByLabel("简历底稿", { exact: true })
    .fill(
      "搭建产品数据看板，使用 SQL 跟踪留存率指标。\n研究计划\nPython 开发数据仓库。",
    );
  await press(page, "保存底稿");
  await expect(page.getByLabel("投递建议")).toContainText(
    "底稿中暂未找到 · Python",
  );
  await press(page, "收藏并准备");
  await expectSavedLocally(page);
  expect(sent).toHaveLength(1);
  expect(sent[0]).not.toContain("secret");
});

test("recognise a pasted screenshot locally, including a reference in the title", async ({
  page,
}) => {
  test.setTimeout(90000);
  const external: string[] = [];
  await page.route("https://**/*", (r) => {
    external.push(r.request().url());
    return r.abort();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(web);
  await press(page, "粘贴职位");
  await page.getByLabel("岗位描述").evaluate(async (el) => {
    const canvas = document.createElement("canvas");
    canvas.width = 820;
    canvas.height = 340;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 820, 340);
    ctx.fillStyle = "#142738";
    ctx.font = "30px Arial";
    [
      "Senior Credit Analyst (Ref: JD-SCA)",
      "Example Bank Limited",
      "Hong Kong",
      "Credit analysis and risk assessment",
    ].forEach((line, i) => ctx.fillText(line, 30, 55 + i * 65));
    const img = await new Promise<Blob>((r) => canvas.toBlob(r));
    const data = new DataTransfer();
    data.items.add(new File([img], "job.png", { type: "image/png" }));
    el.dispatchEvent(
      new ClipboardEvent("paste", {
        bubbles: true,
        cancelable: true,
        clipboardData: data,
      }),
    );
  });
  await expect(page.getByLabel("职位名称", { exact: true })).toHaveValue(
    /Credit Analyst/i,
    { timeout: 60000 },
  );
  await expect(page.getByLabel("公司", { exact: true })).toHaveValue(
    /Example Bank/i,
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBe(0);
  expect(external).toEqual([]);
  await page.getByLabel("公司", { exact: true }).fill("");
  await press(page, "收藏并准备");
  await expect(page.locator("h1:visible")).toContainText(/Credit Analyst/i);
  await press(page, "面试准备");
  await expect(page.getByLabel("面试方向")).toHaveValue("credit");
  await page.locator(".ws-trail").getByText("求职工作台").click();
  await press(page, "粘贴职位");
  await press(page, "清空表单");
  await expect(page.getByLabel("岗位描述")).toHaveValue("");
  await expect(page.locator(".ws-capture [role=status]")).toHaveCount(0);
});

test("slow OCR resources load together only after choosing an image and allow text fallback", async ({
  page,
}) => {
  const files = new Set<string>();
  let release: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    /\/assets\/(?:tesseract-core-lstm|eng\.traineddata|chi_sim\.traineddata)[^/]+$/,
    async (r) => {
      files.add(r.request().url());
      await hold;
      await r.abort();
    },
  );
  try {
    await page.goto(web);
    await press(page, "粘贴职位");
    const body = page.getByLabel("岗位描述");
    await body.fill(
      "岗位：数据分析师\n公司：示例科技有限公司\n使用 SQL 分析业务指标。",
    );
    expect(files.size).toBe(0);
    const screenshot = await page.locator("form.ws-form").screenshot();
    await page.getByLabel("截图文件").setInputFiles({
      name: "job.png",
      mimeType: "image/png",
      buffer: screenshot,
    });
    await expect.poll(() => files.size).toBe(3);
    release();
    await expect(page.locator(".ws-capture [role=status]")).toContainText(
      "识别资源加载",
    );
    await expect(body).toHaveValue(/SQL/);
    await press(page, "收藏并准备");
    await expectSavedLocally(page);
  } finally {
    release();
  }
});

test("bookmark a link offline, add details later and keep practice by track", async ({
  page,
}) => {
  const sent: string[] = [];
  await page.route("https://**/*", (r) => {
    sent.push(r.request().url());
    return r.abort();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(web);
  const click = (name: string) => press(page, name);
  const focus = page.getByLabel("面试方向");
  const field = page.getByLabel("岗位描述");
  const trail = page.getByRole("navigation", { name: "当前位置" });
  await click("粘贴职位");
  await click("收藏并准备");
  await expect(page.getByRole("alert")).toContainText("请先填写");
  await field.fill(detail + "?token=secret");
  await click("收藏并准备");
  await expect(page.locator(".ws-bookmark-url")).toHaveText(detail);
  await page.getByLabel("跟进记录").fill("周五跟进");
  await page.getByLabel("下次跟进").fill("2030-05-01");
  await click("修改简历");
  await page.getByLabel("编辑正文").fill("数据分析项目");
  await click("编辑职位");
  await field.fill("数据分析师\n上海\n" + "统计用户留存与转化率。".repeat(60));
  await expect(focus).toHaveValue("data");
  await click("保存职位修改");
  await expect(page.getByLabel("编辑正文")).toHaveValue("数据分析项目");
  await click("投递跟踪");
  await expect(page.getByLabel("跟进记录")).toHaveValue("周五跟进");
  await expect(page.getByLabel("下次跟进")).toHaveValue("2030-05-01");
  await click("面试准备");
  await expect(trail).toContainText("面试准备");
  await expect(focus.locator("option")).toHaveCount(19);
  const answer = page.getByLabel("我的回答");
  await answer.fill("留存率分群");
  await focus.selectOption("software");
  await expect(page.locator(".ws-form h2")).toContainText("延迟");
  await expect(answer).toHaveValue("");
  await answer.fill("回滚");
  await click("下一题");
  await expect(page.locator(".ws-form h2")).toContainText("重复下单");
  await expect(page.locator(".ws-form h2")).toBeInViewport();
  await click("下一题");
  await click("回到投递跟踪");
  await expect(trail).toContainText("投递跟踪");
  await trail.getByRole("button", { name: "我的职位" }).click();
  await expect(page.locator(".ws-saved")).toHaveCount(1);
  await page.reload();
  await page.locator(".am-tabs").getByText("我的职位").click();
  await page.locator(".ws-saved").click();
  await click("面试准备");
  await expect(answer).toHaveValue("回滚");
  await focus.selectOption("data");
  await expect(answer).toHaveValue("留存率分群");
  expect(sent).toEqual([]);
});

test("navigation stays usable on long pages in both workspaces and on the home page", async ({
  page,
}) => {
  for (const [width, height] of [
    [1280, 700],
    [360, 640],
  ]) {
    await page.setViewportSize({ width, height });
    for (const route of ["", "web-recruit", "web-seeker"]) {
      await page.goto("./?lang=zh#/" + route);
      await expect(page.locator(".am-mainnav [aria-current]")).toHaveText(
        route === "web-recruit" ? "猎头工作台" : route ? "求职工作台" : "首页",
      );
      if (route === "web-seeker") await press(page, "粘贴职位");
      await page.evaluate(() => {
        document.querySelector("main")!.style.minHeight = "200vh";
        window.scrollTo(0, innerHeight);
      });
      const bar = page.locator(".am-top");
      await expect
        .poll(() => bar.evaluate((el) => el.getBoundingClientRect().top))
        .toBe(0);
      expect(await page.evaluate(() => scrollY)).toBeGreaterThan(200);
      await expect(page.locator(".am-mainnav")).toBeInViewport({ ratio: 1 });
      if (route)
        await expect(page.locator(".am-tabs")).toBeInViewport({ ratio: 1 });
      if (route === "web-seeker") {
        const bottom = await bar.evaluate(
          (el) => el.getBoundingClientRect().bottom,
        );
        expect(
          await page
            .locator(".ws-trail")
            .evaluate((el) => el.getBoundingClientRect().top),
        ).toBeGreaterThanOrEqual(bottom - 1);
        await page.locator(".ws-trail").getByText("返回搜索").click();
        await expect(page.locator("h1:visible")).toHaveText("找一份合适的工作");
      }
    }
  }
});

test("a failed lookup, employer URL or title alone can be saved without losing earlier entries", async ({
  page,
}) => {
  await page.route(service, (r) => r.fulfill({ status: 429 }));
  await page.goto(web);
  const click = (name: string) => press(page, name);
  const field = page.getByLabel("岗位描述");
  await click("粘贴职位");
  await field.fill(detail);
  await click("读取职位");
  await expect(page.locator(".ws-capture [role=status]")).toContainText(
    "已保留链接",
  );
  await click("收藏并准备");
  await expect(page.locator(".ws-bookmark-url")).toHaveText(detail);
  await click("找工作");
  await click("粘贴职位");
  const employer = "https://jobs.bilibili.com/social/positions/31751";
  await field.fill(employer + "?utm_source=shared");
  await click("收藏并准备");
  await expect(page.locator(".ws-bookmark-url")).toHaveText(employer);
  await click("编辑职位");
  await page.getByLabel("原文链接", { exact: false }).fill(detail);
  await click("保存职位修改");
  await expect(page.getByRole("alert")).toContainText("另一条收藏");
  await click("取消编辑");
  await expect(page.locator(".ws-bookmark-url")).toHaveText(employer);
  await click("找工作");
  await click("粘贴职位");
  await page
    .getByLabel("职位名称", { exact: true })
    .fill("大模型推理优化工程师");
  await click("收藏并准备");
  await click("面试准备");
  const select = page.getByLabel("面试方向");
  await expect(select).toHaveValue("ai");
  for (const lang of ["zh", "en"]) {
    if (lang === "en") await click("EN");
    const picker = page.locator(".ws-practice-head select");
    const prompts = new Set();
    for (const value of await picker
      .locator("option")
      .evaluateAll((items) =>
        items.map((el) => (el as HTMLOptionElement).value),
      )) {
      await picker.selectOption(value);
      prompts.add(await page.locator(".ws-form h2").innerText());
    }
    expect(prompts.size).toBe(19);
  }
  await page.locator(".ws-trail").getByText("My jobs").click();
  await expect(page.locator(".ws-saved")).toHaveCount(3);
});
