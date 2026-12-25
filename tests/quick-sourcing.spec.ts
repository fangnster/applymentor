import { test, expect } from "@playwright/test";

const role = "上海大模型推理优化工程师";
const code = {
  items: ["dev-qa", "dev-qa", "other-qa"].map((login, i) => ({
    title: "KV cache memory " + i,
    body: "public change",
    html_url: "https://github.com/vllm-project/vllm/pull/" + (i + 1),
    user: { login, type: "User" },
    pull_request: { merged_at: "2026-01-01T00:00:00Z" },
  })),
};
const article = {
  message: {
    items: [
      {
        DOI: "10.1234/test",
        title: ["KV cache compression for large language models"],
        author: [{ family: "Lee" }, { family: "Chen" }],
      },
    ],
  },
};
for (const width of [390, 1360])
  test(
    "direct search, early save, stable cards and local shortlist at " + width,
    async ({ page: p }) => {
      await p.setViewportSize({ width, height: 844 });
      let release: () => void;
      const gate = new Promise<void>((r) => {
        release = r;
      });
      const urls: string[] = [];
      await p.route("https://api.github.com/**", async (r) => {
        urls.push(r.request().url());
        await r.fulfill({ json: code });
      });
      await p.route("https://api.crossref.org/**", async (r) => {
        urls.push(r.request().url());
        await gate;
        await r.fulfill({ json: article });
      });
      await p.goto("./?lang=zh#/web-recruit");
      await p.locator("#qs-role").fill(role + "\nPrivateCanary 13800000000");
      await expect(p.locator(".qs-public")).toContainText("LMDeploy");
      expect(urls).toEqual([]);
      await p.locator(".qs-area button").last().click();
      await p.locator(".qs-input button").click();
      const cards = p.locator(".qs-person");
      await expect(cards).toHaveCount(2);
      await expect(cards.first().locator(":scope > button")).toBeInViewport({
        ratio: 1,
      });
      await expect(p.locator(".qs-state")).toContainText("Crossref");
      const original = await cards.first().boundingBox();
      await cards.first().locator(":scope > button").click();
      await expect(p.locator(".qs-saved")).toHaveCount(1);
      await expect(p.locator(".qs-results .qs-top a")).toContainText("1");
      expect((await cards.first().boundingBox())?.y).toBe(original?.y);
      const pos = await p.evaluate(() => scrollY);
      release!();
      await expect(cards).toHaveCount(3);
      expect(await p.evaluate(() => scrollY)).toBe(pos);
      expect(urls).toHaveLength(2);
      expect(decodeURIComponent(urls.join(""))).not.toMatch(
        /上海|优化|PrivateCanary|13800000000/,
      );
      await expect(cards.first().locator(":scope > button")).toBeDisabled();
      await cards.nth(1).locator(":scope > button").click();
      await expect(p.locator(".qs-saved")).toHaveCount(2);
      const paper = cards.last();
      await expect(paper.locator(":scope > button")).toBeDisabled();
      await paper.locator("select").selectOption("Chen");
      await paper.locator(":scope > button").click();
      await expect(p.locator(".qs-saved")).toHaveCount(3);
      await expect(p.locator(".rec-row")).toHaveCount(1);
      expect(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy();
      await p.locator(".qs-results .qs-top a").click();
      await expect(
        p.getByRole("button", { name: "岗位名单 · 3" }),
      ).toBeVisible();
      await p.reload();
      await expect(
        p.getByRole("button", { name: "岗位名单 · 3" }),
      ).toBeVisible();
      await expect(p.getByText("Chen", { exact: true }).first()).toBeVisible();
    },
  );
test("retry only the unavailable source and reset the old search when changing focus", async ({
  page: p,
}) => {
  let gh = 0,
    paper = 0;
  await p.route("https://api.github.com/**", async (r) => {
    gh++;
    await r.fulfill({ json: code });
  });
  await p.route("https://api.crossref.org/**", async (r) => {
    if (++paper === 1) await r.abort("timedout");
    else await r.fulfill({ json: article });
  });
  await p.goto("./?lang=en#/web-recruit/sourcing");
  await p.getByText("Try an example").click();
  await expect(p.locator(".qs-public")).toContainText("Crossref");
  await expect(p.locator(".qs-public")).toContainText("GitHub");
  await p.locator(".qs-input button").click();
  await expect(p.locator(".qs-person")).toHaveCount(2);
  await p.getByText("Retry source").click();
  await expect(p.locator(".qs-person")).toHaveCount(3);
  expect([gh, paper]).toEqual([1, 2]);
  await p.getByRole("button", { name: "quantization", exact: true }).click();
  await expect(p.locator(".qs-public")).toContainText("quantization");
  await expect(p.locator(".qs-person")).toHaveCount(0);
  await p.locator("#qs-role").fill("Unrecognised private role");
  await expect(p.locator(".qs-input button")).toBeDisabled();
  await p.getByLabel("Public search terms").fill("Rust");
  await expect(p.locator(".qs-public")).not.toContainText("private");
});

test("paper arriving first stays in place after byline choice and late code response", async ({
  page: p,
}) => {
  let resolve: () => void;
  const gate = new Promise<void>((r) => {
    resolve = r;
  });
  await p.route("https://api.github.com/**", async (r) => {
    await gate;
    await r.fulfill({ json: code });
  });
  await p.route("https://api.crossref.org/**", (r) =>
    r.fulfill({ json: article }),
  );
  await p.goto("./?lang=zh#/web-recruit");
  await p.locator("#qs-role").fill(role);
  await p.locator(".qs-area button").last().click();
  await p.locator(".qs-input button").click();
  const first = p.locator(".qs-person").first();
  await first.locator("select").selectOption("Lee");
  resolve!();
  await expect(p.locator(".qs-person")).toHaveCount(3);
  await expect(first.locator("select")).toHaveValue("Lee");
  await first.locator(":scope > button").click();
  await expect(p.locator(".qs-saved")).toHaveCount(1);
  await p.reload();
  await p.locator("#qs-role").fill(role);
  await p.locator(".qs-area button").last().click();
  await p.locator(".qs-input button").click();
  await p.locator(".qs-person select").selectOption("Lee");
  await expect(p.locator(".qs-saved")).toHaveCount(1);
  await expect(p.locator(".rec-row")).toHaveCount(1);
});

test("a title alone is enough in detailed setup, with quick search on the existing assignment", async ({
  page: p,
}) => {
  await p.route("https://api.github.com/**", (r) => r.fulfill({ json: code }));
  await p.route("https://api.crossref.org/**", (r) =>
    r.fulfill({ json: { message: { items: [] } } }),
  );
  await p.goto("./?lang=zh#/web-recruit");
  await p.getByRole("link", { name: "新建项目" }).click();
  await p.getByLabel("岗位名称").fill(role);
  await p.getByRole("button", { name: "创建项目" }).click();
  await p.locator(".qs-more summary").first().click();
  await p.locator(".qs-area button").last().click();
  await p.locator(".qs-input button").click();
  await p.locator(".qs-person > button").first().click();
  await p.locator(".qs-results .qs-top a").click();
  await expect(p.getByRole("button", { name: "岗位名单 · 1" })).toBeVisible();
  await expect(p.getByText("dev-qa", { exact: true }).first()).toBeVisible();
});

test("public checks are opt-in, scoped to the PR, and saved locally with links", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  const urls: string[] = [];
  const contributor = { login: "dev-qa", type: "User", id: 711 };
  const pr = { ...code.items[0], user: contributor };
  await p.route("https://api.github.com/**", async (r) => {
    const url = new URL(r.request().url());
    urls.push(url.href);
    expect(r.request().method()).toBe("GET");
    if (url.pathname.endsWith("/social_accounts"))
      return r.fulfill({
        json: [{ url: "https://www.linkedin.com/in/demo-qa/" }],
      });
    if (url.href.startsWith("https://api.github.com/users/"))
      return r.fulfill({
        json: {
          ...contributor,
          company: "Inference Lab",
          location: "Shanghai",
          html_url: "https://github.com/dev-qa",
        },
      });
    if (url.pathname.includes("/pulls/"))
      return r.fulfill({ json: { ...pr, merged_at: "2026-01-01" } });
    if (url.searchParams.get("q")?.includes("author:"))
      return r.fulfill({
        json: {
          items: [
            {
              ...pr,
              html_url: "https://github.com/example/runtime/pull/80",
              title: "Optimize prefill",
            },
            {
              ...pr,
              user: { ...contributor, id: 712 },
              html_url: "https://github.com/example/runtime/pull/81",
              title: "Wrong KV cache",
            },
          ],
        },
      });
    return r.fulfill({ json: { items: [pr] } });
  });
  await p.route("https://api.crossref.org/**", (r) =>
    r.fulfill({ json: { message: { items: [] } } }),
  );
  await p.goto("./?lang=zh#/web-recruit");
  await p.locator("#qs-role").fill(role + "\nPrivateCanary");
  await p.locator(".qs-area button").last().click();
  await p.locator(".qs-input button").click();
  await expect(p.locator(".pc-read")).toBeVisible();
  expect(urls).toHaveLength(1);
  await p.locator(".pc-read").click();
  await expect(p.locator(".pc-sheet")).toContainText("到岗待确认");
  await expect(p.locator(".pc-sheet")).toContainText("Inference Lab");
  await p.locator(".pc-more").click();
  await p.locator(".pc-hist:not(.pc-compare) > summary").click();
  await expect(p.locator(".pc-work")).toHaveCount(1);
  await expect(p.locator(".pc-work")).toContainText("Optimize prefill");
  await p.locator(".qs-person > button").click();
  await p.locator(".qs-results .qs-top a").click();
  await p.locator('a[href*="/lead/"]').first().click();
  await p.reload();
  await expect(
    p.locator(".rec-evidence").filter({ hasText: "Inference Lab" }),
  ).toHaveCount(1);
  await expect(
    p.locator(".rec-evidence").filter({ hasText: "Optimize prefill" }),
  ).toHaveCount(1);
  await p.locator(".pc-read").click();
  await p.getByText("保存本次核验到本机", { exact: true }).click();
  await expect(
    p.locator(".rec-evidence").filter({ hasText: "Inference Lab" }),
  ).toHaveCount(1);
  expect(decodeURIComponent(urls.join(""))).not.toMatch(/上海|PrivateCanary/);
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
});

