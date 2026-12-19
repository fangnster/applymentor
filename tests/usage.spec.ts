import { test, expect, type Page } from "@playwright/test";
const main = "https://fangnster.github.io/applymentor/";
const backup = "https://applymentor-web.pages.dev/";
const b = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function simulate(p: Page, base: string, site = main) {
  const events: string[][] = [];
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
      events.push(req.postDataJSON());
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
    if (!req.url().startsWith(site)) return r.abort();
    if (u.pathname.endsWith("/employer-jobs.json"))
      return r.fulfill({
        json: {
          checked: new Date().toISOString(),
          jobs: [
            {
              title: "Credit Analyst",
              city: "Hong Kong",
              url: "https://citi.wd5.myworkdayjobs.com/en-US/2/job/Kowloon/Officer_123",
            },
          ],
        },
      });
    const response = await p.request.get(
      base + u.pathname.slice(new URL(site).pathname.length - 1),
    );
    return r.fulfill({ response });
  });
  return { events, errors };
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
    ["live", "home", "open", "direct", "first"],
    ["live", "home", "open"],
    ["live", "home", "open", "direct", "d7"],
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
for (const [site, area] of [
  [main, "seeker"],
  [backup, "recruit"],
]) {
  test(
    "counts only explicit " + area + " actions without any private fields",
    async ({ page: p, baseURL }) => {
      const { events, errors } = await simulate(p, baseURL!, site);
      await p
        .context()
        .addCookies([{ name: "private", value: "private", url: backup }]);
      await p.goto(site + "?lang=zh&am_test=1&utm_source=class#/web-" + area);
      await b(p, "同意统计").click();
      if (area === "seeker") {
        await p
          .getByLabel("职位来源", { exact: true })
          .selectOption("Employer");
        await b(p, "香港 · 信用分析师").click();
        await b(p, "联网搜职位").click();
        await b(p, "收藏职位").first().click();
      } else {
        await p.getByRole("link", { name: "新建寻访岗位" }).click();
        await p.getByLabel("岗位名称").fill("推理优化工程师");
        await p
          .getByLabel("职位描述或核心要求")
          .fill("优化 vLLM ROCm 批处理，降低延迟。");
        await p.getByLabel("客户代号").fill("Private QA");
        await b(p, "创建寻访岗位").click();
        await p.getByLabel("寻访方式").selectOption("pr");
        await b(p, "ROCm").click();
        await p.getByLabel(/GitHub 仓库/).fill("example/qa");
        await b(p, "检索真实成果").click();
        await b(p, "查看署名和依据").first().click();
        await b(p, "确认人选并加入本岗位").click();
      }
      await expect.poll(() => events.length).toBe(4);
      await p.reload();
      await expect.poll(() => events.length).toBe(5);
      expect(errors).toEqual([]);
      expect(events).toEqual([
        ["qa", area, "open", "class", "first"],
        ["qa", area, "search"],
        ["qa", area, "result"],
        ["qa", area, "save"],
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
  await b(p, "收藏职位").click();
  await p.reload();
  await expect(b(p, "已收藏 · 打开")).toBeVisible();
});
