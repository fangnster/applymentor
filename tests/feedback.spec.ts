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
test("explicit language wins over opposite browser preferences through install, tour, résumé and sample", async ({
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
      await expect(
        p.locator('a[href="./tours/' + lang + '.html"]'),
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
      await p.locator('a[href*="/demo/discover"]').click();
      await expect(p).toHaveURL(
        new RegExp("lang=" + lang + "&case=" + (zh ? "developer" : "tech")),
      );
      await expect(p.getByLabel(zh ? "岗位方向" : "Role focus")).toBeVisible();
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
