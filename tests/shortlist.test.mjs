import test from "node:test";
import assert from "node:assert/strict";
import {
  identities,
  profileKey,
  baselineKeys,
  origin,
  coverage,
  due,
} from "../src/recruiting.ts";
test("compare exact accounts only, never names or paper coauthors", () => {
  const saved = baselineKeys(
    "https://github.com/Example?tracking=x\n@EXAMPLE\nwrong name",
  );
  assert.equal(saved.size, 1);
  assert.equal(profileKey("https://github.com.bad.invalid/example"), "");
  assert.equal(profileKey("https://github.com/example/project"), "");
  const c = {
    name: "example",
    channel: "",
    evidence: [
      {
        source: "https://doi.org/10.99/test",
        excerpt: "Co-author · example · Results",
      },
    ],
  };
  assert.equal(origin(identities(c), saved), "unknown");
  assert.equal(
    origin([profileKey("https://hk.linkedin.com/in/example/")], saved),
    "unknown",
  );
  c.evidence.push({
    source: "https://github.com/example/demo/pull/100",
    excerpt: "PR author · example · Speed up GPU",
  });
  assert.equal(origin(identities(c), saved), "known");
  assert.equal(origin(identities(c), baselineKeys("@someone")), "unlisted");
  assert.equal(origin(identities(c), new Set()), "none");
});
test("focus terms exclude author, reviewer prompts, loose phrases and token fragments", () => {
  const c = {
    evidence: [
      {
        excerpt:
          "PR author · gpu · vLLM k8s cache Javascript 推理\nRecruiter note: CUDA",
      },
    ],
  };
  assert.deepEqual(
    coverage(c, [
      "vLLM",
      "GPU",
      "CUDA",
      "Java",
      "Kubernetes",
      "KV cache",
      "inference",
    ]),
    {
      hits: ["vLLM", "Kubernetes", "inference"],
      missing: ["GPU", "CUDA", "Java", "KV cache"],
    },
  );
  for (const stage of ["placed", "closed", "shortlist", "contacted"])
    assert.equal(
      due({ stage, next: "2026-06-01" }, "2026-06-02"),
      !["placed", "closed"].includes(stage),
    );
});