for (const width of [390, 1360])
  test(
    "Shanghai sourcing checks the account, public links and conflicting identity at " +
      width,
    async ({ page: p }) => {
      await p.setViewportSize({ width, height: 844 });
      const urls: string[] = [];
      const person = { login: "dev-qa", id: 711, type: "User" };
      await p.route("https://api.github.com/**", async (r) => {
        const url = new URL(r.request().url());
        urls.push(url.href);
        if (url.pathname === "/search/users")
          return r.fulfill({
            json: {
              items: url.searchParams.get("q")?.includes("location:Shanghai")
                ? [person]
                : [],
            },
          });
        if (url.pathname === "/search/issues")
          return r.fulfill({
            json: {
              items: [
                { ...code.items[0], user: person },
                { ...code.items[1], user: { ...person, id: 712 } },
              ],
            },
          });
        if (url.pathname.endsWith("/social_accounts"))
          return r.fulfill({
            json: [
              {
                provider: "linkedin",
                url: "https://www.linkedin.com/in/demo-qa/",
              },
            ],
          });
        return r.fulfill({
          json: {
            ...person,
            location: "Shanghai",
            html_url: "https://github.com/dev-qa",
          },
        });
      });
      await p.goto("./?lang=zh#/web-recruit");
      await p.locator("#qs-role").fill(role + "\nPrivateCanary 13800000000");
      await p.locator(".qs-input button").click();
      const card = p.locator(".qs-person");
      await expect(card).toHaveCount(1);
      await expect(card.locator(".qs-region")).toContainText("待补证");
      await expect(card).not.toContainText("KV cache memory 1");
      await card.locator(".pc-read").click();
      await expect(card.locator(".qs-region")).toContainText("可先询问");
      await card.locator(".pc-compare summary").click();
      await card
        .locator(".pc-compare select")
        .selectOption("conflict|https://www.linkedin.com/in/demo-qa/");
      await expect(card.locator(".qs-region")).toContainText("暂缓");
      expect(urls.join(" ")).not.toMatch(/PrivateCanary|13800000000/);
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    },
  );

