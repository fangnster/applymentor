import { test, expect } from "@playwright/test";

// Both fixture origins serve the same release. Never overwrite dist.
const fixture = "node_modules/.cache/paired-app";

const main = "https://fangnster.github.io/applymentor/";
const backup = "https://applymentor-web.pages.dev/";
for (const [role, base, peer] of [
  ["recruit", main, backup],
  ["recruit", backup, main],
  ["jobs", backup, main],
]) {
  test(
    "same origin and private records survive a faster peer: " + base + role,
    async ({ page, context }) => {
      const external: string[] = [],
        errors: string[] = [];
      const url =
        base +
        role +
        (base === main ? ".html" : "") +
        "?lang=zh&utm_source=class";
      const packFirst = base === main && role === "recruit";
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
          if (req.url() === peer + "live/board-jobs.json")
            return r.fulfill({ status: 204 });
          external.push(req.url());
          expect(req.url().slice(peer.length)).toMatch(
            /^assets\/start-[a-f0-9]{24}\.bin$/,
          );
        }
        if (req.isNavigationRequest())
          return r.fulfill({ path: fixture + "/" + role + ".html" });
        if (!/^assets\/[\w.-]+$/.test(asset)) return r.fulfill({ status: 204 });
        if (
          !remote &&
          slow &&
          (packFirst
            ? asset.startsWith("assets/start-")
            : role === "jobs"
              ? asset.startsWith("assets/WebSeeker-")
              : asset.startsWith("assets/Recruiter-"))
        )
          return;
        return r.fulfill({
          path: fixture + "/" + asset,
          headers: { "access-control-allow-origin": "*" },
        });
      });
      await page.goto(url);
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      if (role === "recruit") {
        await page.getByRole("link", { name: "新建项目" }).first().click();
        await page.getByLabel("岗位名称").fill("PrivateRole");
        await page.getByLabel("职位描述或核心要求").fill("vLLM routing");
        await button("创建项目").click();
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
      await expect(page.locator('head script[src^="blob:"]')).toHaveCount(packFirst ? 1 : 0);
      const files = await page.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .map((e) => e.name)
          .filter((name) =>
            /\/assets\/(start-|WebSeeker-|Recruiter-|index-)/.test(name),
          ),
      );
      expect(files.some((f) => f.includes("/start-"))).toBe(packFirst);
      expect(new Set(files).size).toBe(files.length);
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
      return r.fulfill({ path: fixture + "/index.html" });
    if (url.includes("/assets/start-")) {
      attempts.push(url);
      return r.fulfill({
        body: "wrong version",
        headers: { "access-control-allow-origin": "*" },
      });
    }
    const path = url.slice(main.length);
    if (/^assets\/[\w.-]+$/.test(path))
      return r.fulfill({ path: fixture + "/" + path });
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
      return r.fulfill({ path: fixture + "/index.html" });
    const path = url.slice(main.length);
    if (url.startsWith(main) && /^assets\/[\w.-]+$/.test(path))
      return r.fulfill({ path: fixture + "/" + path });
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
      return r.fulfill({ path: fixture + "/index.html" });
    if (url.includes("assets/start-")) {
      requests.push(url);
      await new Promise((resolve) => setTimeout(resolve, 650));
    }
    const path = url.slice(main.length);
    if (url.startsWith(main) && /^assets\/[\w.-]+$/.test(path))
      return r.fulfill({ path: fixture + "/" + path });
    return r.fulfill({ status: 204 });
  });
  await page.goto(main + "?lang=en#/web-recruit");
  await expect(page.locator("#qs-role")).toBeVisible();
  expect(requests).toHaveLength(1);
  expect(requests[0].startsWith(main)).toBe(true);
  await expect(page.locator('head script[src^="blob:"]')).toHaveCount(1);
});

