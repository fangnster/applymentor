import { test, expect } from "@playwright/test";
test("both tours have readable fallback, downloads and independent practice records", async ({
  page: p,
}) => {
  for (const lang of ["zh", "en", "zh"]) {
    const zh = lang === "zh";
    await p.goto("/tours/" + lang + ".html");
    await expect(p.locator("video")).toHaveAttribute("controls", "");
    await expect(p.locator("section")).toHaveCount(7);
    await p.locator(".start").click();
    await expect(p.locator("html")).toHaveAttribute(
      "lang",
      zh ? "zh-CN" : "en",
    );
    const card = p
      .locator("article")
      .filter({ hasText: zh ? "白榆家居" : "Orbit Grove" });
    await card
      .getByRole("button", { name: zh ? "打开已加入职位" : "Open saved job" })
      .click();
    await expect(p.locator("h1")).toHaveText(
      zh ? "电商运营专员" : "Backend Engineer",
    );
    if (zh) {
      await expect(p.getByLabel("申请阶段")).toHaveValue("Saved");
      const answer = p.getByLabel("你的回答");
      if (await answer.inputValue()) {
        await expect(answer).toHaveValue("我节省了两小时");
        continue;
      }
      await answer.fill("我们完成了复盘");
      await expect(p.getByText(/哪一步是你独立判断/)).toBeVisible();
      await p.getByLabel("追问回答").fill("我核对了数据");
      await answer.fill("我节省了两小时");
      await expect(p.getByText(/哪一步是你独立判断/)).toBeVisible();
      await p.getByLabel("追问回答").fill("");
      await expect(p.getByText(/耗时是怎么测的/)).toBeVisible();
    } else await expect(p.getByLabel("Your answer")).toHaveValue("");
  }
});
test("paste a domestic posting, preserve edits and check the actual résumé text", async ({
  page: p,
}) => {
  await p.goto("/?lang=zh#/app/sources");
  await p.getByLabel("公司", { exact: true }).fill("保留手填公司");
  await p
    .getByLabel("岗位描述", { exact: true })
    .fill(
      "公司：示例零售\n职位：店铺运营专员\n工作地点：杭州\n职位链接：https://example.org/jobs/1\n要求：Excel",
    );
  await p.getByRole("button", { name: "从描述补全空栏" }).click();
  await expect(p.getByLabel("公司", { exact: true })).toHaveValue(
    "保留手填公司",
  );
  await expect(p.getByLabel("地点", { exact: true })).toHaveValue("杭州");
  await p.getByRole("button", { name: "分析职位", exact: true }).click();
  await expect(p.locator("h1")).toHaveText("店铺运营专员");
  const draft = p.getByLabel(/可编辑草稿/);
  await draft.fill("待填写");
  await expect(p.locator(".draft-check")).toContainText("示例或待填");
  await draft.fill("2025 运营经历 138 0000 0000");
  await expect(p.locator(".draft-check")).toHaveCount(0);
});

test("play, seek and finish both captioned videos when the browser supports H.264", async ({
  page: p,
}) => {
  test.slow();
  test.skip(
    !(await p.evaluate(() =>
      document
        .createElement("video")
        .canPlayType('video/mp4; codecs="avc1.640028"'),
    )),
    "This browser build lacks H.264. Run with Chrome to check playback.",
  );
  for (const lang of ["zh", "en"]) {
    await p.goto("/tours/" + lang + ".html");
    const v = p.locator("video");
    await v.evaluate(async (video: HTMLVideoElement) => {
      video.muted = true;
      video.playbackRate = 8;
      await video.play();
    });
    await expect
      .poll(() => v.evaluate((video: HTMLVideoElement) => video.currentTime))
      .toBeGreaterThan(1);
    expect(
      await v.evaluate((video: HTMLVideoElement) => video.duration),
    ).toBeCloseTo(49, 1);
    await v.evaluate((video: HTMLVideoElement) => {
      video.currentTime = 23;
    });
    await expect
      .poll(() => v.evaluate((video: HTMLVideoElement) => video.ended), {
        timeout: 18000,
      })
      .toBe(true);
    expect(
      await v.evaluate((video: HTMLVideoElement) => video.videoWidth),
    ).toBe(1280);
  }
});

