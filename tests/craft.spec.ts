import { test, expect } from "@playwright/test";
const evidence = [
  { text: "Built a Python queue", source: "Notebook", confirmed: true },
  { text: "Ran workshops", source: "Notes", confirmed: true },
  { text: "Unverified claim", source: "Inbox", confirmed: false },
];
test.beforeEach(async ({ page: p }) => {
  let state: any = {
    started: true,
    profile: {
      name: "Lee",
      email: "lee@example.invalid",
      location: "Osaka",
      resume: "Built a Python queue",
      tracks: "",
      visa: "unknown",
      confirmed: true,
    },
    evidence,
    jobs: [
      {
        id: "sample",
        company: "Acme",
        title: "Engineer",
        jd: "Python required",
        status: "Saved",
      },
    ],
  };
  await p.route("**/api/v1/state", (r) => {
    if (r.request().method() === "PUT") state = r.request().postDataJSON();
    return r.fulfill({ json: state });
  });
  await p.route("**/api/v1/inbox", (r) => r.fulfill({ json: { items: [] } }));
  await p.goto("/#/app/job/sample");
});
test("curate a résumé, keep edits and practice from the submitted sources", async ({
  page: p,
}) => {
  const click = (name: string | RegExp) =>
    p.getByRole("button", { name, exact: typeof name === "string" }).click();
  await p.getByRole("checkbox", { name: /Ran workshops/ }).uncheck();
  await click("Create résumé");
  const draft = p.getByLabel(/Editable draft/);
  const text = await draft.inputValue();
  expect(text.match(/Built a Python queue/g)).toHaveLength(1);
  expect(text).not.toMatch(/Unverified|workshops|Notebook/);
  await draft.fill(text + "\nEdited");
  await click("Cover letter");
  await click("Create résumé");
  p.once("dialog", (d) => d.dismiss());
  await click("Refresh from profile");
  await expect(draft).toHaveValue(/Edited/);
  await click(/Save version/);
  p.once("dialog", (d) => d.accept());
  await click("Record confirmed submission");
  const practice = p.locator(".craft-practice");
  await expect(practice).toContainText("Built a Python queue");
  await expect(practice).not.toContainText("Ran workshops");
  await p.getByLabel("Your answer").fill("I chose retries");
  await p.getByLabel("Follow-up answer").fill("I tested duplicates");
  await p.getByLabel(/I explained my own decision/).check();
  await expect(
    p.getByText("Saved locally", { exact: true }).first(),
  ).toBeVisible();
  await p.reload();
  await expect(p.getByLabel("Follow-up answer")).toHaveValue(
    "I tested duplicates",
  );
  await expect(p.getByLabel(/I explained my own decision/)).toBeChecked();
  await click("Save practice");
  await expect(p.getByLabel("Your answer")).toHaveValue("");
  await expect(practice).toContainText("I tested duplicates");
  await expect(
    p.getByRole("checkbox", { name: /Ran workshops/ }),
  ).not.toBeChecked();
});
test("Chinese résumé and practice protect edits when restoring or changing topics", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  const click = (name: string | RegExp) =>
    p.getByRole("button", { name, exact: typeof name === "string" }).click();
  await click("中");
  await p.getByRole("checkbox", { name: /附上完整/ }).check();
  await click("生成简历");
  const draft = p.getByLabel(/可编辑草稿/);
  await expect(draft).toHaveValue(/目标职位 · Engineer/);
  expect(
    (await draft.inputValue()).match(/Built a Python queue/g),
  ).toHaveLength(1);
  await click(/保存版本/);
  await draft.fill("手动修改的正文");
  await p.getByText(/^v1 · 简历/).click();
  p.once("dialog", (d) => d.dismiss());
  await click("载入编辑器");
  await expect(draft).toHaveValue("手动修改的正文");
  await p.getByLabel("你的回答").fill("我选择了重试队列");
  await expect(p.getByLabel("追问回答")).toBeVisible();
  p.once("dialog", (d) => d.dismiss());
  await p
    .getByRole("combobox", { name: "岗位要求", exact: true })
    .selectOption({ label: "Engineer" });
  await expect(p.getByLabel("你的回答")).toHaveValue("我选择了重试队列");
  await expect(p.locator(".craft-practice")).toContainText("区分个人行动");
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);
});

