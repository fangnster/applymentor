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
