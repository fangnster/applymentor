import test from "node:test";
import assert from "node:assert/strict";
import {
  postingFields,
  draftWarnings,
  answerProbe,
} from "../src/application.ts";
const zh = (_, v) => v;
test("read labelled domestic postings without guessing conflicting locations or unsafe links", () => {
  assert.deepEqual(
    postingFields(
      "【职位】运营专员\n公司名称：甲\n工作地点：杭州\n地点：上海\n链接：javascript:alert(1)\n岗位职责：统计订单",
    ),
    { title: "运营专员", company: "甲" },
  );
  assert.deepEqual(
    postingFields("City: Hangzhou\nJob URL: https://example.org/job"),
    { location: "Hangzhou", url: "https://example.org/job" },
  );
});
test("review the actual edited text and flag personal identifiers", () => {
  assert.equal(draftWarnings("待填写 身份证", zh).length, 4);
  assert.deepEqual(draftWarnings("2024 项目\n电话 138 0000 0000", zh), []);
});
test("follow up on team ownership, percentages and time savings", () => {
  assert.match(answerProbe("我们一起完成了复盘", zh), /独立/);
  assert.match(answerProbe("我把错误率降到 2%", zh), /分母/);
  assert.match(answerProbe("我缩短了处理时间", zh), /返工/);
  assert.equal(answerProbe("我核对了订单", zh), "");
});
import { progressCounts, inGroup } from "../src/application.ts";
test("decisions, actual submissions, interview roles and saved attempts remain distinct", () => {
  const jobs = [
    { decision: "apply", status: "Applied" },
    {
      decision: "pass",
      submitted: {},
      status: "Interview",
      interviews: [{}, {}],
      practiceCount: 2,
      practice: { previous: "one" },
    },
    { practice: { previous: "old" } },
  ];
  assert.deepEqual(progressCounts(jobs), {
    decided: 2,
    apply: 1,
    sent: 1,
    interviews: 1,
    rounds: 3,
  });
  assert.equal(inGroup(jobs[0], "sent"), false);
  assert.equal(inGroup(jobs[2], "practiced"), true);
});
import { mailSignal, canSuggest } from "../src/noticeRules.ts";
test("explicit notices give one reviewable stage and receipts never imply acceptance", () => {
  for (const [text, status] of [
    ["二面面试邀请", "Interview"],
    ["录用通知书", "Offer"],
    ["笔试邀请", "Assessment"],
    ["Phone screen invitation", "Screen"],
    ["We are not moving forward", "Rejected"],
    ["很遗憾，未能通过", "Rejected"],
    ["Application received", "Receipt"],
  ])
    assert.equal(mailSignal(text)?.status, status);
  for (const text of [
    "没有回复",
    "Re: Offer letter",
    "面试邀请已取消",
    "笔试邀请和面试安排",
    "尚未收到录用通知",
    "Is this an offer letter?",
    "Offer letter withdrawn",
    "Interview invitation cancelled",
    "Thanks",
  ])
    assert.equal(mailSignal(text), null);
});
test("notice shortcuts protect final outcomes, later stages and actual submission history", () => {
  for (const status of [
    "Archived",
    "Accepted",
    "Offer",
    "Rejected",
    "Withdrawn",
  ])
    assert.equal(canSuggest(status, "Interview"), false);
  assert.equal(canSuggest("Interview", "Screen"), false);
  assert.equal(canSuggest("Applied", "Offer"), true);
  assert.equal(canSuggest("New", "Accepted"), false);
  assert.equal(canSuggest("Saved", "Receipt"), false);
});