test("slow packs give the original modules a chance without racing a second mount", async ({
  page,
}) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let release!: () => void;
  const wait = new Promise<void>((done) => {
    release = done;
  });
  await page.route("**/*", async (r) => {
    const req = r.request();
    if (req.isNavigationRequest()) return r.fulfill({ path: fixture + "/jobs.html" });
    const file = new URL(req.url()).pathname.replace(/^\/(applymentor\/)?/, "");
    if (!/^assets\/[\w.-]+$/.test(file)) return r.fulfill({ status: 204 });
    if (file.startsWith("assets/start-")) {
      requests.push(req.url());
      await wait;
    }
    await r.fulfill({
      path: fixture + "/" + file,
      headers: { "access-control-allow-origin": "*" },
    });
  });
  await page.goto(main + "jobs.html", { waitUntil: "commit" });
  await page.locator("#job-draft").fill("上海推理优化");
  await expect(page.locator(".ws-query input").first()).toHaveValue(
    "上海推理优化",
    {
      timeout: 3600,
    },
  );
  expect(requests).toHaveLength(2);
  await page.locator(".ws-query input").first().fill("编辑中的岗位");
  release();
  await page.waitForLoadState("load");
  await expect(page.locator(".ws-query input").first()).toHaveValue(
    "编辑中的岗位",
  );
  await expect(page.locator('head script[src^="blob:"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const guide of ["job-search-zh", "recruiting-en"]) {
  test(
    "guide warms only its public document and matching pack: " + guide,
    async ({ page }) => {
      const zh = guide.endsWith("zh");
      const requests: string[] = [];
      await page
        .context()
        .addCookies([{ url: main, name: "private", value: "keep" }]);
      await page.route("**/*", async (r) => {
        const req = r.request();
        if (req.isNavigationRequest())
          return r.fulfill({ path: fixture + "/" + guide + ".html" });
        if (req.url().includes("assets/start-")) {
          const headers = await req.allHeaders();
          expect(headers.cookie).toBeUndefined();
          expect(headers.referer).toBeUndefined();
          expect(req.url().startsWith(main)).toBe(true);
          const path = req.url().slice(main.length);
          expect(path).toMatch(/^assets\/start-[a-f0-9]{24}\.bin$/);
          requests.push(path);
          return r.fulfill({ path: fixture + "/" + path });
        }
        return r.fulfill({ status: 204 });
      });
      await page.goto(main + guide + ".html?private=discard#secret");
      await page.locator("a.try").focus();
      const warm = page.locator('link[rel="prefetch"]');
      await expect(warm).toHaveCount(1);
      await expect(warm).toHaveJSProperty(
        "href",
        main + "?lang=" + (zh ? "zh" : "en"),
      );
      await expect(warm).toHaveAttribute("referrerpolicy", "no-referrer");
      await expect.poll(() => requests.length).toBe(1);
      const { readFileSync } = await import("node:fs");
      expect(
        readFileSync(fixture + "/" + (zh ? "jobs" : "recruit-en") + ".html", "utf8"),
      ).toContain(requests[0]);
      await expect(page.locator("#startup")).toHaveCount(0);
      await page.addInitScript(() =>
        Object.defineProperty(navigator, "connection", {
          value: { saveData: true },
        }),
      );
      await page.reload();
      await page.locator("a.try").focus();
      await expect(warm).toHaveCount(0);
      expect(requests).toHaveLength(1);
    },
  );
}

test("backup seeker campaign and legacy links warm only the job search files", async ({
  page,
}) => {
  const requests: string[] = [];
  await page.route("**/*", (r) => {
    const url = r.request().url();
    if (r.request().isNavigationRequest())
      return r.fulfill({ path: fixture + "/index.html" });
    const path = url.slice(backup.length);
    if (url.startsWith(backup) && /^assets\/[\w.-]+$/.test(path)) {
      requests.push(path);
      return r.fulfill({ path: fixture + "/" + path });
    }
    return r.fulfill({ status: 204 });
  });
  for (const entry of ["?lang=zh&utm_source=class#/web-seeker", "?jobs=zh"]) {
    requests.length = 0;
    await page.goto(backup + entry);
    await expect(page.locator(".ws-query input").first()).toBeVisible();
    expect(requests.some((f) => /WebSeeker-.*\.css/.test(f))).toBe(true);
    expect(requests.filter((f) => /WebSeeker-.*\.js/.test(f))).toHaveLength(1);
    expect(requests.some((f) => /Recruiter-|start-/.test(f))).toBe(false);
  }
});

test("mirror recruiter module stalls and peer failure recover through the local pack", async ({
  page,
}) => {
  const sources: string[] = [];
  let release!: () => void;
  const gate = new Promise<void>((done) => {
    release = done;
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", async (r) => {
    const req = r.request();
    if (req.isNavigationRequest())
      return r.fulfill({ path: fixture + "/recruit.html" });
    const url = req.url();
    if (url.startsWith(main)) {
      expect(url).toMatch(/\/assets\/start-[a-f0-9]{24}\.bin$/);
      sources.push("peer");
      return r.abort();
    }
    const path = url.slice(backup.length);
    if (!/^assets\/[\w.-]+$/.test(path)) return r.fulfill({ status: 204 });
    if (path.startsWith("assets/Recruiter-") && path.endsWith(".js"))
      await gate;
    if (path.startsWith("assets/start-")) sources.push("local");
    return r.fulfill({ path: fixture + "/" + path });
  });
  try {
    await page.goto(backup + "recruit", { waitUntil: "commit" });
    await page.locator("#recruit-draft").fill("上海推理优化");
    await expect(page.locator("#qs-role")).toHaveValue("上海推理优化");
    expect(sources).toEqual(["peer", "local"]);
    await page.locator("#qs-role").fill("编辑中的岗位");
  } finally {
    release();
  }
  await page.waitForLoadState("load");
  await expect(page.locator("#qs-role")).toHaveValue("编辑中的岗位");
  await expect(page.locator('head script[src^="blob:"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("a late peer pack rescues the main recruiter when both local paths stall", async ({ page }) => {
  await page.route("**/*", async (r) => {
    const req = r.request();
    if (req.isNavigationRequest()) return r.fulfill({ path: fixture + "/recruit.html" });
    const url = req.url();
    if (url.startsWith(backup)) {
      const file = url.slice(backup.length);
      expect(file).toMatch(/^assets\/start-[a-f0-9]{24}\.bin$/);
      await new Promise((done) => setTimeout(done, 3850));
      return r.fulfill({
        path: fixture + "/" + file,
        headers: { "access-control-allow-origin": "*" },
      });
    }
    const file = url.slice(main.length);
    if (file.startsWith("assets/start-") || /^assets\/Recruiter-.*\.js$/.test(file)) return;
    if (/^assets\/[\w.-]+$/.test(file)) return r.fulfill({ path: fixture + "/" + file });
    return r.fulfill({ status: 204 });
  });
  await page.goto(main + "recruit.html", { waitUntil: "commit" });
  await page.locator("#recruit-draft").fill("上海大模型");
  await expect(page.locator("#qs-role")).toHaveValue("上海大模型", { timeout: 6500 });
  await expect(page.locator('head script[src^="blob:"]')).toHaveCount(1);
});

test("guides keep the chosen origin and offer the other site, including with Data Saver", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "connection", {
    value: { saveData: true },
  }));
  await page.route("**/*", r => {
    const name = new URL(r.request().url()).pathname.split("/").pop();
    if (/^(job-search|recruiting)-(en|zh)\.html$/.test(name!))
      return r.fulfill({ path: fixture + "/" + name });
    return r.fulfill({ status: 204 });
  });
  for (const host of [main, backup]) {
    for (const [file, target] of [
      ["recruiting-zh", "recruit"],
      ["recruiting-en", "recruit-en"],
      ["job-search-zh", "jobs"],
      ["job-search-en", "?lang=en#/web-seeker"],
    ]) {
      await page.goto(host + file + ".html?private=discard#secret");
      const other = host === main ? backup : main;
      const suffix = other === main && !target.startsWith("?") ? ".html" : "";
      await expect(page.locator("a.alternate")).toHaveJSProperty("href", other + target + suffix);
      await expect(page.locator("a.alternate")).toHaveAttribute("rel", "noreferrer");
      const primary = await page.locator("a.try").evaluate((a: HTMLAnchorElement) => a.href);
      expect(primary.startsWith(host)).toBe(true);
    }
  }
});

test("direct main job links use one verified pack and keep details out of search", async ({page}) => {
  const requests: string[] = [];
  await page.route("**/*", r => {
    if (r.request().isNavigationRequest()) return r.fulfill({ path: fixture + "/jobs.html" });
    const path = r.request().url().slice(main.length);
    if (!/^assets\/[\w.-]+$/.test(path)) return r.fulfill({status:204});
    requests.push(path);
    return r.fulfill({path:fixture + "/"+path});
  });
  await page.goto(main + "jobs.html");
  await expect(page.locator(".ws-query input").first()).toBeVisible();
  expect(requests.filter(x => x.includes("start-"))).toHaveLength(1);
  expect(requests.some(x => /\/(WebSeeker|SeekerJobs|seekerReview|index)-/.test(x))).toBe(false);
  await page.locator(".am-tabs button").nth(1).click();
  await expect(page.getByRole("heading", {name:"我的职位", exact:true})).toBeVisible();
});

for (const lang of ["zh", "en"]) {
  test("main recruiter starts from one verified local pack · " + lang, async ({ page }) => {
    const file = lang === "zh" ? "recruit.html" : "recruit-en.html";
    const assets: string[] = [];
    await page.route("**/*", (r) => {
      const req = r.request();
      if (req.isNavigationRequest()) return r.fulfill({ path: fixture + "/" + file });
      const name = req.url().slice(main.length);
      if (!/^assets\/[\w.-]+$/.test(name)) return r.fulfill({ status: 204 });
      if (/^assets\/(start|index|Recruiter)-/.test(name)) assets.push(name);
      if (name.startsWith("assets/start-")) {
        expect(req.headers().referer).toBeUndefined();
      }
      return r.fulfill({ path: fixture + "/" + name });
    });
    await page.goto(main + file);
    await page.getByRole("button", {
      name: lang === "zh" ? "填入示例岗位" : "Try an example",
    }).click();
    await expect(page.locator(".qs-input button[type=submit]")).toBeEnabled();
    expect(assets).toEqual([expect.stringMatching(/^assets\/start-[a-f0-9]{24}\.bin$/)]);
  });
}

test("stalled recruiter packs use ordinary modules without resetting the draft", async ({page}) => {
  const stalled: string[] = [];
  await page.route("**/*", (r) => {
    const req = r.request();
    if (req.isNavigationRequest()) return r.fulfill({path: fixture + "/recruit.html"});
    if (req.url().includes("/assets/start-")) {
      stalled.push(new URL(req.url()).origin);
      return;
    }
    const file = req.url().slice(main.length);
    if (/^assets\/[\w.-]+$/.test(file)) return r.fulfill({path: fixture + "/" + file});
    return r.fulfill({status: 204});
  });
  await page.goto(main + "recruit.html", {waitUntil: "commit"});
  await page.locator("#recruit-draft").fill("推理优化岗位");
  await expect(page.locator("#qs-role")).toHaveValue("推理优化岗位");
  expect(stalled).toEqual([main,backup].map(base => new URL(base).origin));
  await expect(page.locator('head script[src^="blob:"]')).toHaveCount(0);
  await expect(page.locator(".qs-form")).toHaveCount(1);
});

for (const role of ["jobs", "recruit"]) {
  test(
    "late mirror keeps the parallel seeker path and uses a single recruiter pack: " +
      role,
    async ({ page }) => {
      const local: string[] = [];
      await page.route("**/*", async (route) => {
        const req = route.request();
        if (req.isNavigationRequest()) {
          await new Promise((resolve) => setTimeout(resolve, 1300));
          return route.fulfill({ path: fixture + "/" + role + ".html" });
        }
        // Keep the peer pending. An immediate failure intentionally starts
        // the local rescue pack, even on a native-first seeker navigation.
        if (req.url().startsWith(main + "assets/start-")) return;
        if (!req.url().startsWith(backup)) return route.abort();
        const file = req.url().slice(backup.length);
        if (!/^assets\/[\w.-]+$/.test(file))
          return route.fulfill({ status: 204 });
        local.push(file);
        return route.fulfill({ path: fixture + "/" + file });
      });
      await page.goto(backup + role);
      const field = page
        .locator(role === "jobs" ? ".ws-live input[type=search]" : "#qs-role")
        .first();
      await expect(field).toBeEditable();
      const packs = local.filter((s) => s.startsWith("assets/start-"));
      if (role === "jobs") {
        expect(packs).toHaveLength(0);
        expect(local.some((s) => /WebSeeker-.*\.js/.test(s))).toBe(true);
      } else {
        expect(packs).toHaveLength(1);
        expect(local.some((s) => /Recruiter-.*\.js/.test(s))).toBe(false);
      }
    },
  );
}

// The default release must not treat a different installation as a mirror.
for (const [role, field] of [["jobs", ".ws-live"], ["recruit", "#qs-role"]]) {
  test("standalone build loads without a peer: " + role, async ({page}) => {
    const packs: string[] = [];
    await page.route("**/*", async route => {
      const request = route.request();
      const url = request.url();
      if (request.isNavigationRequest())
        return route.fulfill({path:"dist/" + role + ".html"});
      if (/\/assets\/start-/.test(url)) packs.push(url);
      const name = url.slice(main.length);
      if (url.startsWith(main) && /^assets\/[\w.-]+$/.test(name))
        return route.fulfill({path:"dist/" + name});
      return route.fulfill({status:204});
    });
    await page.goto(main + role + ".html");
    await expect(page.locator(field)).toBeVisible();
    expect(packs).toEqual([]);
    await expect(page.locator('head script[src^="blob:"]')).toHaveCount(0);
  });
}
