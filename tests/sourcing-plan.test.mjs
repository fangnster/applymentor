import test from "node:test";
import assert from "node:assert/strict";
import {
  plans,
  prospects,
  regionalProspects,
  titleSignal,
} from "../src/sourcingPlan.ts";

const [plan] = plans("上海大模型推理优化工程师", [
  "LLM",
  "inference",
  "optimization",
]);
const work = (id, title, name = "Dev") => ({
  title,
  source: "https://github.com/vllm-project/vllm/pull/" + id,
  authors: [name],
  date: "2025-01-01",
  excerpt: "",
});
test("Chinese inference brief yields bounded public queries, keeping private details local", () => {
  assert.equal(plan.repo, "vllm-project/vllm");
  assert.equal(plan.query, "KV cache");
  assert.equal(plan.paper, "LLM KV cache");
  assert.deepEqual(
    plans("PrivateOrg 上海大模型推理优化工程师 13800000000", [])[0],
    plan,
  );
  assert.deepEqual(plans("Shanghai LLM inference engineer", [])[0], plan);
  const [sg] = plans("大模型推理优化 SGLang 模型量化", []);
  assert.equal(sg.repo, "sgl-project/sglang");
  assert.equal(sg.query, "quantization");
  assert.equal(plans("上海土木工程优化", ["optimization"]).length, 0);
  assert.equal(
    plans("大模型训练", ["LLM", "training"])[0].query,
    "LLM training",
  );
  assert.equal(plans("智能体研发工程师", [])[0].query, "LLM agent");
  assert.equal(
    plans("检索增强工程师", [])[0].paper,
    "retrieval augmented generation",
  );
});
test("rank by evidence, merge case variants only in the same GitHub account, filter unrelated hits", () => {
  const pr = work(1, "KV Cache metadata");
  const ranked = prospects(
    [
      pr,
      pr,
      work(2, "KV-cache memory compression", "dev"),
      work(3, "[Docs] KV cache"),
      work(4, "Bump version"),
      work(5, "Cache browser pages"),
      work(6, "kv cache vector", "different"),
      {
        ...work(7, "KV cache"),
        source: "https://github.com/another/repo/pull/7",
      },
    ],
    plan,
  );
  assert.equal(ranked.length, 2);
  assert.deepEqual(
    ranked[0].hits.map((h) => h.work.title),
    ["KV-cache memory compression", "KV Cache metadata"],
  );
  assert.equal(
    titleSignal("Support FP8 attention", (_, zh) => zh),
    "量化",
  );
  assert.equal(
    titleSignal("Metadata", (_, zh) => zh),
    "",
  );
});
test("keep paper bylines distinct and reject unrelated or title-only loose matches", () => {
  const paper = (n, title) => ({
    ...work(n, title),
    source: "https://doi.org/10.1234/" + n,
  });
  const ranked = prospects(
    [
      paper(1, "Hydraulic engineering optimization"),
      paper(2, "KV cache for web servers"),
      paper(3, "KV Cache in LLMs"),
      paper(4, "KV-cache in large language models"),
      paper(5, "Inference for LLMs"),
    ],
    plan,
  );
  assert.equal(ranked.length, 2);
  assert.equal(
    ranked.every((p) => !p.code),
    true,
  );
  assert.equal(
    prospects([work(1, "C++ improvements")], {
      query: "C++",
      paper: "C++",
      repo: "",
    }).length,
    1,
  );
});

test("Shanghai precedes strong nearby matches and excludes duplicate, mismatched and docs-only contributions", () => {
  const local = {
    ...work(1, "KV cache capacity"),
    accountId: 9,
    area: "shanghai",
  };
  const people = regionalProspects(
    [
      {
        ...work(2, "[Perf] KV cache throughput", "Nearby"),
        accountId: 7,
        area: "nearby",
      },
      local,
      local,
      { ...work(3, "KV cache optimization"), accountId: 10, area: "shanghai" },
      {
        ...work(4, "[Docs] KV cache setup", "Writer"),
        accountId: 11,
        area: "shanghai",
      },
      work(5, "FP8 attention"),
    ],
    "KV cache",
  );
  assert.deepEqual(
    people.map((p) => p.id),
    ["github:dev", "github:nearby"],
  );
  assert.equal(people[0].hits.length, 1);
});
