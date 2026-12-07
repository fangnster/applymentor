import test from "node:test";
import assert from "node:assert/strict";
import {
  riskCodes,
  publicDraft,
  aggregate,
  trackMatch,
} from "../src/signals.ts";
test("concrete recruitment requests trigger local warnings in both languages", () => {
  for (const [s, k] of [
    ["请先缴纳培训费，之后安排入职", "money"],
    ["垫付刷单返佣", "tasks"],
    ["先办理培训贷", "money"],
    ["Send us your verification code", "secret"],
    ["请发送钱包助记词", "secret"],
    ["请开启屏幕共享操作网银", "access"],
    ["Deposit crypto to unlock tasks", "tasks"],
    ["Buy equipment with this check", "money"],
    ["请把身份证正反面发到群里", "identity"],
    ["Install AnyDesk for onboarding", "access"],
    ["面试前运行陌生仓库的安装脚本", "code"],
    ["先交押金", "money"],
  ])
    assert.ok(riskCodes(s).includes(k), s);
  for (const s of [
    "本公司不收取任何费用或押金。",
    "We never ask you to pay a fee or share a verification code.",
    "Build a payment API with fraud detection and account verification.",
    "负责模型训练、支付系统开发和远程协作",
    "No fees. Never share your password.",
  ])
    assert.deepEqual(riskCodes(s), [], s);
  assert.ok(riskCodes("不收押金，但请先交培训费").includes("money"));
  assert.ok(riskCodes("先交押金，入职后退还。请勿泄露密码").includes("money"));
});
test("public draft is built only from allowed selections, without local text", () => {
  const d = publicDraft(
    {
      topic: "mismatch",
      track: "apps",
      basis: "direct",
      note: "private-marker",
      company: "private-marker",
    },
    true,
  );
  assert.ok(!JSON.stringify(d).includes("private-marker"));
  assert.equal(
    publicDraft({ topic: "constructor", track: "apps", basis: "direct" }, true),
    null,
  );
  assert.equal(
    publicDraft(
      { topic: "mismatch", track: "private-marker", basis: "direct" },
      true,
    ),
    null,
  );
});
test("rollups count distinct consenting accounts, ignore withdrawn and stale entries and omit identifiers", () => {
  const now = Date.parse("2026-10-01T00:00:00Z");
  const make = (n, consent = true) => ({
    ...publicDraft(
      { topic: "mismatch", track: "apps", basis: "direct" },
      consent,
    ),
    user: { id: n, type: "User", login: "private-marker" },
    state: "open",
    created_at: "2026-09-21T10:00:00Z",
  });
  const rows = [
    make(1),
    make(1),
    make(2),
    make(3, false),
    { ...make(4), state: "closed" },
    { ...make(5), created_at: "2025-01-01" },
    { ...make(6), user: { id: 6, type: "Bot" } },
    { ...make(7), body: "removed" },
  ];
  assert.deepEqual(aggregate(rows, now), []);
  assert.deepEqual(aggregate([...rows, make(8)], now), [
    { topic: "mismatch", track: "apps", basis: "direct", accounts: 3 },
  ]);
});
test("track filters distinguish real role signals from generic AI employer branding", () => {
  for (const [track, title, jd] of [
    ["data", "商业分析师", "SQL"],
    ["apps", "AI 应用工程师", "RAG"],
    ["core", "GPU Kernel Engineer", "CUDA"],
    ["core", "Research Scientist, Pretraining", ""],
    [
      "apps",
      "Software Engineer",
      "Build retrieval augmented generation pipelines",
    ],
    ["data", "Analytics Engineer", "dbt"],
  ])
    assert.ok(trackMatch(track, { title, jd }), title);
  assert.equal(
    trackMatch("apps", {
      title: "Account executive",
      jd: "We are an AI company",
    }),
    "",
  );
});
import { compileSearch } from "../src/match.ts";
test("bilingual focus keeps location constraints and excludes sales boilerplate", () => {
  for (const [q, title] of [
    ["AI应用", "Applied AI Engineer"],
    ["AI 底层", "CUDA Engineer"],
    ["数据分析", "BI Analyst"],
    ["微调", "Fine tuning"],
    ["检索增强生成", "RAG Engineer"],
  ]) {
    const find = compileSearch(q, "上海");
    assert.ok(find({ title, location: "Shanghai", jd: "" }), q);
    assert.equal(find({ title, location: "Tokyo", jd: "" }), null);
  }
  assert.equal(
    trackMatch("apps", {
      title: "Account Executive",
      jd: "Build our AI agents with LangChain",
    }),
    "",
  );
});
test("safety checks preserve later requests after disclaimers", () => {
  for (const x of [
    "不收取押金，但请先交培训费",
    "We never charge fees. Send us your password",
    "请先转账500元",
    "充值后返现",
    "发验证码",
    "共享屏幕",
    "send your seed phrase",
  ])
    assert.ok(riskCodes(x).length, x);
});
test("inspect link destinations locally", () => {
  for (const url of [
    "https://careers.example@other.invalid",
    "https://bit.ly/example",
    "http://example.invalid",
    "https://127.0.0.1/login",
  ])
    assert.ok(riskCodes(url).includes("link"));
  assert.deepEqual(riskCodes("https://example.invalid/jobs"), []);
});