test("brand, optional model comparison and voluntary support work on desktop and mobile", async ({
  page: p,
}) => {
  const repo = "https://github.com/fangnster/applymentor";
  const sent: string[] = [];
  p.on("request", (r) => {
    if (r.url().startsWith("https://github.com/")) sent.push(r.url());
  });
  await p.goto("/?lang=zh");
  await expect(p.locator(".am-intro h1")).toHaveText(
    "帮猎头找人，帮求职者找工作。",
  );
  await p.goto("/?lang=zh#/capabilities");
  await expect(p.locator("#capabilities")).toBeInViewport();
  await expect(p.locator("#capabilities")).toContainText("可能包含整份简历");
  await p.goto("/?lang=zh#/app/ai");
  const links = p.locator(".rail-support a");
  await expect(links).toHaveCount(3);
  await expect(links.first()).toHaveAttribute("href", repo);
  await expect(links.nth(1)).toHaveAttribute(
    "href",
    repo + "/discussions/1#discussion-11494747",
  );
  await expect(links.last()).toHaveAttribute(
    "href",
    repo + "/discussions/1#issue-comment-box",
  );
  for (const link of await links.all())
    await expect(link).toHaveAttribute("rel", /noreferrer/);
  await p.locator(".cap-guide summary").click();
  await expect(p.locator(".capabilities")).toBeVisible();
  await p.setViewportSize({ width: 390, height: 844 });
  await p.getByRole("button", { name: "在 GitHub 支持千里策" }).click();
  await expect(p.getByRole("dialog")).toContainText("完全自愿");
  await p.keyboard.press("Escape");
  await expect(p.getByRole("dialog")).toBeHidden();
  expect(sent).toEqual([]);
});
test("one decision survives reload, filters Today and stays out of public links", async ({
  page: p,
}) => {
  const base = "/?lang=zh&case=retail#/";
  await p.goto(base + "demo/job/demo0");
  await p.getByRole("button", { name: "值得投", exact: true }).click();
  const note = p.getByLabel("理由或下一步想问的问题");
  await note.fill("private-test-note");
  await expect(p.getByLabel("申请阶段")).toHaveValue("Saved");
  await p.reload();
  await expect(note).toHaveValue("private-test-note");
  await p.goto(base + "demo/today");
  await p
    .locator(".progress-card")
    .getByRole("button", { name: /值得投/ })
    .click();
  await expect(p.getByLabel("筛选决定或结果")).toHaveValue("apply");
  await expect(p.getByText(/private-test-note/)).toBeVisible();
  await p.goto(base + "community");
  await expect(
    p.locator(
      'a[href="https://github.com/fangnster/applymentor/discussions/2"]',
    ),
  ).toBeVisible();
  await expect(p.locator('a[href*="private-test-note"]')).toHaveCount(0);
});
test("opt-in story feed, private practice, return to original and offline fallback", async ({
  page: p,
}) => {
  const calls: string[] = [];
  await p.route("https://api.github.com/**", async (route) => {
    calls.push(route.request().url());
    if (calls.length > 1) return route.fulfill({ status: 403, json: {} });
    await route.fulfill({
      json: {
        total_count: 1,
        items: [
          {
            number: 42,
            title: "[Experience] 面试复盘",
            html_url: "https://github.com/fangnster/applymentor/issues/42",
            body: "<img src=x> 练习案例",
            comments: 2,
            reactions: { "+1": 3 },
          },
        ],
      },
    });
  });
  await p.setViewportSize({ width: 360, height: 820 });
  await p.goto("/?lang=zh&case=retail#/demo/growth");
  const btn = (name: string) => p.getByRole("button", { name, exact: true });
  await expect(btn("加载公开经验")).toBeVisible();
  expect(calls).toEqual([]);
  await btn("加载公开经验").click();
  await expect(p.getByText("<img src=x> 练习案例")).toBeVisible();
  await p.getByLabel("在本页搜索").fill("private-query");
  await expect(p.getByText("本页没有匹配内容。")).toBeVisible();
  await p.getByLabel("在本页搜索").fill("");
  await btn("写下我准备怎么试").click();
  await p.getByLabel("我的私人练习计划").fill("private-exercise");
  await btn("保存为练习任务").click();
  await btn("刷新经验").click();
  await expect(p.getByText(/加载失败，可能/)).toBeVisible();
  expect(calls).toHaveLength(2);
  expect(calls.join("")).not.toContain("private-");
  await p.reload();
  await p.getByRole("checkbox", { name: "private-exercise" }).check();
  await expect(
    p.getByRole("link", { name: "回 GitHub 原帖说说效果" }),
  ).toHaveAttribute(
    "href",
    "https://github.com/fangnster/applymentor/issues/42",
  );
});
test("developer path checks country, rehearses in English and shares only an isolated example", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("/?lang=zh&case=developer#/demo/discover");
  await p.getByLabel("职位、公司或技能").fill("Go 后端 -实习");
  await expect(p.locator("article.posting")).toHaveCount(3);
  await expect(
    p.locator("article.posting").filter({ hasText: "Fern Atlas" }),
  ).toContainText("地域冲突");
  await p
    .locator("article.posting")
    .filter({ hasText: "Orbit Grove" })
    .getByRole("button")
    .first()
    .click();
  await p.getByLabel("面试提问语言").selectOption("en");
  await expect(p.getByText(/Walk me through a request/)).toBeVisible();
  await p
    .getByLabel("你的回答", { exact: true })
    .fill("I used an idempotency key for retries. private-marker");
  await expect(p.getByText(/database committed/)).toBeVisible();
  await p.reload();
  await expect(p.getByLabel("面试提问语言")).toHaveValue("en");
  await p.locator(".share-practice summary").click();
  const link = await p
    .locator(".share-practice a")
    .first()
    .getAttribute("href");
  expect(link).toBe(
    "https://applymentor-web.pages.dev/?lang=zh&case=developer&exercise=retry#/demo/job/demo0",
  );
  await p.goto(new URL(link!).pathname + new URL(link!).search + new URL(link!).hash);
  await expect(p.getByLabel("你的回答", { exact: true })).toHaveValue("");
  await expect(p.getByText(/如何重试/)).toBeVisible();
  await p.goto("/?lang=en&case=tech&exercise=retry#/demo/job/demo0");
  await expect(p.getByText(/Walk me through a request/)).toBeVisible();
});
test("AI discovery, safety drill and practice work without a model", async ({
  page: p,
}) => {
  await p.goto("/?lang=en&case=tech&focus=apps#/demo/discover");
  const filter = p.getByLabel("Role focus");
  await expect(filter).toHaveValue("apps");
  await expect(p.getByText("Pause and verify independently")).toBeVisible();
  await filter.selectOption("core");
  const card = p.locator(".posting").filter({ hasText: "Fictional Lab C" });
  await card.getByRole("button", { name: "Add to my jobs" }).click();
  await card.getByRole("button", { name: "Open saved job" }).click();
  await p.getByLabel("Role requirement").selectOption({ label: "CUDA" });
  await expect(p.getByText(/Throughput rose/)).toBeVisible();
});
test("opted-in observations become reusable checks without account identifiers", async ({
  page: p,
}) => {
  const { publicDraft } = await import("../src/signals");
  const post = publicDraft(
    { topic: "exercise", track: "apps", basis: "direct" },
    true,
  )!;
  let n = 0;
  await p.route("https://api.github.com/**", (r) => {
    n++;
    return r.fulfill({
      json: {
        total_count: 3,
        items: [1, 2, 3].map((id) => ({
          ...post,
          body: post.body + "\nprivate-canary",
          state: "open",
          created_at: new Date(Date.now() - 60000).toISOString(),
          user: { id, type: "User", login: "private-canary" },
        })),
      },
    });
  });
  await p.goto("/?lang=zh&case=developer#/demo/growth");
  await p.getByText("哪些问题反复出现？").click();
  expect(n).toBe(0);
  await p.getByText("查看公开汇总").click();
  await expect(p.getByText(/亲身参与 · 3 个账号/)).toBeVisible();
  await p.getByText("把核实建议加入我的任务").click();
  const pending = p.waitForEvent("download");
  await p.getByText("导出汇总 JSON 给自己的工具").click();
  const { readFile } = await import("node:fs/promises");
  const raw = await readFile(await (await pending).path(), "utf8");
  expect(raw).not.toContain("private-canary");
  expect(JSON.parse(raw).groups[0].check.zh).toContain("时长");
  await p.reload();
  await expect(p.getByRole("checkbox", { name: /先约定时长/ })).toBeVisible();
  expect(n).toBe(1);
});
test("editor questions work offline and share only fixed text across both languages", async ({
  page: p,
}) => {
  const requests: string[] = [];
  await p.route("https://**", (r) => {
    requests.push(r.request().url());
    return r.abort();
  });
  await p.setViewportSize({ width: 360, height: 800 });
  for (const lang of ["zh", "en"]) {
    await p.goto(
      "/?lang=" + lang + "&check=headcount&private=canary#/community",
    );
    const card = p.locator(".starter-check"),
      pick = card.locator("select").first();
    await expect(pick).toHaveValue("headcount");
    await expect(pick.locator("option")).toHaveCount(7);
    await pick.selectOption("rag");
    await card
      .getByText(
        lang === "zh"
          ? "只把这道问题分享给朋友"
          : "Share just the question with a friend",
      )
      .click();
    const value = await card.locator("textarea").inputValue();
    expect(value).toContain(
      "https://applymentor-web.pages.dev/?lang=" +
        lang +
        "&check=rag#/community",
    );
    expect(value).not.toContain("canary");
    await p.evaluate(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: (v: string) => (document.body.dataset.copy = v) },
      }),
    );
    await card
      .getByRole("button", {
        name: lang === "zh" ? "复制问题和链接" : "Copy question and link",
      })
      .click();
    expect(await p.locator("body").getAttribute("data-copy")).toBe(value);
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBe(0);
  }
  expect(requests).toEqual([]);
  await p.goto("/?lang=zh&check=data#/demo/growth");
  await p.getByText("改成我的练习任务").click();
  await expect(p.locator("#story-plan")).toHaveValue(/业务决策/);
});

