import { readFile } from "node:fs/promises";
import { test, expect, type Page } from "@playwright/test";

const web = "./?lang=zh#/web-recruit";
const link = (p: Page, name: string) =>
  p.getByRole("link", { name, exact: true });
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const canary = "PrivateBrief-227";
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }, info) => {
  const messages: string[] = [];
  errors.set(page, messages);
  page.on("pageerror", (e) => messages.push(e.message));
  page.on("console", (m) => {
    // Request-interception tests explicitly disable workers. Keep all app warnings.
    if (info.project.use.serviceWorkers === "block" &&
        m.type() === "warning" &&
        m.text() === "Service Worker registration blocked by Playwright") return;
    if (["warning", "error"].includes(m.type())) messages.push(m.text());
  });
});
test.afterEach(async ({ page }) => {
  if (!page.isClosed())
    await expect(page.locator("vite-error-overlay")).toHaveCount(0);
  expect(errors.get(page)).toEqual([]);
});

async function role(p: Page) {
  await link(p, "新建项目").click();
  await p.getByLabel("岗位名称").fill("推理优化工程师");
  await p
    .getByLabel("职位描述或核心要求")
    .fill("优化 vLLM ROCm 批处理，降低延迟。" + canary);
  await p.getByLabel("客户代号").fill("云杉 QA");
  await button(p, "创建项目").click();
  await expect(
    p.getByRole("heading", { name: "推理优化工程师" }),
  ).toBeVisible();
  await expect(p.getByLabel("公开检索词")).toHaveValue("");
}
async function capture(p: Page, id: string) {
  await expect(p.locator("main")).toBeVisible();
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  const dest = process.env.APPLYMENTOR_SCREEN_DIR;
  if (dest)
    await p.screenshot({ path: dest + "/" + id + ".png", fullPage: false });
}

if (process.env.APPLYMENTOR_PUBLIC_DEMO?.startsWith("https://fangnster.github.io/applymentor/")) {
  test("web recruiter first visit checks only the public destination before choosing a site", async ({ page }) => {
    const probe = page.waitForRequest("https://applymentor-web.pages.dev/published-commit.txt");
    await page.goto("./recruiting-zh.html?utm_source=github");
    const request = await probe;
    expect(request.method()).toBe("GET");
    expect(request.postData()).toBeNull();
    const headers = await request.allHeaders();
    expect(headers.cookie).toBeUndefined();
    expect(headers.referer).toBeUndefined();
    await expect(page.locator("a.try")).toHaveAttribute(
      "href", "https://applymentor-web.pages.dev/recruit?utm_source=github");
    await expect(page.locator("a.alternate")).toHaveJSProperty(
      "href", "https://fangnster.github.io/applymentor/?lang=zh&utm_source=github#/web-recruit");
  });
}

