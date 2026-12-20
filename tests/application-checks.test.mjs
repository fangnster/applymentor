import { test } from "node:test";
import assert from "node:assert/strict";
import {
  plan,
  canRead,
  contactSeen,
  directoryChecks,
  collect,
} from "../scripts/check-applications.mjs";
import { validChecks, mergeChecks } from "../src/applicationChecks.ts";
import {
  applicationAccess,
  rankApplications,
  updateChecks,
} from "../src/applicationRank.ts";
const at = Date.parse("2030-01-01T00:00:00Z"),
  day = 86400000;
const checked = new Date(at).toISOString();
const board = "citi.wd5.myworkdayjobs.com";
const key = board + "/2/999001";
const login = { key, checked, result: "login" };
const job = {
  city: "Hong Kong",
  title: "Credit Analyst",
  checked,
  url: "https://" + board + "/en-US/2/job/Kowloon/Analyst_999001",
};
const email = { key: "ccb/contact", result: "email", checked };
test("only public, matching Hong Kong details qualify, at most five per tenant", () => {
  const invalid = [
    { url: job.url + "?ticket=123" },
    { url: job.url.replace(board, "wrong.example") },
    { city: "Singapore" },
    { checked: new Date(at - 7 * day).toISOString() },
    { title: "Credit Sales" },
    { url: "https://careers.pageuppeople.com/123/cw/en/job/123456/credit" },
  ];
  assert.deepEqual(
    plan(
      invalid.map((j) => ({ ...job, ...j })),
      at,
    ),
    [],
  );
  const jobs = Array.from({ length: 9 }, (_, i) => ({
    ...job,
    url: job.url + i,
  }));
  const [a] = plan([...jobs, ...jobs], at);
  assert.equal(a.length, 5);
  assert.notEqual(a[0].id, plan(jobs, at + day)[0][0].id);
  assert.equal(canRead(job.url, "GET", board, false), true);
  for (const [url, method] of [
    [job.url, "POST"],
    ["http://" + board, "GET"],
    ["https://" + board + ".example", "GET"],
    ["https://example.com", "GET"],
  ])
    assert.equal(canRead(url, method, board, false), false);
});
test("never retry a blocked host, and never invent a success for an unavailable channel", async () => {
  const browser = {
    newContext: async () => {
      throw Error("unavailable");
    },
  };
  const rows = [job, { ...job, url: job.url + "1" }].map((j) => ({
    ...j,
    checked: new Date().toISOString(),
  }));
  for (const result of ["limited", "blocked", undefined]) {
    let calls = 0;
    const checks = await collect(browser, rows, async () => {
      calls++;
      return result;
    });
    assert.equal(calls, 1);
    assert.equal(checks.length, result ? 1 : 0);
  }
  assert.equal(contactSeen("Contact the recruitment team"), false);
  assert.equal(
    contactSeen(
      "Contact the recruitment team Email: Recruithk" + "@asia.ccb.com",
    ),
    true,
  );
});
test("bounded export strips unknown properties, rejects forged keys and never re-dates old evidence", () => {
  const noisy = { ...login, secret: "private" };
  assert.deepEqual(
    validChecks(
      [
        noisy,
        { ...login, key: "evil/123" },
        { ...login, key: email.key },
        { ...login, result: "email" },
        null,
      ],
      at,
    ),
    [login],
  );
  assert.deepEqual(validChecks([login], at - 1), []);
  assert.deepEqual(validChecks(Array(65).fill(login), at), []);
  assert.deepEqual(mergeChecks([login], null, at + day), [login]);
  assert.deepEqual(mergeChecks([login], [], at + 7 * day), []);
  const blocked = {
    ...login,
    checked: new Date(at + day).toISOString(),
    result: "blocked",
  };
  assert.deepEqual(mergeChecks([blocked], [login], at + day), [blocked]);
  assert.deepEqual(mergeChecks([blocked], null, at + 2 * day), []);
});
test("newest exact ID wins, local answers override checks and expiring checks stop ranking", () => {
  const reports = new Map();
  updateChecks([login, email], at);
  const blocked = {
    ...login,
    checked: new Date(at + day).toISOString(),
    result: "limited",
  };
  updateChecks([blocked], at + day);
  updateChecks([login], at + day);
  const mail = {
    url: "https://online.asia.ccb.com/PersonalHKWeb/careeropportunity/actGetCareerJobList.do?lang=english&posno=CR%2FA",
  };
  const other = { url: job.url + "2" };
  const ranked = rankApplications([job, other, mail], reports, at + day);
  assert.deepEqual(ranked.jobs, [mail, other, job]);
  assert.equal(ranked.stamps.get(job.url), blocked.checked);
  assert.equal(ranked.expires, at + 2 * day);
  assert.equal(applicationAccess(job, reports, at + 2 * day), undefined);
  assert.equal(applicationAccess(mail, reports, at + 7 * day), undefined);
  reports.set(job.url, { result: "opened", at: at + day });
  assert.equal(applicationAccess(job, reports, at + day), "opened");
});

