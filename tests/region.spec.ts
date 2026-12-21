import { expect, test, type Page } from "@playwright/test";
import { existsSync } from "node:fs";

const github = "https://fangnster.github.io/applymentor/";
const cloudflare = "https://applymentor-web.pages.dev/";
const links = ".am-role a.primary";
test.use({ timezoneId: "Asia/Shanghai" });

async function preview(page: Page, marker = "a".repeat(40)) {
  const probes: string[] = [];
  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const root = [github, cloudflare].find((site) => req.url().startsWith(site));
    if (!root) return route.abort();
    let name = url.pathname.slice(new URL(root).pathname.length);
    const headers = { "access-control-allow-origin": "*" };
    if (name === "published-commit.txt") {
      probes.push(req.url());
      const h = await req.allHeaders();
      expect(h.referer || h.cookie).toBeFalsy();
      if (marker === "blocked") return route.abort();
      if (marker === "slow") await new Promise((r) => setTimeout(r, 2850));
      return route.fulfill({
        body: marker === "slow" ? "a".repeat(40) : marker,
        headers,
      });
    }
    if (name === "blank")
      return route.fulfill({
        contentType: "text/html",
        body: "<!doctype html><title>Fixture</title>",
      });
    if (!name) name = "index.html";
    if (!name.includes(".")) name += ".html";
    if (!existsSync("dist/" + name)) return route.abort();
    return route.fulfill({ path: "dist/" + name, headers });
  });
  return probes;
}