test("web recruiter real role saves locally, validates backup, restores and clears", async ({
  page: p,
  context,
}) => {
  // The data-saver path never races the peer or probes another origin.
  // Test it in both tabs with the full zero-outbound assertion. The normal
  // cross-site path and private drafts are exercised in startup.spec.ts.
  if (process.env.APPLYMENTOR_PUBLIC_DEMO) {
    await context.addInitScript(() =>
      Object.defineProperty(navigator, "connection", { value: { saveData: true } }),
    );
  }
  const outbound: string[] = [];
  await context.route("**/*", async (r) => {
    const req = r.request(),
      u = new URL(req.url());
    if (
      u.pathname.includes("/api/") ||
      u.origin !==
        new URL(p.url() === "about:blank" ? req.url() : p.url()).origin ||
      req.method() !== "GET" ||
      req.url().includes(canary)
    ) {
      outbound.push(req.method() + " " + u.pathname);
      return r.abort();
    }
    return r.continue();
  });
  await p.setViewportSize({ width: 1366, height: 860 });
  await p.goto("./?lang=zh");
  await p
    .locator('.am-role a[href="#/web-recruit"]')
    .first()
    .click();
  await expect(p).toHaveURL(/#\/web-recruit$/);
  await expect(p).toHaveTitle(/千里策/);
  await capture(p, "web-home");
  await role(p);
  await capture(p, "web-role");
  await p.getByText("凭已有依据直接加入名单").click();
  await p.getByLabel("姓名或代号").fill("阿禾 QA");
  await p.getByLabel("来源或公开链接").fill("公开演讲");
  await p.getByLabel("经历原文摘录").fill("用 vLLM 改进 ROCm 推理延迟");
  await button(p, "保存并准备联系").click();
  await button(p, "生成话术和复核安排").click();
  await expect(p.getByLabel("联系话术")).toHaveValue(/阿禾 QA.*vLLM/);
  await p.getByLabel("下次跟进日期").fill("2027-01-20");
  await p.getByLabel("本岗位联系状态").selectOption("presented");
  await button(p, "保存联系记录").click();
  await expect(p.getByLabel("本人确认披露日期")).toBeFocused();
  await p.getByLabel("本岗位联系状态").selectOption("replied");
  await button(p, "保存联系记录").click();
  await expect(p.getByText("已保存到此浏览器", { exact: true })).toBeVisible();
  await p.getByRole("link", { name: /查看已安排的跟进/ }).click();
  await expect(p.getByText(/2027-01-20/)).toBeVisible();
  await p.goto("./?lang=zh#/demo-recruit");
  await expect(p.getByText(/云杉 QA/)).toHaveCount(0);
  await p.close();
  const a = await context.newPage();
  await a.goto(web);
  await expect(link(a, "继续找人 · 推理优化工程师 · 云杉 QA")).toHaveAttribute("href", /\/find$/);
  await link(a, "推理优化工程师 · 云杉 QA").click();
  await a.getByRole("link", { name: /阿禾 QA/ }).click();
  await expect(a.getByLabel("本岗位联系状态")).toHaveValue("replied");
  await expect(a.getByLabel("下次跟进日期")).toHaveValue("2027-01-20");
  await link(a, "设置").click();
  const downloaded = a.waitForEvent("download");
  await button(a, "导出猎头资料").click();
  const file = await (await downloaded).path();
  await a.getByLabel("恢复猎头备份").setInputFiles({
    name: "broken.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        workspace: "recruiting",
        version: 1,
        state: { roles: [], contacts: [], leads: [{ role: "ghost" }] },
      }),
    ),
  });
  await expect(a.getByRole("alert")).toContainText("无效");
  await expect(a.getByText(/联系人 · 1/)).toBeVisible();
  a.on("dialog", (d) => d.accept());
  await button(a, "删除网页版本地资料").click();
  await expect(a.getByText(/云杉 QA/)).toHaveCount(0);
  await link(a, "设置").click();
  await a.getByLabel("恢复猎头备份").setInputFiles(file!);
  await expect(a.getByText(/联系人 · 1/)).toBeVisible();
  await a.reload();
  await link(a, "待跟进").click();
  await expect(a.getByText(/2027-01-20/)).toBeVisible();
  expect(outbound).toEqual([]);
});
test("web recruiter sends only approved terms and prevents stale writes", async ({
  page: p,
  context,
}) => {
  const queries: string[] = [];
  await p.route("https://api.github.com/**", async (r) => {
    const req = r.request();
    expect(req.headers().referer).toBeUndefined();
    queries.push(new URL(req.url()).searchParams.get("q")!);
    await r.fulfill({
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
  });
  await p.goto(web);
  await role(p);
  await p.getByLabel("寻访方式").selectOption("pr");
  await button(p, "ROCm").click();
  await p.getByLabel(/GitHub 仓库/).fill("example/qa");
  expect(queries).toEqual([]);
  await button(p, "检索真实成果").click();
  await button(p, "查看署名和依据").click();
  expect(queries).toEqual([
    "is:pr is:merged archived:false repo:example/qa ROCm",
  ]);
  await button(p, "确认人选并加入本岗位").click();
  await expect(p.getByRole("heading", { name: "example-qa" })).toBeVisible();
  const other = await context.newPage();
  await other.goto(p.url());
  await other.getByLabel("沟通记录").fill("old tab");
  await p.getByLabel("沟通记录").fill("new tab");
  await button(p, "保存联系记录").click();
  await expect(p.getByText("已保存到此浏览器", { exact: true })).toBeVisible();
  await button(other, "保存联系记录").click();
  await expect(other.getByRole("alert")).toContainText("其他标签页");
  await other.reload();
  await expect(other.getByLabel("沟通记录")).toHaveValue("new tab");
});
test("web recruiter phone layout and English publication attribution", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("./?lang=en#/web-recruit");
  await expect(p).toHaveTitle(/ApplyMentor/);
  await capture(p, "web-mobile");
  await link(p, "New project").click();
  await p.getByLabel("Role title").fill("Inference engineer");
  await p.getByLabel("Job description").fill("ML inference ROCm");
  await button(p, "Create project").click();
  await p.route("https://api.crossref.org/**", async (r) => {
    expect(new URL(r.request().url()).searchParams.get("query.title")).toEqual(
      "inference",
    );
    await r.fulfill({
      json: {
        message: {
          items: [
            {
              title: ["Reducing latency"],
              DOI: "10.1234/test",
              author: [
                { given: "Kai", family: "QA" },
                { given: "Sam", family: "QA" },
              ],
            },
          ],
        },
      },
    });
  });
  await p.locator('[data-topic="screen"]').click();
  await expect(p.locator(".am-exercise")).toContainText("vLLM");
  await expect(p.locator(".am-exercise")).toContainText("benchmark");
  await p.keyboard.press("Escape");
  await p.getByLabel("Discovery method").selectOption("paper");
  await button(p, "inference").click();
  await button(p, "Find contributions").click();
  await button(p, "Review attribution").click();
  await p.getByLabel("Attributed author").selectOption({ label: "Sam QA" });
  await p.locator('[data-topic="verify"]').click();
  await expect(p.locator(".am-exercise")).toContainText("DOI");
  await p.keyboard.press("Escape");
  await expect(p.getByLabel("Attributed author").locator("option:checked")).toHaveText("Sam QA");
  await button(p, "Confirm person and add to role").click();
  await button(p, "Prepare draft and review plan").click();
  await expect(p.getByLabel("Message draft")).toHaveValue(
    /Sam QA.*co-authored paper/,
  );
  const before = await p.getByLabel("Message draft").inputValue();
  await p.locator('[data-topic="outreach"]').click();
  await expect(p.locator(".am-sample")).toContainText("[name]");
  await p.keyboard.press("Escape");
  await expect(p.getByLabel("Message draft")).toHaveValue(before);
  await capture(p, "web-mobile-review");
  await button(p, "Save outreach").click();
  await expect(p.getByRole("link", { name: /View scheduled/ })).toBeVisible();
});

if (process.env.APPLYMENTOR_LIVE_SOURCES) {
  for (const kind of ["pr", "paper"]) {
    test("web recruiter public search " + kind, async ({ page: p }) => {
      await p.goto(web);
      await role(p);
      await p.getByLabel("寻访方式").selectOption(kind);
      const route =
        kind === "paper"
          ? "https://api.crossref.org/works?"
          : "https://api.github.com/search/issues?";
      if (kind === "pr")
        await p.getByLabel(/GitHub 仓库/).fill("vllm-project/vllm");
      await p
        .getByLabel("公开检索词")
        .fill(kind === "pr" ? "ROCm" : "LLM inference");
      const response = p.waitForResponse((r) => r.url().startsWith(route), {
        timeout: 19000,
      });
      await button(p, "检索真实成果").click();
      const resp = await response;
      expect(resp.status()).toBe(200);
      expect(resp.url()).not.toContain(canary);
      const count = p.getByRole("button", { name: "查看署名和依据" });
      await expect(count.first()).toBeVisible();
      console.log(kind, "verified public results", await count.count());
      await count.first().click();
      await expect(p.getByRole("link", { name: /核对原始来源/ })).toBeVisible();
      // No public person, contact or work is saved into a shortlist.
    });
  }
}

test("web recruiter handles unavailable storage without accepting data", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", {
      get() {
        throw new Error("Unavailable");
      },
    });
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("Blocked");
      },
    });
  });
  await p.goto(web);
  await expect(p.getByRole("alert")).toContainText("无法打开浏览器存储");
  await expect(link(p, "新建项目")).toHaveCount(0);
});
test("web recruiter can correct and forget a role without affecting contacts", async ({
  page: p,
}) => {
  await p.goto(web);
  await role(p);
  await button(p, "岗位要求").click();
  await p.getByLabel("岗位名称").fill("GPU QA");
  await button(p, "保存委托条件").click();
  await expect(p.getByRole("heading", { name: "GPU QA" })).toBeVisible();
  await button(p, "已有联系人").click();
  await link(p, "录入联系人或依据").click();
  await p.getByLabel("联系人姓名").fill("Example QA");
  await button(p, "保存联系人").click();
  await p.getByRole("link", { name: /返回岗位/ }).click();
  await button(p, "岗位要求").click();
  p.once("dialog", (d) => d.accept());
  await button(p, "删除岗位").click();
  await expect(link(p, "新建项目")).toBeVisible();
  await link(p, "人才库").click();
  await p.getByText("Example QA").click();
  p.once("dialog", (d) => d.accept());
  await button(p, "删除联系人").click();
  await expect(p.getByText("Example QA")).toHaveCount(0);
});

