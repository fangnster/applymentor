import { test } from "node:test";
import assert from "node:assert/strict";
import {
  plan,
  canRead,
  contactSeen,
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
