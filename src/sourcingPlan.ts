import type { PublicWork } from "./webRecruit";

export type Plan = {
  query: string;
  repo: string;
  paper: string;
  topic?: string;
};
const inferenceTasks: [RegExp, string, string][] = [
  [/量化|quantization|\b(?:fp8|int4|awq)\b/i, "quantization", "量化"],
  [
    /投机解码|推测解码|speculative decoding/i,
    "speculative decoding",
    "推测解码",
  ],
  [/调度|scheduler/i, "scheduler", "调度"],
  [/批处理|batching/i, "batching", "批处理"],
  [/算子|kernel|cuda|triton/i, "kernel", "算子"],
  [/kv[ _-]?(?:cache|缓存)|键值缓存/i, "KV cache", "KV 缓存"],
  [/预填充|prefill/i, "prefill", "预填充"],
];

// Only constants and locally recognised skills can leave the private brief.
// Keep multiple directions selectable: a title does not imply a particular stack.
export function plans(text: string, skills: string[]): Plan[] {
  const result: Plan[] = [];
  const llm =
    /大语言模型|大模型|\b(?:llms?|vllm|sglang)\b|large language model/i.test(
      text,
    );
  const inference =
    /推理|部署|服务化|inference|serving|vllm|sglang|kv[ _-]?cache/i.test(text);
  if ((llm && inference) || /推理(?:性能)?(?:优化|加速|引擎)/.test(text)) {
    const repo = /sglang/i.test(text)
      ? "sgl-project/sglang"
      : "vllm-project/vllm";
    const add = (query: string, topic: string) => {
      if (!result.some((p) => p.query === query))
        result.push({ repo, query, topic, paper: "LLM " + query });
    };
    for (const [re, q, topic] of inferenceTasks)
      if (re.test(text)) add(q, topic);
    add("KV cache", "KV 缓存");
    add("inference", "模型推理");
    add("scheduler", "调度");
    add("quantization", "量化");
    return result;
  }
  if (/检索增强|知识库问答|\brag\b/i.test(text))
    result.push({
      repo: "",
      query: "RAG retrieval",
      paper: "retrieval augmented generation",
    });
  if (/智能体|\bagentic\b|\bai agent/i.test(text))
    result.push({ repo: "", query: "LLM agent", paper: "LLM agent" });
  if (llm && /训练|training|微调|fine[ -]?tuning/i.test(text))
    result.push({ repo: "", query: "LLM training", paper: "LLM training" });
  const terms = skills.filter(
    (s) => !["optimization", "training", "latency", "inference"].includes(s),
  );
  if (terms.length) {
    const query = terms.slice(0, 2).join(" ");
    result.push({ repo: "", query, paper: query });
  }
  return result.filter(
    (p, i) => result.findIndex((v) => v.query === p.query) === i,
  );
}

const model =
  /\b(?:llms?|vllm|sglang|transformers?|attention|prefill|decoding|kv[ _-]?cache)\b|language models?|大模型|语言模型/i;
const maintenance =
  /^(?:\[(?:docs?|ci|tests?|release|chore|build|deps|documentation)\]|(?:docs?|ci|tests?|chore|release|build)(?:\([^)]+\))?:|bump\b)|\b(?:fix typo|update docs|readme|dependabot)\b/i;
const normal = (v: string) => v.toLowerCase().replace(/[-_\s]+/g, " ");
function match(title: string, term: string) {
  return new RegExp(
    "(^|[^a-z0-9])" +
      normal(term).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
      "(?=[^a-z0-9]|$)",
  ).test(normal(title));
}

// Only describe explicit terms in the original title. These are not claims about seniority or performance.
const titleSignals: [RegExp, string, string][] = [
  [/fp8|int4|nvfp4|quantiz/i, "Quantization", "量化"],
  [/offload/i, "Cache offload", "缓存卸载"],
  [/compress/i, "Compression", "压缩"],
  [/prefill/i, "Prefill", "预填充"],
  [/latency/i, "Latency", "延迟"],
  [/throughput/i, "Throughput", "吞吐量"],
  [/memor(y|ies)/i, "Memory", "内存"],
  [/schedul/i, "Scheduling", "调度"],
  [/attention/i, "Attention", "注意力机制"],
  [/decoding/i, "Decoding", "解码"],
];
export function titleSignal(
  title: string,
  t: (en: string, zh: string) => string,
) {
  const signal = titleSignals.find(([re]) => re.test(title));
  return signal ? t(signal[1], signal[2]) : "";
}