test("mainland home offers both workspaces without moving the current page", async ({
  page,
}) => {
  const probes = await preview(page);
  const home = github + "?lang=zh&utm_source=class#/";
  await page.goto(home);
  await expect(page.locator(links).first()).toHaveAttribute(
    "href",
    cloudflare + "recruit?utm_source=class",
  );
  await expect(page.locator(links).last()).toHaveAttribute(
    "href",
    cloudflare + "jobs?utm_source=class",
  );
  await expect(
    page.locator(".am-mainnav a[href^='https://applymentor-web.pages.dev/']"),
  ).toHaveCount(2);
  await expect(
    page.locator(".am-choices a:not(.primary)").first(),
  ).toHaveAttribute("href", cloudflare + "recruiting-zh?utm_source=class");
  expect(page.url()).toBe(home);
  expect(probes).toEqual([cloudflare + "published-commit.txt"]);
  await page.getByRole("button", { name: "留在本站" }).click();
  await expect(page.locator(links).first()).toHaveAttribute(
    "href",
    "#/web-recruit",
  );
  await expect(page.locator(links).last()).toHaveAttribute(
    "href",
    "#/web-seeker",
  );
  await page.locator(".am-choices a:not(.primary)").first().click();
  await expect(page.locator("a.try")).toHaveAttribute(
    "href",
    github + "?lang=zh&utm_source=class#/web-recruit",
  );
  expect(probes).toHaveLength(1);
});
for (const [timezoneId, lang, dest] of [
  ["Europe/London", "en", "recruit-en"],
  ["Asia/Hong_Kong", "zh", "recruit"],
]) {
  test.describe(timezoneId, () => {
    test.use({ timezoneId });
    test("overseas visitors see Cloudflare independent of UI language", async ({
      page,
    }) => {
      await preview(page);
      await page.goto(github + "?lang=" + lang + "&utm_source=unknown");
      await expect(page.locator(links).first()).toHaveAttribute(
        "href",
        cloudflare + dest,
      );
      await expect(page.locator(links).last()).toHaveAttribute(
        "href",
        cloudflare + "jobs" + (lang === "en" ? "?lang=en" : ""),
      );
      await page.locator(links).first().click();
      await expect(page.locator("#qs-role")).toBeEditable();
      expect(page.url()).toContain(cloudflare + dest + "?lang=" + lang);
    });
  });
}
test("preserve local, legacy, session and IndexedDB-only users", async ({
  page,
}) => {
  const probes = await preview(page);
  await page.goto(github + "blank");
  for (const key of [
    "applymentor.web.seeker.lastSearch.v1",
    "applytrellis:legacy",
    "applymentor.session",
  ]) {
    await page.evaluate(
      (k) =>
        (k.endsWith("session") ? sessionStorage : localStorage).setItem(
          k,
          "fixture",
        ),
      key,
    );
    await page.goto(github + "?lang=zh");
    await expect(page.locator(links).first()).toHaveAttribute(
      "href",
      "#/web-recruit",
    );
    expect(
      await page.evaluate((k) => {
        const s = k.endsWith("session") ? sessionStorage : localStorage;
        const v = s.getItem(k);
        s.removeItem(k);
        return v;
      }, key),
    ).toBe("fixture");
  }
  await page.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      const r = indexedDB.open("applymentor.web.recruiter.v1", 1);
      r.onupgradeneeded = () =>
        r.result.createObjectStore("test").put("existing", "key");
      r.onsuccess = () => {
        r.result.close();
        resolve();
      };
      r.onerror = () => reject(r.error);
    });
  });
  await page.goto(github + "recruiting-zh.html");
  await page.waitForTimeout(200);
  expect(probes).toEqual([]);
  expect(
    await page.evaluate(
      async () =>
        new Promise((resolve) => {
          const r = indexedDB.open("applymentor.web.recruiter.v1");
          r.onsuccess = () => {
            const v = r.result
              .transaction("test")
              .objectStore("test")
              .get("key");
            v.onsuccess = () => resolve(v.result);
          };
        }),
    ),
  ).toBe("existing");
});
for (const marker of ["blocked", "<html>SPA fallback</html>", "slow"]) {
  test(
    "local workspace is usable while peer is " + marker,
    async ({ page }) => {
      const probes = await preview(page, marker);
      await page.goto(github + "?lang=zh");
      await expect(page.locator(links).first()).toHaveAttribute(
        "href",
        "#/web-recruit",
      );
      await expect.poll(() => probes.length).toBe(1);
      await page.waitForTimeout(marker === "slow" ? 3050 : 120);
      await expect(page.locator(links).first()).toHaveAttribute(
        "href",
        "#/web-recruit",
      );
    },
  );
}
test("direct links, unknown parameters, installed apps and unavailable storage stay local", async ({
  page,
}) => {
  const probes = await preview(page);
  for (const url of [
    "?lang=zh&other=secret",
    "?lang=en#/web-seeker",
    "recruit.html",
    "?lang=zh#/web-recruit",
  ]) {
    await page.goto(github + url);
    await page.waitForTimeout(120);
    expect(page.url()).toContain(github);
  }
  await page.addInitScript(() =>
    Object.defineProperty(indexedDB, "databases", { value: undefined }),
  );
  await page.goto(github + "?lang=zh");
  await expect(page.locator(links).first()).toHaveAttribute(
    "href",
    "#/web-recruit",
  );
  expect(probes).toEqual([]);
});
test("standalone and existing guides keep their original site", async ({
  page,
}) => {
  const probes = await preview(page);
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "standalone", { value: true }),
  );
  await page.goto(github + "job-search-zh.html");
  await expect(page.locator("a.try")).toHaveAttribute(
    "href",
    "./?lang=zh#/web-seeker",
  );
  expect(probes).toEqual([]);
});
test("guide recommendation preserves the local option and known sources only", async ({
  page,
}) => {
  await preview(page);
  for (const topic of ["job-search", "recruiting"])
    for (const lang of ["zh", "en"]) {
      await page.goto(github + topic + "-" + lang + ".html?utm_source=github");
      await expect(page.locator("a.try")).toHaveAttribute(
        "href",
        /^https:\/\/applymentor-web\.pages\.dev\/.*utm_source=github/,
      );
      await expect(page.locator("a.alternate")).toHaveText(
        lang === "zh" ? "留在本站" : "Stay on this site",
      );
      expect(
        await page
          .locator("a.alternate")
          .evaluate((a: HTMLAnchorElement) => a.href),
      ).toBe(
        github +
          "?lang=" +
          lang +
          "&utm_source=github#/web-" +
          (topic === "job-search" ? "seeker" : "recruit"),
      );
    }
});