test("web recruiter separates maintenance from code and checks source identity", async ({
  page: p,
}) => {
  await p.goto(web);
  await link(p, "新建项目").click();
  await p.getByLabel("岗位名称").fill("AI Infra");
  await p
    .getByLabel("职位描述或核心要求")
    .fill(
      "推理优化 KV-Cache、PD 分离、路由、TTFT、Kubernetes、vLLM、CUDA、负载均衡",
    );
  await button(p, "创建项目").click();
  for (const term of [
    "KV cache",
    "disaggregated prefill",
    "routing",
    "TTFT",
    "Kubernetes",
  ])
    await expect(button(p, term)).toBeVisible();
  await p.getByLabel("寻访方式").selectOption("pr");
  let count = 0;
  await p.route("https://api.github.com/**", (r) => {
    count++;
    return r.fulfill({
      json: {
        items: [
          "[Feat] priority routing",
          "[Doc] routing",
          "[CI/CD] routing",
          "KV-cache routing with K8s",
        ].map((title, i) => ({
          title,
          body:
            i === 0
              ? "Adds a new proposal for priority routing"
              : "Maintain endpoint affinity\n**BEFORE SUBMITTING, PLEASE READ THE CHECKLIST** CUDA",
          html_url: "https://github.com/example/test/pull/" + (i + 1),
          user: { login: count === 1 ? "author-qa" : "other-qa", type: "User" },
          pull_request: { merged_at: "2026-04-10T00:00:00Z" },
        })),
      },
    });
  });
  await button(p, "routing").click();
  await button(p, "检索真实成果").click();
  await p.getByRole("button", { name: /隐藏疑似/ }).click();
  await expect(button(p, "查看署名和依据")).toHaveCount(2);
  const proposal = p
    .getByRole("article")
    .filter({ hasText: "[Feat] priority routing" });
  await expect(proposal).toContainText("可能也有代码实现");
  await expect(
    proposal.getByRole("link", { name: /查看改动文件/ }),
  ).toHaveAttribute("href", "https://github.com/example/test/pull/1/files");
  await p.getByRole("button", { name: /显示全部/ }).click();
  await expect(button(p, "查看署名和依据")).toHaveCount(4);
  await p.getByRole("button", { name: /隐藏疑似/ }).click();
  await button(p, "查看署名和依据").last().click();
  await expect(p.getByRole("link", { name: /核对变更文件/ })).toHaveAttribute(
    "href",
    "https://github.com/example/test/pull/4/files",
  );
  await expect(p.getByText(/BEFORE SUBMITTING/)).toHaveCount(0);
  await p.getByLabel(/公开主页核实的显示名/).fill("Sample QA");
  await p.getByLabel(/顾问核对与待问问题/).fill("TTFT 和 CUDA 怎么验证？");
  await button(p, "确认人选并加入本岗位").click();
  await button(p, "生成话术和复核安排").click();
  const note = await p.getByLabel("沟通记录").inputValue();
  const hits = note.split("\n").find((x) => x.includes("重合的关键词"));
  expect(hits).toMatch(/KV cache.*routing.*Kubernetes/);
  expect(hits).not.toMatch(/AI|CUDA|TTFT/);
  await p.getByText("查找或补充佐证").click();
  await p.getByLabel("寻访方式").selectOption("pr");
  await p.getByRole("button", { name: /填入该提交人/ }).click();
  await expect(p.getByLabel("公开检索词")).toHaveValue("author:author-qa");
  expect(count).toBe(1);
  await button(p, "检索真实成果").click();
  await button(p, "查看署名和依据").last().click();
  await expect(p.getByLabel("成果署名")).toHaveValue("");
  await p.getByLabel("成果署名").selectOption("other-qa");
  await button(p, "确认并关联依据").click();
  await expect(p.getByRole("alert")).toContainText("账号不同");
  await expect(p.getByLabel("本岗位联系状态")).toHaveValue("shortlist");
});

