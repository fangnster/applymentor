import { test, expect } from "@playwright/test";
const host = "https://applymentor-feedback.applymentor.workers.dev";
test("private by default, explicit consent, retry with the same receipt and withdraw", async ({
  page: p,
}) => {
  const calls: any[] = [];
  await p.route(host + "/**", async (r) => {
    const req = r.request();
    if (req.method() === "OPTIONS")
      return r.fulfill({
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    calls.push({
      url: req.url(),
      body: req.postDataJSON(),
      ref: req.headers().referer,
    });
    return r.fulfill({
      status: calls.length === 1 ? 503 : 200,
      headers: { "Access-Control-Allow-Origin": "*" },
      json: req.url().endsWith("withdraw")
        ? { removed: true }
        : { accepted: true },
    });
  });
  await p.goto("/?lang=en&check=rag&private=canary#/community");
  const f = p.locator(".starter-check .feedback");
  await f.locator("summary").first().click();
  await f.getByLabel(/What happened/).selectOption("unclear");
  await expect(f.getByText(/Request one example/)).toBeVisible();
  await f.getByText("Prepare withdrawal code locally").click();
  const code = await f.getByLabel(/Private withdrawal code/).inputValue();
  expect(code).toMatch(/^[a-f0-9]{64}$/);
  const submit = f.getByText("Submit this result");
  await expect(submit).toBeDisabled();
  await f.getByLabel(/I saved/).check();
  await expect(submit).toBeDisabled();
  await f.getByLabel(/I agree/).check();
  expect(calls).toEqual([]);
  await submit.click();
  await expect(f.getByText(/Delivery uncertain/)).toBeVisible();
  await submit.click();
  await expect(f.getByText(/Received\. Keep/)).toBeVisible();
  expect(calls[0]).toEqual({
    url: host + "/v1/report",
    body: {
      scenario: "rag",
      outcome: "unclear",
      receipt: code,
      consent: "checks-v1",
    },
    ref: undefined,
  });
  expect(calls[1]).toEqual(calls[0]);
  await p.reload();
  await f.locator("summary").first().click();
  await f.getByText("Withdraw an earlier response", { exact: true }).click();
  await f.getByLabel("Withdrawal code", { exact: true }).fill(code);
  await f.getByText("Withdraw from this service").click();
  await expect(f.getByText(/Withdrawal processed/)).toBeVisible();
  expect(calls[2].body).toEqual({ receipt: code });
});
test("job recommendations fetch a generic summary, save a local check and never submit demo votes", async ({
  page: p,
}) => {
  const urls: string[] = [];
  await p.route(host + "/**", (r) => {
    urls.push(r.request().url());
    return r.fulfill({
      headers: { "Access-Control-Allow-Origin": "*" },
      json: {
        policy: "checks-v1",
        week: Math.floor((Date.now() + 259200000) / 604800000),
        groups: [{ scenario: "remote", signal: "changed", volume: "10–29" }],
      },
    });
  });
  await p.goto("/?lang=zh&case=developer#/demo/job/demo0");
  const box = p.locator(".job-check");
  await box.locator("summary").first().click();
  await box.getByLabel("选择核实问题").selectOption("remote");
  const f = box.locator(".feedback");
  await f.locator("summary").first().click();
  await f.getByLabel(/问过之后/).selectOption("clear");
  await expect(f.getByText("在本机生成撤回码")).toHaveCount(0);
  expect(urls).toEqual([]);
  await f.getByLabel(/问过之后/).selectOption("");
  await f.getByText(/读取全部话题/).click();
  await expect(f.getByText(/10–29 条反馈/)).toBeVisible();
  await f.getByText("把建议加入任务").click();
  expect(urls).toEqual([host + "/v1/summary"]);
  await p.goto("/?lang=zh&case=developer#/demo/growth");
  await expect(
    p.getByRole("checkbox", { name: /书面核对可常驻国家/ }),
  ).toBeVisible();
  await p.getByRole("button", { name: /返回关联职位/ }).click();
  await expect(p).toHaveURL(/job\/demo0$/);
});
test("explicit language wins over opposite browser preferences through install, guides, résumé and workspace", async ({
  browser,
  baseURL,
}) => {
  for (const zh of [false, true]) {
    const ctx = await browser.newContext({
      locale: zh ? "en-US" : "zh-CN",
      baseURL,
      viewport: { width: 390, height: 844 },
    });
    try {
      const p = await ctx.newPage(),
        lang = zh ? "zh" : "en";
      await p.goto("/?lang=" + lang);
      await expect(p.locator("html")).toHaveAttribute(
        "lang",
        zh ? "zh-CN" : "en",
      );
      await p.locator('.am-resources a[href="#/library"]').click();
      await expect(
        p.locator('a[href="./job-search-' + lang + '.html"]'),
      ).toBeVisible();
      await p.goto("/?lang=" + lang + "#/install");
      await expect(p.locator('a[href*="127.0.0.1:8765"]')).toHaveAttribute(
        "href",
        "http://127.0.0.1:8765/?lang=" + lang + "#/start",
      );
      await expect(
        p.locator('main a[href*="blob/main/README"]'),
      ).toHaveAttribute(
        "href",
        new RegExp(zh ? "README.zh-CN.md$" : "README.md$"),
      );
      await p.goto("/?lang=" + lang + "#/examples");
      await expect(p.locator('a[download][href$=".pdf"]')).toHaveAttribute(
        "href",
        "./examples/resume-" + lang + ".pdf",
      );
      await p.locator('main a[href="#/web-seeker"]').click();
      await expect(p).toHaveURL(new RegExp("lang="+lang+"#/web-seeker$"));
      await expect(p.getByLabel(zh ? "职位关键词" : "Job title")).toBeVisible();
    } finally {
      await ctx.close();
    }
  }
});
test("switching the developer sample changes the example and preserves the original tab draft", async ({
  page: p,
}) => {
  await p.goto("/?lang=zh&case=developer#/demo/job/demo0");
  const note = p.getByLabel("我的私下记录");
  await p.getByText(/随手记一句/).click();
  await note.fill("private-draft");
  await p.getByRole("button", { name: "EN", exact: true }).click();
  await expect(p).toHaveURL(/lang=en&case=tech/);
  await expect(p.locator("html")).toHaveAttribute("lang", "en");
  await p.getByText(/Jot a private reaction/).click();
  await expect(p.getByLabel("Private note")).toHaveValue("");
  await p.getByRole("button", { name: "中", exact: true }).click();
  await expect(p).toHaveURL(/lang=zh&case=developer/);
  await p.getByText(/随手记一句/).click();
  await expect(note).toHaveValue("private-draft");
});

for (const lang of ["zh", "en"]) {
  test(
    "recruiter trial feedback requires explicit consent and survives lost replies " +
      lang,
    async ({ page: p }) => {
      const zh = lang === "zh";
      await p.setViewportSize(
        zh ? { width: 390, height: 844 } : { width: 1280, height: 900 },
      );
      const posts: any[] = [];
      await p.route(host + "/**", async (r) => {
        const req = r.request();
        if (req.method() !== "OPTIONS")
          posts.push({
            path: new URL(req.url()).pathname,
            body: req.postDataJSON(),
            ref: req.headers().referer,
            cookie: req.headers().cookie,
          });
        return r.fulfill({
          status: req.method() !== "OPTIONS" && posts.length === 1 ? 503 : 200,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type",
          },
          json: req.url().endsWith("/withdraw")
            ? { removed: true }
            : { accepted: true },
        });
      });
      await p.goto("./?lang=" + lang + "&private=canary#/demo-recruit/role/inference");
      await expect(p).toHaveURL(
        new RegExp("/\\?lang=" + lang + "&private=canary#/demo-recruit/role/inference$"),
      );
      const f = p.locator(".rec-trial");
      const open = () => f.locator("summary").click();
      await open();
      const send = f.getByRole("button", {
        name: zh ? "同意并发送反馈" : "Agree and send feedback",
      });
      await expect(send).toBeDisabled();
      await f.getByRole("radio").last().check();
      await f.getByRole("button", { name: zh ? "跳过" : "Skip" }).click();
      await expect(f.locator("fieldset")).toBeHidden();
      await open();
      await expect(send).toBeDisabled();
      await f.getByRole("radio").nth(1).check();
      await expect(f.locator("strong")).toContainText(
        zh ? "依据还不够" : "more evidence",
      );
      expect(posts).toEqual([]);
      await send.click();
      await expect(f.getByRole("status")).toContainText(
        zh ? "请求未确认" : "not confirmed",
      );
      const receipt = await f.locator("input[readonly]").inputValue();
      expect(receipt).toMatch(/^[a-f0-9]{64}$/);
      expect(posts).toEqual([
        {
          path: "/v1/report",
          body: {
            scenario: "recruit-demo",
            consent: "recruit-demo-v1",
            outcome: "insufficient",
            receipt,
          },
          ref: undefined,
          cookie: undefined,
        },
      ]);
      await p.reload();
      await open();
      expect(posts.length).toBe(1);
      await f
        .getByRole("button", {
          name: zh ? "用原码重试" : "Retry with same code",
        })
        .click();
      await expect(f.locator("summary")).toContainText(
        zh ? "已反馈" : "Feedback sent",
      );
      expect(posts[1]).toEqual(posts[0]);
      expect(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await p.reload();
      await open();
      await f
        .getByRole("button", { name: zh ? "撤回反馈" : "Withdraw feedback" })
        .click();
      await expect(f.getByRole("status")).toContainText(
        zh ? "已撤回反馈" : "Feedback withdrawn",
      );
      expect(posts[2]).toEqual({
        path: "/v1/withdraw",
        body: { receipt },
        ref: undefined,
        cookie: undefined,
      });
      await expect(f.locator("input[readonly]")).toHaveCount(0);
      expect(posts.length).toBe(3);
    },
  );
}

test("clipboard denial and an older feedback service do not block sourcing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: undefined });
  });
  await page.route(host + "/**", (route) =>
    route.fulfill({
      status: route.request().method() === "OPTIONS" ? 200 : 400,
      json: {},
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    }),
  );
  await page.goto("./?lang=zh&note=private#/demo-recruit/role/inference");
  await page.getByRole("button", { name: "复制示例链接" }).click();
  await expect(page.getByLabel("请手动复制公开链接")).toHaveValue(
    "https://fangnster.github.io/applymentor/?lang=zh#/demo-recruit/role/inference",
  );
  const f = page.locator(".rec-trial");
  await f.locator("summary").click();
  await f.getByRole("radio", { name: "没走通" }).check();
  await f.getByRole("button", { name: "同意并发送反馈" }).click();
  await expect(f.getByRole("status")).toContainText("该服务暂不接受演示反馈");
  await expect(f.locator("input[readonly]")).toHaveCount(0);
  await f.getByRole("button", { name: "跳过" }).click();
  await page.getByRole("button", { name: "查看示例论文" }).click();
  await expect(
    page.getByRole("button", { name: "查看署名和依据" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