test("a late recommendation cannot move a focused button", async ({ page }) => {
  let release!: () => void;
  const waiting = new Promise<void>((r) => {
    release = r;
  });
  await preview(page);
  await page.route("**/published-commit.txt", async (route) => {
    await waiting;
    await route.fallback();
  });
  await page.goto(github + "?lang=zh", { waitUntil: "domcontentloaded" });
  await page.locator(links).first().focus();
  release();
  await page.waitForTimeout(220);
  await expect(page.locator(links).first()).toHaveAttribute(
    "href",
    "#/web-recruit",
  );
});

test("same region and offline or controlled clients never probe", async ({
  page,
}) => {
  const probes = await preview(page);
  await page.goto(cloudflare + "?lang=zh");
  await expect(page.locator(links).first()).toHaveAttribute(
    "href",
    "#/web-recruit",
  );
  await page.addInitScript(() => {
    if (location.search.includes("offline"))
      Object.defineProperty(navigator, "onLine", { value: false });
    else
      Object.defineProperty(navigator, "serviceWorker", {
        value: { controller: {} },
      });
  });
  for (const src of ["offline", "controlled"]) {
    await page.goto(github + "job-search-zh.html?utm_source=" + src);
    await page.waitForTimeout(100);
    await expect(page.locator("a.try")).toHaveAttribute(
      "href",
      "./?lang=zh#/web-seeker",
    );
  }
  expect(probes).toEqual([]);
});
test("an overseas visitor stays on the Cloudflare guide", async ({
  browser,
}) => {
  const page = await browser.newPage({
    serviceWorkers: "block",
    timezoneId: "America/New_York",
  });
  try {
    await preview(page);
    await page.goto(cloudflare + "job-search-en?utm_source=linkedin");
    await expect(page.locator("a.try")).toHaveAttribute(
      "href",
      cloudflare + "?lang=en&utm_source=linkedin#/web-seeker",
    );
    await expect(page.locator("a.alternate")).toHaveAttribute("href", github + "?lang=en&utm_source=linkedin#/web-seeker");
    await page.locator("a.try").click();
    await expect(
      page.locator(".ws-live input[type=search]").first(),
    ).toBeEditable();
    expect(page.url()).toContain(cloudflare + "?lang=en");
  } finally {
    await page.close();
  }
});

