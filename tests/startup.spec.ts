import { test, expect } from "@playwright/test";

const main = "https://fangnster.github.io/applymentor/";
const backup = "https://applymentor-web.pages.dev/";
for (const [role, base, peer] of [
  ["recruit", main, backup],
  ["jobs", backup, main],
]) {
  test(
    "same origin and private records survive a faster peer: " + role,
    async ({ page, context }) => {
      const external: string[] = [],
        errors: string[] = [];
      const url =
        base +
        role +
        (base === main ? ".html" : "") +
        "?lang=zh&utm_source=class";
      let slow = false;
      page.on("pageerror", (e) => errors.push(e.message));
      await context.addCookies([
        {
          url: peer,
          name: "private",
          value: "never-send",
          sameSite: "None",
          secure: true,
        },
      ]);
      await page.route("**/*", async (r) => {
        const req = r.request();
        const remote = req.url().startsWith(peer);
        const asset = new URL(req.url()).pathname.replace(
          /^\/(applymentor\/)?/,
          "",
        );
        if (remote) {
          const headers = await req.allHeaders();
          expect(headers.cookie).toBeUndefined();
          expect(headers.referer).toBeUndefined();
          if (req.url() === peer + "board-jobs.json")
            return r.fulfill({ status: 204 });
          external.push(req.url());
          expect(req.url().slice(peer.length)).toMatch(
            /^assets\/start-[a-f0-9]{24}\.bin$/,
          );
        }
        if (req.isNavigationRequest())
          return r.fulfill({ path: "dist/" + role + ".html" });
        if (!/^assets\/[\w.-]+$/.test(asset)) return r.fulfill({ status: 204 });
        if (asset.startsWith("assets/start-") && !remote && slow) return;
        return r.fulfill({
          path: "dist/" + asset,
          headers: { "access-control-allow-origin": "*" },
        });
      });
      await page.goto(url);
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      if (role === "recruit") {
        await page.getByRole("link", { name: "新建寻访岗位" }).first().click();
        await page.getByLabel("岗位名称").fill("PrivateRole");
        await page.getByLabel("职位描述或核心要求").fill("vLLM routing");
        await button("创建寻访岗位").click();
        await page.getByText("凭已有依据直接加入名单").click();
        await page.getByLabel("姓名或代号").fill("PrivateContact");
        await page.getByLabel("来源或公开链接").fill("演讲");
        await page.getByLabel("经历原文摘录").fill("推理平台");
        await button("保存并准备联系").click();
        await page.getByLabel("联系话术").fill("PrivateDraft");
        await button("保存联系记录").click();
        await expect(
          page.getByText("已保存到此浏览器", { exact: true }),
        ).toBeVisible();
      } else {
        await button("粘贴职位").click();
        await page.getByLabel("岗位描述").fill("香港信用分析师\n信用风险");
        await button("收藏并准备").click();
        await page.getByLabel("跟进记录").fill("PrivateJob");
      }
      expect(external).toHaveLength(0);
      slow = true;
      await page.reload();
      await expect(page.locator('head script[src^="blob:"]')).toHaveCount(1);
      expect(page.url().startsWith(base)).toBeTruthy();
      expect(external).toHaveLength(1);
      if (role === "recruit") {
        await expect(page.getByLabel("联系话术")).toHaveValue("PrivateDraft");
      } else {
        expect(
          await page.evaluate(() =>
            localStorage.getItem("applymentor.web.jobseeker.v1"),
          ),
        ).toContain("PrivateJob");
        await expect(page.locator(".ws-query input").first()).toBeVisible();
      }
      expect(errors).toEqual([]);
    },
  );
}

test("mismatched launch packs cannot run and fall back to local modules", async ({
  page,
}) => {
  const attempts: string[] = [];
  await page.route("**/*", (r) => {
    const req = r.request(),
      url = req.url();
    if (req.isNavigationRequest())
      return r.fulfill({ path: "dist/index.html" });
    if (url.includes("/assets/start-")) {
      attempts.push(url);
      return r.fulfill({
        body: "wrong version",
        headers: { "access-control-allow-origin": "*" },
      });
    }
    const path = url.slice(main.length);
    if (/^assets\/[\w.-]+$/.test(path))
      return r.fulfill({ path: "dist/" + path });
    return r.fulfill({ status: 204 });
  });
  await page.goto(main + "?lang=zh#/web-recruit");
  await expect(page.locator("#qs-role")).toBeVisible();
  expect(attempts.map((u) => new URL(u).origin)).toEqual(
    [main, backup].map((u) => new URL(u).origin),
  );
  await expect(page.locator('script[src^="blob:"]')).toHaveCount(0);
  await page.goto(main + "?lang=zh&retry=1234567890123#/web-recruit");
  await expect(page.locator("#qs-role")).toBeVisible();
  expect(attempts).toHaveLength(2);
});

test("fast homepage and second workspace keep drafts and load optional panels", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.context().route("**/*", (r) => {
    const url = r.request().url();
    if (r.request().isNavigationRequest())
      return r.fulfill({ path: "dist/index.html" });
    const path = url.slice(main.length);
    if (url.startsWith(main) && /^assets\/[\w.-]+$/.test(path))
      return r.fulfill({ path: "dist/" + path });
    return r.fulfill({
      status: 204,
      headers: { "access-control-allow-origin": "*" },
    });
  });
  await page.goto(main + "?lang=zh#/");
  await expect(page.locator('head script[src^="blob:"]')).toHaveCount(1);
  await page.locator('.am-role a[href="#/web-recruit"]').click();
  await page.locator(".qs-input button").click();
  await expect(page.locator("#qs-role")).toHaveValue(/上海/);
  const opened = page.waitForEvent("popup");
  await page.locator('.am-mainnav a[href="#/web-seeker"]').click();
  const seeker = await opened;
  seeker.on("pageerror", (e) => errors.push(e.message));
  await expect(page.locator("#qs-role")).toHaveValue(/上海/);
  await seeker.locator(".ws-clip summary").click();
  await expect(seeker.locator(".ws-clip-link")).toHaveAttribute(
    "href",
    /^javascript:/,
  );
  await expect(seeker.locator(".ws-query input").first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("data saver waits for the local response and never races it", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "connection", {
      value: { saveData: true },
    }),
  );
  const requests: string[] = [];
  await page.route("**/*", async (r) => {
    const url = r.request().url();
    if (r.request().isNavigationRequest())
      return r.fulfill({ path: "dist/index.html" });
    if (url.includes("assets/start-")) {
      requests.push(url);
      await new Promise((resolve) => setTimeout(resolve, 650));
    }
    const path = url.slice(main.length);
    if (url.startsWith(main) && /^assets\/[\w.-]+$/.test(path))
      return r.fulfill({ path: "dist/" + path });
    return r.fulfill({ status: 204 });
  });
  await page.goto(main + "?lang=en#/web-recruit");
  await expect(page.locator("#qs-role")).toBeVisible();
  expect(requests).toHaveLength(1);
  expect(requests[0].startsWith(main)).toBe(true);
  await expect(page.locator('head script[src^="blob:"]')).toHaveCount(1);
});
