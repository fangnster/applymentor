import { test, expect } from "@playwright/test";

test("local recruiter goes from a role to evidence, outreach and follow-up without tokens; applicant stays isolated", async ({
  page: p,
  request,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const calls: string[] = [];
  p.on("request", (r) => {
    if (r.url().includes("/api/")) calls.push(r.url());
  });
  const old = await request.get("/api/v1/state");
  const original = await old.json();
  await p.goto("/?lang=zh");
  await p.getByRole("link", { name: "我是猎头", exact: true }).click();
  const link = (s: string) => p.getByRole("link", { name: s, exact: true });
  const btn = (s: string) => p.getByRole("button", { name: s, exact: true });
  await link("新建寻访岗位").click();
  await p.getByLabel("岗位名称").fill("平台负责人 QA");
  await p.getByLabel("客户或代号").fill("Oriole QA");
  await p.getByLabel("这个人要解决什么问题？").fill("推理降本");
  await btn("创建寻访岗位").click();
  await link("录入联系人或依据").click();
  await p.getByText("导入联系人 CSV", { exact: true }).click();
  await p.getByLabel("选择 CSV").setInputFiles({
    name: "contacts.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      '姓名,联系方式,来源,依据,日期\n青禾 QA,邮件,虚构项目笔记,"Led inference batching, reducing cost.",2026-04-09',
    ),
  });
  await expect(p.getByText("已导入联系人：1")).toBeVisible();
  await p.getByRole("link", { name: /返回岗位.*平台负责人 QA/ }).click();
  await expect(
    p.getByText("Led inference batching, reducing cost.", { exact: true }),
  ).toBeVisible();
  await expect(p.getByText(/虚构项目笔记 · 2026-04-09/)).toBeVisible();
  await btn("加入岗位名单").click();
  await btn("根据依据起草话术").click();
  await expect(
    p.getByRole("textbox", { name: "联系话术", exact: true }),
  ).toHaveValue(/Led inference batching/);
  await p.getByLabel("本岗位联系状态").selectOption("replied");
  await p.getByLabel("下次跟进日期").fill("2027-01-09");
  await p
    .getByRole("textbox", { name: "沟通记录", exact: true })
    .fill("周五核实批处理成本");
  await btn("保存联系记录").click();
  await expect(p.getByText("已保存在本机", { exact: true })).toBeVisible();
  await p.reload();
  await expect(
    p.getByRole("textbox", { name: "沟通记录", exact: true }),
  ).toHaveValue("周五核实批处理成本");
  await link("待跟进").click();
  await p.getByRole("link", { name: /青禾 QA.*2027-01-09/ }).click();
  await expect(p.getByLabel("本岗位联系状态")).toHaveValue("replied");
  await expect(p.getByLabel(/候选人同意/)).toHaveValue("");
  await p.getByLabel("本岗位联系状态").selectOption("presented");
  await btn("保存联系记录").click();
  await expect(p.getByLabel("本人确认披露日期")).toBeFocused();
  await p.getByLabel("本人确认披露日期").fill("2026-12-12");
  await p.getByLabel(/候选人同意/).fill("Oriole QA · 平台负责人 · 匿名摘要 v1");
  await btn("保存联系记录").click();
  await expect(p.getByText("已保存在本机", { exact: true })).toBeVisible();
  await p.reload();
  await expect(p.getByLabel("本岗位联系状态")).toHaveValue("presented");
  await link("切换到求职工作台").click();
  await expect(btn("职位")).toBeVisible();
  await btn("职位").click();
  await expect(p.getByText("青禾 QA")).toHaveCount(0);
  await link("切换到猎头工作台 →").click();
  await expect(p.getByLabel("本岗位联系状态")).toHaveValue("presented");
  const after = await request.get("/api/v1/state");
  expect(await after.json()).toEqual(original);
  expect(after.headers().etag).toBe(old.headers().etag);
  expect(
    calls.some((u) => u.includes("/ai/") || u.includes("/connections/")),
  ).toBe(false);
  expect(errors).toEqual([]);
});