test("web recruiter distinguishes exact and related paper titles", async ({
  page: p,
}) => {
  await p.goto(web);
  await role(p);
  await p.route("https://api.crossref.org/**", (r) =>
    r.fulfill({
      json: {
        message: {
          items: [
            {
              title: ["Training at scale: GPU clusters"],
              DOI: "10.1234/example",
              author: [{ given: "Example", family: "QA" }],
            },
          ],
        },
      },
    }),
  );
  await p.getByLabel("寻访方式").selectOption("paper");
  await p.getByLabel("公开检索词").fill("Another paper");
  await button(p, "检索真实成果").click();
  await expect(p.getByText(/本页为相关论文/)).toBeVisible();
  await p.getByLabel("公开检索词").fill("training at scale GPU clusters");
  await button(p, "检索真实成果").click();
  await expect(p.getByText("题名一致", { exact: true })).toBeVisible();
  await expect(p.getByText(/本页为相关论文/)).toHaveCount(0);
});

if (process.env.APPLYMENTOR_LIVE_SOURCES) {
  for (const [repo, task, skill, query] of [
    [
      "NVIDIA/Megatron-LM",
      "分布式训练，NCCL 通信掩盖与 MFU",
      "NCCL",
      "overlap in:title",
    ],
    [
      "vllm-project/production-stack",
      "KV Cache 路由、PD 分离与 K8s",
      "KV cache",
      "routing in:title",
    ],
  ]) {
    test(
      "web recruiter public implementation check " + repo,
      async ({ page: p }) => {
        await p.goto(web);
        await link(p, "新建项目").click();
        await p.getByLabel("岗位名称").fill("AI Infra");
        await p.getByLabel("职位描述或核心要求").fill(task);
        await button(p, "创建项目").click();
        await p.getByLabel("寻访方式").selectOption("pr");
        await expect(button(p, skill)).toBeVisible();
        await p.getByLabel(/GitHub 仓库/).fill(repo);
        await p.getByLabel("公开检索词").fill(query);
        await button(p, "检索真实成果").click();
        const review = button(p, "查看署名和依据");
        await expect(review.first()).toBeVisible({ timeout: 18000 });
        const before = await review.count();
        const hide = p.getByRole("button", { name: /隐藏疑似/ });
        if (await hide.isVisible()) await hide.click();
        console.log(
          repo,
          "results",
          before,
          "after text filter",
          await review.count(),
        );
        if (!(await review.count()))
          await p.getByRole("button", { name: /显示全部/ }).click();
        await review.first().click();
        await expect(
          p.getByRole("link", { name: /核对变更文件/ }),
        ).toHaveAttribute("href", /\/pull\/\d+\/files$/);
        await expect(
          p.getByRole("link", { name: /同一提交人/ }),
        ).toHaveAttribute("href", /author%3A/);
        await capture(p, skill === "NCCL" ? "training-qa" : "routing-qa");
      },
    );
  }
}

