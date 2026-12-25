import { test, expect } from "@playwright/test";
import { createServer } from "node:http";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { extname, resolve } from "node:path";
import { createHash } from "node:crypto";
import { once } from "node:events";

// Both fixture origins serve the same release. Never overwrite dist.
const fixture = "node_modules/.cache/paired-app";

// Real service worker in an isolated Chrome profile, on the Pages subpath.
// The second release changes the entry document; the first upgrade is broken.
test("offline edits, a failed update and a two-window upgrade preserve both workspaces", async ({
  browser,
}) => {
  test.setTimeout(65000);
  const context = await browser.newContext({
    serviceWorkers: "allow",
    locale: "zh-CN",
  });
  let release = "initial";
  let entry = "normal";
  const paths: string[] = [];
  const first = readFileSync(fixture + "/index.html", "utf8");
  const hash = (s: string) => createHash("sha256").update(s).digest("base64");
  const mirrored: string[] = [];
  const mirror = createServer((req, res) => {
    const file = req.url!;
    mirrored.push(file);
    if (req.headers.cookie || req.headers.referer || file.includes("?")) {
      return res.writeHead(400).end();
    }
    res.setHeader("Access-Control-Allow-Origin", "*");
    if (!/^\/assets\/[\w.-]+$/.test(file) || !existsSync(fixture + file))
      return res.writeHead(404).end();
    // Simulate one stale asset on the second CDN. It must never be cached.
    res.end(
      file.includes("eng.traineddata") ? "old" : readFileSync(fixture + file),
    );
  });
  mirror.listen(0, "127.0.0.1");
  await once(mirror, "listening");
  const mirrorURL = "http://127.0.0.1:" + (mirror.address() as any).port + "/";
  const server = createServer((req, res) => {
    const path = new URL(req.url!, "http://localhost").pathname;
    const base = "/applymentor/";
    const file = path.slice(base.length) || "index.html";
    if (!path.startsWith(base) || !/^([\w.-]+\/)*[\w.-]+$/.test(file))
      return res.writeHead(404).end();
    const dir = release === "old" ? process.env.AM_LEGACY_TEST_DIR! : fixture;
    const local = resolve(dir, file);
    paths.push(req.url!);
    // The primary CDN is unreachable for the initial offline packs.
    if (file.endsWith(".bin") && release === "initial")
      return res.writeHead(503).end();
    if (!existsSync(local) || (release === "broken" && file === "library.json"))
      return res.writeHead(404).end();
    const types = {
      ".css": "text/css",
      ".js": "application/javascript",
      ".html": "text/html",
      ".webmanifest": "application/manifest+json",
      ".json": "application/json",
      ".png": "image/png",
      ".svg": "image/svg+xml",
    };
    res.setHeader(
      "Content-Type",
      types[extname(file)] || "application/octet-stream",
    );
    res.setHeader("Cache-Control", "no-store");
    // Simulate a CDN where the new entry appears before the new worker.
    if (file === "index.html" && entry !== "normal") {
      if (entry === "down") return res.writeHead(503).end();
      if (entry === "truncated") return res.end(first.slice(0, 180));
      res.setHeader("Cache-Control", "public, max-age=86400");
      return res.end(first.replace("<head>", '<head><meta name="release" content="'+entry+'">'));
    }
    let worker = "";
    if (file === "sw.js") {
      worker = readFileSync(local, "utf8")
        .replace("https://fangnster.github.io/applymentor/", root)
        .replace("https://applymentor-web.pages.dev/", mirrorURL);
      if (release !== "next" && release !== "broken") return res.end(worker);
    }
    if (release === "next" || release === "broken") {
      const doc = first.replace(
        "<head>",
        '<head><meta name="qa-build" content="' + release + '">',
      );
      if (file === "index.html") return res.end(doc);
      if (file === "sw.js")
        return res.end(
          worker
            .replace(hash(first), hash(doc))
            .replace(
              /,\s*"[^"]+"\);\s*$/,
              "," + JSON.stringify(hash(doc)) + ");",
            ) +
            "\n// " +
            release,
        );
    }
    res.end(readFileSync(local));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const root =
    "http://127.0.0.1:" + (server.address() as any).port + "/applymentor/";
  const seeker = root + "?lang=zh#/web-seeker",
    recruit = root + "?lang=zh#/web-recruit";
  const p = await context.newPage();
  const button = (name: string) => p.getByRole("button", { name, exact: true });
  const mode = p.locator(".am-install");
  const legacy = process.env.AM_LEGACY_TEST_DIR;
  try {
    if (legacy) release = "old";
    await p.goto(seeker);
    await button("粘贴职位").click();
    await p.getByLabel("岗位描述").fill("香港信用分析师\n企业信用风险评估。");
    await button("收藏并准备").click();
    await p.getByLabel("跟进记录").fill("PrivateJobOld");
    await p.goto(recruit);
    await p.getByRole("link", { name: legacy ? "新建寻访岗位" : "新建项目" }).click();
    await p.getByLabel("岗位名称").fill("PrivateRoleOld");
    await p.getByLabel("职位描述或核心要求").fill("vLLM routing");
    await button(legacy ? "创建寻访岗位" : "创建项目").click();
    await p.getByText("凭已有依据直接加入名单").click();
    await p.getByLabel("姓名或代号").fill("PrivateContactOld");
    await p.getByLabel("来源或公开链接").fill("演讲");
    await p.getByLabel("经历原文摘录").fill("推理平台");
    await button("保存并准备联系").click();
    await p.getByLabel("联系话术").fill("PrivateDraftOld");
    await button("保存联系记录").click();
    await expect(
      p.getByText("已保存到此浏览器", { exact: true }),
    ).toBeVisible();
    const lead = p.url();
    if (legacy) {
      // A pre-upgrade worker can only serve its old shell until it receives
      // this release. Activation must not require closing the editor.
      await expect(mode).toHaveAttribute("data-status", "ready", { timeout: 15000 });
      mirrored.length = 0;
      paths.length = 0;
      release = "initial";
      await p.evaluate(async () => { await (await navigator.serviceWorker.ready).update(); });
      await expect.poll(() => p.evaluate(async () => {
        const r = await navigator.serviceWorker.ready;
        return !r.installing && !r.waiting && r.active?.state === "activated" && navigator.serviceWorker.controller === r.active;
      })).toBe(true);
      await expect(p.getByLabel("联系话术")).toHaveValue("PrivateDraftOld");
      await context.setOffline(true);
      await p.reload();
      const entry = await p.locator('script[type="module"][src]').first().getAttribute("src");
      expect(first).toContain(`src="${entry}"`);
      await context.setOffline(false);
    } else {
      await p.reload();
    }
    await expect(mode).toHaveAttribute("data-status", "ready", {
      timeout: 15000,
    });
    await expect(p.getByLabel("联系话术")).toHaveValue("PrivateDraftOld");
    await p.evaluate(async () => {
      await (
        await caches.open("another-project")
      ).put("test", new Response("keep"));
    });
    const models = readdirSync(fixture + "/assets")
      .filter((file) => /traineddata|tesseract-core/.test(file))
      .map((file) => root + "assets/" + file);
    expect(models).toHaveLength(3);
    expect(paths.some((path) => /traineddata|tesseract-core/.test(path))).toBe(
      false,
    );
    const readModels = (page: typeof p) =>
      page.evaluate(
        async (urls) =>
          Promise.all(
            urls.map(async (url) => {
              const response = await fetch(url);
              return (await response.arrayBuffer()).byteLength;
            }),
          ),
        models,
      );
    const pdf = readdirSync(fixture + "/assets").find((name) => /^pdfText-.*\.js$/.test(name))!;
    const reusePDF = legacy && existsSync(resolve(legacy, "assets", pdf));
    expect(mirrored.filter((path) => path.endsWith(".bin"))).toHaveLength(reusePDF ? 1 : 2);
    expect(paths.some((path) => path.endsWith("library.json"))).toBe(false);
    const sizes = await readModels(p);
    expect(mirrored.filter((path) => !path.endsWith(".bin")).sort()).toEqual(
      models.map((m) => "/" + m.slice(root.length)).sort(),
    );
    const fallback = paths.filter((path) =>
      /traineddata|tesseract-core/.test(path),
    );
    expect(fallback).toHaveLength(1);
    expect(fallback[0]).toContain("eng.traineddata");
    expect(sizes.every((size) => size > 100000)).toBeTruthy();
    await context.setOffline(true);
    await expect(readModels(p)).resolves.toEqual(sizes);
    await p.goto(root + "jobs?from=groupmessage");
    await expect(button("联网搜职位")).toBeVisible();
    await expect(p).toHaveURL(root + "jobs?lang=zh#/web-seeker");
    await p.goto(root + "ApplyMentor.html?lang=zh");
    await expect(p).toHaveURL(seeker);
    await p.locator(".am-tabs button").nth(1).click();
    await p.locator(".ws-saved").click();
    await expect(p.getByLabel("跟进记录")).toHaveValue("PrivateJobOld");
    await button("修改简历").click();
    await p.getByLabel("编辑正文").fill("PrivateResumeOffline");
    await p.locator('[data-topic="resume"]').click();
    await expect(p.locator(".am-exercise")).toContainText("债务到期表");
    await p.keyboard.press("Escape");
    await expect(p.getByLabel("编辑正文")).toHaveValue("PrivateResumeOffline");
    await button("面试准备").click();
    await p.getByLabel("我的回答").fill("PrivateAnswerOffline");
    const other = await context.newPage();
    await other.goto(lead);
    await expect(other.getByLabel("联系话术")).toHaveValue("PrivateDraftOld");
    await other.getByLabel("联系话术").fill("PrivateDraftOffline");
    await other.locator('[data-topic="outreach"]').click();
    await expect(other.locator(".am-sample")).toContainText("[称呼]");
    await other.keyboard.press("Escape");
    await expect(other.getByLabel("联系话术")).toHaveValue("PrivateDraftOffline");
    await other.getByLabel("下次跟进日期").fill("2030-04-01");
    await other.getByRole("button", { name: "保存联系记录" }).click();
    await expect(other.getByText("联系记录已保存，未发送消息。")).toBeVisible();
    await other.reload();
    await expect(other.getByLabel("联系话术")).toHaveValue(
      "PrivateDraftOffline",
    );
    await other.getByLabel("联系话术").fill("PrivateUnsaved");
    const keys = await p.evaluate(async () =>
      (await caches.keys()).filter((k) => k.startsWith("applymentor-static:")),
    );
    expect(keys.length).toBe(legacy ? 2 : 1);
    // No worker update, no manual reload command in app code, no closed tabs.
    const preview = await context.newPage();
    await context.setOffline(false);
    entry = "v2";
    const address = root + "?lang=en&note=PrivateQuery#/web-recruit/sourcing";
    await preview.goto(address);
    const marker = preview.locator('meta[name="release"]');
    await expect(marker).toHaveAttribute("content", "v2");
    entry = "v3";
    await preview.reload();
    await expect(marker).toHaveAttribute("content", "v3");
    await expect(preview).toHaveURL(address);
    for (entry of ["down", "truncated"]) {
      await preview.reload();
      await expect(preview.locator("#qs-role")).toBeVisible();
      await expect(marker).toHaveCount(0);
    }
    entry = "normal";
    await preview.close();
    await context.setOffline(true);
    const before = paths.filter((x) => x.endsWith("library.json")).length;
    release = "broken";
    await context.setOffline(false);
    await expect
      .poll(() => paths.filter((x) => x.endsWith("library.json")).length)
      .toBeGreaterThan(before);
    await expect
      .poll(() =>
        p.evaluate(
          async () => !(await navigator.serviceWorker.ready).installing,
        ),
      )
      .toBeTruthy();
    await expect(mode).toHaveAttribute("data-status", "ready");
    await context.setOffline(true);
    await p.reload();
    await expect(mode).toHaveAttribute("data-status", "ready");
    await expect(p.locator("meta[name=qa-build]")).toHaveCount(0);
    // A single ordinary refresh must reach a fresh release even if the
    // browser hasn't checked for a worker update yet. Keep the other tab open.
    release = "next";
    await context.setOffline(false);
    await p.reload();
    await expect(p.locator("meta[name=qa-build]")).toHaveAttribute("content","next");
    await expect.poll(() => p.evaluate(async () => {
      const names = (await caches.keys()).filter(k=>k.startsWith("applymentor-static:"));
      const r = await navigator.serviceWorker.ready;
      const doc = await caches.match(new URL("./", location.href).href,{cacheName:names.at(-1)});
      return !r.installing && !r.waiting && r.active?.state==="activated" &&
        (await doc?.text())?.includes('name="qa-build" content="next"');
    }), {timeout:15000}).toBe(true);
    await context.setOffline(true);
    await p.reload();
    await expect(p.locator("meta[name=qa-build]")).toHaveAttribute("content","next");
    await expect(other.getByLabel("联系话术")).toHaveValue("PrivateUnsaved");
    await p.close();
    await expect(other.locator("meta[name=qa-build]")).toHaveCount(0);
    await other.close();
    const after = await context.newPage();
    await context.setOffline(true);
    await after.goto(lead);
    await expect(after.locator("meta[name=qa-build]")).toHaveAttribute(
      "content",
      "next",
    );
    await expect(after.getByLabel("联系话术")).toHaveValue(
      "PrivateDraftOffline",
    );
    await expect(after.getByLabel("下次跟进日期")).toHaveValue("2030-04-01");
    await after.goto(root + "ApplyMentor-Recruiter?lang=zh");
    await expect(after).toHaveURL(root + "?lang=zh#/web-recruit");
    await after.goto(root + "index.html?lang=en#/web-seeker");
    await after.reload();
    await expect(after.locator("html")).toHaveAttribute("lang", "en");
    await expect(readModels(after)).resolves.toEqual(sizes);
    const snapshot = await after.evaluate(async () => {
      const keys = await caches.keys();
      const app = keys.filter((k) => k.startsWith("applymentor-static:"));
      const urls = (await (await caches.open(app.at(-1)!)).keys()).map((r) => r.url);
      return {
        keys,
        urls,
        jobs: localStorage.getItem("applymentor.web.jobseeker.v1"),
      };
    });
    expect(snapshot.jobs).toContain("PrivateResumeOffline");
    expect(snapshot.jobs).toContain("PrivateAnswerOffline");
    expect(snapshot.keys).toContain("another-project");
    expect(snapshot.keys.filter(k=>k.startsWith("applymentor-static:"))).toHaveLength(2);
    if(legacy) expect(snapshot.keys).not.toContain(keys[0]);
    expect(
      snapshot.urls.every(
        (url) =>
          url.startsWith(root) && !url.includes("?") && !url.includes("api/"),
      ),
    ).toBeTruthy();
    expect(paths.join(" ")).not.toContain("Private");
  } finally {
    await context.close();
    mirror.closeAllConnections();
    mirror.close();
    server.closeAllConnections();
    server.close();
  }
});

for (const stalled of [true,false])
test("a broken entry script recovers on the original site with " + (stalled?"stalled":"healthy")+" pack downloads", async ({
  browser,
}) => {
  test.setTimeout(35000);
  const requests: string[] = [];
  const mirror = createServer((req, res) => {
    const path = req.url!;
    requests.push(path);
    res.setHeader("Access-Control-Allow-Origin", "*");
    if (
      !/^\/assets\/offline-[a-f0-9]+\.bin$/.test(path) ||
      req.headers.referer ||
      req.headers.cookie
    )
      return res.writeHead(403).end();
    res.end(readFileSync(fixture + path));
  });
  mirror.listen(0, "127.0.0.1");
  await once(mirror, "listening");
  const peer = "http://127.0.0.1:" + (mirror.address() as any).port + "/";
  const origin = createServer((req, res) => {
    const path = new URL(req.url!, "http://localhost").pathname.slice(
      "/applymentor/".length,
    );
    if (path === "sw.js") {
      res.setHeader("Content-Type", "application/javascript");
      return res.end(
        readFileSync(fixture + "/sw.js", "utf8")
          .replace("https://fangnster.github.io/applymentor/", root)
          .replace("https://applymentor-web.pages.dev/", peer),
      );
    }
    if (!path) {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.end(readFileSync(fixture + "/index.html"));
    }
    // A stalled origin must not delay the other download.
    if (path.endsWith(".bin")) {
      if (!stalled) res.end(readFileSync(fixture + "/" + path));
      return;
    }
    res.writeHead(503).end();
  });
  origin.listen(0, "127.0.0.1");
  await once(origin, "listening");
  const root =
    "http://127.0.0.1:" + (origin.address() as any).port + "/applymentor/";
  const ctx = await browser.newContext({ serviceWorkers: "allow" });
  try {
    const p = await ctx.newPage();
    const address = root + "?lang=zh&private=SecretTest#/web-seeker";
    await p.goto(address, { waitUntil: "commit" });
    await expect(p.getByLabel("职位关键词")).toBeVisible({ timeout: 12000 });
    await expect(p).toHaveURL(address);
    if (!stalled) await p.waitForTimeout(900);
    expect(requests).toHaveLength(stalled ? 2 : 0);
    expect(
      requests.every((url) => /^\/assets\/offline-[a-f0-9]+\.bin$/.test(url)),
    ).toBeTruthy();
    await ctx.setOffline(true);
    await p.goto(root + "?lang=en#/web-recruit");
    await expect(p.locator(".am-tabs")).toBeVisible();
    expect(new URL(p.url()).origin).toBe(new URL(root).origin);
  } finally {
    await ctx.close();
    for (const server of [origin, mirror]) {
      server.closeAllConnections();
      server.close();
    }
  }
});