test("fictional recruiter demo stays in tab, bilingual, mobile and isolated from local data", async ({
  page: p,
}) => {
  const api: string[] = [];
  p.on("request", (r) => {
    if (r.url().includes("/api/")) api.push(r.url());
  });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("/?lang=en#/demo-recruit");
  await p.getByRole("link", { name: /Inference platform engineer/ }).click();
  await p.getByRole("button", { name: "Add to shortlist" }).click();
  await p.getByRole("button", { name: "Draft from evidence" }).click();
  await p.getByRole("button", { name: "Save outreach" }).click();
  await p.reload();
  await expect(p.getByLabel("Message draft")).toHaveValue(/Casey Lin/);
  await p.getByRole("button", { name: "中文" }).click();
  await expect(p.getByLabel("联系话术")).toHaveValue(/Casey Lin/);
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);
  expect(api).toEqual([]);
});

test("the online entry offers both demos and recruiter feedback links use fixed GitHub destinations", async ({
  page: p,
}) => {
  for (const lang of ["en", "zh"]) {
    const zh = lang === "zh";
    await p.goto("/?lang=" + lang);
    await p
      .getByRole("link", {
        name: zh ? "在线体验" : "Try live demo",
        exact: true,
      })
      .click();
    await expect(
      p.getByRole("link", {
        name: zh ? "找工作" : "Look for work",
        exact: true,
      }),
    ).toBeVisible();
    await p
      .getByRole("link", { name: zh ? "为岗位找人" : "Find people for a role" })
      .click();
    await expect(p).toHaveURL(/#\/demo-recruit\/role\/inference$/);
    await p.setViewportSize({ width: 1280, height: 900 });
    const support = p.locator(".rail .rail-support");
    await expect(support).toBeVisible();
    const seeker = await p.context().newPage();
    await seeker.setViewportSize({ width: 1280, height: 900 });
    await seeker.goto("/?lang=" + lang + "#/demo");
    const seekerSupport = seeker.locator(".rail .rail-support");
    await expect(seekerSupport).toBeVisible();
    expect(await support.boundingBox()).toEqual(
      await seekerSupport.boundingBox(),
    );

    for (const [label, url] of [
      [zh ? "加星" : "Star", ""],
      [zh ? "点赞" : "Like", "/discussions/1#discussion-11494747"],
      [zh ? "留言" : "Comment", "/discussions/1#issue-comment-box"],
    ]) {
      await expect(
        support.getByRole("link", { name: label, exact: true }),
      ).toHaveAttribute(
        "href",
        "https://github.com/fangnster/applymentor" + url,
      );
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await expect(support).toBeHidden();
    await expect(p.locator(".bar .mobile-support")).toBeVisible();
    await seeker.setViewportSize({ width: 390, height: 844 });
    await expect(seeker.locator(".bar .mobile-support")).toBeVisible();
    expect(await p.locator(".bar .mobile-support").boundingBox()).toEqual(
      await seeker.locator(".bar .mobile-support").boundingBox(),
    );
    await seeker.close();

    await p
      .getByRole("button", {
        name: zh ? "在 GitHub 支持千里策" : "Support on GitHub",
      })
      .click();
    await expect(p.getByRole("dialog")).toBeVisible();
  }
});

test("launcher offers both paths on a fresh install and resumes a prior applicant", async ({
  page: p,
}) => {
  let legacy = false;
  await p.route("**/api/v1/workspaces", (route) =>
    route.fulfill({ json: { hasApplicant: legacy } }),
  );
  await p.goto("/?lang=zh#/start");
  await expect(
    p.getByRole("link", { name: "找工作", exact: true }),
  ).toBeVisible();
  await p.getByRole("link", { name: "为岗位找人" }).click();
  await expect(p.getByRole("heading", { name: "寻访岗位" })).toBeVisible();
  await p.goto("/?lang=zh#/start");
  await expect(p.getByRole("heading", { name: "寻访岗位" })).toBeVisible();
  await p.evaluate(() => localStorage.removeItem("applymentor.mode"));
  legacy = true;
  await p.goto("/?lang=zh#/start");
  await expect(p).toHaveURL(/#\/app$/);
});

test("a contact's follow-up belongs to a single role; manual evidence is searchable", async ({
  page: p,
}) => {
  await p.goto("/?lang=en#/demo-recruit/contacts");
  await p.getByText("Add contact", { exact: true }).click();
  await p.getByLabel("Contact name").fill("Morgan QA");
  await p.getByLabel("Contact details").fill("Previous email");
  await p.getByLabel("Source or public link").first().fill("Project notes");
  await p
    .getByLabel("Original evidence excerpt")
    .first()
    .fill("Built an inference runtime");
  await p.getByRole("button", { name: "Save contact", exact: true }).click();
  await p
    .getByRole("link", { name: "Search assignments", exact: true })
    .click();
  await p.getByRole("link", { name: /Inference platform engineer/ }).click();
  await p
    .getByRole("article")
    .filter({ hasText: "Morgan QA" })
    .getByRole("button", { name: "Add to shortlist" })
    .click();
  await p.getByLabel("Stage for this role").selectOption("replied");
  await p.getByLabel(/Agreed recipient/).fill("Summary for Orbit Grove only");
  await p.getByRole("button", { name: "Save outreach" }).click();
  await p
    .getByRole("link", { name: "Search assignments", exact: true })
    .click();
  await p.getByRole("link", { name: "New search assignment" }).click();
  await p.getByLabel("Role title").fill("Research");
  await p.getByLabel("Client or alias").fill("Elsewhere");
  await p.getByLabel(/What problem/).fill("runtime");
  await p.getByRole("button", { name: "Create search" }).click();
  await p.getByRole("button", { name: "Add to shortlist" }).click();
  await expect(p.getByLabel("Stage for this role")).toHaveValue("shortlist");
  await expect(p.getByLabel(/Agreed recipient/)).toHaveValue("");
});

test("external search previews a public profile, saves only on selection and hands off an editable draft", async ({
  page: p,
}) => {
  const requests: string[] = [];
  await p.route("**/api/v1/recruit-tools/search", (route) => {
    requests.push(route.request().postDataJSON().query);
    return route.fulfill({
      json: [
        {
          name: "External QA",
          channel: "external@example.org",
          source: "https://example.org/candidate/123",
          excerpt: "Built a Python inference platform.",
          date: "2026-11-01",
        },
      ],
    });
  });
  await p.goto("/?lang=zh#/recruit/sourcing");
  await p.getByLabel("发送给该渠道的关键词").fill("inference");
  await p.getByRole("button", { name: "搜索此渠道" }).click();
  await expect(p.getByRole("heading", { name: "External QA" })).toBeVisible();
  expect(requests).toEqual(["inference"]);
  await p.getByRole("button", { name: "保存这位联系人" }).click();
  await expect(p.getByRole("button", { name: "已保存联系人" })).toBeDisabled();
  await p.getByRole("link", { name: "联系人", exact: true }).click();
  await p.getByText("External QA", { exact: true }).click();
  await expect(
    p.getByText("Built a Python inference platform.", { exact: true }),
  ).toBeVisible();
  await p.getByRole("link", { name: "渠道连接", exact: true }).click();
  await expect(p.getByText(/WhatsApp Business · 待配置/)).toBeVisible();
});

test("fictional external search is local and source evidence survives reload", async ({
  page: p,
}) => {
  const requests: string[] = [];
  p.on("request", (r) => {
    if (r.url().includes("/api/")) requests.push(r.url());
  });
  await p.goto("/?lang=en#/demo-recruit/role/inference");
  await p.getByRole("button", { name: "Search this source" }).click();
  await p.getByRole("button", { name: "Open in role shortlist" }).click();
  await p.reload();
  await expect(p.getByRole("heading", { name: "River Chen" })).toBeVisible();
  expect(requests).toEqual([]);
});

test("recruiter AI reviews a redacted prompt and uses the selected draft for channel handoff", async ({
  page: p,
}) => {
  const calls: any[] = [];
  const state = {
    roles: [{ id: "qa", title: "Platform", task: "Inference", client: "QA" }],
    contacts: [
      {
        id: "test",
        name: "River",
        channel: "river@example.org",
        evidence: [
          {
            source: "Supplied notes",
            date: null,
            excerpt: "Inference work. Email river@example.org",
          },
        ],
      },
    ],
    leads: [
      {
        role: "qa",
        contact: "test",
        stage: "shortlist",
        draft: "Original draft",
        next: null,
        note: "",
        disclosure: "",
      },
    ],
  };
  await p.route("**/api/v1/recruiting", (route) =>
    route.fulfill({ headers: { ETag: '"qa"' }, json: state }),
  );
  await p.route("**/api/v1/providers", (route) =>
    route.fulfill({
      json: {
        default: "test",
        providers: [
          {
            id: "test",
            base: "https://example.org",
            model: "test-model",
            revision: "rev",
          },
        ],
      },
    }),
  );
  await p.route("**/api/v1/ask", (route) => {
    calls.push(route.request().postDataJSON());
    return route.fulfill({
      json: { text: "May we discuss your inference project?" },
    });
  });
  await p.goto("/?lang=en#/recruit/lead/qa/test");
  await p.getByRole("button", { name: "AI outreach draft" }).click();
  await expect(p.getByRole("dialog")).toBeVisible();
  await expect(p.getByLabel("Outgoing text")).not.toHaveValue(
    /river@example.org/,
  );
  expect(calls).toHaveLength(0);
  await p.getByRole("button", { name: "Send to model" }).click();
  await expect(
    p.getByRole("textbox", { name: "Message draft", exact: true }),
  ).toHaveValue("Original draft");
  await p.getByRole("button", { name: "Use suggestion as draft" }).click();
  await expect(
    p.getByRole("textbox", { name: "Message draft", exact: true }),
  ).toHaveValue("May we discuss your inference project?");
  await p
    .getByLabel("WhatsApp number with country code")
    .fill("+1 202 555 0100");
  await expect(
    p.getByRole("link", { name: "Open WhatsApp chat" }),
  ).toHaveAttribute("href", /^https:\/\/wa.me\/12025550100\?text=May/);
  await expect(p.getByRole("link", { name: "Open WeChat" })).toHaveAttribute(
    "href",
    "weixin://",
  );
  await expect(p.getByRole("link", { name: "Compose email" })).toHaveAttribute(
    "href",
    /^mailto:river%40example.org/,
  );
  await p.getByRole("button", { name: "AI first-call questions" }).click();
  await p.getByRole("button", { name: "Send to model" }).click();
  await p.getByRole("button", { name: "Add to private notes" }).click();
  await expect(p.getByLabel("Conversation notes")).toHaveValue(
    "May we discuss your inference project?",
  );
  expect(calls[1].category).toBe("recruiter-call-prep");
  expect(calls[0].category).toBe("recruiter-outreach");
});

test("paper co-authors have distinct leads, source attribution, saved review and no send", async ({
  page: p,
}) => {
  await p.route("**/api/v1/recruit-tools/artifacts", (route) =>
    route.fulfill({
      json: [
        {
          source: "https://arxiv.org/abs/1234.12345",
          title: "GPU runtime attribution test",
          date: "2026-02-01",
          excerpt: "Distributed inference.",
          authors: ["Aster QA", "Birch QA"],
        },
      ],
    }),
  );
  await p.goto("/?lang=zh#/recruit/new");
  await p.getByLabel("岗位名称").fill("GPU 署名核对");
  await p.getByLabel("客户或代号").fill("公开岗位");
  await p.getByLabel("这个人要解决什么问题").fill("GPU runtime");
  await p.getByRole("button", { name: "创建寻访岗位" }).click();
  await p.waitForURL("**/role/**");
  const role = p.url();
  for (const name of ["Aster QA", "Birch QA"]) {
    await p.goto(role);
    await p.getByLabel("公开检索词").fill("runtime");
    await p.getByRole("button", { name: "检索真实成果" }).click();
    await p.getByRole("button", { name: "查看署名和依据" }).click();
    await p.getByLabel("成果署名").selectOption(name);
    await p.getByLabel("顾问核对与待问问题").fill(name + "：个人实现待核实");
    await p.getByRole("button", { name: "确认人选并加入本岗位" }).click();
    await p.getByRole("button", { name: "生成话术和复核安排" }).click();
    await expect(p.getByLabel("联系话术", { exact: true })).toHaveValue(
      /GPU runtime attribution test/,
    );
    await p.getByRole("button", { name: "保存联系记录" }).click();
    await expect(p.getByText("已保存在本机", { exact: true })).toBeVisible();
    await p.reload();
    await expect(p.getByLabel("本岗位联系状态")).toHaveValue("shortlist");
    await expect(p.locator("blockquote").first()).toContainText(
      "顾问核对：" + name + "：个人实现待核实",
    );
    await expect(p.getByLabel("下次跟进日期")).not.toHaveValue("");
  }
  await p.goto(role);
  for (const name of ["Aster QA", "Birch QA"])
    await expect(
      p.getByRole("link", { name: new RegExp(name + " 待联系") }),
    ).toBeVisible();
});

for (const lang of ["en", "zh"]) {
  test(
    "landing to evidence, outreach and a saved follow-up in " + lang,
    async ({ page }) => {
      const zh = lang === "zh",
        t = (en: string, cn: string) => (zh ? cn : en);
      await page.setViewportSize(
        zh ? { width: 390, height: 844 } : { width: 1280, height: 900 },
      );
      const requests: string[] = [];
      page.on("request", (r) => {
        if (new URL(r.url()).pathname.includes("/api/") || r.method() !== "GET")
          requests.push(r.url());
      });
      const params = new URLSearchParams({ lang });
      if (process.env.GITHUB_SHA) params.set("rev", process.env.GITHUB_SHA);
      await page.goto("./?" + params);
      const img = page.locator('.recruit-hero img[src^="./recruiter-"]');
      const resume = page.locator(
        '.recruit-hero img[src^="./examples/resume-"]',
      );
      await expect(resume).toHaveAttribute(
        "src",
        "./examples/resume-" + lang + ".png",
      );
      await expect
        .poll(() => resume.evaluate((i: HTMLImageElement) => i.naturalWidth))
        .toBeGreaterThan(0);
      const seeker = page
        .locator(".role-intro .btn")
        .filter({
          hasText: t("Try the job seeker workspace", "试用求职工作台"),
        });
      await expect(seeker).toBeInViewport();
      await seeker.click();
      await expect(page).toHaveURL(/#\/demo\/discover$/);
      await expect(page.locator("h1")).toHaveText(
        t("Explore sample jobs", "体验职位搜索"),
      );
      await page.goto("./?" + params);
      await expect(img).toHaveAttribute("src", "./recruiter-" + lang + ".png");
      await expect
        .poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth))
        .toBeGreaterThan(0);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page
        .getByRole("link", {
          name: t("Try the recruiter workspace", "试用猎头工作台"),
        })
        .click();
      await expect(page).toHaveURL(/#\/demo-recruit\/role\/inference$/);
      if (zh) await page.getByLabel("寻访方式").selectOption("pr");
      const button = (en: string, cn: string) =>
        page.getByRole("button", { name: t(en, cn), exact: true });
      await button("Explore sample paper", "查看示例代码贡献").click();
      await button("Review attribution", "查看署名和依据").click();
      const person = t("Morgan He", "何晏");
      await page
        .getByLabel(t("Attributed author", "成果署名"))
        .selectOption({ label: person });
      const question = t(
        "Who designed the benchmark?",
        "真实流量下的延迟如何？",
      );
      await page
        .getByLabel(
          t("Recruiter assessment and open questions", "顾问核对与待问问题"),
        )
        .fill(question);
      await button(
        "Confirm person and add to role",
        "确认人选并加入本岗位",
      ).click();
      await expect(
        page.getByRole("heading", { name: person, exact: true }),
      ).toBeVisible();
      await expect(page.locator("blockquote").first()).toContainText(question);
      await button(
        "Prepare draft and review plan",
        "生成话术和复核安排",
      ).click();
      await expect(
        page.getByLabel(t("Message draft", "联系话术"), { exact: true }),
      ).toHaveValue(new RegExp(person));
      const draft = page.getByLabel(t("Message draft", "联系话术"), {
        exact: true,
      });
      const edited = (await draft.inputValue()) + " " + question;
      await draft.fill(edited);
      await page
        .getByLabel(t("Next follow-up", "下次跟进日期"))
        .fill("2027-02-01");
      await button("Save outreach", "保存联系记录").click();
      if (zh) await button("Menu", "菜单").click();
      await page
        .getByRole("link", { name: t("Follow-ups", "待跟进"), exact: true })
        .click();
      await expect(
        page.getByRole("link", { name: new RegExp(person + ".*2027-02-01") }),
      ).toBeVisible();
      await page.reload();
      await expect(
        page.getByRole("link", { name: new RegExp(person + ".*2027-02-01") }),
      ).toBeVisible();
      await page
        .getByRole("link", { name: new RegExp(person + ".*2027-02-01") })
        .click();
      await expect(draft).toHaveValue(edited);
      await expect(
        page.getByLabel(t("Stage for this role", "本岗位联系状态")),
      ).toHaveValue("shortlist");
      expect(requests).toEqual([]);
    },
  );
}

test("a recruiter can keep verified PR evidence when the public profile is rate-limited", async ({
  page: p,
}) => {
  await p.route("**/recruit-tools/artifacts", (r) =>
    r.fulfill({
      json: [
        {
          title: "Tune attention tiles",
          authors: ["river-qa"],
          source: "https://github.com/example/runtime/pull/21",
          excerpt: "MI300X at TP4.",
          date: "2026-01-01",
        },
      ],
    }),
  );
  await p.route("**/recruit-tools/github-profile/*", (r) =>
    r.fulfill({ status: 429, json: { detail: "GitHub API rate limit" } }),
  );
  await p.goto("/?lang=en#/recruit/new");
  await p.getByLabel("Role title").fill("GPU systems QA");
  await p.getByLabel("Client or alias").fill("Example");
  await p
    .getByLabel("What problem should this hire solve?")
    .fill("GPU performance");
  await p.getByRole("button", { name: "Create search", exact: true }).click();
  await p.getByLabel("Discovery method").selectOption("pr");
  await p.getByLabel("GitHub repository").fill("example/runtime");
  await p.getByRole("button", { name: "Find contributions" }).click();
  await p.getByRole("button", { name: "Review attribution" }).click();
  await p
    .getByRole("button", { name: "Read author’s public GitHub profile" })
    .click();
  await expect(p.getByRole("alert")).toContainText("rate limit");
  await expect(
    p.getByRole("link", { name: "Open PR author’s GitHub profile" }),
  ).toHaveAttribute("href", "https://github.com/river-qa");
  await p.getByLabel("Display name verified").fill("River QA");
  await p
    .getByLabel("Recruiter assessment")
    .fill("Confirm production baseline.");
  await p
    .getByRole("button", { name: "Confirm person and add to role" })
    .click();
  await expect(p.getByRole("heading", { name: "River QA" })).toBeVisible();
  const evidence = p.locator("blockquote").first();
  for (const fragment of [
    "PR author · river-qa",
    "MI300X at TP4.",
    "Recruiter note: Confirm production baseline.",
  ])
    await expect(evidence).toContainText(fragment);
});

test("shared demo keeps its language and never shares the current record", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (value: string) => {
          sessionStorage.setItem("copied", value);
        },
      },
    });
  });
  for (const lang of ["zh", "en", "zh"]) {
    await p.goto("./recruit-" + lang + ".html?lang=bad#/demo-recruit/contacts");
    await expect(p).toHaveURL(
      new RegExp("/\\?lang=" + lang + "#/demo-recruit/role/inference$"),
    );
    await expect(p.locator("html")).toHaveAttribute(
      "lang",
      lang === "zh" ? "zh-CN" : "en",
    );
    await expect(
      p
        .getByRole("heading", {
          name:
            lang === "zh" ? "推理平台工程师" : "Inference platform engineer",
        })
        .first(),
    ).toBeVisible();
    await p.locator(".rec-share button").click();
    await expect
      .poll(() => p.evaluate(() => sessionStorage.getItem("copied")))
      .toBe(
        "https://fangnster.github.io/applymentor/recruit-" + lang + ".html",
      );
    p.once("dialog", (d) => d.accept());
    await p
      .getByRole("button", { name: lang === "zh" ? "重置演示" : "Reset demo" })
      .click();
    await expect(p).toHaveURL(/#\/demo-recruit$/);
  }
});

test("retry after a missing bundle restores the selected recruiter role", async ({
  page: p,
}) => {
  await p.route("**/assets/index-*.js", (r) => r.abort(), { times: 1 });
  await p.goto("./?lang=zh#/demo-recruit/role/inference");
  await p
    .getByRole("link", { name: "重新加载当前页面" })
    .click({ timeout: 12000 });
  await expect(p).toHaveURL(
    /lang=zh&retry=\d+#\/demo-recruit\/role\/inference$/,
  );
  await expect(
    p.getByRole("heading", { name: "推理平台工程师" }).first(),
  ).toBeVisible();
});