test("public guides can be read and switched on mobile without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    javaScriptEnabled: false,
    viewport: { width: 360, height: 800 },
  });
  for (const topic of ["recruiting", "job-search"]) {
    for (const lang of ["en", "zh"]) {
      await page.goto("./");
      await page.locator(`a[href="./${topic}-${lang}.html"]`).click();
      await expect(page.locator("main h1")).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute(
        "lang",
        lang === "zh" ? "zh-CN" : "en",
      );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(360);
      await page.locator('a[href="#privacy"]').click();
      await expect(page.locator("#privacy p")).toBeInViewport();
      await page.locator("nav a[hreflang]").click();
      await expect(page.locator("html")).toHaveAttribute(
        "lang",
        lang === "zh" ? "en" : "zh-CN",
      );
    }
  }
  await page.close();
});

for (const lang of ["zh", "en"]) {
  test(
    "public workspace navigation, support and guides " + lang,
    async ({ page: p }) => {
      const zh = lang === "zh";
      const repo = "https://github.com/fangnster/applymentor";
      for (const [route, guide] of [
        ["", ""],
        ["web-recruit", "recruiting"],
        ["web-seeker", "job-search"],
      ]) {
        await p.goto("/?lang=" + lang + "#/" + route);
        const header = p.locator(".am-head");
        await expect(header.locator('[aria-current="page"]')).toHaveCount(1);
        await expect(p.locator('a[href*="#/demo"]')).toHaveCount(0);
        for (const width of [320, 390, 960, 1024, 1366]) {
          await p.setViewportSize({ width, height: 820 });
          await expect(header.locator(".am-tools>a")).toBeInViewport();
          expect(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          ).toBe(true);
        }
        const sponsor = header.getByRole("link", {
          name: zh ? "赞助" : "Sponsor",
        });
        await expect(sponsor).toHaveAttribute(
          "href",
          "./support-" + lang + ".html",
        );
        await expect(sponsor).toHaveAttribute("rel", /noreferrer/);
        const [support] = await Promise.all([
          p.waitForEvent("popup"),
          sponsor.click(),
        ]);
        await expect(support).toHaveTitle(zh ? "支持千里策" : "Support ApplyMentor");
        const gift = support.locator("#patreon");
        await expect(gift).toBeVisible();
        await expect(gift).toContainText("US$4.99");
        await expect(gift).toHaveAttribute(
          "href",
          "https://www.patreon.com/checkout/applymentor?pvid=6272707",
        );
        await expect(support.locator("#alipay a[download]")).toBeVisible();
        await support.close();
        await header
          .getByRole("button", { name: zh ? "互动" : "Community" })
          .click();
        const dialog = p.getByRole("dialog");
        await expect(dialog).toBeVisible();
        expect(
          await dialog
            .locator("a")
            .evaluateAll((links) => links.map((l) => l.href)),
        ).toEqual([
          repo,
          repo + "/discussions/1#discussion-11494747",
          repo + "/discussions/1#issue-comment-box",
        ]);
        await p.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        if (route) {
          await p
            .getByRole("button", { name: zh ? "使用指南" : "User guide" })
            .click();
          await expect(p.locator("#ws-how a")).toHaveAttribute(
            "href",
            "./" + guide + "-" + lang + ".html",
          );
          await p.locator(".am-guide").click();
          await expect(p.locator("#ws-how")).toBeHidden();
        }
        await header.locator(".am-language").click();
        await expect(header.locator(".am-tools>a")).toHaveAttribute(
          "href",
          zh ? "./support-en.html" : "./support-zh.html",
        );
      }
      for (const [guide, route] of [
        ["recruiting", "web-recruit"],
        ["job-search", "web-seeker"],
      ]) {
        await p.goto("/?lang=" + lang + "#/");
        await p
          .locator('.am-role a[href="./' + guide + "-" + lang + '.html"]')
          .click();
        await expect(p.locator(".intro .actions a")).toHaveCount(1);
        await p.locator(".intro .actions a").click();
        await expect(p).toHaveURL(
          new RegExp("lang=" + lang + "#/" + route + "$"),
        );
        await expect(p.locator(".am-tabs")).toBeVisible();
      }
    },
  );
}

