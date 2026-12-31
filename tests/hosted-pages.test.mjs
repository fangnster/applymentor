import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { build, destination } from "../scripts/hosted-pages.mjs";

const home = "https://applymentor-web.pages.dev/";
const base = "https://fangnster.github.io/applymentor/";
const cases = [
  ["", ""],
  ["?lang=en&utm_source=site#/web-seeker", "?lang=en&utm_source=site#/web-seeker"],
  ["?lang=zh#/web-recruit", "?lang=zh#/web-recruit"],
  ["?jobs=zh&utm_source=group", "?lang=zh&utm_source=group#/web-seeker"],
  ["recruit-en.html", "?lang=en#/web-recruit"],
  ["recruit-zh.html", "?lang=zh#/web-recruit"],
  ["jobs.html?lang=en", "?lang=en#/web-seeker"],
  ["ApplyMentor-Recruiter.html?lang=zh#/web-recruit/projects", "?lang=zh#/web-recruit/projects"],
  ["pricing-zh.html#refunds", "pricing-zh.html?lang=zh#refunds"],
  ["job-search-en.html?utm_source=github", "job-search-en.html?lang=en&utm_source=github"],
  ["?url=https://example.org&email=discarded#unrelated", ""],
  ["?utm_source=user%40example.org#//example.org", ""],
];
test("published bookmarks retain only language, known routes and campaign names", () => {
  const dir = mkdtempSync(join(tmpdir(), "public-shortcuts-"));
  try {
    const out = join(dir, "site");
    build(out);
    for (const [route, expected] of cases) {
      const file = new URL(route, base).pathname.split("/").pop() || "index.html";
      const html = readFileSync(join(out, file), "utf8");
      const name = file.replace(/\.html$/, "");
      assert.equal(destination(home, name, base + route), home + expected);
      assert.ok(html.includes(destination.toString()));
      assert.ok(html.includes("location.replace(next)"));
      // Previously installed workers only accept complete root documents.
      assert.match(html, /^<!doctype html>/i);
      assert.match(html, /id="root"/);
      assert.match(html, /<\/html>\s*$/i);
      assert.ok(!html.includes("localStorage"));
    }
    assert.ok(readdirSync(out).every(f => f.endsWith(".html") || f === "sw.js"));
    assert.ok(!/delete|clear/.test(readFileSync(join(out, "sw.js"), "utf8")));
  } finally {
    rmSync(dir, { recursive: true });
  }
});

if (process.env.CHECK_HOSTED_PAGES === "yes") {
  test("the hosted shortcuts open the same online edition in both languages", async () => {
    const { chromium } = await import("@playwright/test");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ serviceWorkers: "block" });
      await page.addInitScript(() => Object.defineProperty(navigator, "globalPrivacyControl", {value:true}));
      let count = 0;
      await page.route(/\/(?:v1\/usage|usage-counts)(?:\?|$)/, route => {count++;return route.abort();});
      for (const [route, expected] of cases.slice(1, 7)) {
        await page.goto(base + route, {waitUntil:"commit"});
        await page.waitForURL(url => url.origin === new URL(home).origin);
        await page.locator("#signin").waitFor();
        const lang = new URL(home + expected).searchParams.get("lang");
        assert.equal(await page.locator("html").getAttribute("lang").then(s=>s.slice(0,2)), lang);
        assert.equal(new URL(page.url()).searchParams.get("utm_source"), new URL(home + expected).searchParams.get("utm_source"));
      }
      assert.equal(count, 0);
    } finally { await browser.close(); }
  });
}