for (const local of [true, false]) {
  test(
    (local ? "local" : "web") +
      " recruiter verifies commits and interview records without changing stage",
    async ({ page: p }) => {
      const account = { login: "author-qa", type: "User", id: 47 },
        source = "https://github.com/example/one/pull/19",
        second = "https://github.com/example/two/pull/20";
      const requests: string[] = [];
      const sha = "1".repeat(40);
      await p.route("https://api.github.com/**", async (r) => {
        const req = r.request(),
          u = new URL(req.url());
        requests.push(req.url());
        expect(req.method()).toBe("GET");
        expect(req.headers().referer).toBeUndefined();
        expect(req.headers().authorization).toBeUndefined();
        const path = u.pathname;
        if (path === "/search/issues")
          return r.fulfill({
            json: {
              items: [
                {
                  html_url: second,
                  user: account,
                  title: "Streaming responses",
                  pull_request: { merged_at: "2026-01-03" },
                },
                {
                  html_url: source + "9",
                  user: { ...account, id: 12 },
                  pull_request: { merged_at: "2026-01-01" },
                },
              ],
            },
          });
        if (path.endsWith("/commits"))
          return r.fulfill({
            json: [
              { author: account, sha: "a".repeat(40), parents: [{}, {}] },
              { author: { id: 55 }, sha: "b".repeat(40), parents: [{}] },
              {
                author: account,
                sha,
                parents: [{}],
                commit: { message: "routing\nCo-authored-by: Claude" },
              },
            ],
          });
        if (path.includes("/commits/"))
          return r.fulfill({
            json: {
              author: account,
              sha,
              parents: [{}],
              files: [
                { filename: "src/request.py" },
                { filename: "src/tests/test.py" },
              ],
            },
          });
        const other = path.endsWith("20");
        return r.fulfill({
          json: {
            html_url: other ? second : source,
            user: account,
            title: other ? "Fix response body" : "Cache routing",
            merged_at: "2026-01-01",
            commits: 3,
          },
        });
      });
      if (local) {
        await p.goto("/?lang=zh#/recruit/new");
        await p.getByLabel("岗位名称").fill("核对 QA");
        await p.getByLabel("客户或代号").fill(canary);
        await p.getByLabel("这个人要解决什么问题").fill("routing");
        await button(p, "创建项目").click();
        await p.route("**/api/v1/recruit-tools/artifacts", (r) =>
          r.fulfill({
            json: [
              {
                source,
                title: "Routing",
                authors: [account.login],
                date: "2026-01-01",
                excerpt: "demo",
              },
            ],
          }),
        );
        await p.getByLabel("寻访方式").selectOption("pr");
        await p.getByLabel(/GitHub 仓库/).fill("example/one");
        await p.getByLabel("公开检索词").fill("routing");
        await button(p, "检索真实成果").click();
        await button(p, "查看署名和依据").click();
        await button(p, "确认人选并加入本岗位").click();
      } else {
        await p.goto(web);
        await role(p);
        await p.getByText("凭已有依据直接加入名单").click();
        await p.getByLabel("姓名或代号").fill("Alias QA");
        await p.getByLabel("来源或公开链接").fill(source);
        await p.getByLabel("经历原文摘录").fill("routing");
        await button(p, "保存并准备联系").click();
      }
      const panel = p.locator(".verify-panel");
      await panel.locator("summary").first().click();
      expect(requests).toEqual([]);
      await button(p, "核对公开贡献").click();
      await expect(panel.locator(".verify-proof")).toContainText("AI 辅助标注");
      await expect(panel).toContainText("合并 1");
      await expect(panel).toContainText("其他账号 1");
      await expect(panel.locator("ol")).toContainText("排队");
      await p.getByLabel("面试核对结果").selectOption("clarify");
      await expect(button(p, "保存本岗位核验")).toBeDisabled();
      await p.getByLabel("个人分工、回答与待核实项").fill(canary);
      await button(p, "保存本岗位核验").click();
      await expect(panel).toContainText("核验已保存");
      await p.reload();
      await panel.locator("summary").first().click();
      await expect(p.getByLabel("个人分工、回答与待核实项")).toHaveValue(
        canary,
      );
      await button(p, "查同账号其他贡献").click();
      await expect(panel.locator(".verify-item")).toHaveCount(1);
      await button(p, "核对 example/two #20").click();
      await expect(panel.locator(".verify-proof")).toContainText(
        "Fix response body",
      );
      await expect(p.getByLabel("面试核对结果")).toHaveValue("pending");
      await expect(p.getByLabel("个人分工、回答与待核实项")).toHaveValue("");
      await button(p, "保存本岗位核验").click();
      await expect(panel).toContainText("2 个仓库 / 2 PR");
      await p.reload();
      await panel.locator("summary").first().click();
      await expect(panel).toContainText("2 个仓库 / 2 PR");
      await expect(p.getByLabel("本岗位联系状态")).toHaveValue("shortlist");
      await expect(p.getByLabel("联系话术", { exact: true })).toHaveValue("");
      expect(requests.length).toBe(7);
      expect(requests.join("")).not.toContain(canary);
      await p.setViewportSize({ width: 390, height: 844 });
      await capture(p, "review-" + local);
    },
  );
}