test("same-account site and manual review work on mobile during profile limits", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  const person = { login: "dev-qa", id: 711, type: "User" };
  await p.route("https://api.github.com/**", async (r) => {
    const url = new URL(r.request().url());
    if (url.pathname === "/search/users")
      return r.fulfill({
        json: {
          items: url.searchParams.get("q")?.includes("location:Shanghai")
            ? [person]
            : [],
        },
      });
    if (url.pathname === "/search/issues")
      return r.fulfill({
        json: { items: [{ ...code.items[0], user: person }] },
      });
    if (url.pathname === "/search/repositories")
      return r.fulfill({
        json: {
          items: [
            {
              owner: person,
              has_pages: true,
              full_name: "dev-qa/dev-qa.github.io",
            },
          ],
        },
      });
    return r.fulfill({ status: 429, body: "" });
  });
  await p.goto("./?lang=zh#/web-recruit");
  await p.locator("#qs-role").fill(role);
  await p.locator(".qs-input button").click();
  await p.locator(".pc-read").click();
  await expect(p.locator(".pc [role=alert]")).toBeVisible();
  await p.locator(".qs-sites").click();
  await expect(p.locator(".pc-site a")).toHaveAttribute(
    "href",
    "https://dev-qa.github.io/",
  );
  await p.locator(".pc-site summary").click();
  await expect(p.locator(".qs-region")).toContainText("待补证");
  await p.locator(".pc-site select").selectOption("Shanghai");
  await expect(p.locator(".qs-region")).toContainText("可先询问");
  await p.locator(".qs-routes button").filter({ hasText: "可先询问" }).click();
  await p.locator(".qs-person > button").click();
  await expect(p.locator(".qs-saved")).toHaveCount(1);
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("only a dropped Shanghai batch is retried, quota errors stop", async ({
  page: p,
}) => {
  let attempts = 0;
  const person = { login: "dev-qa", id: 711, type: "User" };
  await p.route("https://api.github.com/**", async (r) => {
    const url = new URL(r.request().url());
    if (url.pathname === "/search/users")
      return r.fulfill({
        json: {
          items: url.searchParams.get("q")?.includes("location:Shanghai")
            ? [person]
            : [],
        },
      });
    attempts += 1;
    if (attempts === 1) return r.abort("connectionfailed");
    if (attempts === 2)
      return r.fulfill({
        json: { items: [{ ...code.items[0], user: person }] },
      });
    return r.fulfill({ status: 429, body: "" });
  });
  await p.goto("./?lang=zh#/web-recruit");
  await p.locator("#qs-role").fill(role);
  await p.locator(".qs-input button").click();
  await expect(p.locator(".qs-person")).toHaveCount(1);
  expect(attempts).toBe(2);
  await p.locator(".qs-input button").click();
  await expect(
    p.locator(".qs-state").filter({ hasText: "上海" }),
  ).toContainText("未能完整返回");
  expect(attempts).toBe(3);
});

for (const width of [390, 1360])
  test(
    "review a linked public CV without an AI key and persist only verified cues " +
      width,
    async ({ page: p }) => {
      await p.setViewportSize({ width, height: 844 });
      const person = { login: "dev-qa", id: 711, type: "User" };
      const external: string[] = [];
      await p.route("https://api.github.com/**", async (r) => {
        const url = new URL(r.request().url());
        if (url.pathname === "/search/users")
          return r.fulfill({
            json: {
              items: url.searchParams.get("q")?.includes("location:Shanghai")
                ? [person]
                : [],
            },
          });
        if (url.pathname === "/search/issues")
          return r.fulfill({
            json: { items: [{ ...code.items[0], user: person }] },
          });
        if (url.pathname === "/search/repositories")
          return r.fulfill({
            json: {
              items: [
                {
                  owner: person,
                  has_pages: true,
                  full_name: "dev-qa/dev-qa.github.io",
                },
              ],
            },
          });
        return r.fulfill({ status: 403, body: "" });
      });
      await p.route("https://dev-qa.github.io/**", async (r) => {
        external.push(r.request().url());
        expect(r.request().method()).toBe("GET");
        expect(r.request().headers().referer).toBeUndefined();
        expect(r.request().headers().cookie).toBeUndefined();
        const cv = r.request().url().endsWith("cv/");
        return r.fulfill({
          contentType: "text/html",
          headers: { "access-control-allow-origin": "*" },
          body: cv
            ? "<title>CV | Demo User</title><p>Location Shanghai, China</p><p>vLLM inference</p>"
            : '<title>Demo User</title><a href="https://github.com/dev-qa">GH</a>vLLM<a href="mailto:canary@example.com">email</a><a href="/cv/">CV</a><img src="https://dev-qa.github.io/pixel"><script>window.bad=1; Location Shenzhen</script><iframe src="https://dev-qa.github.io/iframe"></iframe>',
        });
      });
      await p.goto("./?lang=zh#/web-recruit");
      await p.locator("#qs-role").fill(role + "\nPrivateCanary");
      await p.locator(".qs-input button").click();
      await p.locator(".qs-sites").click();
      await expect(p.locator(".pc-scan")).toBeVisible();
      expect(external).toEqual([]);
      await p.locator(".pc-scan").click();
      await expect(p.locator(".pc-report")).toContainText("上海");
      await expect(p.locator(".pc-report")).toContainText("公开履历");
      await expect(p.locator(".qs-region")).toContainText("可先询问");
      await expect(p.locator(".pc-report")).not.toContainText("canary@");
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await p.locator(".qs-person > button").click();
      await p.locator(".qs-results .qs-top a").click();
      await p.locator('a[href*="/lead/"]').first().click();
      await p.reload();
      await expect(
        p.locator(".rec-evidence").filter({ hasText: "关联公开履历" }),
      ).toHaveCount(1);
      await expect(
        p.locator(".rec-evidence").filter({ hasText: "网站核验" }),
      ).toHaveCount(1);
      expect(external).toEqual([
        "https://dev-qa.github.io/",
        "https://dev-qa.github.io/cv/",
      ]);
      expect(
        await p.evaluate(() => JSON.stringify(localStorage)),
      ).not.toContain("canary@");
    },
  );

test("rate-limited profile import requires matching account ID and excludes hidden contact links", async ({
  page: p,
}) => {
  const person = { login: "dev-qa", id: 711, type: "User" };
  await p.route("https://api.github.com/**", async (r) => {
    const url = new URL(r.request().url());
    if (url.pathname === "/search/users")
      return r.fulfill({
        json: {
          items: url.searchParams.get("q")?.includes("location:Shanghai")
            ? [person]
            : [],
        },
      });
    if (url.pathname === "/search/issues")
      return r.fulfill({
        json: { items: [{ ...code.items[0], user: person }] },
      });
    return r.fulfill({ status: 403, body: "" });
  });
  await p.goto("./?lang=zh#/web-recruit");
  await p.locator("#qs-role").fill(role);
  await p.locator(".qs-input button").click();
  await p.locator(".pc-read").click();
  await p.locator(".pc-import summary").click();
  const profile = (id: number) => ({
    name: "public.html",
    mimeType: "text/html",
    buffer: Buffer.from(
      '<div class="js-profile-editable-replace"><span itemprop="additionalName">dev-qa</span><a itemprop="image" href="https://avatars.githubusercontent.com/u/' +
        id +
        '?v=4"></a><a href="/dev-qa?tab=followers">Followers</a><span itemprop="homeLocation">Shanghai University</span><div class="user-profile-bio">Open to AI Infra opportunities</div></div>',
    ),
  });
  await p.locator(".pc-import input").setInputFiles(profile(712));
  await expect(p.locator(".pc-import [role=alert]")).toBeVisible();
  await p.locator(".pc-import input").setInputFiles(profile(711));
  await p.locator(".pc-intro summary").click();
  const intro = (md: string) => ({
    name: "intro.html",
    mimeType: "text/html",
    buffer: Buffer.from(
      '<meta property="og:url" content="https://github.com/dev-qa/dev-qa/blob/main/README.md"><meta name="octolytics-dimension-repository_nwo" content="dev-qa/dev-qa"><script type="application/json" data-target="react-app.embeddedData">' +
        JSON.stringify({
          payload: { "codeViewBlobLayoutRoute.StyledBlob": { rawLines: [md] } },
        }) +
        "</script>",
    ),
  });
  const link = "[LinkedIn](https://www.linkedin.com/in/demo-user/)";
  await p.locator(".pc-intro input").setInputFiles(intro("<!-- " + link));
  await expect(p.locator(".pc-intro")).toContainText("已忽略注释");
  await expect(p.locator(".qs-region")).toContainText("待补证");
  await p.locator(".pc-intro input").setInputFiles(intro(link));
  await expect(p.locator(".qs-region")).toContainText("先问城市");
  await expect(
    p.locator('.pc a[href^="https://www.linkedin.com/"]'),
  ).toHaveCount(1);
});

test("Shanghai streams verified matches before the index and PR pages finish", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    const original = window.fetch;
    const users = Array.from({ length: 17 }, (_, i) => ({
      login: "dev-" + i,
      type: "User",
      id: i + 1,
    }));
    const change = (i: number, title: string, index: number) => ({
      title,
      user: users[index],
      html_url: "https://github.com/vllm-project/vllm/pull/" + i,
      pull_request: { merged_at: "2026-01-01T00:00:00Z" },
    });
    const state = window as any;
    state.queries = [];
    function stream(name: string, records: unknown[]) {
      const enc = new TextEncoder();
      return new Response(
        new ReadableStream({
          start(c) {
            const send = (s: string) => c.enqueue(enc.encode(s));
            send('{"items":[' + JSON.stringify(records).slice(1, -1));
            state[name] = (row: unknown, end: boolean) => {
              send("," + JSON.stringify(row));
              if (end) {
                send("]}");
                c.close();
              }
            };
          },
        }),
      );
    }
    window.fetch = async (input, init) => {
      const url = new URL(String(input), location.href);
      if (url.host !== "api.github.com") return original(input, init);
      const q = url.searchParams.get("q") || "";
      state.queries.push(q);
      if (url.pathname === "/search/users")
        return q.includes("location:Shanghai")
          ? stream("indexTail", users.slice(0, 16))
          : Response.json({ items: [] });
      if (url.href === "https://api.github.com/users/dev-0")
        return Response.json({
          ...users[0],
          location: "Shanghai",
          html_url: "https://github.com/dev-0",
          blog: "https://www.linkedin.com/in/demo-qa/",
        });
      if (url.pathname.endsWith("social_accounts")) return Response.json([]);
      if (q.includes("author:dev-16"))
        return Response.json({ items: [change(6, "Triton kernel", 16)] });
      const response = stream("pullTail", [
        { ...change(1, "[Docs] KV cache", 0), body: "x".repeat(150000) },
        { ...change(2, "FP8 attention", 0), user: { ...users[0], id: 100 } },
        { ...change(3, "KV cache", 0), pull_request: { merged_at: null } },
        change(4, "KV cache", 16),
      ]);
      state.nextHit = () =>
        state.pullTail(change(5, "Triton kernel", 0), false);
      state.finish = () => {
        state.indexTail(users[16], true);
        state.pullTail(change(7, "[Perf] KV cache throughput", 0), true);
      };
      return response;
    };
  });
  await p.goto("./?lang=zh#/web-recruit");
  await p.locator("#qs-role").fill(role);
  await p.locator(".qs-input button").click();
  await p.waitForFunction(() => !!(window as any).nextHit);
  const cards = p.locator(".qs-person");
  await expect(cards).toHaveCount(0);
  await p.evaluate(() => (window as any).nextHit());
  await expect(cards).toHaveCount(1);
  await expect(cards.locator(".qs-source")).toHaveAttribute("href", /pull\/5$/);
  await expect(p.locator(".qs-input button")).toBeDisabled();
  await cards.locator(".pc-read").click();
  await expect(cards.locator(".qs-region")).toContainText("可先询问");
  await cards.locator(":scope > button").click();
  await expect(p.locator(".qs-saved")).toHaveCount(1);
  await p.evaluate(() => (window as any).finish());
  await expect(cards).toHaveCount(2);
  await expect(cards.first().locator(".qs-region")).toContainText("可先询问");
  await expect(cards.first().locator(".qs-source").first()).toHaveAttribute(
    "href",
    /pull\/7$/,
  );
  await expect(p.locator(".qs-saved")).toHaveCount(1);
  await expect(cards.locator(".qs-source")).toHaveCount(3);
  const pulls = () =>
    p.evaluate(() =>
      (window as any).queries.filter((q: string) => q.includes("is:pr")),
    );
  expect(await pulls()).toHaveLength(2);
  await p.locator(".qs-input button").click();
  await expect(p.locator(".qs-input button")).toBeEnabled();
  await expect(cards).toHaveCount(2);
  expect(await pulls()).toHaveLength(2);
});

