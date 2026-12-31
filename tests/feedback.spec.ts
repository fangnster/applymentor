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
  const file = p.waitForEvent("download");
  await f.locator("a[download]").click();
  const download = await file;
  const text = (await import("node:fs/promises")).readFile;
  const contents = await text(await download.path(), "utf8");
  expect(contents.split("\n").slice(-2)).toEqual([host, code]);
  expect(contents).not.toMatch(/canary|unclear|rag/);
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
      await p.locator(".am-resources > summary").click();
      await p.locator('.am-resources a[href="#/library"]').click();
      await expect(
        p.locator('a[href="./job-search-' + lang + '.html"]'),
      ).toBeVisible();
      await p.goto("/?lang=" + lang + "#/install");
      await expect(p.locator('a[href*="127.0.0.1:8765"]')).toHaveCount(0);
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
      await expect(p).toHaveURL(new RegExp("lang=" + lang + "#/web-seeker$"));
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
      await p.goto(
        "./?lang=" + lang + "&private=canary#/demo-recruit/role/inference",
      );
      await expect(p).toHaveURL(
        new RegExp(
          "/\\?lang=" + lang + "&private=canary#/demo-recruit/role/inference$",
        ),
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
    "https://github.com/fangnster/applymentor/blob/main/docs/feedback.zh-CN.md#inference",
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

test("role experiences use separate local focuses, preserve shared questions and rank only the requested page", async ({
  page: p,
}) => {
  const calls: string[] = [];
  await p.route("https://api.github.com/**", async (r) => {
    const req = r.request();
    calls.push(req.url());
    if (!req.url().startsWith("https://api.github.com/search/issues"))
      return r.abort();
    const items = ["信用分析师", "数据分析师", "AI Engineer"].map(
      (title, i) => ({
        number: i + 1,
        title: "[Experience] " + title,
        html_url: "https://github.com/fangnster/applymentor/issues/" + (i + 1),
      }),
    );
    await r.fulfill({ json: { total_count: items.length, items } });
  });
  await p.route(host + "/**", (r) => {
    calls.push(r.request().url());
    return r.abort();
  });
  await p.setViewportSize({ width: 360, height: 800 });
  await p.addInitScript(() => {
    localStorage.setItem("applymentor.tools.v1.seeker", "data");
    localStorage.setItem("applymentor.tools.v1.recruiter", "ai");
  });
  for (const lang of ["zh", "en"]) {
    const zh = lang === "zh",
      box = p.locator(".am-role-experience"),
      select = box.locator("select"),
      check = p.locator(".starter-check select").first(),
      modal = p.locator(".am-tool-dialog[open]");
    const before = calls.length;
    await p.goto("/?lang=" + lang + "#/community/recruiter");
    await expect(select).toHaveValue("ai");
    await expect(check).toHaveValue("gpu");
    await expect(box).toContainText(zh ? "压测" : "benchmark");
    await box.locator('[data-topic="screen"]').click();
    await expect(modal.locator("select")).toHaveValue("ai");
    await p.keyboard.press("Escape");
    await box
      .getByRole("button", {
        name: zh ? "我在求职" : "Job seeker",
        exact: true,
      })
      .click();
    await expect(select).toHaveValue("data");
    await expect(box).toContainText("1,250");
    await expect(check).toHaveValue("data");
    await box.locator('[data-topic="practice"]').click();
    await expect(modal.locator("select")).toHaveValue("data");
    await p.keyboard.press("Escape");
    expect(calls.length).toBe(before);
    await p
      .getByRole("button", {
        name: zh ? "加载公开经验" : "Load public stories",
      })
      .click();
    await expect.poll(() => calls.length).toBe(before + 1);
    const posts = p.locator(".am-post h3");
    await expect(posts).toHaveText(["数据分析师", "信用分析师", "AI Engineer"]);
    await p.locator(".am-prioritize input").uncheck();
    await expect(posts.first()).toHaveText("信用分析师");
    await p.locator(".am-prioritize input").check();
    await select.selectOption("credit");
    await expect(box).toContainText(zh ? "信用意见" : "credit opinion");
    await expect(check).toHaveValue("headcount");
    await expect(posts.first()).toHaveText("信用分析师");
    await box
      .getByRole("button", { name: zh ? "我是猎头" : "Recruiter", exact: true })
      .click();
    await expect(posts.first()).toHaveText("AI Engineer");
    expect(calls.length).toBe(before + 1);
    expect(new URL(calls[before]).searchParams.get("q")).toBe(
      'repo:fangnster/applymentor is:issue in:title "Experience"',
    );
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(1);
    await p.goto("/?lang=" + lang + "&check=repo#/community/seeker");
    await expect(select).toHaveValue("data");
    await expect(check).toHaveValue("repo");
    await p
      .getByRole("button", {
        name: zh ? "切回推荐情境" : "Use suggested situation",
      })
      .click();
    await expect(check).toHaveValue("data");
  }
});

for (const site of [
  "https://applymentor-web.pages.dev/",
  "https://fangnster.github.io/applymentor/",
]) {
  test(
    "official feedback uses the shared Pages route without sending role or credentials " +
      site,
    async ({ page: p, baseURL }) => {
      const origin = new URL(site).origin,
        gateway = "https://applymentor-web.pages.dev/v1/";
      const calls: any[] = [],
        denied: string[] = [];
      await p.route("**/*", async (r) => {
        const req = r.request(),
          target = req.url();
        if (target.startsWith(gateway)) {
          const path = target.slice(gateway.length);
          const headers = await req.allHeaders();
          if (
            headers.cookie ||
            headers.referer ||
            (req.method() === "POST" && headers.origin !== origin)
          )
            denied.push("bad headers");
          calls.push([req.method(), path, req.postDataJSON()]);
          return r.fulfill({
            headers: { "Access-Control-Allow-Origin": origin },
            json:
              path === "summary"
                ? {
                    week: Math.floor((Date.now() + 259200000) / 604800000),
                    policy: "checks-v1",
                    groups: [],
                  }
                : path === "withdraw"
                  ? { removed: true }
                  : { accepted: true },
          });
        }
        if (!target.startsWith(site)) {
          denied.push(target);
          return r.abort();
        }
        return r.fulfill({
          response: await p.request.get(
            baseURL +
              "/" +
              new URL(target).pathname.slice(new URL(site).pathname.length),
          ),
        });
      });
      try {
        await p.goto(site + "?lang=en&am_test=1#/community/seeker");
        await p.locator(".am-role-experience select").selectOption("credit");
        const f = p.locator(".starter-check .feedback");
        await f.locator("summary").first().click();
        await f.getByLabel(/What happened/).selectOption("unclear");
        expect(calls).toEqual([]);
        await f.getByText("Load all topic summaries and match here").click();
        await expect(f.getByText(/No publishable group/)).toBeVisible();
        await f.getByText("Load all topic summaries and match here").click();
        await expect(f.getByText(/No publishable group/)).toBeVisible();
        expect(calls).toHaveLength(1);
        await f.getByText("Prepare withdrawal code locally").click();
        const receipt = await f
          .getByLabel(/Private withdrawal code/)
          .inputValue();
        await f.getByLabel(/I saved/).check();
        await f.getByLabel(/I agree/).check();
        await f.getByText("Submit this result").click();
        await expect(f.getByText(/Received\. Keep/)).toBeVisible();
        await p.reload();
        await f.locator("summary").first().click();
        await f
          .getByText("Withdraw an earlier response", { exact: true })
          .click();
        await f.getByLabel("Withdrawal code", { exact: true }).fill(receipt);
        await f.getByText("Withdraw from this service").click();
        await expect(f.getByText(/Withdrawal processed/)).toBeVisible();
        expect(denied).toEqual([]);
        expect(calls).toEqual([
          ["GET", "summary", null],
          [
            "POST",
            "report",
            {
              receipt,
              scenario: "headcount",
              outcome: "unclear",
              consent: "checks-v1",
            },
          ],
          ["POST", "withdraw", { receipt }],
        ]);
      } finally {
        await p.unrouteAll({ behavior: "wait" });
      }
    },
  );
}

test("external accounts, private notes, optional result and public template stay separate", async ({
  page: p,
}) => {
  const network: string[] = [],
    errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route(/^https:\/\//, (r) => {
    network.push(r.request().url());
    return r.abort();
  });
  await p.setViewportSize({ width: 360, height: 800 });
  for (const lang of ["zh", "en"]) {
    const zh = lang === "zh";
    await p.goto("/?lang=" + lang + "&test=PRIVATE#/community/seeker");
    const focus = p.locator(".am-role-experience select"),
      card = p.locator(".am-reading"),
      heading = card.locator("h3");
    await focus.selectOption("credit");
    await expect(heading).toContainText(zh ? "评级" : "credit");
    await expect(card.locator("a").first()).toHaveAttribute(
      "href",
      /nowcoder\.com\/feed/,
    );
    await expect(card.locator("a").first()).toHaveAttribute(
      "rel",
      /noreferrer/,
    );
    await card.locator(".am-reading-nav button").click();
    await expect(heading).toContainText(zh ? "工厂" : "factory");
    await expect(card.locator("option")).toHaveCount(100);
    const search = card.locator("input[type=search]");
    await search.fill(zh ? "cache" : "缓存");
    await expect(heading).toContainText(zh ? /缓存/ : /cache/i);
    await card.locator(".am-case-filter button").click();
    await expect(heading).toHaveCount(0);
    await card.locator('[role="status"] button').click();
    await expect(card.locator("option")).toHaveCount(100);
    await search.fill("PRIVATE");
    await search.fill("违约");
    await expect(heading).toContainText(zh ? "违约" : "default");
    await search.fill("");
    await card.locator("select").selectOption("0");
    await expect(heading).toContainText(zh ? "评级" : "credit");
    await focus.selectOption("compliance");
    await expect(heading).toContainText(zh ? "预警" : "alert");
    await focus.selectOption("ai");
    await expect(heading).toContainText(zh ? "显存" : "inference");
    await p.locator(".am-focus-row button").last().click();
    // Switching perspective must not copy a seeker preference to a recruiter.
    await expect(focus).toHaveValue("other");
    await focus.selectOption("ai");
    await expect(heading).toContainText(zh ? "向量库" : "vector store");
    const practice = p.locator("#story-plan");
    await card.locator(".am-takeaway button").click();
    await expect(practice).toBeFocused();
    await expect(practice).toHaveValue(
      await card.locator(".am-takeaway p").innerText(),
    );
    await practice.fill("PRIVATE candidate");
    await card.locator(".am-copy-note summary").click();
    const safe = await card.locator(".am-copy-note textarea").inputValue();
    expect(safe).toContain(
      await card.locator("a").first().getAttribute("href"),
    );
    expect(safe).not.toContain("PRIVATE");
    await p.context().grantPermissions(["clipboard-write", "clipboard-read"]);
    await card.locator(".am-copy-note button").click();
    await expect(card.locator(".am-copy-note [role=status]")).toHaveText(
      zh ? "已复制" : "Copied",
    );
    expect(await p.evaluate(() => navigator.clipboard.readText())).toBe(safe);
    await search.fill("向量库");
    await card.locator(".am-share-brief details summary").click();
    const draft = new URL(
      (await card.locator(".am-share-brief a").getAttribute("href"))!,
    );
    expect(draft.href).not.toContain("PRIVATE");
    expect(draft.searchParams.get("title")).toContain(
      zh ? "人工智能与算法" : "AI & machine learning",
    );
    expect(draft.searchParams.get("body")).toContain(
      zh ? "推荐人选" : "recommending",
    );
    await card.locator(".am-prompts button").last().click();
    const alt = new URL(
      (await card.locator(".am-share-brief a").getAttribute("href"))!,
    );
    expect(alt.searchParams.get("body")).toContain(zh ? "卡在" : "stalled");
    expect(decodeURIComponent(alt.href)).not.toMatch(/PRIVATE|向量库/);
    await card.locator(".am-share-brief > button").click();
    const check = p.locator(".starter-check select").first(),
      result = p.locator(".starter-check .feedback select");
    await expect(check).toBeFocused();
    await expect(result).toBeVisible();
    await result.selectOption("changed");
    await check.selectOption("rag");
    await expect(result).toBeVisible();
    await expect(result).toHaveValue("");
    await expect(practice).toHaveValue("PRIVATE candidate");
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBe(0);
  }
  expect(network).toEqual([]);
  expect(errors).toEqual([]);
});

for (const status of [429,503,0]) {
  test("feedback summary failure leaves local practice usable "+status,async ({page:p})=>{
    let calls=0;
    await p.route(host + "/v1/summary", async r=>{
      calls++;
      if(status) return r.fulfill({status,headers:{"Access-Control-Allow-Origin":"*"}});
      await new Promise(resolve=>setTimeout(resolve,4300));
      return r.abort().catch(()=>{});
    });
    await p.goto("/?lang=zh&case=developer#/demo/job/demo0");
    const box=p.locator(".job-check");
    await box.locator("summary").first().click();
    await box.getByLabel("选择核实问题").selectOption("remote");
    const f=box.locator(".feedback");
    await f.locator("summary").first().click();
    await f.getByText(/读取全部话题/).click();
    await expect(f.getByText(/本机建议仍可用/)).toBeVisible({timeout:6500});
    await f.getByLabel(/问过之后/).selectOption("clear");
    await f.getByText("把建议加入任务").first().click();
    await expect(f.getByText("已保存",{exact:true}).first()).toBeVisible();
    expect(calls).toBe(1);
  });
}