test(
  "current and legacy material backups round-trip through both validators",
  { tag: "@local" },
  async ({ page: p, request }) => {
    const { validBackup } = await import("../src/domain");
    const click = (name: string | RegExp) =>
      p.getByRole("button", { name, exact: typeof name === "string" }).click();
    await p.getByRole("checkbox", { name: /Ran workshops/ }).uncheck();
    await click("Create résumé");
    await click(/Save version/);
    await click("Cover letter");
    await click(/Save version/);
    await p.getByLabel("Your answer").fill("My decision");
    await click("Save practice");
    await click("Settings");
    const pending = p.waitForEvent("download");
    await click("Export workspace");
    const { readFile } = await import("node:fs/promises");
    const current = JSON.parse(
      await readFile(await (await pending).path(), "utf8"),
    );
    expect(current.state.jobs[0].versions).toHaveLength(2);
    expect(
      current.state.jobs[0].versions[0].requirements.length,
    ).toBeGreaterThan(0);
    expect(current.state.jobs[0].practice.previous).toContain("My decision");
    const legacy = structuredClone(current);
    const job = legacy.state.jobs[0];
    delete job.practice;
    delete job.includeOriginal;
    delete job.resumeEvidence;
    for (const version of job.versions) {
      delete version.includeOriginal;
      version.requirements = version.requirements.map(({ term, sources }) => ({
        term,
        sources,
      }));
    }
    const state = () => request.get("/api/v1/state");
    const original = await (await state()).json();
    const headers = async () => ({
      "If-Match": (await state()).headers().etag,
    });
    try {
      for (const backup of [current, legacy]) {
        expect(validBackup(backup)).toBe(true);
        const response = await request.post("/api/v1/restore", {
          headers: await headers(),
          data: backup,
        });
        expect(response.ok(), await response.text()).toBe(true);
        expect(await (await state()).json()).toEqual(backup.state);
      }
    } finally {
      expect(
        (
          await request.put("/api/v1/state", {
            headers: await headers(),
            data: original,
          })
        ).ok(),
      ).toBe(true);
    }
  },
);

test("Chinese browser gets readable samples and can keep English headings without losing edits", async ({
  page: p,
  browser,
}) => {
  const cn = await browser.newContext({
    locale: "zh-CN",
    viewport: { width: 390, height: 844 },
    baseURL: test.info().project.use.baseURL,
  });
  try {
    const page = await cn.newPage();
    await page.goto("/#/examples");
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
    await expect(
      page.getByRole("heading", { name: "中英文简历样例" }),
    ).toBeVisible();
    for (const lang of ["zh", "en"]) {
      await page.getByLabel("样例语言").selectOption(lang);
      const img = page.locator(".resume-example img");
      await img.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          img.evaluate(
            (i: HTMLImageElement, lang: string) =>
              i.complete &&
              i.naturalWidth > 800 &&
              i.src.endsWith("resume-" + lang + ".png"),
            lang,
          ),
        )
        .toBe(true);
      for (const [name, ext] of [
        ["下载 PDF", "pdf"],
        ["下载 Word", "docx"],
      ]) {
        const ready = page.waitForEvent("download");
        await page.getByRole("link", { name }).click();
        const d = await ready;
        expect(d.suggestedFilename()).toBe("resume-" + lang + "." + ext);
        expect(await d.failure()).toBeNull();
      }
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.goto("/#/demo/discover");
    await page.getByLabel("职位、公司或技能").fill("运营 -实习");
    await page.getByLabel("地点或远程").fill("Hangzhou");
    await expect(page.locator("article")).toHaveCount(2);
    await page.goto("/#/demo/job/demo0");
    await page.getByRole("button", { name: "生成简历", exact: true }).click();
    await expect(page.getByLabel(/可编辑草稿/)).toHaveValue(
      /林晓[\s\S]*240 条售后记录/,
    );
    await page.getByRole("button", { name: /保存版本/ }).click();
    await page.getByLabel("你的回答").fill("我先核对订单。");
    await expect(page.getByText(/分母是什么/)).toBeVisible();
    await page.getByLabel("追问回答").fill("我按渠道对比同款订单。");
    await page.getByRole("button", { name: "保存练习" }).click();
    await page.reload();
    await expect(page.locator(".craft-practice")).toContainText(
      "按渠道对比同款订单",
    );
    await page.getByRole("button", { name: "EN", exact: true }).click();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  } finally {
    await cn.close();
  }
  await p.goto("/#/app/job/sample");
  await p.getByRole("button", { name: "Create résumé", exact: true }).click();
  const draft = p.getByLabel(/Editable draft/);
  await draft.fill((await draft.inputValue()) + "\n保留手写内容");
  await p.getByLabel("Résumé headings").selectOption("zh");
  await p.reload();
  await expect(p.getByLabel("Résumé headings")).toHaveValue("zh");
  await expect(draft).toHaveValue(/目标职位 · Engineer[\s\S]*保留手写内容/);
  await p.getByLabel("Résumé headings").selectOption("en");
  await expect(draft).toHaveValue(/Target role · Engineer[\s\S]*保留手写内容/);
});
