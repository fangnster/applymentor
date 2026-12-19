import { test } from "node:test";
import assert from "node:assert/strict";
import { caseFor, experienceFor } from "../src/roleTools.ts";
import {
  topicNames,
  detectTopic,
  suggested,
  groups,
} from "../src/roleFocus.ts";

test("every selectable direction has a distinct bilingual case, example and screening question", () => {
  for (const t of [(en) => en, (_, zh) => zh]) {
    const topics = ["other", ...groups(t).flatMap(([, keys]) => keys)];
    assert.deepEqual(topics, Object.keys(topicNames(t)));
    const checks = topics.map((key) => experienceFor(key, t));
    assert.equal(new Set(checks.map((c) => c.scope)).size, topics.length);
    assert.ok(
      checks.every(
        (c) =>
          c.scope.length > 8 &&
          [
            "repo",
            "data",
            "headcount",
            "exercise",
            "gpu",
            "remote",
            "rag",
          ].includes(c.situation),
      ),
    );
    const cards = topics.map((key) => caseFor(key, t));
    for (const field of [
      "skill",
      "prompt",
      "reasoning",
      "example",
      "proof",
      "probe",
      "terms",
    ]) {
      assert.ok(
        cards.every((card) => card[field].trim().length >= 3),
        field,
      );
      assert.equal(
        new Set(cards.map((card) => card[field])).size,
        topics.length,
        field,
      );
    }
  }
});
test("job titles override incidental skills and generic titles can use the brief", () => {
  for (const [title, category] of Object.entries({
    上海数据分析师: "data",
    香港信貸分析師: "credit",
    "Credit Analyst": "credit",
    "Inference Engineer": "ai",
    "AI 产品经理": "product",
    "AI Recruiter": "hr",
    客户成功经理: "customer",
    后台软件开发工程师: "software",
    Unknown: "other",
    "Fixed Income Analyst": "bonds",
    "Sales Manager": "sales",
    设计师: "design",
    "Marketing Manager": "marketing",
    HRBP: "hr",
    增长运营: "operations",
    财务经理: "finance",
    风控总监: "compliance",
    银行授信: "loans",
    "Research Fellow": "research",
    交易对手风险: "institutions",
    项目经理: "management",
  }))
    assert.equal(detectTopic(title), category, title);
  assert.equal(
    suggested({
      title: "数据分析师",
      summary: "AI 公司、推广产品经理负责对接",
    }),
    "data",
  );
  assert.equal(
    suggested({ title: "工程师", summary: "部署 vLLM 大模型" }),
    "ai",
  );
});

import { communityCases, readingList } from "../src/communityCases.ts";
test("sourced summaries are bilingual, use direct public URLs and rank actual topic matches first", () => {
  assert.equal(
    new Set(
      communityCases.map((x) => x.url.replace(/.*\/comments\/([^/]+).*/, "$1")),
    ).size,
    communityCases.length,
  );
  assert.equal(communityCases.length, 100);
  for (const audience of ["seeker", "recruiter"])
    assert.equal(
      communityCases.filter((row) => row.side === audience).length,
      50,
    );
  for (const row of communityCases) {
    assert.ok(
      row.topics.length &&
        row.topics.every((key) => key in topicNames((en) => en)),
    );
    const u = new URL(row.url);
    assert.equal(u.protocol, "https:");
    assert.ok(
      [
        "www.nowcoder.com",
        "www.reddit.com",
        "news.ycombinator.com",
        "www.v2ex.com",
      ].includes(u.hostname),
    );
    assert.ok(u.pathname.length > 2 && row.year >= 2018);
    for (const field of ["title", "account", "seeker", "recruiter"]) {
      assert.match(row[field][0], /[A-Za-z]/);
      assert.match(row[field][1], /[\u4e00-\u9fff]/);
    }
    assert.notDeepEqual(row.seeker, row.recruiter);
  }
  for (const key of Object.keys(topicNames((en) => en)))
    for (const hiring of [true, false]) {
      const list = readingList(key, hiring);
      const n = list.filter((e) => e.topics.includes(key)).length;
      assert.ok(list.slice(0, n).every((e) => e.topics.includes(key)));
      assert.ok(n > 0, key);
    }
  assert.equal(readingList("ai", true)[0].side, "recruiter");
  assert.equal(readingList("ai", false)[0].side, "seeker");
});

import { readFileSync } from "node:fs";

test("the two reading guides keep the same exercises and original links as the app", () => {
  for (const [i, file] of [
    "field-notes.md",
    "field-notes.zh-CN.md",
  ].entries()) {
    const guide = readFileSync(
      new URL("../docs/" + file, import.meta.url),
      "utf8",
    );
    assert.equal(guide.match(/^### /gm).length, communityCases.length);
    assert.equal(new Set(communityCases.map((r) => r.id)).size, 100);
    for (const row of communityCases) {
      assert.ok(Number.isInteger(row.id) && row.id > 0 && row.id <= 100);
      const index = guide.indexOf("### " + row.id + ". " + row.title[i] + "\n");
      assert.ok(index > 0);
      const topic = guide.slice(0, index).split("\n## ").at(-1).split("\n")[0];
      assert.equal(topic, topicNames((en, zh) => (i ? zh : en))[row.topics[0]]);
    }
    for (const row of communityCases) {
      assert.ok(guide.includes("](" + row.url + ")"));
      for (const field of ["title", "account", "recruiter", "seeker"])
        assert.ok(guide.includes(row[field][i]), row.title[i]);
    }
  }
});
