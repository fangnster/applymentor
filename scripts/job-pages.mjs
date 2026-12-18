// Public listings rendered by the employer's own page. Never use a personal browser profile.
import { chromium } from "playwright";

async function bytedance(page) {
  // The site can issue an empty response before rendering the actual results.
  // Read only the public job cards and their location, never the full page text.
  await page.goto(
    "https://jobs.bytedance.com/experienced/position?keywords=数据分析师&location=CT_125",
    { waitUntil: "domcontentloaded" },
  );
  const cards = page.locator(
    'a[href^="/experienced/position/"][href$="/detail"]',
  );
  await cards.first().locator(".positionItem-title-text").waitFor();
  return cards.evaluateAll((links) =>
    links.slice(0, 10).map((a) => ({
      id: a.pathname.match(/^\/experienced\/position\/(\d+)\/detail$/)?.[1],
      title: a.querySelector(".positionItem-title-text")?.textContent.trim(),
      city: a
        .querySelector(".positionItem-subTitle > span")
        ?.textContent.trim(),
    })),
  );
}

async function bilibili(page) {
  const site = "https://jobs.bilibili.com";
  await page.goto(site + "/social/positions", {
    waitUntil: "domcontentloaded",
  });
  const search = page.getByPlaceholder("搜索职位");
  await search.fill("数据分析");
  const [response] = await Promise.all([
    page.waitForResponse(async (response) => {
      const request = response.request();
      const url = new URL(response.url());
      if (
        !response.ok() ||
        url.origin !== site ||
        url.pathname !== "/api/srs/position/positionList" ||
        request.method() !== "POST" ||
        request.postDataJSON().positionName !== "数据分析"
      )
        return false;
      const body = await response.json().catch(() => null);
      return body?.code === 0 && Array.isArray(body.data?.list);
    }),
    search.press("Enter"),
  ]);
  return (await response.json()).data.list.slice(0, 10).map((item) => ({
    id: String(item.id),
    title: item.positionName,
    city: item.workLocation,
  }));
}

const portals = {
  nio: "https://nio.jobs.feishu.cn/index/",
  moonton: "https://moonton.jobs.feishu.cn/index/",
  dewu: "https://careers.dewu.com/index/position/list",
};

async function portal(page, site) {
  const url = new URL(site);
  await page.goto(url.href, { waitUntil: "domcontentloaded" });
  const input = page.locator("input:visible").first();
  await input.fill("数据分析");
  await input.press("Enter");
  await page.waitForURL((u) => u.searchParams.get("keywords") === "数据分析");
  const cards = page.locator('a[href*="/index/position/"][href$="/detail"]');
  await cards
    .filter({ hasText: /数据分析/ })
    .first()
    .waitFor();
  await page.waitForFunction(() =>
    [
      ...document.querySelectorAll(
        'a[href*="/index/position/"][href$="/detail"]',
      ),
    ].some((a) => a.innerText.split("\n")[0].includes("数据分析")),
  );
  // Treat changed markup as an unavailable feed, not as evidence of a vacancy.
  const rows = await cards.evaluateAll(
    (nodes, origin) =>
      nodes.slice(0, 10).map((a) => {
        const [title, meta] = a.innerText.trim().split(/\n+/);
        return {
          id:
            a.origin === origin &&
            a.pathname.match(/^\/index\/position\/(\d{15,22})\/detail$/)?.[1],
          title: title.trim(),
          city:
            meta?.startsWith("上海") && !/实习/.test(meta + title)
              ? "上海"
              : "other",
        };
      }),
    url.origin,
  );
  return rows;
}

const source = process.argv[2];
if (!["bilibili", "bytedance", ...Object.keys(portals)].includes(source))
  throw Error("Unknown board");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ locale: "zh-CN" });
  page.setDefaultTimeout(18000);
  const rows = portals[source]
    ? await portal(page, portals[source])
    : await (source === "bilibili" ? bilibili : bytedance)(page);
  if (rows.some(({ id, title, city }) => !id || !title || !city))
    throw Error("Incomplete job cards");
  const jobs = rows
    .filter(
      ({ id, title, city }) =>
        /^上海市?$/.test(city) &&
        /^\d{4,22}$/.test(id) &&
        title.includes("数据分析"),
    )
    .map(({ id, title }) => ({ title, id }));
  console.log(JSON.stringify(jobs));
} finally {
  await browser.close();
}
