// Public listings rendered by the employer's own page. Never use a personal browser profile.
import { chromium } from "playwright";
const source = process.argv[2];
const bili = source === "bilibili";
if (!bili && source !== "bytedance") throw Error("Unknown board");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ locale: "zh-CN" });
  page.setDefaultTimeout(18000);
  const site = bili ? "https://jobs.bilibili.com" : "https://jobs.bytedance.com";
  const path = bili ? "/api/srs/position/positionList" : "/api/v1/search/job/posts";
  const matches = (response) => {
    const url = new URL(response.url());
    if (url.origin !== site || url.pathname !== path || response.request().method() !== "POST") return false;
    const query = response.request().postDataJSON();
    return bili ? query.positionName === "数据分析" :
      query.keyword === "数据分析师" && query.location_code_list?.includes("CT_125");
  };
  if (bili) await page.goto(site + "/social/positions", { waitUntil: "domcontentloaded" });
  const [response] = await Promise.all([
    page.waitForResponse(matches),
    (async () => {
      if (!bili) return page.goto(site + "/experienced/position?keywords=数据分析师&location=CT_125", { waitUntil: "domcontentloaded" });
      const search = page.getByPlaceholder("搜索职位");
      await search.fill("数据分析");
      await search.press("Enter");
    })(),
  ]);
  const { code, data } = await response.json();
  const list = bili ? data?.list : data?.job_post_list;
  if (code !== 0 || !Array.isArray(list)) throw Error("Unavailable public job list");
  const jobs = [];
  for (const item of list.slice(0, 10)) {
    const city = bili ? item.workLocation : item.city_info?.name;
    const title = bili ? item.positionName : item.title;
    if (!/^上海市?$/.test(city) || !/^\d{4,22}$/.test(item.id) || !title?.includes("数据分析")) continue;
    jobs.push({ title, id: String(item.id) });
  }
  console.log(JSON.stringify(jobs));
} finally {
  await browser.close();
}
