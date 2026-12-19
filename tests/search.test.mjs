import test from "node:test";
import assert from "node:assert/strict";
import { matches, compileSearch, rankPosting } from "../src/match.ts";
const role = {
  title: "Senior Back-End Engineer",
  company: "Orchid",
  location: "Remote · Canada",
  jd: "Build REST APIs in Go and PostgreSQL. Partner with product managers.",
};
const find = (q, location = "", scope = "smart", job = role) =>
  compileSearch(q, location, scope)(job);
test("Chinese role compounds, aliases, full-width text and location combine", () => {
  assert.ok(find("后端工程师 Ｐｏｓｔｇｒｅｓ", "加拿大 远程"));
  assert.ok(find('Golang "REST APIs" -intern'));
  assert.equal(find("后端 -高级"), null);
  assert.equal(find("后端", "美国"), null);
});
test("short technologies and punctuation do not collide", () => {
  for (const [a, b] of [
    ["Java", "JavaScript"],
    ["SQL", "NoSQL"],
    ["Go", "Google Django"],
    ["C++", "C"],
    ["React", "reactive"],
    ["US", "Australia"],
  ])
    assert.equal(matches(a, b), false, a);
  assert.ok(matches("C++", "C++ developer"));
  assert.ok(matches("C#", ".NET / C#"));
  assert.ok(matches("k8s", "Kubernetes"));
  assert.ok(matches("前端", "Front-end"));
});
test("role names need title evidence in focused search, broader scope is explicit", () => {
  assert.equal(find("product manager"), null);
  assert.ok(find("product manager", "", "all"));
  assert.equal(find("Postgres", "", "title"), null);
  assert.ok(find("Postgres"));
  assert.equal(
    find("工程师", "", "smart", {
      ...role,
      title: "Account executive",
      jd: "Work with engineers",
    }),
    null,
  );
  assert.equal(
    find("remote", "", "smart", {
      ...role,
      location: "On-site",
      jd: "No remote work",
    }),
    null,
  );
});
test("closed and incompatible roles sort last even with text overlap", () => {
  const hit = find("后端");
  const strong = { grade: "C", hits: ["Go"], requiredGaps: [], gaps: [] };
  assert.ok(
    rankPosting(hit, strong) > rankPosting(hit, { ...strong, grade: "E" }),
  );
  assert.ok(
    rankPosting(hit, strong) >
      rankPosting(hit, { ...strong, requiredGaps: ["Rust"], hits: [] }),
  );
});
test("workspace matching keeps phrases and excludes internal metadata", () => {
  assert.ok(matches("预算 模型", "模型与预算"));
  assert.ok(
    matches('"seat allocation" -docker', { text: "Seat allocation project" }),
  );
  assert.equal(matches("secret", { id: "secret", history: ["secret"] }), false);
});
test("developer search bridges Chinese titles, stacks and common English abbreviations", () => {
  for (const [q, title, jd] of [
    ["后端开发工程师 Go", "Backend Engineer", "Go, Redis"],
    ["后端开发", "Server-side Developer", ""],
    ["frontend developer", "前端工程师", ""],
    ["全栈开发", "Full-Stack Engineer", ""],
    ["软件工程师", "Senior SWE", ""],
    ["运维开发", "Site Reliability Engineer", ""],
    ["Vue 前端", "Frontend Developer", "VueJS"],
    ["Node.js 后端", "后端开发", "Node JS"],
    ["Golang", "Go工程师", ""],
    ["Go", "Backend", "experience with go and SQL"],
    ["后端研发", "Backend Software Engineer", ""],
  ])
    assert.ok(find(q, "", "smart", { title, jd }), q + " / " + title);
  for (const jd of [
    "go-to-market",
    "We go beyond",
    "Go live with customers",
    "let go.",
    "Go to our website",
    "ready to go",
    "go through reviews",
  ])
    assert.equal(find("Go", "", "smart", { title: "Sales", jd }), null, jd);
  assert.equal(
    find("后端开发", "", "smart", {
      title: "Frontend Engineer",
      jd: "work with backend developers",
    }),
    null,
  );
  assert.ok(
    find("后端", "中国", "smart", {
      title: "后端工程师",
      location: "Shenzhen",
    }),
  );
  assert.ok(
    find("SRE", "亚太", "smart", {
      title: "Site Reliability Engineer",
      location: "APAC",
    }),
  );
});
test("literal phrases stay intact and explicit non-remote titles do not match remote", () => {
  assert.ok(find('"Go engineer"', "", "smart", { title: "Go Engineer" }));
  assert.equal(find('"Golang"', "", "smart", { title: "Go Engineer" }), null);
  assert.equal(
    find("远程", "", "smart", { title: "Go 后端（不支持远程）" }),
    null,
  );
  assert.equal(find("remote", "", "smart", { location: "Non-remote" }), null);
});


import { splitDirectory } from "../scripts/directory.mjs";
test("bounded initial job list preserves all vacancies, rare employers and dates", () => {
  const checked = "2026-10-01", older = "2026-09-30";
  const jobs = Array.from({length:150},(_,i)=>({
    title:i<75?"Credit Analyst":"数据分析师",city:i<75?"Hong Kong":"上海",
    source:i===72?"small":"large",url:String(i),checked:i===72?older:checked,
  }));
  const {quick,rest}=splitDirectory({checked,jobs});
  assert.equal(quick.jobs.length,64);
  assert.equal(quick.jobs.find(j=>j.url==="72").checked,older);
  assert.equal(new Set([...quick.jobs,...rest].map(j=>j.url)).size,150);
  assert.equal(quick.jobs.length + rest.length,150);
});

import { titleMatch, roleWords } from "../src/jobMarkets.ts";
test("bilingual role matches require the right function and specialization", () => {
  for (const [query, hit, miss] of [
    ["北京大模型算法工程师", "语音大模型算法工程师", "大模型运营"],
    ["苏州软件开发", "ADAS C++软件工程师", "软件开发培训讲师"],
    ["Java Developer", "云平台Java后端开发", "JavaScript前端开发"],
    ["人工智能工程师", "机器学习算法工程师", "AI产品经理"],
    ["Frontend Engineer", "Web前端开发工程师", "后台开发"],
    ["量化研究员", "Quantitative Researcher", "量化交易系统开发"],
    ["深圳金融风控", "支付风控算法工程师", "内容风控治理"],
    ["广州数据分析师", "Growth Data Analyst", "数据分析课程销售"],
  ]) {
    assert.equal(titleMatch(query, hit), 2, query);
    assert.equal(titleMatch(query, miss), 0, query);
  }
  assert.equal(titleMatch("金融风控","金融风控产品解决方案专家"),1);
  assert.equal(titleMatch("量化研究员","Quantitative Research Intern"),1);
  assert.equal(roleWords("武汉Java开发工程师").en, "Java Developer");
});

test("the initial directory leaves room for more cities and caps transfer size", () => {
  const jobs = Array.from({length:150},(_,i) => ({
    title:i<75?"Credit Analyst":"数据分析师",city:i<75?"Hong Kong":"上海",
    source:"agency",url:String(i)+"a".repeat(150),
  }));
  jobs.push({title:"软件开发工程师",city:"Suzhou",source:"bosch",url:"new"});
  const {quick,rest}=splitDirectory({checked:"2026-10-01",jobs});
  assert.ok(quick.jobs.some(j=>j.url==="new"));
  assert.ok(Buffer.byteLength(JSON.stringify(quick)) < 8200);
  assert.equal(quick.jobs.length+rest.length,jobs.length);
});