export type Hit = { work: PublicWork; reason: string; score: number };
export type Prospect = { id: string; code: boolean; hits: Hit[] };
export function prospects(works: PublicWork[], plan: Plan): Prospect[] {
  if (!plan.query.trim()) return [];
  const groups = new Map<string, Prospect>(),
    seen = new Set<string>();
  for (const work of works) {
    const code = work.source.startsWith("https://github.com/");
    if (
      !work.authors.length ||
      seen.has(work.source) ||
      (code && maintenance.test(work.title))
    )
      continue;
    const inRepo =
      code &&
      !!plan.repo &&
      work.source
        .toLowerCase()
        .startsWith("https://github.com/" + plan.repo.toLowerCase() + "/pull/");
    if (code && plan.repo && !inRepo) continue;
    if (plan.topic && !inRepo && !model.test(work.title)) continue;
    const query = code ? plan.query : plan.paper;
    const terms = plan.topic ? [plan.query] : query.trim().split(/\s+/);
    const matches = terms.filter((term) => match(work.title, term));
    if (
      !matches.length ||
      (!plan.topic && matches.length < Math.min(2, terms.length))
    )
      continue;
    if (
      plan.topic &&
      plan.query === "KV cache" &&
      !inRepo &&
      !/\b(?:llms?|vllm|sglang|attention|transformers?|decoding|prefill)\b|language model/i.test(
        work.title,
      )
    )
      continue;
    const score =
      (inRepo ? 4 : 0) +
      matches.length * 2 +
      Number(
        /\b(?:speedup|faster|optimi[sz]\w*|latency|throughput|memory|compression|offload\w*|prefill|kernel|fp8)\b/i.test(
          work.title,
        ),
      );
    const id = code ? "github:" + work.authors[0].toLowerCase() : work.source;
    const item = groups.get(id) ?? { id, code, hits: [] };
    item.hits.push({ work, reason: matches.join(" · "), score });
    groups.set(id, item);
    seen.add(work.source);
  }
  const byScore = (a: Hit, b: Hit) =>
    b.score - a.score || (b.work.date || "").localeCompare(a.work.date || "");
  for (const person of groups.values()) person.hits.sort(byScore);
  return [...groups.values()].sort((a, b) => byScore(a.hits[0], b.hits[0]));
}

const regionalTopics: [RegExp, string][] = [
  [
    /kv[ _-]?(?:cache|connector|offload|transfer|block|shard)|hicache|prefix[ _-]?cache/i,
    "KV cache",
  ],
  [/prefill|pre-fill/i, "Prefill"],
  [
    /speculative|draft token|decod(?:ing|e) (?:node|stage|attention|kernel)|flashdecod/i,
    "Decoding",
  ],
  [/attention|flashinfer|flashattn/i, "Attention"],
  [/quantiz|nvfp4|fp8|int4|awq/i, "Quantization"],
  [
    /low.latency|throughput|accelerate inference|inference performance/i,
    "Inference",
  ],
  [
    /gemm|kernel|triton|cuda graph|moe[ _-]?(?:align|dispatch|fused)/i,
    "Kernel",
  ],
  [/chunked|scheduler|continuous batching/i, "Scheduler"],
];

export function regionalProspects(
  works: PublicWork[],
  target: string,
): Prospect[] {
  const groups = new Map<string, Prospect>(),
    seen = new Set<string>();
  for (const work of works) {
    if (
      !work.area ||
      !work.accountId ||
      !work.authors[0] ||
      seen.has(work.source) ||
      maintenance.test(work.title) ||
      /\[(?:ci|build|tests?|docs?|release|recipe|benchmark)\]|\b(?:ci:|unit tests?|github actions|readme|typo|wheels?|release page)/i.test(
        work.title,
      )
    )
      continue;
    const signals = regionalTopics
      .filter(([re]) => re.test(work.title))
      .map(([, label]) => label);
    if (!signals.length) continue;
    const match = signals.find((v) => v.toLowerCase() === target.toLowerCase());
    const score =
      (match ? 5 : 0) +
      Math.min(signals.length, 3) +
      (/\[perf\]|optimi[sz]|speedup|fuse|bandwidth|latency|throughput/i.test(
        work.title,
      )
        ? 2
        : 0);
    const key = "github:" + work.authors[0].toLowerCase();
    const group = groups.get(key) ?? { id: key, code: true, hits: [] };
    if (group.hits.length && group.hits[0].work.accountId !== work.accountId)
      continue;
    seen.add(work.source);
    group.hits.push({ work, score, reason: match || signals[0] });
    groups.set(key, group);
  }
  for (const g of groups.values()) {
    g.hits.sort(
      (a, b) =>
        Number(a.work.area !== "shanghai") -
          Number(b.work.area !== "shanghai") ||
        b.score - a.score ||
        (b.work.date || "").localeCompare(a.work.date || ""),
    );
    g.hits = g.hits.slice(0, 4);
  }
  const rank = (g: Prospect) =>
    (g.hits[0].work.area === "shanghai" ? 20 : 0) +
    g.hits[0].score +
    Math.min(2, g.hits.length - 1);
  return [...groups.values()].sort((a, b) => rank(b) - rank(a));
}