test("web recruiter verifies ownership without trusting titles or leaking identity on reload", async ({
  page: p,
}) => {
  await p.goto(web);
  await role(p);
  await p.getByText("凭已有依据直接加入名单").click();
  await p.getByLabel("姓名或代号").fill("Demo");
  await p.getByLabel("联系渠道（选填）").fill("https://github.com/qa-owner");
  const link = "https://github.com/example/qa/pull/10";
  await p.getByLabel("来源或公开链接").fill(link);
  await p.getByLabel("经历原文摘录").fill("GPU runtime");
  await button(p, "保存并准备联系").click();
  await p.waitForURL("**/lead/**");
  await p.goto(p.url().replace("lang=zh", "lang=en"));
  const panel = p.locator(".verify-panel");
  await panel.locator("summary").first().click();
  const calls: string[] = [];
  await p.route("https://api.github.com/**", (r) => {
    calls.push(r.request().url());
    return r.fulfill({
      json: {
        html_url: link,
        merged_at: "2026-05-01",
        user: { type: "User", login: "different-account", id: 3 },
      },
    });
  });
  await button(p, "Check public contributions").click();
  await expect(panel.getByRole("alert")).toContainText("Account mismatch");
  await expect(panel.locator(".verify-proof")).toHaveCount(0);
  await expect(
    panel.getByRole("link", { name: /Review this account/ }),
  ).toHaveAttribute("href", /qa-owner/);
  await p
    .getByLabel("Contribution, answers and open questions")
    .fill("Awaiting attribution");
  await button(p, "Save role check").click();
  await expect(panel).toContainText("Check saved");
  await p.reload();
  await panel.locator("summary").first().click();
  await expect(p.getByLabel("Interview assessment")).toHaveValue("pending");
  await expect(
    p.getByLabel("Contribution, answers and open questions"),
  ).toHaveValue("Awaiting attribution");
  await expect(panel.locator(".verify-proof")).toHaveCount(0);
  expect(calls.length).toBe(1);
});

test("combined search preserves a PR review while papers arrive, and can stop with a paper", async ({
  page: p,
}) => {
  let release: () => void;
  let gate = new Promise<void>((done) => {
    release = done;
  });
  let codeFirst = true;
  await p.route("https://api.github.com/**", async (r) => {
    const q = new URL(r.request().url()).searchParams.get("q");
    expect(q).toBe("is:pr is:merged archived:false ROCm");
    if (!codeFirst) await gate;
    await r.fulfill({
      json: {
        items: [
          {
            title: "Speed up ROCm",
            body: "Batch patch",
            html_url: "https://github.com/example/qa/pull/7",
            user: { login: "example-qa", type: "User" },
            pull_request: { merged_at: "2026-01-01T00:00:00Z" },
          },
        ],
      },
    });
  });
  await p.route("https://api.crossref.org/**", async (r) => {
    expect(new URL(r.request().url()).searchParams.get("query.title")).toBe(
      "ROCm",
    );
    if (codeFirst) await gate;
    await r.fulfill({
      json: {
        message: {
          items: [
            {
              DOI: "10.1234/abc",
              title: ["ROCm scheduling"],
              author: [{ given: "Kai", family: "QA" }],
            },
          ],
        },
      },
    });
  });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(web);
  await role(p);
  await expect(p.getByLabel("寻访方式")).toHaveValue("both");
  await expect(p.locator("link[data-research]")).toHaveCount(2);
  await p.getByLabel("寻访方式").selectOption("pr");
  await p.getByLabel(/GitHub 仓库/).fill("example/private");
  await p.getByLabel("寻访方式").selectOption("both");
  await button(p, "ROCm").click();
  await button(p, "检索真实成果").click();
  await button(p, "查看署名和依据").click();
  await expect(p.getByText(/正在查 Crossref/)).toBeVisible();
  expect(await p.evaluate(()=>JSON.parse(localStorage.getItem("applymentor.web.recruiter.lastSearch.v1")).partial)).toBe(true);
  release();
  await expect(p.getByText("找到成果 · 2")).toBeVisible();
  await expect(p.getByRole("heading", { name: "Speed up ROCm" })).toBeVisible();
  await p.getByText("返回全部结果", { exact: false }).click();
  await expect(button(p, "查看署名和依据")).toHaveCount(2);
  await button(p, "Crossref · 1").click();
  await expect(button(p, "查看署名和依据")).toHaveCount(1);
  await expect(p.getByText("ROCm scheduling")).toBeVisible();
  await button(p, "全部来源 · 2").click();
  await capture(p, "dual-results");
  codeFirst = false;
  gate = new Promise<void>((done) => {
    release = done;
  });
  await button(p, "检索真实成果").click();
  await expect(p.locator(".rec-evidence").filter({hasText:"Speed up ROCm"})).toContainText("上次结果");
  await expect(p.getByText("ROCm scheduling")).toBeVisible();
  await button(p, "取消搜索").click();
  release();
  // A repeated search now retains the previous code result while GitHub is pending.
  await expect(p.locator(".rec-evidence").filter({hasText:"Speed up ROCm"})).toContainText("上次结果");
  await p.locator(".rec-evidence").filter({hasText:"ROCm scheduling"})
    .getByRole("button",{name:"查看署名和依据"}).click();
  await expect(p.getByText(/论文署名可证明/)).toBeVisible();
  await button(p, "确认人选并加入本岗位").click();
  await expect(
    p.getByRole("heading", { name: /Kai QA/ }).first(),
  ).toBeVisible();
});

