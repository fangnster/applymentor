// This module runs in the build, never in a user's browser. Reuse the normal
// source allowlists, city checks and title ranking before publishing a card.
import { matches } from "../src/boardIndex.ts";
import { employerName } from "../src/webJobs.ts";
import { hkCity, mainland, roleWords, titleMatch } from "../src/jobMarkets.ts";

const markets = [
  "上海",
  "北京",
  "深圳",
  "广州",
  "杭州",
  "南京",
  "成都",
  "武汉",
  "苏州",
  "西安",
  "香港",
];
const topics = [
  ["数据分析师", "数据分析", "數據分析師", "data analytics"],
  ["大模型算法工程师", "大模型算法"],
  ["软件工程师", "软件开发", "软件开发工程师", "software developer"],
  ["金融风控", "金融风险管理"],
  ["信用分析师", "信用分析", "信贷分析师", "信用分析師"],
  ["Java开发", "Java开发工程师", "Java", "Java工程师"],
  ["量化研究", "量化研究员", "quantitative researcher"],
  ["前端开发", "前端工程师", "前端开发工程师"],
  ["后端开发", "后端工程师", "后端开发工程师"],
  ["人工智能工程师", "AI工程师", "人工智能", "AI"],
  ["算法工程师"],
  ["大模型工程师", "大模型", "LLM"],
  ["机器学习工程师", "机器学习"],
  ["证券分析师"],
];

export function firstJobs(directory, feed, now = Date.now()) {
  if (!directory) return null;
  const names = markets.map((c) => [c, mainland(c)?.en || "Hong Kong"]);
  const roles = topics.map(([name, ...other]) => [
    name,
    roleWords(name).en,
    ...other,
  ]);
  const pool = new Map();
  const groups = [];
  const checked = Date.parse(directory.checked);
  const employers = directory.jobs.flatMap((j) => {
    const until = Date.parse(j.checked || directory.checked) + 7 * 86400000;
    const company = employerName(j.url);
    const city = hkCity(j.city) ? "香港" : mainland(j.city)?.cn;
    if (
      !city ||
      !company ||
      !j.title ||
      j.title.length > 150 ||
      !(
        checked <= now + 300000 &&
        until > now &&
        until <= checked + 7 * 86400000
      )
    )
      return [];
    return [{ ...j, city, company, until }];
  });
  for (const [r, [term]] of roles.entries()) {
    for (const [c, city] of markets.entries()) {
      const candidates = [
        ...matches(feed, term, city, now),
        ...employers.filter(
          (j) => j.city === city && titleMatch(term, j.title) === 2,
        ),
      ];
      const seen = new Set();
      const picks = candidates
        .filter((j) => {
          const key = j.company + "|" + j.title;
          if (
            seen.has(key) ||
            /实习|校招|internship|graduate programme/i.test(j.title)
          )
            return false;
          seen.add(key);
          return true;
        })
        .slice(0, 3);
      if (picks.length) groups.push({ c, r, picks });
    }
  }
  // Breadth before depth. Overlapping roles share one URL and expiry.
  let remaining = 18500;
  for (let rank = 0; rank < 3; rank++) {
    for (const { c, r, picks } of groups) {
      const j = picks[rank];
      if (!j) continue;
      const item = pool.get(j.url);
      if (item) {
        item[1].push(r);
        continue;
      }
      const card = [
        c,
        [r],
        j.title,
        j.company,
        j.url,
        Math.floor((j.boardUntil || j.until) / 1000),
        j.posted || "",
      ];
      if (j.boardCheckedAt) card.push(j.boardCheckedAt);
      const bytes = Buffer.byteLength(JSON.stringify(card));
      if (bytes > remaining) continue;
      pool.set(j.url, card);
      remaining -= bytes;
    }
  }
  if (!pool.size) return null;
  return {
    names,
    roles,
    cards: [...pool.values()],
    boardStamp: feed?.checked,
    built: Math.floor(now / 1000),
  };
}
