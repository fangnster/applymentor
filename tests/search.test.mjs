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