test("last public work search is scoped to the assignment and refreshes without sending the brief", async ({
  page: p,
}) => {
  let release: () => void;
  const gate = new Promise<void>((done) => {
    release = done;
  });
  let requests = 0;
  await p.route("https://api.crossref.org/**", async (route) => {
    expect(new URL(route.request().url()).searchParams.get("query.title")).toBe(
      "ROCm",
    );
    expect(route.request().url()).not.toContain(canary);
    requests++;
    if (requests > 1) await gate;
    await route.fulfill({
      json: {
        message: {
          items: [
            {
              title: [requests === 1 ? "Old Paper" : "New Paper"],
              DOI: "10.1234/public",
              author: [{ given: "Demo", family: "QA" }],
            },
          ],
        },
      },
    });
  });
  await p.goto(web);
  await role(p);
  await p.getByLabel("寻访方式").selectOption("paper");
  await p.getByLabel("公开检索词").fill("ROCm");
  await button(p, "检索真实成果").click();
  await expect(p.getByText("Old Paper")).toBeVisible();
  await p.reload();
  await expect(p.getByText(/正在后台更新/)).toBeVisible();
  await expect(p.getByText("Old Paper")).toBeVisible();
  await button(p, "查看署名和依据").click();
  release();
  await expect(button(p, "检索真实成果")).toBeEnabled();
  await expect(p.getByRole("heading", { name: "Old Paper" })).toBeVisible();
  await p.getByText("返回全部结果", { exact: false }).click();
  await expect(p.getByText("New Paper")).toBeVisible();
  await p.getByRole("checkbox", { name: /自动重查/ }).uncheck();
  await p.reload();
  await expect(p.getByText("New Paper")).toBeVisible();
  const record = await p.evaluate(() =>
    localStorage.getItem("applymentor.web.recruiter.lastSearch.v1"),
  );
  expect(record).not.toContain(canary);
  expect(JSON.parse(record).refresh).toBe(false);
  await button(p, "清除搜索缓存").click();
  await p.reload();
  await expect(p.getByLabel("公开检索词")).toHaveValue("");
  await expect(p.getByText("New Paper")).toHaveCount(0);
  expect(requests).toBe(2);
});

test("assignment navigation stays visible when switching from a long sourcing page", async ({page}) => {
  await page.setViewportSize({ width: 360, height: 520 });
  await page.goto(web);
  await role(page);
  const tabs = page.getByRole("navigation", { name: "当前招聘项目" });
  // Wait for route effects to settle before measuring a user scroll.
  await page.evaluate(() => new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  ));
  await page.mouse.move(170, 400);
  await page.mouse.wheel(0, 1200);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(150);
  const bottom = await page.locator(".am-top").evaluate(el => el.getBoundingClientRect().bottom);
  await expect.poll(() => tabs.evaluate(el => el.getBoundingClientRect().top)).toBeCloseTo(bottom, 0);
  await expect(tabs).toBeInViewport({ ratio: 1 });
  await button(page, "岗位要求").click();
  await expect(page.getByLabel("岗位名称")).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".am-experience-link")).toHaveCount(0);
  await page.getByText("核对委托条件", {exact:true}).click();
  await button(page, "找人").click();
  await expect(page.locator(".am-experience-link")).toBeVisible();
  await button(page, "岗位要求").click();
  await expect(page.getByLabel("岗位名称")).toBeInViewport({ ratio: 1 });
  await expect(button(page, "岗位要求")).toHaveAttribute("aria-pressed","true");
});