for (const site of [cloudflare, github]) {
  test(
    "first-party guide links keep the source across language, role, and workspace: " +
      site,
    async ({ page }) => {
      await preview(page);
      await page.addInitScript(() =>
        sessionStorage.setItem("applymentor.entry.stay", "1"),
      );
      await page.goto(site + "?lang=zh&utm_source=PhD&secret=discard");
      const choices = page.locator(".am-choices a:not(.primary)");
      await choices.last().click();
      await expect(page.locator("a.try")).toHaveJSProperty(
        "href",
        site + "?lang=zh&utm_source=phd#/web-seeker",
      );
      expect(page.url()).not.toContain("secret");
      await page.locator("a.try").focus();
      await expect(page.locator('link[rel="prefetch"]')).toHaveJSProperty(
        "href",
        site + "?lang=zh&utm_source=phd",
      );
      await page.locator("header nav a[hreflang]").click();
      await page.locator("header nav a").first().click();
      await expect(page.locator("a.try")).toHaveJSProperty(
        "href",
        site + "?lang=en&utm_source=phd#/web-recruit",
      );
      for (const a of await page
        .locator('a.brand, a.alternate, footer a[href*="#/"]')
        .all()) {
        const url = new URL(await a.evaluate((a: HTMLAnchorElement) => a.href));
        expect(url.searchParams.getAll("utm_source")).toEqual(["phd"]);
      }
      await expect(
        page.locator(
          'a[href^="https://github.com/"][href*="utm_source"],a[href*=".png?utm_source"]',
        ),
      ).toHaveCount(0);
      await page.locator("a.try").click();
      await expect(page.locator("#qs-role")).toBeEditable();
      await page
        .getByRole("button", { name: "User guide", exact: true })
        .click();
      await expect(page.locator("#ws-how > a")).toHaveJSProperty(
        "href",
        site + "recruiting-en.html?utm_source=phd",
      );
    },
  );
}
test("alternate links carry one public label and no private query on failed probe", async ({
  page,
}) => {
  await preview(page, "blocked");
  for (const query of [
    "utm_source=PhD&private=discard",
    "utm_source=class&utm_source=phd",
    "utm_source=untrusted",
  ]) {
    await page.goto(github + "recruiting-zh.html?" + query + "#profiles");
    const allowed = query.startsWith("utm_source=PhD") ? ["phd"] : [];
    for (const a of await page
      .locator("a.try,a.alternate,header nav a")
      .all()) {
      const url = new URL(await a.evaluate((a: HTMLAnchorElement) => a.href));
      expect(url.searchParams.getAll("utm_source")).toEqual(allowed);
      expect(url.href).not.toContain("discard");
    }
  }
  await page.goto(github + "job-search-zh.html?utm_source=github");
  await page.locator("a.alternate").click();
  await expect(
    page.locator(".ws-live input[type=search]").first(),
  ).toBeEditable();
  expect(page.url()).toBe(
    cloudflare + "jobs?lang=zh&utm_source=github#/web-seeker",
  );
});

test("old bookmarks and tour links preserve the campaign without forwarding private fields", async ({
  page,
}) => {
  await preview(page);
  for (const file of [
    "ApplyMentor.html",
    "ApplyMentor-Recruiter.html",
    "recruit-zh.html",
  ]) {
    await page.goto(
      github + file + "?lang=zh&utm_source=linkedin&private=discard",
    );
    await expect(page).toHaveURL(
      github +
        "?lang=zh&utm_source=linkedin#/web-" +
        (file === "ApplyMentor.html" ? "seeker" : "recruit"),
    );
  }
  await page.goto(github + "tours/zh.html?utm_source=github");
  await expect(page.locator("nav a").last()).toHaveJSProperty(
    "href",
    github + "tours/en.html?utm_source=github",
  );
  await expect(page.locator("nav a").first()).toHaveJSProperty(
    "href",
    github + "?lang=zh&utm_source=github",
  );
  await expect(page.locator("a[download][href*='utm_source']")).toHaveCount(0);
});

for (const role of ["seeker", "recruit"]) {
  test("Cloudflare offers a private return path to saved GitHub records: " + role, async ({page}) => {
    const probes = await preview(page);
    await page.goto(github + "blank");
    await page.evaluate(() => localStorage.setItem("applytrellis:legacy", "original-only"));
    await page.goto(cloudflare + "?lang=zh&utm_source=class&private=discard#/web-" + role);
    await page.getByRole("button", {name: "使用指南", exact: true}).click();
    const link = page.locator("#ws-how .am-previous a");
    const expected = github + "?lang=zh&utm_source=class#/web-" + role;
    await expect(link).toHaveAttribute("href", expected);
    expect(await page.evaluate(() => localStorage.getItem("applytrellis:legacy"))).toBeNull();
    await page.goto(expected);
    await expect(page.locator(role === "recruit" ? "#qs-role" : ".ws-live input[type=search]").first()).toBeEditable();
    expect(await page.evaluate(() => localStorage.getItem("applytrellis:legacy"))).toBe("original-only");
    expect(probes).toEqual([]);
  });
}