import { roleKey, validObservation } from "../src/applicationSites.mjs";
import { matchesDetail } from "../scripts/check-applications.mjs";
const shanghai = { city: "上海", title: "数据分析师", checked };
const boards = [
  "jobs.bytedance.com/experienced/position/1234567890123456789/detail",
  "nio.jobs.feishu.cn/index/position/1234567890123456789/detail",
  "careers.dewu.com/index/position/1234567890123456789/detail",
  "moonton.jobs.feishu.cn/index/position/1234567890123456789/detail",
  "careers.tencent.com/jobdesc.html?postId=1234567890123456789",
  "jobs.bilibili.com/social/positions/31751",
  "job.xiaohongshu.com/social/position/21777",
].map((s) => ({ ...shanghai, url: "https://" + s }));
test("mainland details use exact, distinct canonical IDs; a closed job, wrong city or unrelated heading cannot confirm access", () => {
  assert.equal(plan(boards, at).length, 7);
  assert.equal(new Set(boards.map((j) => roleKey(j.url))).size, 7);
  for (const j of boards) {
    assert.ok(validObservation(roleKey(j.url), "login"));
    for (const url of [
      j.url + "?auth=token",
      j.url + "#go",
      j.url.replace(".com/", ".com.other/").replace(".cn/", ".cn.other/"),
      j.url.replace("https", "http"),
    ])
      assert.equal(roleKey(url), "");
  }
  assert.ok(matchesDetail("数据分析师 上海市 投递", shanghai));
  for (const text of [
    "数据分析师 上海 职位已下线",
    "运营 上海",
    "数据分析师 北京",
    "数据分析师 上海 Security check",
  ])
    assert.ok(!matchesDetail(text, shanghai));
  assert.equal(
    canRead(
      "https://passport.bilibili.com/login",
      "POST",
      "jobs.bilibili.com",
      false,
    ),
    false,
  );
  assert.equal(
    canRead(
      "https://passport.bilibili.com/login",
      "GET",
      "jobs.bilibili.com",
      false,
    ),
    true,
  );
});
test("broker slugs, shared bank anchors and sites cannot exchange evidence", () => {
  const base =
    "https://htsc.wd102.myworkdayjobs.com/en-US/huatai_careers/job/Hong-Kong/";
  const hk = ["A_", "B_", "A_-1", "B_-1"].map((slug) => roleKey(base + slug));
  assert.equal(new Set(hk).size, 4);
  assert.ok(hk.every((k) => validObservation(k, "login")));
  for (const path of [
    "htisec.wd3.myworkdayjobs.com/en-US/hti_careers/job/Hong-Kong/Research_R123",
    "mizuhogroup.wd102.myworkdayjobs.com/en-US/External/job/Hong-Kong/Credit_JR22",
    "jobs.standardchartered.com/job/Credit/123456/",
    "apply.careers.hsbc.com/job/Credit/123456/",
  ]) {
    const url = "https://" + path;
    assert.equal(plan([{ ...job, url }], at)[0][0].key, roleKey(url));
    assert.ok(validObservation(roleKey(url), "login"));
  }
  const url =
    "https://www.bankcomm.com.hk/hk/shtml/bhk/en/2012886/2012940/2500146/2500163/list.shtml?channelId=2012886#J001";
  const k = roleKey(url, "Senior Analyst, Credit Analysis");
  assert.ok(validObservation(k, "email"));
  assert.notEqual(k, roleKey(url, "Officer, Credit Analysis"));
  assert.notEqual(
    k,
    roleKey(url.replace("001", "003"), "Senior Analyst, Credit Analysis"),
  );
  assert.equal(validObservation(k, "login"), false);
});
test("only real forms get priority; a button is neutral and expires after 24 hours", () => {
  const gh = { url: "https://job-boards.greenhouse.io/flexport/jobs/8433187" };
  const button = boards[0],
    unknown = boards[1];
  const form = { key: roleKey(gh.url), result: "form", checked };
  const entry = { key: roleKey(button.url), result: "entry", checked };
  updateChecks([form, entry], at);
  const m = new Map();
  assert.deepEqual(rankApplications([unknown, button, gh], m, at).jobs, [
    gh,
    unknown,
    button,
  ]);
  assert.equal(applicationAccess(button, m, at), "entry");
  assert.equal(applicationAccess(button, m, at + day), undefined);
  assert.equal(applicationAccess(gh, m, at + day), "form");
  assert.equal(applicationAccess({ ...gh, related: true }, m, at), undefined);
  assert.equal(applicationAccess(gh, m, at + 7 * day), undefined);
  assert.equal(
    validChecks(
      [
        { ...entry, result: "form" },
        { ...form, result: "email" },
      ],
      at,
    ).length,
    0,
  );
});