test("themes persist across both workspaces and the assignment trail follows tabs", async ({page}) => {
  for (const lang of ["zh","en"]) {
    await page.goto("./?lang="+lang+"#/web-seeker");
    for (const width of [320,390,1024,1180,1366]) {
      await page.setViewportSize({width,height:820});
      await expect(page.locator(".am-mode svg")).toBeVisible();
      await capture(page, "search-"+lang+"-"+width);
    }
    await page.locator(".am-mode").click();
    await page.goto("./?lang="+lang+"#/web-recruit");
    await expect(page.locator("html")).toHaveAttribute("data-theme","dark");
    for (const width of [320,390,1024,1180,1366]) {
      await page.setViewportSize({width,height:820});
      await capture(page, "recruit-"+lang+"-"+width);
    }
    await page.locator(".am-mode").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme","light");
  }
  await page.goto(web);
  await role(page);
  await page.setViewportSize({width:350,height:720});
  const nav=page.getByRole("navigation",{name:"当前位置"});
  await expect(nav).toContainText("找人");
  await button(page,"岗位要求").click();
  await expect(nav).toContainText("岗位要求");
  await nav.locator(".ws-trail-job").click();
  await expect(nav).toContainText("岗位名单");
  await nav.locator("a").click();
  await expect(link(page,"新建项目")).toBeVisible();
});

test("retry only the unavailable source, count authors once and keep two roles offline", async ({page:p}) => {
  let pr=0,papers=0;
  await p.route("https://api.github.com/**",async route=>{
    pr++;
    await route.fulfill({json:{items:[1,2].map(number=>({
      title:"Work "+number,body:"source",html_url:"https://github.com/sample/dev/pull/"+number,
      user:{login:"sample-qa",type:"User"},pull_request:{merged_at:"2026-01-01T00:00:00Z"}
    }))}});
  });
  await p.route("https://api.crossref.org/**",async route=>{
    // A provider can return a gateway error page with HTTP 200.
    if (++papers===1) return route.fulfill({contentType:"text/html",body:"Unavailable"});
    await route.fulfill({json:{message:{items:[{DOI:"10.1234/ok",title:["Sample paper"],author:[{family:"QA"}]}]}}});
  });
  await p.goto(web);
  await role(p);
  const first=p.url();
  await p.getByLabel("公开检索词").fill("VLLM");
  await button(p,"检索真实成果").click();
  await expect(p.getByText(/GitHub 去重账号 · 1/)).toBeVisible();
  await button(p,"仅重试失败来源").click();
  await expect(p.getByText("找到成果 · 3")).toBeVisible();
  expect([pr,papers]).toEqual([1,2]);
  await p.getByRole("checkbox",{name:/自动重查/}).uncheck();
  await p.locator(".ws-trail a").click();
  await role(p);
  await p.getByLabel("公开检索词").fill("NCCL");
  await button(p,"检索真实成果").click();
  await expect(p.getByText("找到成果 · 3")).toBeVisible();
  await p.goto(first);
  await expect(p.getByLabel("公开检索词")).toHaveValue("VLLM");
  await expect(p.getByText("找到成果 · 3")).toBeVisible();
  await p.context().setOffline(true);
  await button(p,"检索真实成果").click();
  await expect(p.getByText(/当前离线/)).toBeVisible();
  await expect(p.getByText("找到成果 · 3")).toBeVisible();
  await p.context().setOffline(false);
  expect([pr,papers]).toEqual([2,3]);
});

if (process.env.APPLYMENTOR_PUBLIC_DEMO) {
  test.describe("published offline app", () => {
    test.use({ serviceWorkers: "allow" });
    test("web recruiter and seeker reopen from the same offline install", async ({page, context}) => {
      test.setTimeout(90000);
      await page.goto("./?lang=zh&am_test=1#/web-seeker");
      await expect(page.locator(".am-install")).toHaveAttribute("data-status", "ready", {timeout: 65000});
      await context.setOffline(true);
      await page.reload();
      await expect(page.getByLabel("职位关键词")).toBeVisible();
      await page.goto("./?lang=en&am_test=1#/web-recruit");
      await expect(page.locator(".am-tabs")).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
    });
  });
}

test("the two browser workspaces reject each other's backups without changing data", async ({ page }) => {
  async function backup(label: string) {
    const download = page.waitForEvent("download");
    await button(page, label).click();
    const buffer = await readFile(await (await download).path());
    return { name: "backup.json", mimeType: "application/json", buffer };
  }
  await page.goto(web);
  await role(page);
  await link(page, "设置").click();
  const recruiting = await backup("导出猎头资料");

  await page.goto("./?lang=zh#/web-seeker");
  await button(page, "使用指南").click();
  await button(page, "离线职位库").click();
  await button(page, "收藏并准备").first().click();
  await button(page, "简历与数据").click();
  await page.getByText(/备份、恢复与清除/).click();
  const jobs = await backup("导出已保存资料");
  const dialogs: string[] = [];
  page.on("dialog", async dialog => {
    dialogs.push(dialog.message());
    await dialog.dismiss();
  });
  await page.getByLabel("恢复备份").setInputFiles(recruiting);
  await expect(page.getByRole("alert")).toContainText("求职备份无效");
  expect(await backup("导出已保存资料")).toEqual(jobs);

  await page.goto(web);
  await link(page, "设置").click();
  await page.getByLabel("恢复猎头备份").setInputFiles(jobs);
  await expect(page.getByRole("alert")).toContainText("无效的猎头备份");
  expect(await backup("导出猎头资料")).toEqual(recruiting);
  expect(dialogs).toEqual([]);
});
