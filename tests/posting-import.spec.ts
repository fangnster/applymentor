import { test, expect, type Page } from "@playwright/test";

const web = "./?lang=zh#/web-seeker";
const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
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
  await expect(page.getByRole("button", { name: "收藏并准备" })).toBeDisabled();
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
  await expect(page.getByRole("status")).toContainText("未投递");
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
    await page
      .getByLabel("截图文件")
      .setInputFiles({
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
    await expect(page.getByRole("status")).toContainText("未投递");
  } finally {
    release();
  }
});