import {
  workdayDetail,
  workdayEvidence,
} from "../scripts/check-applications.mjs";
test("Workday needs the exact active vacancy, tenant, title and country; open is not sign-in", () => {
  const [row] = plan([job], at)[0];
  const detail = {
    jobPostingSiteId: "2",
    jobPostingId: "Analyst_999001",
    jobReqId: "999001",
    title: job.title,
    posted: true,
    canApply: true,
    country: { descriptor: "Hong Kong" },
    externalUrl: job.url.replace("en-US/", ""),
  };
  assert.equal(
    workdayDetail(row),
    "https://" + board + "/wday/cxs/citi/2/job/Kowloon/Analyst_999001",
  );
  assert.equal(
    workdayEvidence(row, { jobPostingInfo: detail }, at),
    "accepting",
  );
  for (const diff of [
    { canApply: false },
    { posted: false },
    { endDate: "2029-12-10" },
  ]) {
    assert.equal(
      workdayEvidence(row, { jobPostingInfo: { ...detail, ...diff } }, at),
      "inactive",
    );
  }
  for (const diff of [
    { canApply: "true" },

    { country: { descriptor: "Singapore" } },
    { externalUrl: detail.externalUrl + "?session=123" },
    { title: "Credit Sales" },
    { jobPostingId: "Other_999001" },
    { jobReqId: "999" },
    { jobPostingSiteId: "Other" },
  ])
    assert.equal(
      workdayEvidence(row, { jobPostingInfo: { ...detail, ...diff } }, at),
      undefined,
    );
  assert.equal(validObservation("pageup/798/499856", "accepting"), false);
  const alt = { ...job, url: job.url + "7" };
  updateChecks([{ key: roleKey(alt.url), checked, result: "accepting" }], at);
  const neutral = { url: job.url + "8" };
  assert.deepEqual(rankApplications([neutral, alt], new Map(), at).jobs, [
    neutral,
    alt,
  ]);
  assert.equal(applicationAccess(alt, new Map(), at + day), undefined);
});
test("DBS office paths and Huatai slugs keep each posting separate", () => {
  const j = {
    ...job,
    url: "https://dbs.wd3.myworkdayjobs.com/en-US/DBS_Careers/job/The-Center/Analyst_WD42-3",
  };
  const [d] = plan([j], at)[0];
  const info = {
    title: j.title,
    externalUrl: j.url.replace("en-US/", ""),
    posted: true,
    canApply: true,
    country: { descriptor: "Hong Kong" },
    jobPostingSiteId: "DBS_Careers",
    jobPostingId: "Analyst_WD42-3",
    jobReqId: "WD42",
  };
  assert.equal(workdayEvidence(d, { jobPostingInfo: info }), "accepting");
  assert.equal(
    workdayEvidence(d, {
      jobPostingInfo: {
        ...info,
        externalUrl: info.externalUrl.replace("The-Center", "Kowloon"),
      },
    }),
    undefined,
  );
  const h = {
    ...job,
    url: "https://htsc.wd102.myworkdayjobs.com/en-US/huatai_careers/job/Hong-Kong/Analyst_",
  };
  const [huatai] = plan([h], at)[0];
  assert.equal(
    workdayEvidence(huatai, {
      jobPostingInfo: {
        ...info,
        jobPostingId: "Analyst_",
        jobReqId: "",
        jobPostingSiteId: "Huatai_Careers",
        externalUrl: h.url.replace("en-US/huatai_careers", "Huatai_Careers"),
      },
    }),
    "accepting",
  );
});
test("the daily budget prefers uncovered roles and stops only the failed BOCHK gateway", async () => {
  const roles = Array.from({ length: 8 }, (_, i) => ({
    ...job,
    url: job.url + i,
  }));
  const [group] = plan(roles, at);
  const prior = group.map((j) => ({ ...login, key: j.key }));
  const [next] = plan(roles, at, prior);
  assert.ok(next.slice(0, 3).every((j) => !prior.some((v) => v.key === j.key)));
  const bo = roles.map((j, i) => ({
    ...j,
    checked: new Date().toISOString(),
    url: "https://careers.pageuppeople.com/798/cw/en/job/12345" + i + "/credit",
  }));
  let calls = 0;
  const checks = await collect({}, bo, async (browser, j, t, run) => {
    if (run.gatewayPaused) return "entry";
    calls++;
    run.gatewayPaused = run.justPaused = true;
    return "blocked";
  });
  assert.equal(calls, 1);
  assert.deepEqual(
    checks.map((j) => j.result),
    ["blocked", "entry", "entry", "entry", "entry"],
  );
});

test("Chiyu mailbox checks are tied to a current credit listing and expire", () => {
  const url = "https://www.chiyubank.com/cyben/index/fxwl/gzjh/credit_approval/1234567890123456789/index.shtml";
  const current = { ...job, url, source: "chiyu" };
  const fresh = directoryChecks({checked, jobs: [
    current, {...current, source:"other"}, {...current, url:url+"?ticket=3"},
    {...current, city:"London"}, {...current, checked:new Date(at-day).toISOString()},
  ]}, at);
  assert.deepEqual(fresh, [{...email, key:"chiyu/1234567890123456789"}]);
  assert.deepEqual(directoryChecks({checked, jobs:[current]}, at+day), []);
  assert.deepEqual(validChecks([{...fresh[0],result:"login"}],at), []);
  updateChecks(fresh,at);
  assert.equal(applicationAccess(current,new Map(),at),"email");
  assert.equal(applicationAccess(current,new Map(),at+7*day),undefined);
  assert.equal(applicationAccess({...current,related:true},new Map(),at),undefined);
});