test("public library and stories only link to current public workspaces",async({page:p})=>{
  for(const lang of ["zh","en"]){
    for(const section of ["library","community","examples","capabilities"]){
      await p.setViewportSize({width:375,height:800});
      await p.goto("/?lang="+lang+"#/"+section);
      await expect(p.locator("main h1")).toBeVisible();
      if(section==="library"){
        await expect(p.locator(".am-library details a")).toHaveCount(17);
        await expect(p.locator('.am-library a[href="./recruiting-'+lang+'.html"]')).toBeVisible();
        await expect(p.locator('.am-library a[href="./job-search-'+lang+'.html"]')).toBeVisible();
        await p.locator(".am-library details summary").first().click();
        await expect(p.locator(".am-library details[open] a")).toBeVisible();
      }
      const urls=await p.locator('a[href]').evaluateAll(nodes=>nodes.map(x=>x.getAttribute('href')))
      for(const url of urls){
        expect(url).toBeTruthy()
        expect(url).not.toMatch(/#\/(demo|app\b|recruit\b|try\b|start\b)|\/tours\/|applytrellis|^javascript:|^#$/i)
      }
      expect(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0)
    }
  }
})

test("sponsorship preview opens the same excerpt from both languages", async ({page}) => {
  await page.goto("/support-zh.html");
  for (const lang of ["zh", "en"]) {
    const zh = lang === "zh";
    await expect(page).toHaveTitle(zh ? "支持千里策" : "Support ApplyMentor");
    const preview = page.locator("#preview img");
    await expect(preview).toBeVisible();
    await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1106);
    for (const width of [320, 390, 820, 1280]) {
      await page.setViewportSize({width, height: 800});
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await page.setViewportSize({width: 360, height: 800});
    await page.locator('a[href="#alipay"]').click();
    await expect(page.locator("#alipay img")).toBeInViewport();
    await page.locator('a[href="#exercise"]').click();
    await expect(preview).toBeInViewport();
    const [tab] = await Promise.all([
      page.waitForEvent("popup"),
      page.locator("figcaption a").click(),
    ]);
    await expect(tab).toHaveURL(/\/review-card-preview\.png$/);
    await expect(tab.locator("img")).toBeVisible();
    await tab.close();
    await page.getByRole("link", { name: zh ? "English" : "简体中文" }).click();
  }
  await expect(page).toHaveTitle("支持千里策");
});

test("cold start shows progress before the shell and during workspace download", async ({page}) => {
  await page.setViewportSize({width: 375, height: 800});
  await page.emulateMedia({reducedMotion:"reduce"});
  let shellReady!: () => void, seekerReady!: () => void;
  const shell = new Promise<void>(resolve => { shellReady = resolve; });
  const seeker = new Promise<void>(resolve => { seekerReady = resolve; });
  await page.route("**/assets/index-*.js", async route => { await shell; await route.continue(); });
  await page.route("**/assets/WebSeeker-*.js", async route => { await seeker; await route.continue(); });
  const progress = page.getByRole("progressbar");
  try {
    await page.goto("./?lang=zh#/web-seeker", {waitUntil:"commit"});
    await expect(progress).toBeInViewport();
    await expect(progress).toHaveAccessibleName(/正在加载页面/);
    await expect(progress).not.toHaveAttribute("aria-valuenow", /./);
    expect(await progress.evaluate(el => getComputedStyle(el,"::after").animationName)).toBe("none");
    await expect(page.getByRole("link",{name:"重新加载当前页面"})).toHaveAttribute("href",/retry=\d+#\/web-seeker$/, {timeout:11000});
    shellReady();
    await expect(progress).toHaveAccessibleName(/正在准备工作台/);
    seekerReady();
    await expect(page.getByLabel("职位关键词")).toBeVisible();
    await expect(progress).toHaveCount(0);
  } finally {shellReady();seekerReady();}
});

test("failed job seeker download offers a route-preserving retry", async ({page}) => {
  // Block both the preload and the dynamic import until the connection returns.
  await page.route("**/assets/WebSeeker-*.js", route => route.abort());
  await page.goto("./?lang=en#/web-seeker");
  await expect(page.getByRole("status")).toContainText("Could not load");
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  await page.unroute("**/assets/WebSeeker-*.js");
  await page.getByRole("link",{name:"Reload this page"}).click();
  await expect(page).toHaveURL(/lang=en&retry=\d+#\/web-seeker$/);
  await expect(page.getByLabel("Job title",{exact:true})).toBeVisible();
});

for (const [route, chunk] of [
  ["web-seeker", "WebSeeker"],
  ["web-recruit", "Recruiter"],
] as const) {
  test("cold start preloads only the selected workspace " + route, async ({ page }) => {
    // Hold the shell. A request made by React after it executes is too late.
    const files: string[] = [];
    page.on("request", request => {
      const path = new URL(request.url()).pathname;
      if (path.includes("/assets/")) files.push(path.split("/").pop()!);
    });
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route("**/assets/index-*.js", async request => {
      await gate;
      await request.continue();
    });
    try {
      await page.goto("./?lang=zh#/" + route, { waitUntil: "commit" });
      await expect.poll(() => files.some(file => file.startsWith(chunk + "-") && file.endsWith(".js"))).toBe(true);
      await expect(page.getByRole("progressbar")).toBeVisible();
      expect(files.some(name => name.startsWith("InstallOptions-"))).toBe(false);
    } finally {
      release();
    }
    if (route === "web-seeker") await page.getByLabel("职位关键词").fill("Credit Analyst");
    else await page.locator("#qs-role").fill("Inference engineer");
    const workspace = files.filter(name => !name.startsWith("InstallOptions-"));
    expect(workspace.filter(name => name.endsWith(".js")).map(name => name.split("-")[0]).sort()).toEqual([chunk, "index"]);
    expect(workspace.filter(name => name.endsWith(".css"))).toHaveLength(1);
    if (route === "web-recruit") {
      await page.getByRole("link", {name: "新建寻访岗位", exact: true}).first().click();
      await page.getByLabel("岗位名称").fill("Inference engineer");
      expect(files.filter(name => name.startsWith("RecruitDetails-"))).toHaveLength(1);
    } else {
      await page.locator(".am-tabs button").nth(1).click();
      await expect(page.getByRole("heading", { name: "我的职位", exact: true })).toBeVisible();
      expect(files.filter(name => name.startsWith("SeekerJobs-"))).toHaveLength(1);
    }
  });
}

test("toolkit is opt-in, bilingual and usable without external requests", async ({
  page: p,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const external: string[] = [],
    downloads: string[] = [];
  await p.route("https://**", (r) => {
    external.push(r.request().url());
    return r.abort();
  });
  p.on("request", (r) => {
    if (/Toolkit-|library.json/.test(r.url())) downloads.push(r.url());
  });
  for (const [lang, width] of [
    ["zh", 1280],
    ["en", 320],
  ] as const) {
    const zh = lang === "zh";
    await p.setViewportSize({ width, height: 720 });
    await p.goto("/?lang=" + lang + "#/");
    const toolkit = p.locator(".am-resources"),
      modal = p.locator(".am-tool-dialog[open]");
    await expect(toolkit.locator("summary")).toHaveText(
      zh ? /实战工具箱/ : /Practical toolkit/,
    );
    await expect(toolkit.locator("[data-topic]")).toHaveCount(0);
    if (zh) expect(downloads).toEqual([]);
    await toolkit.locator("summary").press("Enter");
    await expect(toolkit.locator("[data-topic]")).toHaveCount(4);
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
      width,
    );
    const seeker = toolkit.locator('select').nth(1);
    await expect(seeker).toHaveValue("other");
    await expect(seeker.locator("option")).toHaveCount(19);
    await expect(toolkit).not.toContainText(zh ? "偿债压力" : "Debt repayment");
    await seeker.selectOption("credit");
    await toolkit.locator("select").first().selectOption("ai");
    for (const topic of ["screen", "outreach", "resume", "practice"]) {
      const open = toolkit.locator('[data-topic="' + topic + '"]');
      await open.click();
      await expect(modal.locator("h2")).toBeVisible();
      if (topic === "screen") {
        await expect(modal.locator("input")).toHaveCount(5);
        await modal.locator("input").first().check();
      }
      if (topic === "practice") {
        await modal.locator("summary").click();
        await expect(modal.locator("details")).toContainText(
          zh ? "缺口 200" : "$2m",
        );
      }
      await modal.locator(".primary").click();
      await expect(modal.getByRole("status")).toHaveText(
        zh ? "已复制" : "Copied",
      );
      expect(await p.evaluate(() => navigator.clipboard.readText())).toContain(
        topic === "screen"
          ? "vLLM"
          : topic === "practice"
            ? zh
              ? "模拟案例"
              : "Fictional case"
            : "[",
      );
      expect(
        await modal.evaluate((d) => d.scrollWidth - d.clientWidth),
      ).toBeLessThanOrEqual(1);
      await p.keyboard.press("Escape");
      await expect(open).toBeFocused();
      await expect(toolkit.locator(".am-exercise")).toHaveCount(0);
    }
    await toolkit.locator('[data-topic="screen"]').click();
    await expect(modal.locator("input").first()).not.toBeChecked();
    await modal
      .getByRole("button", { name: zh ? "关闭" : "Close", exact: true })
      .click();
    await toolkit.locator('a[href="#/library"]').click();
    await expect(p.locator(".am-library details")).toHaveCount(39);
    await p.locator(".am-library-filter input").fill(zh ? "Credit Analyst" : "信用分析师");
    await p.locator('[data-topic="practice"]').click();
    await expect(modal.locator("select")).toHaveValue("credit");
    await p.keyboard.press("Escape");
    await p
      .locator(".am-library-filter input")
      .fill(zh ? "outreach" : "话术模板");
    await p.locator('[data-topic="outreach"]').click();
    await expect(modal.locator(".am-sample")).toContainText(
      zh ? "称呼" : "name",
    );
    await p.keyboard.press("Escape");
    await p.locator('.am-library a[href="#/community"]').click();
    await expect(p.locator(".starter-check")).toBeVisible();
  }
  expect(external).toEqual([]);
});

test("toolkit follows distinct search assignments and saved roles across workspace tabs", async ({
  page: p,
}) => {
  const btn = (name: string) => p.getByRole("button", { name, exact: true });
  const leaks: string[] = [];
  p.context().on("request", (req) => {
    if (req.url().includes("PRIVATE") || req.postData()?.includes("PRIVATE"))
      leaks.push(req.url());
  });
  await p.goto("/?lang=zh#/");
  await p.locator('.am-role a[href="#/web-seeker"]').click();
  await btn("粘贴职位").click();
  await p
    .getByLabel("岗位描述")
    .fill("职位：上海数据分析师\n公司：PRIVATE Bank\n负责提升转化率");
  await btn("收藏并准备").click();
  await btn("面试准备").click();
  await p.getByLabel("我的回答").fill("PRIVATE draft");
  await p.locator('[data-topic="practice"]').click();
  const modal = p.locator(".am-tool-dialog[open]");
  await expect(modal.locator(".am-sample")).toContainText("1,250");
  await modal.locator("select").selectOption("credit");
  await expect(modal.locator(".am-sample")).toContainText("现金");
  await p.keyboard.press("Escape");
  await expect(p.getByLabel("我的回答")).toHaveValue("PRIVATE draft");
  await expect(p.getByLabel("面试方向")).toHaveValue("data");
  const nextHome = async (source: typeof p) => {
    const opened = p.context().waitForEvent("page");
    await source.locator(".am-head .brand").click();
    const home = await opened;
    await home.locator(".am-resources summary").waitFor();
    return home;
  };
  const recruiter = await nextHome(p);
  await recruiter.locator(".am-resources summary").click();
  await expect(recruiter.getByLabel("求职方向")).toHaveValue("data");
  await recruiter.locator('.am-role a[href="#/web-recruit"]').click();
  await recruiter.getByRole("link", { name: "新建寻访岗位" }).click();
  await recruiter.getByLabel("岗位名称").fill("工程师 PRIVATE");
  await recruiter.getByLabel("职位描述或核心要求").fill("推理优化、模型部署");
  await recruiter.getByRole("button", { name: "创建寻访岗位" }).click();
  await recruiter.locator('[data-topic="screen"]').click();
  await expect(recruiter.locator(".am-tool-dialog[open]")).toContainText(
    "压测",
  );
  await recruiter.keyboard.press("Escape");
  const home = await nextHome(recruiter);
  await home.reload();
  await home.locator(".am-resources summary").click();
  await expect(home.getByLabel("求职方向")).toHaveValue("data");
  await expect(home.getByLabel("寻访方向")).toHaveValue("ai");
  await expect(home.locator(".am-suggestions")).not.toContainText("PRIVATE");
  await expect(home.locator('[data-topic="practice"]')).toContainText("转化率");
  await home.locator('[data-topic="outreach"]').click();
  await expect(
    home.locator(".am-tool-dialog[open]").locator(".am-sample"),
  ).toContainText("推理性能");
  await expect(home.locator(".am-tool-dialog[open]")).not.toContainText(
    "PRIVATE",
  );
  await home.keyboard.press("Escape");
  for(const [source,expected] of [[p,"data"],[recruiter,"ai"]] as const){
    const opening=p.context().waitForEvent("page");
    await source.locator(".am-experience-link").click();
    const community=await opening;
    await expect(community.locator(".am-role-experience select")).toHaveValue(expected);
    await expect(community.locator(".stories")).not.toContainText("PRIVATE");
    await community.close();
  }
  await home.locator(".am-forget").first().click();
  await home.reload();
  await home.locator(".am-resources summary").click();
  await expect(home.getByLabel("寻访方向")).toHaveValue("other");
  await expect(home.getByLabel("求职方向")).toHaveValue("data");
  await expect(p.getByLabel("我的回答")).toHaveValue("PRIVATE draft");
  await expect(recruiter.locator("h1")).toContainText("PRIVATE");
  expect(leaks).toEqual([]);
});

test("recruiter early input survives composition without sending or replaying the draft", async ({ page }) => {
  let resume!: () => void;
  const gate = new Promise<void>(resolve => { resume = resolve; });
  const requests: string[] = [];
  page.on("request", request => requests.push(request.url()));
  await page.route("**/assets/Recruiter-*.js", async route => {
    await gate;
    await route.continue();
  });
  await page.goto("./recruit.html", { waitUntil: "commit" });
  const draft = page.locator("#recruit-draft");
  const text = "上海大模型推理优化工程师\nPRIVATE-TEST";
  try {
    await draft.fill("上海大模型");
    await draft.dispatchEvent("compositionstart");
    const loaded = page.waitForResponse(/assets\/Recruiter-[\w-]+\.js$/);
    resume();
    await loaded;
    await draft.fill(text);
    await draft.evaluate((field: HTMLTextAreaElement) => field.setSelectionRange(2, 5));
    await draft.dispatchEvent("compositionend");
    const input = page.locator("#qs-role");
    await expect(input).toHaveValue(text);
    await expect(input).toBeFocused();
    expect(await input.evaluate((f: HTMLTextAreaElement) => [f.selectionStart, f.selectionEnd])).toEqual([2, 5]);
    await expect(page.locator(".qs-input button[type=submit]")).toBeEnabled();
    expect(requests.join(" ")).not.toMatch(/PRIVATE-TEST|api.github.com|api.crossref.org|ProfileCheck-|RecruitResearch-|RecruitVerification-|RecruitChannels-/);
    await page.getByRole("link", { name: "新建寻访岗位", exact: true }).first().click();
    await expect(page.getByLabel("岗位名称")).toHaveValue("");
    await page.goBack();
    await expect(input).toHaveValue("");
  } finally {
    resume();
  }
});

test("failed recruiter download keeps the typed draft available to copy", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/assets/Recruiter-*.js", async route => { await gate; await route.abort(); });
  await page.goto("./recruit-en.html", { waitUntil: "commit" });
  try {
    await page.locator("#recruit-draft").fill("PRIVATE-POSTING");
  } finally {
    release();
  }
  await expect(page.getByRole("status")).toContainText("Copy your draft");
  await expect(page.locator("#recruit-draft")).toHaveValue("PRIVATE-POSTING");
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  expect(page.url()).not.toContain("PRIVATE-POSTING");
});

test("homepage warms only the chosen workspace before a click", async ({ page }) => {
  const chunks: string[] = [];
  page.on("request", r => {
    if (/\/(Recruiter|WebSeeker)-.*\.js$/.test(r.url())) chunks.push(r.url());
  });
  await page.goto("./?lang=zh#/");
  const link = page.locator('.am-role a[href="#/web-recruit"]');
  await expect(link).toBeVisible();
  expect(chunks).toHaveLength(0);
  await link.hover();
  await expect.poll(() => chunks.length).toBe(1);
  expect(chunks[0]).toContain("/Recruiter-");
  await expect(page.locator("#qs-role")).toHaveCount(0);
  await link.click();
  await expect(page.locator("#qs-role")).toBeVisible();
  expect(chunks).toHaveLength(1);
});

test("an unavailable saved-jobs panel does not erase search input or existing notes", async ({page}) => {
  await page.goto("./jobs.html");
  await page.getByRole("button", { name: "粘贴职位" }).click();
  await page.getByLabel("岗位描述").fill("香港信用分析师\n信用风险");
  await page.getByRole("button", { name: "收藏并准备" }).click();
  await page.getByLabel("跟进记录").fill("PrivateFollowUp");
  const key = "applymentor.web.jobseeker.v1";
  const read = () => page.evaluate(k => localStorage.getItem(k), key);
  await expect.poll(read).toContain("PrivateFollowUp");
  const original = await read();
  await page.route("**/assets/SeekerJobs-*.js", route => route.abort());
  await page.reload();
  const input = page.getByLabel("职位关键词");
  await input.fill("数据分析师");
  const saved = page.locator(".am-tabs button").nth(1);
  await saved.click();
  await expect(page.getByText(/面板加载失败/)).toBeVisible();
  await page.getByRole("button", { name: "找工作", exact: true }).click();
  await expect(input).toHaveValue("数据分析师");
  expect(await read()).toEqual(original);
  await page.unroute("**/assets/SeekerJobs-*.js");
  await page.reload();
  await saved.click();
  await page.locator(".ws-saved").first().click();
  await expect(page.getByLabel("跟进记录")).toHaveValue("PrivateFollowUp");
});