test("English recruiter can edit after saving and start fresh without a hidden location", async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.route("https://api.github.com/**", r => r.fulfill({ json: code }));
  await p.route("https://api.crossref.org/**", r => r.fulfill({ json: article }));
  await p.goto("./?lang=en#/");
  await p.getByRole("link", { name: "Find candidates", exact: true }).click();
  const action = (name: string) => p.getByRole("button", { name, exact: true });
  await action("Try an example").click();
  await action("Find people").click();
  await expect(p.locator(".qs-person")).toHaveCount(3);
  const firstCard = p.locator(".qs-person").first();
  const cardTop = () => firstCard.evaluate(el => el.getBoundingClientRect().top + scrollY);
  const beforeSave = await cardTop();
  await action("Shortlist").first().click();
  await expect(p.locator(".qs-results .qs-top a")).toContainText("1");
  expect(await cardTop()).toBe(beforeSave);
  await action("Edit search").click();
  await expect(p.locator("#qs-role")).toBeFocused();
  await p.getByLabel("City", { exact: true }).fill("Sydney");
  await action("New search").click();
  await expect(p.getByLabel("City", { exact: true })).toHaveValue("");
  await expect(p.locator("#qs-role")).toBeFocused();
  await expect(p.locator(".rec-row")).toHaveCount(1);
});

test("Talent pool reset removes the keyword and city filters together", async ({ page: p }) => {
  await p.goto("./?lang=en#/web-recruit");
  await p.locator(".am-tabs").getByText("Talent pool").click();
  await p.getByLabel("Contact name").fill("Sample contact");
  await p.getByRole("button", {name: "Save contact"}).click();
  await p.getByLabel("Find a contact").fill("No match");
  await p.getByLabel("City", {exact: true}).fill("Sydney");
  await p.getByRole("button", {name: "Reset filters"}).click();
  await expect(p.getByLabel("Find a contact")).toHaveValue("");
  await expect(p.getByLabel("City", {exact: true})).toHaveValue("");
  await expect(p.locator("summary").filter({hasText: "Sample contact"})).toBeVisible();
});
